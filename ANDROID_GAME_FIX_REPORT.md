# Restaurant Empire: Android Game Fix Report (Phase 2)

**Date:** 2026-12-15
**Branch:** `claude/practical-goodall-z8jfxh`
**Starting point:** commit `ead6989` (audit report only, same game code as v1.0.2)
**Builds:**
- v1.0.3 (version code 4): first four fixes.
- v1.0.4 (version code 5): everything in this report.

**Audit:** see `ANDROID_GAME_AUDIT.md`. Its "Phase 2 status" table gives the current status of every issue.

## Rules followed

- No feature removed, no redesign, no balance change, no change to progression or save format. The save key `restaurant_empire_save_v1` is unchanged, so existing players keep their progress.
- **Chef model not touched**, at the owner's request (AUD-005).
- Design questions were left for the owner and not changed:
  - AUD-006: screen orientation.
  - AUD-007: cooking when cash is too low.
- Every fix was checked by running the game. Each check is listed below with its result.

## How fixes were checked

- `tsc --noEmit` and `tsc --noEmit --noUnusedLocals` (0 errors).
- Production build from a clean install with the frozen lockfile (`bun install --frozen-lockfile && bun run build`).
- Signed Android App Bundle build.
- Playwright scripts in headless Chromium against a scratch copy of the game (kept outside the repo). The copy has three test-only hooks:
  - It exposes the engine as `window.__eng`.
  - A speed multiplier.
  - A switch that throws a test error at engine start.

  Headless Chromium uses a software GPU, so these checks cover logic, memory counters and screens. They do not cover real-phone speed.

---

## Fixed issues

### AUD-001: GPU texture leak on every restaurant rebuild (High)
- **Original problem:** each rebuild after a purchase (equipment, theme, expansion, cuisine) left about 42 textures on the GPU. Count: 101 → 942 textures after 20 rebuilds.
- **Files modified:** `src/game/dispose.ts`, `src/game/worldEngine.ts`
- **Changes:**
  - New `collectTextures()` and `freeUnusedTextures()`.
  - `syncDynamicWorld()` collects the textures of every part it takes down: restaurant, tables, home, food street, player car.
  - After the new parts are in place, it frees the GPU copy of each texture that nothing in the scene still uses.
  - Shared, cached textures still on screen are kept. A cached texture shown again later is simply uploaded again by three.js.
- **Tests:**
  - Memory test: 20 forced rebuilds, then 80 s of fast-forwarded play.
  - Visual test: theme change, change back, 3 rebuilds, with screenshots compared.
- **Result:**
  - Textures stay at **101** through 20 rebuilds and the whole play session (was 942).
  - Geometries and shader programs stay stable.
  - Screenshots after a theme change and after rebuilds are pixel-close to the original (mean difference under 1 of 255).
  - No errors.
- **Remaining concerns:** none known. Long sessions should still be watched on low-RAM phones (DEV-03).

### AUD-002: damaged save crashed the game in a loop (High)
- **Original problem:** a save field with the wrong type crashed the game on start, and Restart loaded the same save again, so the player was locked out. Examples:
  - `reputation: "zz"`
  - `unlockedRecipes: 5`
  - `layout: "bad"`
- **Files modified:**
  - `src/game/saveStorage.ts` (new)
  - `src/App.tsx`
  - `src/components/StartupError.tsx`
- **Changes:**
  - `repairSaveTypes()` compares every save field (and one level inside objects) with the new-game value. A field of the wrong kind falls back to the new-game value; valid fields are untouched. Wrong kinds include text instead of a number, a non-finite number, a number instead of a list, and a list instead of an object.
  - Staff entries and the room layout are repaired item by item.
  - The fields allowed to be empty (`dailySpecial`, `quickGoals.current`, `activeVehicleId`) are respected.
  - After a second crash in the same session, the error screen also offers **Start a new game**. It asks for a second tap and keeps the old save as a backup (`…_corrupt_<time>`).
  - The save key and backup code now live in one place (`saveStorage.ts`).
- **Tests:**
  - 18 damaged-save cases, one bad field per run. These include all three that used to crash, plus layout items with bad coordinates, bad quick goals, album and equipment levels.
  - Crash-screen test: crash, Restart, crash again, then Start a new game.
  - Normal save round trip.
