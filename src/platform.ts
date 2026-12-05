/**
 * Where the game is running and which build options are on.
 */

/**
 * True inside the Android app (Capacitor's native WebView injects `window.Capacitor` before any
 * game script runs), false on the website / installed PWA.
 */
export const IS_NATIVE_APP: boolean =
  typeof window !== 'undefined' &&
  Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

/**
 * Hidden tester panel (+$10,000, +1 level, jump to any restaurant). Off in normal builds, so the
 * Play Store app and the public website never have it. On in the dev server and in builds made
 * with VITE_TESTER_TOOLS=true (the sideload test APK from GitHub Actions sets it).
 */
export const TESTER_TOOLS_ENABLED: boolean = import.meta.env.DEV || import.meta.env.VITE_TESTER_TOOLS === 'true';
