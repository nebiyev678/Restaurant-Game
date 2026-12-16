# Restaurant Empire: Android Game Audit (Phase 1, with Phase 2 status)

**Date:** 2026-12-15
**Branch audited:** `claude/practical-goodall-z8jfxh` (includes v1.0.1 tutorial-pill fix and v1.0.2 shadow/ring fix)
**Scope:** architecture, bugs, security, performance, Android compatibility, Google Play compliance
**Rule followed:** investigation only. No project file was changed, except for creating this report.

## How this audit was done

| Method | What it covered |
|---|---|
| Static reading of the source | `src/App.tsx`, `src/game/*`, `src/components/*`, `vite.config.ts`, `capacitor.config.*`, `package.json`, CI workflow `.github/workflows/android-release.yml` |
| Type check | `tsc --noEmit` passes. `tsc --strictNullChecks` also gives 0 errors. |
| Dependency audit | `bun audit` |
| Runtime tests in headless Chromium | A scratch copy of the game (outside the repo), served with `vite preview`, driven by Playwright scripts. The scripts measured GPU memory counters (`renderer.info`), heap use, draw calls, console errors, save/load round trips, malformed-save injection, back button, backgrounding, and text overflow at 360×780, 320×640 and 800×360 (landscape). |
| Release build inspection | Signed v1.0.2 AAB and test APK: merged manifest, permissions, packaged assets |

**Evidence labels used below:**
- **CONFIRMED**: reproduced at runtime or proven directly by the code.
- **SUSPECTED**: strong code evidence, but not reproduced.
- **NEEDS DEVICE**: cannot be judged without a real Android phone.

Headless Chromium uses a software GPU (SwiftShader). Performance numbers below are therefore **counts** (draw calls, triangles, textures), not FPS.

---

## Phase 2 status (updated 2026-12-15, build v1.0.4)

Details of every fix and test are in `ANDROID_GAME_FIX_REPORT.md`. The original findings below are kept unchanged for reference.

| ID | Severity | Status | Note |
|---|---|---|---|
| AUD-001 | High | **FIXED, verified** | textures flat at 101 after 20 rebuilds (was 942) |
| AUD-002 | High | **FIXED, verified** | 18/18 damaged-save cases play; "Start a new game" after a repeat crash |
| AUD-003 | Medium | **FIXED, verified** | only real WebGL failures show the graphics screen |
| AUD-004 | Medium | **FIXED, verified** | audio suspended and music timer stopped in the background |
| AUD-005 | Medium | NOT FIXED | chef model kept, at the owner's request; decor merging needs real-phone FPS first (Phase 3) |
| AUD-006 | Medium | OPEN: owner decision | portrait only, or both orientations |
| AUD-007 | Low | OPEN: owner decision | gameplay balance, left unchanged |
| AUD-008 | Low | **FIXED, verified** | closing during the flash starts the dish once, at once |
| AUD-009 | Low | **FIXED, verified** | no save from the title screen before a career starts |
| AUD-010 | Low | **FIXED, verified** | one-time notice after an unreadable save was replaced |
| AUD-011 | Low | **FIXED, verified** | 394 KB image removed from the app |
| AUD-012 | Low | **FIXED, verified** | 8 unused packages and the AI Studio leftovers removed |
| AUD-013 | Low | **FIXED, verified** | ~1,250 lines of unused code removed; 3 unused callback parameters kept |
| AUD-014 | Low | NOT A BUG | both joysticks are used (touch / desktop) |
| AUD-015 | Low | NOT FIXED | low gain for local files; see the fix report |
| AUD-016 | Low | **FIXED, verified** | `THREE.Clock` replaced. The ReadPixels warning comes from the test browser, not the game. |
| AUD-017 | Low | **CONFIRMED, then FIXED** | rings were at 0.06/0.07 under the 0.110 floor; now 0.14/0.135 |
| AUD-018 | Low | **FIXED** | `dispose()` frees textures |
| AUD-019 | Low | NOT A BUG | bounded pool; left as is |
| AUD-020 | Low | ACCEPTED | fine for an offline game without purchases |
| AUD-021 | Low | **PARTLY FIXED** | critical and high fixed (7 → 4); 4 moderate remain in build-only tools |
| AUD-022 | Info | OK | no change needed |
| AUD-023 | Low | ACCEPTED | keep `allowBackup` for players changing phones |
| AUD-024, 025, 030, 033 | Info | OK | no change needed |
| AUD-026, 027, 028, 029 | Low/Medium | ONGOING | release-process notes; v1.0.4 uses version code 5 |
| AUD-031 | Medium | **FIXED in Phase 3, phone check pending** | the Android app had no back handler (back left the game); now routed through `@capacitor/app`. See `ANDROID_GAME_STRESS_TEST_REPORT.md` P3-BUG-01 |
| AUD-032 | Low | NEEDS DEVICE | edge-to-edge |
| DEV-01 … DEV-10 | — | NEEDS DEVICE | to run during closed testing |