- **Result:**
  - All 18 cases start and play normally.
  - The first crash shows Restart only. The second crash shows "Start a new game". After confirming, the game opens on the title screen with a fresh career, and the backup exists.
  - A valid save loads back unchanged ("saveRoundTrip: same").
- **Remaining concerns:** values of the right type but outside the normal range are not clamped. Example: reputation 99. This matches the old behaviour, and none of them crashed in testing.

### AUD-003: every start-up error showed "your phone can't show 3D" (Medium)
- **Files modified:** `src/game/worldEngine.ts`, `src/App.tsx`
- **Changes:**
  - Creating the WebGL renderer now throws a marked `WebGLUnavailableError` when it fails.
  - Only that error shows the graphics help screen. Any other start-up error goes to the normal error screen (Restart / Start a new game).
- **Tests:**
  - A forced game error during engine start.
  - A browser with WebGL disabled.
- **Result:**
  - Game error → "Something went wrong" (correct).
  - No WebGL → "Your device can't show the 3D restaurant" (correct).

### AUD-004: audio engine kept running in the background (Medium)
- **Files modified:** `src/game/audio.ts`
- **Changes:**
  - When the app is hidden, the music timer stops and the `AudioContext` is suspended.
  - When the app is shown again, both resume.
  - If something else pauses the audio while the game is on screen (a phone call, an alarm), the next tap resumes it.
- **Tests:** an audio state test that counts AudioContext states and music timers.
- **Result:**
  - Playing: running, 1 timer.
  - Background: suspended, **0 timers**.
  - Back on screen: running, 1 timer.
  - Interrupted: suspended. After a tap: running.
- **Remaining concerns:** real Android audio focus (calls, alarms) needs a phone (DEV-05).

### AUD-008: cooking result arrived after the cooking window was closed (Low)
- **Files modified:** `src/components/CookingMiniGame.tsx`
- **Changes:**
  - Before, closing the window during the 0.45 s "Perfect!" flash still started the dish 0.45 s later. That late call could also close a window the player had just opened at another machine.
  - Now, closing the window during the flash starts the timed dish at once, and nothing fires late.
- **Tests:** the timing tap, then the window closed 80 ms later.
- **Result:**
  - Exactly 1 cook job started, and ingredients were charged once ($650 → $646).
  - Nothing else happened 1.5 s later. No errors.

### AUD-009: a save was written from the title screen for a new player (Low)
- **Files modified:** `src/App.tsx`
- **Changes:** autosave and save-on-hide are skipped until a career has started: an existing save was loaded, or the player left the title screen.
- **Tests:** the lifecycle test.
- **Result:**
  - `saveWrittenWhileOnTitle: false` (was true).
  - Back button, pause, save on background and Continue all still pass.

### AUD-010: a broken save was reset without telling the player (Low)
- **Files modified:** `src/App.tsx`, `src/game/saveStorage.ts`
- **Changes:** when the save could not be read and a backup was kept, the player sees a short notice once, when the game starts: "Your old save couldn't be read. A new game started. A backup was kept."
- **Tests:** a broken save, and no save.
- **Result:**
  - The notice shows once with a broken save, and fits on a 360 px screen.
  - It does not show for a normal new player.

### AUD-012: unused packages and template leftovers (Low)
- **Files modified/removed:** `package.json`, `bun.lock`, `vite.config.ts`; `metadata.json` and `.env.example` deleted.
- **Changes:**
  - Removed `@google/genai`, `express`, `dotenv`, `motion`, `@types/express`, `tsx`, `esbuild` and `autoprefixer`. None were imported anywhere.
  - Removed the AI Studio files: `metadata.json` (it declared a server-side Gemini capability) and `.env.example`.
  - Renamed the package from `react-example` to `restaurant-empire`.
  - Removed the dead `motion` chunk rule.
- **Tests:**
  - A clean `bun install --frozen-lockfile` (the same command CI uses), the build, and the signed AAB build.
- **Result:** all pass.

### AUD-011: unused 394 KB image shipped in the app (Low)
- **Files removed:** `src/assets/images/main_chef_character_1795611003653.jpg`
- **Tests:** searched the repo for references (none) and rebuilt.
- **Result:** `dist/src/` is no longer created, so the app is 394 KB smaller.

