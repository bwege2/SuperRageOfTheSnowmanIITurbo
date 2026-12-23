// The own systems of the seven playable characters of the start roster. In part 1 these were gimmicks that ran by
// themselves; here a button starts them, the same button for a person and for the computer. Same rules as everything
// in src/sim: plain data, deterministic, both sides alike, randomness only from rand(w).
//
// Scratch values per system (Fighter.k1..k4):
//   bernd     k1 lunch eaten (0/1)        k2 damage on resubmission   k3 frames until it comes back
//   karen     k1 frames until the manager answers again
//   harry     k1 price x1000 (600..1600)  k2 last change, for the chart
//   frostine  k1 followers (0..10)        k2 hits of the running own combo
//   klaus     k1 glued (0/1)
//   steve     k1 tilt (0..3)              k2 rage quit used (0/1)
//   bunny     k1 season (0..5)            k2 gold foil hits left    k3 frames of foil left
import { addFrost, addRage, backBit, beginMove, defOf, endCombo, endProj, heal, hurt, I, inCombo, moveOf, NOSE_GONE, other, rand, spawnProj } from './step.ts';
import { addHazard } from './traits.ts';
import { BUDDIES } from './moves/roster.ts';
import type { Fighter, HitDef, KitId, Move, ProjDef, Projectile, Slot, World } from './types.ts';

const say = (w: World, f: Fighter, id: string, v?: number) => { w.events.push({ e: 'trait', who: f.id, id, v }); };
const kit = (w: World, f: Fighter): KitId | undefined => w.defs[f.id].kit;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

// ------------------------------------------------------------------------------------------------ numbers

/** Bernd: one lunch break per round. Time stands still, he eats, then it goes on */
export const LUNCH = { at: 30, freeze: 180, heal: 0.05 };
/** a blow caught by "Resubmission" comes back three seconds later */
export const RESUBMIT = { delay: 180, max: 2400 };

/** Karen: frames until the manager comes again */
export const MANAGER = { cd: 600 };
/** Karen's own hands, compared to everybody else's */
export const KAREN_HANDS = 0.9;
/** Harry: price per mille, from 600 (x0.6) to 1600 (x1.6) */
export const PRICE = { min: 600, max: 1600, start: 1000, every: 60, swing: 300, stuck: 760, stay: 0.5, pump: 200 };
/** frostine: followers in thousands, damage 0.85 + 0.05 per thousand */
export const FOLLOW = { max: 10, start: 2, base: 0.74, per: 0.05, combo: 4, story: 3, collab: 2 };
/** frostine's story: frames, frame of the payoff; the expensive one is faster */
export const STORY = { total: 110, at: 100, fast: 60 };
/** Klaus: frames to glue down and to get loose again; reach, knock-back and damage from above while glued */
export const SITIN = { stuck: 300 };
export const GLUE = { on: 20, off: 40, reach: 0.3, push: 0.12, above: 1.3 };
/** Steve: a tilt level for every 15 points of life he is behind; per level faster, harder and slower to recover */
export const TILT = { max: 3, gap: 0.15, speed: 0.08, dmg: 0.1, slop: 3 };
/** Steve's lag switch: frames, frame of the jump, distance behind the opponent; muted after a report */
export const LAG = { total: 27, at: 10, behind: 0.95 }, MUTE = 300;
/** Steve's salt water on the floor: width, frames, damage per second */
export const BRINE = { w: 0.9, life: 600, dps: 300 };
/** states in which the plug can be pulled */
const PLUG = new Set(['hit', 'airhit', 'crumple', 'wallsplat', 'dizzy']);
/** Harald: stacks of the season, eight percent each (as the select screen says) */
export const SEASON = { max: 5, per: 0.08 };
/** Harald's gold foil: blows it takes, frames it lasts, frames until the next one, share of the damage that gets through */
export const FOIL = { hits: 2, life: 480, cd: 720, take: 0.33, at: 20 };
/** the stolen nose lies behind him for 15 seconds; eggs: frame, distances, frames on the floor, reach of a dud */
export const NOSE = { life: 900, behind: 1.4, w: 0.3 }, EGGS = { at: 16, x: [0.85, 1.5, 2.15], life: 600, pick: 0.3 };
/** Harald's short arms */
export const BUNNY_REACH = -0.08;
const egg = (id: string, hits: number): ProjDef => ({
  id, model: 'egg', kind: 'static', x: 0, y: 0.12, vx: 0, w: 0.2, h: 0.22, life: EGGS.life, arm: 24, scale: 1.4, hits,
  hit: { dmg: 900, str: 3, level: 'low', unblockable: true, launch: [0.02, 0.17], kd: 'soft', stun: [30, 22], push: [0.3, 0.3], fx: 'explosion', sfx: 'explosion', word: 'NOT CHOCOLATE!', jug: [1, 1, 99] },
});
export const EGG_REAL = egg('egg_mine', 1), EGG_DUD = egg('egg_dud', 0);

