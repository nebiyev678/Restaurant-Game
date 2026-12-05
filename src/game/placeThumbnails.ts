import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeByMaterial } from './kitchenDecor';

/**
 * Small dioramas for the City list, one per town place, styled like the places in the world:
 *  - Food Street: a row of three little restaurants with striped awnings, string lights and
 *    café tables on a cobbled street.
 *  - Town Square: the stone clock tower with its copper roof on a round plaza, two market stalls,
 *    a fountain and benches.
 *  - Riverside Park: a lawn with a pond and ducks, the white gazebo, flower beds and trees.
 * Built once per place and baked into one mesh per material (they only render into thumbnails).
 */

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function m(color: string, roughness = 0.75, metalness = 0, emissive?: string, ei = 0): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive}|${ei}`;
  let mat = matCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(emissive ? { emissive, emissiveIntensity: ei } : {}) });
    matCache.set(key, mat);
  }
  return mat;
}
function box(g: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, r = 0) {
  const mesh = new THREE.Mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
function cyl(g: THREE.Object3D, rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 14) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
function ball(g: THREE.Object3D, r: number, mat: THREE.Material, x: number, y: number, z: number, seg = 10) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 3)), mat);
  mesh.position.set(x, y, z);
  g.add(mesh);
  return mesh;
}
function tree(g: THREE.Object3D, x: number, z: number, s = 1) {
  cyl(g, 0.09 * s, 0.13 * s, 0.9 * s, m('#7a5233'), x, 0.45 * s, z, 8);
  ball(g, 0.62 * s, m('#3f9b4a', 0.85), x, 1.2 * s, z, 10);
  ball(g, 0.45 * s, m('#57b35d', 0.85), x + 0.25 * s, 1.55 * s, z - 0.1 * s, 9);
}
/** Striped awning: alternating colour slats tilted outwards. */
function awning(g: THREE.Object3D, w: number, a: string, b: string, x: number, y: number, z: number, depth = 0.7) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const slat = box(g, w / n, 0.05, depth, m(i % 2 ? b : a, 0.6), x - w / 2 + (w / n) * (i + 0.5), y, z + depth / 2 - 0.05);
    slat.rotation.x = 0.42;
  }
}

// ---------------- Food Street ----------------
function buildFoodStreet(): THREE.Group {
  const g = new THREE.Group();
  // Cobbled street and pavement
  box(g, 7.4, 0.12, 4.6, m('#b9aa95', 0.95), 0, 0.06, 0.3, 0.05);
  box(g, 7.4, 0.06, 1.1, m('#d8ccb8', 0.9), 0, 0.15, -1.1);
  const shops: { color: string; wall: string; a: string; b: string; h: number }[] = [
    { color: '#e0533d', wall: '#f7c3ae', a: '#e0533d', b: '#ffffff', h: 2.7 },
    { color: '#2f9e6b', wall: '#c9e8d3', a: '#2f9e6b', b: '#fff6e5', h: 3.2 },
    { color: '#f2a93b', wall: '#fbe0a3', a: '#f2a93b', b: '#ffffff', h: 2.5 },
  ];
  shops.forEach((sh, i) => {
    const x = -2.4 + i * 2.4;
    box(g, 2.3, sh.h, 1.8, m(sh.wall), x, 0.15 + sh.h / 2, -2.3);
    // Roof cap and trim in the shop colour
    box(g, 2.4, 0.18, 1.95, m(sh.color, 0.6), x, 0.15 + sh.h + 0.09, -2.3);
    // Shop window glowing warm + door
    box(g, 1.0, 0.95, 0.04, m('#ffe7b0', 0.4, 0, '#ffcf7a', 0.55), x - 0.45, 0.95, -1.39);
    box(g, 0.55, 1.2, 0.05, m('#6b3f24', 0.7), x + 0.6, 0.78, -1.39);
    // Upper window
    box(g, 0.8, 0.55, 0.04, m('#9cc8e0', 0.2, 0.2), x, 0.15 + sh.h - 0.75, -1.39);
    awning(g, 2.1, sh.a, sh.b, x, 1.78, -1.36);
    // Café table with umbrella in front
    cyl(g, 0.32, 0.32, 0.05, m('#ffffff', 0.5), x - 0.2, 0.86, 0.35, 16);
    cyl(g, 0.04, 0.04, 0.7, m('#3a3a3a', 0.5, 0.4), x - 0.2, 0.5, 0.35, 6);
    cyl(g, 0.02, 0.02, 1.4, m('#e8e8e8'), x - 0.2, 1.4, 0.35, 6);
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 0.42, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: sh.color, roughness: 0.6, side: THREE.DoubleSide })
    );
    umb.position.set(x - 0.2, 2.05, 0.35);
    g.add(umb);
    for (const dx of [-0.55, 0.15]) box(g, 0.28, 0.42, 0.28, m('#8a5a35', 0.8), x - 0.2 + dx + 0.2, 0.36, 0.95, 0.04);
  });
  // String lights zig-zagging across the street between two posts
  for (const x of [-3.5, 3.5]) {
    cyl(g, 0.05, 0.06, 3.0, m('#2d2d2d', 0.5, 0.5), x, 1.6, 1.9, 8);
  }
  const bulbs = m('#fff1b8', 0.4, 0, '#ffd56b', 1.1);
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = -3.5 + t * 7;
    const y = 2.95 - Math.sin(t * Math.PI) * 0.45;
    ball(g, 0.075, bulbs, x, y, 1.9 - Math.sin(t * Math.PI * 2) * 0.2, 6);
  }
  return g;
}

// ---------------- Town Square ----------------
function buildTownSquare(): THREE.Group {
  const g = new THREE.Group();
  // Round cobbled plaza with a ring pattern
  cyl(g, 3.8, 3.9, 0.14, m('#c9b89c', 0.95), 0, 0.07, 0, 40);
  cyl(g, 2.6, 2.6, 0.02, m('#b3a083', 0.95), 0, 0.15, 0, 40);
  cyl(g, 2.45, 2.45, 0.025, m('#d6c6aa', 0.95), 0, 0.155, 0, 40);
  // Clock tower (same style as in town: cream stone, copper pyramid roof, gold spire)
  const stone = m('#e5d2ae', 0.85);
  const trim = m('#c9b38c', 0.8);
  const tx = -0.9;
  const tz = -0.9;
  box(g, 1.7, 0.4, 1.7, trim, tx, 0.35, tz);
  box(g, 1.3, 3.7, 1.3, stone, tx, 2.4, tz);
  box(g, 1.5, 0.18, 1.5, trim, tx, 4.3, tz);
  box(g, 1.1, 0.85, 1.1, m('#3a2f27', 0.9), tx, 4.82, tz);
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(g, 0.2, 0.85, 0.2, stone, tx + dx * 0.55, 4.82, tz + dz * 0.55);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.5, 4), m('#4f8f7c', 0.55, 0.25));
  roof.rotation.y = Math.PI / 4;
  roof.position.set(tx, 6.0, tz);
  g.add(roof);
  cyl(g, 0.02, 0.04, 0.6, m('#d4a017', 0.3, 0.8), tx, 7.05, tz, 6);
  box(g, 0.5, 0.85, 0.04, m('#5b3a22', 0.7), tx, 0.98, tz + 0.66);
  // Clock faces on the two visible sides
  const faceMat = m('#fff8e6', 0.5, 0, '#fff4d6', 0.15);
  const handMat = m('#2b2b2b', 0.5);
  for (const [nx, nz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2]] as const) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), faceMat);
    face.position.set(tx + nx * 0.66, 3.3, tz + nz * 0.66);
    face.rotation.y = ry;
    g.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.04, 6, 24), m('#d4a017', 0.35, 0.7));
    ring.position.copy(face.position);
    ring.rotation.y = ry;
    g.add(ring);
    const h1 = box(g, 0.03, 0.28, 0.02, handMat, tx + nx * 0.68, 3.4, tz + nz * 0.68);
    h1.rotation.y = ry;
    const h2 = box(g, 0.03, 0.2, 0.02, handMat, tx + nx * 0.68 + (nz ? 0.06 : 0), 3.27, tz + nz * 0.68 + (nx ? -0.06 : 0));
    h2.rotation.set(0, ry, 1.2);
  }
  // Two market stalls with striped canopies and crates of produce
  const stalls: [number, number, string, string, string][] = [
    [1.55, -1.2, '#e0533d', '#ffffff', '#f59e0b'],
    [1.7, 1.15, '#2563eb', '#ffffff', '#ef4444'],
  ];
  for (const [x, z, a, b, fruit] of stalls) {
    box(g, 1.3, 0.6, 0.7, m('#a8743f', 0.85), x, 0.45, z, 0.03);
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.3, 0.3]) cyl(g, 0.03, 0.03, 1.5, m('#7a5233'), x + dx, 0.9, z + dz, 6);
    awning(g, 1.5, a, b, x, 1.68, z - 0.42, 0.85);
    for (let i = 0; i < 6; i++) ball(g, 0.1, m(fruit, 0.55), x - 0.45 + (i % 3) * 0.45, 0.82, z - 0.12 + Math.floor(i / 3) * 0.24, 8);
  }
  // Little fountain and benches
  cyl(g, 0.65, 0.7, 0.32, m('#d9cdb7', 0.8), -1.4, 0.3, 1.6, 20);
  cyl(g, 0.55, 0.55, 0.04, m('#5fb4e3', 0.15, 0.1), -1.4, 0.44, 1.6, 20);
  cyl(g, 0.08, 0.12, 0.7, m('#d9cdb7', 0.8), -1.4, 0.75, 1.6, 10);
  ball(g, 0.14, m('#5fb4e3', 0.15, 0.1), -1.4, 1.12, 1.6, 8);
  for (const [x, z, r] of [[0.4, 2.4, 0], [-2.9, -0.1, Math.PI / 2]] as const) {
    const bench = new THREE.Group();
    box(bench, 1.1, 0.07, 0.36, m('#a8743f', 0.8), 0, 0.42, 0);
    box(bench, 1.1, 0.3, 0.06, m('#a8743f', 0.8), 0, 0.6, -0.17);
    for (const dx of [-0.45, 0.45]) box(bench, 0.06, 0.42, 0.34, m('#2d2d2d', 0.5, 0.5), dx, 0.21, 0);
    bench.position.set(x, 0.14, z);
    bench.rotation.y = r;
    g.add(bench);
  }
  tree(g, 2.6, -2.5, 0.8);
  return g;
}

// ---------------- Riverside Park ----------------
function buildPark(): THREE.Group {
  const g = new THREE.Group();
  // Lawn
  cyl(g, 3.9, 4.0, 0.16, m('#6fbf5e', 0.95), 0, 0.08, 0, 40);
  // Gravel path curving through
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = -3.4 + t * 6.8;
    const z = 1.9 - Math.sin(t * Math.PI) * 1.4;
    const seg = cyl(g, 0.42, 0.42, 0.03, m('#e3d5b8', 0.95), x, 0.175, z, 16);
    seg.scale.set(1.2, 1, 0.75);
  }
  // Pond with a stone rim, lily pads and ducks
  const rim = cyl(g, 1.45, 1.5, 0.12, m('#b8b0a2', 0.85), 1.2, 0.2, -0.9, 28);
  rim.scale.set(1.25, 1, 0.85);
  const water = cyl(g, 1.32, 1.32, 0.04, m('#4aa8d8', 0.08, 0.15), 1.2, 0.26, -0.9, 28);
  water.scale.set(1.25, 1, 0.85);
  for (const [x, z] of [[0.6, -1.3], [1.9, -0.5]]) {
    const pad = cyl(g, 0.16, 0.16, 0.02, m('#3f9b4a', 0.7), x, 0.29, z, 10);
    pad.scale.set(1, 1, 0.8);
  }
  for (const [x, z, r] of [[1.1, -0.7, 0.4], [1.6, -1.25, -0.9]] as const) {
    const duck = new THREE.Group();
    ball(duck, 0.16, m('#ffffff', 0.7), 0, 0, 0, 10).scale.set(1.2, 0.8, 1);
    ball(duck, 0.09, m('#ffffff', 0.7), 0.13, 0.12, 0, 8);
    box(duck, 0.08, 0.03, 0.06, m('#f59e0b', 0.6), 0.23, 0.11, 0);
    duck.position.set(x, 0.36, z);
    duck.rotation.y = r;
    g.add(duck);
  }
  // White octagonal gazebo with a green roof
  const gx = -1.5;
  const gz = -0.6;
  cyl(g, 1.25, 1.3, 0.2, m('#efe7da', 0.8), gx, 0.26, gz, 8);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    cyl(g, 0.05, 0.05, 1.5, m('#ffffff', 0.6), gx + Math.cos(a) * 1.08, 1.11, gz + Math.sin(a) * 1.08, 8);
    if (k !== 2) {
      const rail = box(g, 0.8, 0.05, 0.05, m('#ffffff', 0.6), gx + Math.cos(a + Math.PI / 8) * 1.0, 0.75, gz + Math.sin(a + Math.PI / 8) * 1.0);
      rail.rotation.y = -(a + Math.PI / 8) + Math.PI / 2;
    }
  }
  const groof = cyl(g, 0.05, 1.45, 0.8, m('#3f7f5a', 0.6), gx, 2.25, gz, 8);
  groof.rotation.y = Math.PI / 8;
  cyl(g, 1.4, 1.4, 0.08, m('#ffffff', 0.6), gx, 1.86, gz, 8).rotation.y = Math.PI / 8;
  ball(g, 0.09, m('#d4a017', 0.3, 0.8), gx, 2.72, gz, 8);
  // Flower beds
  const colors = ['#f43f5e', '#f59e0b', '#a855f7', '#ec4899', '#facc15'];
  for (const [bx, bz] of [[-2.7, 1.5], [2.6, 1.6], [0.1, 2.9]]) {
    const bed = cyl(g, 0.55, 0.6, 0.12, m('#7a5233', 0.9), bx, 0.22, bz, 16);
    bed.scale.set(1.3, 1, 0.8);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const rr = 0.15 + (i % 3) * 0.13;
      ball(g, 0.09, m(colors[(i + Math.round(bx)) % colors.length], 0.6), bx + Math.cos(a) * rr * 1.3, 0.34, bz + Math.sin(a) * rr * 0.8, 7);
    }
  }
  // Trees and a lamp
  tree(g, -2.9, -2.3, 0.95);
  tree(g, 3.0, -2.6, 0.85);
  tree(g, -0.4, -3.1, 0.75);
  cyl(g, 0.04, 0.05, 1.8, m('#2d2d2d', 0.5, 0.5), 0.7, 1.05, 1.1, 8);
  ball(g, 0.14, m('#fff1b8', 0.4, 0, '#ffd56b', 0.8), 0.7, 2.0, 1.1, 10);
  return g;
}

const BUILDERS: Record<string, () => THREE.Group> = {
  foodstreet: buildFoodStreet,
  townsquare: buildTownSquare,
  park: buildPark,
};

export function hasPlaceThumbnail(id: string): boolean {
  return id in BUILDERS;
}

/** A baked diorama for a town place's City-list card. */
export function createPlaceThumbnail(id: string): THREE.Group {
  return mergeByMaterial(BUILDERS[id](), { castShadow: true }).group;
}
