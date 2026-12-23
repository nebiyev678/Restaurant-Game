// Phase 3: edge cases (360x780 phone profile).
const L = require('./lib.cjs');
const fs = require('fs');
const OUT = require('path').join(L.OUT, 'edge.json');
const results = [];
const rec = (id, name, expected, actual, pass) => { results.push({ id, name, expected, actual, pass }); console.log(`${pass ? 'PASS' : 'FAIL'} ${id} ${name} :: ${actual}`); fs.writeFileSync(OUT, JSON.stringify(results, null, 1)); };
const KEY = 'restaurant_empire_save_v1';

async function startPlaying(page, { skipTutorial = true } = {}) {
  await page.goto(L.URL); await L.waitTitle(page);
  await L.pressText(page, /^(Start Culinary Career|Continue)/, 1); await L.sleep(2500);
  if (skipTutorial) { await L.pressText(page, /^Skip tutorial$/, 1); await L.sleep(600); await L.pressText(page, /^(Skip|Yes).*/, 1); await L.sleep(600); }
  for (let i = 0; i < 6; i++) { await L.botTick(page); await L.sleep(300); }
}
async function waitFor(page, fn, ms = 30000, arg) { const end = Date.now() + ms; while (Date.now() < end) { if (await page.evaluate(fn, arg)) return true; await L.sleep(300); } return false; }

