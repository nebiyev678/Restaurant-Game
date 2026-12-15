# Restaurant Empire: Phase 3 gameplay, regression and stress test report

Date: 2026-12-15. Game version tested: 1.0.4 plus the Phase 3 back-button fix (branch `claude/practical-goodall-z8jfxh`).

## Final classification: **PASS WITH WARNINGS**

- No crash, no JavaScript error, no lost or broken save and no progression blocker was found in any automated run.
- One real bug was found and fixed: **the Android back button left the game** (P3-BUG-01).
- The warnings are about what could not be tested here. There was **no real phone and no Android emulator**. Real-device speed, the Android back button on a phone and Android lifecycle events still need checks on phones (see "Remaining risks").

## 1. Test environment (what was really used)

| Item | Value |
|---|---|
| Real Android devices | **None.** No phone or tablet was available to this session. |
| Android emulator | **None.** The machine has no hardware virtualisation (`/dev/kvm` is missing), so the Android emulator cannot run. |
| Browser | Headless Chromium (Playwright 1.63.0, Chromium build 1243) on Linux |
| GPU | **Software only** (SwiftShader). 3D frame times are 5-20× slower than a phone GPU, so only trends and relative changes are meaningful, not absolute FPS. |
| Machine | 4 CPU cores, 16 GB RAM, Node 22.23.5, Bun 1.4.4 |
| Device emulation | Playwright device profiles (screen size, pixel ratio, touch, Android user agent) and Chrome CPU throttling (4× and 6×) to imitate slow phones |
| Android build check | Local Gradle build of the Android app (Capacitor 8.7.1, `@capacitor/app` 8.1.2) with the Android SDK; compiled, not installed on a device |
| Game build under test | `vite build` with `VITE_TESTER_TOOLS=true`, plus three test-only hooks (engine handle, speed multiplier, start-up crash switch) added by `tests/e2e/prepare.sh` in a copy outside the source tree. The shipped code is unchanged by the hooks. |

**Nothing in this report is a real-device result.** "Device" rows below are browser emulations of those screens.

## 2. How the testing was done

- **Unit tests** (`bun test`, `tests/*.test.ts`): 29 tests of the save repair code and the economy, rewards and progression formulas.
- **Static checks:** `tsc --noEmit` (TypeScript), production `vite build`, Gradle build of the Android app.
- **Gameplay bots** (`tests/e2e/*.cjs`, Playwright): a bot plays like a player on a 360×780 phone screen. It follows the tutorial, uses the next-step hint, cooks, takes dishes, serves, cleans, taps popups, buys from every shop and opens menus. Each script checks the game state (money, level, save values, textures, memory, errors) against the expected result.
- All bot scripts and how to run them are in `tests/e2e/README.md`.

## 3. Results summary

| Area | Scenarios | Pass | Fail | Notes |
|---|---|---|---|---|
| Unit tests | 29 | 29 | 0 | |
| Static checks and builds | 4 | 4 | 0 | |
| Complete gameplay (J) | 17 | 14 | 0 | 3 rows (J4, J7, J7b) hit test-bot limits, not game bugs; re-tested as J4b and J7c, both PASS |
| Edge cases (E) | 16 | 16 | 0 | E11 first failed and led to P3-BUG-01 |
| Android back button (N) | 7 | 7 | 0 | simulated Android bridge, see §6 |
| Stress (S) | 7 | 7 | 0 | first run invalid (bot idle), re-run passing |
| Device profiles (D) | 9 | 9 | 0 | browser emulation only; 1 cosmetic landscape note |
| Phase 2 regression (R) | 12 | 12 | 0 | |

## 4. Complete gameplay (journey)

Bot on a 360×780 phone profile, fresh storage.

