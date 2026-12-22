// Three ways to hold the controller: Classic (part 1), Modern (auto combos) and Schneemann (one button).
// Everything is translated into the classic input bits before the simulation sees it. The simulation does not know which
// scheme is played, and online play sends the translated bits, so both computers still run the same fight.
// The translation may look at the local fight (current move, frame, contact) to time a chain: it tries the next button
// on a copy of the fight and only presses what really connects.
import { RAGE_MAX } from '../sim/consts.ts';
import { step } from '../sim/step.ts';
import { IN, type Fighter, type KitId, type Move, type Slot, type World } from '../sim/types.ts';
import { cloneWorld } from '../sim/world.ts';

export type Scheme = 'classic' | 'modern' | 'snowman';
export const SCHEMES: Scheme[] = ['classic', 'modern', 'snowman'];
export const SCHEME_TAG: Record<Scheme, string> = { classic: 'C', modern: 'M', snowman: 'S' };

/** a press of the auto button stays wanted this long: mashing keeps it alive */
const WANT = 18;
/** Schneemann: held this long is the heavy arm, this long the Rage */
export const HOLD_HEAVY = 14, HOLD_RAGE = 42;
/** the player's own directions are hidden for a moment after an automatic press, so that a held stick does not turn
 *  the heavy arm into an overhead */
const QUIET = 3;
/** how far a probe looks into the future */
const LOOK_NORMAL = 40, LOOK_SPECIAL = 64;

/** everything a translator remembers between two ticks */
export interface TrState {
  prev: number; prevOut: number;
  /** ticks left of a wanted "go on" */
  want: number;
  /** a decided press that waits until its button was let go once */
  queue: number;
  quiet: number;
  /** the move instance that was already decided, and how the current one is recognised */
  inst: number; decided: number; seenSlot: Slot | null; seenMt: number;
  /** quick hits in the current chain (at most two in a row) */
  lights: number;
  /** Schneemann: ticks the button is held, and what this hold has done already */
  hold: number; did: 0 | 1 | 2 | 3;
}
export const freshState = (): TrState => ({ prev: 0, prevOut: 0, want: 0, queue: 0, quiet: 0, inst: 0, decided: -1, seenSlot: null, seenMt: 0, lights: 0, hold: 0, did: 0 });

const DIRS = IN.L | IN.R | IN.U | IN.D;
/** Schneemann: every attack key is the one button, so that small hands can hit anything */
const ONE = IN.LA | IN.RA | IN.BA | IN.SP | IN.IM | IN.TH | IN.RG;

// ------------------------------------------------------------------------------------------------ the chain

/** order of the ladder: each step of an auto combo goes one rung up */
const RANK: Partial<Record<Slot, number>> = { stL: 1, crL: 1, stB: 2, stH: 3, stH2: 3.2, x1: 3.2, stH3: 3.4, x2: 3.4, crH: 3.6, crB: 3.7, fwH: 3.8, airL: 1, airB: 2, airH: 3 };
const GROUND: Slot[] = ['stL', 'crL', 'stB', 'stH', 'stH2', 'x1', 'stH3', 'x2', 'crH', 'crB', 'fwH'];
const AIR: Slot[] = ['airL', 'airB', 'airH'];
const SPECIALS: Slot[] = ['spF', 'spN', 'spD', 'spB'];
/** quick hits in a row before the ladder climbs (2 for everybody else). Bernd's quick arm is most of his combo and
 *  nothing follows his heavy arm: with five quick hits the auto combo is seven hits, about what mashing does on Classic */
const LIGHTS: Partial<Record<KitId, number>> = { bernd: 5 };

const fwdOf = (f: Fighter) => (f.facing === 1 ? IN.R : IN.L);
const backOf = (f: Fighter) => (f.facing === 1 ? IN.L : IN.R);
/** buttons that start a slot, for a fighter looking the way he looks */
export function bitsFor(f: Fighter, s: Slot): number {
  switch (s) {
    case 'stL': case 'airL': return IN.LA;
    case 'crL': return IN.LA | IN.D;
    case 'stB': case 'airB': return IN.BA;
    case 'crB': return IN.BA | IN.D;
    case 'stH': case 'stH2': case 'stH3': case 'x1': case 'x2': case 'airH': return IN.RA;
    case 'crH': return IN.RA | IN.D;
    case 'fwH': return IN.RA | fwdOf(f);
    case 'spN': return IN.SP;
    case 'spF': return IN.SP | fwdOf(f);
    case 'spD': return IN.SP | IN.D;
    case 'spB': return IN.SP | backOf(f);
    case 'rage2': return IN.RG | fwdOf(f);
    case 'rage3': return IN.RG;
    default: return 0;
  }
}
const moveOf = (w: World, f: Fighter): Move | undefined => (f.slot ? w.defs[f.id].moves[f.slot] : undefined);
const allowed = (on: 'hit' | 'contact' | 'always' | undefined, f: Fighter) => on === 'always' || (on === 'contact' && f.contact > 0) || (on === 'hit' && f.contact === 1);