/** models that systems spawn by themselves (not listed in a move), so that the scene can build them in advance */
export const KIT_MODELS: Record<KitId, string[]> = {
  bernd: ['stamp'], karen: [], harry: [], frostine: [], klaus: [], steve: [], bunny: ['egg'],
};

// ------------------------------------------------------------------------------------------------ questions of the engine

/** may this move start now? (a lunch is eaten once) */
export function kitAllows(w: World, f: Fighter, slot: Slot): boolean {
  switch (kit(w, f)) {
    case 'bernd': return slot !== 'spN' || f.k1 === 0;
    // the plug can be pulled once per round
    case 'steve': return slot !== 'spB' || f.k2 === 0;
    // the foil needs time; three eggs at a time
    case 'bunny': return slot === 'spB' ? f.k4 === 0 : (slot !== 'spD' && slot !== 'spD+') || !w.proj.some((p) => p.owner === f.id && p.def.id.startsWith('egg_'));
    // one ring light at a time
    case 'frostine': return (slot !== 'spD' && slot !== 'spD+') || !w.proj.some((p) => p.owner === f.id && p.def.id === 'ringlight');
    case 'karen': return (slot !== 'spF' && slot !== 'spF+') || f.k1 === 0;
    default: return true;
  }
}
/** the same button can mean something else in another state */
export function kitSlot(w: World, f: Fighter, slot: Slot): Slot {
  // glued: the same button brings the solvent
  if (kit(w, f) === 'klaus' && f.k1 === 1 && (slot === 'spD' || slot === 'spD+')) return 'x3';
  return slot;
}
/** cannot walk, dash or jump: glued (Klaus by choice, everybody else by a puddle) */
export function isGlued(w: World, f: Fighter): boolean { return f.stuck > 0 || w.defs[f.id].traits.includes('glued') || (w.defs[f.id].kit === 'klaus' && f.k1 === 1); }
/** walking and dashing */
export function kitSpeed(w: World, f: Fighter): number { return kit(w, f) === 'steve' ? 1 + TILT.speed * f.k1 : 1; }
/** knock-back taken */
export function kitPush(w: World, d: Fighter): number { return kit(w, d) === 'klaus' && d.k1 === 1 ? GLUE.push : 1; }
/** metres added to the front of every strike */
export function kitReach(w: World, f: Fighter): number { const k = kit(w, f); return k === 'klaus' && f.k1 === 1 ? GLUE.reach : k === 'bunny' ? BUNNY_REACH : 0; }
/** extra recovery frames at the end of every move */
export function kitSlop(w: World, f: Fighter): number { return kit(w, f) === 'steve' ? TILT.slop * f.k1 : 0; }
/** damage multiplier when a hits d */
export function kitDmg(w: World, a: Fighter, d: Fighter, h: HitDef, proj: Projectile | undefined): number {
  let m = 1;
  switch (kit(w, a)) {
    // helpless up close: her hands do little, her reviews do the work
    case 'karen': if (!proj && a.slot !== 'rage3') m *= KAREN_HANDS; break;
    case 'harry': m *= (a.k1 || PRICE.start) / 1000; break;
    case 'steve': m *= 1 + TILT.dmg * a.k1; break;
    case 'bunny': m *= 1 + SEASON.per * a.k1; break;
    case 'frostine': m *= FOLLOW.base + FOLLOW.per * (a.k4 ? a.k1 : FOLLOW.start); break;
    default: break;
  }
  switch (kit(w, d)) {
    // glued he cannot get out of the way of what comes from above
    case 'klaus': if (d.k1 === 1 && !proj && (a.y > 0 || h.level === 'over')) m *= GLUE.above; break;
    default: break;
  }
  return m;
}
/** can d be thrown at all */
export function throwable(w: World, d: Fighter): boolean { return !(kit(w, d) === 'klaus' && d.k1 === 1); }

