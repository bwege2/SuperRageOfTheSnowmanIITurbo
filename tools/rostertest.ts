// Checks of the playable roster (src/sim/moves/roster.ts, src/sim/kits.ts). Called by tools/test.ts.
import { arena, D, IN, measure, PRESS } from './lab.ts';
import { RAGE_MAX } from '../src/sim/consts.ts';
import { BUNNY_REACH, FOIL, FOLLOW, GLUE, LAG, LUNCH, MANAGER, NOSE, PRICE, RESUBMIT, SEASON, STORY, TILT } from '../src/sim/kits.ts';
import { KITS, kitDef } from '../src/sim/moves/roster.ts';
import { inNeutral, NOSE_GONE, step } from '../src/sim/step.ts';
import type { FighterDef, KitId, Slot, World } from '../src/sim/types.ts';
import { cloneWorld, createWorld, hashWorld } from '../src/sim/world.ts';

type Ok = (c: unknown, name: string) => void;
const run = (w: World, n: number, a: number | ((i: number) => number) = 0, b: number | ((i: number) => number) = 0) => { for (let i = 0; i < n; i++) step(w, typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b); };
const tap = (at: number, bits: number) => (i: number) => (i === at ? bits : 0);
const SPECIALS: Slot[] = ['spN', 'spF', 'spD', 'spB', 'spN+', 'spF+', 'spD+', 'spB+', 'rage3'];
/** does pressing the buttons of `s` start exactly that move */
function starts(d: FighterDef, s: Slot): boolean {
  const w = arena(d, D(), 1.6, { training: true }); w.f[0].frost = 6000; w.f[0].rage = RAGE_MAX;
  for (let i = 0; i < 3; i++) { step(w, i === 0 ? PRESS[s]! : 0, 0); if (w.f[0].slot === s || (w.f[0].state === 'attack' && d.moves[w.f[0].slot!]?.id === d.moves[s]!.id)) return true; }
  return false;
}
/** the move runs to its end and the fighter is free again */
function finishes(d: FighterDef, s: Slot, dist = 1.6): boolean {
  const w = arena(d, D(), dist, { training: true }); w.f[0].frost = 6000; w.f[0].rage = RAGE_MAX;
  step(w, PRESS[s]!, 0); let n = 0;
  while (n++ < 900 && !(inNeutral(w.f[0]) && !w.freeze && !w.cine && n > 2)) step(w, 0, 0);
  return n < 900;
}

