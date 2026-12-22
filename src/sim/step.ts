// The fight, one tick at a time. Deterministic: same state + same inputs = same result on every machine.
import { BODY,
  AIR_HIT, BUFFER, BUFFER_CANCEL, BUFFER_WAKE, COUNTER, DEFAULT_FX, DEFAULT_SFX, DOUBLE_TAP, DOWN, FROST, FROST_MAX, GUARD, JUG,
  LAND, LIGHT_STARTER, MASS, MAX_SEP, PARRY, PARRY_SCALE, PREJUMP, PUNISH, PUSH, PUSH_FRAMES, RAGE, RAGE_AT, RAGE_MAX, RUSH, RUSH_SCALE,
  SCALING, SNOW, STOP, THROW,
} from './consts.ts';
import { CINES } from './cines.ts';
import { CRIT, CRIT_AVALANCHE } from './moves/critmass.ts';
import { IN } from './types.ts';
import type { Box, Btn, Fighter, FighterDef, GameEvent, HitDef, Move, On, ProjDef, Projectile, Slot, SnowKind, StateId, World } from './types.ts';
import { hitTraits, projTraits, randomGift, tickTraits } from './traits.ts';
import { bareAt, bigMove, FOEHN, heatUp, KIND, meltRate, slip, snowAmount, snowKind, tickThaw, windable } from './thaw.ts';
import { isGlued, kitAfterHit, kitAllows, kitBreak, kitCounter, kitDmg, kitPush, kitReach, kitShield, kitSlop, kitSlot, kitSpeed, kitThrow, throwable } from './kits.ts';

// indices into Fighter.age / dirs
export const I = { LA: 0, RA: 1, BA: 2, SP: 3, TH: 4, IM: 5, PA: 6, RG: 7, DASH: 8, TAUNT: 9 } as const;
const BIT: Record<Btn, number> = { LA: IN.LA, RA: IN.RA, BA: IN.BA, SP: IN.SP, TH: IN.TH, IM: IN.IM, PA: IN.PA, RG: IN.RG, DASH: IN.DASH, TAUNT: IN.TAUNT };

export function rand(w: World): number {
  let s = w.rng | 0;
  s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
  w.rng = s >>> 0;
  return w.rng / 4294967296;
}
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** a stolen nose: no frost comes back until it is picked up again. Frames of being glued after stepping into a puddle */
export const NOSE_GONE = 90000, GLUE_STEP = 60;
const emit = (w: World, e: GameEvent) => { w.events.push(e); };
export const other = (w: World, f: Fighter) => w.f[(1 - f.id) as 0 | 1];
export const defOf = (w: World, f: Fighter) => w.defs[f.id];
export const moveOf = (w: World, f: Fighter): Move | null => (f.slot ? w.defs[f.id].moves[f.slot] ?? null : null);

const NEUTRAL: ReadonlySet<StateId> = new Set<StateId>(['idle', 'walkF', 'walkB', 'crouch', 'guard']);
const COMBO: ReadonlySet<StateId> = new Set<StateId>(['hit', 'airhit', 'crumple', 'wallsplat', 'dizzy', 'thrown', 'cine']);
export const inNeutral = (f: Fighter) => NEUTRAL.has(f.state);
export const inCombo = (f: Fighter) => COMBO.has(f.state);
export const grounded = (f: Fighter) => f.y <= 0;

export function setState(f: Fighter, s: StateId, dur = 0) { f.state = s; f.t = 0; f.dur = dur; if (s !== 'attack') { f.slot = null; f.mt = 0; } }

// ------------------------------------------------------------------------------------------------ input

function readInput(f: Fighter, raw: number, frozen: boolean) {
  if ((raw & 3) === 3) raw &= ~3;
  if ((raw & 12) === 12) raw &= ~IN.D;
  f.prev = f.cur; f.cur = raw;
  const pressed = raw & ~f.prev, dir = raw & 15;
  for (let i = 0; i < 10; i++) {
    const bit = 16 << i;
    if (pressed & bit) { f.age[i] = 0; f.dirs[i] = dir; }
    else {
      if (f.age[i] < 99 && !frozen) f.age[i]++;
      // a direction that arrives up to two frames after the button still counts
      if (f.age[i] <= 2 && dir && !(f.dirs[i] & 11)) f.dirs[i] |= dir;
    }
  }
  const h = raw & 3, ph = f.prev & 3;
  if (h && h !== ph) {
    if (f.tapDir === h && f.tapAge <= DOUBLE_TAP) { f.age[I.DASH] = 0; f.dirs[I.DASH] = dir; f.tapDir = 0; f.tapAge = 99; }
    else { f.tapDir = h; f.tapAge = 0; }
  } else if (f.tapAge < 99) f.tapAge++;
}
const held = (f: Fighter, bit: number) => (f.cur & bit) !== 0;
export const fwdBit = (f: Fighter) => (f.facing === 1 ? IN.R : IN.L);
export const backBit = (f: Fighter) => (f.facing === 1 ? IN.L : IN.R);
const use = (f: Fighter, i: number) => { f.age[i] = 99; };

/** wants to block: holds away from the opponent */
export function holdsBack(w: World, f: Fighter): boolean {
  const o = other(w, f);
  const side = o.x === f.x ? f.facing : o.x > f.x ? 1 : -1;
  return held(f, side === 1 ? IN.L : IN.R);
}

// ------------------------------------------------------------------------------------------------ resources

export function spendFrost(w: World, f: Fighter, n: number): boolean {
  if (w.opts.training && f.burnout === 0) { f.frostWait = FROST.regenWait; return true; }
  if (f.burnout > 0 || f.frost <= 0) return false;
  f.frost -= n * defOf(w, f).mods.frostCost;
  f.frostWait = FROST.regenWait;
  if (f.frost <= 0) burnout(w, f);
  return true;
}
function burnout(w: World, f: Fighter) {
  f.frost = 0;
  if (f.burnout === 0) { f.burnout = 1; emit(w, { e: 'state', who: f.id, s: 'burnout', x: f.x, y: f.y + 1 }); }
}
export function addRage(w: World, f: Fighter, n: number) {
  f.rage = clamp(f.rage + n * defOf(w, f).mods.rageGain, 0, RAGE_MAX);
}
export function addFrost(f: Fighter, n: number) { f.frost = clamp(f.frost + n, 0, FROST_MAX); }
export function heal(w: World, f: Fighter, n: number, over = 1) { f.hp = clamp(f.hp + n, 0, Math.max(f.hp, defOf(w, f).maxHp * over)); }

/** h: the hit that knocked the snow off (decides the kind of snow, see src/sim/thaw.ts) */
export function loseSnow(w: World, f: Fighter, dmg: number, h: HitDef | null = null) {
  if (w.opts.noPiles) return;
  f.loose += dmg * SNOW.share * defOf(w, f).mods.pile;
  if (f.loose >= SNOW.minPile) { dropPile(w, f, f.loose, h); f.loose = 0; }
}
function dropPile(w: World, f: Fighter, amt: number, h: HitDef | null = null) {
  // the snow flies on in the direction of the blow, behind the one who was hit
  const x = clamp(f.x - f.facing * (0.75 + rand(w) * 1.5), -w.opts.wall + 0.25, w.opts.wall - 0.25);
  const kind = snowKind(w, x, h);
  addPile(w, x, snowAmount(kind, amt, h), f.id, f.x, f.y + 1, kind);
}
export function addPile(w: World, x: number, amt: number, owner: 0 | 1, fromX: number, fromY: number, kind?: SnowKind) {
  if (w.opts.noPiles) return;
  // on grass the snow is gone before it lands
  if (bareAt(w, x)) { emit(w, { e: 'snow', what: 'grass', who: owner, x, y: 0.2, v: amt }); return; }
  const k = kind ?? snowKind(w, x, null);
  for (const p of w.piles) if (p.owner === owner && p.kind === k && Math.abs(p.x - x) < 0.35 && p.amt < 900) { p.amt += amt; p.t = Math.min(p.t, SNOW.fly); p.m = Math.min(p.m, SNOW.fly); emit(w, { e: 'pile', x: p.x, fromX, fromY, amt: p.amt, uid: p.uid }); return; }
  const uid = ++w.uid;
  w.piles.push({ uid, x, amt, owner, t: 0, kind: k, m: 0 });
  if (w.piles.length > SNOW.max) w.piles.shift();
  emit(w, { e: 'pile', x, fromX, fromY, amt, uid });
}

// ------------------------------------------------------------------------------------------------ movement

/** moves a fighter and returns the distance that a wall took away */
function moveX(w: World, f: Fighter, dx: number): number {
  const want = f.x + dx, lim = w.opts.wall - defOf(w, f).half * 0.6;
  f.x = clamp(want, -lim, lim);
  return want - f.x;
}
function massSpeed(w: World, f: Fighter): number {
  const m = clamp(f.hp / defOf(w, f).maxHp, 0, 1);
  return (MASS.speedLow + (MASS.speedHigh - MASS.speedLow) * m) * (f.slow > 0 ? 0.72 : 1) * (1 + f.phase * 0.12) * (defOf(w, f).kit ? kitSpeed(w, f) : 1);
}
function startPush(f: Fighter, dist: number, dir: 1 | -1, n = PUSH_FRAMES) { f.pushD = dist * dir; f.pushN = n; f.pushK = 0; }
function tickPush(w: World, f: Fighter) {
  if (f.pushN <= 0 || f.pushK >= f.pushN) return;
  const n = f.pushN, k = f.pushK++;
  const dx = ((f.pushD * 2 * (n - k)) / (n * (n + 1))) * slip(w, f, 'push');
  const rest = moveX(w, f, dx);
  // in the corner the attacker is pushed back instead
  if (rest !== 0 && f.pushBy !== -1) {
    const o = w.f[f.pushBy as 0 | 1];
    if (grounded(o) && o.state !== 'throwing' && o.state !== 'cine') moveX(w, o, -rest);
  }
}

// ------------------------------------------------------------------------------------------------ starting actions

export function beginMove(w: World, f: Fighter, slot: Slot, o: { od?: boolean; free?: boolean } = {}): boolean {
  const d = defOf(w, f);
  const mv = d.moves[slot];
  if (!mv) return false;
  if (d.kit && !kitAllows(w, f, slot)) return false;
  const c = mv.cost;
  if (c && !o.free) {
    if (c.rage) { if (!w.opts.training && f.rage < c.rage) return false; if (!w.opts.training) f.rage -= c.rage; }
    if (c.frost && !(slot === 'impact' && d.mods.impactFree > 0 && f.burnout === 0)) { if (!spendFrost(w, f, c.frost)) return false; }
    if (c.hp) f.hp = Math.max(1, f.hp - c.hp);
  }
  f.state = 'attack'; f.t = 0; f.dur = mv.total; f.slot = slot; f.mt = 1; f.done = 0; f.contact = 0; f.contactAt = 0; f.charge = 0; f.loops = 0;
  f.overdrive = !!o.od; f.armor = mv.armor ? mv.armor[2] + (d.mods.impactFree > 1 && slot === 'impact' ? 1 : 0) : 0;
  f.crouch = mv.stance === 'crouch';
  if (mv.reload) f.reload = f.reloadOf = mv.reload;
  if (grounded(f) && mv.stance !== 'air') { const op = other(w, f); if (op.x !== f.x) f.facing = op.x > f.x ? 1 : -1; f.vx = 0; }
  if (mv.flash) { w.freeze = mv.flash; w.freezeBy = f.id; f.stats.supers++; emit(w, { e: 'flash', who: f.id, level: slot === 'rage3' ? 3 : slot === 'rage2' ? 2 : 1, move: mv.id }); bigMove(w); }
  if (slot === 'impact') { f.stats.impacts++; bigMove(w); }
  if (slot === 'spN' || slot === 'spF' || slot === 'spD') addRage(w, f, RAGE.whiffSpecial);
  moveFrame(w, f, mv);
  return true;
}