// ------------------------------------------------------------------------------------------------ events of the engine

/** d caught a strike of a in a counter stance */
export function kitCounter(w: World, d: Fighter, a: Fighter, h: HitDef, mv: Move): void {
  if (kit(w, d) === 'bernd' && mv.slot === 'spD') {
    d.k2 = Math.min(RESUBMIT.max, d.k2 + h.dmg); d.k3 = RESUBMIT.delay; say(w, d, 'kit_filed', d.k2);
  }
  void a;
}
/** d may absorb the hit (armour of his own); true = it is dealt with */
export function kitShield(w: World, d: Fighter, a: Fighter, h: HitDef, proj: Projectile | undefined): boolean {
  // Harald in gold foil: a third of the blow gets through, the rest bounces off
  if (kit(w, d) !== 'bunny' || d.k3 <= 0 || d.k2 <= 0 || h.unblockable || d.hp <= 0) return false;
  const dm = Math.round(h.dmg * FOIL.take * defOf(w, a).mods.dmg); hurt(w, d, dm, a); a.stats.dealt += dm; d.stats.taken += dm;
  d.hitstop = 10; if (!proj) a.hitstop = 10;
  w.events.push({ e: 'armor', who: d.id, x: d.x, y: 1, dir: d.facing });
  d.k2--; say(w, d, 'kit_foil_hit', d.k2); if (d.k2 === 0) { d.k3 = 0; say(w, d, 'kit_foil_off'); }
  return true;
}
/** a hit d (after the damage). before = the move d was doing when it happened */
export function kitAfterHit(w: World, a: Fighter, d: Fighter, h: HitDef, dm: number, proj: Projectile | undefined, counter: number, before: Move | null, mt: number): void {
  if (kit(w, d) === 'bernd' && before?.script === 'lunch' && mt < LUNCH.at && d.k1 === 0) { d.k1 = 1; say(w, d, 'kit_ruined'); }
  // frostine loses followers whenever a combo against her starts
  if (kit(w, d) === 'frostine' && d.combo === 1 && d.k1 > 0) { d.k1--; say(w, d, 'kit_unfollow', d.k1); }
  if (kit(w, a) === 'harry' && !proj && a.slot?.startsWith('spF')) pump(w, a, a.slot === 'spF+' ? PRICE.pump * 1.75 : PRICE.pump);
  // the sit-in: glued to the spot, and the friends sit down on top
  if (kit(w, a) === 'klaus' && !proj && a.slot === 'rage3') { d.stuck = Math.max(d.stuck, SITIN.stuck); for (const b of BUDDIES) spawnProj(w, a, b, 0, clamp(d.x + b.x * a.facing, -w.opts.wall + 0.4, w.opts.wall - 0.4), b.y); say(w, a, 'kit_sitin'); }
  // the season: every special that lands, every egg; a hard knock-down costs one
  if (kit(w, a) === 'bunny' && ((proj && proj.def.id !== 'critmass') || a.slot?.startsWith('sp') || a.slot === 'rage3')) season(w, a, 1);
  if (kit(w, d) === 'bunny' && h.kd === 'hard' && d.k1 > 0) season(w, d, -1);
  // reported: no specials and no rage for five seconds
  if (proj?.def.id === 'report') { d.mute = MUTE; say(w, d, 'kit_muted', MUTE); }
  void h; void dm; void counter;
}
/** a projectile of a system ended (landed or hit) */
export function kitProj(w: World, p: Projectile): void {
  if (p.def.id === 'puddle') addHazard(w, 'puddle', clamp(p.x, -w.opts.wall + 0.3, w.opts.wall - 0.3), 0.5, p.owner, 600, 0);
  if (p.def.id === 'brine') addHazard(w, 'brine', clamp(p.x, -w.opts.wall + 0.3, w.opts.wall - 0.3), BRINE.w, p.owner, BRINE.life, BRINE.dps);
  // the rug is out: so is the money
  if (p.def.id === 'rug') { const f = w.f[p.owner]; f.k2 = PRICE.min - f.k1; f.k1 = PRICE.min; say(w, f, 'kit_crash'); }
}
/** a threw d */
export function kitThrow(w: World, a: Fighter, d: Fighter, id: string): void {
  // the carrot heist: the nose lands behind Harald, and until it is fetched no frost comes back
  if (id !== 'carrot' || kit(w, a) !== 'bunny') return;
  d.noseless = NOSE_GONE * 2; w.haz = w.haz.filter((h) => !(h.kind === 'nose' && h.owner === a.id));
  addHazard(w, 'nose', clamp(a.x - a.facing * NOSE.behind, -w.opts.wall + 0.3, w.opts.wall - 0.3), NOSE.w, a.id, NOSE.life, 0);
  season(w, a, 1); say(w, a, 'kit_nose');
}
/** a button that frees the fighter from a combo; true = it happened */
export function kitBreak(w: World, f: Fighter): boolean {
  // Steve pulls the plug: out of any combo, once per round
  if (kit(w, f) !== 'steve' || f.k2 || f.hp <= 0 || f.mute > 0 || !PLUG.has(f.state) || w.cine) return false;
  if (f.age[I.SP] > 2 || !(f.dirs[I.SP] & backBit(f))) return false;
  endCombo(w, f); f.y = 0; f.vx = 0; f.vy = 0; f.hitstop = 0; f.pushN = 0;
  if (!beginMove(w, f, 'spB', { free: true })) return false;
  f.k2 = 1; f.age[I.SP] = 99; say(w, f, 'kit_plug');
  return true;
}

