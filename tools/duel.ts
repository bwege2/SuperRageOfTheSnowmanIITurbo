// AI against AI: win rates of parts, length of fights, how often the systems are used.
//   node tools/duel.ts [n=200] [level=0.75] [slot=armR|armL|base|head|back|style|level] [wx=off|forecast|thaw|foehn|sleet|sunhole] [stage=id]
//   wx: thaw and weather of M3; forecast goes through the stages, each with its own weather
import { D } from './lab.ts';
import { Cpu, STYLES } from '../src/game/ai.ts';
import { ARMS, BACKS, BASES, HEADS } from '../src/sim/loadout.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, Loadout, WorldOpts } from '../src/sim/types.ts';
import { climateOpts, type Climate } from '../src/game/climate.ts';
import { STAGE_SNOW } from '../src/sim/thaw.ts';
import { createWorld } from '../src/sim/world.ts';

/** thaw and weather of a fight (M3): `off` is part 1 */
export function climate(wx: string, stage: string, i: number): Partial<WorldOpts> {
  if (wx === 'off') return {};
  const st = stage || Object.keys(STAGE_SNOW)[i % Object.keys(STAGE_SNOW).length];
  return { stage: st, ...climateOpts(wx as Climate, st as never) };
}
export function duel(a: FighterDef, b: FighterDef, la: number, lb: number, seed: number, sa = 'balanced', sb = 'balanced', opts: Partial<WorldOpts> = {}) {
  const w = createWorld([a, b], { time: 99, ...opts }, seed), A = new Cpu(0, la, STYLES[sa], seed), B = new Cpu(1, lb, STYLES[sb], seed + 5);
  const ev: Record<string, number> = {};
  for (let i = 0; i < 99 * 60 + 900 && w.phase !== 'over'; i++) {
    step(w, A.next(w), B.next(w));
    for (const e of w.events) { const k = e.e === 'state' ? e.s : e.e === 'hit' ? (e.counter ? 'counterhit' : 'hit') : e.e === 'flash' ? `rage${e.level}` : e.e === 'parry' ? (e.perfect ? 'perfect' : 'parry') : e.e; ev[k] = (ev[k] ?? 0) + 1; }
  }
  return { winner: w.winner, frames: w.frame, w, ev };
}
if (process.argv[1]?.endsWith('duel.ts')) {
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
  const n = Number(arg('n', '200')), level = Number(arg('level', '0.75')), slot = arg('slot', 'armR'), wx = arg('wx', 'off'), stage = arg('stage', '');
  let thaw = 0;
  const ids = slot === 'armR' || slot === 'armL' ? ARMS : slot === 'base' ? BASES : slot === 'head' ? HEADS : slot === 'back' ? BACKS : slot === 'style' ? Object.keys(STYLES) : ['0.1', '0.3', '0.5', '0.7', '0.9'];
  const win = new Map<string, [number, number]>(ids.map((i) => [i, [0, 0]])), tot: Record<string, number> = {}; let frames = 0, fights = 0, combo = 0, time = 0, dmg = 0;
  const rnd = (() => { let s = 77; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; })();
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  for (const x of ids) for (const y of ids) if (x !== y) for (let i = 0; i < Math.max(1, Math.round(n / (ids.length - 1) / 2)); i++) {
    // everything else is random, so that a part is judged in many combinations
    const lo = (id: string): Partial<Loadout> => ({ armL: pick(ARMS), armR: pick(ARMS), base: pick(BASES), head: pick(HEADS), back: pick(BACKS), ...(['armR', 'armL', 'base', 'head', 'back'].includes(slot) ? { [slot]: id } : {}) });
    const r = duel(D(lo(x)), D(lo(y)), slot === 'level' ? Number(x) : level, slot === 'level' ? Number(y) : level, fights * 13 + 7, slot === 'style' ? x : 'balanced', slot === 'style' ? y : 'balanced', climate(wx, stage, fights));
    fights++; thaw += r.w.thaw; frames += r.frames; if (r.w.timer <= 0) time++;
    const a = win.get(x)!, b = win.get(y)!; a[1]++; b[1]++; if (r.winner === 0) a[0]++; else if (r.winner === 1) b[0]++; else { a[0] += 0.5; b[0] += 0.5; }
    for (const f of r.w.f) { combo = Math.max(combo, f.stats.maxComboDmg); dmg += f.stats.maxComboDmg; }
    for (const k in r.ev) tot[k] = (tot[k] ?? 0) + r.ev[k];
  }
  console.log(`${fights} fights, level ${level}, average ${(frames / fights / 60).toFixed(1)} s, ${(100 * time / fights).toFixed(0)} % time over, biggest combo ${Math.round(combo)}, average best combo ${Math.round(dmg / fights / 2)}, climate ${wx}, thaw at the end ${(thaw / fights).toFixed(2)}`);
  for (const [k, [a, b]] of [...win].sort((x, y) => y[1][0] / y[1][1] - x[1][0] / x[1][1])) console.log(`  ${k.padEnd(10)} ${(100 * a / b).toFixed(0).padStart(3)} %  ${'#'.repeat(Math.round(40 * a / b))}`);
  console.log('per fight: ' + Object.entries(tot).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${(v / fights).toFixed(1)}`).join(', '));
}
