// Phase 3: stress (long session, repeated loads, create/destroy cycles, CPU throttling, memory pressure).
const L = require('./lib.cjs');
const fs = require('fs');
const DIR = require('path').join(L.OUT, '');
const results = []; const samples = [];
const rec = (id, name, expected, actual, pass) => { results.push({ id, name, expected, actual, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} :: ${actual}`); fs.writeFileSync(DIR + 'stress.json', JSON.stringify({ results, samples }, null, 1)); };
const LONG_MIN = +(process.argv[2] || 30);

async function sample(page, tag) {
  const s = await L.state(page); const f = await L.frameTime(page, 2500);
  const dom = await page.evaluate(() => document.getElementsByTagName('*').length);
  const row = { t: tag, ...s, frameAvg: f.avg, frameP95: f.p95, dom };
  samples.push(row); console.log(JSON.stringify(row)); return row;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

(async () => {
  const browser = await L.launch();
  const ctx = await L.phone(browser);
  const page = await ctx.newPage(); const log = L.watch(page);
  const cdp = await ctx.newCDPSession(page);
  await page.goto(L.URL); await L.waitTitle(page);
  await L.pressText(page, /^Start Culinary Career/, 1); await L.sleep(2500);
  await L.pressText(page, /^Skip tutorial$/, 1); await L.sleep(600);
  // give the run some money and levels so staff, machines and expansions exist (busier scene)
  await L.openDock(page, 'Settings'); await L.pressText(page, /^\+1 Level$/, 8); await L.pressText(page, /^\+\$10,000$/, 6); await L.sleep(1200); await L.closePanels(page);
  for (let i = 0; i < 10; i++) { await L.botTick(page); await L.sleep(250); }
  for (const d of ['Kitchen', 'Restaurant', 'Staff']) { await L.closePanels(page); await L.openDock(page, d); for (const t of (await L.drawerTabs(page)).length ? await L.drawerTabs(page) : ['']) { if (t) await L.clickTab(page, t); await L.buyAll(page, 12); } }
  await L.closePanels(page);
  for (let i = 0; i < 10; i++) { await L.botTick(page); await L.sleep(250); }
  const base = await sample(page, 'start');

  // S1 long session: bot plays continuously at x4 speed
  await page.evaluate(() => { window.__simSteps = 4; });
  const t0 = Date.now(); let nextSample = t0 + 60000;
  while (Date.now() - t0 < LONG_MIN * 60000) {
    await L.botTick(page).catch(() => {}); await L.sleep(280);
    if (Date.now() > nextSample) { nextSample += 60000; await page.evaluate(() => { window.__simSteps = 1; }); await sample(page, `min ${Math.round((Date.now() - t0) / 60000)}`); await page.evaluate(() => { window.__simSteps = 4; }); }
  }
  await page.evaluate(() => { window.__simSteps = 1; });
  const long = samples.slice(1);
  const third = Math.max(1, Math.floor(long.length / 3));
  const early = long.slice(0, third), late = long.slice(-third);
  const heapE = mean(early.map((x) => x.heapMB)), heapL = mean(late.map((x) => x.heapMB));
  const frameE = mean(early.map((x) => x.frameAvg)), frameL = mean(late.map((x) => x.frameAvg));
  const last = long[long.length - 1];
  const bad1 = await L.saveSane(page);
  rec('S1', `Long session: ${LONG_MIN} min real time at x4 game speed (bot playing)`, 'textures flat, heap and frame time not growing, guests keep being served, no errors',
    `game days ${base.day}->${last.day}, served ${base.served}->${last.served}; textures ${base.tex}->${last.tex} (max ${Math.max(...long.map((x) => x.tex))}); geometries ${base.geo}->${last.geo} (max ${Math.max(...long.map((x) => x.geo))}); heap early ${heapE.toFixed(0)} MB vs late ${heapL.toFixed(0)} MB; frame early ${frameE.toFixed(1)} ms vs late ${frameL.toFixed(1)} ms; DOM ${base.dom}->${last.dom}; invalid ${JSON.stringify(bad1)}; errors ${log.pageErrors.length}`,
    last.served > base.served + 20 && Math.max(...long.map((x) => x.tex)) <= base.tex + 10 && heapL < heapE * 1.35 + 10 && frameL < frameE * 1.3 + 5 && !bad1.length && !log.pageErrors.length);

  // S2 repeated scene loading: switch restaurants 3 rounds x 4 cuisines
  const s2a = await sample(page, 'before cuisine cycles');
  for (let r = 0; r < 3; r++) {
    for (const name of ['Trattoria Roma', 'Sakura Ramen House', 'Casa Fiesta', 'Caravanserai Baku']) {
      await L.closePanels(page); await L.openDock(page, 'Settings'); await L.pressText(page, new RegExp(name), 1); await L.sleep(3000); await L.closePanels(page);
      for (let i = 0; i < 6; i++) { await L.botTick(page); await L.sleep(250); }
    }
  }
  const s2b = await sample(page, 'after 12 cuisine switches');
  rec('S2', 'Repeated scene loading: 12 restaurant switches', 'memory returns to a stable level, no errors', `tex ${s2a.tex}->${s2b.tex}, geo ${s2a.geo}->${s2b.geo}, progs ${s2a.progs}->${s2b.progs}, heap ${s2a.heapMB}->${s2b.heapMB} MB, frame ${s2a.frameAvg}->${s2b.frameAvg} ms, errors ${log.pageErrors.length}`,
    s2b.tex <= s2a.tex + 40 && s2b.heapMB < s2a.heapMB + 60 && !log.pageErrors.length);

  // S3 create / destroy cycles: zones, car, design mode, forced rebuilds
  const s3a = await sample(page, 'before create/destroy cycles');
  await page.evaluate(async () => {
    const e = window.__eng; const z = ['home', 'dealership', 'park', 'foodstreet', 'bank', 'restaurant'];
    for (let i = 0; i < 30; i++) { try { e.teleportToZone(z[i % z.length]); } catch {} await new Promise((r) => setTimeout(r, 60)); }
    for (let i = 0; i < 20; i++) { try { e.setDesignMode(i % 2 === 0); } catch {} await new Promise((r) => setTimeout(r, 60)); }
    e.setDesignMode(false);
    for (let i = 0; i < 30; i++) { e.syncDynamicWorld(true); await new Promise((r) => setTimeout(r, 80)); }
    try { e.teleportToZone('restaurant'); } catch {}
  });
  await L.sleep(2000);
  const s3b = await sample(page, 'after create/destroy cycles');
  rec('S3', 'Create/destroy: 30 zone teleports, 20 design-mode toggles, 30 full rebuilds', 'textures and geometries back to a stable level, no errors', `tex ${s3a.tex}->${s3b.tex}, geo ${s3a.geo}->${s3b.geo}, objs ${s3a.objs}->${s3b.objs}, heap ${s3a.heapMB}->${s3b.heapMB} MB, errors ${log.pageErrors.length} ${JSON.stringify(log.pageErrors.slice(0, 2))}`,
    s3b.tex <= s3a.tex + 10 && s3b.geo < s3a.geo * 1.5 && !log.pageErrors.length);

  // S4 low-end CPU emulation: throughput and frame time at 1x / 4x / 6x CPU slowdown
  const thr = {};
  for (const rate of [1, 4, 6]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const a = await L.state(page); const f = await L.frameTime(page, 4000);
    const end = Date.now() + 60000; while (Date.now() < end) { await L.botTick(page).catch(() => {}); await L.sleep(300); }
    const b = await L.state(page);
    thr[rate + 'x'] = { frameAvg: f.avg, p95: f.p95, servedPerMin: b.served - a.served };
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  rec('S4', 'Low-end CPU emulation (Chrome CPU throttling 1x/4x/6x), 1 min of play each', 'game stays playable (guests served) and error-free', JSON.stringify(thr) + ` errors ${log.pageErrors.length}`, thr['6x'].servedPerMin > 0 && !log.pageErrors.length);

  // S5 memory pressure signal
  await cdp.send('Memory.simulatePressureNotification', { level: 'critical' }).catch((e) => console.log('pressure n/a', e.message));
  const end5 = Date.now() + 15000; while (Date.now() < end5) { await L.botTick(page); await L.sleep(300); }
  const s5 = await sample(page, 'after memory pressure');
  rec('S5', 'Critical memory-pressure notification while playing', 'no crash, game continues', `served ${s5.served}, errors ${log.pageErrors.length}`, !log.pageErrors.length);

  // S6 performance after all cycles vs the start
  rec('S6', 'Performance after all stress cycles vs. the start', 'frame time within 30% of the start, textures flat', `frame ${base.frameAvg}->${s5.frameAvg} ms, p95 ${base.frameP95}->${s5.frameP95} ms, draw calls ${base.calls}->${s5.calls}, tex ${base.tex}->${s5.tex}, heap ${base.heapMB}->${s5.heapMB} MB`,
    s5.frameAvg < base.frameAvg * 1.3 + 5 && s5.tex <= base.tex + 40);
  rec('S7', 'No JavaScript errors in the stress run', '0', `${log.pageErrors.length} ${JSON.stringify(log.pageErrors.slice(0, 4))}; warnings ${JSON.stringify([...log.warnings.entries()].slice(0, 6))}`, log.pageErrors.length === 0);
  await page.screenshot({ path: DIR + 'stress_end.png' });
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR', e.stack.slice(0, 500)); process.exit(1); });
