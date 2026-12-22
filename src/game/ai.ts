// Computer opponent. It only presses buttons, sees the fight with a human reaction delay and makes human mistakes.
// The same player is used by the balancing tools, so it has to know how to use every part.
import { FROST, PARRY, PREJUMP, RAGE_MAX } from '../sim/consts.ts';
import { backBit, fwdBit, inNeutral, NOSE_GONE } from '../sim/step.ts';
import { isGlued, kitAllows } from '../sim/kits.ts';
import { IN } from '../sim/types.ts';
import type { Fighter, FighterDef, Move, Projectile, Slot, StateId, World } from '../sim/types.ts';
import { knack } from './combolab.ts';

export interface Style {
  /** 0..1 each */
  aggression: number; zoning: number; jump: number; throws: number; parry: number; impact: number; special: number; taunt: number; greed: number;
}
export const STYLES: Record<string, Style> = {
  balanced: { aggression: 0.55, zoning: 0.25, jump: 0.2, throws: 0.25, parry: 0.2, impact: 0.2, special: 0.35, taunt: 0.06, greed: 0.5 },
  rushdown: { aggression: 0.85, zoning: 0.08, jump: 0.3, throws: 0.35, parry: 0.15, impact: 0.25, special: 0.35, taunt: 0.05, greed: 0.4 },
  zoner: { aggression: 0.25, zoning: 0.8, jump: 0.08, throws: 0.12, parry: 0.2, impact: 0.12, special: 0.6, taunt: 0.08, greed: 0.6 },
  grappler: { aggression: 0.65, zoning: 0.1, jump: 0.25, throws: 0.7, parry: 0.15, impact: 0.35, special: 0.3, taunt: 0.08, greed: 0.5 },
  turtle: { aggression: 0.25, zoning: 0.4, jump: 0.06, throws: 0.25, parry: 0.55, impact: 0.15, special: 0.3, taunt: 0.04, greed: 0.7 },
  wild: { aggression: 0.9, zoning: 0.2, jump: 0.5, throws: 0.2, parry: 0.1, impact: 0.45, special: 0.55, taunt: 0.12, greed: 0.2 },
  lazy: { aggression: 0.15, zoning: 0.15, jump: 0.05, throws: 0.08, parry: 0.02, impact: 0.03, special: 0.12, taunt: 0.2, greed: 0.1 },
};

type Act = Slot | 'jc' | 'rush' | 'dash' | 'wait';
interface Seen { state: StateId; slot: Slot | null; mt: number; x: number; y: number; vy: number }
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const BITS: Partial<Record<Slot, number>> = {
  stL: IN.LA, crL: IN.LA | IN.D, stH: IN.RA, crH: IN.RA | IN.D, stB: IN.BA, crB: IN.BA | IN.D, spN: IN.SP, spD: IN.SP | IN.D, 'spN+': IN.SP | IN.PA, 'spD+': IN.SP | IN.PA | IN.D,
  impact: IN.IM, throw: IN.TH, rage1: IN.RG | IN.D, rage3: IN.RG, taunt: IN.TAUNT, airL: IN.LA, airB: IN.BA, airH: IN.RA, stH2: IN.RA, stH3: IN.RA,
};

export class Cpu {
  private hist: Seen[] = [];
  private rng: number;
  private queue: Act[] = [];
  private qT = 0;
  private hold = 0; private holdBits = 0;
  private think = 0;
  private guardT = 0; private low = true;
  private aaT = 0; private techT = -1; private seenHit = 0;
  private lastBlock = 0;
  private route: Act[] = [];
  /** what to do about the projectile that is coming, decided once for each of them */
  private ball = { uid: -1, plan: 'block' as 'jump' | 'parry' | 'block' | 'sleep' };
  private dist = 1;
  /** the attack the other one keeps repeating, how often, and when to parry the current one (-1 = not) */
  private habit = { slot: '' as Slot | '', n: 0, at: -1, mt: 99 };
  /** was the current attack of the other one seen in time? One answer for the whole attack, however many hits it has */
  private read: boolean | null = null;
  readonly id: 0 | 1;
  level: number;
  style: Style;

  /** level 0 = intern, 0.5 = decent, 1 = very good */
  constructor(id: 0 | 1, level: number, style: Style = STYLES.balanced, seed = 1) { this.id = id; this.level = level; this.style = style; this.rng = (seed * 7919 + id * 104729 + 1) >>> 0; }
  private r(): number { let s = this.rng | 0; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.rng = s >>> 0; return this.rng / 4294967296; }
  private chance(p: number): boolean { return this.r() < p; }

