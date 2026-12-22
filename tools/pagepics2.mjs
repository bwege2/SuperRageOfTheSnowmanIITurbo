// Candidates for the pictures of the itch.io page of part 2, see docs/page/README.md. Two computer players fight on the new
// stages, and the fight is frozen five ticks after the hit stop of a combo hit, when the sparks have faded a little, so a
// slow computer gets the same kind of pictures as a fast one. Writes .work/p2_*.png; pick the best ones by hand.
//   node tools/shot.mjs --url '/?go=menu' --steps tools/pagepics2.mjs --size 1920x1080 --out .work/x.png --timeout 900000
//   --arg 3   only the third fight of the list (counted from 0)
const FREEZE = (o) => {
  const m = globalThis.app.mode, r = m.run, old = r.onTick; let since = 0, after = -1; const was = [0, 0]; globalThis.__frozen = null;
  r.onTick = (w) => {
    old?.(w); since++;
    for (const k of [0, 1]) {
      const e = w.f[k], me = w.f[1 - k];
      // a hit of a combo has just ended its hit stop: wait until the sparks have faded a little
      if (was[k] > 0 && e.hitstop === 0 && e.combo >= 1 && since > o.gap && Math.abs(me.x - e.x) < 2.2 && after < 0) after = o.late;
      was[k] = e.hitstop;
    }
    if (after > 0) after--;
    else if (after === 0 && globalThis.__frozen === null) { after = -1; since = 0; m.paused = true; r.acc = 0; globalThis.__frozen = { frame: w.frame, thaw: +w.thaw.toFixed(2) }; }
  };
};
// who against whom, where, how far the floor has thawed, which weather
const FIGHTS = [
  ['harry', 'karen', 6, 0.55, ''],
  ['frostine', 'klaus', 8, 0.3, 'foehn'],
  ['steve', 'bernd', 10, 0.4, ''],
  ['bunny', 'own', 9, 0.7, ''],
  ['karen', 'harry', 11, 0, ''],
  ['bernd', 'frostine', 7, 0.6, 'sunhole'],
  ['klaus', 'bunny', 8, 0.2, 'sleet'],
];
export default async ({ page, shot, log, arg }) => {
  const go = async (q) => { await page.goto(`http://127.0.0.1:5299/?${q}`, { waitUntil: 'load', timeout: 120000 }); };
  const list = arg !== undefined && arg !== true ? [FIGHTS[Number(arg)]] : FIGHTS;
  for (const [a, b, stage, thaw, wx] of list) {
    await go(`go=duel&a=${a}&b=${b}&stage=${stage}&thaw=${thaw}&rate=0&auto=0.85&cpu=0.85&lang=en${wx ? `&weather=${wx}` : ''}`);
    const on = await page.waitForFunction(() => globalThis.app?.mode?.w?.phase === 'fight', null, { timeout: 120000 }).then(() => true, () => false);
    if (!on) { log(a, b, 'no fight'); continue; }
    await page.evaluate(FREEZE, { gap: 90, late: 5 });
    for (let k = 0; k < 4; k++) {
      const f = await page.waitForFunction(() => globalThis.__frozen, null, { timeout: 45000 }).then((h) => h.jsonValue(), () => null);
      if (!f) break; await page.waitForTimeout(150); await shot(`p2_${a}_${b}_${k}`); log(a, b, k, JSON.stringify(f));
      await page.evaluate(() => { globalThis.app.mode.paused = false; globalThis.__frozen = null; });
    }
  }
};