export interface Probe { started: boolean; hits: number; blocked: boolean; dmg: number; slot: Slot | null }
/** presses `bits` on a copy of the fight and watches what the next move does. The other side presses nothing */
export function probe(w: World, side: 0 | 1, bits: number, delay = 0, look = LOOK_NORMAL): Probe {
  const c = cloneWorld(w), me = c.f[side], o = c.f[(1 - side) as 0 | 1], hp0 = o.hp, combo0 = o.combo;
  const go = (b: number) => (side === 0 ? step(c, b, 0) : step(c, 0, b));
  const r: Probe = { started: false, hits: 0, blocked: false, dmg: 0, slot: null };
  for (let i = 0; i < delay; i++) go(0);
  for (let i = 0; i <= look; i++) {
    go(i === 0 ? bits : 0);
    if (!r.started && me.state === 'attack' && me.mt === 1) { r.started = true; r.slot = me.slot; }
    // the cancel waits for the end of the hit-stop
    if (!r.started) { if (i > 30) break; continue; }
    // only a hit that keeps the combo going counts: one that lands after the other one got free starts a new one
    for (const e of c.events) { if (e.e === 'hit' && e.by === side && (o.combo > combo0 || c.phase !== 'fight')) r.hits++; if (e.e === 'block' && e.who !== side) r.blocked = true; }
    if (c.phase !== 'fight') break;
    // a normal only has to touch; a special is measured to its end
    if (look === LOOK_NORMAL && (r.hits || r.blocked)) break;
    if (me.state !== 'attack' && me.state !== 'cine' && !c.proj.some((p) => p.owner === side)) break;
  }
  r.dmg = hp0 - o.hp;
  return r;
}

/** the next press of an auto combo out of the move that just made contact, or 0 if nothing connects */
export function follow(w: World, side: 0 | 1, lights: number, delay = 0): { bits: number; slot: Slot | null } {
  const f = w.f[side], mv = moveOf(w, f), none: { bits: number; slot: Slot | null } = { bits: 0, slot: null };
  if (!mv || f.contact === 0) return none;
  const c = mv.cancel ?? {}, rank = RANK[mv.slot] ?? 9, air = mv.stance === 'air', d = w.defs[side];
  // the same button again is the target combo of the heavy arm: the simulation picks it by itself
  const press = (s: Slot) => (air ? bitsFor(f, s === 'airL' ? 'stL' : s === 'airB' ? 'stB' : 'stH') : bitsFor(f, s));
  const enders: Slot[] = [];
  if (c.chain && allowed(c.chainOn ?? 'contact', f)) {
    const ladder = (air ? AIR : GROUND).filter((s) => c.chain!.includes(s) && ((RANK[s] ?? 0) > rank || ((RANK[s] ?? 0) === 1 && rank === 1 && lights < (LIGHTS[d.kit!] ?? 2))));
    // a light out of a light keeps its stance
    ladder.sort((a, b) => (RANK[a] ?? 0) - (RANK[b] ?? 0) || (a === mv.slot ? -1 : b === mv.slot ? 1 : 0));
    // builders lead on to more: the first one that connects. Launchers and sweeps end it, they compete with the specials
    for (const s of ladder) {
      if (!air && (RANK[s] ?? 0) >= 3.6) { enders.push(s); continue; }
      const bits = press(s), p = probe(w, side, bits, delay);
      if (p.started && (p.hits || p.blocked)) return { bits, slot: p.slot };
    }
  }
  if (allowed(c.special, f)) for (const s of [...(d.hints?.ender ?? []), ...SPECIALS]) if (s.startsWith('sp') && d.moves[s] && !enders.includes(s)) enders.push(s);
  let best = none, score = 0;
  for (const s of enders) {
    const bits = press(s), p = probe(w, side, bits, delay, LOOK_SPECIAL);
    if (!p.started || !(p.hits || p.blocked)) continue;
    const v = p.dmg + p.hits * 40 + (p.blocked ? 1 : 0);
    if (v > score) { score = v; best = { bits, slot: p.slot }; }
  }
  return best;
}

// ------------------------------------------------------------------------------------------------ the translators