// ------------------------------------------------------------------------------------------------ every tick

export function tickKit(w: World, f: Fighter): void {
  const k = kit(w, f), o = other(w, f), mv = moveOf(w, f);
  if (f.mute > 0) f.mute--;
  if (f.stuck > 0) f.stuck--;
  // a nose that nobody fetched comes back by itself
  if (f.noseless >= NOSE_GONE && !w.haz.some((h) => h.kind === 'nose' && h.owner !== f.id && h.t <= h.life)) { f.noseless = 0; say(w, f, 'nose_back'); }
  if (!k || f.hp <= 0) return;
  const run = f.state === 'attack' && f.hitstop === 0 && mv ? mv : null;
  switch (k) {
    case 'bernd': {
      if (run?.script === 'lunch' && f.mt === LUNCH.at && f.k1 === 0) {
        f.k1 = 1; w.freeze = LUNCH.freeze; w.freezeBy = f.id; heal(w, f, defOf(w, f).maxHp * LUNCH.heal); say(w, f, 'kit_lunch', Math.round(defOf(w, f).maxHp * LUNCH.heal));
      }
      // the file comes back: as soon as there is somebody to hand it to
      if (f.k3 > 0 && --f.k3 === 0) {
        if (o.state === 'cine' || o.state === 'thrown' || o.state === 'down' || o.state === 'getup' || o.state === 'ko' || w.cine) f.k3 = 1;
        else { spawnProj(w, f, resubmission(f.k2), 0, clamp(o.x, -w.opts.wall + 0.4, w.opts.wall - 0.4), 3.6); say(w, f, 'kit_resubmit', f.k2); f.k2 = 0; }
      }
      break;
    }
    case 'harry': {
      if (!f.k4) { f.k4 = 1; f.k1 = PRICE.start; }
      const hold = run?.id.startsWith('harry.spd');
      if (w.frame % PRICE.every === 0) {
        // the chart: a random walk that likes to stay at the bottom; diamond hands do not let it fall
        const stay = f.k1 <= PRICE.stuck && rand(w) < PRICE.stay;
        let d = stay ? 0 : Math.round((rand(w) - 0.5) * PRICE.swing);
        if (hold) d = Math.max(0, d);
        const was = f.k1; f.k1 = clamp(f.k1 + d, PRICE.min, PRICE.max); f.k2 = f.k1 - was;
      }
      break;
    }
    case 'frostine': {
      if (!f.k4) { f.k4 = 1; f.k1 = FOLLOW.start; }
      const s = f.stats, fame = s.counters + s.punishes + s.perfects;
      if (fame > f.k3) { follow(w, f, fame - f.k3); f.k3 = fame; }
      // a combo of four or more that is over
      if (o.combo > 0) f.k2 = Math.max(f.k2, o.combo); else { if (f.k2 >= FOLLOW.combo) follow(w, f, 1); f.k2 = 0; }
      if (run?.script === 'story' && f.mt === (run.total === STORY.fast ? STORY.fast - 10 : STORY.at)) follow(w, f, FOLLOW.story);
      if (run?.slot === 'rage3' && f.mt === 1) follow(w, f, FOLLOW.collab);
      break;
    }
    case 'steve': {
      const behind = o.hp / defOf(w, o).maxHp - f.hp / defOf(w, f).maxHp;
      const tilt = clamp(Math.floor(behind / TILT.gap), 0, TILT.max);
      if (tilt > f.k1) say(w, f, 'kit_tilt', tilt);
      f.k1 = tilt;
      if (run?.slot === 'spB' && !f.k2) { f.k2 = 1; say(w, f, 'kit_plug'); }
      // the lag switch: gone, and back behind the other one (in front of him if he stands in the corner)
      if (run?.script === 'lag' && f.mt === LAG.at) {
        const wall = w.opts.wall - 0.35, side = o.x >= f.x ? 1 : -1;
        let x = o.x + side * LAG.behind;
        if (Math.abs(x) > wall) x = o.x - side * LAG.behind;
        f.x = clamp(x, -wall, wall); f.facing = o.x >= f.x ? 1 : -1; say(w, f, 'kit_lag');
      }
      break;
    }
    case 'bunny': {
      if (f.k4 > 0) f.k4--;
      if (f.k3 > 0 && --f.k3 === 0) { f.k2 = 0; say(w, f, 'kit_foil_off'); }
      if (run?.slot === 'spB' && f.mt === FOIL.at) { f.k2 = FOIL.hits; f.k3 = FOIL.life; f.k4 = FOIL.cd; say(w, f, 'kit_foil'); }
      // three eggs: one of them (two in the deluxe box) is not chocolate
      if (run?.id.startsWith('bunny.eggs') && f.mt === EGGS.at) {
        const pick = (Math.floor(rand(w) * 3) + w.frame) % 3, deluxe = run.slot === 'spD+';
        EGGS.x.forEach((x, i) => spawnProj(w, f, (deluxe ? i !== pick : i === pick) ? EGG_REAL : EGG_DUD, 0, clamp(f.x + f.facing * x, -w.opts.wall + 0.2, w.opts.wall - 0.2), EGG_REAL.y));
      }
      // stepping on a chocolate egg: nothing happens, except that it is gone
      for (const p of w.proj) if (p.owner === f.id && p.def.id === 'egg_dud' && !p.dead && o.y <= 0.05 && Math.abs(o.x - p.x) < EGGS.pick && o.hp > 0) { endProj(w, p, true); say(w, o, 'kit_dud'); }
      break;
    }
    case 'klaus': {
      if (run?.id.startsWith('klaus.spd') && f.mt === run.total && f.k1 === 0) { f.k1 = 1; say(w, f, 'kit_glued'); }
      if (run?.id === 'klaus.x3' && f.mt === run.total && f.k1 === 1) { f.k1 = 0; say(w, f, 'kit_loose'); }
      break;
    }
    case 'karen': {
      if (f.k1 > 0) f.k1--;
      if (run && (run.slot === 'spF' || run.slot === 'spF+') && f.mt === run.first) { f.k1 = MANAGER.cd; say(w, f, 'kit_manager'); }
      break;
    }
    default: break;
  }
  void rand; void addFrost; void addRage; void inCombo;
}

function season(w: World, f: Fighter, n: number): void { const was = f.k1; f.k1 = clamp(f.k1 + n, 0, SEASON.max); if (f.k1 !== was) say(w, f, 'kit_season', f.k1); }
function follow(w: World, f: Fighter, n: number): void { const was = f.k1; f.k1 = Math.min(FOLLOW.max, f.k1 + n); if (f.k1 > was) say(w, f, 'kit_follow', f.k1 - was); }
function pump(w: World, f: Fighter, n: number): void { const was = f.k1; f.k1 = clamp(f.k1 + n, PRICE.min, PRICE.max); f.k2 = f.k1 - was; say(w, f, 'kit_pump', f.k2); }
/** the caught blow, stamped and sent back */
function resubmission(dmg: number): ProjDef {
  return {
    id: 'resubmit', model: 'stamp', kind: 'linear', x: 0, y: 3.6, vx: 0, vy: -0.21, w: 0.32, h: 0.3, life: 22, scale: 1.8, track: 7,
    hit: { dmg, level: 'mid', str: 3, unblockable: true, stun: [28, 20], push: [0.3, 0.3], jug: [1, 1, 3], fx: 'stamp', sfx: 'stamp', word: 'RESUBMITTED!' },
  };
}
