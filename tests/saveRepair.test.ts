import { describe, expect, test } from 'bun:test';
import { createInitialSaveState } from '../src/game/data';
import { repairSaveTypes } from '../src/game/saveStorage';
import type { SaveState } from '../src/game/types';

const fresh = () => createInitialSaveState();
/** A save as it may look after weeks of play: every field filled in with valid values. */
function progressedSave(): SaveState {
  const s = fresh();
  return {
    ...s,
    restaurantCash: 48210,
    personalWallet: 3120,
    restaurantLevel: 14,
    xp: 412,
    reputation: 4.6,
    cleanliness: 73,
    dayNumber: 41,
    unlockedRecipes: ['burger', 'fries', 'pizza'] as SaveState['unlockedRecipes'],
    staff: [{ id: 's1', role: 'chef', name: 'Elena', level: 3, xp: 40, speedMultiplier: 1.3 }] as SaveState['staff'],
    activeVehicleId: 'car_city',
    dailySpecial: null,
    lastSeenAt: 1_760_000_000_000,
    layout: {
      v: 1,
      items: [{ uid: 'a', item: 'plant_classic', x: 1, z: 2, rot: 1 }],
      floor: 'theme',
      wall: 'theme',
      ownedFloors: ['theme'],
      ownedWalls: ['theme'],
      tablesGranted: 4,
    } as SaveState['layout'],
  };
}

describe('repairSaveTypes', () => {
  test('a new-game save is left exactly as it is', () => {
    expect(repairSaveTypes(fresh(), fresh())).toEqual(fresh());
  });

  test('a valid progressed save is left exactly as it is', () => {
    expect(repairSaveTypes(progressedSave(), fresh())).toEqual(progressedSave());
  });

  test('wrong-typed numbers fall back to the new-game value, other fields stay', () => {
    const bad = { ...progressedSave(), reputation: 'zz', cleanliness: NaN, dayNumber: null } as unknown as SaveState;
    const out = repairSaveTypes(bad, fresh());
    expect(out.reputation).toBe(fresh().reputation);
    expect(out.cleanliness).toBe(fresh().cleanliness);
    expect(out.dayNumber).toBe(fresh().dayNumber);
    expect(out.restaurantCash).toBe(48210);
    expect(out.restaurantLevel).toBe(14);
  });

  test('a number where a list belongs is replaced by the new-game list', () => {
    const out = repairSaveTypes({ ...progressedSave(), unlockedRecipes: 5 } as unknown as SaveState, fresh());
    expect(out.unlockedRecipes).toEqual(fresh().unlockedRecipes);
  });

  test('nested values are repaired one level deep', () => {
    const bad = progressedSave() as unknown as Record<string, unknown>;
    bad.equipmentLevels = { ...fresh().equipmentLevels, grill: 'hot' };
    bad.stats = 7;
    const out = repairSaveTypes(bad as unknown as SaveState, fresh());
    expect(out.equipmentLevels.grill).toBe(1);
    expect(out.equipmentLevels.fryer).toBe(1);
    expect(out.stats).toEqual(fresh().stats);
  });

  test('fields that may be empty keep null', () => {
    const s = { ...progressedSave(), dailySpecial: null, quickGoals: { completed: 3, current: null } } as SaveState;
    const out = repairSaveTypes(s, fresh());
    expect(out.dailySpecial).toBeNull();
    expect(out.quickGoals.current).toBeNull();
    expect(out.quickGoals.completed).toBe(3);
  });

  test('staff: broken entries dropped, broken numbers mended', () => {
    const bad = {
      ...progressedSave(),
      staff: [5, { id: 'x' }, { id: 's2', role: 'waiter', name: 7, level: 'two', xp: null, speedMultiplier: Infinity }],
    } as unknown as SaveState;
    const out = repairSaveTypes(bad, fresh());
    expect(out.staff).toHaveLength(1);
    expect(out.staff[0]).toMatchObject({ id: 's2', role: 'waiter', name: 'Chef', level: 1, xp: 0, speedMultiplier: 1 });
  });

  test('a broken layout is dropped; bad decor items are removed', () => {
    expect(repairSaveTypes({ ...progressedSave(), layout: 'bad' } as unknown as SaveState, fresh()).layout).toBeUndefined();
    const s = progressedSave() as unknown as { layout: Record<string, unknown> };
    s.layout.items = [5, { item: 'plant_classic', x: 'a', z: 1 }, { uid: 'u', item: 'plant_classic', x: -2, z: 1 }];
    s.layout.floor = 9;
    const out = repairSaveTypes(s as unknown as SaveState, fresh());
    expect(out.layout!.items).toEqual([{ uid: 'u', item: 'plant_classic', x: -2, z: 1, rot: 0 }]);
    expect(out.layout!.floor).toBe('theme');
  });

  test('activeVehicleId must be text or null', () => {
    expect(repairSaveTypes({ ...progressedSave(), activeVehicleId: 7 } as unknown as SaveState, fresh()).activeVehicleId).toBeNull();
  });
});
