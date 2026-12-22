import { describe, expect, test } from 'bun:test';
import * as THREE from 'three';
import {
  RestaurantNavGrid,
  WorldCollider,
  computeNpcSteering,
  isPointBlocked,
  resolveColliderList,
} from '../src/game/npcPhysics';
import { CUISINES } from '../src/game/cuisines';
import {
  ACHIEVEMENTS,
  CAFE_THEMES,
  CITY_ZONES,
  CLOTHING_CATALOG,
  EXPANSIONS,
  FRANCHISE_CATALOG,
  FURNITURE_CATALOG,
  HOUSE_CATALOG,
  MISSIONS,
  RECIPES,
  RECIPE_LIST,
  STAFF_CATALOG,
  VEHICLE_CATALOG,
} from '../src/game/data';

function buildTierLayout(tier: 1 | 2 | 3 | 4) {
  const w = tier === 1 ? 15 : tier === 2 ? 17 : tier >= 4 ? 20 : 18.5;
  const d = tier === 1 ? 14 : tier === 2 ? 16 : tier >= 4 ? 19 : 17.5;
  const centerX = -4.5;
  const minX = centerX - w / 2;
  const maxX = centerX + w / 2;
  const minZ = -d / 2;
  const maxZ = d / 2;
  const passX = minX + 5.05;
  const passZ = 0.8;
  const barX = centerX - 1.6;
  const barZ = minZ + 1.02;
  const fridgeX = minX + 1.12;
  const fridgeZ = minZ + 0.85;
  const sinkX = centerX + 0.8;
  const sinkZ = minZ + 0.86;
  const trayX = centerX + 2.75;
  const trayZ = minZ + 0.8;
  const binX = centerX + 4.1;
  const binZ = minZ + 0.74;
  const kBinX = minX + 3.2;
  const kBinZ = minZ + 0.62;

  const colliders: WorldCollider[] = [
    { kind: 'aabb', minX: minX - 0.5, maxX: minX + 0.34, minZ, maxZ },
    { kind: 'aabb', minX, maxX, minZ: minZ - 0.5, maxZ: minZ + 0.34 },
    { kind: 'aabb', minX, maxX, minZ: maxZ - 0.34, maxZ: maxZ + 0.5 },
    { kind: 'aabb', minX: maxX - 0.25, maxX: maxX + 0.25, minZ, maxZ: -1.5 },
    { kind: 'aabb', minX: maxX - 0.25, maxX: maxX + 0.25, minZ: 1.5, maxZ },
    { kind: 'aabb', minX: passX - 0.4, maxX: passX + 0.4, minZ: passZ - 1.4, maxZ: passZ + 1.4 },
    { kind: 'aabb', minX: -6.53, maxX: -4.27, minZ: -4.06, maxZ: -3.04 },
    { kind: 'circle', x: kBinX, z: kBinZ, r: 0.3 },
    { kind: 'aabb', minX: barX - 0.94, maxX: barX + 0.94, minZ: minZ + 0.34, maxZ: barZ + 0.57 },
    { kind: 'aabb', minX: minX + 0.34, maxX: fridgeX + 0.62, minZ: minZ + 0.34, maxZ: fridgeZ + 0.48 },
    { kind: 'aabb', minX: sinkX - 0.77, maxX: sinkX + 0.77, minZ: minZ + 0.34, maxZ: sinkZ + 0.49 },
    { kind: 'aabb', minX: trayX - 0.72, maxX: trayX + 0.72, minZ: minZ + 0.34, maxZ: trayZ + 0.41 },
    { kind: 'aabb', minX: binX - 0.35, maxX: binX + 0.35, minZ: minZ + 0.34, maxZ: binZ + 0.35 },
    { kind: 'aabb', minX: minX + 0.34, maxX: minX + 0.96 + 0.58, minZ: -4.3 - 1.23, maxZ: -4.3 + 0.92 },
    { kind: 'aabb', minX: minX + 0.34, maxX: minX + 0.96 + 0.58, minZ: -2.05 - 0.92, maxZ: -2.05 + 0.92 },
    { kind: 'aabb', minX: minX + 0.34, maxX: minX + 0.96 + 0.58, minZ: 0.3 - 0.92, maxZ: 0.3 + 0.92 },
    { kind: 'aabb', minX: minX + 0.34, maxX: minX + 0.96 + 0.58, minZ: 2.65 - 0.92, maxZ: 2.65 + 0.92 },
    { kind: 'aabb', minX: minX + 0.34, maxX: minX + 0.96 + 0.58, minZ: 4.9 - 0.92, maxZ: 4.9 + 0.92 },
  ];

  const stations = [
    { type: 'grill', mx: minX + 0.96, mz: -4.3 },
    { type: 'prep', mx: minX + 0.96, mz: -2.05 },
    { type: 'fryer', mx: minX + 0.96, mz: 0.3 },
    { type: 'oven', mx: minX + 0.96, mz: 2.65 },
    { type: 'specialty', mx: minX + 0.96, mz: 4.9 },
    { type: 'bar', mx: barX, mz: barZ },
  ];

  const nav = new RestaurantNavGrid(minX - 1, maxX + 12, minZ - 1, maxZ + 1, 0.45);
  nav.rebuild(0.28, colliders);
  return { tier, minX, maxX, minZ, maxZ, passX, passZ, barX, barZ, stations, colliders, nav };
}

