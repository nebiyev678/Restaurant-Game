import { describe, expect, test } from 'bun:test';
import {
  applyChallengeProgress,
  applyQuickGoalProgress,
  computeOfflineEarnings,
  createInitialSaveState,
  DAILY_LOGIN_REWARDS,
  FRANCHISE_CATALOG,
  generateDailyChallenges,
  generateQuickGoal,
  getDailyLoginStatus,
  getEquipmentUpgradeCost,
  getStaffDailySalary,
  getTotalDailyPayroll,
  getXpForNextLevel,
  OFFLINE_CAP_MINUTES,
  OFFLINE_EFFICIENCY,
  qualityStars,
  STAFF_CATALOG,
} from '../src/game/data';
import type { HiredStaff, QuickGoalState } from '../src/game/types';

describe('new career', () => {
  test('starts with the documented money, level and menu', () => {
    const s = createInitialSaveState();
    expect(s.restaurantCash).toBe(500);
    expect(s.personalWallet).toBe(120);
    expect(s.restaurantLevel).toBe(1);
    expect(s.unlockedRecipes).toEqual(['burger', 'fries']);
    expect(s.staff).toEqual([]);
  });

  test('every number in a new save is finite (nothing can show NaN)', () => {
    const walk = (v: unknown, path: string) => {
      if (typeof v === 'number') expect({ path, ok: Number.isFinite(v) }).toEqual({ path, ok: true });
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
    };
    walk(createInitialSaveState(), 'save');
  });
});

describe('progression curves', () => {
  test('XP needed grows with every level and stays finite up to level 200', () => {
    for (let lv = 1; lv < 200; lv++) {
      expect(getXpForNextLevel(lv + 1)).toBeGreaterThan(getXpForNextLevel(lv));
      expect(Number.isFinite(getXpForNextLevel(lv))).toBe(true);
    }
  });

  test('equipment upgrades get more expensive with level', () => {
    for (let lv = 1; lv < 30; lv++) expect(getEquipmentUpgradeCost('grill', lv + 1)).toBeGreaterThan(getEquipmentUpgradeCost('grill', lv));
  });

  test('staff wage rises 12% per level; payroll is the sum', () => {
    const role = STAFF_CATALOG[0].role;
    const a: HiredStaff = { id: 'a', role, name: 'A', level: 1, xp: 0, speedMultiplier: 1 };
    const b: HiredStaff = { ...a, id: 'b', level: 3 };
    expect(getStaffDailySalary(b)).toBe(Math.round(STAFF_CATALOG[0].dailySalary * 1.24));
    expect(getTotalDailyPayroll([a, b])).toBe(getStaffDailySalary(a) + getStaffDailySalary(b));
    expect(getTotalDailyPayroll([])).toBe(0);
  });

  test('dish stars by quality', () => {
    expect(qualityStars(1.0)).toBe(1);
    expect(qualityStars(1.15)).toBe(2);
    expect(qualityStars(1.3)).toBe(3);
  });
});

describe('daily login bonus', () => {
  const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

  test('first claim pays day 1', () => {
    const st = getDailyLoginStatus({ streak: 0, lastClaimDate: null, totalDaysClaimed: 0 }, at(2026, 12, 15));
    expect(st).toMatchObject({ canClaim: true, nextStreak: 1, rewardCash: DAILY_LOGIN_REWARDS[0].cash, streakBroken: false });
  });

  test('cannot claim twice on the same day', () => {
    const st = getDailyLoginStatus({ streak: 1, lastClaimDate: '2026-12-15', totalDaysClaimed: 1 }, at(2026, 12, 15));
    expect(st.canClaim).toBe(false);
  });

  test('consecutive days build the streak, also across a month and year end', () => {
    expect(getDailyLoginStatus({ streak: 3, lastClaimDate: '2026-12-31', totalDaysClaimed: 3 }, at(2027, 1, 1)).nextStreak).toBe(4);
    expect(getDailyLoginStatus({ streak: 2, lastClaimDate: '2026-02-28', totalDaysClaimed: 2 }, at(2026, 3, 1)).nextStreak).toBe(3);
  });

  test('a missed day resets the streak', () => {
    const st = getDailyLoginStatus({ streak: 5, lastClaimDate: '2026-12-10', totalDaysClaimed: 5 }, at(2026, 12, 15));
    expect(st).toMatchObject({ nextStreak: 1, streakBroken: true });
  });

  test('after day 7 the reward keeps the day-7 amount plus a loyalty bonus', () => {
    const st = getDailyLoginStatus({ streak: 9, lastClaimDate: '2026-12-14', totalDaysClaimed: 9 }, at(2026, 12, 15));
    expect(st.rewardCash).toBe(DAILY_LOGIN_REWARDS[6].cash + 3 * 150);
  });
});