---

## 1. Critical release blockers

**None found.** The game starts, plays, saves, restores and handles the back button correctly in all tested flows. The High issues below should still be fixed before **production** release. They do not block the current closed test.

---

## 2. High-priority bugs

### AUD-001: GPU texture leak every time the restaurant is rebuilt
- **Status:** CONFIRMED (measured)
- **Severity:** High
- **Location:**
  - `src/game/worldEngine.ts`: `rebuildRestaurant()` (line ~1641), called from `syncDynamicWorld()` (line ~1517, rebuild at ~1551).
  - `src/game/dispose.ts`: `disposeObject()`, which frees geometry only.
- **Description:** Each rebuild of the restaurant leaves about **42 GPU textures** behind. The game rebuilds the restaurant after buying equipment, a theme, an expansion or a cuisine, and when the tier changes.
- **Root cause:**
  - `disposeObject()` frees geometries only, on purpose, because many materials and textures are shared caches.
  - Several decor builders, however, create a fresh `THREE.CanvasTexture` every time they are called. Examples: `cozyDecor.ts:263/323`, `cuisineDecor.ts:52/179`, `decorModels.ts:253/300/665/905/1365/1466`, `kitchenDecor.ts:32`, `equipmentLooks.ts:163/192/329`, `models.ts:508-515/592-599/630/668`.
  - These per-call textures are never disposed.
- **Measured:** `renderer.info.memory.textures` went 101 → 312 → 522 → 732 → 942 after 5 / 10 / 15 / 20 forced rebuilds. Geometry count stayed flat.
- **Impact:**
  - GPU memory grows during long sessions with many purchases.
  - On low-RAM phones this can cause a WebGL context loss or the WebView being killed. The game then reloads from the last save.
- **Steps to reproduce:** In a running game, call `engine.syncDynamicWorld(true)` repeatedly, or buy several items, and watch `renderer.info.memory.textures`.
- **Recommended fix:** Pick one of these:
  - Cache the per-call canvas textures by key, as `glowTex` and `brushedTex` already are.
  - Or mark textures as owned (`texture.userData.owned = true`) and have `disposeObject` dispose owned textures and materials during `rebuildRestaurant`.
  - Then re-run the rebuild counter test. The texture count should stay flat.

### AUD-002: A malformed save field crashes the game into a restart loop (soft-lock)
- **Status:** CONFIRMED (reproduced)
- **Severity:** High
- **Location:**
  - `src/App.tsx`: `loadSavedState()` (lines ~215-335). The `...parsed` spread passes through fields with the wrong type.
  - Crash sites include:
    - `App.tsx:2095` and `App.tsx:2242`: `save.reputation.toFixed`
    - `ManagementDrawers.tsx:218/692` and `LockedEquipmentPopup.tsx:21`: `save.unlockedRecipes.includes`
    - `worldEngine.ts:2297`: `ensureLayout()` iterates `layout.items`
- **Description:** `loadSavedState` validates only some fields: cash, wallet, level, theme and line arrays, expansions, and staff. Other fields are copied as stored. If one of them has the wrong type, the game crashes.
- **Reproduced (one bad field per run):**

  | Bad field | Result |
  |---|---|
  | `reputation: "zz"` | React crash → ErrorBoundary "Something went wrong". **Restart reloads the same save → same crash.** The player is stuck unless they clear app data. |
  | `unlockedRecipes: 5` | Crash. The 3D engine also fails with `unlockedRecipes.includes is not a function`. |
  | `layout: "bad"` | The engine throws `items is not iterable`. The player sees the misleading **"can't show the 3D restaurant"** graphics screen (see AUD-003). |
  | `staff`, `ownedCars`, `dayNumber:null`, `cleanliness:"dirty"`, `guideStep:99`, `restaurantLevel:-5`, `ownedClothes`, `today`, `stats` | Handled without problems. |