/** what a press of SP / RA / BA / LA means, depending on the direction that was held */
function slotFor(f: Fighter, i: number): Slot {
  const dir = f.dirs[i], down = (dir & IN.D) !== 0, fwd = (dir & fwdBit(f)) !== 0, back = (dir & backBit(f)) !== 0;
  switch (i) {
    case I.SP: return down ? 'spD' : fwd ? 'spF' : back ? 'spB' : 'spN';
    case I.RA: return down ? 'crH' : fwd ? 'fwH' : 'stH';
    case I.BA: return down ? 'crB' : 'stB';
    default: return down ? 'crL' : 'stL';
  }
}
function startSpecial(w: World, f: Fighter): boolean {
  const d = defOf(w, f);
  let s = slotFor(f, I.SP);
  if (s === 'spN' && f.noseless > 0) s = 'spB';
  // reported: no specials for a while
  if (f.mute > 0) { if (f.age[I.SP] === 0) emit(w, { e: 'state', who: f.id, s: 'empty', x: f.x, y: f.y + 1 }); return false; }
  if (d.kit) s = kitSlot(w, f, s);
  const od = held(f, IN.PA) || f.age[I.PA] <= 2;
  const plus = `${s}+` as Slot;
  if (od && d.moves[plus] && f.burnout === 0 && f.frost > 0) { if (beginMove(w, f, plus, { od: true })) { use(f, I.SP); use(f, I.PA); return true; } }
  // nothing left to throw: the next snowball has to be made first
  if (f.reload > 0 && d.moves[s]?.reload) { if (f.age[I.SP] === 0) emit(w, { e: 'state', who: f.id, s: 'empty', x: f.x, y: f.y + 1 }); return false; }
  if (beginMove(w, f, s)) { use(f, I.SP); return true; }
  return false;
}
/** down + Rage: level 1, forward + Rage: level 2 (Critical Mass), Rage alone: the biggest one the gauge pays for */
function startRage(w: World, f: Fighter): boolean {
  const d = defOf(w, f), down = (f.dirs[I.RG] & IN.D) !== 0, fwd = (f.dirs[I.RG] & fwdBit(f)) !== 0, full = f.rage >= RAGE_MAX || w.opts.training, two = f.rage >= CRIT.cost;
  if (f.mute > 0) return false;
  if (fwd && !down && d.moves.rage2 && beginMove(w, f, 'rage2')) { use(f, I.RG); return true; }
  if (full && !down && d.moves.rage3 && beginMove(w, f, 'rage3')) { use(f, I.RG); return true; }
  if (two && !down && !fwd && d.moves.rage2 && beginMove(w, f, 'rage2')) { use(f, I.RG); return true; }
  if (d.moves.rage1 && beginMove(w, f, 'rage1')) { use(f, I.RG); return true; }
  return false;
}
export function startRush(w: World, f: Fighter, cost: number): boolean {
  if (f.burnout > 0 || f.frost <= 0) return false;
  if (!spendFrost(w, f, cost)) return false;
  setState(f, 'rush', RUSH.dur);
  const op = other(w, f); if (op.x !== f.x) f.facing = op.x > f.x ? 1 : -1;
  use(f, I.DASH);
  emit(w, { e: 'state', who: f.id, s: 'rush', x: f.x, y: f.y + 0.8 });
  return true;
}

/** ground actions out of a neutral state. Returns true if something was started. */
function act(w: World, f: Fighter, buf: number): boolean {
  const d = defOf(w, f), glued = isGlued(w, f);
  if (f.age[I.RG] <= buf && startRage(w, f)) return true;
  if (f.age[I.SP] <= buf && startSpecial(w, f)) return true;
  if (f.age[I.IM] <= buf && f.burnout === 0 && f.frost > 0 && beginMove(w, f, 'impact')) { use(f, I.IM); return true; }
  if (f.age[I.TH] <= buf && beginMove(w, f, 'throw')) { use(f, I.TH); return true; }
  for (const i of [I.RA, I.BA, I.LA]) if (f.age[i] <= buf && beginMove(w, f, slotFor(f, i))) { use(f, i); return true; }
  if (f.age[I.PA] <= buf && f.burnout === 0 && f.frost > 0) {
    use(f, I.PA); setState(f, 'parry'); f.crouch = false; f.frost = Math.max(1, f.frost - (w.opts.training ? 0 : FROST.parryStart * d.mods.frostCost)); f.frostWait = FROST.regenWait;
    return true;
  }
  if (f.age[I.DASH] <= buf && !glued) {
    const back = (f.dirs[I.DASH] & backBit(f)) !== 0;
    use(f, I.DASH);
    setState(f, back ? 'dashB' : 'dashF', back ? d.dashB.dur : d.dashF.dur);
    f.crouch = false; f.armor = !back && d.dashF.armor ? d.dashF.armor : 0;
    emit(w, { e: 'state', who: f.id, s: back ? 'dashB' : 'dashF', x: f.x, y: 0 });
    return true;
  }
  if (f.age[I.TAUNT] <= buf && d.moves.taunt && beginMove(w, f, 'taunt')) { use(f, I.TAUNT); f.stats.taunts++; emit(w, { e: 'taunt', who: f.id }); return true; }
  if (held(f, IN.U) && !glued) { setState(f, 'prejump', PREJUMP); f.crouch = false; f.jumpDir = jumpDir(f); return true; }
  return false;
}
const jumpDir = (f: Fighter) => (held(f, IN.R) ? 1 : held(f, IN.L) ? -1 : 0);

function threatened(w: World, f: Fighter): boolean {
  const o = other(w, f), mv = moveOf(w, o);
  const dist = Math.abs(o.x - f.x);
  if (o.state === 'attack' && mv && mv.hits.length && o.mt <= mv.last && dist < mv.reach + 0.75) return true;
  for (const p of w.proj) if (p.owner !== f.id && !p.dead && Math.abs(p.x - f.x) < 1.1 && (p.vx === 0 || Math.sign(p.vx) === Math.sign(f.x - p.x))) return true;
  return false;
}

function neutral(w: World, f: Fighter, buf: number) {
  const o = other(w, f), d = defOf(w, f);
  if (o.x !== f.x && grounded(f)) f.facing = o.x > f.x ? 1 : -1;
  if (w.phase === 'fight' && act(w, f, buf)) return;
  const st = (s: StateId) => { if (f.state !== s) setState(f, s); };
  f.crouch = held(f, IN.D);
  const back = held(f, backBit(f)), fwd = held(f, fwdBit(f));
  if (back && threatened(w, f) && w.phase === 'fight') { st('guard'); return; }
  if (f.crouch) { st('crouch'); return; }
  if ((back || fwd) && !isGlued(w, f) && w.phase === 'fight') {
    st(fwd ? 'walkF' : 'walkB');
    const ramp = f.t === 0 ? 0.6 : 1;
    moveX(w, f, (fwd ? d.walkF : -d.walkB) * f.facing * massSpeed(w, f) * d.mods.walk * ramp);
    return;
  }
  st('idle');
}

// ------------------------------------------------------------------------------------------------ moves

const ok = (on: On | undefined, f: Fighter) => on === 'always' || (on === 'contact' && f.contact > 0) || (on === 'hit' && f.contact === 1);

/** cancel the current move into the next one. Called at the start of a tick, i.e. right after hit-stop. */
function tryCancel(w: World, f: Fighter, mv: Move): boolean {
  const c = mv.cancel;
  // a special that was pressed a moment before the direction: correct it
  if (f.mt <= 3 && f.contact === 0 && !mv.flash && mv.stance !== 'air') {
    const i = mv.slot.startsWith('sp') ? I.SP : mv.slot === 'stH' || mv.slot === 'fwH' ? I.RA : -1;
    if (i >= 0 && f.prev !== f.cur && (f.cur & 15) && held(f, 16 << i)) {
      f.dirs[i] = f.cur & 15;
      const s = slotFor(f, i), cur = mv.slot.replace('+', '');
      if (s !== cur && s !== 'spN' && s !== 'stH' && (cur === 'spN' || cur === 'stH')) {
        const n = (f.overdrive ? `${s}+` : s) as Slot;
        if (defOf(w, f).moves[n]) return beginMove(w, f, n, { od: f.overdrive, free: f.overdrive });
      }
    }
  }
  if (!c || f.contact === 0 && c.chainOn !== 'always' && c.special !== 'always') return false;
  if (f.mt > (c.until ?? mv.last + 8)) return false;
  const buf = BUFFER_CANCEL;
  if (ok(c.super, f) && f.age[I.RG] <= buf && startRage(w, f)) return true;
  if (ok(c.special, f) && f.age[I.SP] <= buf && startSpecial(w, f)) return true;
  if (ok(c.special, f) && f.age[I.IM] <= buf && f.burnout === 0 && f.frost > 0 && beginMove(w, f, 'impact')) { use(f, I.IM); return true; }
  if (ok(c.jump, f) && held(f, IN.U)) {
    // follow the launched opponent into the air
    const o = other(w, f);
    setState(f, 'air'); f.y = 0.02; f.airUsed = 0; f.airJumps = 0; f.airCombo = true; f.crouch = false;
    f.vy = 0.178; f.g = 0.0088; f.vx = clamp((o.x - f.facing * 0.72 - f.x) / 14, -0.09, 0.09); f.jumpDir = f.facing;
    emit(w, { e: 'state', who: f.id, s: 'jump', x: f.x, y: 0 });
    return true;
  }
  if (ok(c.rush, f) && f.age[I.DASH] <= buf && !(f.dirs[I.DASH] & backBit(f)) && !isGlued(w, f) && startRush(w, f, FROST.rushCancel)) { other(w, f).comboRush = true; return true; }
  if (c.chain && ok(c.chainOn ?? 'contact', f)) {
    for (const i of [I.RA, I.BA, I.LA]) {
      if (f.age[i] > buf) continue;
      let s: Slot = slotFor(f, i);
      if (mv.stance === 'air') s = i === I.RA ? 'airH' : i === I.BA ? 'airB' : 'airL';
      // target combo: same button again
      if (i === I.RA) { for (const follow of ['stH2', 'stH3', 'x1', 'x2'] as Slot[]) if (c.chain.includes(follow)) { s = follow; break; } }
      if (c.chain.includes(s) && beginMove(w, f, s)) { use(f, i); return true; }
    }
  }
  return false;
}

/** everything a move does on frame f.mt */
function moveFrame(w: World, f: Fighter, mv: Move) {
  const d = defOf(w, f), m = f.mt;
  if (mv.motion) for (const [a, b, dist] of mv.motion) if (m >= a && m <= b) {
    // do not slide through the opponent while hitting
    const o = other(w, f), gap = Math.abs(o.x - f.x) - bodies(d, defOf(w, o));
    let dx = dist / (b - a + 1);
    if (dx > 0 && !mv.script?.includes('pass') && grounded(o) && (o.x - f.x) * f.facing > 0) dx = Math.min(dx, Math.max(gap, 0) + 0.02);
    moveX(w, f, dx * f.facing);
  }
  if (mv.jump && m === mv.jump.f) { f.vy = mv.jump.vy; f.vx = mv.jump.vx * f.facing; f.g = mv.jump.g ?? 0.011; f.y = Math.max(f.y, 0.01); f.jumpDir = f.facing; }
  if (mv.cues) for (const c of mv.cues) if (c.f === m) emit(w, { e: 'cue', who: f.id, cue: c, x: f.x + (c.x ?? 0) * f.facing, y: f.y + (c.y ?? 1), dir: f.facing });
  if (mv.proj) for (const [at, def] of mv.proj) if (at === m) {
    let pd = def === 'random' ? randomGift(w, f) : def, lvl: number | undefined;
    if (pd.alt) { pd = pd.alt[Math.min(pd.alt.length - 1, chargeLevel(w, f))]; lvl = 0; }
    if (pd.atFoe) { const o = other(w, f), lim = w.opts.wall - 0.4; spawnProj(w, f, pd, 0, clamp(o.x + pd.x * f.facing, -lim, lim), pd.y, lvl); }
    else spawnProj(w, f, pd, 0, undefined, undefined, lvl);
  }
  if (mv.script === 'lift' && m === 1) f.throwInv = 8;
}

