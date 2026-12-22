// Global tuning of the fighting system. Everything that is not specific to one move or part.
// Units: frames (1/60 s), metres, points (10000 mass = 100 %, 1000 = one gauge bar).
import type { Strength } from './types.ts';
import type { VfxKind } from '../assets/contracts.ts';
import type { SfxName } from '../audio/names.ts';

export const FPS = 60;
export const WALL = 7.5;
export const START_X = 1.55;
/** fighters cannot get further apart than this, so that both always fit on the screen */
export const MAX_SEP = 6.2;

export const HP = 10000;
export const FROST_MAX = 6000;
export const RAGE_MAX = 3000;

/** presses stay valid this long: normal situations, cancels, and the first free frame after stun or knockdown */
export const BUFFER = 6;
export const BUFFER_CANCEL = 12;
export const BUFFER_WAKE = 9;
export const DOUBLE_TAP = 12;

export const PREJUMP = 4;
export const LAND = 3;

/** per strength (index 1..4 = light, medium, heavy, special) */
export const STOP: Record<Strength, number> = { 1: 8, 2: 10, 3: 13, 4: 14 };
export const PUSH: Record<Strength, [number, number]> = { 1: [0.4, 0.42], 2: [0.58, 0.64], 3: [0.78, 0.9], 4: [0.9, 1.05] };
export const AIR_HIT: Record<Strength, [number, number]> = { 1: [0.028, 0.085], 2: [0.035, 0.1], 3: [0.045, 0.12], 4: [0.05, 0.13] };
/** juggle: [set by a starter, added, allowed up to] */
export const JUG: Record<Strength, [number, number, number]> = { 1: [1, 1, 0], 2: [1, 1, 1], 3: [1, 1, 1], 4: [1, 1, 3] };
export const DEFAULT_FX: Record<Strength, VfxKind> = { 1: 'hit_light', 2: 'hit_medium', 3: 'hit_heavy', 4: 'hit_heavy' };
export const DEFAULT_SFX: Record<Strength, SfxName> = { 1: 'hit_light', 2: 'hit_medium', 3: 'hit_heavy', 4: 'hit_heavy' };
/** frost gauge taken from a blocker */
export const GUARD: Record<Strength, number> = { 1: 60, 2: 220, 3: 420, 4: 500 };

export const PUSH_FRAMES = 14;
/** push box width relative to the hurt box: round bodies should touch, not sink into each other */
export const BODY = 1.2;

/** damage of the n-th hit of a combo in percent */
export const SCALING = [100, 100, 80, 70, 60, 50, 42, 34, 27, 21, 16, 12, 10];
export const LIGHT_STARTER = 0.9;
export const RUSH_SCALE = 0.85;
export const PARRY_SCALE = 0.5;

export const COUNTER = { dmg: 1.2, stun: 2, stop: 2 };
export const PUNISH = { dmg: 1.2, stun: 4, stop: 5 };

// ---- frost gauge
export const FROST = {
  regen: 5.2,              // per frame: one bar in about 3.2 s
  regenWait: 60,           // pause after spending
  burnoutRegen: 6.6,       // MELTDOWN lasts about 15 s
  parryStart: 500, parryHold: 9, parryGain: 600, perfectGain: 1000,
  rush: 700, rushCancel: 2000, impact: 1000, reversal: 2000, overdrive: 2000,
  pickup: 260,
  impactBlocked: 900, impactPunish: 1500,
  burnoutStun: 4,          // extra block stun in MELTDOWN
  chip: 0.25,              // share of damage that goes through the guard in MELTDOWN
};
// ---- rage gauge
export const RAGE = { deal: 0.15, dealFlat: 16, take: 0.11, takeFlat: 8, block: 12, whiffSpecial: 25, taunt: 260 };
/** below this share of mass: RAGE state */
export const RAGE_AT = 0.25;

export const PARRY = { perfect: 3, min: 12, recovery: 24, freeze: 34, lock: 16 };
export const RUSH = { dur: 26, speed: 0.168, actFrom: 6, adv: 4 };
export const THROW = { tech: 9, lock: 64, dmg: 1200, punish: 1.5, range: 1.0 };
export const DOWN = { soft: 18, hard: 36, getup: 18, backroll: 1.15, backrollExtra: 5 };

// ---- snow
export const SNOW = {
  share: 0.4,              // share of damage that lands on the floor
  minPile: 260, steal: 0.5, life: 720, fly: 26, reach: 0.5, max: 9, over: 1.1,
  ballCost: [100, 180, 280],
};
/** pause after everything that hits across the arena (snowballs, lasers, elves, the boxing glove ...), counted from the end of the move. All ranged specials of a
 *  fighter share it, Overdrive ignores it. Without it, throwing for ever wins every fight: tools/spam.ts */
export const RELOAD = 110;
/** light fighters are quicker, full ones hit a bit harder */
export const MASS = { speedLow: 1.12, speedHigh: 0.98, dmgHigh: 1.04, dmgLow: 1.0 };

// ---- thaw (milestone M3): the stage melts during a round. World.thaw 0..1, levels from these values on
export const THAW = { powder: 0.25, slush: 0.5, grass: 0.8 };
/** versus: fresh snow at the start, about 0.75 after 99 seconds */
export const THAW_VERSUS = { at: 0, rate: 0.75 / 99 };
export type ThawLevel = 'snow' | 'powder' | 'slush' | 'grass';
export const thawLevel = (v: number): ThawLevel => (v >= THAW.grass ? 'grass' : v >= THAW.slush ? 'slush' : v >= THAW.powder ? 'powder' : 'snow');