| ID | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| J1 | Fresh install: first launch | Title in < 15 s, Start button, no save, no errors | Title in 3.4 s, Start shown, no Continue, no save, 0 errors | PASS |
| J1b | Idle on the title screen | No save written (Phase 2 AUD-009) | No save after 11 s | PASS |
| J2 | Tutorial | Can be finished by following it | Finished in 34 s; steps 1-10 seen in order, then done | PASS |
| J3 | Restaurant operations: cook, serve, clean (4 min, 2× speed) | Guests served, money and XP grow, valid save | Served 1→10, cash $525→$897, level 1→3, reputation 2.8, save valid | PASS |
| J4 | Daily bonus and quick goals | Bonus claimed once; goals complete | Daily bonus claimed once (+$150). Quick goals 0: the first goal is "2 perfect cooks" and the bot taps the timing bar at random | Test limit (see J4b) |
| J4b | Quick goal "serve 2 orders" (planted in the save) | Completes, next goal set | Completed 0→1, next goal created, cash rose, 0 errors | PASS |
| J5 | Buy from every shop: equipment, expansions, styles, recipes, staff, city, lifestyle | Items bought, cash drops, never negative | 67 purchases; cash $101,115→$77; upgrades 0→8, recipes 2→16, staff 0→21; never negative; 0 errors | PASS |
| J5b | Employee recruitment | At least one hire | 21 staff hired | PASS |
| J6 | Play after purchases | Guests served, staff working | Served 10→16, cash $77→$865, 0 errors | PASS |
| J7 | Open the 4 next restaurants (Italy, Japan, Mexico, Azerbaijan) and play each 45 s | Each opens and serves | All 4 opened, cuisines and menus switched. Mexico served 0 in 45 s | Test limit (see J7c) |
| J7b | Mexico (Casa Fiesta), 3 min | Serves | 0 served. Cause: a new restaurant starts the chef outside the front door, where the game shows no next-step hint; the bot did not walk in | Test limit |
| J7c | Mexico, bot walks in first | Cooks and serves | Inside in 4.7 s; tacos and burritos cooked, guests served, 0 errors | PASS |
| J8 | Close and reopen | Continue offered; level, staff, recipes, cuisine, expansions, cars, homes and chain identical | Identical (level 24, 21 staff, 30 recipes, 4 restaurants owned) | PASS |
| J9 | App killed mid-game (no close event), reopened | Last autosave loads, valid save | Loaded the last autosave; level 18 kept; save valid; 0 errors | PASS |
| J10 | Offline earnings after 3 h away | Welcome-back reward shown and paid once | "Welcome Back, Chef!" shown; cash $32,140→$72,100; second Collect tap did nothing | PASS |
| J10b | Reopen right after collecting | No second reward | No popup | PASS |
| J11 | JavaScript errors in the journey | 0 | 0 | PASS |

**Progression and currency** are also covered by the unit tests: XP and level curve, upgrade and payroll costs, star rating, daily login streak (including month and year boundaries, a missed day and the loyalty bonus), offline earnings (minimum, cap, clock moved backwards), quick goals and daily challenges.

## 5. Edge cases

| ID | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| E1 | Quick Cook tapped 25 times in a row | One dish, charged once | 1 cook job, charged once ($4) | PASS |
| E2 | Next-step and action key spammed 60 times | No double actions, no errors | 1 cook job, 0 errors | PASS |
| E3 | Pause / resume 40 times quickly | Ends in a consistent state | Not paused, no pause menu, 0 errors | PASS |
| E4 | 4 menus opened and closed 25 times each (40 ms apart) | No leak, no errors | DOM nodes 162→178, heap 44→46 MB, 0 errors | PASS |
| E5 | 120 tab switches in a menu | No errors | 0 errors | PASS |
| E6 | Daily bonus Claim tapped 10 times | Paid once | +$150 once, 1 day claimed | PASS |
| E7 | Out of money ($3): shops and cooking | Nothing buyable, cash never negative, game still playable | No enabled price buttons; cash stayed $3 after shop taps; after 60 s of play cash $210, 2 guests served | PASS (\*) |
| E8 | Holding a dish, try to take another | Refused | Refused, still holding the burger | PASS |
| E9 | Background while a dish cooks, then reopen | Paused on return, progress saved | Paused, saved, 0 errors | PASS |
| E10 | 30 quick background/foreground switches | Stable | Stable, 0 errors | PASS |
| E11 | Back pressed 30 times during play (0.4 s apart) | Stays in the game | Stayed in the game (back toggles pause) | PASS |
| E12 | No internet during play, then reload offline | Play continues; offline reload works | Served 3→5 offline; offline reload worked | PASS |
| E13 | App restarted during loading 12 times (0.1-4.5 s in) | Final start works, save intact | Level kept, no corrupt-save backups, 0 errors | PASS |
| E14 | 20 save + reload + Continue cycles | Identical every time; storage does not grow | 20/20 identical; 2 storage keys; save 2.9 KB | PASS |
| E15 | 25 level-ups in one burst | Popups stack and close, values valid | Level 26, save valid, 0 errors | PASS |
| E16 | JavaScript errors in the edge run | 0 | 0 | PASS |

