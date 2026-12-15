#!/bin/bash
# Builds a test copy of the game for the Playwright bots, OUTSIDE the source tree.
# The copy gets three test-only hooks (never shipped):
#   window.__eng        the engine, so the bots can read game state
#   window.__simSteps   game-speed multiplier for long runs
#   window.__engineBoom makes start-up throw (crash-screen test)
# It also treats the software GPU of headless Chromium as a normal GPU.
# Usage: tests/e2e/prepare.sh [build-dir]   then: (cd build-dir && npx vite preview --port 4177)
set -e
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="${1:-${TMPDIR:-/tmp}/restaurant-e2e-build}"
mkdir -p "$OUT" && cd "$OUT"
rm -rf src public
cp -r "$REPO/src" "$REPO/public" .
for f in package.json vite.config.ts index.html tsconfig.json; do cp "$REPO/$f" .; done
ln -sfn "$REPO/node_modules" node_modules
python3 - <<'PY'
p = 'src/game/worldEngine.ts'
s = open(p).read()
hooks = [
    ("this.isSoftwareGl = this.detectSoftwareWebGL();", "this.isSoftwareGl = false; (window as any).__eng = this;"),
    ("      this.updateSimulation(dt);", "      { const n = (window as any).__simSteps ?? 1; for (let i = 0; i < n; i++) this.updateSimulation(dt); }"),
    ("    this.initThree();\n", "    if ((window as any).__engineBoom) throw new TypeError('test: game bug during start');\n    this.initThree();\n"),
]
for a, b in hooks:
    if a not in s:
        raise SystemExit('hook anchor not found: ' + a.strip())
    s = s.replace(a, b, 1)
open(p, 'w').write(s)
PY
VITE_TESTER_TOOLS=true npx vite build
echo "Test build ready in $OUT. Serve it with: (cd $OUT && npx vite preview --port 4177)"
