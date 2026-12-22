// The game looks for combos itself: beam search in the real simulation, for any set of parts. The combo school teaches
// what comes out, the balancing tools look for infinites with it.
import { buildDef, STARTER } from '../sim/loadout.ts';
import { inNeutral, step } from '../sim/step.ts';
import { IN, type FighterDef, type Slot, type World, type WorldOpts } from '../sim/types.ts';
import { cloneWorld, createWorld } from '../sim/world.ts';

/** a fight that is already running: 0 stands left and looks to the right */
export function arena(a: FighterDef, b: FighterDef, dist = 1, opts: Partial<WorldOpts> = {}, center = 0): World {
  const w = createWorld([a, b], { noPiles: true, time: 0, ...opts }, 4711);
  w.phase = 'fight';
  for (const f of w.f) f.state = 'idle';
  w.f[0].x = center - dist / 2; w.f[1].x = center + dist / 2;
  step(w, 0, 0);
  return w;
}
/** buttons for a slot, for a fighter that looks to the right */
export const PRESS: Partial<Record<Slot, number>> = {
  stL: IN.LA, crL: IN.LA | IN.D, stH: IN.RA, crH: IN.RA | IN.D, fwH: IN.RA | IN.R, stB: IN.BA, crB: IN.BA | IN.D,
  spN: IN.SP, spF: IN.SP | IN.R, spD: IN.SP | IN.D, spB: IN.SP | IN.L, 'spN+': IN.SP | IN.PA, 'spF+': IN.SP | IN.PA | IN.R, 'spD+': IN.SP | IN.PA | IN.D, 'spB+': IN.SP | IN.PA | IN.L,
  impact: IN.IM, throw: IN.TH, rage1: IN.RG | IN.D, rage2: IN.RG | IN.R, rage3: IN.RG, taunt: IN.TAUNT, stH2: IN.RA, stH3: IN.RA,
};

export type Act = Slot | 'jc' | 'rush' | 'dash' | 'jump';
/** pressed buttons as a chain, shared between branches */
interface Tape { prev: Tape | null; bits: number[] }
export interface Node { w: World; seq: string[]; dmg: number; hits: number; last: string; frames: number; tape: Tape | null }
/** button bits of fighter 0 for every tick from the start of the combo */
export function inputsOf(n: Node): number[] { const out: number[][] = []; for (let t = n.tape; t; t = t.prev) out.push(t.bits); return out.reverse().flat(); }
const fwd = (w: World) => (w.f[0].facing === 1 ? IN.R : IN.L);
const flip = (bits: number) => (bits & ~3) | (bits & 1 ? 2 : 0) | (bits & 2 ? 1 : 0);