/** keeps track of which move instance is running, so that every move gets exactly one decision */
function watch(st: TrState, f: Fighter): void {
  if (f.state !== 'attack') { st.seenSlot = null; st.seenMt = 0; if (f.state !== 'hit' && f.state !== 'block') st.lights = 0; return; }
  if (f.slot !== st.seenSlot || f.mt < st.seenMt) st.inst++;
  st.seenSlot = f.slot; st.seenMt = f.mt;
}
const NEUTRAL = new Set(['idle', 'walkF', 'walkB', 'crouch', 'guard', 'land', 'air', 'prejump']);

/** the auto button: start a chain, or go one rung up when the current move touches */
function auto(st: TrState, w: World, side: 0 | 1, raw: number, delay: number): number {
  if (st.want <= 0) return 0;
  const f = w.f[side];
  if (f.state === 'attack') {
    if (f.contact === 0 || st.decided === st.inst) { st.want--; return 0; }
    st.decided = st.inst; st.want = 0;
    const n = follow(w, side, st.lights, delay);
    if (n.bits) { if (n.slot && RANK[n.slot] === 1) st.lights++; st.quiet = QUIET; }
    return n.bits;
  }
  if (NEUTRAL.has(f.state) || f.state === 'dashF' || f.state === 'dashB') {
    // walking or standing: the first quick hit, crouched if down is held
    st.want = 0; st.lights = 1;
    return IN.LA | (raw & DIRS);
  }
  // blocking, getting hit, lying down: the simulation's own buffer takes the press as it comes
  st.want--; return st.want === WANT - 1 ? IN.LA : 0;
}

/** buttons of one tick through a scheme. Pure: the same state, buttons and fight give the same bits */
export function translate(scheme: Scheme, st: TrState, raw: number, w: World | undefined, side: 0 | 1, delay = 0): number {
  if (scheme === 'classic' || !w) { st.prev = raw; st.prevOut = raw; return raw; }
  const f = w.f[side], press = raw & ~st.prev;
  watch(st, f);
  let out: number, add = 0;
  if (scheme === 'modern') {
    // the quick arm is the auto button, everything else stays where it was
    out = raw & ~IN.LA;
    if (press & IN.LA) st.want = WANT;
    add = auto(st, w, side, raw, delay);
  } else {
    const a = (raw & ONE) !== 0, wasA = (st.prev & ONE) !== 0;
    out = raw & (DIRS | IN.PA | IN.DASH | IN.TAUNT);
    if (a && !wasA) {
      st.hold = 0; st.did = 0;
      const fwd = fwdOf(f), back = backOf(f), dir = raw & DIRS, ground = f.y <= 0 && f.state !== 'air';
      // with the parry button held: throw. With a direction: the special of that direction. Alone: the quick arm and
      // whatever the auto combo makes of it
      if (raw & IN.PA) { out = (out & ~IN.PA) | IN.TH; st.did = 3; }
      else if (ground && !(dir & IN.U) && dir & (IN.D | fwd | back)) { out |= IN.SP; st.did = 2; }
      else st.want = WANT;
    }
    if (a) {
      st.hold++;
      if (st.hold === HOLD_HEAVY && st.did === 0) { st.did = 1; st.queue |= IN.RA; }
      // the heavy arm stays held for the moves that charge
      else if (st.did === 1 && st.hold > HOLD_HEAVY && !(st.queue & IN.RA)) out |= IN.RA;
      // full: the finisher, two levels: Critical Mass, one level: the Snowball Effect (the simulation decides)
      if (st.hold === HOLD_RAGE && (f.rage >= RAGE_MAX / 3 || w.opts.training)) st.queue |= IN.RG;
    } else st.hold = 0;
    add = auto(st, w, side, raw, delay);
  }
  if (st.queue) {
    // a button that is down already has to be let go once, or the simulation does not see a new press
    const btn = st.queue & ~DIRS;
    if (btn & st.prevOut) out &= ~btn; else { out = (out & ~DIRS & ~btn) | st.queue; st.queue = 0; st.quiet = QUIET; }
  }
  if (add) {
    const btn = add & ~DIRS;
    if (btn & st.prevOut) { st.queue = add; out &= ~btn; }
    else out = (out & ~DIRS) | add;
  } else if (st.quiet > 0) { st.quiet--; out &= ~DIRS; }
  st.prev = raw; st.prevOut = out;
  return out;
}

export class Translator {
  readonly scheme: Scheme; readonly st = freshState();
  /** online: own buttons act this many ticks later, the probes wait as long */
  delay: number;
  constructor(scheme: Scheme, delay = 0) { this.scheme = scheme; this.delay = delay; }
  next(raw: number, w: World | undefined, side: 0 | 1): number { return translate(this.scheme, this.st, raw, w, side, this.delay); }
}