  next(w: World): number {
    const me = w.f[this.id], op = w.f[(1 - this.id) as 0 | 1], d = w.defs[this.id], od = w.defs[(1 - this.id) as 0 | 1];
    this.hist.unshift({ state: op.state, slot: op.slot, mt: op.mt, x: op.x, y: op.y, vy: op.vy });
    if (this.hist.length > 45) this.hist.pop();
    if (w.phase !== 'fight' || w.cine) return 0;
    const react = Math.round(lerp(27, 12, this.level)), s = this.hist[Math.min(react, this.hist.length - 1)];
    const F = fwdBit(me), B = backBit(me), dist = Math.abs(op.x - me.x), away = op.x > me.x ? IN.L : IN.R;

    this.dist = dist;

    this.watch(me, op, od, react);
    // --- being hit, thrown, knocked down
    if (me.state === 'thrown') {
      if (me.t <= 1) this.techT = this.chance(lerp(0.04, 0.62, this.level)) ? 3 + Math.floor(this.r() * 6) : -1;
      return me.t === this.techT ? IN.TH : 0;
    }
    if (me.state === 'hit' || me.state === 'airhit' || me.state === 'down' || me.state === 'getup' || me.state === 'crumple' || me.state === 'wallsplat') {
      this.queue.length = 0; this.hold = 0; this.route.length = 0; this.think = 0;
      if (me.state === 'getup' || (me.state === 'down' && me.t > me.dur - 12)) {
        if (me.state === 'getup' && me.t === me.dur - 3 && d.moves.spD?.inv?.some((i) => i[0] <= 4) && this.chance(lerp(0.02, 0.16, this.level) * (0.5 + this.style.special))) return this.bits(me, d, me.frost > 2500 ? 'spD+' : 'spD');
        return this.guard(me, op, od, s, away);
      }
      // Steve pulls the plug when it starts to hurt
      if (d.kit === 'steve' && me.k2 === 0 && me.combo >= 3 && me.comboDmg > 1100 && me.state !== 'down' && this.chance(lerp(0.03, 0.2, this.level))) return IN.SP | backBit(me);
      return this.chance(0.5) ? away : away | IN.D;
    }
    if (me.state === 'dizzy') return w.frame % 4 < 2 ? IN.LA : IN.RA;
    if (me.state === 'block') {
      this.queue.length = 0; this.lastBlock = w.frame;
      if (me.t === 2 && op.state === 'attack' && me.frost > 3000 && this.chance(lerp(0, 0.06, this.level))) return IN.IM | away;
      return this.guard(me, op, od, s, away);
    }
    if (this.habit.at >= 0 && op.state === 'attack' && op.mt >= this.habit.at && inNeutral(me) && dist < (od.moves[op.slot!]?.reach ?? 0) + 0.5) { this.habit.at = -1; this.read = true; this.queue.length = 0; return this.go(IN.PA, PARRY.min); }
    // --- scripted inputs
    if (this.hold > 0) { this.hold--; return this.holdBits; }
    if (me.state === 'attack' || this.queue.length) { const b = this.combo(w, me, op, d, F); if (b >= 0) return b; }
    if (me.state === 'parry') return this.hold-- > 0 || s.state === 'attack' ? IN.PA : 0;
    if (me.state === 'air') return this.airborne(me, op, d, dist);
    if (!inNeutral(me)) return 0;

    // --- reactions
    const fast = this.level > 0.25;
    if (s.state === 'air' && s.y > 0.5 && s.vy < 0.03 && Math.abs(s.x - me.x) < 2.3 && op.y > 0.35 && this.aaT <= 0) {
      this.aaT = 40;
      if (this.chance(lerp(0.1, 0.85, this.level))) return this.start(me, d, dist < 1.6 ? (d.loadout.back === 'scarf' && this.chance(0.4) ? ['spD'] : this.launcher(d, me)) : ['crH']);
      if (this.chance(0.6)) { this.guardT = 22; this.low = false; }
    }
    if (this.aaT > 0) this.aaT--;
    if (op.state === 'attack' && op.slot === 'impact' && s.slot === 'impact' && dist < 2.8 && fast) {
      if (this.chance(0.5 * this.level)) return dist < 1.3 && this.chance(0.5) ? IN.TH : me.frost > 1000 ? IN.IM : IN.U | away;
      this.guardT = 14;
    }
    if (d.kit) { const k = this.kitReact(w, me, d); if (k >= 0) return k; }
    const fly = this.incoming(w, me, d, react, F, away); if (fly >= 0) return fly;
    // whiff punish / block punish: opponent is stuck in recovery
    let left = this.recovery(op, od);
    // he will do it again anyway: the time until it can hit (or until the armour starts) belongs to us as well
    if (left > 0 && this.habit.n >= 3 && op.state === 'attack' && op.slot?.replace('+', '') === this.habit.slot) { const m = od.moves[op.slot!]!; left += Math.max(0, Math.min(m.first, m.armor?.[0] ?? 99, m.inv?.[0]?.[0] ?? 99) - 2); }
    if (left > 3 && s.state === 'attack' && this.chance(lerp(0.15, 0.95, this.level))) {
      const p = this.punish(d, me, dist, left); if (p) return this.start(me, d, p);
    }
    if ((op.state === 'crumple' || op.state === 'dizzy' || op.state === 'wallsplat' || (op.perfect && !(op.state === 'attack' && op.mt <= (od.moves[op.slot!]?.last ?? 0)))) && s.state === op.state) {
      if (dist > 1.15) return dist > 2 ? this.dash(F) : F;
      return this.start(me, d, this.bestRoute(d, me, op));
    }
    // --- guard
    if (op.state === 'attack' && s.state === 'attack' && this.guardT <= 0 && this.threat(op, od, s, dist)) {
      const stance = ((d.kit ? ['spF', 'spN', 'spD', 'spB'] : ['spF', 'spN', 'spD']) as Slot[]).find((k) => d.moves[k]?.counter), m = od.moves[op.slot!];
      if (stance && m && m.last - op.mt > d.moves[stance]!.counter!.from + 1 && m.hits.length && this.chance(0.75 * this.level)) return this.start(me, d, [stance]);
    }
    if (this.threat(op, od, s, dist) && this.guardT <= 0) { const ok = this.read ?? this.chance(lerp(0.2, 0.93, this.level)); if (op.state === 'attack') this.read = ok; this.guardT = ok ? 8 : -6; }
    if (this.guardT < 0) this.guardT++;
    if (this.guardT > 0) { this.guardT--; return this.guard(me, op, od, s, away); }

    // nobody likes to be hit while the announcer is still talking
    if (w.phaseT < lerp(95, 34, this.level)) { if (--this.think > 0) return this.holdBits; this.think = 9 + Math.floor(this.r() * 14); return (this.holdBits = this.chance(0.4) ? F : this.chance(0.3) ? B : 0); }
    // --- own plans
    if (--this.think > 0) return this.holdBits;
    return this.plan(w, me, op, d, od, dist, F, B, s);
  }