export function spawnProj(w: World, f: Fighter, pd: ProjDef, i = 0, x?: number, y?: number, level?: number) {
  const lvl = level ?? (f.slot && moveOf(w, f)?.charge ? chargeLevel(w, f) : 0);
  // packing snow makes the next thing that flies bigger and harder
  const pk = f.packed > 0 && pd.hit.dmg > 0 && pd.kind !== 'held' && pd.kind !== 'beam' ? 1 : 0; if (pk) f.packed = 0;
  const sc = (pd.scale ?? 1) * (1 + lvl * 0.45) * (pk ? KIND.pack.scale : 1);
  const uid = ++w.uid;
  const px = x ?? f.x + pd.x * f.facing, py = y ?? f.y + pd.y + i * 0.38;
  w.proj.push({
    uid, owner: f.id, def: pd, x: px, y: py, vx: pd.vx * f.facing * (1 - lvl * 0.12), vy: (pd.vy ?? 0) + i * 0.012, dir: f.facing,
    t: 0, hp: (pd.hp ?? 1) + lvl, hitsLeft: pd.hits ?? 1, gap: 0, stop: 0, scale: sc, over: false, dead: false, armed: !pd.arm, bounces: pd.bounce ?? 0, v: lvl, ...(pk ? { pk } : {}),
  });
  emit(w, { e: 'proj', what: 'spawn', uid, id: pd.id, x: px, y: py, by: f.id });
}
export function chargeLevel(w: World, f: Fighter): number {
  const c = moveOf(w, f)?.charge; if (!c) return 0;
  let l = 0; for (let i = 0; i < c.levels.length; i++) if (f.charge >= c.levels[i]) l = i;
  return l;
}

function tickAttack(w: World, f: Fighter) {
  const mv = moveOf(w, f);
  if (!mv) { setState(f, 'idle'); return; }
  if (tryCancel(w, f, mv)) return;
  const air = f.y > 0 || f.vy > 0;
  // hold to charge
  if (mv.charge && f.mt === mv.charge.at && f.charge < mv.charge.max && held(f, BIT[mv.charge.btn])) { f.charge++; if (air) physics(w, f); return; }
  if (mv.loop && f.mt === mv.loop.to && f.loops < mv.loop.n && held(f, BIT[mv.loop.btn])) {
    f.loops++; f.mt = mv.loop.from; let keep = 0;
    mv.hits.forEach((h, i) => { if (!(h.from >= mv.loop!.from && h.to <= mv.loop!.to)) keep |= f.done & (1 << i); });
    f.done = keep;
  } else f.mt++;
  if (f.mt > mv.total + (defOf(w, f).kit ? kitSlop(w, f) : 0)) {
    f.rushBonus = false;
    if (air) { setState(f, 'air'); f.airUsed = 9; physics(w, f); return; }
    setState(f, mv.stance === 'crouch' && held(f, IN.D) ? 'crouch' : 'idle');
    neutral(w, f, BUFFER);
    return;
  }
  moveFrame(w, f, mv);
  if (f.state === 'attack' && (f.y > 0 || f.vy > 0)) physics(w, f);
}

/** gravity and landing for everybody in the air */
function physics(w: World, f: Fighter) {
  f.vy -= f.g; f.y += f.vy; moveX(w, f, f.vx);
  if (f.y <= 0 && f.vy < 0) {
    f.y = 0; f.vy = 0; f.vx = 0; f.airCombo = false;
    const mv = moveOf(w, f);
    const rec = f.state === 'attack' && mv ? mv.landing ?? LAND : LAND;
    // cancelled attack slots keep their slot for counter-hit checks on heavy landing recovery
    setState(f, 'land', rec); f.g1 = f.g1; f.rushBonus = false; f.crouch = false;
    emit(w, { e: 'state', who: f.id, s: 'land', x: f.x, y: 0 });
  }
}

// ------------------------------------------------------------------------------------------------ per-fighter tick

function tickFighter(w: World, f: Fighter) {
  if (f.throwInv > 0) f.throwInv--;
  if (f.strikeInv > 0) f.strikeInv--;
  if (f.projInv > 0) f.projInv--;
  const d = defOf(w, f), o = other(w, f);
  f.t++;
  tickPush(w, f);
  if (d.kit && kitBreak(w, f)) return;
  switch (f.state) {
    case 'idle': case 'walkF': case 'walkB': case 'crouch': case 'guard': neutral(w, f, f.wake > 0 ? BUFFER_WAKE : BUFFER); break;
    case 'prejump':
      if (jumpDir(f)) f.jumpDir = jumpDir(f);
      if (f.t >= PREJUMP) {
        setState(f, 'air'); f.y = 0.001; f.vy = d.jumpV * d.mods.jump; f.g = d.jumpG; f.vx = f.jumpDir * d.jumpX * massSpeed(w, f);
        f.airUsed = 0; f.airJumps = d.airJumps; f.airCombo = false;
        emit(w, { e: 'state', who: f.id, s: 'jump', x: f.x, y: 0 });
        physics(w, f);
      }
      break;
    case 'air': {
      if (f.airUsed === 0 && w.phase === 'fight') {
        const buf = BUFFER;
        if (f.age[I.SP] <= buf && d.moves.spA && (f.dirs[I.SP] & IN.D || !d.moves.spB)) { f.airUsed = 9; use(f, I.SP); beginMove(w, f, 'spA'); return; }
        for (const [i, s] of [[I.RA, 'airH'], [I.BA, 'airB'], [I.LA, 'airL']] as [number, Slot][]) if (f.age[i] <= buf && d.moves[s]) { f.airUsed = 1; use(f, i); beginMove(w, f, s); physics(w, f); return; }
      }
      if (f.airJumps > 0 && held(f, IN.U) && !(f.prev & IN.U) && f.y > 0.35) {
        f.airJumps--; f.vy = d.jumpV * 0.86 * d.mods.jump; f.vx = jumpDir(f) * d.jumpX; f.airUsed = 0;
        emit(w, { e: 'state', who: f.id, s: 'doublejump', x: f.x, y: f.y });
      }
      physics(w, f);
      break;
    }
    case 'land': if (f.t >= f.dur) { f.state = 'idle'; neutral(w, f, BUFFER); } break;
    case 'dashF': case 'dashB': {
      const s = f.state === 'dashF' ? d.dashF : d.dashB, n = s.dur, k = f.t;
      if (f.t > n) { f.state = 'idle'; f.armor = 0; neutral(w, f, BUFFER); break; }
      const v = (s.dist * 2 * (n - k + 1)) / (n * (n + 1)) * d.mods.dash * slip(w, f, 'dash');
      moveX(w, f, (f.state === 'dashF' ? v : -v) * f.facing * (f.slow > 0 ? 0.75 : 1) * (d.kit ? kitSpeed(w, f) : 1));
      break;
    }
    case 'rush': {
      if (f.t >= RUSH.actFrom) {
        f.rushBonus = true;
        if (f.age[I.SP] <= BUFFER_CANCEL && startSpecial(w, f)) break;
        if (f.age[I.TH] <= BUFFER_CANCEL && beginMove(w, f, 'throw')) { use(f, I.TH); break; }
        let hit = false;
        for (const i of [I.RA, I.BA, I.LA]) if (f.age[i] <= BUFFER_CANCEL && beginMove(w, f, slotFor(f, i))) { use(f, i); hit = true; break; }
        if (hit) break;
        f.rushBonus = false;
        if (f.age[I.RG] <= BUFFER_CANCEL && startRage(w, f)) break;
      }
      if (f.t > f.dur) { f.state = 'idle'; neutral(w, f, BUFFER); break; }
      const gap = Math.abs(o.x - f.x) - bodies(d, defOf(w, o));
      const v = RUSH.speed * (f.t < 13 ? 1 : (f.dur - f.t) / (f.dur - 12));
      moveX(w, f, Math.min(v, Math.max(gap, 0) + 0.01) * f.facing);
      break;
    }
    case 'attack': tickAttack(w, f); break;
    case 'block': {
      if (f.age[I.IM] <= 4 && f.burnout === 0 && f.frost > 0 && d.moves.reversal && f.frost >= 1000) {
        use(f, I.IM); beginMove(w, f, 'reversal'); emit(w, { e: 'state', who: f.id, s: 'reversal', x: f.x, y: 1 }); break;
      }
      f.crouch = held(f, IN.D);
      if (f.t >= f.dur) { f.state = 'idle'; f.throwInv = Math.max(f.throwInv, 2); neutral(w, f, BUFFER_WAKE); }
      break;
    }
    case 'hit': if (f.t >= f.dur) { endCombo(w, f); f.state = 'idle'; f.throwInv = 2; neutral(w, f, BUFFER_WAKE); } break;
    case 'airhit': tickAirHit(w, f); break;
    case 'down':
      if (f.t === 1) f.holdBack = 0;
      if (holdsBack(w, f)) f.holdBack = 1;
      if (f.t >= f.dur) {
        setState(f, 'getup', DOWN.getup + (f.holdBack ? DOWN.backrollExtra : 0)); endCombo(w, f);
        if (f.holdBack) startPush(f, DOWN.backroll, (o.x > f.x ? -1 : 1) as 1 | -1, 16);
        f.pushBy = -1;
        emit(w, { e: 'state', who: f.id, s: 'getup', x: f.x, y: 0, v: f.holdBack });
      }
      break;
    case 'getup': if (f.t >= f.dur) { f.state = 'idle'; f.throwInv = 3; f.wake = 2; if (o.x !== f.x) f.facing = o.x > f.x ? 1 : -1; neutral(w, f, BUFFER_WAKE); } break;
    case 'crumple': case 'wallsplat': if (f.t >= f.dur) { setState(f, 'down', DOWN.soft); f.kd = 'soft'; emit(w, { e: 'state', who: f.id, s: 'down', x: f.x, y: 0 }); } break;
    case 'dizzy':
      if (f.cur & ~f.prev) f.dur -= 2;
      if (f.t >= f.dur) { endCombo(w, f); f.state = 'idle'; neutral(w, f, BUFFER_WAKE); }
      break;
    case 'parry': {
      f.frostWait = FROST.regenWait;
      if (!w.opts.training) f.frost -= FROST.parryHold * d.mods.frostCost;
      if (f.frost <= 0) { burnout(w, f); setState(f, 'parryend', PARRY.recovery); break; }
      if (f.age[I.SP] <= 2) { const od = `${slotFor(f, I.SP)}+` as Slot; if (d.moves[od] && beginMove(w, f, od, { od: true })) { use(f, I.SP); break; } }
      if (f.age[I.TH] <= 2 && beginMove(w, f, 'throw')) { use(f, I.TH); break; }
      if (f.age[I.DASH] <= BUFFER && !(f.dirs[I.DASH] & backBit(f)) && startRush(w, f, FROST.rush)) break;
      if (o.x !== f.x) f.facing = o.x > f.x ? 1 : -1;
      if (f.t >= PARRY.min && !held(f, IN.PA)) setState(f, 'parryend', PARRY.recovery);
      break;
    }
    case 'parryhit': if (f.t >= f.dur) { if (held(f, IN.PA) && f.frost > 0 && f.burnout === 0) { setState(f, 'parry'); f.t = PARRY.perfect + 1; } else { f.state = 'idle'; neutral(w, f, BUFFER_WAKE); } } break;
    case 'parryend': case 'special': if (f.t >= f.dur) { f.state = 'idle'; neutral(w, f, BUFFER); } break;
    case 'throwing': tickThrow(w, f); break;
    // nobody holds this one any more, whatever the reason: fall down
    case 'thrown': if (o.state !== 'throwing') { f.state = 'airhit'; f.t = 0; f.slot = null; f.kd = 'soft'; f.y = Math.max(f.y, 0.02); f.vx = 0; f.vy = 0; f.g = 0.0098; f.juggle = 50; f.effect = ''; } break;
    case 'win': case 'ko': case 'intro': case 'cine': break;
  }
  if (f.wake > 0) f.wake--;
}