/** presses the buttons of an action until it starts; returns null if it never does or the combo drops first */
function perform(n: Node, act: Act, lag = 0, quick = false): Node | null {
  const w = cloneWorld(n.w), a = w.f[0], b = w.f[1], bitsUsed: number[] = [], go = (v: number) => { bitsUsed.push(v); step(w, v, 0); };
  const air = a.y > 0;
  let bits: number;
  if (act === 'jc') { if (a.slot !== 'crH' && a.slot !== 'stB') return null; bits = IN.U; }
  else if (act === 'rush') { if (a.state !== 'attack') return null; bits = IN.DASH | fwd(w); }
  else if (act === 'dash') { if (a.state === 'dashF' || a.state === 'rush') return null; bits = IN.DASH | fwd(w); }
  else if (act === 'jump') bits = IN.U | fwd(w);
  else if (act === 'airL' || act === 'airB' || act === 'airH') { if (!air) return null; bits = act === 'airL' ? IN.LA : act === 'airB' ? IN.BA : IN.RA; }
  else { if (air) return null; bits = PRESS[act] ?? 0; if (a.facing === -1) bits = flip(bits); }
  if (n.last === 'rage3') return null; // the film is the end
  const old = a.slot, oldState = a.state;
  const hold = bits & 15, btn = bits & ~15;
  let started = false;
  for (let i = -lag; i < 75; i++) {
    // tap the button every fourth frame: the engine's own buffer does the timing. `lag` = the player is that many frames late
    go(i < 0 ? 0 : i % 4 === 0 || act === 'jc' || act === 'jump' ? hold | btn : hold);
    if (i < 0) { if (b.combo === 0 || inNeutral(b)) return null; continue; }
    if (w.cine) break;
    if (b.combo === 0 || inNeutral(b)) return null;
    const now = act === 'jc' || act === 'jump' ? a.state === 'air' && oldState !== 'air' : act === 'rush' ? a.state === 'rush' : act === 'dash' ? a.state === 'dashF'
      : a.state === 'attack' && a.slot !== null && a.slot.replace('+', '') === act.replace('+', '') && a.mt === 1;
    if (now) { started = true; break; }
    if (a.state === 'attack' && a.slot !== old) return null;
  }
  if (!started && !w.cine) return null;
  // run until it touches something (or until a movement is under way)
  const hits0 = b.combo;
  let frames = 0;
  if (act !== 'jc' && act !== 'rush' && act !== 'dash' && act !== 'jump') {
    for (; frames < (act === 'rage3' ? 900 : 140); frames++) {
      if (quick && w.cine) return { w, seq: [...n.seq, act], dmg: b.comboDmg, hits: b.combo, last: act, frames: n.frames + frames, tape: null };
      if (w.cine || w.freeze) { go(0); if (!w.cine && !w.freeze && b.combo > hits0 && act === 'rage3') break; continue; }
      const mv = w.defs[0].moves[a.slot!];
      if (b.combo > hits0 && a.hitstop > 0 && (!mv || a.mt >= mv.last || (mv.hits.length > 1 ? (a.done & (1 << (mv.hits.length - 1))) !== 0 : true))) break;
      go(0);
      if (b.combo === 0 || inNeutral(b)) return null;
      if (a.state !== 'attack' && a.state !== 'cine') break;
    }
    if (b.combo <= hits0) return null;
  }
  return { w, seq: [...n.seq, act], dmg: b.comboDmg, hits: b.combo, last: act, frames: n.frames + frames, tape: { prev: n.tape, bits: bitsUsed } };
}

export const ACTS: Act[] = ['stL', 'crL', 'stB', 'stH', 'crH', 'fwH', 'crB', 'stH2', 'stH3', 'spN', 'spF', 'spD', 'spB', 'spN+', 'spF+', 'spD+', 'impact', 'jc', 'airL', 'airB', 'airH', 'rush', 'dash', 'jump', 'rage1', 'rage3'];