  /** Nobody falls for the same trick for ever: an attack that comes again and again gets parried. */
  private watch(me: Fighter, op: Fighter, od: FighterDef, react: number): void {
    const h = this.habit, m = op.state === 'attack' && op.slot ? od.moves[op.slot] : undefined;
    if (!m) { h.mt = 99; h.at = -1; this.read = null; return; }
    const fresh = op.mt < h.mt && op.mt < 6; h.mt = op.mt; if (!fresh) return; // held attacks jump back, that is not a new one
    this.read = null;
    const slot = op.slot!.replace('+', '') as Slot;
    if (slot === h.slot) h.n = Math.min(7, h.n + 1); else if ((h.n -= 2) <= 0) { h.slot = slot; h.n = 1; }
    h.at = -1;
    if (slot !== h.slot || h.n < 3) return;
    const used = Math.min(1, (h.n - 2) / 3), shot = m.proj?.[0]?.[1], beam = !!shot && shot !== 'random' && shot.kind === 'beam';
    if (this.chance(lerp(0.1, 0.9, this.level) * used)) this.read = true;
    if ((!m.hits.length && !beam) || me.frost < 1200 || me.burnout > 0) return;
    // attacks faster than the own eyes are only guessed, but somebody who does nothing else has a rhythm
    const p = lerp(0.04, 0.8, this.level) * used * (m.first > react ? 1 : lerp(0.5, 0.9, (h.n - 3) / 4));
    if (this.chance(p)) h.at = Math.max(1, m.first - (this.chance(this.level * 0.6) ? 2 : 6));
  }

  /** Something flies this way: jump over it, parry it or block at the last moment, and use the time until then to walk in.
   *  Whoever only hides behind his guard loses against a player who only throws. */
  private incoming(w: World, me: Fighter, d: FighterDef, react: number, F: number, away: number): number {
    const op = w.f[(1 - this.id) as 0 | 1], dist = Math.abs(op.x - me.x), glued = isGlued(w, me), lv = this.level;
    let p: Projectile | null = null, dx = 9, left = 999;
    for (const q of w.proj) {
      if (q.owner === this.id || q.dead || q.def.kind === 'beam' || q.def.kind === 'static' || q.t < react * 0.6) continue;
      const x = (me.x - q.x) * Math.sign(q.vx || (me.x - q.x)), n = (x - q.def.w * q.scale - 0.33) / Math.max(0.02, Math.abs(q.vx)); if (x > -0.2 && n < left) { p = q; dx = x; left = n; }
    }
    if (!p) return -1;
    if (p.uid !== this.ball.uid) {
      const c = this.r(), air = glued || p.def.kind === 'arc' ? 0 : lerp(0.12, 0.4, lv) + this.style.jump * 0.25, par = me.frost > 1500 && me.burnout === 0 ? (glued ? lerp(0.3, 0.8, lv) : lerp(0, 0.35, lv)) + this.style.parry * 0.15 : 0;
      this.ball = { uid: p.uid, plan: this.chance(lerp(0.4, 0.04, lv)) ? 'sleep' : c < air ? 'jump' : c < air + par ? 'parry' : 'block' };
    }
    const v = Math.abs(p.vx), up = d.jumpV * d.mods.jump / d.jumpG, meet = v + d.jumpX * 0.95, walk = dist > 1.5 && !glued;
    if (this.ball.plan === 'jump') {
      if (dx < v * PREJUMP + meet * up * 0.5) this.ball.plan = 'block';
      else if (dx < v * PREJUMP + meet * up * 1.05) { this.ball.plan = 'sleep'; return this.go(IN.U | F, 4); }
    }
    if (this.ball.plan === 'sleep') return -1;
    if (this.ball.plan === 'parry' && left < (this.chance(lv * 0.5) ? 2.5 : 5)) { this.ball.plan = 'sleep'; return this.go(IN.PA, PARRY.min); }
    if (left < 8) { this.guardT = Math.max(this.guardT, 10); return away; }
    // no time left for an own shot
    return walk ? F : glued && left < 48 ? IN.D : -1;
  }

  // ------------------------------------------------------------------------------------------------ plans

