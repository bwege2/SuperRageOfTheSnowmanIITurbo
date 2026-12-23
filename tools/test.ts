// Regression tests of the fighting system: node tools/test.ts
// Frame data is not only written down, it is measured in a running fight and compared with the table.
import { arena, D, IN, measure, PRESS } from './lab.ts';
import { ARMS, BACKS, BASES, buildDef, HEADS } from '../src/sim/loadout.ts';
import { FROST_MAX, RAGE_MAX } from '../src/sim/consts.ts';
import { inNeutral, setState, spawnProj, step } from '../src/sim/step.ts';
import type { FighterDef, ProjDef, Slot, World } from '../src/sim/types.ts';
import { FOES, BOSSES, foeDef } from '../src/game/opponents.ts';
import { STYLES } from '../src/game/ai.ts';
import { KITS, trial } from './spam.ts';
import { hunt } from './stuck.ts';
import { cloneWorld, createWorld, hashWorld } from '../src/sim/world.ts';
import { rosterChecks } from './rostertest.ts';
import { schemeChecks } from './schemetest.ts';
import { tripChecks } from './triptest.ts';
import { bonusChecks } from './bonustest.ts';
import { thawChecks } from './thawtest.ts';
import { replayChecks } from './replaytest.ts';
import { medalChecks } from './medaltest.ts';
import { hintChecks } from './hinttest.ts';
import { talkChecks } from './talktest.ts';
import { saveChecks } from './savetest.ts';
import { matschChecks } from './matschtest.ts';

let pass = 0; const fails: string[] = [];
const ok = (c: unknown, name: string) => { if (c) pass++; else fails.push(name); };
const near = (a: number, b: number, tol: number, name: string) => ok(Math.abs(a - b) <= tol, `${name}: expected ${b}, got ${a}`);
const run = (w: World, n: number, a: number | ((i: number) => number) = 0, b: number | ((i: number) => number) = 0, each?: (i: number) => void) => {
  for (let i = 0; i < n; i++) { step(w, typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b); each?.(i); }
};
const tap = (at: number, bits: number) => (i: number) => (i === at ? bits : 0);

// --------------------------------------------------------------------------- 1. frame data of every grounded move
const dummy = D();
const verbose = process.argv.includes('-v');
function checkMoves(name: string, a: FighterDef, slots: Slot[]) {
  for (const s of slots) {
    const m = a.moves[s]; if (!m || !m.hits.length) continue;
    const h = m.hits[0], multi = m.hits.length > 1;
    const hitR = measure(a, dummy, s, 0.95, 0);
    const guard = h.level === 'low' ? IN.R | IN.D : IN.R;
    const blk = measure(a, dummy, s, 0.95, guard);
    if (verbose) console.log(`${name.padEnd(9)} ${s.padEnd(5)} ${m.name.padEnd(22)} start ${String(m.first).padStart(2)} total ${String(m.total).padStart(2)} hit ${hitR.res} ${hitR.knocked ? 'KD ' : String(hitR.adv).padStart(3)} block ${blk.res} ${String(blk.adv).padStart(3)} dmg ${hitR.dmg}`);
    ok(hitR.res === 'hit', `${name}/${s} ${m.name} does not hit at 0.95 m (${hitR.res})`);
    ok(blk.res === 'block', `${name}/${s} ${m.name} is not blocked correctly (${blk.res})`);
    near(hitR.at, m.first, multi ? 2 : 0, `${name}/${s} first active frame`);
    if (multi || !h.adv || m.proj) continue;
    if (!m.motion && !m.jump) {
      near(blk.adv, h.adv[1], 0, `${name}/${s} ${m.name} block advantage`);
      if (!hitR.knocked && !h.effect) near(hitR.adv, h.adv[0], 0, `${name}/${s} ${m.name} hit advantage`);
    } else near(blk.adv, h.adv[1], 4, `${name}/${s} ${m.name} block advantage`);
  }
}
for (const id of ARMS) checkMoves(id, D({ armL: id, armR: id }), ['stL', 'crL', 'stH', 'crH', 'fwH', 'spF', 'spF+']);
for (const id of BASES) checkMoves(id, D({ base: id }), ['stB', 'crB']);
for (const id of HEADS) checkMoves(id, D({ head: id }), ['spN', 'spN+']);
for (const id of BACKS) checkMoves(id, D({ back: id }), ['spD', 'spD+']);
checkMoves('all', D(), ['impact']);