(async () => {
  const browser = await L.launch();
  const ctx = await L.phone(browser);
  const page = await ctx.newPage(); const log = L.watch(page);
  await startPlaying(page);
  await page.evaluate(() => { window.__simSteps = 3; });

  // E1 rapid taps on Quick Cook
  // Machine signs are drawn inside the 3D scene: find one with a waiting order and tap it on screen
  const waitingSign = () => window.__eng.hudBadges.hitBoxes.find((h) => h.data.kind === 'station' && !h.data.locked && (h.data.pendingCount ?? 0) > 0);
  await waitFor(page, waitingSign, 40000);
  await page.evaluate(() => { window.__simSteps = 1; });
  const cash1 = (await L.state(page)).cash, jobs1 = await page.evaluate(() => window.__eng.cookJobs.size);
  const sign = await page.evaluate(() => { const h = window.__eng.hudBadges.hitBoxes.find((h) => h.data.kind === 'station' && !h.data.locked && (h.data.pendingCount ?? 0) > 0); const r = window.__eng.renderer.domElement.getBoundingClientRect(); return h && { x: r.left + (h.left + h.right) / 2, y: r.top + (h.top + h.bottom) / 2 }; });
  if (sign) await page.touchscreen.tap(sign.x, sign.y);
  // Tapping a machine sign from afar walks the chef into its circle first, then the cooking window opens
  await waitFor(page, () => [...document.querySelectorAll('button')].some((b) => /^Quick Cook/.test(b.innerText.trim())), 12000);
  await L.sleep(300);
  const taps = await page.evaluate(() => { let n = 0; for (let i = 0; i < 25; i++) { const q = [...document.querySelectorAll('button')].find((b) => /^Quick Cook/.test(b.innerText.trim())); if (q) { q.click(); n++; } } return n; });
  await L.sleep(800);
  const cash1b = (await L.state(page)).cash, jobs1b = await page.evaluate(() => window.__eng.cookJobs.size);
  rec('E1', 'Quick Cook tapped 25 times in a row', 'one dish starts, ingredients charged once', `taps delivered ${taps}, cook jobs ${jobs1}->${jobs1b}, cash ${cash1}->${cash1b}`, jobs1b - jobs1 === 1 && cash1 - cash1b > 0 && cash1 - cash1b < 30);

  // E2 "Next" pressed 60 times quickly + action key spam
  const e2 = await page.evaluate(() => { const e = window.__eng; for (let i = 0; i < 60; i++) { e.goToNextAction(); e.triggerContextAction(); } return e.cookJobs.size; });
  await L.sleep(1000);
  rec('E2', 'Next action and action key spammed 60 times', 'no errors, no duplicate cooking', `cook jobs ${e2}, errors ${log.pageErrors.length}`, !log.pageErrors.length && e2 <= 6);
  await L.closePanels(page);

  // E3 pause / resume spam
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => document.querySelector('button[aria-label="Pause game"]')?.click());
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Resume Game/.test(b.innerText.trim()))?.click());
  }
  await L.sleep(1200);
  const paused3 = await page.evaluate(() => window.__eng.paused);
  const resumeVisible = /Resume Game/.test(await L.text(page));
  rec('E3', 'Pause / resume pressed 40 times quickly', 'ends running (not stuck paused), no errors', `engine paused=${paused3}, pause menu showing=${resumeVisible}, errors ${log.pageErrors.length}`, !paused3 && !resumeVisible && !log.pageErrors.length);

  // E4 open / close every menu 25 times; DOM size and heap stable
  const domBefore = await page.evaluate(() => document.getElementsByTagName('*').length);
  const heapBefore = (await L.state(page)).heapMB;
  for (let r = 0; r < 25; r++) {
    for (const d of ['Kitchen', 'Restaurant', 'Missions', 'Settings']) {
      await page.evaluate((d) => document.querySelector(`button[aria-label="${d}"]`)?.click(), d);
      await L.sleep(40);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'Close panel' && b.offsetParent !== null)?.click());
    }
  }
  await L.sleep(1500); await L.closePanels(page);
  const domAfter = await page.evaluate(() => document.getElementsByTagName('*').length);
  const heapAfter = (await L.state(page)).heapMB;
  rec('E4', 'Open and close 4 menus 25 times each (100 cycles, 40 ms apart)', 'no errors, DOM and memory return to normal', `DOM nodes ${domBefore}->${domAfter}, heap ${heapBefore}->${heapAfter} MB, errors ${log.pageErrors.length}`, !log.pageErrors.length && domAfter < domBefore * 1.15 && heapAfter < heapBefore + 25);

  // E5 rapid tab switching inside a menu
  await L.openDock(page, 'Settings'); await L.pressText(page, /^\+1 Level$/, 4); await L.sleep(800); await L.closePanels(page);
  for (let i = 0; i < 6; i++) { await L.botTick(page); await L.sleep(200); }
  await L.openDock(page, 'Restaurant');
  const tabs = await L.drawerTabs(page);
  for (let i = 0; i < 120; i++) await page.evaluate((l) => [...document.querySelectorAll('.drawer-scroll div.p-1 > button')].find((x) => x.innerText.replace(/\s+/g, ' ').trim() === l)?.click(), tabs[i % tabs.length]);
  await L.sleep(800); await L.closePanels(page);
  rec('E5', 'Switch tabs 120 times in the Restaurant menu', 'no errors', `tabs ${JSON.stringify(tabs)}, errors ${log.pageErrors.length}`, tabs.length > 1 && !log.pageErrors.length);

  // E6 daily bonus double claim (fresh day planted)
  await page.evaluate((KEY) => { const e = window.__eng; e.saveRef.current = { ...e.saveRef.current, dailyLogin: { streak: 0, lastClaimDate: null, totalDaysClaimed: 0 } }; }, KEY);
  // reopen through reload so the app reads the planted state
  await page.evaluate((KEY) => { const s = JSON.parse(localStorage.getItem(KEY)); s.dailyLogin = { streak: 0, lastClaimDate: null, totalDaysClaimed: 0 }; localStorage.setItem(KEY, JSON.stringify(s)); }, KEY);
  const ctxB = await L.phone(browser, { clear: false });
  // copy storage into a fresh context page
  const saved = await page.evaluate((KEY) => localStorage.getItem(KEY), KEY);
  const pB = await ctxB.newPage(); const logB = L.watch(pB);
  await pB.addInitScript(([KEY, saved]) => { if (!sessionStorage.getItem('__p')) { sessionStorage.setItem('__p', '1'); localStorage.setItem(KEY, saved); } }, [KEY, saved]);
  await pB.goto(L.URL); await L.waitTitle(pB); await L.pressText(pB, /^Continue/, 1); await L.sleep(2500);
  const c6 = (await L.state(pB)).cash;
  // The bonus pops up by itself only after a guest is served; open it from the gift icon in the top bar
  await pB.evaluate(() => { const g = document.querySelector('button[aria-label="Daily bonus ready"]'); if (g && ![...document.querySelectorAll('button')].some((x) => /^Claim/.test(x.innerText.trim()))) g.click(); });
  await L.sleep(800);
  const claims = await pB.evaluate(() => { let n = 0; for (let i = 0; i < 10; i++) { const b = [...document.querySelectorAll('button')].find((x) => /^Claim/.test(x.innerText.trim())); if (b) { b.click(); n++; } } return n; });
  await L.sleep(1200);
  const c6b = (await L.state(pB)).cash; const dl = await pB.evaluate(() => window.__eng.saveRef.current.dailyLogin);
  rec('E6', 'Daily bonus Claim tapped 10 times', 'bonus paid once (+$150 on day 1)', `taps ${claims}, cash ${c6}->${c6b} (+${c6b - c6}), days claimed ${dl.totalDaysClaimed}`, c6b - c6 === 150 && dl.totalDaysClaimed === 1);
  await ctxB.close();

  // E7 running out of money
  const ctxC = await L.phone(browser, { clear: false });
  const broke = JSON.parse(saved); broke.restaurantCash = 3; broke.personalWallet = 0;
  const pC = await ctxC.newPage(); const logC = L.watch(pC);
  await pC.addInitScript(([KEY, s]) => { if (!sessionStorage.getItem('__p')) { sessionStorage.setItem('__p', '1'); localStorage.setItem(KEY, s); } }, [KEY, JSON.stringify(broke)]);
  await pC.goto(L.URL); await L.waitTitle(pC); await L.pressText(pC, /^Continue/, 1); await L.sleep(2500);
  await L.closePanels(pC);
  await L.openDock(pC, 'Restaurant');
  const enabledBuys = await pC.evaluate(() => [...document.querySelectorAll('.drawer-scroll button')].filter((b) => !b.disabled && /\$\s?[\d,]{3,}/.test(b.innerText)).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).slice(0, 5));
  const tried = await L.buyAll(pC, 15);
  await L.closePanels(pC);
  const cash7 = (await L.state(pC)).cash;
  await pC.evaluate(() => { window.__simSteps = 3; });
  const end7 = Date.now() + 60000; while (Date.now() < end7) { await L.botTick(pC); await L.sleep(300); }
  const s7 = await L.state(pC); const bad7 = await L.saveSane(pC);
  rec('E7', 'Out of money ($3): shops and cooking', 'expensive purchases refused, money never negative, game playable', `enabled price buttons with $3: ${JSON.stringify(enabledBuys)}; taps ${tried.length}; cash after shop ${cash7}; after 60 s play cash ${s7.cash}, served ${s7.served}; invalid ${JSON.stringify(bad7)}; errors ${logC.pageErrors.length}`, cash7 >= 0 && bad7.length === 0 && !logC.pageErrors.length);
  await ctxC.close();

  // E8 hands full: a second dish cannot be taken while holding one
  const e8 = await page.evaluate(() => {
    const e = window.__eng; e.setHeldDish('burger', 1);
    e.addReadyDishToCounter && null;
    const st = e.stations[0]?.type; const took = st ? e.takeFromStation(st) : 'no station';
    const held = e.heldRecipe; e.clearHeldDish(); return { took, held };
  });
  rec('E8', 'Holding a dish, try to take another from a machine', 'refused, still holding the first', JSON.stringify(e8), e8.took === false && e8.held === 'burger');

  // E9 interrupt: background during cooking, then return
  await page.evaluate(() => { window.__simSteps = 3; });
  await waitFor(page, () => window.__eng.cookJobs.size > 0 || ([...document.querySelectorAll('button')].some((b) => /^Quick Cook/.test(b.innerText.trim())) && [...document.querySelectorAll('button')].find((b) => /^Quick Cook/.test(b.innerText.trim())).click()), 45000);
  const set = (h) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { get: () => h, configurable: true }); Object.defineProperty(document, 'visibilityState', { get: () => (h ? 'hidden' : 'visible'), configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  await set(true); await L.sleep(3000);
  const hidden9 = await page.evaluate(() => ({ paused: /Resume Game/.test(document.body.innerText), saved: !!localStorage.getItem('restaurant_empire_save_v1') }));
  await set(false); await L.sleep(800);
  await L.pressText(page, /^Resume Game/, 1); await L.sleep(1500);
  const jobs9 = await page.evaluate(() => window.__eng.cookJobs.size);
  const e9end = Date.now() + 20000; while (Date.now() < e9end) { await L.botTick(page); await L.sleep(300); }
  rec('E9', 'Backgrounded while a dish cooks, then reopened', 'auto-pause + save on hide; game resumes; no errors', `paused on return=${hidden9.paused}, saved=${hidden9.saved}, cook jobs after resume ${jobs9}, errors ${log.pageErrors.length}`, hidden9.paused && hidden9.saved && !log.pageErrors.length);

  // E10 30 quick background / foreground switches
  for (let i = 0; i < 30; i++) { await set(true); await set(false); }
  await L.sleep(800); await L.pressText(page, /^Resume Game/, 1); await L.sleep(800);
  const st10 = await L.state(page);
  rec('E10', '30 quick background/foreground switches', 'no errors, no duplicate rewards, still playable', `cash ${st10.cash}, paused=${await page.evaluate(() => window.__eng.paused)}, errors ${log.pageErrors.length}`, !log.pageErrors.length);

  // E11 back button, 30 presses at a tapping pace (web/PWA: browser history back; the Android app routes back through the App plugin, tested separately)
  for (let i = 0; i < 30; i++) { await page.evaluate(() => history.back()).catch(() => {}); await L.sleep(400); }
  await L.sleep(1500);
  const url11 = page.url(); const t11 = await L.text(page).catch(() => '');
  rec('E11', 'Back pressed 30 times during play (0.4 s apart)', 'app stays in the game (back toggles pause), never a blank page', `url=${url11}, in game=${/Lv \d/.test(t11)}, pause menu=${/Resume Game/.test(t11)}`, url11.startsWith(L.URL) && /Lv \d/.test(t11));
  await L.pressText(page, /^Resume Game/, 1);

  // E12 offline during play (the game uses no network) and reload while offline
  await ctx.setOffline(true);
  const s12 = await L.state(page);
  const e12end = Date.now() + 40000; while (Date.now() < e12end) { await L.botTick(page); await L.sleep(300); }
  const s12b = await L.state(page);
  let reloadOk = false;
  try { await page.reload({ timeout: 20000 }); await L.waitTitle(page, 30000); reloadOk = true; } catch (e) { reloadOk = 'failed: ' + e.message.slice(0, 80); }
  await ctx.setOffline(false);
  rec('E12', 'No internet during play, then reload while offline', 'play continues; offline reload works (web build: from the offline cache)', `served ${s12.served}->${s12b.served}, offline reload ${reloadOk}, errors ${log.pageErrors.length}`, s12b.served >= s12.served && reloadOk === true && !log.pageErrors.length);

  // E13 restart during loading, 12 times at different moments
  const ctxD = await L.phone(browser, { clear: false });
  const pD = await ctxD.newPage(); const logD = L.watch(pD);
  const savedD = await page.evaluate((KEY) => localStorage.getItem(KEY), KEY);
  await pD.addInitScript(([KEY, s]) => { if (!sessionStorage.getItem('__p')) { sessionStorage.setItem('__p', '1'); localStorage.setItem(KEY, s); } }, [KEY, savedD]);
  const delays = [100, 300, 600, 900, 1300, 1800, 2400, 3000, 3600, 4500, 200, 1500];
  for (const d of delays) { pD.goto(L.URL).catch(() => {}); await L.sleep(d); }
  await L.sleep(3000);
  for (let k = 0; k < 4; k++) { try { await pD.goto(L.URL); break; } catch (e) { await L.sleep(1500); } }
  await L.waitTitle(pD);
  await L.pressText(pD, /^Continue/, 1); await L.sleep(3000);
  const lv13 = (await L.state(pD)).level; const lvOrig = JSON.parse(savedD).restaurantLevel;
  const keys13 = await pD.evaluate(() => Object.keys(localStorage).filter((k) => k.includes('_corrupt_')).length);
  rec('E13', 'App restarted during loading 12 times (0.1-4.5 s into start-up)', 'final start works, save intact, no corrupt-save backups', `level ${lvOrig}->${lv13}, corrupt backups ${keys13}, errors ${logD.pageErrors.length}`, lv13 === lvOrig && keys13 === 0 && !logD.pageErrors.length);

  // E14 repeated save / load (20 reload + Continue cycles)
  const heap0 = (await L.state(pD)).heapMB; let same = 0; let first = null;
  for (let i = 0; i < 20; i++) {
    await pD.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    const snap = await pD.evaluate(() => { const s = window.__eng.saveRef.current; return [s.restaurantLevel, s.staff.length, s.unlockedRecipes.length, s.activeCuisine, s.expansions.join(), s.stats.customersServed].join('|'); });
    if (first === null) first = snap;
    await pD.reload(); await L.waitTitle(pD); await L.pressText(pD, /^Continue/, 1); await L.sleep(1500);
    const snap2 = await pD.evaluate(() => { const s = window.__eng.saveRef.current; return [s.restaurantLevel, s.staff.length, s.unlockedRecipes.length, s.activeCuisine, s.expansions.join(), s.stats.customersServed].join('|'); });
    if (snap === snap2) same++;
  }
  const keys14 = await pD.evaluate(() => Object.keys(localStorage));
  const size14 = await pD.evaluate((KEY) => localStorage.getItem(KEY).length, KEY);
  rec('E14', '20 save + reload + Continue cycles', 'identical after every cycle; storage does not grow', `identical ${same}/20; keys ${JSON.stringify(keys14)}; save size ${size14} bytes; heap ${heap0}->${(await L.state(pD)).heapMB} MB; errors ${logD.pageErrors.length}`, same === 20 && keys14.length <= 3 && !logD.pageErrors.length);
  await ctxD.close();

  // E15 rapid level-ups (pop-ups stacking)
  await L.openDock(page, 'Settings');
  await page.evaluate(() => { for (let i = 0; i < 25; i++) [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === '+1 Level')?.click(); });
  await L.sleep(2500); await L.closePanels(page);
  for (let i = 0; i < 15; i++) { await L.botTick(page); await L.sleep(250); }
  const s15 = await L.state(page); const bad15 = await L.saveSane(page);
  rec('E15', '25 level-ups in one burst (stacked pop-ups and unlocks)', 'no errors, pop-ups can be closed, values valid', `level ${s15.level}, invalid ${JSON.stringify(bad15)}, errors ${log.pageErrors.length}`, !log.pageErrors.length && bad15.length === 0);

  rec('E16', 'No JavaScript errors in the edge-case run', '0', JSON.stringify([...log.pageErrors].slice(0, 5)), log.pageErrors.length === 0);
  await browser.close();
})().catch((e) => { console.log('SCRIPT ERROR', e.stack.slice(0, 400)); process.exit(1); });
