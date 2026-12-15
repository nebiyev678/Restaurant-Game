// Phase 3: device-profile emulation in desktop Chromium (screen size, pixel ratio, touch, Android UA).
// This is NOT real-device testing: the GPU is software (SwiftShader) and the browser is desktop Chromium.
const L = require('./lib.cjs');
const { devices } = require('playwright');
const { checker } = require('./checker.cjs');
const fs = require('fs');
const DIR = require('path').join(L.OUT, '');
const PROFILES = [
  ['Moto G4 (low-end, 4x CPU slowdown)', devices['Moto G4'], 4],
  ['Galaxy S9+ (narrow 320 px)', devices['Galaxy S9+'], 1],
  ['Galaxy S8', devices['Galaxy S8'], 1],
  ['Galaxy S24 (360x780, like the S21)', devices['Galaxy S24'], 1],
  ['Pixel 5', devices['Pixel 5'], 1],
  ['Pixel 7', devices['Pixel 7'], 1],
  ['Galaxy A55 (480 px wide)', devices['Galaxy A55'], 1],
  ['Galaxy Tab S4 (tablet)', devices['Galaxy Tab S4'], 1],
  ['Pixel 7 landscape', devices['Pixel 7 landscape'], 1],
];
(async () => {
  const browser = await L.launch(); const rows = [];
  for (const [name, dev, cpu] of PROFILES) {
    const ctx = await browser.newContext({ ...dev });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('__w')) { sessionStorage.setItem('__w', '1'); localStorage.clear(); } });
    const page = await ctx.newPage(); const log = L.watch(page);
    const cdp = await ctx.newCDPSession(page);
    if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const t0 = Date.now(); await page.goto(L.URL); const titleMs = await L.waitTitle(page, 120000).catch(() => -1);
    const probs = {};
    const check = async (tag) => { const p = (await page.evaluate(checker)).filter((x) => x.kind !== 'shortened …'); if (p.length) probs[tag] = p.slice(0, 4); };
    await check('title');
    await L.pressText(page, /^Start Culinary Career/, 1); await L.sleep(3000);
    await check('tutorial');
    await L.pressText(page, /^Skip tutorial$/, 1); await L.sleep(700);
    await page.evaluate(() => { window.__simSteps = 2; });
    const end = Date.now() + 25000; while (Date.now() < end) { await L.botTick(page); await L.sleep(300); }
    await page.evaluate(() => { window.__simSteps = 1; });
    await L.closePanels(page); await L.sleep(500);
    await check('HUD');
    await page.screenshot({ path: `${DIR}dev_${name.replace(/[^a-z0-9]+/gi, '_')}.png` });
    for (const d of ['Kitchen', 'Missions', 'Settings']) { await L.openDock(page, d); await check(d); await L.closePanels(page); }
    const info = await page.evaluate(() => { const e = window.__eng; const r = e.renderer; const c = r.domElement; return { quality: e.getGraphicsQuality(), pixelRatio: r.getPixelRatio(), canvas: `${c.width}x${c.height}`, calls: r.info.render.calls }; });
    const f = await L.frameTime(page, 3000); const s = await L.state(page);
    const row = { name, viewport: `${dev.viewport.width}x${dev.viewport.height}@${dev.deviceScaleFactor}`, android: (dev.userAgent.match(/Android [0-9.]+/) || ['-'])[0], cpuSlowdown: cpu, titleMs, ...info, frameAvg: f.avg, served: s.served, uiProblems: Object.keys(probs).length ? probs : 'none', errors: log.pageErrors.length };
    rows.push(row); console.log(JSON.stringify(row));
    fs.writeFileSync(DIR + 'devices.json', JSON.stringify(rows, null, 1));
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR', e.stack.slice(0, 400)); process.exit(1); });