describe('restaurant layout & hardcoded spots (all tiers)', () => {
  for (const tier of [1, 2, 3, 4] as const) {
    test(`tier ${tier}: all cashier, queue, manager, station, door, and exit spots are open and reachable`, () => {
      const t = buildTierLayout(tier);

      for (const offset of [0, -0.85, 0.85]) {
        expect(isPointBlocked(-5.4 + offset, -4.55, 0.27, t.colliders)).toBe(false);
      }

      expect(isPointBlocked(-5.4, -2.35, 0.27, t.colliders)).toBe(false);
      expect(isPointBlocked(-5.4, -2.35 + 0.55, 0.27, t.colliders)).toBe(false);
      for (const x of [-5.45, -4.35, -3.25, -2.15]) {
        expect(isPointBlocked(x, -2.35, 0.27, t.colliders)).toBe(false);
      }

      const managerNodes: [number, number][] = [
        [-2.4, -2.3],
        [-2.4, 1.15],
        [1.0, -2.3],
        [1.0, 1.15],
        [Math.min(4.0, t.maxX - 1.2), 0],
        [-5.4, -2.1],
      ];
      for (const [mx, mz] of managerNodes) {
        expect(mx).toBeLessThan(t.maxX);
        expect(isPointBlocked(mx, mz, 0.32, t.colliders)).toBe(false);
      }

      for (const st of t.stations) {
        const sx = st.type === 'bar' ? st.mx : st.mx + 0.88;
        const sz = st.type === 'bar' ? st.mz + 0.88 : st.mz;
        expect(isPointBlocked(sx, sz, 0.27, t.colliders)).toBe(false);
        const path = t.nav.findPath(t.passX + 1.6, t.passZ, sx, sz);
        const last = path[path.length - 1];
        expect(last).toBeDefined();
        expect(Math.hypot(last.x - sx, last.z - sz)).toBeLessThanOrEqual(0.65);
      }

      expect(isPointBlocked(t.maxX - 0.8, 0, 0.27, t.colliders)).toBe(false);
      expect(isPointBlocked(t.maxX + 0.9, 0, 0.27, t.colliders)).toBe(false);
      expect(isPointBlocked(10.6, 2.4, 0.27, t.colliders)).toBe(false);
      expect(isPointBlocked(10.5, -2.2, 0.27, t.colliders)).toBe(false);
      expect(isPointBlocked(10.5, 2.2, 0.27, t.colliders)).toBe(false);
    });
  }
});