- **How it can happen in real life:**
  - A save written by an older or newer app version whose field shape changed.
  - Partial or garbled storage after a crash or OS kill.
  - User tampering.

  A fully broken JSON save is handled correctly: it is backed up to `_corrupt_<ts>` and the game starts fresh.
- **Recommended fix:**
  - Type-check every field in `loadSavedState`, falling back to the default when the type is wrong. For example: `typeof reputation === 'number' && isFinite(...)`, `Array.isArray(unlockedRecipes)`, and an `Array.isArray(layout?.items)` shape check.
  - Make the ErrorBoundary "Restart" offer "Start fresh (backup kept)" after a repeated crash, so a bad save can never lock the player out.

---

## 3. Medium-priority bugs

### AUD-003: Any engine start-up error is reported as "your phone can't show 3D"
- **Status:** CONFIRMED (seen with AUD-002 `layout` case)
- **Severity:** Medium
- **Location:** `src/App.tsx` ~lines 688-697 (`try { new RestaurantWorldEngine(...) } catch { setGraphicsFailed(true) }`)
- **Root cause:** The catch block does not tell a missing-WebGL error apart from a bug in game code. Data errors therefore show the "no WebGL" screen.
- **Impact:** Misleading message and wrong player support reports. A real bug is hidden as a "device problem".
- **Recommended fix:**
  - Show the graphics-failure screen only when WebGL context creation fails.
  - For other errors, show the normal error screen with the "start fresh" option.

### AUD-004: The audio engine keeps running while the app is in the background
- **Status:** CONFIRMED (code). Battery effect NEEDS DEVICE.
- **Severity:** Medium
- **Location:** `src/game/audio.ts`: visibility handler (~line 164), music scheduler `setInterval(..., 120)` (~line 243), resume logic (~line 224).
- **Root cause:**
  - On `visibilitychange` the code only sets the music gain to 0.
  - The `AudioContext` is never `suspend()`ed.
  - The 120 ms music scheduler keeps running.
  - After the OS suspends audio (for example a phone call), the context is resumed only when a sound effect plays.
- **Impact:**
  - Extra CPU and battery use in the background.
  - Music may stay silent after a phone call until the next sound effect.
- **Recommended fix:**
  - When the app is hidden, call `ctx.suspend()` and clear the scheduler.
  - When it is visible again, call `ctx.resume()` and restart the scheduler.

### AUD-005: High rendering load for mid- and low-end phones
- **Status:** CONFIRMED (counts). FPS impact NEEDS DEVICE.
- **Severity:** Medium
- **Location:** `src/game/worldEngine.ts` (scene construction), `src/game/mobile.ts` (quality presets), `public/models/chef/chef.glb`
- **Measured (headless, 400×800):**
  - About **570 draw calls and 201k triangles** at start; about **700 draw calls and 225k triangles** in play.
  - 1,564 scene objects; 65 shader programs.
- **Contributing factors:**
  - `chef.glb` is **3.2 MB** with 20 skinned meshes, 20 skins, 20 materials, 57.8k triangles and 12 animations, uncompressed. That is 20 skinned draw calls for one character.
  - Many small decor meshes are not merged or instanced.
  - Shadow map up to 2048² on the "high" preset.
- **Recommended fix:**
  - Merge the chef into 1-3 skinned meshes and use a texture atlas.
  - Compress with meshopt or Draco (gltf-transform).
  - Merge static decor per room, or use `InstancedMesh`.
  - Check that the quality preset picks "low" on weak GPUs.

### AUD-006: No orientation lock or landscape handling
- **Status:** CONFIRMED (no code). Landscape UI test passed.
- **Severity:** Medium (product decision)
- **Location:**
  - The Capacitor/Android config sets no `screenOrientation`. `android/` is generated in CI (`npx cap add android`), so no lock is applied.
  - PWA manifest `orientation: "any"` in `vite.config.ts`.
- **Finding:** Landscape at 800×360 showed **0 text-overflow problems** on every screen tested: title, all tutorial steps, folded pill, daily bonus, HUD, money details, cooking station, pause menu and pop-ups. The layout was not designed for landscape, though.
- **Recommended fix:** Decide on portrait only and set `android:screenOrientation="portrait"` via a CI manifest patch, or officially support both. Play Store screenshots are portrait.

---

## 4. Low-priority improvements

