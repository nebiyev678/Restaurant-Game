import { describe, expect, test } from 'bun:test';
import {
  DAY_CLOCK_RATE,
  RUSH_WARNING_SECONDS,
  RUSH_WINDOWS,
  getRushWindow,
  getUpcomingRush,
  playSecondsUntil,
} from '../src/game/data';

const at = (h: number, m = 0) => (h * 60 + m) / (24 * 60);

describe('rush hours', () => {
  test('lunch 11:00-14:00 and dinner 19:30-22:30', () => {
    expect(getRushWindow(at(10, 59))).toBeNull();
    expect(getRushWindow(at(11, 0))?.id).toBe('lunch');
    expect(getRushWindow(at(13, 50))?.id).toBe('lunch');
    expect(getRushWindow(at(14, 0))).toBeNull();
    expect(getRushWindow(at(19, 20))).toBeNull();
    expect(getRushWindow(at(19, 30))?.id).toBe('dinner');
    expect(getRushWindow(at(22, 30))).toBeNull();
    expect(getRushWindow(at(3, 0))).toBeNull();
  });

  test('each rush lasts about 30 seconds of play, with at least 45 s of calm play between rushes', () => {
    for (const w of RUSH_WINDOWS) {
      const secs = (w.end - w.start) / DAY_CLOCK_RATE;
      expect(secs).toBeGreaterThan(25);
      expect(secs).toBeLessThan(35);
    }
    const betweenLunchAndDinner = (RUSH_WINDOWS[1].start - RUSH_WINDOWS[0].end) / DAY_CLOCK_RATE;
    const overnight = (1 - RUSH_WINDOWS[1].end + RUSH_WINDOWS[0].start) / DAY_CLOCK_RATE;
    expect(betweenLunchAndDinner).toBeGreaterThan(45);
    expect(overnight).toBeGreaterThan(90);
  });

  test('the warning comes only in the last seconds before a rush', () => {
    const lead = RUSH_WARNING_SECONDS * DAY_CLOCK_RATE;
    expect(getUpcomingRush(at(11) - lead / 2)?.id).toBe('lunch');
    expect(getUpcomingRush(at(11) - lead * 2)).toBeNull();
    expect(getUpcomingRush(at(12, 30))).toBeNull();
    expect(getUpcomingRush(at(19, 30) - lead / 2)?.id).toBe('dinner');
  });

  test('seconds left count down to the end, never below zero', () => {
    const lunch = RUSH_WINDOWS[0];
    expect(playSecondsUntil(lunch.start, lunch.end)).toBeCloseTo((lunch.end - lunch.start) / DAY_CLOCK_RATE, 5);
    expect(playSecondsUntil(at(16), lunch.end)).toBe(0);
  });
});
