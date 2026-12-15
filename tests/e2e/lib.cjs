// Shared helpers for the Phase 3 gameplay bots (Playwright, run against a tester build: see README.md).
const { chromium } = require('playwright');
const URL = process.env.E2E_URL || 'http://localhost:4177/';
const OUT = process.env.E2E_OUT || require('path').join(__dirname, 'out');
require('fs').mkdirSync(OUT, { recursive: true });
const GL_ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'];

async function launch() {
  return chromium.launch({ args: GL_ARGS });
}

/** Phone-like context. clear=true wipes storage once (first load only). */
async function phone(browser, { width = 360, height = 780, clear = true, tester = true, extra = {} } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, ...extra });
  await ctx.addInitScript(([clear, tester]) => {
    if (clear && !sessionStorage.getItem('__wiped')) { sessionStorage.setItem('__wiped', '1'); localStorage.clear(); }
    if (tester) localStorage.setItem('rg_tester_tools', '1');
  }, [clear, tester]);
  return ctx;
}

function watch(page) {
  const log = { pageErrors: [], consoleErrors: [], warnings: new Map() };
  page.on('pageerror', (e) => log.pageErrors.push(e.message.slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error') log.consoleErrors.push(m.text().slice(0, 200));
    if (m.type() === 'warning') { const k = m.text().replace(/0x[0-9a-f]+/g, '').slice(0, 90); log.warnings.set(k, (log.warnings.get(k) || 0) + 1); }
  });
  page.on('crash', () => log.pageErrors.push('PAGE CRASHED'));
  return log;
}

async function waitTitle(page, timeout = 60000) {
  const t0 = Date.now();
  await page.waitForFunction(() => /Start Culinary Career|Continue/.test(document.body.innerText) && window.__eng, null, { timeout });
  return Date.now() - t0;
}

const text = (page) => page.evaluate(() => document.body.innerText);

/** Snapshot of the game: money, progress and GPU / memory counters. */
async function state(page) {
  return page.evaluate(() => {
    const e = window.__eng; if (!e) return null;
    const s = e.saveRef.current; const r = e.renderer;
    if (window.gc) window.gc();
    let objs = 0; e.scene.traverse(() => objs++);
    return {
      cash: s.restaurantCash, wallet: s.personalWallet, level: s.restaurantLevel, xp: s.xp, rep: +s.reputation.toFixed(2),
      day: s.dayNumber, served: s.stats.customersServed, cooked: s.stats.dishesCooked, staff: s.staff.length,
      recipes: s.unlockedRecipes.length, upgrades: s.stats.upgradesBought, guide: s.guideStep, cuisine: s.activeCuisine,
      geo: r.info.memory.geometries, tex: r.info.memory.textures, progs: r.info.programs?.length,
      calls: r.info.render.calls, tris: r.info.render.triangles, objs,
      heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6),
    };
  });
}

/** True when every number in the live save is finite and money is not negative. */
async function saveSane(page) {
  return page.evaluate(() => {
    const bad = [];
    const walk = (v, p) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(p); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p + '.' + k); };
    const s = window.__eng.saveRef.current; walk(s, 'save');
    if (s.restaurantCash < 0) bad.push('restaurantCash<0:' + s.restaurantCash);
    if (s.personalWallet < 0) bad.push('personalWallet<0:' + s.personalWallet);
    if (s.reputation < 1 || s.reputation > 5) bad.push('reputation out of 1..5: ' + s.reputation);
    if (s.cleanliness < 0 || s.cleanliness > 100) bad.push('cleanliness out of 0..100: ' + s.cleanliness);
    return bad;
  });
}

const DISMISS = /^(Let.s cook!?|Got it|Next|Finish|Start playing|Let.s go!?|Play|Continue|Collect.*|Claim.*|Awesome!?|Nice!?|OK|Okay|Great!?|Start (the )?(next )?day.*|Open .*|Keep cooking|Back to (the )?kitchen|Resume Game|Done|Close)$/i;

/**
 * One bot step, like a player who always follows the "Next" hint:
 * close pop-ups, cook with Quick Cook, otherwise go to the next action and press the action key.
 */
async function botTick(page, { perfect = false } = {}) {
  return page.evaluate(({ src, perfect }) => {
    const DISMISS = new RegExp(src, 'i');
    const btns = [...document.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
    const label = (b) => b.innerText.replace(/\s+/g, ' ').trim();
    // cooking window open?
    const quick = btns.find((b) => /^Quick Cook/.test(label(b)));
    const tap = btns.find((b) => /^Tap to Cook!?$/.test(label(b)) || /^Start: /.test(label(b)));
    if (perfect && tap) { tap.click(); return 'cook-timing'; }
    if (quick) { quick.click(); return 'quick-cook'; }
    const thumb = btns.find((b) => /Left thumb/.test(label(b)));
    if (thumb) { thumb.click(); return 'thumb'; }
    const d = btns.find((b) => DISMISS.test(label(b)) && !/skip/i.test(label(b)));
    if (d) { const l = label(d); d.click(); return 'dismiss:' + l; }
    const close = btns.find((b) => /^Close/i.test(b.getAttribute('aria-label') || '') && !/station/i.test(b.getAttribute('aria-label') || ''));
    if (close) { close.click(); return 'close:' + close.getAttribute('aria-label'); }
    const e = window.__eng;
    if (/Walk a few steps|drag to walk/.test(document.body.innerText)) {
      const a = Math.random() * Math.PI * 2; e.setJoystick(Math.cos(a), Math.sin(a)); setTimeout(() => e.setJoystick(0, 0), 300);
      return 'walk';
    }
    // Outside the restaurant (a newly opened restaurant starts the chef at the front door): walk in, as a player would
    if (!e.inVehicle && !e.isInsideRestaurant(e.playerPos.x, e.playerPos.z)) {
      const b = e.restaurantBounds; const vx = (b.minX + b.maxX) / 2 - e.playerPos.x; const vz = (b.minZ + b.maxZ) / 2 - e.playerPos.z;
      const n = Math.hypot(vx, vz) || 1; const c = Math.cos(e.camAzimuth), s = Math.sin(e.camAzimuth);
      e.setJoystick((vx * c - vz * s) / n, (vx * s + vz * c) / n); setTimeout(() => e.setJoystick(0, 0), 260);
      return 'walk-in';
    }
    // Press the action key only where a player would: next to a guest to serve or a table to clean
    const p = e.computeNearbyPrompt();
    if (p && ['serve_table', 'serve_takeaway', 'clean_table'].includes(p.actionType)) { e.triggerContextAction(); return 'act:' + p.actionType; }
    e.goToNextAction();
    return 'next:' + (e.nextAction ? e.nextAction.kind : '-');
  }, { src: DISMISS.source, perfect });
}

/** Lists the visible enabled buttons (for logs when the bot is stuck). */
async function buttons(page) {
  return page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null).map((b) => (b.getAttribute('aria-label') || b.innerText.replace(/\s+/g, ' ').trim()).slice(0, 40)));
}