function tickAirHit(w: World, f: Fighter) {
  f.vy -= f.g; f.y += f.vy;
  const rest = moveX(w, f, f.vx);
  if (rest !== 0 && f.effect === 'wallbounce' && !(f.bounced & 2) && f.y > 0.15) {
    f.bounced |= 2; f.vx = -Math.sign(f.vx) * 0.05; f.vy = 0.135; f.g = 0.0092; f.effect = ''; f.hitstop = 9;
    emit(w, { e: 'state', who: f.id, s: 'wall', x: f.x, y: f.y + 0.9 });
    return;
  }
  if (f.y <= 0 && f.vy < 0) {
    if (f.effect === 'groundbounce' && !(f.bounced & 1) && w.phase === 'fight') {
      f.bounced |= 1; f.y = 0.01; f.vy = 0.148; f.vx *= 0.35; f.g = 0.0092; f.effect = ''; f.hitstop = 5;
      emit(w, { e: 'state', who: f.id, s: 'bounce', x: f.x, y: 0 });
      return;
    }
    f.y = 0; f.vy = 0; f.vx = 0; f.effect = '';
    if (f.hp <= 0 && !w.opts.training) { setState(f, 'ko'); emit(w, { e: 'state', who: f.id, s: 'down', x: f.x, y: 0, v: 2 }); return; }
    if (f.kd === 'none') { endCombo(w, f); setState(f, 'land', LAND + 1); emit(w, { e: 'state', who: f.id, s: 'land', x: f.x, y: 0 }); return; }
    setState(f, 'down', f.kd === 'hard' ? DOWN.hard : DOWN.soft);
    emit(w, { e: 'state', who: f.id, s: 'down', x: f.x, y: 0, v: f.kd === 'hard' ? 1 : 0 });
  }
}

export function endCombo(w: World, f: Fighter) {
  if (f.combo > 0) {
    const a = other(w, f);
    if (f.combo > a.stats.maxCombo) a.stats.maxCombo = f.combo;
    if (f.comboDmg > a.stats.maxComboDmg) a.stats.maxComboDmg = f.comboDmg;
    if (f.combo > 1) emit(w, { e: 'combo', by: a.id, hits: f.combo, dmg: f.comboDmg });
  }
  if (f.loose > 60 && f.combo > 0) { dropPile(w, f, f.loose); f.loose = 0; }
  f.combo = 0; f.comboDmg = 0; f.comboScale = 0; f.comboRush = false; f.comboLight = false; f.juggle = 0; f.bounced = 0; f.counter = 0; f.perfect = 0; f.kd = 'none'; f.effect = '';
}

// ------------------------------------------------------------------------------------------------ boxes

/** smallest distance between two fighters on the ground: round bodies touch before the hurt boxes do */
const bodies = (a: FighterDef, b: FighterDef) => (a.half + b.half) * BODY;
const SCALE = (d: FighterDef) => ({ sx: d.half / 0.34, sy: d.tall / 1.72 });
const tmp: Box[] = [];
/** hurt boxes relative to the feet (y offset included), facing applied later */
export function hurtBoxes(w: World, f: Fighter): Box[] {
  tmp.length = 0;
  const d = defOf(w, f), { sx, sy } = SCALE(d);
  const add = (b: Box, scaled = true) => { tmp.push(scaled ? [b[0] * sx, b[1] * sy, b[2] * sx, b[3] * sy] : b); };
  switch (f.state) {
    // throwing: a shot that is still in the air must not tear the two apart
    case 'down': case 'getup': case 'cine': case 'thrown': case 'throwing': case 'ko': case 'win': case 'intro': return tmp;
    case 'airhit': add([-0.5, 0.05, 0.5, 1.35]); return tmp;
    case 'air': case 'prejump': if (f.y > 0) { add([-0.33, 0.28, 0.33, 1.6]); return tmp; } break;
  }
  const mv = moveOf(w, f);
  const low = mv?.low && f.mt >= mv.low[0] && f.mt <= mv.low[1] ? mv.low[2] : 0;
  if (f.y > 0) add([-0.34, 0.2, 0.36, 1.6]);
  else if (low) add([-0.4, 0, 0.42, low]);
  else if (f.crouch) add([-0.38, 0, 0.4, 1.12]);
  else { add([-0.37, 0, 0.37, 1.32]); add([-0.2, 1.3, 0.28, 1.72]); }
  if (mv?.hurt) for (const [a, b, box] of mv.hurt) if (f.mt >= a && f.mt <= b) add(box, false);
  return tmp;
}
interface Hit { hit: HitDef; i: number; x: number; y: number }
const overlap = (ax0: number, ay0: number, ax1: number, ay1: number, bx0: number, by0: number, bx1: number, by1: number) => ax0 < bx1 && bx0 < ax1 && ay0 < by1 && by0 < ay1;

export function isInvincible(w: World, f: Fighter, kind: 'strike' | 'throw' | 'proj', fromAir: boolean): boolean {
  if (kind === 'strike' && f.strikeInv > 0) return true;
  if (kind === 'proj' && (f.projInv > 0 || f.strikeInv > 0)) return true;
  if (kind === 'throw' && f.throwInv > 0) return true;
  if (f.state === 'dashB' && kind === 'throw' && f.t <= defOf(w, f).dashB.inv) return true;
  const mv = moveOf(w, f);
  if (mv?.inv) for (const [a, b, k] of mv.inv) if (f.mt >= a && f.mt <= b && (k === 'all' || k === kind || (k === 'air' && kind === 'strike' && fromAir))) return true;
  return false;
}

function findHit(w: World, a: Fighter, d: Fighter): Hit | null {
  if (a.state !== 'attack' || a.hitstop > 0) return null;
  const mv = moveOf(w, a); if (!mv || !mv.hits.length) return null;
  if (isInvincible(w, d, 'strike', a.y > 0)) return null;
  let hb: Box[] | null = null;
  for (let i = 0; i < mv.hits.length; i++) {
    const h = mv.hits[i];
    if (a.mt < h.from || a.mt > h.to || a.done & (1 << i)) continue;
    if (d.state === 'airhit') {
      const lim = (h.jug ?? JUG[h.str])[2] + (a.overdrive ? 1 : 0) + (a.airCombo && a.y > 0 ? 3 : 0);
      if (d.juggle > lim || d.t < 1) continue;
    }
    if (h.only === 'air' && d.y <= 0) continue;
    if (h.only === 'ground' && d.y > 0) continue;
    hb ??= hurtBoxes(w, d).slice();
    const boxes = (typeof h.box[0] === 'number' ? [h.box] : h.box) as Box[];
    const rx = defOf(w, a).kit ? kitReach(w, a) : 0;
    for (const b of boxes) {
      const far = b[2] + (b[2] > 0.4 ? rx : 0), x0 = a.x + (a.facing === 1 ? b[0] : -far), x1 = a.x + (a.facing === 1 ? far : -b[0]), y0 = a.y + b[1], y1 = a.y + b[3];
      for (const q of hb) {
        const qx0 = d.x + (d.facing === 1 ? q[0] : -q[2]), qx1 = d.x + (d.facing === 1 ? q[2] : -q[0]), qy0 = d.y + q[1], qy1 = d.y + q[3];
        if (overlap(x0, y0, x1, y1, qx0, qy0, qx1, qy1)) {
          const cx = (Math.max(x0, qx0) + Math.min(x1, qx1)) / 2, cy = (Math.max(y0, qy0) + Math.min(y1, qy1)) / 2;
          return { hit: h, i, x: cx + (d.x - cx) * 0.25, y: cy };
        }
      }
    }
  }
  return null;
}

// ------------------------------------------------------------------------------------------------ hits

/** Is the defender able to block this hit right now? */
function blocks(w: World, d: Fighter, level: Level, anySide: boolean): boolean {
  if (d.y > 0) return false;
  if (!(NEUTRAL.has(d.state) || d.state === 'block')) return false;
  if (defOf(w, d).traits.includes('passive') && d.state !== 'block' && !holdsBack(w, d)) return false;
  if (!holdsBack(w, d) && !(anySide && d.cur & 3)) return false;
  const low = held(d, IN.D);
  return level === 'low' ? low : level === 'over' ? !low : true;
}
type Level = HitDef['level'];

interface Ctx { proj?: Projectile; total: number; from: number; first: boolean; rush: boolean; move: string; air: boolean }