### AUD-013: dead code (Low)
- **Files modified:** `src/game/models.ts`, `apartmentDecor.ts`, `cozyDecor.ts`, `foodModels.ts`, `tutorial.ts`, `worldEngine.ts`
- **Changes:**
  - Removed 17 exported functions that nothing used. Examples: `createClassicStationMesh`, `createBrickTexture`, `createRoadTexture`, `starterApartmentLamps`, `isTutorialActive`.
  - Removed the helpers that only they used (`getCoverFabricTexture`, `createUnlockTagTexture`), plus unused variables (`loaded`, `floorY`, `coverFabricTexture`).
  - About 1,250 lines removed.
- **Tests:**
  - Each name was searched across `src` and `tools` before removal (only its own definition).
  - `tsc --noUnusedLocals` now reports 0 errors.
  - Full regression run.
- **Result:**
  - Builds, and the game plays as before.
  - The shipped JavaScript size is unchanged, because the bundler already dropped this code.
- **Remaining concerns:** three unused callback parameters were left in place, because removing them would change function signatures: `App.tsx` `recipeId`, and `npcPhysics.ts` `selfVx`/`selfVz`.

### AUD-016: deprecated THREE.Clock (Low)
- **Files modified:** `src/game/worldEngine.ts`
- **Changes:** the frame timer uses `performance.now()` directly, with the same behaviour as `Clock.getDelta()`.
- **Result:** the deprecation warning is gone from the console, and animation and simulation run as before.
- **Not changed:** the "GPU stall due to ReadPixels" warning. The game code never reads pixels (searched: no `readPixels` or `getImageData`). It comes from the headless software-GPU test browser, not from the game.

### AUD-017: orange guide rings were hidden under the floor (Low)
- **Status before:** suspected. **Now:** confirmed, then fixed.
- **Files modified:** `src/game/worldEngine.ts`
- **Original problem:**
  - The tutorial ring and the "Next: Cook …" ring were drawn at y 0.06 and 0.07.
  - Both restaurant floors are thin boxes whose top is at y 0.110. Measured at runtime: ring 0.07, floor top 0.11, hidden.
- **Changes:**
  - The rings are now at 0.14 and 0.135, above the floor and the cook's mat (0.127).
  - Both draw over the floor using the same method as the station-ring fix in v1.0.2.
- **Result:**
  - Runtime check: ring 0.135, above the floor.
  - At a machine, the yellow ring now tints the green station ring. At tables and in the tutorial it shows in full.
- **Remaining concerns:** this makes an existing, intended hint visible again. Check that it looks right on a phone.

### AUD-018: engine shutdown did not free textures (Low)
- **Files modified:** `src/game/worldEngine.ts`
- **Changes:** `dispose()` frees every texture in the scene before materials and geometry.
- **Result:** builds and runs. `dispose()` only runs when the game page closes, so there is no gameplay effect.

### AUD-021: dependency vulnerabilities (Low, build tools only)
- **Files modified:** `bun.lock`
- **Changes:** `bun audit fix` updated `cross-spawn` within its allowed range.
- **Result:**
  - The **critical** and both **high** warnings are fixed: 7 → 4.
  - The 4 remaining **moderate** warnings (`glob`, `minimatch`) are locked by `workbox-build` inside `vite-plugin-pwa`. They run only on the build computer and never ship in the app.

---

## Checked and not a bug

| ID | Finding |
|---|---|
| AUD-014 | Both joysticks are used: `FloatingJoystick` on touch screens, `VirtualJoystick` on desktop. Not a duplicate. |
| AUD-019 | The guest model pool is bounded (archetypes × 4 seeds × 2). Not a leak. Left as is. |
| Tutorial test stop | My tutorial script sometimes stopped at step 4/11, on the old build too. A direct test shows "Got it" moves the tutorial on to step 5 in both builds, so it was a test-script timing problem, not a game bug. |

## Not fixed, and why

