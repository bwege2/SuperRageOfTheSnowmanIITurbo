// Creating, copying and comparing fight states.
import { FROST_MAX, START_X, WALL } from './consts.ts';
import { placeWeather } from './thaw.ts';
import type { Fighter, FighterDef, Stats, World, WorldOpts } from './types.ts';

const stats = (): Stats => ({ dealt: 0, taken: 0, maxCombo: 0, maxComboDmg: 0, perfects: 0, parries: 0, punishes: 0, counters: 0, throws: 0, techs: 0, supers: 0, impacts: 0, taunts: 0, snow: 0, hits: 0, blocked: 0, firstHit: 0 });

export function createFighter(id: 0 | 1, d: FighterDef, o: { hp?: number; rage?: number; frost?: number } = {}): Fighter {
  return {
    id, x: id ? START_X : -START_X, y: 0, vx: 0, vy: 0, g: d.jumpG, facing: id ? -1 : 1, hp: Math.min(o.hp ?? d.maxHp, d.maxHp), frost: o.frost ?? FROST_MAX, frostWait: 0, burnout: 0, rage: o.rage ?? 0,
    state: 'intro', t: 0, dur: 0, slot: null, mt: 0, done: 0, contact: 0, contactAt: 0, charge: 0, loops: 0, overdrive: false, rushBonus: false, armor: 0, crouch: false, hitstop: 0,
    pushD: 0, pushN: 0, pushK: 0, pushBy: -1, hurtLevel: 'mid', hurtStr: 1, juggle: 0, kd: 'none', bounced: 0, effect: '', airUsed: 0, airJumps: 0, jumpDir: 0, airCombo: false,
    throwInv: 0, strikeInv: 0, projInv: 0, combo: 0, comboDmg: 0, comboScale: 0, comboTimer: 0, comboRush: false, comboLight: false, counter: 0, perfect: 0, loose: 0,
    burn: 0, poison: 0, slow: 0, noseless: 0, shockT: 0, reload: 0, reloadOf: 1, prev: 0, cur: 0, age: new Array(10).fill(99), dirs: new Array(10).fill(0), tapDir: 0, tapAge: 99, holdBack: 0, wake: 0,
    g1: 0, g2: 0, g3: 0, phase: 0, k1: 0, k2: 0, k3: 0, k4: 0, mute: 0, stuck: 0, packed: 0, buried: 0, revived: false, stats: stats(),
  };
}

export function createWorld(defs: [FighterDef, FighterDef], o: Partial<WorldOpts> = {}, seed = 12345, start: { hp?: number; rage?: number; frost?: number }[] = []): World {
  const opts: WorldOpts = { time: 99, wall: WALL, intro: 0, ...o };
  const wx = placeWeather((seed >>> 0) || 1, opts.wall);
  return {
    frame: 0, rng: (seed >>> 0) || 1, uid: 0, phase: 'intro', phaseT: 0, timer: opts.time * 60, winner: -1, freeze: 0, freezeBy: -1, cine: null,
    f: [createFighter(0, defs[0], start[0]), createFighter(1, defs[1], start[1])], proj: [], piles: [], haz: [], thaw: Math.min(1, Math.max(0, opts.thaw?.at ?? 0)), bare: wx.bare, hole: wx.hole, holeV: 0, wind: 0, windTo: 0, wxT: 150, events: [], defs, opts,
  };
}

const copyFighter = (f: Fighter): Fighter => ({ ...f, age: f.age.slice(), dirs: f.dirs.slice(), stats: { ...f.stats } });

/** Snapshot for rollback. Static data (defs, options, projectile definitions) is shared, events are not copied. */
export function cloneWorld(w: World): World {
  return {
    ...w, f: [copyFighter(w.f[0]), copyFighter(w.f[1])], proj: w.proj.map((p) => ({ ...p })), piles: w.piles.map((p) => ({ ...p })), haz: w.haz.map((h) => ({ ...h })),
    cine: w.cine ? { ...w.cine } : null, events: [],
  };
}

/** cheap checksum to detect diverging simulations */
export function hashWorld(w: World): number {
  let h = 2166136261;
  const add = (n: number) => { const v = Math.round(n * 1e6) | 0; h ^= v & 0xffff; h = Math.imul(h, 16777619); h ^= v >>> 16; h = Math.imul(h, 16777619); };
  add(w.frame); add(w.rng / 1e3); add(w.freeze); add(w.phaseT); add(w.timer); add(w.thaw); add(w.wind); add(w.holeV);
  for (const f of w.f) { add(f.packed); add(f.buried); add(f.x); add(f.y); add(f.vx); add(f.vy); add(f.hp); add(f.frost); add(f.rage); add(f.t); add(f.mt); add(f.state.length * 31 + f.state.charCodeAt(0)); add(f.hitstop); add(f.combo); add(f.juggle); add(f.reload); add(f.k1); add(f.k2); add(f.k3); add(f.k4); add(f.mute); add(f.stuck); }
  for (const p of w.proj) { add(p.x); add(p.y); add(p.uid); }
  for (const p of w.piles) { add(p.x); add(p.amt); add(p.m); add(p.kind.length); }
  return h >>> 0;
}