/** returns what happened: 1 hit, 2 blocked, 3 parried, 4 absorbed by armour, 0 nothing */
function applyHit(w: World, a: Fighter, d: Fighter, h0: HitDef, hx: number, hy: number, c: Ctx): 0 | 1 | 2 | 3 | 4 {
  const dd = defOf(w, d), ad = defOf(w, a);
  const dir = (c.proj ? (c.proj.vx !== 0 ? (c.proj.vx > 0 ? 1 : -1) : d.x >= c.proj.x ? 1 : -1) : d.x === a.x ? a.facing : d.x > a.x ? 1 : -1) as 1 | -1;
  const dmv = moveOf(w, d), dmvAt = d.mt;

  // --- parry
  if (d.state === 'parry' || (d.state === 'parryhit' && held(d, IN.PA))) {
    if (!h0.unblockable) {
      const perfect = d.state === 'parry' && d.t <= PARRY.perfect;
      emit(w, { e: 'parry', who: d.id, x: d.x + d.facing * 0.5, y: hy, perfect, dir: d.facing });
      d.facing = (-dir) as 1 | -1;
      if (perfect) {
        d.stats.perfects++; addFrost(d, FROST.perfectGain); addRage(w, d, 120 + dd.mods.parryRage); if (dd.mods.parryHeal) heal(w, d, dd.mods.parryHeal);
        if (!c.proj) { w.freeze = PARRY.freeze; w.freezeBy = d.id; a.perfect = 1; a.hitstop = 2; }
        d.state = 'idle'; d.t = 0; d.slot = null; use(d, I.PA);
      } else {
        d.stats.parries++; addFrost(d, FROST.parryGain); addRage(w, d, 40);
        setState(d, 'parryhit', PARRY.lock); startPush(d, 0.35, dir, 10); d.pushBy = c.proj ? -1 : a.id;
        d.hitstop = 8; if (!c.proj) a.hitstop = 8;
      }
      return 3;
    }
  }
  // --- counter stance
  if (d.state === 'attack' && dmv?.counter && d.mt >= dmv.counter.from && d.mt <= dmv.counter.to && !h0.unblockable && (!c.proj || dmv.counter.reflect)) {
    emit(w, { e: 'armor', who: d.id, x: hx, y: hy, dir: d.facing });
    if (c.proj) return 4;
    d.facing = (-dir) as 1 | -1; d.counter = 0; a.counter = 1;
    d.hitstop = 14; a.hitstop = 20; a.state = 'special'; a.slot = null; a.t = 0; a.dur = 46;
    const into = dmv.counter.into; beginMove(w, d, into, { free: true }); d.hitstop = 10; d.strikeInv = 24;
    if (dd.kit) kitCounter(w, d, a, h0, dmv);
    return 4;
  }
  // --- armour of an own system
  if (dd.kit && kitShield(w, d, a, h0, c.proj)) return 4;
  // --- armour
  const dashArmor = (d.state === 'dashF') && d.armor > 0;
  if (d.armor > 0 && h0.str < 4 + (c.proj ? 9 : 0) && !h0.cine && (dashArmor || (d.state === 'attack' && dmv?.armor && d.mt >= dmv.armor[0] && d.mt <= dmv.armor[1]))) {
    d.armor--;
    const dm = damage(w, a, d, h0, c, 0, 0.5, false);
    hurt(w, d, dm, a); a.stats.dealt += dm; d.stats.taken += dm; loseSnow(w, d, dm, h0); heatUp(w, dm, h0);
    const stop = 10; d.hitstop = stop; if (!c.proj) a.hitstop = stop;
    emit(w, { e: 'armor', who: d.id, x: hx, y: hy, dir });
    return 4;
  }
  // --- block
  if (!h0.unblockable && blocks(w, d, h0.level, !c.proj && !!moveOf(w, a)?.script?.includes('pass'))) {
    const push = h0.push?.[1] ?? PUSH[h0.str][1];
    const stun = (h0.stun ? h0.stun[1] : Math.max(6, c.total - c.from + 1 + (h0.adv?.[1] ?? -4))) + (d.burnout > 0 ? FROST.burnoutStun : 0) + (c.rush ? RUSH.adv : 0);
    const stop = Math.max(5, (h0.stop ?? STOP[h0.str]) - 2);
    let chip = h0.chip ?? 0;
    if (d.burnout > 0) chip = Math.max(chip, h0.dmg * FROST.chip);
    chip = Math.round(chip * dd.mods.chipTaken * ad.mods.dmg);
    if (chip) { hurt(w, d, chip, a); a.stats.dealt += chip; d.stats.taken += chip; loseSnow(w, d, chip, h0); }
    setState(d, 'block', stun); d.crouch = held(d, IN.D); d.facing = (-dir) as 1 | -1;
    d.hurtStr = h0.str; d.hurtLevel = h0.level;
    d.hitstop = stop; if (!c.proj) a.hitstop = stop;
    startPush(d, push * (dd.mods.push) * (dd.kit ? kitPush(w, d) : 1), dir); d.pushBy = c.proj ? -1 : a.id;
    if (h0.frost) { const n = Math.min(Math.max(0, d.frost - 1), h0.frost / 2); if (d.burnout === 0) d.frost -= n; addFrost(a, n); }
    if (d.burnout === 0 && !w.opts.training) { d.frost -= (h0.guard ?? GUARD[h0.str]); d.frostWait = Math.max(d.frostWait, 20); if (d.frost <= 0) burnout(w, d); }
    addRage(w, a, RAGE.block); addRage(w, d, RAGE.block / 2); d.stats.blocked++;
    emit(w, { e: 'block', who: d.id, x: d.x - dir * 0.42, y: clamp(hy, 0.4, 1.5), dir, str: h0.str, proj: !!c.proj, chip });
    // Snow Impact breaks the guard against the wall
    if (!c.proj && a.slot === 'impact') {
      if (d.burnout === 0 && !w.opts.training) d.frost = Math.max(1, d.frost - 500);
      if (w.opts.wall - Math.abs(d.x) < 1.5 && Math.sign(d.x) === dir) { splat(w, d, dir, d.burnout > 0 ? 95 : 58); d.hitstop = stop; a.hitstop = stop; emit(w, { e: 'state', who: d.id, s: 'guardbreak', x: d.x, y: 1 }); }
    }
    return 2;
  }

  // --- it hits
  let counter: 0 | 1 | 2 = 0;
  const fresh = !COMBO.has(d.state);
  if (fresh) {
    if (d.state === 'attack' && dmv && dmv.slot !== 'taunt') counter = d.mt > dmv.last && dmv.last > 0 ? 2 : 1;
    else if (d.state === 'parryend' || d.state === 'throwing' || (d.state === 'land' && d.dur > 8) || (d.state === 'attack' && dmv?.slot === 'taunt')) counter = 2;
    else if (d.state === 'dashB' && d.t < 12) counter = 1;
  }
  if (fresh) { endCombo(w, d); }
  const h: HitDef = counter === 2 && h0.pc ? { ...h0, ...h0.pc } : counter && h0.ch ? { ...h0, ...h0.ch } : h0;
  d.counter = counter;
  if (counter === 1) a.stats.counters++; else if (counter === 2) a.stats.punishes++;
  let tipHit = false;
  let extra = 0;
  if (h.tip && Math.abs(hx - a.x) >= h.tip.from) { extra = h.tip.dmg; tipHit = true; }
  if (c.first) { if (d.combo > 0) d.comboScale++; else d.comboLight = h.str === 1; }
  const dm = damage(w, a, d, h, c, extra, 1, counter > 0);
  d.combo++; d.comboDmg += dm;
  hurt(w, d, dm, a);
  a.stats.dealt += dm; a.stats.hits++; d.stats.taken += dm;
  loseSnow(w, d, dm, h); heatUp(w, dm, h); d.buried = 0;
  if (a.slot !== 'rage1' && a.slot !== 'rage2' && a.slot !== 'rage3') addRage(w, a, (dm * RAGE.deal + RAGE.dealFlat) * (h.rageMul ?? 1));
  addRage(w, d, dm * RAGE.take + RAGE.takeFlat);
  if (ad.mods.lifesteal) heal(w, a, dm * ad.mods.lifesteal);
  if (dd.mods.thorns && !c.proj) { hurt(w, a, Math.min(dd.mods.thorns, a.hp - 1), d); }
  if (counter === 2 && h.str >= 3) a.frostWait = 0;
  if (h.frost) { const n = Math.min(Math.max(0, d.frost - 1), h.frost); if (d.burnout === 0) d.frost -= n; addFrost(a, n); }

  const stop = (h.stop ?? STOP[h.str]) + (counter === 2 ? PUNISH.stop : counter ? COUNTER.stop : 0);
  d.hitstop = stop; if (!c.proj) a.hitstop = stop; else c.proj.stop = 4;
  d.facing = (-dir) as 1 | -1; d.hurtLevel = h.level; d.hurtStr = h.str; d.armor = 0; d.rushBonus = false; d.slot = null;
  if (h.effect === 'burn') d.burn = Math.max(d.burn, 150);
  if (h.effect === 'poison') d.poison = Math.max(d.poison, 300);
  if (h.effect === 'shock') d.shockT = 40;
  if (h.effect === 'nose') d.noseless = 480;
  if (ad.mods.slowOnHeavy && h.str >= 3) d.slow = 150;
  if (ad.mods.freezeSnow && c.proj?.def.id.startsWith('snowball')) d.slow = 180;
  if (ad.mods.poisonSnow && c.proj?.def.id.startsWith('snowball')) d.poison = Math.max(d.poison, 240);

  let effect = h.effect ?? '', launch = h.launch, decay = Math.max(0, d.comboScale - 7);
  const once = effect === 'crumple' ? 4 : effect === 'dizzy' ? 8 : effect === 'shock' ? 16 : 0;
  if (once) { if (d.bounced & once) { if (effect === 'shock') decay += 8; else launch ??= [0.05, 0.12]; effect = ''; } else d.bounced |= once; }
  const jug = h.jug ?? JUG[h.str];
  const airborne = d.y > 0 || d.state === 'airhit';
  const starter = !airborne;
  const ko = d.hp <= 0 && !w.opts.training;
  const stunBonus = (counter === 2 ? PUNISH.stun : counter ? COUNTER.stun : 0) + (c.rush ? RUSH.adv : 0);
  const heavyFly = 1 + (1 - clamp(d.hp / dd.maxHp, 0, 1)) * 0.06;
  if (launch || airborne || ko) {
    const reset = airborne && d.state !== 'airhit' && !launch && h.str < 3 && !a.airCombo && !ko;
    let v = airborne && !launch ? h.air ?? AIR_HIT[h.str] : airborne && h.air ? h.air : launch ?? (ko ? [0.06, 0.13] : AIR_HIT[h.str]);
    if (ko && !airborne && !launch) v = h.str >= 3 ? [0.085, 0.15] : [0.05, 0.11];
    d.state = 'airhit'; d.t = 0; d.crouch = false;
    d.vx = v[0] * dir * (dd.mods.push) * (dd.kit ? kitPush(w, d) : 1) * heavyFly; d.vy = v[1]; d.g = 0.0098 + decay * 0.0007; if (d.y <= 0) d.y = 0.01;
    d.juggle = starter ? jug[0] : d.juggle + (c.first ? Math.max(1, jug[1]) : jug[1]);
    if (reset) { d.juggle = 99; d.kd = 'none'; d.vx = 0.04 * dir; d.vy = 0.07; }
    else d.kd = h.kd === 'hard' || d.kd === 'hard' ? 'hard' : 'soft';
    if (effect === 'wallbounce' || effect === 'groundbounce') d.effect = effect; else d.effect = effect === 'spin' ? 'spin' : '';
    if (h.float && a.y > 0) { a.vy = 0.052; a.g = 0.0088; d.vy = 0.062; d.g = 0.0088; a.vx = dir * 0.022; d.vx = dir * 0.024; }
    if (a.airCombo && a.y > 0) d.kd = 'soft';
    d.pushN = 0;
  } else if (effect === 'crumple' || effect === 'dizzy') {
    setState(d, effect, effect === 'crumple' ? 64 : 96); d.effect = effect; startPush(d, 0.25, dir); d.pushBy = -1;
    emit(w, { e: 'state', who: d.id, s: effect, x: d.x, y: 1.4 });
  } else if (effect === 'wallsplat' && w.opts.wall - Math.abs(d.x) < 1.6 && Math.sign(d.x) === dir) {
    splat(w, d, dir, 62);
  } else {
    const stun = (h.stun ? h.stun[0] : Math.max(8, c.total - c.from + 1 + (h.adv?.[0] ?? 2))) + stunBonus - decay;
    const wasCrouch = d.crouch || held(d, IN.D);
    setState(d, 'hit', stun); d.crouch = wasCrouch && h.level !== 'over';
    d.effect = effect === 'spin' || effect === 'shock' || effect === 'pop' ? effect : '';
    const push = (h.push?.[0] ?? PUSH[h.str][0]) * dd.mods.push * (dd.kit ? kitPush(w, d) : 1);
    startPush(d, push, dir); d.pushBy = c.proj ? -1 : a.id;
    if (h.effect === 'pull') { const tx = a.x + a.facing * (ad.half + dd.half + 0.12); startPush(d, Math.abs(tx - d.x) * 1, (tx > d.x ? 1 : -1) as 1 | -1, 10); d.pushBy = -1; }
  }
  emit(w, {
    e: 'hit', who: d.id, by: a.id, x: hx, y: hy, dir, dmg: dm, str: h.str, fx: h.fx ?? DEFAULT_FX[h.str], sfx: h.sfx ?? DEFAULT_SFX[h.str], word: h.word,
    counter, combo: d.combo, air: airborne, proj: !!c.proj, move: c.move, level: h.level, launch: !!launch || airborne, tip: tipHit, effect: h.effect ?? '',
  });
  if (h.effect === 'swap' && !ko) { const nx = clamp(d.x + dir * 0.95, -w.opts.wall + 0.3, w.opts.wall - 0.3); a.x = nx; }
  hitTraits(w, a, d, h, dm, c.proj);
  if (ad.kit || dd.kit) kitAfterHit(w, a, d, h, dm, c.proj, counter, fresh ? dmv : null, dmvAt);
  if (!c.proj && w.proj.length) critmassFeed(w, a);
  return 1;
}

function splat(w: World, d: Fighter, dir: 1 | -1, dur: number) {
  d.x = dir * (w.opts.wall - defOf(w, d).half * 0.6); d.pushN = 0;
  setState(d, 'wallsplat', dur); d.crouch = false; d.facing = (-dir) as 1 | -1;
  emit(w, { e: 'state', who: d.id, s: 'wall', x: d.x + dir * 0.2, y: 1 });
}