/** Average time between rendered frames over `ms` (software GPU: compare runs, not absolute FPS). */
async function frameTime(page, ms = 3000) {
  return page.evaluate((ms) => new Promise((res) => {
    const t = []; let last = performance.now(); const end = last + ms;
    const f = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ avg: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), frames: t.length }); } };
    requestAnimationFrame(f);
  }), ms);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { OUT, launch, phone, watch, waitTitle, text, state, saveSane, botTick, buttons, frameTime, sleep, URL };

// ---- menu helpers (direct DOM clicks: fast and independent of animations) ----
const EXCLUDE = /sell|reset|fire|remove|delete|dismiss|replay|install|skip|cycle time|close/i;

async function pressText(page, re, n = 1) {
  return page.evaluate(([src, flags, n]) => {
    const re = new RegExp(src, flags); let k = 0;
    for (let i = 0; i < n; i++) {
      const b = [...document.querySelectorAll('button')].find((x) => !x.disabled && x.offsetParent !== null && re.test(x.innerText.replace(/\s+/g, ' ').trim()));
      if (!b) break; b.click(); k++;
    }
    return k;
  }, [re.source, re.flags, n]);
}

async function openDock(page, name) {
  const ok = await page.evaluate((name) => { const b = document.querySelector(`button[aria-label="${name}"]`); if (!b) return false; b.click(); return true; }, name);
  await sleep(900);
  return ok;
}

async function closePanels(page) {
  for (let i = 0; i < 4; i++) {
    const n = await page.evaluate(() => {
      const c = [...document.querySelectorAll('button')].find((b) => b.offsetParent !== null && /^Close( panel)?$/i.test(b.getAttribute('aria-label') || ''));
      if (c) { c.click(); return 1; }
      const done = [...document.querySelectorAll('button')].find((b) => b.offsetParent !== null && /^Done$/.test(b.innerText.trim()));
      if (done) { done.click(); return 1; }
      return 0;
    });
    if (!n) break; await sleep(500);
  }
}

/** Tab buttons of the open drawer (the segmented controls inside .drawer-scroll). */
async function drawerTabs(page) {
  return page.evaluate(() => [...document.querySelectorAll('.drawer-scroll div.p-1 > button')].filter((b) => b.offsetParent !== null).map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
}
async function clickTab(page, label) {
  const ok = await page.evaluate((label) => { const b = [...document.querySelectorAll('.drawer-scroll div.p-1 > button')].find((x) => x.innerText.replace(/\s+/g, ' ').trim() === label); if (!b) return false; b.click(); return true; }, label);
  await sleep(600); return ok;
}

/** Clicks enabled buy/upgrade/hire buttons in the open drawer one by one. Returns the labels pressed. */
async function buyAll(page, max = 25) {
  const pressed = [];
  await page.evaluate(() => document.querySelectorAll('[data-bot-tried]').forEach((b) => delete b.dataset.botTried));
  for (let i = 0; i < max; i++) {
    const l = await page.evaluate((ex) => {
      const EX = new RegExp(ex, 'i');
      const BUY = /(upgrade|buy|hire|unlock|train|expand|build|purchase|get|open|move in|equip|use|wear|apply|deposit|invest|claim)\b|\$\s?[\d,.]+/i;
      const scope = document.querySelector('.drawer-scroll') || document;
      const b = [...scope.querySelectorAll('button')].find((x) => !x.disabled && x.offsetParent !== null && !x.dataset.botTried && BUY.test(x.innerText) && !EX.test(x.innerText) && !EX.test(x.getAttribute('aria-label') || ''));
      if (!b) return null;
      b.dataset.botTried = '1';
      const t = b.innerText.replace(/\s+/g, ' ').trim().slice(0, 50); b.click(); return t;
    }, EXCLUDE.source);
    if (!l) break;
    pressed.push(l); await sleep(350);
    // confirmation dialogs
    await pressText(page, /^(Confirm|Yes|Buy|Hire|Open|Build|Move in)( .*)?$/i, 1); await sleep(150);
  }
  return pressed;
}

module.exports.pressText = pressText; module.exports.openDock = openDock; module.exports.closePanels = closePanels;
module.exports.drawerTabs = drawerTabs; module.exports.clickTab = clickTab; module.exports.buyAll = buyAll;
