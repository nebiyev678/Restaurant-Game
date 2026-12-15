import type { SaveState } from './types';
import { createEmptyLayout } from './decor';

/** localStorage key of the player's career. Never change it: every existing save lives under it. */
export const STORAGE_KEY = 'restaurant_empire_save_v1';

/** Keeps a copy of the current save under a backup key, so a reset never throws a career away. */
export function backupSave(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    localStorage.setItem(`${STORAGE_KEY}_corrupt_${Date.now()}`, raw);
    return true;
  } catch {
    return false; // storage unavailable
  }
}

/** Fields that may legitimately be null even though the new-game value is not. */
const NULLABLE = new Set<string>(['dailySpecial', 'current']);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** True when `value` has the same kind of value as the new-game `ref` (finite number, string, list…). */
function sameKind(ref: unknown, value: unknown): boolean {
  if (typeof ref === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (typeof ref === 'string' || typeof ref === 'boolean') return typeof value === typeof ref;
  if (Array.isArray(ref)) return Array.isArray(value);
  if (isPlainObject(ref)) return isPlainObject(value);
  return true; // null / undefined in a new game: no rule to check against
}

/**
 * Puts back the new-game value for any save field whose type is wrong (a number stored as text,
 * a list stored as a number…), one level deep. Such a field used to crash the game on every start,
 * and Restart loaded the same save again, so the player was locked out. Valid fields are untouched.
 */
export function repairSaveTypes(state: SaveState, base: SaveState): SaveState {
  const out = state as unknown as Record<string, unknown>;
  const ref = base as unknown as Record<string, unknown>;
  for (const key of Object.keys(ref)) {
    const value = out[key];
    if (value === null && NULLABLE.has(key)) continue;
    if (!sameKind(ref[key], value)) {
      out[key] = ref[key];
      continue;
    }
    const refObj = ref[key];
    if (isPlainObject(refObj) && isPlainObject(value)) {
      for (const sub of Object.keys(refObj)) {
        const subValue = value[sub];
        if (subValue === null && NULLABLE.has(sub)) continue;
        if (!sameKind(refObj[sub], subValue)) value[sub] = refObj[sub];
      }
    }
  }
  if (out.activeVehicleId !== null && typeof out.activeVehicleId !== 'string') out.activeVehicleId = null;
  // Hired staff: drop entries that aren't a staff member, mend their numbers
  out.staff = (out.staff as unknown[])
    .filter((m): m is Record<string, unknown> => isPlainObject(m) && typeof m.id === 'string' && typeof m.role === 'string')
    .map((m) => ({
      ...m,
      name: typeof m.name === 'string' ? m.name : 'Chef',
      level: Number.isFinite(m.level) ? m.level : 1,
      xp: Number.isFinite(m.xp) ? m.xp : 0,
      speedMultiplier: Number.isFinite(m.speedMultiplier) ? m.speedMultiplier : 1,
    }));
  // The room design is not part of a new game, so it is checked on its own
  if (out.layout !== undefined) {
    const layout = out.layout;
    if (!isPlainObject(layout)) {
      out.layout = undefined; // the engine lays out a fresh room
    } else {
      const fresh = createEmptyLayout() as unknown as Record<string, unknown>;
      for (const k of Object.keys(fresh)) {
        if (!sameKind(fresh[k], layout[k])) layout[k] = fresh[k];
      }
      layout.items = (layout.items as unknown[])
        .filter(
          (it): it is Record<string, unknown> =>
            isPlainObject(it) && typeof it.item === 'string' && Number.isFinite(it.x) && Number.isFinite(it.z),
        )
        .map((it) => (Number.isFinite(it.rot) ? it : { ...it, rot: 0 }));
    }
  }
  return state;
}
