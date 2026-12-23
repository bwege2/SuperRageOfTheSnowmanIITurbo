// The playable roster against each other: computer against computer, same level, both sides played equally often.
//   node tools/roster.ts [n=40] [level=0.6] [only=bernd,karen] [wx=off|forecast|thaw|foehn|sleet|sunhole] [stage=id] (thaw and weather of M3)
// To find out whether a fighter wins by his numbers or by the way the computer plays him:
//   nokit=bunny,frostine   the computer forgets the own plan of these (what to throw from afar it still knows)
//   style=balanced         every fighter plays the same style
//   set=SEASON.per:0.08,EGG_REAL.hit.dmg:700   try other numbers of src/sim/kits.ts without changing the file
//   hp=bunny:9000 dmg=bunny:1.1 speed=bunny:0.95   life, damage and walking and dashing of single fighters
//   field=bunny.half:0.42,bunny.jumpV:0.2          any other number of a fighter's definition
//   load=armR:bat,base:wheels            the parts of the own snowman (the starter by default)
//   seed=11                              other seeds, to see how much is noise
// Prints the matrix of win rates (row against column), the average of each row, and how often each system
// event and each special that hit happened per fight (so that a system the computer never uses shows up).
import { D } from './lab.ts';
import { Cpu, STYLES, type Style } from '../src/game/ai.ts';
import * as K from '../src/sim/kits.ts';
import { opponent } from '../src/game/opponents.ts';
import { kitStyle } from '../src/game/roster.ts';
import { KITS, kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, KitId, World } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';
import { climate } from './duel.ts';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
const n = Number(arg('n', '40')), level = Number(arg('level', '0.6')), only = arg('only', '').split(',').filter(Boolean), wx = arg('wx', 'off'), stage = arg('stage', '');
const ids = ['own', ...KITS];
const nokit = arg('nokit', '').split(',').filter(Boolean), same = arg('style', '');
const pairs = (k: string) => new Map(arg(k, '').split(',').filter(Boolean).map((x) => { const [a, v] = x.split(':'); return [a, Number(v)]; }));
const hp = pairs('hp'), dmg = pairs('dmg'), speed = pairs('speed'), field = pairs('field'), load = Object.fromEntries(arg('load', '').split(',').filter(Boolean).map((x) => x.split(':')));
for (const [k, v] of pairs('set')) {
  const path = k.split('.'), f = path.pop()!; let t = K as unknown as Record<string, unknown>;
  for (const p of path) t = t?.[p] as Record<string, unknown>;
  if (!t || typeof t[f] !== 'number') throw new Error(`no number ${k} in kits.ts`); t[f] = v;
}
const style = (id: string): Style => (same ? STYLES[same] : id === 'own' ? STYLES.balanced : kitStyle(id) ?? opponent(id).style);
const def = (id: string): FighterDef => {
  const d = id === 'own' ? D(load) : kitDef(id as KitId);
  if (hp.has(id)) d.maxHp = hp.get(id)!;
  if (dmg.has(id)) d.mods.dmg = dmg.get(id)!;
  for (const [k, v] of field) { const [who, f] = k.split('.'); if (who === id) (d as unknown as Record<string, number>)[f] = v; }
  if (speed.has(id)) { const v = speed.get(id)!; d.walkF *= v; d.walkB *= v; d.dashF = { ...d.dashF, dist: d.dashF.dist * v }; d.dashB = { ...d.dashB, dist: d.dashB.dist * v }; }
  return d;
};
// the computer forgets the plan of the system (the engine still runs it)
if (nokit.length) {
  const P = Cpu.prototype as unknown as Record<string, (this: Cpu, w: World, me: { id: number }, d: FighterDef, ...r: unknown[]) => number>, plan = P.kitPlan, react = P.kitReact;
  P.kitPlan = function (w, me, ...r) { return nokit.includes(who[me.id]) ? -1 : plan.call(this, w, me, ...(r as [FighterDef])); };
  P.kitReact = function (w, me, ...r) { return nokit.includes(who[me.id]) ? -1 : react.call(this, w, me, ...(r as [FighterDef])); };
}
const who = ['', ''];