| ID | Status | Issue | Location | Recommended fix |
|---|---|---|---|---|
| AUD-007 | CONFIRMED | Cooking is free when cash is below the ingredient cost. The cost is clamped (`Math.max(0, cash - cost)`) instead of blocking the cook. Possibly intentional as a "never stuck" mechanic. | `src/App.tsx` ~line 1700 | Decide the design. If unintended, block or warn when cash < cost. |
| AUD-008 | CONFIRMED (code) | Cooking mini-game result fires 450 ms after finishing even if the modal was closed in that window | `src/components/CookingMiniGame.tsx:118` | Store the timeout id and clear it on unmount or close. |
| AUD-009 | CONFIRMED | A save is written on the title screen for a brand-new player within 10 s, so "Continue" can appear without the player starting a game | `src/App.tsx` autosave interval ~1505-1542 | Skip autosave until the player has started or continued a game. |
| AUD-010 | CONFIRMED | Corrupt save is reset silently. The backup is kept, but the player is not told their progress was reset. | `src/App.tsx` `loadSavedState` | Show a one-time notice. |
| AUD-011 | CONFIRMED | Unused 394 KB image ships in the web build and APK (`main_chef_character_1795611003653.jpg`) | `src/assets/images/`, copied by the `copy-unbundled-src-assets` plugin in `vite.config.ts` | Delete it, or exclude it from the copy plugin. |
| AUD-012 | CONFIRMED | Unused dependencies left over from the AI Studio template: `@google/genai`, `express`, `dotenv`, `motion`, `@types/express`, `tsx`, `esbuild`, `autoprefixer`. Also `metadata.json` (Gemini server capability), `.env.example` (Gemini key placeholder), and package name `react-example` v0.0.0. `manualChunks` still references `motion`. | `package.json`, `metadata.json`, `.env.example`, `vite.config.ts` | Remove them. Smaller install and smaller attack surface. Removing `motion` from `manualChunks` will not change the bundle. |
| AUD-013 | CONFIRMED | Dead code. Unused exports: `starterApartmentLamps`, `createVeggieCrateShelf`, `foodModelsLoaded`, `isTutorialActive`, and 13 unused `models.ts` creators (e.g. `createBrickTexture`, `createRoadTexture`, `createStreetLampMesh`…). Unused locals: `App.tsx:504 recipeId`, `npcPhysics.ts:459-460 selfVx/selfVz`, `worldEngine.ts:4123 floorY`. | listed files | Remove. Tree-shaking already drops most of it from the bundle. |
| AUD-014 | CONFIRMED | Two joystick components (`FloatingJoystick` and `VirtualJoystick`) are both imported | `src/App.tsx` | Keep one if the other is unused at runtime. |
| AUD-015 | CONFIRMED | Large JS chunks: `index` 686 KB, `vendor-three` 708 KB (Vite warning). Local files, so no network cost, but parse time on slow phones. | build output | Lazy-load the management drawers and mini-games. |
| AUD-016 | CONFIRMED | Deprecation warning `THREE.Clock` is deprecated; "GPU stall due to ReadPixels" console warning | `src/game/worldEngine.ts` | Switch to `THREE.Timer`. Find the `readPixels` caller (likely a probe) and remove it. |
| AUD-017 | SUSPECTED | Orange guide rings (y 0.06/0.07) sit below the kitchen floor top (0.101), so they may be hidden inside the kitchen | `src/game/worldEngine.ts` guide ring creation | Check in the game. If hidden, raise them above the floor, as was done for station rings in v1.0.2. |
| AUD-018 | CONFIRMED (code) | `WorldEngine.dispose()` does not free textures. It is only called on unmount, so this has minor impact. | `src/game/worldEngine.ts` `dispose()` | Dispose textures together with AUD-001. |
| AUD-019 | CONFIRMED (bounded) | The guest model pool grows to (archetypes × 4 seeds × 2) entries; geometries went 967 → 1965 over 8 simulated days. It is bounded, not a leak. | `src/game/worldEngine.ts` `guestPool` | Optional: cap the pool lower on the "low" quality preset. |

---

## 5. Performance optimizations

These are summarised from AUD-001, AUD-005, AUD-015, AUD-019. They are ordered by expected gain.

1. **Fix the texture leak (AUD-001).** This gives the largest stability gain on long sessions.
2. **Chef model:** reduce 20 skinned meshes to 1-3, and apply meshopt compression. Expected: about 17 fewer draw calls, less skinning CPU, and a file roughly 3.2 MB → <1 MB.
3. **Merge or instance static decor.** Target fewer than 300 draw calls on the "low" preset.
4. **Suspend audio in the background (AUD-004).**
5. **Code-split UI drawers (AUD-015)** for faster cold start. Title-ready time in headless Chromium is 3.8 s.
6. **Memory baseline:** about 44-66 MB JS heap in play, stable apart from AUD-001. This is acceptable.

