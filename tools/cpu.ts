// What the computer player does with the systems of part 2: Critical Mass, the choice of Rage level, the traps on the
// floor (eggs, ring light, salt water, glue) and the own system of every roster character. Computer against computer at
// the same level, every pair, both sides played equally often.
//   node tools/cpu.ts [n=10] [level=0.3,0.6,0.9] [only=klaus,karen]
// Per character and fight: Rage levels used, how many Critical Masses rolled somebody up, Rage left over at the end,
// hits taken from traps, frames spent standing in the other one's puddles, and the events of the own system.
import { D } from './lab.ts';
import { Cpu, STYLES, type Style } from '../src/game/ai.ts';
import { kitStyle } from '../src/game/roster.ts';
import { KITS, kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, KitId } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
const n = Number(arg('n', '10')), levels = arg('level', '0.3,0.6,0.9').split(',').map(Number), only = arg('only', '').split(',').filter(Boolean);
const ids = ['own', ...KITS];
const style = (id: string): Style => (id === 'own' ? STYLES.balanced : kitStyle(id) ?? STYLES.balanced);
const def = (id: string): FighterDef => (id === 'own' ? D() : kitDef(id as KitId));
/** projectiles that lie on the floor and wait */
const TRAPS: Record<string, string> = { egg_mine: 'egg', ringlight: 'ring', manager: 'mgr' };
/** the events of the systems worth counting (trait events of the one who did it) */
const SYS = ['kit_lunch', 'kit_resubmit', 'kit_manager', 'kit_pump', 'kit_crash', 'kit_follow', 'kit_glued', 'kit_loose', 'kit_sitin', 'kit_plug', 'kit_lag', 'kit_foil', 'kit_nose', 'kit_season'];

type Tally = Record<string, number>;
function fight(a: string, b: string, seed: number, level: number): { winner: number; t: [Tally, Tally] } {
  const w = createWorld([def(a), def(b)], { time: 99 }, seed), cpu = [new Cpu(0, level, style(a), seed), new Cpu(1, level, style(b), seed + 5)];
  const t: [Tally, Tally] = [{}, {}], add = (who: number, k: string, v = 1) => { t[who][k] = (t[who][k] ?? 0) + v; };
  const crit = [false, false];
  for (let i = 0; i < 99 * 60 + 900 && w.phase !== 'over'; i++) {
    step(w, cpu[0].next(w), cpu[1].next(w));
    for (const e of w.events) {
      if (e.e === 'flash') { add(e.who, `r${e.level}`); crit[e.who] = e.level === 2; }
      else if (e.e === 'hit') {
        if (e.move === 'critmass' && crit[e.by]) { add(e.by, 'r2hit'); crit[e.by] = false; }
        if (e.move === 'report') add(e.by, 'report');
        const trap = TRAPS[e.move]; if (trap) add(e.who, `hit_${trap}`);
      } else if (e.e === 'trait' && SYS.includes(e.id)) add(e.who, e.id.slice(4));
      else if (e.e === 'trait' && e.id === 'stuck') add(e.who, 'stuck');
    }
    // standing in the salt water of the other one
    for (const h of w.haz) if (h.kind === 'brine') { const f = w.f[1 - h.owner]; if (f.y <= 0.05 && Math.abs(f.x - h.x) < h.w) add(f.id, 'brineF'); }
  }
  for (const f of w.f) add(f.id, 'rageLeft', f.rage);
  return { winner: w.winner, t };
}

for (const level of levels) {
  const sum = new Map<string, Tally>(), games = new Map<string, number>(), wins = new Map<string, number>(), cell = new Map<string, number>();
  let seed = 101;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i], b = ids[j];
    if (only.length && !only.includes(a) && !only.includes(b)) continue;
    for (let k = 0; k < n; k++) {
      const swap = k % 2 === 1, x = swap ? b : a, y = swap ? a : b, r = fight(x, y, (seed += 13), level);
      [x, y].forEach((who, s) => {
        const u = sum.get(who) ?? {}; sum.set(who, u); games.set(who, (games.get(who) ?? 0) + 1);
        for (const [e, v] of Object.entries(r.t[s])) u[e] = (u[e] ?? 0) + v;
        // the traps only count against the one who lays them
        const foe = s === 0 ? y : x; u[`vs_${foe}`] = (u[`vs_${foe}`] ?? 0) + 1;
        const won = r.winner === 2 ? 0.5 : r.winner === s ? 1 : 0; wins.set(who, (wins.get(who) ?? 0) + won);
        const key = `${who}|${s === 0 ? y : x}`; cell.set(key, (cell.get(key) ?? 0) + won);
      });
    }
  }
  console.log(`\nlevel ${level}, ${n} fights per pair`);
  console.log('who        win%   r1   r2   r3  crit%  left | traps per fight against their owner: egg ring  mgr brine/s stuck | system per fight');
  for (const who of ids) {
    const u = sum.get(who), g = games.get(who); if (!u || !g) continue;
    const f = (k: string, d = 1) => ((u[k] ?? 0) / g).toFixed(d).padStart(5), per = (k: string, foe: string, div = 1) => ((u[k] ?? 0) / Math.max(1, u[`vs_${foe}`] ?? 0) / div).toFixed(2).padStart(5);
    const crit = u.r2 ? `${Math.round((100 * (u.r2hit ?? 0)) / u.r2)}`.padStart(5) : '    -';
    const sys = Object.entries(u).filter(([k]) => !/^(r1|r2|r3|r2hit|rageLeft|hit_|brineF|stuck|vs_)/.test(k)).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${(v / g).toFixed(1)}`).join(', ');
    console.log(`${who.padEnd(9)} ${`${Math.round((100 * (wins.get(who) ?? 0)) / g)}`.padStart(5)} ${f('r1', 2)}${f('r2', 2)}${f('r3', 2)}${crit} ${`${Math.round((u.rageLeft ?? 0) / g)}`.padStart(5)} | ${per('hit_egg', 'bunny')}${per('hit_ring', 'frostine')}${per('hit_mgr', 'karen')} ${per('brineF', 'steve', 60)} ${per('stuck', 'klaus')} | ${sys}`);
  }
  // the matches that were a problem: Klaus against the zoners
  const row = (a: string) => ids.filter((b) => b !== a && cell.has(`${a}|${b}`)).map((b) => `${b} ${Math.round((100 * cell.get(`${a}|${b}`)!) / n)}`).join(', ');
  if (!only.length || only.includes('klaus')) console.log(`klaus wins against: ${row('klaus')}`);
}