  private plan(w: World, me: Fighter, op: Fighter, d: FighterDef, od: FighterDef, dist: number, F: number, B: number, s: Seen): number {
    const st = this.style, lv = this.level, glued = isGlued(w, me), hurt = me.hp / d.maxHp;
    const pace = lerp(26, 5, lv), move = (bits: number, n: number) => { this.think = Math.max(2, Math.round(n)); this.holdBits = bits; return bits; };
    const reach = (s: Slot) => (d.moves[s]?.reach ?? 1) + 0.28;
    // the own system of a roster character comes first
    if (d.kit) { const k = this.kitPlan(w, me, op, d, od, dist, F, B); if (k >= 0) return k; }
    // somebody stole the nose: fetch it when there is a moment (jump over whoever stands in the way)
    if (me.noseless >= NOSE_GONE && !glued) {
      const nose = w.haz.find((z) => z.kind === 'nose' && z.owner !== me.id);
      if (nose && op.state !== 'attack' && this.chance(0.35 + 0.4 * lv)) { const dir = nose.x > me.x ? IN.R : IN.L, over = Math.sign(nose.x - me.x) === Math.sign(op.x - me.x) && dist < 1.3; return move(over ? IN.U | dir : dir, 10); }
    }
    // snow on the floor
    if (st.greed > this.r() && dist > 1.6 && !glued) {
      let best = 0, bx = 0; for (const p of w.piles) { const v = p.amt * (p.owner === this.id ? 1 : 0.5) / (0.6 + Math.abs(p.x - me.x)); if (p.kind !== 'yellow' && p.t > 26 && Math.abs(p.x - me.x) < Math.abs(op.x - p.x) + 0.5 && v > best) { best = v; bx = p.x; } }
      if (best > 130 && hurt < 1.02) { const dir = bx > me.x ? IN.R : IN.L; return Math.abs(bx - me.x) < 1.9 ? this.go(dir | IN.DASH, 2) : move(dir, 8); }
    }
    // beginners simply throw the finisher at you and hope
    if (me.rage >= RAGE_MAX && dist < 1.5 && this.chance(0.03 * (1 - lv))) return this.start(me, d, ['rage3']);
    if (op.state === 'down' || op.state === 'getup') {
      // okizeme
      if (dist > 1.5) return glued ? move(0, 6) : dist > 2.6 && this.chance(0.5) ? this.dash(F) : move(F, 4);
      const left = (op.state === 'down' ? op.dur - op.t + 18 : op.dur - op.t);
      if (left > 14) { if (this.chance(st.taunt * 0.4)) return this.start(me, d, ['taunt']); return move(dist > 0.95 ? F : 0, 3); }
      const c = this.r(), lead = (s: Slot) => left - (d.moves[s]?.first ?? 5) <= 2;
      if (c < st.throws * 0.6 && left <= 2) return this.start(me, d, ['throw']);
      if (c < 0.75 && (lead('stB') || lead('crL'))) return this.start(me, d, this.chance(0.5) ? this.string(d, me) : ['crL', 'crL', 'stH', this.ender(d, me)]);
      if (c > 0.93) return move(B | IN.D, 12);
      return move(0, 1);
    }
    const c = this.r();
    // close
    if (dist < 1.12) {
      if (c < st.throws * 0.42) return this.start(me, d, ['throw']);
      if (c < 0.34 + st.aggression * 0.36) return this.start(me, d, this.string(d, me));
      if (c < 0.62 + st.aggression * 0.2) { this.guardT = 8 + Math.floor(this.r() * 14); this.low = true; return B | IN.D; }
      if (c < 0.74 && !glued) return this.go(B | IN.DASH, 2);
      if (c < 0.80) return this.start(me, d, this.slow(d, me, op, s));
      if (c < 0.83 + 0.06 * st.impact && me.frost > 2500) return this.start(me, d, ['impact']);
      return move(glued ? 0 : B, 4 + pace * 0.6);
    }
    // poking range
    if (dist < reach('stH') + 0.2) {
      if (c < 0.2 + st.aggression * 0.25) return this.start(me, d, dist < reach('stH') - 0.05 ? this.poke(d, me) : ['crB']);
      if (c < 0.30 + st.aggression * 0.3 && dist < reach('stB') + 0.25) return this.start(me, d, this.string(d, me));
      if (c < 0.52 + st.impact * 0.12 && me.frost > 2200 && this.chance(st.impact * 0.5)) return this.start(me, d, ['impact']);
      if (c < 0.58 + st.jump * 0.2 && !glued) return this.go(IN.U | F, 4);
      if (c < 0.72 + st.aggression * 0.1 && !glued) return move(F, 4 + pace * 0.4);
      if (c < 0.80 && d.loadout.head === 'carrot') return this.start(me, d, ['spN']);
      return move(glued ? IN.D : c < 0.9 ? B : B | IN.D, 6 + pace * 0.6);
    }
    // far
    const z = me.reload > 0 ? 0 : (glued ? 1.2 : st.zoning) * (dist > 2.2 ? 1 : 0.4);
    // the other one has nothing to throw right now: go
    if (op.reload > 25 && !glued && dist > 1.6 && this.chance(lerp(0.25, 0.85, lv) * (1.1 - st.zoning * 0.6))) return this.chance(0.45) && dist > 2 ? this.dash(F) : move(F, 8);
    if (c < z * 0.6 && hurt > 0.12) return this.start(me, d, this.zone(w, d, me, dist));
    if (c < 0.02 + st.taunt * 0.4 && dist > 3.6) return this.start(me, d, ['taunt']);
    if (glued) return move(c < 0.5 ? IN.D : 0, 8 + pace);
    if (c < 0.5 + st.aggression * 0.3) return this.chance(0.18 + st.aggression * 0.25) && dist > 2 ? (me.frost > 3500 && this.chance(0.35 * lv) ? this.rushIn(me, F) : this.dash(F)) : move(F, 8 + pace * 0.8);
    if (c < 0.6 + st.jump * 0.35 && dist < 3.2) return this.go(IN.U | F, 4);
    void od;
    return move(c < 0.9 ? 0 : B, 6 + pace);
  }
  private rushIn(me: Fighter, F: number): number { void me; this.queue = ['wait', this.chance(0.5) ? 'stB' : 'crL', 'stH', 'spN']; this.qT = 0; this.hold = 14; this.holdBits = IN.PA; void F; this.route = ['rush']; return IN.PA; }