describe('multi-staff collision & deadlock stress tests', () => {
  test('two staff passing head-on in a 1.1m narrow pass reach opposite sides without stalling', () => {
    const r = 0.27;
    const dt = 1 / 60;
    const out = new THREE.Vector2();
    const agents = [
      { x: -2.0, z: 0, vx: 0, vz: 0, tx: 2.0, tz: 0, done: false },
      { x: 2.0, z: 0, vx: 0, vz: 0, tx: -2.0, tz: 0, done: false },
    ];
    for (let f = 0; f < 60 * 5; f++) {
      const actors = agents.map((a) => ({ x: a.x, z: a.z, vx: a.vx, vz: a.vz, radius: r, isFirm: false }));
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        if (Math.hypot(a.tx - a.x, a.tz - a.z) <= 0.28) {
          a.done = true;
          continue;
        }
        computeNpcSteering(a.x, a.z, a.vx, a.vz, r, a.tx, a.tz, 3.8, actors, i, out);
        const alpha = 1 - Math.exp(-11 * dt);
        a.vx += (out.x * 3.8 - a.vx) * alpha;
        a.vz += (out.y * 3.8 - a.vz) * alpha;
        a.x += a.vx * dt;
        a.z = Math.max(-0.55, Math.min(0.55, a.z + a.vz * dt));
      }
      if (agents.every((a) => a.done)) break;
    }
    expect(agents[0].done).toBe(true);
    expect(agents[1].done).toBe(true);
  });

  for (const tier of [1, 2, 3, 4] as const) {
    test(`tier ${tier}: 8 staff + 4 seated customers run 30s with zero stops, overlaps, or NaNs`, () => {
      const t = buildTierLayout(tier);
      const r = 0.27;
      const resolve = (p: { x: number; z: number }) => {
        const v = new THREE.Vector3(p.x, 0, p.z);
        resolveColliderList(v, r, t.colliders);
        p.x = v.x;
        p.z = v.z;
      };
      const spots = [
        { role: 'chef', x: t.passX - 2.4, z: t.passZ - 1.2 },
        { role: 'chef', x: t.passX - 2.4, z: t.passZ + 0.2 },
        { role: 'chef', x: t.passX - 2.4, z: t.passZ + 1.6 },
        { role: 'waiter', x: t.passX + 1.6, z: t.passZ },
        { role: 'waiter', x: t.passX + 2.6, z: t.passZ },
        { role: 'waiter', x: t.passX + 1.6, z: t.passZ - 1.25 },
        { role: 'cleaner', x: t.passX + 2.6, z: t.passZ - 1.25 },
        { role: 'cashier', x: -5.4, z: -4.55 },
      ];
      const chefGoals = t.stations.map((st) =>
        st.type === 'bar' ? { x: st.mx, z: st.mz + 0.88 } : { x: st.mx + 0.88, z: st.mz }
      );
      const waiterGoals = [
        { x: t.passX + 1.6, z: t.passZ },
        { x: -5.4, z: -1.8 },
        { x: -1.5, z: -1.1 },
        { x: 1.0, z: 1.1 },
        { x: -1.5, z: 1.2 },
        { x: 1.0, z: -1.1 },
      ];
      const agents = spots.map((s, i) => {
        const g =
          s.role === 'cashier'
            ? { x: -5.4, z: -4.55 }
            : s.role === 'chef'
              ? chefGoals[i % chefGoals.length]
              : waiterGoals[i % waiterGoals.length];
        const p = { x: s.x, z: s.z };
        resolve(p);
        return {
          role: s.role,
          x: p.x,
          z: p.z,
          vx: 0,
          vz: 0,
          tx: g.x,
          tz: g.z,
          wp: t.nav.findPath(p.x, p.z, g.x, g.z),
          wi: 0,
          noProg: 0,
          walkTime: 0,
          stuck: 0,
          stops: 0,
          nanErrors: 0,
          completed: 0,
          taskIdx: i,
          waitTimer: 0,
          maxStall: 0,
          curStall: 0,
        };
      });
      const seated = [
        { x: -2.3, z: -2.2, vx: 0, vz: 0, radius: r, isFirm: true },
        { x: -0.7, z: -2.2, vx: 0, vz: 0, radius: r, isFirm: true },
        { x: -2.3, z: 2.2, vx: 0, vz: 0, radius: r, isFirm: true },
        { x: 0.6, z: 2.2, vx: 0, vz: 0, radius: r, isFirm: true },
      ];
      const out = new THREE.Vector2();
      const dt = 1 / 60;
      let deepOverlaps = 0;

      for (let f = 0; f < 60 * 30; f++) {
        const actors = [
          ...seated,
          ...agents.map((a) => {
            const firm = (a.role === 'cashier' || a.waitTimer > 0) && Math.hypot(a.tx - a.x, a.tz - a.z) <= 0.35;
            return { x: a.x, z: a.z, vx: firm ? 0 : a.vx, vz: firm ? 0 : a.vz, radius: r, isFirm: firm };
          }),
        ];
        for (let i = 0; i < agents.length; i++) {
          const a = agents[i];
          if (!Number.isFinite(a.x) || !Number.isFinite(a.z) || !Number.isFinite(a.vx) || !Number.isFinite(a.vz)) {
            a.nanErrors++;
            continue;
          }
          if (a.waitTimer > 0) {
            a.waitTimer -= dt;
            a.vx *= 0.7;
            a.vz *= 0.7;
            if (a.waitTimer <= 0 && a.role !== 'cashier') {
              a.taskIdx++;
              const pool = a.role === 'chef' ? chefGoals : waiterGoals;
              const g = pool[a.taskIdx % pool.length];
              a.tx = g.x;
              a.tz = g.z;
              a.walkTime = 0;
              a.noProg = 0;
              a.stuck = 0;
              a.wp = t.nav.findPath(a.x, a.z, g.x, g.z);
              a.wi = 0;
            }
            continue;
          }
          const d = Math.hypot(a.tx - a.x, a.tz - a.z);
          if (d <= 0.28) {
            a.completed++;
            a.waitTimer = a.role === 'cashier' ? 999 : 0.8;
            a.curStall = 0;
            continue;
          }
          a.walkTime += dt;
          if ((a.noProg > 1.2 && d < 1.5) || a.walkTime > 8) {
            a.stops++;
            a.walkTime = 0;
            a.noProg = 0;
            continue;
          }
          const ax = a.wi < a.wp.length ? a.wp[a.wi].x : a.tx;
          const az = a.wi < a.wp.length ? a.wp[a.wi].z : a.tz;
          if (a.wi < a.wp.length - 1 && Math.hypot(ax - a.x, az - a.z) < 0.45) a.wi++;
          const gx = a.wi < a.wp.length ? a.wp[a.wi].x : a.tx;
          const gz = a.wi < a.wp.length ? a.wp[a.wi].z : a.tz;
          computeNpcSteering(a.x, a.z, a.vx, a.vz, r, gx, gz, 3.8, actors, seated.length + i, out);
          const scale = d < 0.7 ? Math.max(0.35, Math.min(1, d / 0.7)) : 1;
          const alpha = 1 - Math.exp(-11 * dt);
          a.vx += (out.x * 3.8 * scale - a.vx) * alpha;
          a.vz += (out.y * 3.8 * scale - a.vz) * alpha;
          const px = a.x;
          const pz = a.z;
          a.x += a.vx * dt;
          a.z += a.vz * dt;
          resolve(a);
          const spd = Math.hypot(a.x - px, a.z - pz) / dt;
          if (spd < 0.25) {
            a.curStall += dt;
            a.noProg += dt;
          } else {
            a.maxStall = Math.max(a.maxStall, a.curStall);
            a.curStall = 0;
            a.noProg = Math.max(0, a.noProg - dt * 2);
          }
          if (spd < 3.8 * 0.18 && d > 0.45) {
            a.stuck += dt;
            if (a.stuck > 0.65) {
              a.wp = t.nav.findPath(a.x, a.z, a.tx, a.tz);
              a.wi = 0;
              a.stuck = 0;
            }
          } else a.stuck = 0;
        }
        for (let iter = 0; iter < 2; iter++) {
          let moved = false;
          for (let i = 0; i < agents.length; i++) {
            for (let j = i + 1; j < agents.length; j++) {
              const a = agents[i];
              const b = agents[j];
              const af = (a.role === 'cashier' || a.waitTimer > 0) && Math.hypot(a.tx - a.x, a.tz - a.z) <= 0.35;
              const bf = (b.role === 'cashier' || b.waitTimer > 0) && Math.hypot(b.tx - b.x, b.tz - b.z) <= 0.35;
              if (af && bf) continue;
              const dx = b.x - a.x;
              const dz = b.z - a.z;
              const dSq = dx * dx + dz * dz;
              if (dSq < (r * 2) ** 2) {
                const dist = Math.sqrt(Math.max(dSq, 1e-6));
                const ov = r * 2 - dist;
                const nx = dSq < 1e-6 ? 1 : dx / dist;
                const nz = dSq < 1e-6 ? 0 : dz / dist;
                if (af) {
                  b.x += nx * ov;
                  b.z += nz * ov;
                } else if (bf) {
                  a.x -= nx * ov;
                  a.z -= nz * ov;
                } else {
                  a.x -= nx * ov * 0.5;
                  a.z -= nz * ov * 0.5;
                  b.x += nx * ov * 0.5;
                  b.z += nz * ov * 0.5;
                }
                moved = true;
              }
            }
          }
          if (!moved) break;
        }
        for (const a of agents) resolve(a);
        for (let i = 0; i < agents.length; i++) {
          for (let j = i + 1; j < agents.length; j++) {
            if (Math.hypot(agents[i].x - agents[j].x, agents[i].z - agents[j].z) < 0.35) deepOverlaps++;
          }
        }
      }

      expect(agents.reduce((s, a) => s + a.nanErrors, 0)).toBe(0);
      expect(agents.reduce((s, a) => s + a.stops, 0)).toBe(0);
      expect(deepOverlaps).toBe(0);
      expect(Math.max(...agents.map((a) => Math.max(a.maxStall, a.curStall)))).toBeLessThan(0.5);
      expect(agents.reduce((s, a) => s + a.completed, 0)).toBeGreaterThan(60);
    });
  }
});

