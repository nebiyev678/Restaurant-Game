import * as THREE from 'three';

/**
 * Removes an object from its parent and frees the GPU buffers of its geometries.
 *
 * Objects that leave the scene for good (finished dishes, departed cars, guest models,
 * rebuilt rooms) were only removed, so their vertex buffers stayed on the GPU for the rest of
 * the session. Materials and textures are left alone: many are shared caches, and the bulk of
 * the memory is geometry. Disposing a geometry that something else still uses is safe —
 * three.js uploads it again on its next draw.
 */
export function disposeObject(obj: THREE.Object3D | null | undefined) {
  if (!obj) return;
  obj.removeFromParent();
  const seen = new Set<THREE.BufferGeometry>();
  obj.traverse((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    if (g && !seen.has(g) && !g.userData.keepAlive) {
      seen.add(g);
      g.dispose();
    }
  });
}

/** Adds every texture used by the materials under `obj` to `into`. */
export function collectTextures(obj: THREE.Object3D | null | undefined, into: Set<THREE.Texture>) {
  if (!obj) return;
  obj.traverse((o) => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!mat) return;
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      for (const value of Object.values(m)) {
        if (value instanceof THREE.Texture) into.add(value);
      }
    }
  });
}

/**
 * Frees the GPU copy of each texture in `retired` that nothing in `scene` uses any more.
 *
 * Rebuilding the restaurant (after a purchase) made fresh canvas textures for walls, signs and
 * decor, and the old ones stayed on the GPU: about 40 more after every rebuild. Textures still on
 * screen are kept, and one that a cached model shows again later is simply uploaded again by three.js.
 */
export function freeUnusedTextures(retired: Set<THREE.Texture>, scene: THREE.Object3D) {
  if (retired.size === 0) return;
  const inUse = new Set<THREE.Texture>();
  collectTextures(scene, inUse);
  const bg = (scene as THREE.Scene).background;
  if (bg instanceof THREE.Texture) inUse.add(bg);
  const env = (scene as THREE.Scene).environment;
  if (env) inUse.add(env);
  for (const t of retired) {
    if (!inUse.has(t) && !t.userData?.keepAlive) t.dispose();
  }
  retired.clear();
}

/**
 * Small most-recently-used cache for painted textures that rebuilds reuse (floors, tiles, wallpaper).
 * Cached textures are marked keepAlive so rebuilds don't free them; once more than `limit` entries
 * exist, the least recently used one (no longer part of the current room) is freed for real,
 * so trying many styles and room sizes can't pile up GPU memory.
 */
export class TextureCache<V extends THREE.Texture | Record<string, THREE.Texture>> {
  private entries = new Map<string, V>();
  constructor(private readonly limit: number) {}

  private static texturesOf(v: THREE.Texture | Record<string, THREE.Texture>): THREE.Texture[] {
    return (v as THREE.Texture).isTexture ? [v as THREE.Texture] : Object.values(v as Record<string, THREE.Texture>);
  }

  get(key: string): V | undefined {
    const v = this.entries.get(key);
    if (v) {
      // Re-insert so it counts as most recently used
      this.entries.delete(key);
      this.entries.set(key, v);
    }
    return v;
  }

  set(key: string, v: V) {
    for (const t of TextureCache.texturesOf(v)) t.userData.keepAlive = true;
    this.entries.set(key, v);
    while (this.entries.size > this.limit) {
      const oldestKey = this.entries.keys().next().value as string;
      const old = this.entries.get(oldestKey)!;
      this.entries.delete(oldestKey);
      for (const t of TextureCache.texturesOf(old)) {
        t.userData.keepAlive = false;
        t.dispose();
      }
    }
  }
}