(\*) E7 confirms the known **AUD-007** behaviour: a player with too little cash can still cook, and the ingredient cost is clamped to what they have. This is an owner decision about game balance and was left unchanged.

## 6. Bug found and fixed in Phase 3

### P3-BUG-01: the Android back button left the game (FIXED, verified in simulation)

- **Severity:** Medium. No data loss (the game saves when it goes to the background), but the player is thrown out of the game when they press back to close a menu.
- **How it was found:** E11 (first version) and a code check. In the browser, back worked through browser history. In the Android app it can't: Capacitor 8 core has no back-button handling (checked in `@capacitor/android` 8.7.1: no `onBackPressed` or `OnBackPressedCallback`). Without the `@capacitor/app` plugin, Android's default action runs and the app closes (Android 7-11) or goes to the background (Android 12+). The game's back handling (close the top menu, else pause) never ran on a phone. Phase 1 had listed this as "needs device" (AUD-031).
- **Fix:**
  - `.github/workflows/android-apk.yml` and `android-release.yml` now install `@capacitor/app@^8` with the other Capacitor packages.
  - `src/App.tsx` listens for the plugin's `backButton` event through the Capacitor bridge (no new web dependency). In game, back runs the same action as Escape: close the top menu or popup, else pause. On the title screen, back sends the app to the background, like other Android apps.
  - On the web and in the PWA nothing changes.
- **Verification:**
  - Android build with the plugin compiled with Gradle; `capacitor.plugins.json` lists `@capacitor/app`.
  - N1-N7 with a simulated Android bridge, all PASS:
    - N1: listener registered once.
    - N2: back on the title screen asks the app to go to the background; the title stays.
    - N3: back with a menu open closes the menu and doesn't pause.
    - N4: back during play first closed the daily-bonus popup, then paused.
    - N5: 25 rapid presses kept the game open, with no backgrounding while in game.
    - N6: an error reply from the bridge is ignored.
    - N7: 0 errors.
  - `tsc`, the unit tests and the production build pass.
- **Still needed:** press back once on a real phone with the next test build (Android 13+ predictive back included).

**Web/PWA note (not fixed, low):** in a desktop or mobile browser, back pressed faster than about every 0.3 s while the page is busy could step past the in-game guard and leave the page. This is browser-only; the Android app now uses the plugin path above.

## 7. Stress and performance

30-minute session at 4× game speed with the bot playing, then repeated loads, create/destroy cycles, CPU throttling and memory pressure. Starting point: level 9, 13 staff, machines and expansions bought (a busy scene).

| ID | Scenario | Expected | Actual | Result |
|---|---|---|---|---|
| S1 | 30 min real time (about 2 h of game time) with the bot playing | Textures flat, memory and frame time not growing, guests served, no errors | Guests served 0→136, game days 1→7. Textures 107→108 (flat). JS heap early 92 MB vs late 105 MB (levels off). Frame time early 232 ms vs late 206 ms (no slowdown). 0 errors. Save valid. | PASS |
| S2 | 12 restaurant switches | Memory returns to a stable level | Textures 108→108, geometries 4,263→4,267, 0 errors | PASS |
| S3 | 30 town teleports, 20 design-mode toggles, 30 full rebuilds | Stable | Textures 108→118 (+10, decor for newly shown places), geometries 4,267→4,210, 0 errors | PASS |
| S4 | CPU slowed 1×, 4×, 6× (1 min of play each) | Playable, no errors | Frame avg 214 / 319 / 351 ms; guests served at every level; 0 errors | PASS |
| S5 | Critical memory-pressure signal during play | No crash | Continued, 0 errors | PASS |
| S6 | Performance after all cycles vs. the start | Within 30% | Frame 181→191 ms (+6%), textures 107→119 | PASS |
| S7 | JavaScript errors in the stress run | 0 | 0. Warnings come only from the software GPU (shader-compile extension missing, "GPU stall due to ReadPixels"). | PASS |

**Observations:**

