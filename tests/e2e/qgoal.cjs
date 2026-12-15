const L = require('./lib.cjs');
const U = process.argv[2] || L.URL;
const KEY = 'restaurant_empire_save_v1';
(async () => {
  const browser = await L.launch();
  const ctx = await L.phone(browser); const page = await ctx.newPage(); const log = L.watch(page);
  await page.goto(U); await L.waitTitle(page);
  await L.pressText(page, /^Start Culinary Career/, 1); await L.sleep(5000);
  let s = await L.state(page); const t0 = Date.now();
  while (s.guide !== 99 && Date.now() - t0 < 300000) { await L.botTick(page); await L.sleep(300); s = await L.state(page); }
  await L.sleep(1500);
  await page.evaluate(() => document.querySelector('[aria-label="Pause game"]').click()); await L.sleep(800);
  await L.pressText(page, /Save Progress/, 1); await L.sleep(1000);
  await page.goto(U); await L.waitTitle(page);
  const before = await page.evaluate((KEY) => { const o = JSON.parse(localStorage.getItem(KEY)); return { cash: o.restaurantCash, qg: o.quickGoals }; }, KEY);
  const plantedJson = await page.evaluate((KEY) => { const o = JSON.parse(localStorage.getItem(KEY)); o.quickGoals = { completed: o.quickGoals?.completed ?? 0, current: { id: 'qg_test', kind: 'serve_orders', target: 2, progress: 0, reward: 58 } }; return JSON.stringify(o); }, KEY);
  await ctx.close();
  const ctx2 = await L.phone(browser, { clear: false });
  await ctx2.addInitScript(([KEY, s]) => { if (!sessionStorage.getItem('__p')) { sessionStorage.setItem('__p', '1'); localStorage.setItem(KEY, s); } }, [KEY, plantedJson]);
  const page2 = await ctx2.newPage(); const log2 = L.watch(page2);
  await page2.goto(U); await L.waitTitle(page2);
  const planted = await page2.evaluate((KEY) => JSON.parse(localStorage.getItem(KEY)).quickGoals, KEY);
  await L.pressText(page2, /^Continue/, 1); await L.sleep(3000);
  let st = await L.state(page2); const served0 = st.served;
  const g0 = await page2.evaluate(() => window.__eng.saveRef.current.quickGoals);
  const t1 = Date.now(); let g = g0;
  while (Date.now() - t1 < 240000) { await L.botTick(page2); await L.sleep(300); g = await page2.evaluate(() => window.__eng.saveRef.current.quickGoals); if (g.completed > (g0.completed ?? 0)) break; }
  await L.sleep(1500);
  st = await L.state(page2);
  const cashLog = await page2.evaluate(() => window.__eng.saveRef.current.restaurantCash);
  console.log(JSON.stringify({ before, planted, afterLoad: g0, after: await page2.evaluate(() => window.__eng.saveRef.current.quickGoals), served: [served0, st.served], cash: cashLog, secs: Math.round((Date.now() - t1) / 1000), errors: log.pageErrors.length + log2.pageErrors.length }, null, 1));
  const ok = g.completed > (g0.completed ?? 0) && g0.current?.id === 'qg_test';
  console.log((ok ? 'PASS' : 'FAIL') + ' J4b quick goal "serve 2 orders" completes and the next goal is set');
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR ' + e.message); process.exit(1); });