function damage(w: World, a: Fighter, d: Fighter, h: HitDef, c: Ctx, extra: number, mul: number, counter: boolean): number {
  const am = defOf(w, a).mods, dm = defOf(w, d).mods;
  const n = Math.min(d.comboScale, SCALING.length - 1);
  let s = SCALING[n] / 100;
  if (d.comboLight && n > 0) s *= LIGHT_STARTER;
  if (d.comboRush) s *= RUSH_SCALE;
  if (d.perfect) s *= PARRY_SCALE;
  if (h.minScale) s = Math.max(s, h.minScale);
  s *= 1 + am.comboDmg * Math.min(d.combo, 10);
  const massA = clamp(a.hp / defOf(w, a).maxHp, 0, 1);
  let x = (h.dmg + extra) * s * mul * am.dmg * dm.def * (MASS.dmgLow + (MASS.dmgHigh - MASS.dmgLow) * massA) * (1 + a.phase * 0.07);
  if (c.proj) x *= (1 + c.proj.v * 0.42) * (c.proj.pk ? KIND.pack.dmg : 1);
  // packing snow in the hand: the next special without a projectile
  else if (a.packed > 0 && a.slot?.startsWith('sp') && !h.cine) { x *= KIND.pack.dmg; a.packed = 0; }
  if (counter) x *= COUNTER.dmg + am.counterDmg;
  if (massA < RAGE_AT && am.lowHpDmg) x *= 1 + am.lowHpDmg;
  if (h.minScale || h.cine) x *= am.superDmg;
  if (am.firstHit && a.stats.hits === 0) x *= 1 + am.firstHit;
  if (defOf(w, a).kit || defOf(w, d).kit) x *= kitDmg(w, a, d, h, c.proj);
  return Math.max(1, Math.round(x));
}

export function hurt(w: World, f: Fighter, dm: number, by: Fighter | null) {
  const before = f.hp;
  f.hp = Math.max(w.opts.training ? 1 : 0, f.hp - dm);
  const lim = defOf(w, f).maxHp * RAGE_AT;
  if (before >= lim && f.hp < lim && f.hp > 0) emit(w, { e: 'state', who: f.id, s: 'rage', x: f.x, y: f.y + 1 });
  void by;
}

// ------------------------------------------------------------------------------------------------ throws and cinematics

const THROWABLE: ReadonlySet<StateId> = new Set<StateId>(['idle', 'walkF', 'walkB', 'crouch', 'guard', 'attack', 'dashF', 'dashB', 'rush', 'parry', 'parryend', 'parryhit', 'special', 'dizzy']);
function grabs(w: World, a: Fighter, d: Fighter): boolean {
  if (a.state !== 'attack' || a.hitstop > 0) return false;
  const mv = moveOf(w, a), g = mv?.grab;
  if (!g || a.mt < g.from || a.mt > g.to || a.done) return false;
  if (defOf(w, d).traits.includes('nothrow') && g.id === 'throw') return false;
  if (defOf(w, d).kit && !throwable(w, d)) return false;
  if (g.air ? d.y <= 0.1 : d.y > 0) return false;
  if (!g.air && !THROWABLE.has(d.state)) return false;
  if (isInvincible(w, d, 'throw', false)) return false;
  if ((d.x - a.x) * a.facing < -0.1) return false;
  return Math.abs(d.x - a.x) <= g.range + defOf(w, d).half - 0.34 + defOf(w, a).half - 0.34;
}
function startThrow(w: World, a: Fighter, d: Fighter) {
  const mv = moveOf(w, a)!, g = mv.grab!;
  const back = !!g.back || (g.id === 'throw' && held(a, backBit(a)));
  const punish = d.state === 'parry' || d.state === 'parryend' || d.state === 'parryhit' || (d.state === 'attack' && d.mt > (moveOf(w, d)?.last ?? 0));
  const slot = a.slot;
  if (!COMBO.has(d.state)) endCombo(w, d);
  a.state = 'throwing'; a.t = 0; a.dur = THROW.lock; a.slot = slot; a.done = 1; a.g3 = back ? -1 : 1; a.contact = 1;
  d.state = 'thrown'; d.t = 0; d.slot = null; d.dur = THROW.lock; d.y = 0; d.vx = 0; d.vy = 0; d.crouch = false; d.pushN = 0; d.counter = punish ? 2 : 0; d.armor = 0;
  d.facing = (-a.facing) as 1 | -1;
  emit(w, { e: 'state', who: a.id, s: 'grab', x: (a.x + d.x) / 2, y: 1.1, v: g.id === 'throw' ? 0 : 1 });
}
function tickThrow(w: World, a: Fighter) {
  const d = other(w, a), mv = moveOf(w, a), g = mv?.grab;
  if (!g || d.state !== 'thrown') { setState(a, 'idle'); return; }
  const tech = g.id === 'throw' && d.counter !== 2;
  d.t = a.t;
  if (tech && a.t <= THROW.tech && (d.age[I.TH] <= a.t + 1)) {
    use(d, I.TH);
    for (const f of [a, d]) { setState(f, 'special', 16); startPush(f, 1.0, (-f.facing) as 1 | -1, 14); f.pushBy = -1; f.throwInv = 20; }
    d.stats.techs++;
    emit(w, { e: 'state', who: d.id, s: 'throwtech', x: (a.x + d.x) / 2, y: 1.1 });
    return;
  }
  const slam = 38;
  const near = bodies(defOf(w, a), defOf(w, d));
  const k = clamp(a.t / slam, 0, 1);
  // forward: stays in front, back: goes over the head to the other side
  const off = a.g3 === 1 ? near + 0.1 + 0.35 * k : near * (1 - 2 * k);
  d.x = clamp(a.x + a.facing * off, -w.opts.wall + 0.2, w.opts.wall - 0.2);
  d.y = k < 1 ? 4 * 0.85 * k * (1 - k) : 0;
  if (a.t === slam) {
    d.y = 0;
    const dirOut = (a.facing * a.g3) as 1 | -1;
    const dm = Math.round(g.dmg * defOf(w, a).mods.dmg * defOf(w, a).mods.throwDmg * defOf(w, d).mods.def * (d.counter === 2 ? THROW.punish : 1) * (d.perfect ? PARRY_SCALE : 1));
    hurt(w, d, dm, a); loseSnow(w, d, dm); d.combo++; d.comboDmg += dm;
    a.stats.dealt += dm; a.stats.throws++; d.stats.taken += dm; addRage(w, a, dm * RAGE.deal); addRage(w, d, dm * RAGE.take);
    d.hitstop = 8; a.hitstop = 8;
    emit(w, { e: 'state', who: d.id, s: 'slam', x: d.x, y: 0 });
    emit(w, { e: 'hit', who: d.id, by: a.id, x: d.x, y: 0.4, dir: dirOut, dmg: dm, str: 3, fx: g.fx ?? 'hit_heavy', sfx: 'throw_slam', word: g.word, counter: d.counter as 0 | 1 | 2, combo: d.combo, air: false, proj: false, move: mv!.id, level: 'mid', launch: true, tip: false, effect: '' });
    d.state = 'airhit'; d.t = 0; d.kd = 'hard'; d.y = 0.02; d.vx = dirOut * 0.06; d.vy = 0.085; d.g = 0.0098; d.juggle = 50; d.facing = (-dirOut) as 1 | -1;
    setState(a, 'special', g.id === 'throw' ? 20 : 24);
    hitTraits(w, a, d, null, dm, undefined);
    if (defOf(w, a).kit || defOf(w, d).kit) kitThrow(w, a, d, g.id);
  }
}

function tickCine(w: World) {
  const c = w.cine!, a = w.f[c.by], d = other(w, a);
  c.t++;
  for (let i = 0; i < c.at.length; i++) if (c.t === c.at[i]) {
    const last = i === c.at.length - 1;
    const dm = last ? c.dmg - Math.round(c.dmg * c.share.slice(0, i).reduce((s, v) => s + v, 0)) : Math.round(c.dmg * c.share[i]);
    hurt(w, d, dm, a); d.combo++; d.comboDmg += dm; a.stats.dealt += dm; d.stats.taken += dm; a.stats.hits++; loseSnow(w, d, dm);
    emit(w, { e: 'cineHit', who: d.id, by: a.id, dmg: dm, last });
  }
  if (c.t >= c.len) {
    w.cine = null;
    setState(a, 'special', 14); d.state = 'airhit'; d.t = 0; d.slot = null; d.kd = 'hard'; d.y = 0.5; d.vy = 0.06; d.vx = a.facing * 0.075; d.g = 0.0098; d.juggle = 60; d.effect = ''; d.facing = (-a.facing) as 1 | -1;
  }
}

// ------------------------------------------------------------------------------------------------ projectiles

function tickProjectiles(w: World) {
  for (const p of w.proj) {
    if (p.dead) continue;
    if (p.stop > 0) { p.stop--; continue; }
    p.t++; if (p.gap > 0) p.gap--;
    const pd = p.def;
    if (!p.armed && p.t >= (pd.arm ?? 0)) p.armed = true;
    const tgt = w.f[(1 - p.owner) as 0 | 1], own = w.f[p.owner];
    switch (pd.kind) {
      case 'linear': p.x += p.vx; p.y += p.vy; break;
      case 'arc': case 'ground':
        p.vy -= pd.g ?? 0.009; p.x += p.vx; p.y += p.vy;
        if (p.y - p.def.h * p.scale <= 0 && p.vy < 0) {
          p.y = p.def.h * p.scale;
          if (pd.kind === 'ground') p.vy = 0;
          else if (p.bounces > 0) { p.bounces--; p.vy = -p.vy * 0.55; p.vx *= 0.7; }
          else endProj(w, p);
        }
        break;
      case 'homing': p.vx += clamp((tgt.x - p.x) * 0.0012, -0.004, 0.004); p.vy += clamp((tgt.y + 1 - p.y) * 0.0012, -0.004, 0.004); p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; break;
      case 'boomerang': p.vx -= p.dir * (pd.g ?? 0.004); p.x += p.vx; if (p.t > 20 && Math.abs(p.x - own.x) < 0.3) p.dead = true; break;
      case 'beam': case 'held': p.x = own.x + pd.x * own.facing; p.y = own.y + pd.y; if (own.state !== 'attack') p.dead = true; break;
      case 'static': break;
    }
    if (w.opts.weather === 'foehn' && (pd.kind === 'linear' || pd.kind === 'arc' || pd.kind === 'ground') && !pd.atFoe) p.x += w.wind * FOEHN.proj;
    if (pd.id === 'critmass') critmassCarry(w, p, tgt);
    if (pd.track && p.t <= pd.track) p.x = clamp(p.x + clamp(tgt.x - p.x, -0.12, 0.12), -w.opts.wall + 0.3, w.opts.wall - 0.3);
    if (p.t >= pd.life && !p.dead) endProj(w, p);
    if (Math.abs(p.x) > w.opts.wall + 0.6 && pd.kind !== 'beam') endProj(w, p);
    if (p.dead) continue;
    // projectiles against each other
    for (const q of w.proj) if (q !== p && !q.dead && !p.dead && q.owner !== p.owner && pd.kind !== 'beam' && q.def.kind !== 'beam' && q.t > 0
      && Math.abs(p.x - q.x) < p.def.w * p.scale + q.def.w * q.scale && Math.abs(p.y - q.y) < p.def.h * p.scale + q.def.h * q.scale) {
      const m = Math.min(p.hp, q.hp); p.hp -= m; q.hp -= m;
      emit(w, { e: 'proj', what: 'clash', uid: p.uid, id: p.def.id, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, by: p.owner });
      if (p.hp <= 0) endProj(w, p, true); if (q.hp <= 0) endProj(w, q, true);
    }
  }
}
export function endProj(w: World, p: Projectile, quiet = false) {
  if (p.dead) return;
  p.dead = true;
  const pd = p.def;
  emit(w, { e: 'proj', what: 'end', uid: p.uid, id: pd.id, x: p.x, y: p.y, by: p.owner, blast: quiet ? 0 : pd.blast ?? 0 });
  if (pd.snow && Math.abs(p.x) < w.opts.wall) { const x = clamp(p.x, -w.opts.wall + 0.3, w.opts.wall - 0.3), k = snowKind(w, x, null, true); addPile(w, x, snowAmount(k, pd.snow * (1 + p.v * 0.8), null), p.owner, p.x, p.y, k); }
  if (pd.blast && !quiet) {
    for (const f of w.f) {
      if (f.id === p.owner && !pd.friendly) continue;
      if (Math.abs(f.x - p.x) < pd.blast + 0.3 && f.y < pd.blast * 1.4 && hurtBoxes(w, f).length && !isInvincible(w, f, 'proj', false)) {
        const a = w.f[p.owner];
        const h: HitDef = { ...pd.hit, from: 1, to: 1, box: [0, 0, 0, 0] };
        applyHit(w, a, f, h, f.x, 0.9, { proj: p, total: 24, from: 1, first: true, rush: false, move: pd.id, air: false });
      }
    }
  }
  projTraits(w, p);
}
// ------------------------------------------------------------------------------------------------ Critical Mass (moves/critmass.ts)