function fight(a: string, b: string, seed: number) {
  who[0] = a; who[1] = b;
  const w = createWorld([def(a), def(b)], { time: 99, ...climate(wx, stage, seed) }, seed), A = new Cpu(0, level, style(a), seed), B = new Cpu(1, level, style(b), seed + 5);
  const ev: [Record<string, number>, Record<string, number>] = [{}, {}];
  for (let i = 0; i < 99 * 60 + 900 && w.phase !== 'over'; i++) {
    step(w, A.next(w), B.next(w));
    for (const e of w.events) {
      if (e.e === 'trait') ev[e.who][e.id] = (ev[e.who][e.id] ?? 0) + 1;
      else if (e.e === 'flash' && e.level >= 2) ev[e.who][`rage${e.level}`] = (ev[e.who][`rage${e.level}`] ?? 0) + 1;
      else if (e.e === 'hit') { const s = Object.entries(w.defs[e.by].moves).find(([, m]) => m?.id === e.move || m?.proj?.some(([, p]) => p !== 'random' && (p.id === e.move || p.alt?.some((q) => q.id === e.move))))?.[0]; if (s?.startsWith('sp')) ev[e.by][s] = (ev[e.by][s] ?? 0) + 1; }
    }
  }
  return { winner: w.winner, frames: w.frame, ev, timeout: w.timer <= 0 };
}

const cell = new Map<string, [number, number]>(), use = new Map<string, Record<string, number>>(), games = new Map<string, number>();
let seed = Number(arg('seed', '11')), timeouts = 0, total = 0, frames = 0;
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const a = ids[i], b = ids[j];
  if (only.length && !only.includes(a) && !only.includes(b)) continue;
  let wa = 0;
  for (let k = 0; k < n; k++) {
    const swap = k % 2 === 1, x = swap ? b : a, y = swap ? a : b, r = fight(x, y, (seed += 17));
    wa += r.winner === 2 ? 0.5 : (r.winner === 0) !== swap ? 1 : 0;
    total++; frames += r.frames; if (r.timeout) timeouts++;
    [x, y].forEach((who, s) => { const u = use.get(who) ?? {}; use.set(who, u); games.set(who, (games.get(who) ?? 0) + 1); for (const [e, v] of Object.entries(r.ev[s])) u[e] = (u[e] ?? 0) + v; });
  }
  cell.set(`${a}|${b}`, [wa, n]); cell.set(`${b}|${a}`, [n - wa, n]);
}
const pct = (k: string) => { const c = cell.get(k); return c ? `${Math.round((100 * c[0]) / c[1])}`.padStart(5) : '    -'; };
console.log(`level ${level}, ${n} fights per pair, ${total} fights, average ${(frames / total / 60).toFixed(1)} s, ${Math.round((100 * timeouts) / total)} % time over`);
console.log('row wins against column, percent');
console.log('         ' + ids.map((i) => i.slice(0, 5).padStart(5)).join('') + '    avg');
for (const a of ids) {
  let s = 0, c = 0; for (const b of ids) { const x = cell.get(`${a}|${b}`); if (x) { s += x[0] / x[1]; c++; } }
  if (!c) continue;
  console.log(`${a.padEnd(9)}${ids.map((b) => (a === b ? '    ·' : pct(`${a}|${b}`))).join('')}  ${Math.round((100 * s) / c).toString().padStart(5)}`);
}
console.log('\nper fight:');
for (const a of ids) { const u = use.get(a), g = games.get(a) ?? 1; if (u) console.log(`  ${a.padEnd(9)} ${Object.entries(u).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / g).toFixed(1)}`).join(', ')}`); }
