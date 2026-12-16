const L = require('./lib.cjs');
const U = L.URL;
(async () => {
  const browser = await L.launch();
  const ctx = await L.phone(browser); const page = await ctx.newPage(); const log = L.watch(page);
  await page.addInitScript(() => {
    const cbs = [];
    window.__capCalls = [];
    window.Capacitor = {
      isNativePlatform: () => true, getPlatform: () => 'android',
      addListener: (p, e, cb) => { window.__capCalls.push('addListener ' + p + ' ' + e); cbs.push(cb); return { remove: () => window.__capCalls.push('remove') }; },
      nativePromise: (p, m) => { window.__capCalls.push('call ' + p + ' ' + m); return Promise.resolve(); },
    };
    window.__back = () => cbs.forEach((cb) => cb({ canGoBack: true }));
    window.__backErr = () => cbs.forEach((cb) => cb(null, new Error('not implemented')));
  });
  const res = [];
  const rec = (id, ok, info) => { res.push({ id, ok, info }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' :: ' + info); };
  const txt = () => page.evaluate(() => document.body.innerText);
  const calls = () => page.evaluate(() => window.__capCalls.slice());
  await page.goto(U); await L.waitTitle(page);
  let c = await calls();
  rec('N1 listener registered once', c.filter((x) => x.startsWith('addListener App backButton')).length === 1, JSON.stringify(c));
  await page.evaluate(() => window.__back()); await L.sleep(500);
  c = await calls(); let t = await txt();
  rec('N2 back on title -> minimizeApp, title stays', c.includes('call App minimizeApp') && /Continue|New Game|Start/i.test(t) && page.url() === U, JSON.stringify(c));
  await L.pressText(page, /^Start Culinary Career/, 1); await L.sleep(6000);
  const tEnd = Date.now() + 240000;
  while (Date.now() < tEnd) { const g = await page.evaluate(() => window.__eng.saveRef.current.guideStep ?? window.__eng.saveRef.current.tutorialStep); if (g === 99) break; await L.botTick(page); await L.sleep(250); }
  for (let i = 0; i < 6; i++) { await L.closePanels(page).catch(() => {}); await L.sleep(300); }
  await L.openDock(page, 'Kitchen');
  const openBefore = await page.locator('[aria-label="Close panel"]').count();
  await page.evaluate(() => window.__back()); await L.sleep(800);
  const openAfter = await page.locator('[aria-label="Close panel"]').count(); t = await txt();
  rec('N3 back with a panel open closes the panel, no pause', openBefore > 0 && openAfter === 0 && !/Resume Game/.test(t), `panels ${openBefore}->${openAfter}, paused=${/Resume Game/.test(t)}`);
  { let prev = (await txt()).split(/\n+/); for (let k = 0; k < 3; k++) { await page.evaluate(() => window.__back()); await L.sleep(800); t = await txt(); const cur = t.split(/\n+/); console.log("after back", k, "paused", /Resume Game/.test(t), "gone:", JSON.stringify(prev.filter((x) => !cur.includes(x)).slice(0, 12))); prev = cur; if (/Resume Game/.test(t)) break; } }
  rec('N4 back during play pauses', /Resume Game/.test(t), 'pause menu=' + /Resume Game/.test(t));
  for (let i = 0; i < 25; i++) { await page.evaluate(() => window.__back()); await L.sleep(20); }
  await L.sleep(800); t = await txt(); c = await calls();
  rec('N5 back x25 rapidly: app stays, no minimize while in game', page.url() === U && /Resume Game|\$/.test(t) && c.filter((x) => x.includes('minimizeApp')).length === 1, `url ${page.url()}, minimize calls ${c.filter((x) => x.includes('minimizeApp')).length}`);
  await L.pressText(page, /^Resume Game/, 1); await L.sleep(800);
  await page.evaluate(() => window.__backErr()); await L.sleep(500); t = await txt();
  rec('N6 error callback from bridge is ignored', !/Resume Game/.test(t), 'paused=' + /Resume Game/.test(t));
  rec('N7 no page errors', log.pageErrors.length === 0, JSON.stringify(log.pageErrors.slice(0, 3)));
  require('fs').writeFileSync(require('path').join(L.OUT, 'backnative.json'), JSON.stringify(res, null, 1));
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR ' + e.message); process.exit(1); });