function critmassGrow(w: World, p: Projectile, ds: number, dv: number) {
  p.scale = Math.min(CRIT.maxScale, p.scale + ds); p.v += dv;
  emit(w, { e: 'snow', what: 'grow', who: p.owner, x: p.x, y: p.y, v: p.scale });
}
/** once it has hit, the ball pushes the one inside ahead of itself */
function critmassCarry(w: World, p: Projectile, d: Fighter) {
  if (p.hitsLeft >= (p.def.hits ?? 1)) return;
  if (d.state !== 'hit' && d.state !== 'airhit') { p.vx = p.dir * CRIT.speed; return; }
  p.vx = p.dir * CRIT.carry;
  const gap = p.def.w * p.scale + defOf(w, d).half * 0.75, lim = w.opts.wall - defOf(w, d).half * 0.6;
  d.x = clamp(p.x + p.dir * gap, -lim, lim); d.pushN = 0;
  p.x = d.x - p.dir * gap;
}
function critmassHit(w: World, p: Projectile, a: Fighter, d: Fighter, r: number) {
  p.gap = p.def.gap ?? 9;
  // blocked, parried or caught: it breaks
  if (r !== 1) { endProj(w, p); return; }
  if (--p.hitsLeft > 0) { critmassGrow(w, p, CRIT.grow, CRIT.v); return; }
  // the last turn: an avalanche
  p.dead = true; p.v += CRIT.v;
  emit(w, { e: 'proj', what: 'end', uid: p.uid, id: p.def.id, x: p.x, y: p.y, by: p.owner, blast: 0, hit: true });
  const dir = p.dir;
  applyHit(w, a, d, CRIT_AVALANCHE, d.x, 0.9, { proj: p, total: 1, from: 1, first: false, rush: false, move: 'critmass', air: false });
  if (d.hp > 0 || w.opts.training) {
    setState(d, 'hit', CRIT.bury); d.y = 0; d.vx = 0; d.vy = 0; d.pushN = 0; d.effect = ''; d.crouch = false; d.kd = 'none'; d.buried = CRIT.bury; d.comboScale += CRIT.scale;
  }
  emit(w, { e: 'snow', what: 'avalanche', who: a.id, x: d.x, y: 0.5, v: p.scale });
  addPile(w, clamp(d.x - dir * 0.75, -w.opts.wall + 0.3, w.opts.wall - 0.3), CRIT.pile * (0.6 + p.scale * 0.3), a.id, p.x, p.y + 0.5);
}
/** every own blow on the one in the ball makes it bigger too */
function critmassFeed(w: World, a: Fighter) {
  for (const p of w.proj) if (p.owner === a.id && !p.dead && p.def.id === 'critmass' && p.hitsLeft < (p.def.hits ?? 1)) critmassGrow(w, p, CRIT.feed, CRIT.feedV);
}

function projHits(w: World) {
  for (const p of w.proj) {
    if (p.dead || p.gap > 0 || p.stop > 0 || !p.armed || p.hitsLeft <= 0 || (p.def.blast && p.def.kind === 'arc')) continue;
    for (const d of w.f) {
      if (d.id === p.owner) continue;
      const a = w.f[p.owner], hb = hurtBoxes(w, d).slice();
      const beam = p.def.kind === 'beam';
      const x0 = beam ? Math.min(p.x, p.x + p.dir * p.def.w * 2) : p.x - p.def.w * p.scale, x1 = beam ? Math.max(p.x, p.x + p.dir * p.def.w * 2) : p.x + p.def.w * p.scale;
      const y0 = p.y - p.def.h * p.scale, y1 = p.y + p.def.h * p.scale;
      for (const q of hb) {
        const qx0 = d.x + (d.facing === 1 ? q[0] : -q[2]), qx1 = d.x + (d.facing === 1 ? q[2] : -q[0]), qy0 = d.y + q[1], qy1 = d.y + q[3];
        if (!overlap(x0, y0, x1, y1, qx0, qy0, qx1, qy1)) continue;
        if (isInvincible(w, d, 'proj', false)) break;
        const jl = (p.def.hit.jug ?? JUG[p.def.hit.str])[2];
        if (d.state === 'airhit' && d.juggle > jl) break;
        const dmv = moveOf(w, d);
        // bat and friends send it back
        if (!beam && d.state === 'attack' && dmv && ((dmv.reflect && d.mt >= dmv.reflect[0] && d.mt <= dmv.reflect[1]) || (dmv.counter?.reflect && d.mt >= dmv.counter.from && d.mt <= dmv.counter.to))) {
          p.owner = d.id; p.vx = -p.vx * 1.35 || d.facing * 0.12; p.dir = (-p.dir) as 1 | -1; p.vy = Math.abs(p.vy) * 0.3; p.t = 0; p.hitsLeft = Math.max(1, p.hitsLeft);
          emit(w, { e: 'proj', what: 'reflect', uid: p.uid, id: p.def.id, x: p.x, y: p.y, by: d.id });
          break;
        }
        const h: HitDef = { ...p.def.hit, from: 1, to: 1, box: [0, 0, 0, 0] };
        const cx = beam ? clamp(d.x - p.dir * 0.2, Math.min(x0, x1), Math.max(x0, x1)) : (p.x + d.x) / 2;
        const r = applyHit(w, a, d, h, cx, clamp(p.y, 0.2, d.y + 1.6), { proj: p, total: 22, from: 1, first: p.hitsLeft === (p.def.hits ?? 1), rush: false, move: p.def.id, air: false });
        if (r && p.def.id === 'critmass') { critmassHit(w, p, a, d, r); break; }
        if (r) {
          p.hitsLeft--; p.gap = p.def.gap ?? 6;
          if (a.state === 'attack' && beam) a.contact = r === 1 ? 1 : 2;
          if (p.hitsLeft <= 0 && !beam) { emit(w, { e: 'proj', what: 'end', uid: p.uid, id: p.def.id, x: p.x, y: p.y, by: p.owner, blast: p.def.blast ?? 0, hit: true }); p.dead = true; if (p.def.snow) { const x = clamp(d.x - d.facing * (0.6 + rand(w)), -w.opts.wall + 0.3, w.opts.wall - 0.3), k = snowKind(w, x, null, true); addPile(w, x, snowAmount(k, p.def.snow * (1 + p.v * 0.8), null), p.owner, p.x, p.y, k); } projTraits(w, p); }
        }
        break;
      }
      if (p.dead) break;
    }
  }
  if (w.proj.some((p) => p.dead)) w.proj = w.proj.filter((p) => !p.dead);
}

// ------------------------------------------------------------------------------------------------ the tick

const SOLID: ReadonlySet<StateId> = new Set<StateId>(['thrown', 'throwing', 'cine', 'ko', 'down']);
function separate(w: World) {
  const [a, b] = w.f;
  if (SOLID.has(a.state) || SOLID.has(b.state)) return;
  if (a.state === 'attack' && moveOf(w, a)?.script?.includes('pass') || b.state === 'attack' && moveOf(w, b)?.script?.includes('pass')) return;
  const da = w.defs[0], db = w.defs[1];
  const hi = Math.max(da.tall, db.tall) * 0.62;
  if (Math.abs(a.y - b.y) > hi) return;
  const min = bodies(da, db), dx = b.x - a.x;
  if (Math.abs(dx) >= min) return;
  let dir = dx > 0 ? 1 : dx < 0 ? -1 : a.facing;
  // in the corner the one at the wall stays at the wall
  if (Math.abs(dx) < 0.12) { if (a.x > w.opts.wall - 1) dir = -1; else if (a.x < -w.opts.wall + 1) dir = 1; if (b.x > w.opts.wall - 0.6 && b.y <= 0) dir = 1; if (b.x < -w.opts.wall + 0.6 && b.y <= 0) dir = -1; }
  let need = Math.min(min - Math.abs(dx), 0.13);
  const ra = moveX(w, a, (-dir * need) / 2), rb = moveX(w, b, (dir * need) / 2);
  if (ra !== 0) moveX(w, b, -ra); if (rb !== 0) moveX(w, a, -rb);
}

function pickup(w: World) {
  for (const f of w.f) {
    const d = defOf(w, f);
    const move = f.state === 'dashF' || f.state === 'dashB' || f.state === 'rush' || f.slot === 'rage1' || (f.state === 'attack' && moveOf(w, f)?.script?.includes('sweep'))
      || (d.loadout.base === 'robovac' && (f.state === 'walkF' || f.state === 'walkB'));
    // powder is so light that walking through it is enough
    const walk = f.state === 'walkF' || f.state === 'walkB';
    if ((!move && !walk) || f.y > 0.2 || f.hp <= 0) continue;
    for (const p of w.piles) {
      if (p.t < SNOW.fly || p.amt <= 0 || Math.abs(p.x - f.x) > SNOW.reach * (p.kind === 'powder' ? KIND.powder.reach : 1)) continue;
      if (!move && p.kind !== 'powder') continue;
      const own = p.owner === f.id;
      // never eat yellow snow
      if (p.kind === 'yellow') {
        const n = Math.min(KIND.yellow.dmg, f.hp - 1); if (n > 0) { hurt(w, f, n, null); f.stats.taken += n; }
        p.amt = 0; emit(w, { e: 'snow', what: 'yellow', who: f.id, x: p.x, y: 0.4, v: n }); continue;
      }
      const amt = Math.round(p.amt * (own ? 1 : SNOW.steal * d.mods.pileSteal) * (own ? Math.max(1, d.mods.pileSteal) : 1));
      heal(w, f, amt, SNOW.over); addFrost(f, FROST.pickup); f.stats.snow += amt;
      p.amt = 0;
      emit(w, { e: 'pickup', who: f.id, x: p.x, amt, own });
      if (p.kind === 'pack') { f.packed = 1; emit(w, { e: 'snow', what: 'packed', who: f.id, x: f.x, y: 1, v: amt }); }
    }
  }
  if (w.piles.length) { for (const p of w.piles) { p.t++; p.m += meltRate(w, p); } if (w.piles.some((p) => p.amt <= 0 || p.m > SNOW.life)) w.piles = w.piles.filter((p) => p.amt > 0 && p.m <= SNOW.life); }
}

