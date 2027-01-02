import { describe, expect, test } from 'bun:test';
import {
  createInitialSaveState,
  getRestaurantCapacity,
  getStaffHireCost,
  getStaffLimits,
  getStaffLimitsFor,
  STAFF_CATALOG,
  trimStaffToLimits,
} from '../src/game/data';
import type { HiredStaff, StaffRole } from '../src/game/types';

const member = (id: string, role: StaffRole, level = 1, xp = 0): HiredStaff => ({ id, role, name: id, level, xp, speedMultiplier: 1 });
const total = (l: Record<StaffRole, number>) => Object.values(l).reduce((a, b) => a + b, 0);

describe('staff limits grow with tables and machines', () => {
  test('limits at the start, middle and full size', () => {
    expect(getStaffLimitsFor(3, 2)).toEqual({ chef: 2, waiter: 2, cleaner: 1, cashier: 1, driver: 1, manager: 1 });
    expect(getStaffLimitsFor(8, 4)).toEqual({ chef: 4, waiter: 4, cleaner: 2, cashier: 1, driver: 2, manager: 1 });
    expect(getStaffLimitsFor(12, 6)).toEqual({ chef: 6, waiter: 6, cleaner: 3, cashier: 2, driver: 3, manager: 1 });
    expect(total(getStaffLimitsFor(12, 6))).toBe(21);
  });

  test('a new machine adds a chef place, more tables add the others', () => {
    const a = getStaffLimitsFor(5, 2);
    const b = getStaffLimitsFor(5, 3);
    expect(b.chef).toBe(a.chef + 1);
    expect(b.waiter).toBe(a.waiter);
    const c = getStaffLimitsFor(8, 3);
    expect(c.waiter).toBeGreaterThan(b.waiter);
    expect(c.chef).toBe(b.chef);
    // never zero, even in odd states
    expect(getStaffLimitsFor(0, 0).chef).toBe(1);
    expect(getStaffLimitsFor(0, 0).waiter).toBe(1);
  });

  test('a new game: 3 tables, 2 machines', () => {
    const s = createInitialSaveState();
    expect(getRestaurantCapacity(s)).toEqual({ tables: 3, machines: 2 });
    expect(getStaffLimits(s).chef).toBe(2);
    expect(s.staffLimitsApplied).toBe(true);
  });

  test('hire price is unchanged (35% more each)', () => {
    expect(getStaffHireCost(320, 0)).toBe(320);
    expect(getStaffHireCost(320, 1)).toBe(432);
    expect(getStaffHireCost(320, 2)).toBe(Math.round(320 * 1.35 * 1.35));
  });
});

describe('one-time clean-up of an over-full team', () => {
  const limits = getStaffLimitsFor(3, 2); // 2 chefs, 2 waiters, 1 cleaner...
  const chef = STAFF_CATALOG.find((d) => d.role === 'chef')!;
  const waiter = STAFF_CATALOG.find((d) => d.role === 'waiter')!;

  test('highest levels stay, the rest go home with their hire price back', () => {
    const staff = [
      member('c1', 'chef', 1), member('c2', 'chef', 5), member('c3', 'chef', 3, 10), member('c4', 'chef', 3, 40), member('c5', 'chef', 1),
      member('w1', 'waiter', 2),
    ];
    const r = trimStaffToLimits(staff, limits);
    expect(r.staff.map((m) => m.id).sort()).toEqual(['c2', 'c4', 'w1']);
    expect(r.removed).toBe(3);
    // the 3rd, 4th and 5th chef places are refunded
    expect(r.refund).toBe(getStaffHireCost(chef.hireCost, 2) + getStaffHireCost(chef.hireCost, 3) + getStaffHireCost(chef.hireCost, 4));
  });

  test('a team within the limits is left alone', () => {
    const staff = [member('c1', 'chef'), member('w1', 'waiter'), member('w2', 'waiter')];
    const r = trimStaffToLimits(staff, limits);
    expect(r.removed).toBe(0);
    expect(r.refund).toBe(0);
    expect(r.staff).toEqual(staff);
  });

  test('a crowded save like the tester screenshot (about 40 staff)', () => {
    const staff: HiredStaff[] = [];
    for (let i = 0; i < 18; i++) staff.push(member(`c${i}`, 'chef', 1 + (i % 4)));
    for (let i = 0; i < 16; i++) staff.push(member(`w${i}`, 'waiter'));
    for (let i = 0; i < 6; i++) staff.push(member(`k${i}`, 'cleaner'));
    const r = trimStaffToLimits(staff, limits);
    expect(r.staff.length).toBe(2 + 2 + 1);
    expect(r.removed).toBe(40 - 5);
    expect(r.staff.filter((m) => m.role === 'chef').every((m) => m.level === 4)).toBe(true);
    let expected = 0;
    for (let k = 2; k < 16; k++) expected += getStaffHireCost(waiter.hireCost, k);
    expect(r.refund).toBeGreaterThan(expected);
  });
});
