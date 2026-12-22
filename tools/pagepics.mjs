// Candidates for the pictures of the itch.io page, see docs/page/README.md. The fight is frozen at exact ticks, so a slow
// computer gets the same pictures as a fast one.
const FREEZE = (o) => {
  const m = globalThis.app.mode, r = m.run, old = r.onTick; let since = 0, stop = 0; globalThis.__frozen = null;
  r.onTick = (w) => {
    old?.(w); since++; const e = w.f[1], me = w.f[0];
    stop = e.hitstop > 0 ? stop + 1 : 0;
    const big = stop === 4 && e.combo >= 1 && since > o.gap && Math.abs(me.x - e.x) < 2.4;
    if (big && globalThis.__frozen === null) { since = 0; m.paused = true; r.acc = 0; globalThis.__frozen = { frame: w.frame, combo: e.combo, hp: Math.round(e.hp), slot: me.slot ?? '' }; }
  };
};
export default async ({ page, shot, log, arg }) => {
  const go = async (q) => { await page.goto(`http://127.0.0.1:5299/?${q}`, { waitUntil: 'load', timeout: 120000 }); };
  // --arg green: only the sun, 18 ticks after he has painted himself green
  if (arg === 'green') {
    for (let k = 0; k < 4; k++) {
      await go(`go=arena&at=11&foe=sun&auto=0.7&speed=1&lang=en&wear=${['armR:chainsaw,armL:pan,hat:tophat', 'armR:bat,armL:glove,hat:cone,base:wheels', 'armR:tree,armL:fish,hat:viking', 'armR:sword,armL:bat,hat:propeller,base:chair'][k]}`);
      if (!await page.waitForFunction(() => globalThis.app?.mode?.w?.phase === 'fight', null, { timeout: 120000 }).then(() => true, () => false)) { log(k, 'no fight'); continue; }
      await page.evaluate(() => {
        const m = globalThis.app.mode, r = m.run, w = m.w, old = r.onTick, e0 = m.scene.event.bind(m.scene); let left = -1; globalThis.__frozen = null; w.f[1].phase = 1;
        m.scene.event = (e, x) => { if (e.e === 'trait' && e.id === 'greenwash') left = 18; e0(e, x); };
        r.onTick = (x) => { old?.(x); w.f[0].hp = Math.max(w.f[0].hp, w.defs[0].maxHp * 0.62); if (w.f[1].g1 === 0) { w.f[1].g2 = 0; w.f[1].hp = w.defs[1].maxHp * 0.58; } if (left >= 0 && left-- === 0) { m.paused = true; r.acc = 0; globalThis.__frozen = { frame: x.frame }; } };
      });
      const f = await page.waitForFunction(() => globalThis.__frozen, null, { timeout: 90000 }).then((h) => h.jsonValue(), () => null); await page.waitForTimeout(150); await shot(`p_green_${k}`); log('green', k, JSON.stringify(f));
    }
    return;
  }
  const L = [[0, 'armR:bat,armL:pan,hat:tophat'], [4, 'armR:tree,armL:glove,hat:cone,base:wheels'], [6, 'armR:chainsaw,armL:fish,hat:viking,head:laser,base:spring'], [9, 'armR:fish,armL:bat,hat:propeller,base:chair'], [12, 'armR:chainsaw,armL:cane,hat:crown,back:fireworks,base:tracks']];
  for (const [at, wear] of L) {
    await go(`go=arena&at=${at}&auto=1&speed=1&lang=en&wear=${wear}`);
    const on = await page.waitForFunction(() => globalThis.app?.mode?.w?.phase === 'fight', null, { timeout: 120000 }).then(() => true, () => false);
    if (!on) { log(at, 'no fight'); continue; }
    await page.evaluate(FREEZE, { gap: 70 });
    for (let k = 0; k < 6; k++) {
      const f = await page.waitForFunction(() => globalThis.__frozen, null, { timeout: 40000 }).then((h) => h.jsonValue(), () => null);
      if (!f) break; await page.waitForTimeout(120); await shot(`p_${String(at).padStart(2, '0')}_${k}`); log(at, k, JSON.stringify(f));
      await page.evaluate(() => { globalThis.app.mode.paused = false; globalThis.__frozen = null; });
    }
  }
  // the finishing film of the rubber chicken, 36 ticks after the big squeak
  await page.goto('http://127.0.0.1:5299/dev/fight.html?a=armR:chicken,armL:pan&b=base:wheels&rage=3000&sa=0:RG&sb=0:LA*0&stage=yard&dist=1.2&frame=290', { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => globalThis.__ready, null, { timeout: 120000 }); await page.waitForTimeout(300); await shot('p_film');
  await go('go=shop&lang=en&coal=640&free=1&wear=armR:chainsaw,armL:pan,hat:cone&beaten=steve,paul,dennis');
  await page.waitForFunction(() => globalThis.__ready, null, { timeout: 120000 }); await page.waitForTimeout(2500); await shot('p_shop');
};