- **No memory leak found.** GPU textures stayed flat during the 30-minute session (the Phase 2 AUD-001 fix holds). The JS heap rose by about 13 MB in the first half and then levelled off. Heap readings of 135-150 MB right after S2/S3 dropped back to about 110 MB after garbage collection.
- **Geometries rose from 2,137 to about 4,000 in the first 15 minutes, then levelled off.** This is the bounded guest-model pool noted in Phase 1 (AUD-019): one model per guest type and look, reused after that.
- **Draw calls are high in a busy restaurant: 1,400-2,200 per frame, with 250k-460k triangles.** This is the biggest performance risk for low-end phones and could not be measured on real hardware here. It is consistent with AUD-005, decor merging, which was not done at the owner's request to keep the chef model unchanged.
- **Absolute frame times (150-350 ms) are from software rendering** and do not predict phone FPS. They show no growth over time, which is the point of this test.
- The first S1 run was invalid: the bot stood outside a newly opened restaurant and served nobody. The bot was fixed to walk in (see §9), and the run above is the re-run.

## 8. Device profiles (browser emulation, not real devices)

Desktop Chromium with Playwright device profiles: screen size, pixel ratio, touch and Android user agent. The GPU is software (SwiftShader) on every row, so frame times are not phone FPS. Each profile ran this sequence:

1. Fresh launch.
2. Start a career and skip the tutorial.
3. 25 s of bot play at 2× speed.
4. Open the Kitchen, Missions and Settings menus.
5. Check every visible text for overflow and clipping.

| Profile | Screen (CSS px @ ratio) | Android in UA | CPU slowdown | Title screen | Draw calls | Text problems | JS errors | Result |
|---|---|---|---|---|---|---|---|---|
| Moto G4 (low-end) | 360×640 @3 | 7.0 | 4× | 7.6 s | 596 | none | 0 | PASS |
| Galaxy S9+ (narrow) | 320×658 @4.5 | 8.0 | 1× | 3.0 s | 538 | none | 0 | PASS |
| Galaxy S8 | 360×740 @3 | 7.0 | 1× | 3.5 s | 542 | none | 0 | PASS |
| Galaxy S24 (same CSS size as the S21) | 360×780 @3 | 14 | 1× | 3.5 s | 551 | none | 0 | PASS |
| Pixel 5 | 393×727 @2.75 | 11 | 1× | 3.3 s | 583 | none | 0 | PASS |
| Pixel 7 | 412×839 @2.625 | 14 | 1× | 3.3 s | 563 | none | 0 | PASS |
| Galaxy A55 (wide phone) | 480×1040 @2.25 | 14 | 1× | 3.2 s | 508 | none | 0 | PASS |
| Galaxy Tab S4 (tablet) | 712×1138 @2.25 | 8.1 | 1× | 3.9 s | 432 | none | 0 | PASS |
| Pixel 7 landscape | 863×360 @2.625 | 14 | 1× | 3.2 s | 823 | loading screen only (see below) | 0 | PASS WITH NOTE |

**Notes:**

- **Landscape loading screen (Low, cosmetic, P3-OBS-01).** On a 360 px tall landscape screen, the loading card is taller than the screen. Its tip line ("Guests who wait too long leave without paying…") sits about 170 px below the bottom edge for the 3 s of loading. The title screen, HUD and menus that follow have no problems. The app doesn't lock orientation, so this can appear on a phone turned sideways. Left unchanged: orientation is the open owner decision AUD-006.
- **Guests served is not a pass criterion here.** 25 s after skipping the tutorial is often too short for the first guest to arrive and be served, on every profile. Serving is covered by J3, J6, J7c and S1.
- **The game's automatic graphics setting picked Low** in this test browser on every profile (render scale 1). A real phone may pick a higher setting and draw more.
- These rows test layout and start-up on those screen sizes. They are **not** tests on those phones.

## 9. Test-bot limits found (not game bugs)

- **The first quick goal needs perfect cooks.** The bot taps the timing bar at random, so it rarely gets perfect cooks. The goal system was verified with a "serve orders" goal instead (J4b).
- **A newly opened restaurant starts the chef outside the front door.** The real "open next restaurant" button does the same: it places the chef at x 8.2, outside the door, by design. The game's next-step hint (`computeNextAction`) is empty while the chef is outside, so the bot had nothing to follow. The bot now walks in like a player. **UX suggestion (not changed, owner decision):** a small "walk in" hint after opening a new restaurant would help new players.
- **On the title screen with an existing save, the game writes that same save back when the page closes.** The data is unchanged, so it is harmless. It only overrides edits made from outside the game, as some test scripts did.

## 10. Phase 2 regression