---

## 6. Security concerns

| ID | Status | Severity | Issue | Recommendation |
|---|---|---|---|---|
| AUD-020 | CONFIRMED | Low | The save is plain JSON in `localStorage` (`restaurant_empire_save_v1`). Money, level and rewards can be edited on rooted phones, or through `allowBackup` restore. Offline earnings and the daily bonus trust the device clock, so changing the clock gives rewards. | Acceptable for an offline single-player game with **no purchases**. If in-app purchases or leaderboards are added later, move value checks to a server. |
| AUD-021 | CONFIRMED | Low | `bun audit`: 7 vulnerabilities (1 critical, 2 high, 4 moderate). All are in **build-time** tools only (`vite-plugin-pwa → workbox-build → glob / cross-spawn / minimatch`). The critical one is Windows-only. Nothing ships in the app. | Update `vite-plugin-pwa` when a fixed version is available. |
| AUD-022 | CONFIRMED (verified OK) | Info | No network calls (no `fetch`/XHR/WebSocket), no `eval`, no `innerHTML`. WebView debugging is off (`webContentsDebuggingEnabled: false`). The tester tools flag is gated at build time (`VITE_TESTER_TOOLS`). The signing key is not in the repo. | None needed. Keep the upload key backups safe (outside the public repo). |
| AUD-023 | CONFIRMED | Low | `allowBackup` is the Capacitor default (`true`). Saves are included in Android backup, which is good for players changing phones but makes tampering easy (see AUD-020). | Keep it (player-friendly), unless purchases are added. |

---

## 7. Google Play compliance concerns

| ID | Status | Severity | Item | Notes and recommendation |
|---|---|---|---|---|
| AUD-024 | CONFIRMED OK | Info | Target API | `targetSdk 36`, `minSdk 24`. Meets the current Play requirement. |
| AUD-025 | CONFIRMED OK | Info | Permissions | Only `INTERNET` and `VIBRATE`. No sensitive permissions, so no declarations are needed. |
| AUD-026 | CONFIRMED | Low | Data safety form | The app collects or shares **no data**. Answer "No data collected". If analytics, ads or crash reporting are added later, the form must be updated. |
| AUD-027 | CONFIRMED | Medium | Privacy policy URL | It depends on GitHub Pages staying public. If the repo or Pages is made private, the URL breaks and Play can reject updates. Keep it reachable, or host it elsewhere. |
| AUD-028 | CONFIRMED | Medium | Save compatibility across updates | `androidScheme: https` and the hostname decide the `localStorage` origin. **Changing either (or the appId) wipes every player's save.** Keep them fixed forever. |
| AUD-029 | CONFIRMED | Low | Version codes | Every upload needs a higher `versionCode` (current: 3 for v1.0.2). CI must keep incrementing it. |
| AUD-030 | CONFIRMED | Info | Test APK | The test APK uses `com.restaurantempire.chef.test` and has tester tools ON. **Never upload it to Play.** It is a separate app and not the release. |
| AUD-031 | NEEDS DEVICE | Low | Back gesture | The back button uses WebView history (pushState/popstate). It passed in Chromium tests: pause, resume, drawer close. It needs a check on Android 13+ predictive back, and on Android 14+ under Capacitor 8. No `@capacitor/app` plugin is used. |
| AUD-032 | NEEDS DEVICE | Low | Edge-to-edge (Android 15+, targetSdk 35+) | Apps are drawn edge-to-edge. Check on a device with a camera cutout and gesture navigation that the HUD and buttons are not under the status bar or navigation bar. |
| AUD-033 | CONFIRMED | Info | Content rating and ads | No ads, no purchases, no user content. Answer the IARC questionnaire accordingly. Store listing assets are present in `store-assets/`. |

---

## 8. Items that require real-device testing