describe('catalog & cuisine data integrity', () => {
  test('all cuisines reference valid recipes with positive prices and prep times', () => {
    const allIds = new Set(Object.keys(RECIPES));
    for (const c of Object.values(CUISINES)) {
      for (const rid of c.menu) {
        expect(allIds.has(rid)).toBe(true);
      }
    }
    for (const r of RECIPE_LIST) {
      expect(r.sellPrice).toBeGreaterThan(0);
      expect(r.basePrepTime).toBeGreaterThan(0);
      expect(Number.isFinite(r.unlockCost)).toBe(true);
      expect(r.unlockCost).toBeGreaterThanOrEqual(0);
    }
  });

  test('catalogs have unique IDs and finite non-negative costs', () => {
    const lists = [
      STAFF_CATALOG,
      CLOTHING_CATALOG,
      VEHICLE_CATALOG,
      HOUSE_CATALOG,
      FURNITURE_CATALOG,
      FRANCHISE_CATALOG,
      EXPANSIONS,
      CAFE_THEMES,
      MISSIONS,
      ACHIEVEMENTS,
      CITY_ZONES,
    ] as const;
    for (const list of lists) {
      const seen = new Set<string>();
      for (const item of list as readonly Record<string, unknown>[]) {
        const id = String(item.id ?? item.role ?? item.name);
        expect(id.length).toBeGreaterThan(0);
        expect(seen.has(id)).toBe(false);
        seen.add(id);
        for (const key of ['cost', 'price', 'hireCost']) {
          const val = item[key];
          if (typeof val === 'number') {
            expect(Number.isFinite(val)).toBe(true);
            expect(val).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });
});
