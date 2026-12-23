import { describe, expect, test } from 'bun:test';
import {
  advanceGrandOpening,
  createGrandOpening,
  createInitialSaveState,
  getGrandOpeningReward,
  GRAND_OPENING_TARGET,
  sanitizeGrandOpening,
  withFirstRestaurantGoal,
} from '../src/game/data';

describe('Grand Opening goal', () => {
  test('a new restaurant gets the goal once', () => {
    const first = createGrandOpening('italian', 8, []);
    expect(first).not.toBeNull();
    expect(first!.grandOpening).toEqual({ cuisine: 'italian', served: 0, target: GRAND_OPENING_TARGET, reward: getGrandOpeningReward(8) });
    expect(first!.grandOpeningsGiven).toEqual(['italian']);
    expect(createGrandOpening('italian', 9, first!.grandOpeningsGiven)).toBeNull();
    // older saves have no list yet
    expect(createGrandOpening('italian', 8, undefined)).not.toBeNull();
  });

  test('reward is about twice a quick goal', () => {
    expect(getGrandOpeningReward(8)).toBe(2 * (40 + 8 * 18));
    expect(getGrandOpeningReward(0)).toBe(2 * (40 + 18));
  });

  test('serves count only in that restaurant and stop at the target', () => {
    let go = createGrandOpening('italian', 8, [])!.grandOpening;
    expect(advanceGrandOpening(go, 'bistro')).toBe(go);
    for (let i = 0; i < 15; i++) go = advanceGrandOpening(go, 'italian')!;
    expect(go.served).toBe(GRAND_OPENING_TARGET);
    expect(advanceGrandOpening(null, 'italian')).toBeNull();
    expect(advanceGrandOpening(undefined, 'italian')).toBeNull();
  });

  test('broken saved goals are dropped, good ones kept', () => {
    expect(sanitizeGrandOpening(undefined)).toBeNull();
    expect(sanitizeGrandOpening('x')).toBeNull();
    expect(sanitizeGrandOpening([])).toBeNull();
    expect(sanitizeGrandOpening({ cuisine: 'mars', served: 1, target: 10, reward: 5 })).toBeNull();
    expect(sanitizeGrandOpening({ cuisine: 'italian', served: 'a', target: 10, reward: 5 })).toBeNull();
    expect(sanitizeGrandOpening({ cuisine: 'italian', served: 1, target: 0, reward: 5 })).toBeNull();
    expect(sanitizeGrandOpening({ cuisine: 'italian', served: 40, target: 10, reward: 368 })).toEqual({ cuisine: 'italian', served: 10, target: 10, reward: 368 });
  });

  test('first restaurant: new players get the goal when the tutorial ends, only once', () => {
    const s = createInitialSaveState();
    const a = withFirstRestaurantGoal(s);
    expect(a.grandOpening?.cuisine).toBe('bistro');
    expect(a.grandOpeningsGiven).toEqual(['bistro']);
    // replaying the tutorial later gives nothing new
    const b = withFirstRestaurantGoal({ ...a, grandOpening: null });
    expect(b.grandOpening).toBeNull();
    // players who already served 10 guests don't get it
    const veteran = { ...s, stats: { ...s.stats, customersServed: 25 } };
    expect(withFirstRestaurantGoal(veteran)).toBe(veteran);
    // not in a later restaurant
    const rome = { ...s, activeCuisine: 'italian' as const };
    expect(withFirstRestaurantGoal(rome)).toBe(rome);
  });
});
