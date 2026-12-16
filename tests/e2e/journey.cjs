// Phase 3: complete player journey on a 360x780 phone profile, driven by a bot that plays like a player.
const L = require('./lib.cjs');
const fs = require('fs');
const OUT = require('path').join(L.OUT, 'journey.json');
const results = []; const t00 = Date.now();
const rec = (id, name, expected, actual, pass, extra) => { results.push({ id, name, expected, actual, pass, ...(extra || {}) }); console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} :: ${actual}`); fs.writeFileSync(OUT, JSON.stringify(results, null, 1)); };

async function play(page, ms, { perfect = false } = {}) {
  const end = Date.now() + ms; const acts = {};
  while (Date.now() < end) { const a = await L.botTick(page, { perfect: perfect && Math.random() < 0.5 }).catch((e) => 'ERR'); const k = a.split(':')[0]; acts[k] = (acts[k] || 0) + 1; await L.sleep(300); }
  return acts;
}

(async () => {
  const browser = await L.launch();
  const ctx = await L.phone(browser);
  const page = await ctx.newPage(); const log = L.watch(page);
  const cdp = await ctx.newCDPSession(page);

  // J1 fresh install, first launch
  await page.goto(L.URL);
  const titleMs = await L.waitTitle(page);
  const saveOnTitle = await page.evaluate(() => localStorage.getItem('restaurant_empire_save_v1'));
  const tTitle = await L.text(page);
  rec('J1', 'Fresh install: first launch reaches the title screen', 'title < 15 s, Start button, no save yet, no errors',
    `title in ${titleMs} ms, start=${/Start Culinary Career/.test(tTitle)}, continue=${/Continue/.test(tTitle)}, save=${!!saveOnTitle}, errors=${log.pageErrors.length}`,
    titleMs < 15000 && /Start Culinary Career/.test(tTitle) && !/Continue/.test(tTitle) && !saveOnTitle && !log.pageErrors.length);
  await L.sleep(11000);
  const saveAfterWait = await page.evaluate(() => localStorage.getItem('restaurant_empire_save_v1'));
  rec('J1b', 'No save written while idling on the title screen (Phase 2 AUD-009)', 'no save after 11 s', `save=${!!saveAfterWait}`, !saveAfterWait);

  // J2 tutorial, completed by following it
  await page.locator('button', { hasText: /Start Culinary Career/ }).click(); await L.sleep(2000);
  await page.evaluate(() => { window.__simSteps = 2; });
  const tutStart = Date.now(); let s = await L.state(page); const stepsSeen = new Set();
  while (s.guide !== 99 && Date.now() - tutStart < 360000) { await L.botTick(page); await L.sleep(300); s = await L.state(page); stepsSeen.add(s.guide); }
  rec('J2', 'Tutorial can be completed by following it', 'guideStep reaches 99 (done), steps in order', `guide=${s.guide} after ${Math.round((Date.now() - tutStart) / 1000)} s, steps seen ${[...stepsSeen].join(',')}, served=${s.served}`, s.guide === 99);

  // J3 restaurant operations: cooking and serving for a while
  const before = await L.state(page);
  const acts = await play(page, 240000, { perfect: true });
  const after = await L.state(page);
  const sane3 = await L.saveSane(page);
  rec('J3', 'Restaurant operations: cook, serve, clean for 4 min (x2 speed)', 'guests served, money and XP grow, save values valid',
    `served ${before.served}->${after.served}, cooked ${before.cooked}->${after.cooked}, cash ${before.cash}->${after.cash}, level ${before.level}->${after.level}, day ${before.day}->${after.day}, rep ${after.rep}, actions ${JSON.stringify(acts)}, invalid=${JSON.stringify(sane3)}`,
    after.served > before.served + 5 && after.level >= before.level && sane3.length === 0);

  // J4 currency and rewards: daily bonus / quick goals happened along the way
  const save4 = await page.evaluate(() => { const s = window.__eng.saveRef.current; return { daily: s.dailyLogin, goals: s.quickGoals.completed, stars: s.totalStars, mastery: s.recipeMastery }; });
  rec('J4', 'Rewards: daily bonus and quick goals', 'daily bonus claimed once; quick goals completing', JSON.stringify(save4), save4.daily.totalDaysClaimed === 1 && save4.goals >= 1);

  // J5 purchases, recruitment and unlocks (tester money so every shop can be tried)
  await L.closePanels(page);
  await L.openDock(page, 'Settings');
  await L.pressText(page, /^\+1 Level$/, 12); await L.sleep(1200);
  await L.pressText(page, /^\+\$10,000$/, 10); await L.sleep(500);
  await L.closePanels(page);
  for (let i = 0; i < 8; i++) { await L.botTick(page); await L.sleep(250); }
  const pre5 = await L.state(page);
  const shop = {};
  for (const dock of ['Kitchen', 'Restaurant', 'Staff', 'City', 'Lifestyle']) {
    await L.closePanels(page);
    if (!(await L.openDock(page, dock))) { shop[dock] = 'no dock button'; continue; }
    const tabs = await L.drawerTabs(page);
    const bought = [];
    for (const t of tabs.length ? tabs : ['']) {
      if (t) await L.clickTab(page, t);
      bought.push(...(await L.buyAll(page, 20)).map((x) => `${t ? t + ': ' : ''}${x}`));
      const bad = await L.saveSane(page); if (bad.length) bought.push('INVALID ' + bad.join(';'));
    }
    shop[dock] = bought;
    for (let i = 0; i < 3; i++) { await L.botTick(page); await L.sleep(250); }
  }
  await L.closePanels(page);
  for (let i = 0; i < 10; i++) { await L.botTick(page); await L.sleep(300); }
  const post5 = await L.state(page);
  const sane5 = await L.saveSane(page);
  const total = Object.values(shop).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);
  fs.writeFileSync(require('path').join(L.OUT, 'shop.json'), JSON.stringify(shop, null, 1));
  rec('J5', 'Purchases: equipment, expansions, themes, recipes, staff, city, lifestyle', 'items bought, cash drops, never negative, no errors',
    `${total} buy/use taps; cash ${pre5.cash}->${post5.cash}, upgrades ${pre5.upgrades}->${post5.upgrades}, staff ${pre5.staff}->${post5.staff}, recipes ${pre5.recipes}->${post5.recipes}, textures ${pre5.tex}->${post5.tex}, invalid=${JSON.stringify(sane5)}, pageErrors=${log.pageErrors.length}`,
    total > 5 && post5.cash < pre5.cash && post5.cash >= 0 && sane5.length === 0 && !log.pageErrors.length);
  rec('J5b', 'Employee recruitment', 'at least one staff hired', `staff ${pre5.staff}->${post5.staff}`, post5.staff > pre5.staff);

  // J6 play with the new staff and machines
  const pre6 = await L.state(page);
  await play(page, 120000);
  const post6 = await L.state(page);
  rec('J6', 'Play after purchases (staff working, more machines)', 'guests served, no errors', `served ${pre6.served}->${post6.served}, cooked ${pre6.cooked}->${post6.cooked}, cash ${pre6.cash}->${post6.cash}, tex ${post6.tex}, errors ${log.pageErrors.length}`, post6.served > pre6.served && !log.pageErrors.length);

  // J7 unlock new content: open the next restaurants of the chain
  const cuisines = [];
  for (const name of ['Trattoria Roma', 'Sakura Ramen House', 'Casa Fiesta', 'Caravanserai Baku']) {
    await L.closePanels(page); await L.openDock(page, 'Settings');
    const ok = await L.pressText(page, new RegExp(name), 1); await L.sleep(4000);
    await L.closePanels(page);
    for (let i = 0; i < 8; i++) { await L.botTick(page); await L.sleep(300); }
    const pre = await L.state(page);
    await play(page, 45000);
    const st = await L.state(page);
    cuisines.push(`${name}: opened=${ok} cuisine=${st.cuisine} recipes=${st.recipes} served+${st.served - pre.served} tex=${st.tex} geo=${st.geo}`);
  }
  const sane7 = await L.saveSane(page);
  const st7 = await L.state(page);
  rec('J7', 'Unlock new restaurants (4 cuisines) and play each', 'each opens, guests served, no errors', cuisines.join(' | ') + ` invalid=${JSON.stringify(sane7)}`,
    st7.cuisine !== 'bistro' && sane7.length === 0 && !log.pageErrors.length && !cuisines.some((c) => /served\+0/.test(c)));

  // J8 save, close and reopen (normal close)
  await L.closePanels(page);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const snap = await page.evaluate(() => { const s = window.__eng.saveRef.current; return JSON.stringify({ level: s.restaurantLevel, staff: s.staff.length, recipes: s.unlockedRecipes.length, cuisine: s.activeCuisine, exp: s.expansions, cars: s.ownedVehicles, houses: s.ownedHouses, owned: s.ownedRestaurants, served: s.stats.customersServed }); });
  await page.reload(); await L.waitTitle(page);
  const hasContinue = /Continue/.test(await L.text(page));
  await L.pressText(page, /^Continue/, 1); await L.sleep(3000);
  const snap2 = await page.evaluate(() => { const s = window.__eng.saveRef.current; return JSON.stringify({ level: s.restaurantLevel, staff: s.staff.length, recipes: s.unlockedRecipes.length, cuisine: s.activeCuisine, exp: s.expansions, cars: s.ownedVehicles, houses: s.ownedHouses, owned: s.ownedRestaurants, served: s.stats.customersServed }); });
  rec('J8', 'Close and reopen: progress restored', 'Continue offered; level, staff, recipes, cuisine, expansions, cars, homes, chain identical', `continue=${hasContinue}; same=${snap === snap2}; ${snap2}`, hasContinue && snap === snap2);

  // J9 hard kill (no pagehide), reopen within 10 s autosave window
  await play(page, 25000);
  const preKill = await L.state(page);
  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('restaurant_empire_save_v1')).stats.customersServed);
  await cdp.send('Page.crash').catch(() => {});
  await L.sleep(1000);
  const page2 = await ctx.newPage(); const log2 = L.watch(page2);
  await page2.goto(L.URL); await L.waitTitle(page2);
  await L.pressText(page2, /^Continue/, 1); await L.sleep(3000);
  const afterKill = await L.state(page2);
  rec('J9', 'App killed mid-game (no close event), then reopened', 'loads the last autosave (at most ~10 s of play lost), no errors',
    `served live ${preKill.served}, last autosave ${persisted}, after reopen ${afterKill.served}; level ${preKill.level}->${afterKill.level}; errors ${log2.pageErrors.length}`,
    afterKill.served === persisted && afterKill.level === preKill.level && !log2.pageErrors.length);

  // J10 offline earnings after time away (chain restaurants earn while closed)
  await page2.evaluate(() => { const s = JSON.parse(localStorage.getItem('restaurant_empire_save_v1')); s.lastSeenAt = Date.now() - 3 * 3600 * 1000; localStorage.setItem('restaurant_empire_save_v1', JSON.stringify(s)); });
  const cashBefore = await page2.evaluate(() => JSON.parse(localStorage.getItem('restaurant_empire_save_v1')).restaurantCash);
  // reopen without the pagehide save overwriting the planted time
  const page3 = await ctx.newPage(); const log3 = L.watch(page3);
  await page2.close({ runBeforeUnload: false }).catch(() => {});
  // page2 pagehide saved again; plant once more before page3 loads
  await page3.evaluate(() => 0).catch(() => {});
  await page3.addInitScript(() => { if (!sessionStorage.getItem('__planted')) { sessionStorage.setItem('__planted', '1'); const s = JSON.parse(localStorage.getItem('restaurant_empire_save_v1')); s.lastSeenAt = Date.now() - 3 * 3600 * 1000; localStorage.setItem('restaurant_empire_save_v1', JSON.stringify(s)); } });
  await page3.goto(L.URL); await L.waitTitle(page3);
  await L.pressText(page3, /^Continue/, 1); await L.sleep(3500);
  const t10 = await L.text(page3);
  const offlineShown = /Welcome back|while you were away|Offline|earned/i.test(t10);
  const claimed = await L.pressText(page3, /^(Collect|Claim).*/i, 1); await L.sleep(1200);
  const cashAfter = (await L.state(page3)).cash;
  rec('J10', 'Offline earnings after 3 h away', 'welcome-back reward shown and added once', `shown=${offlineShown}, collected=${claimed}, cash ${cashBefore}->${cashAfter}`, offlineShown && cashAfter > cashBefore);

  const errs = [...log.pageErrors, ...log2.pageErrors, ...log3.pageErrors];
  rec('J11', 'No JavaScript errors during the whole journey', '0 page errors', `${errs.length} ${JSON.stringify(errs.slice(0, 5))}; console errors ${log.consoleErrors.length + log2.consoleErrors.length + log3.consoleErrors.length} ${JSON.stringify([...log.consoleErrors, ...log2.consoleErrors].slice(0, 3))}`, errs.length === 0);
  console.log('journey minutes', ((Date.now() - t00) / 60000).toFixed(1));
  await page3.screenshot({ path: require('path').join(L.OUT, 'journey_end.png') });
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR', e.message); process.exit(1); });