| ID | What to test | Why it can't be done here |
|---|---|---|
| DEV-01 | **v1.0.2 shadow and station-ring trembling fix on the Samsung S21** (the reported bug) | Needs the real Mali GPU and depth precision |
| DEV-02 | FPS and heat on a mid/low phone (for example 3-4 GB RAM) after 20+ minutes | Headless tests use a software GPU |
| DEV-03 | Long session with many purchases (AUD-001): does the app crash or reload? | Needs real GPU memory limits |
| DEV-04 | WebGL context loss and restore (switch apps many times, lock the screen) | Handlers exist (`worldEngine.ts` ~3379-3404) but can't be triggered realistically |
| DEV-05 | Music after a phone call or alarm (AUD-004) | Needs Android audio focus |
| DEV-06 | Battery drain with the app in the background for 30 min (AUD-004) | Needs a device |
| DEV-07 | Back gesture on Android 13/14/15 (AUD-031) | Needs a device |
| DEV-08 | Cutout and gesture-bar safe areas (AUD-032) | Needs a device |
| DEV-09 | Android 7-9 phones (minSdk 24): WebGL 2 support in old WebViews | The friendly no-WebGL screen exists, but should be seen once |
| DEV-10 | App killed by the OS while in the background: is progress kept? | Saves on `visibilitychange` and `pagehide` work in Chromium; OS kill timing needs a device |

---

## 9. Summary

1. **Total issues discovered:** 33 audit items (AUD-001 to AUD-033) plus 10 device-test items (DEV-01 to DEV-10).
   - **By severity:** 0 Critical, 2 High, 6 Medium, 20 Low, 5 Info.
   - **Info items (checked and OK):** AUD-022, 024, 025, 030, 033.
   - **Need a real device:** AUD-031, AUD-032.
2. **Critical issues:** **0**
3. **High-priority issues:** **2**
   - AUD-001: texture leak on rebuild.
   - AUD-002: malformed-save crash loop.
4. **Medium and low-priority issues:**
   - **Medium: 6**
     - AUD-003: wrong "no 3D" screen.
     - AUD-004: audio in background.
     - AUD-005: rendering load.
     - AUD-006: orientation.
     - AUD-027: privacy URL.
     - AUD-028: save origin stability.
   - **Low: 20**
     - AUD-007 to AUD-021, AUD-023, AUD-026, AUD-029, AUD-031, AUD-032. Some of these are notes rather than defects.
5. **Modules successfully investigated:**
   - Save, load and autosave, plus corrupt-save handling (`App.tsx`).
   - Lifecycle: back button, pause, backgrounding.
   - The 3D engine (`worldEngine.ts`): memory, rebuilds, shadows, context-loss handlers.
   - Decor and model builders.
   - `dispose.ts` and `npcPhysics.ts`.
   - Audio (`audio.ts`).
   - Tutorial (`TutorialGuide.tsx`, `tutorial.ts`).
   - Cooking mini-game.
   - Management drawers and popups.
   - HUD and text layout at 3 screen sizes, including landscape.
   - Build config (`vite.config.ts`, PWA, chunks).
   - Dependencies (`package.json`, `bun audit`).
   - Capacitor config and CI release workflow.
   - Release AAB and APK manifest and permissions.
   - Store assets and listing.
6. **Modules that could not be fully tested:**
   - Real GPU performance, FPS, heat and battery.
   - Real WebGL context loss and restore.
   - Android audio focus (calls, alarms).
   - Predictive back gesture and edge-to-edge insets on Android 13-15.
   - Old Android 7-9 WebViews.
   - OS process kill timing.
   - The S21 trembling fix (DEV-01).

   The generated `android/` native project is not in the repo, so it was checked only through the built AAB manifest.
7. **Recommended fixing order:**
   1. **AUD-002 and AUD-003:** strict save validation, a "start fresh" recovery, and a correct error screen. This prevents permanent player lock-outs and is small and low-risk.
   2. **AUD-001 and AUD-018:** texture disposal and caching. Verify with the rebuild counter test.
   3. **AUD-004:** suspend audio in the background.
   4. **DEV-01:** confirm the v1.0.2 S21 fix with testers. Then run DEV-02, DEV-03, DEV-07 and DEV-08 during the closed test.
   5. **AUD-005:** chef model optimisation and decor merging. This is the largest change, so do it after the stability fixes.
   6. **AUD-006:** decide on orientation and set it in the CI manifest patch.
   7. **AUD-008, AUD-009, AUD-010, AUD-007, AUD-017:** small gameplay and UX fixes (decide AUD-007 as a design question).
   8. **AUD-011 to AUD-016:** cleanup (unused assets and dependencies, dead code, chunks, deprecations).
   9. Keep the compliance items AUD-027, AUD-028 and AUD-029 in mind for every future release.