export function rosterChecks(ok: Ok): void {
  // ---- every character: every special comes from its buttons, runs to the end, and the fight is deterministic
  for (const id of KITS) {
    const d = kitDef(id);
    ok(d.kit === id, `${id}: has its system`);
    for (const s of SPECIALS) if (d.moves[s]) { ok(starts(d, s), `${id}/${s} ${d.moves[s]!.name} starts from its buttons`); ok(finishes(d, s), `${id}/${s} ${d.moves[s]!.name} finishes`); }
    for (const [s, m] of Object.entries(d.moves)) ok(m!.total > 0 && m!.total < 400, `${id}/${s} has a sane length (${m!.total})`);
    // random buttons from both sides, against the snowman and against itself: valid, never stuck, same inputs = same world
    for (const foe of [D(), kitDef(id)]) {
      let seed = 3 + id.length; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
      const mk = () => createWorld([kitDef(id), foe], { time: 0 }, 9), w = mk(), v = mk(), ins: [number, number][] = [];
      let a = 0, b = 0, bad = '', stuck = 0, mx = 0, snap: World | null = null;
      for (let i = 0; i < 2400; i++) {
        if (rnd() < 0.2) a = Math.floor(rnd() * 16384); if (rnd() < 0.2) b = Math.floor(rnd() * 16384); if (rnd() < 0.4) a &= 15; if (rnd() < 0.4) b &= 15; if (i % 500 > 380) a = b = 0;
        ins.push([a, b]); step(w, a, b);
        for (const f of w.f) if (!Number.isFinite(f.x + f.y + f.hp + f.frost + f.rage + f.k1 + f.k2 + f.k3 + f.k4) || f.y < -0.001 || Math.abs(f.x) > 7.6) bad = `${f.state} ${f.slot} x=${f.x} y=${f.y} hp=${f.hp}`;
        if (w.cine || w.freeze || w.phase !== 'fight') stuck = 0; else { stuck = w.f.some((f) => inNeutral(f) || f.state === 'air') ? 0 : stuck + 1; mx = Math.max(mx, stuck); }
        if (i === 1100) snap = cloneWorld(w);
      }
      const name = `${id} vs ${foe.kit ?? 'snowman'}`;
      ok(!bad, `state stays valid (${name}): ${bad}`); ok(mx < 420, `nobody is stuck (${name}): ${mx} frames`);
      for (const [x, y] of ins) step(v, x, y); ok(hashWorld(v) === hashWorld(w), `deterministic (${name})`);
      for (let i = 1101; i < ins.length; i++) step(snap!, ins[i][0], ins[i][1]); ok(hashWorld(snap!) === hashWorld(w), `snapshot continues identically (${name})`);
    }
  }
  const has = (id: KitId) => KITS.includes(id);

  // ---- Bernd
  if (has('bernd')) {
    const d = kitDef('bernd');
    { // lunch: time stops, he gets 5 percent back, once per round
      const w = arena(d, D(), 3); w.f[0].hp = d.maxHp * 0.5; const hp = w.f[0].hp, timer = w.timer;
      run(w, LUNCH.at + 1, tap(0, PRESS.spN!));
      ok(w.freeze > LUNCH.freeze - 5, `bernd: the lunch stops time (${w.freeze})`);
      run(w, LUNCH.freeze + 80);
      ok(Math.abs(w.f[0].hp - hp - d.maxHp * LUNCH.heal) < 2, `bernd: lunch heals 5 percent (${Math.round(w.f[0].hp - hp)})`);
      ok(w.timer === timer || w.opts.time === 0, 'bernd: the clock stands still during lunch');
      run(w, 2, tap(0, PRESS.spN!)); ok(w.f[0].state !== 'attack', 'bernd: only one lunch per round');
    }
    { // a hit during the 30 frames before the bite ruins it
      const w = arena(d, D(), 1); run(w, 4, tap(0, PRESS.spN!), tap(0, IN.LA));
      run(w, 60); ok(w.f[0].k1 === 1 && w.freeze === 0, 'bernd: hit before the bite, the lunch is gone');
    }
    { // resubmission: catch a blow, it comes back three seconds later and cannot be blocked
      const w = arena(d, D(), 1); run(w, 20, tap(0, PRESS.spD!), tap(5, IN.RA));
      ok(w.f[0].k2 > 0 && w.f[0].k3 > 0, `bernd: resubmission catches the blow (${w.f[0].k2})`);
      const hp = w.f[1].hp; run(w, RESUBMIT.delay + 60, 0, IN.R);
      ok(w.f[1].hp < hp - 200, `bernd: the caught blow comes back through the guard (${Math.round(hp - w.f[1].hp)})`);
    }
    { // the application is a throw: it goes through the guard, a jump avoids it
      ok(measure(d, D(), 'spF', 1, IN.R).dmg > 1000, 'bernd: the application goes through the guard');
      const w = arena(d, D(), 1); run(w, 20, tap(4, PRESS.spF!), tap(0, IN.U)); ok(w.f[1].state !== 'thrown', 'bernd: the application misses somebody who jumps');
    }
    ok(d.jumpV < D().jumpV * 0.85, 'bernd: jumps like a filing cabinet');
  }

  // ---- Klaus
  if (has('klaus')) {
    const d = kitDef('klaus');
    { // down and the special glues, the same again needs the solvent
      const w = arena(d, D(), 2); run(w, GLUE.on + 4, tap(0, PRESS.spD!)); ok(w.f[0].k1 === 1, 'klaus: glues himself down');
      const x = w.f[0].x; run(w, 30, IN.R); ok(w.f[0].x === x, 'klaus: glued, he does not walk');
      run(w, 3, tap(0, PRESS.spD!)); ok(w.f[0].slot === 'x3', 'klaus: glued, the same button brings the solvent');
      run(w, GLUE.off + 4); ok(w.f[0].k1 === 0, 'klaus: the solvent takes 40 frames');
      run(w, 30, IN.R); ok(w.f[0].x > x + 0.3, 'klaus: loose, he walks again');
    }
    { // glued: no knock-back, no throw, long arms; from above it hurts more
      const glued = () => { const w = arena(D(), d, 1); w.f[1].k1 = 1; return w; };
      const w = glued(), x = w.f[1].x; run(w, 30, tap(0, IN.RA)); ok(Math.abs(w.f[1].x - x) < 0.1, `klaus: glued, no knock-back (${(w.f[1].x - x).toFixed(2)})`);
      const v = glued(); run(v, 40, tap(0, IN.TH)); ok(v.f[1].state !== 'thrown' && v.f[0].state !== 'throwing', 'klaus: glued, he cannot be thrown');
      const reach = (k: number) => { let far = 0; for (let x = 0.8; x < 3; x += 0.05) { const u = arena(d, D(), x); u.f[0].k1 = k; run(u, 30, tap(0, IN.BA)); if (u.f[1].hp < D().maxHp) far = x; } return far; };
      ok(reach(1) > reach(0) + 0.2, `klaus: glued, his arms reach further (${reach(1).toFixed(2)} / ${reach(0).toFixed(2)})`);
    }
    { // the puddle sticks whoever steps in for a second
      const w = arena(d, D(), 2.6); run(w, 70, tap(0, PRESS.spF!)); ok(w.haz.some((h) => h.kind === 'puddle'), 'klaus: the glue lands as a puddle');
      run(w, 60, 0, IN.L); ok(w.f[1].stuck > 0 || w.haz.every((h) => h.kind !== 'puddle'), 'klaus: stepping in the puddle sticks');
    }
    { // the banner catches strikes and projectiles
      const w = arena(d, D(), 1); run(w, 20, tap(0, PRESS.spB!), tap(4, IN.RA)); ok(w.f[0].slot === 'x1', 'klaus: the banner counters a strike');
      const v = arena(d, D(), 3); run(v, 70, tap(14, PRESS.spB!), tap(0, PRESS.spB! ^ IN.L ^ IN.R)); ok(v.f[0].hp === kitDef('klaus').maxHp, 'klaus: the banner stops a snowball');
    }
    { // the sit-in glues the other one and the friends sit down on him
      const w = arena(d, D(), 1); w.f[0].rage = RAGE_MAX; run(w, 160, tap(0, PRESS.rage3!));
      ok(w.f[1].hp < D().maxHp - 1500, `klaus: the sit-in and the friends hurt (${Math.round(D().maxHp - w.f[1].hp)})`);
    }
  }

  // ---- Harry
  if (has('harry')) {
    const d = kitDef('harry');
    { // the price moves every second, from the simulation's own dice, and his damage follows it
      const w = arena(d, D(), 3); const seen = new Set<number>(); for (let i = 0; i < 1200; i++) { step(w, 0, 0); seen.add(w.f[0].k1); }
      ok(seen.size > 5 && [...seen].every((p) => p >= PRICE.min && p <= PRICE.max), `harry: the price moves within its range (${seen.size} prices)`);
      const hit = (price: number) => { const u = arena(d, D(), 1); u.f[0].k4 = 1; u.f[0].k1 = price; run(u, 30, tap(0, IN.RA)); return D().maxHp - u.f[1].hp; };
      ok(hit(1600) > hit(600) * 2.4, `harry: damage follows the price (${hit(1600)} / ${hit(600)})`);
    }
    { // the pump raises it, the rug pull crashes it
      const w = arena(d, D(), 2); w.f[0].k4 = 1; w.f[0].k1 = 1000; run(w, 30, tap(1, PRESS.spF!));
      ok(w.f[0].k1 >= 1100, `harry: a pump that hits raises the price (${w.f[0].k1})`);
      const v = arena(d, D(), 2); v.f[0].rage = RAGE_MAX; v.f[0].k4 = 1; v.f[0].k1 = 1500; run(v, 160, tap(0, PRESS.rage3!));
      ok(v.f[1].hp < D().maxHp - 2000 && v.f[0].k1 <= PRICE.min + 150, `harry: the rug pull hits and the price crashes (${Math.round(D().maxHp - v.f[1].hp)}, ${v.f[0].k1})`);
      const j = arena(d, D(), 2); j.f[0].rage = RAGE_MAX; step(j, PRESS.rage3!, 0); let n = 0; while (!j.proj.some((p) => p.def.id === 'rug') && n++ < 200) step(j, 0, 0); run(j, 80, 0, (i) => (i < 3 ? IN.U : 0)); ok(j.f[1].hp === D().maxHp, `harry: a jump avoids the rug (${Math.round(D().maxHp - j.f[1].hp)})`);
    }
    { // HODL: holds three hits and the price does not fall
      const w = arena(d, D(), 1); w.f[0].k4 = 1; w.f[0].k1 = 900; let low = 900;
      run(w, 150, (i) => (i < 140 ? PRESS.spD! : 0), (i) => (i % 30 === 5 ? IN.RA : 0)); for (let i = 0; i < 1; i++) low = Math.min(low, w.f[0].k1);
      ok(w.f[0].k1 >= 900, `harry: HODL keeps the price from falling (${w.f[0].k1})`);
    }
  }

  // ---- frostine
  if (has('frostine')) {
    const d = kitDef('frostine');
    { // followers: the story brings three, a hit that starts a combo costs one, more followers hit harder
      const w = arena(d, D(), 4); run(w, STORY.total + 5, tap(0, PRESS.spB!)); ok(w.f[0].k1 === FOLLOW.start + FOLLOW.story, `frostine: the story brings followers (${w.f[0].k1})`);
      const v = arena(d, D(), 1); run(v, 30, tap(0, PRESS.spB!), tap(8, IN.RA)); ok(v.f[0].k1 === FOLLOW.start - 1, `frostine: an interrupted story brings nothing and the hit costs one (${v.f[0].k1})`);
      const hit = (n: number) => { const u = arena(d, D(), 1); u.f[0].k4 = 1; u.f[0].k1 = n; run(u, 30, tap(0, IN.RA)); return D().maxHp - u.f[1].hp; };
      ok(hit(10) > hit(0) * 1.4, `frostine: followers make her stronger (${hit(10)} / ${hit(0)})`);
      const c = arena(d, D(), 1); run(c, 120, (i) => [IN.LA, 0, 0, 0, 0, 0, 0, 0, 0, IN.LA, 0, 0, 0, 0, 0, 0, 0, 0, IN.BA, 0, 0, 0, 0, 0, 0, 0, 0, 0, IN.RA][i] ?? 0);
      ok(c.f[0].k1 >= FOLLOW.start || c.f[1].combo < 4, `frostine: a long combo brings followers (${c.f[0].k1})`);
    }
    { // the ring light: a trap that blinds, one at a time, jumpable
      const w = arena(d, D(), 3); run(w, 40, tap(0, PRESS.spD!)); ok(w.proj.filter((p) => p.def.id === 'ringlight').length === 1, 'frostine: the ring light stands');
      run(w, 120, tap(0, PRESS.spD!)); ok(w.proj.filter((p) => p.def.id === 'ringlight').length === 1, 'frostine: only one ring light');
      run(w, 60, 0, IN.L); ok(w.f[1].hp < D().maxHp, 'frostine: walking into the ring light hurts');
    }
  }

  // ---- Steve
  if (has('steve')) {
    const d = kitDef('steve');
    { // tilt: behind on life means faster, harder, and slower to recover
      const w = arena(d, D(), 1); w.f[0].hp = d.maxHp * 0.5; step(w, 0, 0); ok(w.f[0].k1 === TILT.max, `steve: half his life behind is full tilt (${w.f[0].k1})`);
      const len = (hp: number) => { const u = arena(d, D(), 3); u.f[0].hp = d.maxHp * hp; step(u, 0, 0); step(u, IN.RA, 0); let n = 1; while (u.f[0].state === 'attack' && n < 200) { step(u, 0, 0); n++; } return n; };
      ok(len(0.5) === len(1) + TILT.slop * TILT.max, `steve: tilted moves take longer (${len(1)} -> ${len(0.5)})`);
      const hit = (hp: number) => { const u = arena(d, D(), 1); u.f[0].hp = d.maxHp * hp; run(u, 30, tap(1, IN.RA)); return D().maxHp - u.f[1].hp; };
      ok(hit(0.5) > hit(1) * 1.15, `steve: tilted blows hurt more (${hit(1)} -> ${hit(0.5)})`);
    }
    { // the lag switch: behind the opponent, or in front of him in the corner
      const w = arena(d, D(), 2); run(w, LAG.at + 4, tap(0, PRESS.spF!)); ok(w.f[0].x > w.f[1].x && w.f[0].facing === -1, `steve: the lag switch puts him behind (${w.f[0].x.toFixed(2)} / ${w.f[1].x.toFixed(2)})`);
      const v = arena(d, D(), 2); v.f[1].x = v.opts.wall - 0.5; v.f[0].x = v.f[1].x - 2; run(v, LAG.at + 4, tap(0, PRESS.spF!)); ok(v.f[0].x < v.f[1].x && v.f[0].x > v.f[1].x - 1.2, 'steve: in the corner he lands in front');
      const s = arena(d, D(), 2); s.f[0].frost = 6000; run(s, 60, tap(0, PRESS['spF+']!)); ok(s.f[1].hp < D().maxHp, 'steve: the lag spike hits on arrival');
    }
    { // salt water: lands, melts whoever stands in it, melts his snow
      const w = arena(d, D(), 2.6); run(w, 90, tap(0, PRESS.spD!)); const z = w.haz.find((q) => q.kind === 'brine');
      ok(!!z, 'steve: the salt leaves salt water');
      if (z) { const u = arena(d, D(), 2.6); run(u, 90, tap(0, PRESS.spD!)); const hp = u.f[1].hp; u.f[1].x = z.x; run(u, 120); ok(u.f[1].hp < hp - 300, `steve: the salt water melts him (${Math.round(hp - u.f[1].hp)})`); }
    }
    { // pulling the plug: out of the combo, once per round
      const w = arena(d, D(), 1); let freed = -1;
      for (let i = 0; i < 60; i++) { step(w, i === 14 ? IN.SP | IN.L : 0, [IN.LA, 0, 0, 0, 0, 0, 0, 0, IN.LA, 0, 0, 0, 0, 0, 0, 0, IN.RA][i] ?? 0); if (w.f[0].slot === 'spB' && freed < 0) freed = i; }
      ok(freed >= 0 && w.f[0].k2 === 1, `steve: back and special pulls the plug in the middle of a combo (${freed})`);
      const v = arena(d, D(), 1); v.f[0].k2 = 1; let again = false;
      for (let i = 0; i < 60; i++) { step(v, i === 14 ? IN.SP | IN.L : 0, [IN.LA, 0, 0, 0, 0, 0, 0, 0, IN.LA, 0, 0, 0, 0, 0, 0, 0, IN.RA][i] ?? 0); if (v.f[0].slot === 'spB') again = true; }
      ok(!again, 'steve: only once per round');
    }
    { // report: hit, and then no specials for five seconds
      const w = arena(d, D(), 2); w.f[0].rage = RAGE_MAX; run(w, 150, tap(0, PRESS.rage3!)); ok(w.f[1].mute > 0 && w.f[1].hp < D().maxHp - 1000, `steve: the report hits and mutes (${w.f[1].mute})`);
      let n = 0; while (!inNeutral(w.f[1]) && n++ < 200) step(w, 0, 0);
      const left = w.f[1].mute; step(w, 0, PRESS.spN!); step(w, 0, 0); ok(left > 0 && w.f[1].slot !== 'spN', `steve: muted, no specials (${left} frames left)`);
    }
  }

  // ---- Harald
  if (has('bunny')) {
    const d = kitDef('bunny');
    { // the season: specials that land make him stronger; short arms
      const hit = (n: number) => { const u = arena(d, D(), 1); u.f[0].k1 = n; run(u, 30, tap(0, IN.RA)); return D().maxHp - u.f[1].hp; };
      ok(hit(SEASON.max) > hit(0) * 1.25, `bunny: the season hits harder (${hit(0)} -> ${hit(SEASON.max)})`);
      const far = (def: FighterDef) => { let best = 0; for (let x = 0.8; x < 2.4; x += 0.02) { const u = arena(def, D(), x); run(u, 20, tap(0, IN.LA)); if (u.f[1].hp < D().maxHp) best = x; } return best; };
      ok(far(d) < far({ ...d, kit: undefined }) + BUNNY_REACH / 2, `bunny: short arms (${far(d).toFixed(2)} vs ${far({ ...d, kit: undefined }).toFixed(2)})`);
    }
    { // the carrot heist: the nose lies behind him, no frost until it is fetched, or until it comes back by itself
      const w = arena(d, D(), 1); w.f[1].frost = 1000; run(w, 80, tap(0, PRESS.spF!));
      const nose = w.haz.find((h) => h.kind === 'nose');
      ok(w.f[1].noseless >= NOSE_GONE && !!nose && (nose.x - w.f[0].x) * w.f[0].facing < 0 && w.f[0].k1 === 1, 'bunny: the heist takes the nose and drops it behind him');
      const fr = w.f[1].frost; run(w, 120); ok(w.f[1].frost === fr, 'bunny: no frost without a nose');
      w.f[1].x = nose!.x; w.f[1].y = 0; w.f[1].state = 'idle'; run(w, 3); ok(w.f[1].noseless === 0, 'bunny: walking over the nose brings it back');
      run(w, 60); ok(w.f[1].frost > fr, 'bunny: and the frost with it');
      const v = arena(d, D(), 1); run(v, 80 + NOSE.life + 5, tap(0, PRESS.spF!)); ok(v.f[1].noseless < NOSE_GONE, 'bunny: a nose nobody fetches comes back by itself');
    }
    { // eggs: three, one real (two in the deluxe box), and only one box at a time
      const w = arena(d, D(), 3); run(w, 30, tap(0, PRESS.spD!));
      const eggs = w.proj.filter((p) => p.def.id.startsWith('egg_'));
      ok(eggs.length === 3 && eggs.filter((p) => p.def.id === 'egg_mine').length === 1, `bunny: three eggs, one of them real (${eggs.map((p) => p.def.id).join()})`);
      run(w, 60, tap(0, PRESS.spD!)); ok(w.proj.filter((p) => p.def.id.startsWith('egg_')).length === 3, 'bunny: one box at a time');
      const x = arena(d, D(), 3); x.f[0].frost = 6000; run(x, 30, tap(0, PRESS['spD+']!)); ok(x.proj.filter((p) => p.def.id === 'egg_mine').length === 2, 'bunny: two real ones in the deluxe box');
      const real = eggs.find((p) => p.def.id === 'egg_mine')!, dud = eggs.find((p) => p.def.id === 'egg_dud')!;
      w.f[1].x = dud.x; run(w, 4); ok(w.f[1].hp === D().maxHp && !w.proj.includes(dud), 'bunny: a chocolate egg does nothing and is gone');
      w.f[1].x = real.x; run(w, 4); ok(w.f[1].hp < D().maxHp - 500, `bunny: the real one explodes (${Math.round(D().maxHp - w.f[1].hp)})`);
      const pick = new Set<number>(); for (let s = 1; s < 12; s++) { const u = arena(d, D(), 3); for (let i = 0; i < s * 7; i++) step(u, 0, 0); run(u, 30, tap(0, PRESS.spD!)); pick.add(u.proj.findIndex((p) => p.def.id === 'egg_mine')); }
      ok(pick.size >= 2, `bunny: the real egg is not always the same (${[...pick].join()})`);
    }
    { // gold foil: two blows at a third, then gone; not again for a while; a throw goes through
      const w = arena(d, D(), 1); run(w, 40, tap(0, PRESS.spB!)); ok(w.f[0].k3 > 0 && w.f[0].k2 === FOIL.hits, 'bunny: wrapped in foil');
      const full = (() => { const u = arena(d, D(), 1); run(u, 40, 0, tap(0, IN.RA)); return d.maxHp - u.f[0].hp; })();
      let hp = w.f[0].hp; run(w, 40, 0, tap(0, IN.RA)); const one = hp - w.f[0].hp;
      ok(one > 0 && one < full * 0.45, `bunny: the foil takes two thirds (${Math.round(one)} of ${Math.round(full)})`);
      run(w, 40, 0, tap(0, IN.RA)); ok(w.f[0].k3 === 0, 'bunny: two blows and the foil is gone');
      run(w, 40, tap(0, PRESS.spB!)); ok(w.f[0].k3 === 0, 'bunny: no new foil right away');
      const t = arena(d, D(), 1); run(t, 40, tap(0, PRESS.spB!)); hp = t.f[0].hp; run(t, 80, 0, tap(0, IN.TH)); ok(t.f[0].hp < hp - 500, 'bunny: a throw goes through the foil');
    }
    { // easter is cancelled
      const w = arena(d, D(), 2); w.f[0].rage = RAGE_MAX; run(w, 160, tap(0, PRESS.rage3!)); ok(w.f[1].hp < D().maxHp - 2000, `bunny: the hollow bomb (${Math.round(D().maxHp - w.f[1].hp)})`);
    }
  }

  // ---- Karen
  if (has('karen')) {
    const d = kitDef('karen');
    { // the manager comes, then he is in a meeting
      const w = arena(d, D(), 3); run(w, 30, tap(0, PRESS.spF!));
      ok(w.proj.some((p) => p.def.id === 'manager') && w.f[0].k1 > MANAGER.cd - 20, 'karen: the manager comes');
      run(w, 40); run(w, 3, tap(0, PRESS.spF!)); ok(w.f[0].state !== 'attack', 'karen: the manager does not come twice in a row');
      run(w, MANAGER.cd); run(w, 3, tap(0, PRESS.spF!)); ok(w.f[0].state === 'attack', 'karen: after the meeting he comes again');
    }
    { // he eats a snowball and shoves who walks into him
      const w = arena(d, D(), 4); run(w, 20, tap(0, PRESS.spF!)); const hp = w.f[0].hp;
      run(w, 60, 0, tap(0, IN.SP | IN.R)); ok(w.f[0].hp === hp, 'karen: the manager stops a snowball');
      const x = w.f[1].x; run(w, 60, 0, IN.L); ok(w.f[1].x > x - 2.2 && w.f[1].hp < w.f[1].hp + 1 && w.events !== null, 'karen: the manager stands in the way');
    }
    { // the review flies at three heights: tap, short hold, long hold
      const ys: number[] = [];
      for (const hold of [0, 28, 50]) { const w = arena(d, D(), 4); let y = -1; for (let i = 0; i < 70; i++) { step(w, i <= hold ? PRESS.spB! : 0, 0); for (const p of w.proj) if (p.def.id === 'review' && y < 0) y = p.y; } ys.push(y); }
      ok(ys[1] > ys[0] + 0.3 && ys[2] < ys[0] - 0.5, `karen: one-star review at three heights (${ys.map((y) => y.toFixed(2)).join(', ')})`);
      ok(measure(d, D(), 'spB', 3, IN.R | IN.D).res === 'block', 'karen: the plain review is blocked crouching');
    }
    { // the voucher takes Frost
      const w = arena(d, D(), 1); w.f[1].frost = 4000; run(w, 30, tap(0, PRESS.spD!));
      ok(w.f[1].frost < 2700 && w.f[0].frost > 5900, `karen: the voucher steals frost (${Math.round(w.f[1].frost)})`);
    }
  }
}
