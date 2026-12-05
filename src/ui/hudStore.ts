import { useRef, useSyncExternalStore } from 'react';
import type { EngineHudSnapshot } from '../game/types';

/**
 * The engine publishes a HUD snapshot ~18 times a second. Keeping it in React state at the top of
 * App re-rendered the whole UI on every snapshot. Instead the snapshot lives in this tiny store and
 * each piece of UI subscribes to just the part it shows, so App only re-renders when one of the few
 * values it uses actually changes, and the fast-changing bits (bubbles, order list, streak bar)
 * re-render on their own.
 */
export interface HudStore {
  get(): EngineHudSnapshot;
  set(snapshot: EngineHudSnapshot): void;
  subscribe(listener: () => void): () => void;
}

export function createHudStore(initial: EngineHudSnapshot): HudStore {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => snapshot,
    set(next) {
      snapshot = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Shallow equality for flat objects (and null / undefined). */
export function shallowEqual<T>(a: T, b: T): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a as object);
  const kb = Object.keys(b as object);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    if (!Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) return false;
  }
  return true;
}

/**
 * Subscribes to a slice of the HUD snapshot. The component re-renders only when `equal` says the
 * selected value changed (by default: identity, so primitives compare by value).
 */
export function useHudSelector<T>(
  store: HudStore,
  select: (s: EngineHudSnapshot) => T,
  equal: (a: T, b: T) => boolean = Object.is
): T {
  const cache = useRef<{ snap: EngineHudSnapshot; select: (s: EngineHudSnapshot) => T; value: T } | null>(null);
  const getSelection = () => {
    const snap = store.get();
    const c = cache.current;
    if (c && c.snap === snap && c.select === select) return c.value;
    const value = select(snap);
    if (c && equal(c.value, value)) {
      // Same value: keep the previous reference so React sees no change
      c.snap = snap;
      c.select = select;
      return c.value;
    }
    cache.current = { snap, select, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, getSelection, getSelection);
}
