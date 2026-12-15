// Phase 3 journey part 2: J7b (new cuisine served over longer play), J9 (hard kill), J10 (offline earnings), J10b, J11
const L = require('./lib.cjs');
const fs = require('fs');
const U = process.argv[2] || L.URL;
const KEY = 'restaurant_empire_save_v1';
const OUT = require('path').join(L.OUT, 'journey2.json');
const results = [];
const rec = (id, name, expected, actual, pass) => { results.push({ id, name, expected, actual, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} :: ${actual}`); fs.writeFileSync(OUT, JSON.stringify(results, null, 1)); };
async function play(page, ms) { const end = Date.now() + ms; while (Date.now() < end) { await L.botTick(page).catch(() => {}); await L.sleep(300); } }
async function plantedCtx(browser, json, mutate) {
  const ctx = await L.phone(browser, { clear: false });
  await ctx.addInitScript(([KEY, s, m]) => { if (!sessionStorage.getItem('__p')) { sessionStorage.setItem('__p', '1'); const o = JSON.parse(s); if (m) o.lastSeenAt = Date.now() - m; localStorage.setItem(KEY, JSON.stringify(o)); } }, [KEY, json, mutate || 0]);
  return ctx;
}
(async () => {
  const browser = await L.launch();
  const errs = [];
  const ctx = await L.phone(browser); const page = await ctx.newPage(); const log = L.watch(page);
  await page.goto(U); await L.waitTitle(page);
  await L.pressText(page, /^Start Culinary Career/, 1); await L.sleep(5000);
  let s = await L.state(page); const t0 = Date.now();
  while (s.guide !== 99 && Date.now() - t0 < 300000) { await L.botTick(page); await L.sleep(300); s = await L.state(page); }
  for (let i = 0; i < 4; i++) { await L.closePanels(page); await L.sleep(300); }
  await L.openDock(page, 'Settings');
  for (let i = 0; i < 3; i++) { await L.pressText(page, /^\+\$10,000/, 1); await L.sleep(300); }
  const okJump = await L.pressText(page, /Casa Fiesta/, 1); await L.sleep(4000);
  for (let i = 0; i < 4; i++) { await L.closePanels(page); await L.sleep(300); }
  const pre = await L.state(page);
  const marks = [];
  for (let m = 0; m < 4; m++) { await play(page, 45000); marks.push((await L.state(page)).served - pre.served); }
  const post = await L.state(page);
  rec('J7b', 'New restaurant (Casa Fiesta) keeps serving over 3 min of play', 'guests served keep growing', `jump=${okJump} cuisine=${post.cuisine}, served after 45/90/135/180 s: ${marks.join('/')}, errors ${log.pageErrors.length}`, post.cuisine === 'mexican' && marks[3] >= 2 && !log.pageErrors.length);

  // J9 hard kill: take the last autosave as stored, drop the context without any close event, reopen from that storage
  await play(page, 25000);
  const live = await L.state(page);
  const stored = await page.evaluate((KEY) => localStorage.getItem(KEY), KEY);
  const storedServed = JSON.parse(stored).stats.customersServed;
  errs.push(...log.pageErrors);
  await page.evaluate(() => { window.onpagehide = null; }).catch(() => {});
  await ctx.close();
  const ctx2 = await plantedCtx(browser, stored); const p2 = await ctx2.newPage(); const log2 = L.watch(p2);
  await p2.goto(U); await L.waitTitle(p2); await L.pressText(p2, /^Continue/, 1); await L.sleep(3500);
  const after = await L.state(p2);
  rec('J9', 'App killed mid-game (no close event), then reopened', 'loads the last autosave (at most ~10 s of play lost), valid save, no errors', `served live ${live.served}, last autosave ${storedServed}, after reopen ${after.served}; level ${live.level}->${after.level}; invalid ${JSON.stringify(await L.saveSane(p2))}; errors ${log2.pageErrors.length}`, after.served === storedServed && after.level === live.level && !log2.pageErrors.length);
  await play(p2, 5000);
  await p2.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await p2.goto(U); await L.waitTitle(p2);
  const stored2 = await p2.evaluate((KEY) => localStorage.getItem(KEY), KEY);
  errs.push(...log2.pageErrors);
  await ctx2.close();

  // J10 offline earnings after 3 h
  const ctx3 = await plantedCtx(browser, stored2, 3 * 3600 * 1000); const p3 = await ctx3.newPage(); const log3 = L.watch(p3);
  await p3.goto(U); await L.waitTitle(p3);
  const cashBefore = JSON.parse(stored2).restaurantCash;
  await L.pressText(p3, /^Continue/, 1); await L.sleep(3500);
  const t10 = await L.text(p3);
  const shown = /Welcome back|while you were away|away/i.test(t10);
  const claimed = await L.pressText(p3, /^(Collect|Claim).*/i, 1); await L.sleep(800);
  const claimedAgain = await L.pressText(p3, /^(Collect|Claim).*/i, 1); await L.sleep(1200);
  const cashAfter = (await L.state(p3)).cash;
  rec('J10', 'Offline earnings after 3 h away', 'welcome-back reward shown and added once', `shown=${shown}, collect taps ${claimed}+${claimedAgain}, cash ${cashBefore}->${cashAfter}, text: ${t10.replace(/\n+/g, ' | ').match(/[^|]*(away|Welcome)[^|]*\|[^|]*\|[^|]*/i)?.[0]}`, shown && cashAfter > cashBefore);
  // J10b reopen right away: no second reward
  await p3.goto(U); await L.waitTitle(p3); await L.pressText(p3, /^Continue/, 1); await L.sleep(3500);
  const t10b = await L.text(p3);
  rec('J10b', 'Reopen right after collecting: no second offline reward', 'no welcome-back popup', `popup=${/Welcome back|while you were away/i.test(t10b)}`, !/Welcome back|while you were away/i.test(t10b));
  errs.push(...log3.pageErrors);
  rec('J11', 'No JavaScript errors in part 2', '0 page errors', `${errs.length} ${JSON.stringify(errs.slice(0, 4))}`, errs.length === 0);
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR', e.message); process.exit(1); });