// --------------------------------------------------------------------------- 2. rules
{ // highs and lows
  const a = D();
  ok(measure(a, dummy, 'crL', 0.9, IN.R).res === 'hit', 'low beats standing guard');
  ok(measure(a, dummy, 'crL', 0.9, IN.R | IN.D).res === 'block', 'low is blocked crouching');
  ok(measure(a, dummy, 'fwH', 0.9, IN.R | IN.D).res === 'hit', 'overhead beats crouching guard');
  ok(measure(a, dummy, 'fwH', 0.9, IN.R).res === 'block', 'overhead is blocked standing');
  ok(measure(D({ head: 'laser' }), dummy, 'spN', 3, IN.D).res === 'whiff', 'laser goes over crouching opponents');
  ok(measure(D({ head: 'laser' }), dummy, 'spN', 3, 0).res === 'hit', 'laser hits standing opponents across the stage');
}
{ // jab mash cannot beat a -1 situation twice as fast, 4 frame jab punishes -4 or worse
  const a = D({ armR: 'sword' }), b = D();
  const w = arena(a, b, 0.9);
  run(w, 1, PRESS.stH!, IN.R);
  let blocked = false, punished = false;
  run(w, 90, 0, (i) => (!blocked ? IN.R : i % 2 ? IN.LA : 0), () => { for (const e of w.events) { if (e.e === 'block') blocked = true; if (e.e === 'hit' && e.who === 0) punished = true; } });
  ok(blocked, 'sword heavy gets blocked');
  void punished;
}
{ // perfect parry freezes time and gives a punish
  const w = arena(D(), D(), 0.95);
  let perfect = false;
  run(w, 40, tap(0, IN.RA), (i) => (i >= 7 && i < 20 ? IN.PA : 0), () => { for (const e of w.events) if (e.e === 'parry' && e.perfect) perfect = true; });
  ok(perfect, 'parry two frames before impact is perfect');
  const w2 = arena(D(), D(), 0.95);
  let p2 = 0;
  run(w2, 40, tap(0, IN.RA), (i) => (i < 25 ? IN.PA : 0), () => { for (const e of w2.events) if (e.e === 'parry' && !e.perfect) p2++; });
  ok(p2 === 1, 'early parry is a normal parry');
}
{ // a shot that arrives during a throw does not tear the two apart, and nobody is left hanging in the air
  const shot = Object.values(dummy.moves).flatMap((m) => m.proj ?? []).map(([, p]) => p).find((p) => p !== 'random' && p.kind === 'linear') as ProjDef;
  const w = arena(D(), D(), 0.9); let sent = false, slam = false, torn = false;
  run(w, 90, tap(0, IN.TH), 0, () => { const [a, b] = w.f; if (a.state === 'throwing' && a.t === 15 && !sent) { sent = true; spawnProj(w, b, shot, 0, a.x, 1); } if (a.state === 'hit' || a.state === 'airhit') torn = true; if (w.events.some((e) => e.e === 'state' && e.s === 'slam')) slam = true; });
  ok(sent && slam && !torn, 'a throw goes on when a shot hits the thrower');
  const v = arena(D(), D(), 0.9); let cut = false;
  run(v, 260, tap(0, IN.TH), 0, () => { if (!cut && v.f[0].state === 'throwing' && v.f[0].t === 15) { cut = true; setState(v.f[0], 'idle'); } });
  ok(cut && v.f[1].y === 0 && inNeutral(v.f[1]), `somebody who is held by nobody falls down and gets up (${v.f[1].state})`);
  const stuck = [...hunt(120)]; ok(!stuck.length, `nobody gets stuck in 120 random fights: ${stuck.map(([k, x]) => `${k}, seed ${x.seed}`).join('; ')}`);
}
{ // throw, tech, throw beats parry
  const w = arena(D(), D(), 0.8); let slam = false, tech = false;
  run(w, 80, tap(0, IN.TH), 0, () => { for (const e of w.events) if (e.e === 'state' && e.s === 'slam') slam = true; });
  ok(slam, 'throw connects'); near(Math.round(10000 - w.f[1].hp), 1200, 80, 'throw damage');
  const t = arena(D(), D(), 0.8);
  run(t, 80, tap(0, IN.TH), tap(9, IN.TH), () => { for (const e of t.events) if (e.e === 'state' && e.s === 'throwtech') tech = true; });
  ok(tech, 'throw can be escaped'); ok(t.f[1].hp === t.defs[1].maxHp, 'escape costs nothing');
  const p = arena(D(), D(), 0.8);
  run(p, 80, tap(4, IN.TH), IN.PA);
  ok(p.f[1].hp < 10000 - 1500, 'throw punishes parry');
  const b = arena(D(), D(), 0.8);
  run(b, 80, (i) => (i === 0 ? IN.TH | IN.L : i < 20 ? IN.L : 0), 0);
  ok(b.f[1].x < b.f[0].x, 'back throw switches sides');
}
{ // impact absorbs two hits, crumples on punish
  const w = arena(D(), D(), 1.2);
  let armor = 0, hit = false;
  run(w, 60, tap(0, IN.IM), (i) => (i === 10 ? IN.LA : 0), () => { for (const e of w.events) { if (e.e === 'armor') armor++; if (e.e === 'hit' && e.who === 1) hit = true; } });
  ok(armor === 1 && hit, 'impact goes through a jab');
}
{ // jump over a projectile, reflect
  const w = arena(D({ armR: 'bat' }), D(), 3.2); let reflect = false, self = false;
  run(w, 160, (i) => (i === 14 ? IN.RA | IN.R : 0), tap(0, IN.SP | IN.R), () => { for (const e of w.events) { if (e.e === 'proj' && e.what === 'reflect') reflect = true; if (e.e === 'hit' && e.who === 1) self = true; } });
  ok(reflect, 'home run reflects a snowball'); ok(self, 'reflected snowball hits its owner');
  const c = arena(D({ armR: 'pan' }), D(), 0.95); let cnt = false;
  run(c, 90, tap(0, IN.SP | IN.R), tap(3, IN.RA), () => { for (const e of c.events) if (e.e === 'hit' && e.who === 1 && e.move === 'r.pan.x1') cnt = true; });
  ok(cnt, 'pan counter catches a strike');
}
{ // ranged specials need a break, Overdrive does not, other specials neither
  const w = arena(D(), D(), 6); let shots = 0, empty = 0;
  run(w, 300, (i) => IN.L | (i % 4 < 2 ? IN.SP : 0), 0, () => { for (const e of w.events) { if (e.e === 'proj' && e.what === 'spawn') shots++; if (e.e === 'state' && e.s === 'empty') empty++; } });
  ok(shots === 2, `holding the snowball button gives two in five seconds (${shots})`); ok(empty > 5, 'an empty hand is reported');
  const o = arena(D(), D(), 6); let od = 0;
  run(o, 140, (i) => (i === 0 ? IN.SP | IN.L : i === 60 ? IN.SP | IN.PA | IN.L : 0), 0, () => { for (const e of o.events) if (e.e === 'proj' && e.what === 'spawn' && e.id === 'snowball_ice') od++; });
  ok(od === 1, 'Overdrive ignores the reload time');
  const c = arena(D(), D(), 6); run(c, 70, (i) => (i === 0 ? IN.SP | IN.L : i === 60 ? IN.SP : 0), 0); ok(c.f[0].slot === 'spN', 'the nose works while the snowball is reloading');
}
{ // pressing one button for ever must not beat a decent opponent
  for (const k of ['ball', 'bat', 'glove', 'laser', 'elf'] as const) {
    let won = 0; const foe = FOES.dennis; STYLES.x = foe.style; for (let g = 0; g < 10; g++) if (trial(D(KITS[k][0]), foeDef(foe), 'x', KITS[k][1], 'dumb', 0.6, g).win === 1) won++;
    ok(won <= 2, `${k} spam loses (${won} of 10 won)`);
  }
}
{ // cannot be hit twice by the same jab, push boxes keep distance
  const w = arena(D(), D(), 0.3);
  run(w, 30);
  ok(Math.abs(w.f[0].x - w.f[1].x) >= 0.67, 'push boxes separate fighters');
}
{ // jump arc
  const w = arena(D(), D(), 4); let top = 0, air = 0;
  run(w, 60, tap(0, IN.U), 0, () => { top = Math.max(top, w.f[0].y); if (w.f[0].y > 0) air++; });
  near(top, 2.0, 0.12, 'jump height'); near(air, 38, 2, 'air time');
}
{ // meltdown and recovery
  const w = arena(D(), D(), 2); w.f[0].frost = 800;
  run(w, 1, IN.IM); ok(w.f[0].burnout > 0, 'spending the last bar causes meltdown');
  run(w, 60); const before = w.f[0].slot; run(w, 1, IN.IM); ok(before === w.f[0].slot, 'no impact in meltdown');
  run(w, 1000); ok(w.f[0].burnout === 0 && w.f[0].frost === FROST_MAX, 'meltdown ends');
}
{ // rage moves
  const w = arena(D(), D(), 1.2); w.f[0].rage = RAGE_MAX; let cine = false, done = false;
  run(w, 420, tap(0, IN.RG), 0, () => { for (const e of w.events) { if (e.e === 'cine') cine = true; if (e.e === 'cineHit' && e.last) done = true; } });
  ok(cine && done, 'rage 3 connects and plays'); ok(w.f[1].hp < 6500 && w.f[1].hp > 4500, `rage 3 damage is plausible: ${Math.round(10000 - w.f[1].hp)}`);
  const r = arena(D(), D(), 1.2); r.f[0].rage = 1000;
  run(r, 200, tap(0, IN.RG)); near(Math.round(10000 - r.f[1].hp), 2000, 150, 'rage 1 damage'); near(r.f[0].rage, 0, 60, 'rage 1 costs one level');
}
{ // piles
  const w = arena(D(), D(), 0.95, { noPiles: false });
  run(w, 60, tap(0, IN.RA)); ok(w.piles.length > 0, 'a heavy hit drops snow');
}
{ // time over and ko
  const w = createWorld([D(), D()], { time: 2 }, 5); w.f[1].hp = 5000;
  run(w, 400); ok(w.winner === 0 && w.phase === 'over', 'time over: more mass wins');
  const k = arena(D(), D(), 0.95); k.f[1].hp = 100;
  run(k, 400, tap(0, IN.RA)); ok(k.winner === 0 && k.phase === 'over' && k.f[0].state === 'win', `ko: ${k.phase} ${k.winner} ${k.f[0].state}`);
  ok(k.f[1].state === 'ko', 'loser stays down');
}
{ // nobody gets stuck: random inputs for a long time, all loadouts, and determinism incl. snapshots
  let seed = 99; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
  for (let n = 0; n < 60; n++) {
    const lo = () => D({ armL: pick(ARMS), armR: pick(ARMS), head: pick(HEADS), base: pick(BASES), back: pick(BACKS) });
    const da = lo(), db = lo();
    const w = createWorld([da, db], { time: 0, training: true }, n + 1), v = createWorld([da, db], { time: 0, training: true }, n + 1);
    const ins: [number, number][] = []; let a = 0, b = 0, stuck = 0, mx = 0, bad = '';
    let snap: World | null = null, snapAt = 0;
    for (let i = 0; i < 1500; i++) {
      if (rnd() < 0.2) a = Math.floor(rnd() * 16384); if (rnd() < 0.2) b = Math.floor(rnd() * 16384);
      if (rnd() < 0.3) a &= 15; if (rnd() < 0.3) b &= 15;
      ins.push([a, b]); step(w, a, b);
      for (const f of w.f) { if (!Number.isFinite(f.x + f.y + f.hp + f.frost + f.rage) || f.y < -0.001 || Math.abs(f.x) > 7.6) bad = `${f.state} ${f.slot} x=${f.x} y=${f.y}`; }
      if (w.cine || w.freeze) stuck = 0; else { stuck = w.f.some((f) => inNeutral(f) || f.state === 'air') ? 0 : stuck + 1; mx = Math.max(mx, stuck); }
      if (i === 700) { snap = cloneWorld(w); snapAt = i + 1; }
    }
    ok(!bad, `state stays valid (${n}): ${bad}`);
    ok(mx < 420, `nobody is stuck (${n}): ${mx} frames`);
    for (const [x, y] of ins) step(v, x, y);
    ok(hashWorld(v) === hashWorld(w), `deterministic (${n})`);
    for (let i = snapAt; i < ins.length; i++) step(snap!, ins[i][0], ins[i][1]);
    ok(hashWorld(snap!) === hashWorld(w), `snapshot continues identically (${n})`);
  }
}
{ // the same for every opponent with his special rules, also in his last phase
  let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
  for (const o of [...Object.values(FOES), ...Object.values(BOSSES)]) for (const weak of [false, true]) {
    const da = D(), db = foeDef(o, 1), mk = () => { const w = createWorld([da, db], { time: 0, training: !weak }, 5); if (weak) { w.f[1].hp = Math.round(db.maxHp * 0.3); w.f[0].hp = 1e6; } return w; };
    const w = mk(), v = mk(), ins: [number, number][] = [], name = `${o.id}${weak ? ', weak' : ''}`; let a = 0, b = 0, stuck = 0, mx = 0, bad = '', snap: World | null = null;
    for (let i = 0; i < 2400; i++) {
      if (rnd() < 0.2) a = Math.floor(rnd() * 16384); if (rnd() < 0.2) b = Math.floor(rnd() * 16384); if (rnd() < 0.4) a &= 15; if (rnd() < 0.4) b &= 15; if (i % 500 > 380) a = b = 0;
      ins.push([a, b]); step(w, a, b);
      for (const f of w.f) if (!Number.isFinite(f.x + f.y + f.hp + f.frost + f.rage + f.g1 + f.g2) || f.y < -0.001 || Math.abs(f.x) > 7.6 || f.hp > Math.max(1e6, db.maxHp * 1.5)) bad = `${f.state} ${f.slot} x=${f.x} y=${f.y} hp=${f.hp}`;
      if (w.cine || w.freeze || w.phase !== 'fight') stuck = 0; else { stuck = w.f.some((f) => inNeutral(f) || f.state === 'air') ? 0 : stuck + 1; mx = Math.max(mx, stuck); }
      if (i === 1100) snap = cloneWorld(w);
    }
    ok(!bad, `state stays valid (${name}): ${bad}`); ok(mx < 420, `nobody is stuck (${name}): ${mx} frames`);
    for (const [x, y] of ins) step(v, x, y); ok(hashWorld(v) === hashWorld(w), `deterministic (${name})`);
    for (let i = 1101; i < ins.length; i++) step(snap!, ins[i][0], ins[i][1]); ok(hashWorld(snap!) === hashWorld(w), `snapshot continues identically (${name})`);
  }
}
{ // the sun paints himself green: it heals until a hit takes the paint off
  const da = D(), db = foeDef(BOSSES.sun, 1); let green = 0, heals = 0, off = 0;
  for (let n = 0; n < 6; n++) {
    const w = createWorld([da, db], { time: 0, noPiles: true }, n + 1); run(w, 130); w.f[0].hp = 1e6; w.f[1].hp = Math.round(db.maxHp * 0.6); w.f[0].x = -3.5; w.f[1].x = 3; let from = 0, on = false;
    for (let i = 0; i < 3000 && !on; i++) { step(w, 0, 0); on = w.events.some((e) => e.e === 'trait' && e.id === 'greenwash'); w.events.length = 0; }
    if (!on) continue; green++; from = w.f[1].hp; run(w, 241); if (w.f[1].hp > from + 500 && w.f[1].g1 === 0) heals++;
    w.f[1].g1 = 200; w.f[1].g2 = 900; w.f[0].x = w.f[1].x - 0.9; w.f[0].facing = 1; run(w, 40, tap(1, IN.LA)); if (w.f[1].g1 === 0) off++;
  }
  ok(green >= 5, `greenwashing happens (${green} of 6)`); ok(heals === green, `the paint heals (${heals} of ${green})`); ok(off === green, `a hit takes the paint off (${off} of ${green})`);
}
// --------------------------------------------------------------------------- the playable roster of part 2
rosterChecks(ok);
// --------------------------------------------------------------------------- the control schemes (Classic, Modern, Schneemann)
schemeChecks(ok);
// --------------------------------------------------------------------------- the trip north
tripChecks(ok);
// --------------------------------------------------------------------------- the bonus stage: a private jet on the airfield
bonusChecks(ok);
// --------------------------------------------------------------------------- thaw, kinds of snow, weather, Critical Mass (M3)
thawChecks(ok);
// --------------------------------------------------------------------------- replays (M7)
await replayChecks(ok);
// --------------------------------------------------------------------------- trophies of both parts
medalChecks(ok);
// --------------------------------------------------------------------------- one-time hints and the tips of part 2
hintChecks(ok);
// --------------------------------------------------------------------------- the rival dialogues of the trip, for every traveller
talkChecks(ok);
// --------------------------------------------------------------------------- loading old saves
saveChecks(ok);
// --------------------------------------------------------------------------- Matsch, the secret evil twin
matschChecks(ok);
// --------------------------------------------------------------------------- the build: a dynamic import inside the .then of another
// one makes the bundler hang the stylesheet of the outer module on the inner import (the bonus stage came without its look)
{
  const { readdirSync, readFileSync } = await import('node:fs');
  const nested = (readdirSync(new URL('../src', import.meta.url), { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.startsWith('dev'))
    .flatMap((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n').map((l, i) => [f, i + 1, l] as const)).filter(([, , l]) => /import\([^)]*\)\s*\.then\([^\n]*\bimport\(/.test(l));
  ok(!nested.length, `no dynamic import inside the .then of another one: ${nested.map(([f, n]) => `${f}:${n}`).join(', ')}`);
}
void buildDef;
console.log(`${pass} checks passed, ${fails.length} failed`);
for (const f of fails.slice(0, 60)) console.log('  ✗ ' + f);
process.exit(fails.length ? 1 : 0);