| ID | Phase 2 fix | Check in Phase 3 | Result |
|---|---|---|---|
| R1 | AUD-001 texture leak | Textures flat over 30 min (S1), 12 restaurant switches (S2), 30 rebuilds (S3) | PASS |
| R2 | AUD-002 damaged saves | 9 unit tests of save repair; 12 restarts during loading made no corrupt-save backups (E13) | PASS |
| R3 | AUD-003 no-WebGL screen | No false graphics-error screen: the game started on all 9 profiles (§8) | PASS |
| R4 | AUD-004 audio in the background | 30 background/foreground switches (E10), background during cooking (E9), 0 errors | PASS |
| R5 | AUD-008 cooking window closed during the flash | Quick Cook spam made 1 job, charged once (E1) | PASS |
| R6 | AUD-009 no save on the title screen | J1b | PASS |
| R7 | AUD-010 broken-save notice | Unit tests; no false notice in 20 reload cycles (E14) | PASS |
| R8 | AUD-011/012/013 removed files, packages and code | Clean build, 0 errors in every run | PASS |
| R9 | AUD-016 `THREE.Clock` replaced | Warning absent in all runs | PASS |
| R10 | AUD-017 guide ring height | Unchanged code; next-step ring used thousands of times by the bot | PASS |
| R11 | Save round trip | J8, E14 (20/20 identical) | PASS |
| R12 | Back button, pause, save on hide | E3, E9, E11, N1-N7 | PASS |

**Cross-system checks:**
- shops → staff → serving (J5-J6);
- level-ups → unlocks → popups (E15);
- restaurant chain → offline earnings (J10);
- background → audio → pause → save (E9-E10).

## 11. Automated tests and static analysis

| Check | Result |
|---|---|
| `bun test` | 29 pass, 0 fail (1,059 assertions) |
| `tsc --noEmit` | 0 errors |
| `vite build` (production) | OK; `index` 691 KB (gzip 208 KB), `vendor-three` 707 KB (gzip 178 KB) |
| Android Gradle build with `@capacitor/app` | OK (debug APK, 14.9 MB) |
| New tests added | `tests/saveRepair.test.ts`, `tests/economy.test.ts`, and the bots in `tests/e2e/` (journey, edge, stress, devices, Android back, quick goals) |

## 12. Remaining risks

1. **Real-phone performance (High, untested).** 1,400-2,200 draw calls in a busy restaurant is a lot for low-end phones. Measure FPS on a low-end and a mid-range phone with a long session (DEV-02/03). If it's slow, decor merging or instancing (AUD-005) is the main lever; the chef model stays unchanged.
2. **Android back button on a real phone (Medium).** The fix is verified in simulation and compiles; it needs one check on a phone, including Android 13+ predictive back.
3. **Android lifecycle on a phone (Medium).** Incoming call, OS killing the app in the background, audio focus and edge-to-edge insets (DEV-04 to DEV-10). The browser equivalents pass (E9, E10, J9).
4. **Heat and battery in long sessions (Medium, untested).** Needs a 30-minute run on a phone.
5. **S21 shadow fix from v1.0.2 (Low).** Still waiting for testers (DEV-01).
6. **Web/PWA rapid back (Low).** See §6; browser only.
7. **Landscape loading screen (Low, cosmetic).** See §8, P3-OBS-01.
8. **Owner decisions still open:** AUD-006 (orientation) and AUD-007 (cooking when broke).

## 13. Recommendations

1. Build the next test release (v1.0.5) from this branch so testers get the back-button fix. The release workflow now installs `@capacitor/app`. Remember a new version code.
2. Ask testers for:
   - a 30-minute session on their phone (FPS, heat);
   - back-button presses in menus and in game;
   - a phone call during play;
   - a reopen after the phone has been idle for a while.
3. Re-run `tests/e2e` before each release (see `tests/e2e/README.md`).
4. Consider a "walk in" hint after opening a new restaurant (UX, owner decision).

## 14. Files changed in Phase 3

| File | Change |
|---|---|
| `src/App.tsx` | Android back button through the Capacitor App plugin (P3-BUG-01) |
| `.github/workflows/android-apk.yml`, `android-release.yml` | Install `@capacitor/app@^8` |
| `tests/saveRepair.test.ts`, `tests/economy.test.ts` | New unit tests |
| `tests/e2e/*` | Gameplay, edge, stress, device and back-button bots; `prepare.sh` test build; README |
| `package.json`, `tsconfig.json`, `.gitignore` | `test` script; tests excluded from the app build; bot output ignored |
| `ANDROID_GAME_STRESS_TEST_REPORT.md` | This report |
