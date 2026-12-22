// The playable roster against each other: computer against computer, same level, both sides played equally often.
//   node tools/roster.ts [n=40] [level=0.6] [only=bernd,karen] [wx=off|forecast|thaw|foehn|sleet|sunhole] [stage=id] (thaw and weather of M3)
// Prints the matrix of win rates (row against column), the average of each row, and how often each system
// event and each special that hit happened per fight (so that a system the computer never uses shows up).
import { D } from './lab.ts';
import { Cpu, STYLES, type Style } from '../src/game/ai.ts';
import { opponent } from '../src/game/opponents.ts';
import { kitStyle } from '../src/game/roster.ts';
import { KITS, kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, KitId } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';
import { climate } from './duel.ts';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
const n = Number(arg('n', '40')), level = Number(arg('level', '0.6')), only = arg('only', '').split(',').filter(Boolean), wx = arg('wx', 'off'), stage = arg('stage', '');
const ids = ['own', ...KITS];
const style = (id: string): Style => (id === 'own' ? STYLES.balanced : kitStyle(id) ?? opponent(id).style);
const def = (id: string): FighterDef => (id === 'own' ? D() : kitDef(id as KitId));

function fight(a: string, b: string, seed: number) {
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
let seed = 11, timeouts = 0, total = 0, frames = 0;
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
