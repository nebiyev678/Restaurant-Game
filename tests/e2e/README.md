# Gameplay, edge-case and stress bots (Phase 3)

Playwright scripts that play the game like a player on a phone-sized screen and check the results.
They are not part of `bun test` and are not shipped. Results and the report are in
`ANDROID_GAME_STRESS_TEST_REPORT.md` at the repository root.

## Run

```bash
bun install
tests/e2e/prepare.sh /tmp/restaurant-e2e-build          # test build with tester tools and hooks
(cd /tmp/restaurant-e2e-build && npx vite preview --port 4177) &
node tests/e2e/journey.cjs        # J1-J8: first launch, tutorial, play, rewards, shops, staff, restaurants, close/reopen
node tests/e2e/journey2.cjs       # J7b, J9-J11: new restaurant, hard kill, offline earnings
node tests/e2e/qgoal.cjs          # J4b: a quick goal completes and pays
node tests/e2e/edge.cjs           # E1-E16: button spam, no money, background, back, offline, restarts, save/load
node tests/e2e/backnative.cjs     # N1-N7: Android back button through the App plugin (simulated bridge)
node tests/e2e/stress.cjs 30      # S1-S7: 30 min session, scene reloads, create/destroy, CPU throttling
node tests/e2e/devices.cjs        # device profiles: layout and text overflow
```

- Needs Playwright with Chromium (`require('playwright')`). WebGL runs on SwiftShader (software).
- `E2E_URL` changes the address (default `http://localhost:4177/`), `E2E_OUT` the output folder
  (default `tests/e2e/out`, git-ignored).
- These are browser runs with device emulation. They do not replace testing on a real Android phone.
