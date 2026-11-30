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