| ID | Reason |
|---|---|
| AUD-005 (chef model) | The owner asked not to change the chef model. |
| AUD-005 (merging decor) | Large change across many builders. Without FPS numbers from real phones it is not safe to do blind. Recommended for Phase 3, after measuring on a device. |
| AUD-006 orientation | Product decision for the owner: portrait only, or both. Landscape already passes the text checks. |
| AUD-007 free cooking when broke | Gameplay balance (it may be intentional, so a player can never get stuck). Needs the owner's decision. |
| AUD-015 large JS chunks | Most of the code is the 3D engine, which is needed at start, and the files load from inside the app. Lazy-loading the menus would change how they open for little gain. |
| AUD-020 / AUD-023 save editable, allowBackup | Fine for an offline game without purchases. Revisit if purchases or leaderboards are added. |
| AUD-024 … AUD-033 | Play Store notes and device checks, not code defects. See the audit. |

## Files changed in Phase 2

- **New:**
  - `src/game/saveStorage.ts`
  - `ANDROID_GAME_FIX_REPORT.md`
- **Modified:**
  - `src/App.tsx`
  - `src/components/StartupError.tsx`
  - `src/components/CookingMiniGame.tsx`
  - `src/game/worldEngine.ts`
  - `src/game/dispose.ts`
  - `src/game/audio.ts`
  - `src/game/models.ts`
  - `src/game/apartmentDecor.ts`
  - `src/game/cozyDecor.ts`
  - `src/game/foodModels.ts`
  - `src/game/tutorial.ts`
  - `package.json`
  - `bun.lock`
  - `vite.config.ts`
  - `ANDROID_GAME_AUDIT.md`
- **Deleted:**
  - `metadata.json`
  - `.env.example`
  - `src/assets/images/main_chef_character_1795611003653.jpg`

## Build results

| Check | Result |
|---|---|
| `tsc --noEmit` | pass, 0 errors |
| `tsc --noEmit --noUnusedLocals` | pass, 0 errors |
| `bun install --frozen-lockfile` (clean folder) | pass |
| `bun run build` | pass. JS: `index` 690 KB (gzip 208 KB), `vendor-three` 707 KB (gzip 178 KB). `dist` 6.0 MB, 394 KB smaller. |
| Signed AAB v1.0.3 (code 4) | built, signed, verified |
| Signed AAB v1.0.4 (code 5) | built, signed, verified. 9.7 MB (v1.0.3: 10.1 MB). Permissions unchanged: INTERNET, VIBRATE. |

## Regression results (final build)

| Test | Result |
|---|---|
| Memory: 20 rebuilds + 80 s fast play | textures flat at 101, no errors, `THREE.Clock` warning gone |
| Damaged saves (18 cases) | 18/18 start and play |
| Crash screen and start fresh | pass |
| No-WebGL screen | pass |
| Audio in the background | pass |
| Back button, pause, save on hide, Continue, save round trip | pass |
| Cooking window closed during the flash | pass (1 cook, charged once) |
| Normal cooking (tutorial flow) | pass |
| Guide ring height | pass (0.135, above the floor) |
| Broken-save notice | pass |
| Text fits on screen at 360×780 | 45/45 screens and menu tabs, 0 problems, 0 JS errors |

## Remaining risks

1. **Real-phone performance.** About 570-700 draw calls and 200k+ triangles. This is still the biggest unknown (DEV-02).
2. **Texture re-upload.** A cached decor texture freed by AUD-001 is uploaded again if it is shown later (for example, switching back to an old theme). This is a one-off cost of a few milliseconds at the moment of the purchase.
3. **Android lifecycle.** Audio focus, predictive back, edge-to-edge insets and OS process kill still need phone checks (DEV-04 to DEV-10).
4. **The v1.0.2 S21 shadow fix** is still waiting for confirmation from testers (DEV-01).

## Recommendations for Phase 3

1. Upload v1.0.4 to closed testing. Ask testers to run DEV-01 (S21 shadows), DEV-02/03 (a 20-30 minute session with many purchases), DEV-05 (a call during play) and DEV-07 (back gesture).
2. Add simple frame-time logging behind the tester switch, so testers can report FPS from real phones.
3. Use those numbers to decide on decor merging and instancing (AUD-005), without changing the chef model.
4. Decide AUD-006 (orientation) and AUD-007 (cooking when broke).
5. Turn the Playwright checks used here into a small test script in the repo, so every release runs them automatically.