  // ------------------------------------------------------------------------------------------------ routes

  private ender(d: FighterDef, me: Fighter, juggle = false): Act {
    const rich = me.frost > 3200 && this.chance(this.level * 0.6);
    // what really connects with these parts; the less experienced the more guessing
    let l = this.chance(1.25 * (1 - this.level)) ? (['spF', 'spN', 'spD'] as Slot[]).map((s): [Slot, number] => [s, 1]) : juggle ? knack(d).air : this.dist > 1.25 ? knack(d).tip : knack(d).close;
    l = l.filter(([s]) => d.moves[s] && !(d.moves[s]!.reload && me.reload > 0)); if (!l.length) return 'wait';
    const top = Math.max(...l.map((x) => x[1])), w = l.map((x) => (x[1] / top) ** 4); let c = this.r() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < l.length - 1 && (c -= w[i]) > 0) i++;
    const s = l[i][0]; return rich && d.moves[`${s}+` as Slot] ? (`${s}+` as Slot) : s;
  }
  /** the slow heavy attack: good players keep it for somebody who sits in the guard (from above) or who cannot answer */
  private slow(d: FighterDef, me: Fighter, op: Fighter, s: Seen): Act[] {
    const h = d.moves.fwH?.hits[0], sits = s.state === 'guard' || s.state === 'block' || s.state === 'crouch' || op.state === 'block';
    if (this.chance(1.15 - this.level) || (sits && (h?.level === 'over' || (h?.adv?.[1] ?? -9) >= -5))) return ['fwH'];
    return this.string(d, me);
  }
  private string(d: FighterDef, me: Fighter): Act[] {
    const c = this.r(), e = this.ender(d, me);
    if (this.level < 0.2) return c < 0.6 ? ['stL'] : c < 0.8 ? ['stL', 'stL'] : ['stB'];
    if (this.level < 0.4) return c < 0.5 ? ['stL', 'stL', 'stB'] : ['stB', 'stH'];
    if (c < 0.28) return ['stL', 'stL', 'stB', 'stH', e];
    if (c < 0.52) return ['stB', 'stH', e];
    if (c < 0.72) return ['crL', 'crL', 'stB', 'stH', e];
    if (c < 0.86) return ['stL', 'stB', 'crH', 'jc', 'airL', 'airB', 'airH'];
    return ['stL', 'stL', 'stB', 'throw'];
  }
  private launcher(d: FighterDef, me: Fighter): Act[] { return this.level > 0.35 ? ['crH', 'jc', 'airL', this.chance(0.5) ? 'airL' : 'airB', 'airH', 'dash', this.ender(d, me, true)] : ['crH']; }
  private poke(d: FighterDef, me: Fighter): Act[] {
    const c = this.r(), e = this.ender(d, me), j = d.moves.stL;
    // a long left arm is a spear: annoy people from outside their reach
    if (j && j.reach > 1.28 && this.level > 0.3 && this.dist < j.reach + 0.12 && this.chance(0.45)) return this.dist < (d.moves.stH?.reach ?? 0) + 0.05 ? ['stL', 'stH', e] : this.chance(0.5) ? ['stL', 'stL'] : ['stL'];
    if (c < 0.45) return this.level > 0.3 ? ['stH', e] : ['stH'];
    if (c < 0.6 && me.frost > 3600 && this.level > 0.55) return ['stH', 'rush', 'stB', 'stH', e];
    if (c < 0.75) return ['crB']; if (c < 0.88 || this.chance(this.level * 1.3)) return ['stB', 'stH', e]; return ['fwH'];
  }
  bestRoute(d: FighterDef, me: Fighter, op: Fighter): Act[] {
    const full = me.rage >= RAGE_MAX, near = this.level > 0.5, e = this.ender(d, me);
    if (this.level < 0.3) return ['stH'];
    if (full && near && this.chance(0.8)) { const k = knack(d).rage[0]; if (k.length) return ['stB', ...k[Math.floor(this.r() * k.length)]]; }
    // Critical Mass: two levels spent, unless the third is close
    if (me.rage >= 2000 && me.rage < 2700 && near && d.moves.rage2 && this.chance(0.4)) return ['stB', 'stH', 'rage2'];
    if (me.rage >= 1000 && near && op.hp < 3500) return ['stB', 'stH', 'spN', 'rage1'];
    return this.chance(0.5) ? ['stB', ...this.launcher(d, me)] : ['stB', 'stH', ...(me.frost > 4200 && near ? (['rush', 'stB', 'stH'] as Act[]) : []), e];
  }
  private zone(w: World, d: FighterDef, me: Fighter, dist: number): Act[] {
    if (d.kit && d.hints?.zone) { const z = d.hints.zone.filter((k) => this.can(w, me, d, k)); return [z[Math.floor(this.r() * z.length)] ?? 'wait']; }
    const l = d.loadout, o: Act[] = [];
    if (d.moves.spB) o.push('spB');
    if (l.head === 'laser' || l.head === 'gatling') o.push('spN', 'spN');
    if (l.back === 'fireworks' || l.back === 'sack' || l.back === 'elf') o.push('spD', 'spD');
    if (l.armR === 'bat' || l.armR === 'chicken') o.push('spF'); if (l.armR === 'glove' && dist < 3.8) o.push('spF');
    void me; return [o[Math.floor(this.r() * o.length)] ?? 'spB'];
  }
  private punish(d: FighterDef, me: Fighter, dist: number, left: number): Act[] | null {
    const can = (s: Slot, pad = 0) => { const m = d.moves[s]; return m && !(m.reload && me.reload > 0) && m.hits.length && m.first + pad <= left && dist < m.reach + 0.2; };
    const e = this.ender(d, me), lv = this.level;
    if (me.rage >= RAGE_MAX && lv > 0.3 && can('rage3', 2) && this.chance(0.6)) return ['rage3'];
    if (can('stH', 2) && can('stB') && lv > 0.45) return this.bestRoute(d, me, me);
    if (can('crH', 1) && dist < 1.05) return this.launcher(d, me);
    if (can('stH')) return lv > 0.25 ? ['stH', e] : ['stH'];
    if (can('stB')) return ['stB', 'stH', e];
    if (can('stL')) return ['stL', 'stL', 'stB', 'stH', e];
    if (d.moves.spF?.hits.length && can('spF') && lv > 0.5) return ['spF'];
    if (can('crB')) return ['crB'];
    return null;
  }

  // ------------------------------------------------------------------------------------------------ roster systems

  /** may this special be used now (it exists, nothing to reload, the system allows it) */
  private can(w: World, me: Fighter, d: FighterDef, s: Slot): boolean {
    const m = d.moves[s]; return !!m && !(m.reload && me.reload > 0) && (!m.cost?.frost || me.frost >= m.cost.frost) && kitAllows(w, me, s);
  }
  /** a roster character answers what flies at him with his system */
  private kitReact(w: World, me: Fighter, d: FighterDef): number {
    const p = w.proj.find((q) => q.owner !== me.id && q.hitsLeft > 0 && q.def.kind !== 'static' && Math.abs(q.x - me.x) < 2.2 && Math.sign(me.x - q.x) === Math.sign(q.vx || 0));
    if (!p) return -1;
    if (d.kit === 'klaus' && this.ball.uid !== p.uid && this.can(w, me, d, 'spB')) { this.ball.uid = p.uid; if (this.chance(lerp(0.4, 0.95, this.level))) return this.start(me, d, ['spB']); }
    return -1;
  }
  /** what the hints say, for every roster character; then what only one of them knows. -1 = nothing special to do */
  private kitPlan(w: World, me: Fighter, op: Fighter, d: FighterDef, od: FighterDef, dist: number, F: number, B: number): number {
    const h = d.hints ?? {}, st = this.style, lv = this.level, hurt = me.hp / d.maxHp, safe = op.state !== 'attack' && op.state !== 'rush' && op.state !== 'dashF';
    void od;
    // a free moment from afar: heal (Bernd eats)
    if (h.heal && dist > 2.5 && safe && hurt < 0.8 && (op.reload > 20 || dist > 3.4) && this.can(w, me, d, h.heal) && this.chance(0.05 + 0.25 * lv)) return this.start(me, d, [h.heal]);
    // up close, against somebody who blocks or stands: the command grab
    if (h.close && dist < (d.moves[h.close[0]]?.grab?.range ?? 1) + 0.05 && this.chance(st.throws * 0.3 + (op.state === 'guard' || op.state === 'block' || op.state === 'crouch' ? 0.25 : 0))) {
      const k = h.close.filter((x) => this.can(w, me, d, x)); if (k.length) return this.start(me, d, [k[Math.floor(this.r() * k.length)]]);
    }
    // from the middle: what brings him in
    if (h.approach && dist > 1.5 && dist < 3.4 && this.chance(0.06 + 0.08 * st.special)) {
      const k = h.approach.filter((x) => this.can(w, me, d, x)); if (k.length) return this.start(me, d, [k[Math.floor(this.r() * k.length)]]);
    }
    // a full bar: the level 3 of the roster falls on whoever stands still on the floor
    if (me.rage >= RAGE_MAX && op.y <= 0 && op.state !== 'attack' && op.state !== 'dashF' && dist < 3.6 && this.chance(0.03 + 0.06 * lv)) return this.start(me, d, ['rage3']);
    switch (d.kit) {
      // keep them out: scream or roll away, call the manager when they come
      case 'karen':
        if (dist < 1.35 && this.chance(0.3)) return this.chance(0.45) && safe ? this.start(me, d, ['spN']) : this.go(B | IN.DASH, 2);
        if (dist > 1.5 && dist < 3.2 && this.can(w, me, d, 'spF') && this.chance(0.2)) return this.start(me, d, ['spF']);
        if (dist < 1.2 && op.frost > 2000 && this.chance(0.2)) return this.start(me, d, ['spD']);
        break;
      // the chart decides: high, go in and pump; low, hold and wait
      case 'harry': {
        const price = me.k1 || 1000;
        if (price >= 1250 && dist > 1.4 && dist < 2.6 && this.chance(0.25)) return this.start(me, d, ['spF']);
        if (price < 850 && dist < 2.2 && !safe && this.chance(0.3)) { this.hold = 30 + Math.floor(this.r() * 40); this.holdBits = IN.SP | IN.D; return IN.SP | IN.D; }
        if (price < 950 && dist > 2.4 && this.chance(0.15)) return this.start(me, d, ['spB']);
        break;
      }
      // film a story when nobody is close, lay the ring light where he will walk
      case 'frostine':
        if (dist > 3.4 && safe && me.k1 < 8 && op.state !== 'air' && this.chance(0.12)) return this.start(me, d, [me.frost > 3000 && this.chance(0.4) ? 'spB+' : 'spB']);
        if (dist > 2 && dist < 3.6 && this.can(w, me, d, 'spD') && this.chance(0.12)) return this.start(me, d, ['spD']);
        if (dist > 1.4 && dist < 2.1 && this.chance(0.15)) return this.start(me, d, ['spF']);
        break;
      // salt the floor between them, lag through what they throw
      case 'steve':
        if (dist > 1.6 && dist < 3.4 && !w.haz.some((z) => z.owner === me.id && z.kind === 'brine') && this.chance(0.1)) return this.start(me, d, ['spD']);
        if (dist > 2.2 && w.proj.some((p) => p.owner !== me.id && p.hitsLeft > 0) && this.chance(0.25)) return this.start(me, d, [me.frost > 2500 && this.chance(0.4) ? 'spF+' : 'spF']);
        break;
      // hide eggs between them, wrap up when they come
      case 'bunny':
        if (dist > 1.4 && dist < 3.2 && this.can(w, me, d, 'spD') && safe && this.chance(0.08)) return this.start(me, d, [me.frost > 3000 && this.chance(0.3) ? 'spD+' : 'spD']);
        if (dist < 2.4 && me.k3 === 0 && this.can(w, me, d, 'spB') && (op.state === 'dashF' || op.state === 'walkF' || op.state === 'air') && this.chance(0.15)) return this.start(me, d, ['spB']);
        break;
      // glue down where his long arms reach, get loose when they keep their distance
      case 'klaus':
        if (me.k1 === 0 && dist > 1.1 && dist < 1.9 && safe && this.chance(0.12 + 0.1 * st.zoning)) return this.start(me, d, ['spD']);
        if (me.k1 === 1 && dist > 2.7 && safe && this.chance(0.05)) return this.start(me, d, ['spD']);
        if (me.k1 === 1 && dist < 1.9 && op.y <= 0 && this.chance(0.3)) return this.start(me, d, this.string(d, me));
        if (dist > 1.6 && dist < 3.4 && this.can(w, me, d, 'spF') && this.chance(0.06)) return this.start(me, d, ['spF']);
        break;
      default: break;
    }
    // follow the own projectile in
    if (op.state !== 'block' && w.proj.some((p) => p.owner === me.id && p.def.kind === 'linear' && Math.abs(p.x - me.x) < 2.5 && Math.sign(p.vx) === Math.sign(op.x - me.x)) && dist > 1.2 && this.chance(0.5)) { this.think = 6; this.holdBits = F; return F; }
    return -1;
  }

  // ------------------------------------------------------------------------------------------------ execution

  private bits(me: Fighter, d: FighterDef, a: Act): number {
    const F = fwdBit(me), B = backBit(me);
    if (a === 'jc') return IN.U; if (a === 'rush' || a === 'dash') return IN.DASH | F; if (a === 'wait') return 0;
    if (!d.moves[a] && !a.startsWith('air')) return 0;
    if (a === 'fwH') return IN.RA | F; if (a === 'rage2') return IN.RG | F; if (a === 'spF') return IN.SP | F; if (a === 'spF+') return IN.SP | IN.PA | F; if (a === 'spB') return IN.SP | B; if (a === 'spB+') return IN.SP | IN.PA | B;
    return BITS[a] ?? 0;
  }
  private start(me: Fighter, d: FighterDef, r: Act[]): number {
    // full Rage gauge: every heavy attack that hits may become the finisher (if it is blocked, combo() stops in time)
    const h = r.indexOf('stH');
    if (me.rage >= RAGE_MAX && h >= 0 && this.level > 0.3 && !r.includes('rage3') && this.chance(0.35 + 0.6 * this.level)) { const k = knack(d).rage[this.dist > 1.25 ? 1 : 0]; if (k.length) r = [...r.slice(0, h), ...k[Math.floor(this.r() * k.length)]]; }
    const first = r[0]; this.queue = r.slice(1); this.qT = 0; this.think = 0;
    const b = this.bits(me, d, first); this.hold = 1; this.holdBits = b & 15;
    if (first === 'spB' && this.chance(0.35)) { this.hold = 24 + Math.floor(this.r() * 24); this.holdBits = b; }
    return b;
  }
  private combo(w: World, me: Fighter, op: Fighter, d: FighterDef, F: number): number {
    void F;
    const a = this.queue[0];
    if (!a) return me.state === 'attack' ? 0 : -1;
    if (++this.qT > 60) { this.queue.length = 0; return -1; }
    // was the last hit blocked? stop unless the string is safe enough
    if (me.state === 'attack' && me.contact === 2 && this.seenHit !== w.frame - me.mt) {
      this.seenHit = w.frame - me.mt;
      const n = d.moves[a as Slot], risky = a === 'jc' || a === 'rush' || a === 'rage3' || a === 'rage2' || a === 'rage1' || a === 'crH' || (n?.hits[0]?.adv?.[1] ?? -5) < -9;
      if (risky && this.chance(lerp(0.2, 0.95, this.level))) { this.queue.length = 0; return 0; }
    }
    if (me.state === 'attack' && me.contact === 0 && me.mt > (d.moves[me.slot!]?.last ?? 0) + 2) { this.queue.length = 0; return 0; }
    if (me.reload > 0 && !a.endsWith('+') && d.moves[a as Slot]?.reload && !(me.state === 'attack' && me.slot === a)) { this.queue.shift(); return 0; }
    const started = me.state === 'attack' ? me.mt <= 2 && me.slot?.replace('+', '') === a.replace('+', '') : (a === 'jc' && me.state === 'air') || (a === 'rush' && me.state === 'rush') || (a === 'dash' && me.state === 'dashF');
    if (started) {
      this.queue.shift(); this.qT = 0; return 0;
    }
    if (me.state !== 'attack' && me.state !== 'rush' && me.state !== 'dashF' && me.state !== 'land' && me.state !== 'air' && op.combo === 0) { this.queue.length = 0; return -1; }
    if (a === 'dash' && me.state !== 'idle' && me.state !== 'land' && me.state !== 'walkF') return 0;
    if (a.startsWith('air') && me.y <= 0) { this.queue.length = 0; return -1; }
    // execution errors: late presses for weak players
    if (me.hitstop > 0 && this.qT < lerp(9, 2, this.level)) return 0;
    const b = this.bits(me, d, a); if (!b) { this.queue.shift(); return 0; }
    return this.qT % 4 === 0 || a === 'jc' ? b : b & 15;
  }
  private go(bits: number, n: number): number { this.hold = n - 1; this.holdBits = bits & ~IN.DASH; this.think = 0; return bits; }
  private dash(F: number): number { this.think = 12; this.holdBits = F; return IN.DASH | F; }
  private airborne(me: Fighter, op: Fighter, d: FighterDef, dist: number): number {
    if (me.airUsed) return 0;
    const m: Move | undefined = d.moves.airH;
    // press so late that the blow lands just before the feet do, but not too late
    const g = d.jumpG, land = (me.vy + Math.sqrt(Math.max(0, me.vy * me.vy + 2 * g * me.y))) / g, spare = land - (m?.first ?? 8);
    if (me.vy < 0.02 && spare >= 1 && (spare <= 8 || op.y > 0.3) && dist < (m?.reach ?? 1) + 0.35) {
      this.queue = op.y > 0 ? ['airH'] : this.level > 0.4 ? ['stB', 'stH', this.ender(d, me)] : [];
      this.qT = 0; return this.chance(0.75) ? IN.RA : IN.BA;
    }
    return 0;
  }

  // ------------------------------------------------------------------------------------------------ defence

  private recovery(op: Fighter, od: FighterDef): number {
    if (op.state === 'attack') { const m = od.moves[op.slot!]; return m && op.mt > m.last ? m.total - op.mt : 0; }
    if (op.state === 'land' || op.state === 'parryend' || op.state === 'special') return op.dur - op.t;
    return 0;
  }
  private threat(op: Fighter, od: FighterDef, s: Seen, dist: number): boolean {
    if (op.state === 'attack') { const m = od.moves[op.slot!]; if (!m || op.mt > m.last) return false; return dist < m.reach + 0.6 && (s.state === 'attack' || this.chance(0.5)); }
    if (op.state === 'air' && op.vy < 0.03 && dist < 1.9) return true;
    if (op.state === 'rush' && dist < 2.5) return s.state === 'rush';
    return dist < 1.35 && (op.state === 'dashF' || op.state === 'walkF') && this.chance(0.04 + 0.1 * this.level);
  }
  private guard(me: Fighter, op: Fighter, od: FighterDef, s: Seen, away: number): number {
    // high or low: react if there was time to see it, otherwise stay low against grounded opponents
    const m = s.state === 'attack' && s.slot === op.slot ? od.moves[s.slot!] : null;
    if (op.y > 0.2) this.low = false;
    else if (m?.hits[0]?.level === 'over' && m.first > 14) this.low = !this.chance(lerp(0.25, 0.9, this.level));
    else if (m?.hits[0]?.level === 'low') this.low = this.low || this.chance(lerp(0.3, 0.95, this.level));
    else if (me.t % 24 === 0) this.low = this.chance(0.5 + this.level * 0.3);
    if (me.state !== 'block' && this.level > 0.35 && me.frost > 1500 && this.style.parry * this.level * 0.09 > this.r() && op.state === 'attack') { this.hold = PARRY.min; this.holdBits = IN.PA; return IN.PA; }
    return this.low ? away | IN.D : away;
  }
}
void FROST;