describe('offline earnings', () => {
  const fr = FRANCHISE_CATALOG[0];
  const base = { ownedFranchises: [fr.id], ownedRestaurants: [], restaurantLevel: 1 };
  const now = 1_800_000_000_000;

  test('nothing without passive income or without a last-seen time', () => {
    expect(computeOfflineEarnings({ ownedFranchises: [], lastSeenAt: now - 3_600_000 }, now)).toBeNull();
    expect(computeOfflineEarnings({ ...base, lastSeenAt: null }, now)).toBeNull();
  });

  test('nothing for less than 2 minutes away', () => {
    expect(computeOfflineEarnings({ ...base, lastSeenAt: now - 60_000 }, now)).toBeNull();
  });

  test('pays 50% for the time away', () => {
    const r = computeOfflineEarnings({ ...base, lastSeenAt: now - 60 * 60_000 }, now)!;
    expect(r.cappedMinutes).toBe(60);
    expect(r.amount).toBe(Math.round(fr.incomePerMinute * 60 * OFFLINE_EFFICIENCY));
  });

  test('capped at 8 hours, even after weeks away', () => {
    const r = computeOfflineEarnings({ ...base, lastSeenAt: now - 30 * 24 * 3_600_000 }, now)!;
    expect(r.cappedMinutes).toBe(OFFLINE_CAP_MINUTES);
  });

  test('a clock set backwards pays nothing (no negative money)', () => {
    expect(computeOfflineEarnings({ ...base, lastSeenAt: now + 5 * 3_600_000 }, now)).toBeNull();
  });
});

describe('goals and challenges', () => {
  test('quick goals: progress counts up and stops at the target', () => {
    const goal = { ...generateQuickGoal(0, 1, ['burger', 'fries'], 'burger'), kind: 'serve_orders' as const, target: 3, progress: 0 };
    let st: QuickGoalState = { completed: 0, current: goal };
    for (let i = 0; i < 10; i++) st = applyQuickGoalProgress(st, { kind: 'serve_orders', amount: 1 });
    expect(st.current!.progress).toBe(3);
  });

  test('quick goals: an unrelated event changes nothing (same object back)', () => {
    const st = { completed: 0, current: { ...generateQuickGoal(0, 1, ['burger'], null), kind: 'serve_orders' as const } };
    expect(applyQuickGoalProgress(st, { kind: 'clean_tables', amount: 1 })).toBe(st);
  });

  test('quick goals are deterministic and have positive targets and rewards for every level', () => {
    for (let lv = 1; lv <= 60; lv += 7) {
      for (let i = 0; i < 20; i++) {
        const g = generateQuickGoal(i, lv, ['burger', 'fries'], 'burger');
        expect(g).toEqual(generateQuickGoal(i, lv, ['burger', 'fries'], 'burger'));
        expect(g.target).toBeGreaterThan(0);
        expect(g.reward).toBeGreaterThan(0);
      }
    }
  });

  test('daily challenges: three per day, progress capped', () => {
    const s = createInitialSaveState();
    const state = generateDailyChallenges('2026-12-15', s.restaurantLevel, s.unlockedRecipes);
    expect(state.items).toHaveLength(3);
    let cur = state;
    for (const c of state.items) {
      for (let i = 0; i < 50; i++) {
        cur = applyChallengeProgress(cur, c.kind === 'serve_recipe'
          ? { kind: 'serve_recipe', recipeIds: [c.recipeId!] }
          : c.kind === 'reach_streak' ? { kind: 'reach_streak', value: 99 } : { kind: c.kind, amount: 1000 } as never);
      }
    }
    for (const c of cur.items) expect(c.progress).toBe(c.target);
  });
});