export interface SearchOpts { frost?: number; rage?: number; wall?: boolean; starts?: Slot[]; beam?: number; depth?: number; dist?: number; enemy?: FighterDef; /** real mass of the opponent instead of an endless one */ real?: boolean; lag?: number; acts?: Act[] }
/** the first blow of a combo, run until its last hit has landed */
function begin(d: FighterDef, s: Slot, o: SearchOpts = {}): Node | null {
  const w = arena(d, o.enemy ?? buildDef('p', 'P', { ...STARTER }), o.dist ?? 0.85, {}, o.wall ? 5.9 : 0), bits: number[] = [], go = (v: number) => { bits.push(v); step(w, v, 0); };
  w.f[0].frost = (o.frost ?? 0) * 1000 + 1; w.f[0].rage = (o.rage ?? 0) * 1000; w.f[0].frostWait = 99999; if (!o.real) { w.f[1].hp = 1e6; w.defs[1].maxHp = 1e6; }
  if (s === 'airH') { w.f[0].state = 'air'; w.f[0].y = 0.75; w.f[0].vy = -0.05; w.f[0].vx = 0.02; w.f[0].g = 0.0107; go(IN.RA); } else go(PRESS[s]!);
  if (w.f[0].slot?.replace('+', '') !== s) return null;
  const b = w.f[1], a = w.f[0]; let i = 0;
  for (; i < 60; i++) { const mv = w.defs[0].moves[a.slot!]; if (b.combo > 0 && a.hitstop > 0 && (mv!.hits.length < 2 || a.done & (1 << (mv!.hits.length - 1)))) break; go(0); if (a.state !== 'attack') break; }
  return b.combo > 0 ? { w, seq: [s], dmg: b.comboDmg, hits: b.combo, last: s, frames: i, tape: { prev: null, bits } } : null;
}
export function search(d: FighterDef, o: SearchOpts = {}): Node[] { const g = searching(d, o); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** the same, but takes a break after every round */
export function* searching(d: FighterDef, o: SearchOpts = {}): Generator<void, Node[]> {
  const best: Node[] = [];
  let layer: Node[] = [];
  for (const s of o.starts ?? (['stL', 'crL', 'stB', 'stH', 'crH', 'fwH', 'crB', 'airH', 'spF', 'spN', 'spD'] as Slot[])) { const n = begin(d, s, o); if (n) layer.push(n); }
  best.push(...layer);
  for (let depth = 0; depth < (o.depth ?? 14) && layer.length; depth++) {
    const next: Node[] = []; yield;
    for (const n of layer) for (const act of o.acts ?? ACTS) {
      if (act.startsWith('rage') && !(o.rage)) continue;
      if ((act.endsWith('+') || act === 'impact' || act === 'rush') && !(o.frost)) continue;
      const r = perform(n, act, o.lag ?? 0); if (r) next.push(r);
    }
    // keep the best, but with variety: not more than a few with the same last two moves
    next.sort((x, y) => y.dmg + (y.w.f[0].frost + y.w.f[0].rage) * 0.02 - x.dmg - (x.w.f[0].frost + x.w.f[0].rage) * 0.02);
    const seen = new Map<string, number>();
    layer = next.filter((n) => { const k = n.seq.slice(-2).join(); const c = seen.get(k) ?? 0; seen.set(k, c + 1); return c < 4; }).slice(0, o.beam ?? 90);
    best.push(...layer);
  }
  return best.filter((n) => !['jc', 'rush', 'dash', 'jump'].includes(n.last)).sort((x, y) => y.dmg - x.dmg);
}


// ---------------------------------------------------------------------------------------------- what computer players know
/** What really connects with these parts. Computer players find out for themselves before the fight, like everybody who
 *  has bolted on something new. First number: damage of the whole combo. */
export interface Knack { /** specials after the heavy attack, standing close */ close: [Slot, number][]; /** the same at the very end of its reach */ tip: [Slot, number][]; /** specials after a juggle */ air: [Slot, number][]; /** ways from the heavy attack into the finisher: close, at the tip */ rage: [Way[], Way[]] }
type Way = Exclude<Act, 'jump'>[];
const known = new WeakMap<FighterDef, Knack>();
export function knack(d: FighterDef): Knack {
  const old = known.get(d); if (old) return old;
  const k: Knack = { close: [], tip: [], air: [], rage: [[], []] }, sp = (['spF', 'spN', 'spD'] as Slot[]).filter((s) => d.moves[s] && !d.moves[s]!.counter);
  known.set(d, k);
  const chain = (n: Node | null, acts: Act[]): Node | null => { for (const a of acts) { if (!n) return null; n = perform(n, a, 0, true); } return n; };
  if (d.moves.stH) for (const far of [0, 1] as const) {
    const n = begin(d, 'stH', { dist: far ? Math.max(1.2, d.moves.stH.reach + 0.12) : 0.95, rage: 3, frost: 1 }); if (!n) continue;
    for (const s of sp) { const r = perform(n, s); if (r) (far ? k.tip : k.close).push([s, r.dmg]); }
    if (d.moves.rage3) for (const way of [[], ['spN'], ['spF'], ['spD']] as Way[]) if (chain(n, [...way, 'rage3'])) k.rage[far].push(['stH', ...way, 'rage3']);
  }
  if (d.moves.crH) { const n = chain(begin(d, 'crH', { dist: 0.85, frost: 1 }), ['jc', 'airL', 'airH', 'dash']); if (n) for (const s of sp) { const r = perform(n, s); if (r) k.air.push([s, r.dmg]); } }
  return k;
}