function gauges(w: World, f: Fighter) {
  const d = defOf(w, f);
  if (f.burnout > 0) {
    f.burnout++; f.frost += FROST.burnoutRegen * d.mods.frostRegen;
    if (f.frost >= FROST_MAX) { f.frost = FROST_MAX; f.burnout = 0; emit(w, { e: 'state', who: f.id, s: 'burnoutEnd', x: f.x, y: 1 }); }
  } else if (f.frostWait > 0) f.frostWait--;
  else if (f.state !== 'parry' && f.state !== 'rush' && f.noseless < NOSE_GONE) f.frost = Math.min(FROST_MAX, f.frost + FROST.regen * d.mods.frostRegen * (f.state === 'walkF' ? 1.5 : 1) * (f.hp < d.maxHp * RAGE_AT ? 1.25 : 1) * (w.opts.training ? 8 : 1));
  if (f.buried > 0) f.buried = f.state === 'hit' ? f.buried - 1 : 0;
  const dot = (f.burn > 0 ? 1.6 : 0) + (f.poison > 0 ? 1.1 : 0);
  if (f.burn > 0) f.burn--; if (f.poison > 0) f.poison--; if (f.slow > 0) f.slow--; if (f.noseless > 0) f.noseless--; if (f.shockT > 0) f.shockT--;
  if (f.reload > 0 && !(f.state === 'attack' && moveOf(w, f)?.reload)) f.reload--;
  if (dot && f.hp > 1) f.hp = Math.max(1, f.hp - dot);
  if (d.mods.regen && f.hp > 0) heal(w, f, d.mods.regen / 60);
  if (w.opts.heat && f.hp > 1) f.hp = Math.max(1, f.hp - w.opts.heat / 60);
  if (w.opts.training) { f.rage = RAGE_MAX; if (inNeutral(f) && f.t > 45) f.hp = Math.min(d.maxHp, f.hp + 220); }
}

function hazards(w: World) {
  if (!w.haz.length) return;
  for (const h of w.haz) {
    h.t++;
    const f = w.f[(1 - h.owner) as 0 | 1], on = f.y <= 0.05 && Math.abs(f.x - h.x) < h.w && f.state !== 'getup' && f.state !== 'cine' && f.hp > 0;
    // salt water: snow that lands in it is gone before anybody can pick it up
    if (h.kind === 'brine') for (const p of w.piles) if (p.owner !== h.owner && p.amt > 0 && p.t >= SNOW.fly && Math.abs(p.x - h.x) < h.w + 0.25) { emit(w, { e: 'melt', who: p.owner, amt: p.amt, x: p.x, y: 0.2 }); p.amt = 0; }
    if (h.kind === 'puddle') { if (on) { f.stuck = Math.max(f.stuck, GLUE_STEP); h.t = h.life + 1; emit(w, { e: 'trait', who: f.id, id: 'stuck', v: GLUE_STEP }); } continue; }
    if (h.kind === 'nose') { if (on && f.y <= 0) { f.noseless = 0; h.t = h.life + 1; emit(w, { e: 'trait', who: f.id, id: 'nose_back' }); } continue; }
    if (on && f.hp > 1) {
      f.hp = Math.max(1, f.hp - h.dps / 60); if (h.kind === 'glue' || h.kind === 'oil') f.slow = Math.max(f.slow, 4);
      if (h.t % 15 === 0) emit(w, { e: 'melt', who: f.id, amt: h.dps / 4, x: f.x, y: 0.2 });
    }
  }
  if (w.haz.some((h) => h.t > h.life)) w.haz = w.haz.filter((h) => h.t <= h.life);
}

/** one fighter hit the other with a strike; resolves who wins when both connect */
function strikes(w: World) {
  const [a, b] = w.f;
  let ha = findHit(w, a, b), hb = findHit(w, b, a);
  if (ha && hb && a.y <= 0 && b.y <= 0) {
    if (ha.hit.str > hb.hit.str) hb = null; else if (hb.hit.str > ha.hit.str) ha = null;
  }
  const one = (x: Fighter, y: Fighter, h: Hit) => {
    const mv = moveOf(w, x)!; const first = x.done === 0;
    const total = mv.total, rush = x.rushBonus;
    const r = applyHit(w, x, y, h.hit, h.x, h.y, { total, from: h.hit.from, first, rush, move: mv.id, air: x.y > 0 });
    if (!r) return;
    x.done |= 1 << h.i;
    if (r === 4) { if (x.state === 'attack') { x.contact = x.contact || 2; x.contactAt = x.mt; } return; }
    if (x.state !== 'attack') return;
    x.contact = r as 1 | 2 | 3; x.contactAt = x.mt;
    if (r === 1 && h.hit.cine) startCine(w, x, y, h.hit, mv);
  };
  const slotA = a.slot, slotB = b.slot;
  if (ha) one(a, b, ha);
  if (hb) { if (ha) { b.slot = slotB; const st = b.state; if (st !== 'attack') { const sv = b.hitstop; const mvb = w.defs[1].moves[slotB!]!; b.slot = null; applyHit(w, b, a, hb.hit, hb.x, hb.y, { total: mvb.total, from: hb.hit.from, first: true, rush: false, move: mvb.id, air: false }); b.hitstop = Math.max(sv, b.hitstop); } else one(b, a, hb); } else one(b, a, hb); }
  void slotA;
  if (!ha && !hb) {
    const ga = grabs(w, a, b), gb = grabs(w, b, a);
    if (ga && gb) { a.done = 1; b.done = 1; for (const f of [a, b]) { setState(f, 'special', 16); startPush(f, 1.0, (-f.facing) as 1 | -1, 14); f.pushBy = -1; f.throwInv = 20; } emit(w, { e: 'state', who: 0, s: 'throwtech', x: (a.x + b.x) / 2, y: 1.1 }); }
    else if (ga) startThrow(w, a, b); else if (gb) startThrow(w, b, a);
  }
}

function startCine(w: World, a: Fighter, d: Fighter, h: HitDef, mv: Move) {
  const C = CINES[h.cine!] ?? CINES.default;
  const crit = a.hp < defOf(w, a).maxHp * RAGE_AT;
  const dm = damage(w, a, d, { ...h, dmg: C.dmg + (crit ? 500 : 0) }, { total: 1, from: 1, first: false, rush: false, move: mv.id, air: false }, 0, 1, false);
  w.cine = { id: h.cine!, by: a.id, t: 0, len: C.len, dmg: dm, at: C.at, share: C.share, crit };
  for (const f of [a, d]) { f.state = 'cine'; f.t = 0; f.vx = 0; f.vy = 0; f.y = 0; f.hitstop = 0; f.pushN = 0; f.crouch = false; }
  a.slot = 'rage3'; d.slot = null;
  // room for the show: keep both away from the wall
  const gap = 1.25, lim = w.opts.wall - 1.2;
  a.x = clamp(a.x, -lim, lim); d.x = clamp(a.x + a.facing * gap, -lim - 0.6, lim + 0.6);
  emit(w, { e: 'cine', who: a.id, id: h.cine!, t: 0 });
}
export function step(w: World, inA: number, inB: number): void {
  w.frame++; w.events.length = 0;
  const [a, b] = w.f;
  const frozen = w.freeze > 0 || !!w.cine;
  readInput(a, inA, frozen || a.hitstop > 0); readInput(b, inB, frozen || b.hitstop > 0);
  if (w.cine) { tickCine(w); checkKo(w); return; }
  if (w.freeze > 0) {
    w.freeze--;
    // the one who parried perfectly may already walk while time stands still
    return;
  }
  w.phaseT++;
  if (w.phase === 'intro' && w.phaseT >= w.opts.intro) { w.phase = 'fight'; w.phaseT = 0; emit(w, { e: 'phase', p: 'fight' }); for (const f of w.f) if (f.state === 'intro') setState(f, 'idle'); }
  for (const f of w.f) { if (f.hitstop > 0) f.hitstop--; else tickFighter(w, f); }
  if (w.phase === 'fight') for (const f of w.f) tickTraits(w, f);
  tickProjectiles(w);
  separate(w);
  const dist = b.x - a.x;
  if (Math.abs(dist) > MAX_SEP) { const over = Math.abs(dist) - MAX_SEP, s = Math.sign(dist); const la = a.state === 'walkB' || a.state === 'dashB' || a.state === 'air' || a.state === 'airhit'; const lb = b.state === 'walkB' || b.state === 'dashB' || b.state === 'air' || b.state === 'airhit'; if (la && !lb) a.x += over * s; else if (lb && !la) b.x -= over * s; else { a.x += (over * s) / 2; b.x -= (over * s) / 2; } }
  if (w.phase === 'fight') { tickThaw(w); if (w.opts.weather === 'foehn') for (const f of w.f) if (windable(f)) moveX(w, f, w.wind * FOEHN.push); strikes(w); projHits(w); pickup(w); hazards(w); gauges(w, a); gauges(w, b); }
  else { w.proj = w.proj.filter((p) => p.def.kind !== 'beam'); }
  checkKo(w);
  if (w.phase === 'fight' && w.opts.time > 0 && !w.opts.training) {
    w.timer--;
    if (w.timer <= 0) {
      w.timer = 0; const ra = a.hp / w.defs[0].maxHp, rb = b.hp / w.defs[1].maxHp;
      w.winner = ra === rb ? 2 : ra > rb ? 0 : 1; w.phase = 'ko'; w.phaseT = 0; emit(w, { e: 'phase', p: 'ko' }); emit(w, { e: 'ko', who: -1, by: 'time' });
    }
  }
  if (w.phase === 'ko') {
    const win = w.winner === 0 ? a : w.winner === 1 ? b : null;
    if (win && w.phaseT > 70 && grounded(win) && win.hitstop === 0 && (NEUTRAL.has(win.state) || win.state === 'land')) { setState(win, 'win'); const l = other(w, win); if (l.hp > 0 && NEUTRAL.has(l.state)) setState(l, 'special', 999); }
    if (w.phaseT >= 230) { w.phase = 'over'; w.phaseT = 0; emit(w, { e: 'phase', p: 'over' }); }
  }
}

function checkKo(w: World) {
  if (w.phase !== 'fight' || w.opts.training || w.cine) return;
  const [a, b] = w.f;
  for (const f of w.f) {
    const m = defOf(w, f).mods;
    if (f.hp <= 0 && m.revive > 0 && !f.revived) {
      f.revived = true; f.hp = defOf(w, f).maxHp * m.revive; endCombo(w, f);
      setState(f, 'getup', 30); f.y = 0; f.vx = 0; f.vy = 0; f.strikeInv = 50; f.throwInv = 50; f.hitstop = 0;
      const o = other(w, f); if (grounded(o)) { setState(o, 'special', 30); startPush(o, 2.2, (o.x > f.x ? 1 : -1) as 1 | -1, 20); o.pushBy = -1; }
      w.freeze = 30; w.freezeBy = f.id; emit(w, { e: 'state', who: f.id, s: 'revive', x: f.x, y: 1 });
    }
  }
  const ka = a.hp <= 0, kb = b.hp <= 0;
  if (!ka && !kb) return;
  w.winner = ka && kb ? 2 : ka ? 1 : 0; w.phase = 'ko'; w.phaseT = 0;
  for (const f of w.f) if (f.hp <= 0 && f.state !== 'airhit') { f.state = 'airhit'; f.t = 0; f.y = Math.max(f.y, 0.01); f.vy = 0.12; f.vx = -f.facing * 0.05; f.g = 0.0098; f.kd = 'hard'; f.slot = null; f.effect = ''; }
  for (const f of w.f) if (f.hp <= 0) f.effect = '';
  const l = ka ? a : b;
  if (l.combo > 0) { const x = other(w, l); x.stats.maxCombo = Math.max(x.stats.maxCombo, l.combo); x.stats.maxComboDmg = Math.max(x.stats.maxComboDmg, l.comboDmg); }
  emit(w, { e: 'phase', p: 'ko' }); emit(w, { e: 'ko', who: w.winner === 2 ? -1 : l.id, by: 'ko' });
}
