// Data model of the fight. Everything in here is plain data: no classes, no Three.js, no DOM.
import type { ArmId, BackId, BaseId, BossId, CostumeId, HatId, HeadId, ProjectileId, VfxKind } from '../assets/contracts.ts';
import type { SfxName } from '../audio/names.ts';

// ---------------------------------------------------------------- input
/** Bits of one input frame. Directions are absolute (left/right of the screen). */
export const IN = {
  L: 1, R: 2, U: 4, D: 8, LA: 16, RA: 32, BA: 64, SP: 128, TH: 256, IM: 512, PA: 1024, RG: 2048, DASH: 4096, TAUNT: 8192,
} as const;
export const BTN = ['LA', 'RA', 'BA', 'SP', 'TH', 'IM', 'PA', 'RG', 'DASH', 'TAUNT'] as const;
export type Btn = (typeof BTN)[number];

// ---------------------------------------------------------------- moves
/** x0 y0 x1 y1 relative to the feet, x forward */
export type Box = [number, number, number, number];
/** mid: block any way. low: block crouching. over: block standing. high: goes over crouchers, block any way */
export type Level = 'mid' | 'low' | 'over' | 'high';
export type Strength = 1 | 2 | 3 | 4;
export type Effect =
  | 'crumple' | 'spin' | 'wallbounce' | 'groundbounce' | 'wallsplat' | 'shock' | 'burn' | 'freeze' | 'poison' | 'dizzy'
  | 'pull' | 'swap' | 'nose' | 'pop';

export interface HitDef {
  /** first and last active frame, frame 1 is the first frame of the move */
  from: number; to: number;
  box: Box | Box[];
  dmg: number;
  level: Level;
  str: Strength;
  /** frame advantage [on hit, on block] when it connects on its first active frame, standing opponent */
  adv?: [number, number];
  /** explicit stun [hit, block]; used for the first hits of multi-hit moves */
  stun?: [number, number];
  stop?: number;
  /** metres [hit, block]; negative pulls the opponent closer */
  push?: [number, number];
  /** velocity (m/frame) that puts a grounded opponent into the air: knockdown */
  launch?: [number, number];
  /** velocity when the opponent already is in the air (default depends on strength) */
  air?: [number, number];
  /** juggle points: [value set by a starter, added per hit, allowed up to] */
  jug?: [number, number, number];
  kd?: 'soft' | 'hard';
  effect?: Effect;
  /** changes on counter hit / punish counter */
  ch?: Partial<HitDef>;
  pc?: Partial<HitDef>;
  /** extra damage at the far end of the box (sword tip) */
  tip?: { from: number; dmg: number };
  fx?: VfxKind;
  sfx?: SfxName;
  /** comic word */
  word?: string;
  /** frost gauge damage when blocked (1000 = one bar) */
  guard?: number;
  chip?: number;
  /** minimum share of damage after scaling (supers) */
  minScale?: number;
  /** multiplier for Rage gained by this hit */
  rageMul?: number;
  /** attacker and victim float together (air combo) */
  float?: boolean;
  /** only connects when the opponent is in the air / on the ground */
  only?: 'air' | 'ground';
  /** cannot be blocked */
  unblockable?: boolean;
  /** starts the cinematic */
  cine?: string;
  /** frost taken from the defender and given to the attacker (half of it when blocked) */
  frost?: number;
}

export type Slot =
  | 'stL' | 'crL' | 'airL' | 'stH' | 'crH' | 'fwH' | 'airH' | 'stB' | 'crB' | 'airB'
  | 'spN' | 'spF' | 'spD' | 'spB' | 'spN+' | 'spF+' | 'spD+' | 'spB+' | 'spA'
  | 'stH2' | 'stH3' | 'impact' | 'reversal' | 'throw' | 'rage1' | 'rage2' | 'rage3' | 'taunt'
  | 'x1' | 'x2' | 'x3' | 'x4';

export type On = 'hit' | 'contact' | 'always';
export interface CancelDef {
  /** normals this move chains into */
  chain?: Slot[];
  chainOn?: On;
  special?: On;
  super?: On;
  rush?: On;
  jump?: On;
  /** last frame of the move that can be cancelled (default: last active + 8) */
  until?: number;
}

/** held: stays in front of its owner as long as his move runs (a banner, a phone on a stick) */
export type ProjKind = 'linear' | 'arc' | 'ground' | 'homing' | 'beam' | 'static' | 'boomerang' | 'held';
export interface ProjDef {
  id: string;
  model: ProjectileId | 'none';
  kind: ProjKind;
  /** offset from the feet */
  x: number; y: number;
  vx: number; vy?: number; g?: number;
  /** half size */
  w: number; h: number;
  life: number;
  hp?: number;
  /** number of hits and frames between them */
  hits?: number; gap?: number;
  hit: Omit<HitDef, 'from' | 'to' | 'box'>;
  scale?: number;
  /** snow (mass) that turns into a pile where it ends */
  snow?: number;
  onEnd?: 'explode' | 'splash' | 'pile' | 'stay';
  /** hits the owner as well (bombs) */
  friendly?: boolean;
  /** frames until it becomes dangerous */
  arm?: number;
  bounce?: number;
  /** area that appears when it ends: radius */
  blast?: number;
  /** appears above the opponent instead of in front of the owner (x is then ignored) */
  atFoe?: boolean;
  /** follows the opponent sideways during its first frames */
  track?: number;
  /** a charged move picks one of these by the charge level, without growing */
  alt?: ProjDef[];
}

export interface Cue {
  f: number;
  sfx?: SfxName;
  vfx?: VfxKind;
  x?: number; y?: number; scale?: number; angle?: number;
  voice?: 'effort_light' | 'effort_heavy' | 'super' | 'taunt' | 'laugh';
  /** word popping up */
  word?: string;
}

export interface Move {
  id: string;
  name: string;
  slot: Slot;
  /** total number of frames */
  total: number;
  hits: HitDef[];
  /** animation clip, default = id */
  clip?: string;
  stance: 'stand' | 'crouch' | 'air';
  /** which part does it (drives part animation and the weapon trail) */
  part?: 'armL' | 'armR' | 'head' | 'base' | 'back' | 'body';
  /** forward motion: [from frame, to frame, metres] */
  motion?: [number, number, number][];
  /** take off: at frame f set vertical and horizontal speed (m/frame), gravity g */
  jump?: { f: number; vx: number; vy: number; g?: number };
  landing?: number;
  /** extra hurt boxes [from, to, box] */
  hurt?: [number, number, Box][];
  /** body hurt box lowered to this height during [from, to, height] (goes under things) */
  low?: [number, number, number];
  /** invincibility windows */
  inv?: [number, number, 'all' | 'strike' | 'throw' | 'proj' | 'air'][];
  /** armour [from, to, hits absorbed] */
  armor?: [number, number, number];
  cancel?: CancelDef;
  proj?: [number, ProjDef | 'random'][];
  /** ranged specials: frames until the next one */
  reload?: number;
  /** reflects projectiles during these frames */
  reflect?: [number, number];
  /** costs: frost and rage in points (1000 = bar / level), hp in mass */
  cost?: { frost?: number; rage?: number; hp?: number };
  cues?: Cue[];
  /** hold the button: freeze on frame `at` for at most `max` frames, then levels by time held */
  charge?: { btn: Btn; at: number; max: number; levels: number[] };
  /** hold to repeat frames [from, to] at most n times */
  loop?: { btn: Btn; from: number; to: number; n: number };
  /** counter stance: catches strikes on [from, to] and answers with the move in this slot */
  counter?: { from: number; to: number; into: Slot; reflect?: boolean };
  /** throw box reach, for throws and command grabs */
  grab?: { from: number; to: number; range: number; dmg: number; back?: boolean; air?: boolean; id: string; fx?: VfxKind; word?: string };
  /** screen freeze at the start (Rage moves) */
  flash?: number;
  /** special behaviour implemented in step.ts */
  script?: string;
  /** short description for the move list */
  info?: string;
  // filled in by finalize()
  first: number; last: number; reach: number; top: number;
}
export type MoveSpec = Omit<Move, 'first' | 'last' | 'reach' | 'top'>;

// ---------------------------------------------------------------- fighters
export interface Loadout {
  armL: ArmId; armR: ArmId; head: HeadId; base: BaseId; back: BackId;
  hat: HatId;
}
export type Trait =
  | 'glued' | 'lunch' | 'volatile' | 'glitch' | 'followers' | 'levitate' | 'manager' | 'lag' | 'drunk' | 'phase2' | 'heat'
  | 'catalog' | 'salty' | 'nothrow' | 'armored' | 'passive';

/** Multipliers and switches from parts, perks, difficulty. */
export interface Mods {
  dmg: number; def: number; walk: number; dash: number; jump: number; push: number;
  frostRegen: number; rageGain: number; frostCost: number;
  pile: number; pileSteal: number; poisonSnow: number; freezeSnow: number;
  lifesteal: number; thorns: number; counterDmg: number; throwDmg: number; comboDmg: number; lowHpDmg: number;
  parryHeal: number; parryRage: number; revive: number; impactFree: number; slowOnHeavy: number; zap: number;
  elfHelper: number; regen: number; superDmg: number; chipTaken: number; firstHit: number; coffee: number;
}

/** the seven of the start roster who are played with their own system (src/sim/kits.ts) */
export type KitId = 'bernd' | 'karen' | 'harry' | 'frostine' | 'klaus' | 'steve' | 'bunny';

export interface FighterDef {
  key: string;
  /** playable character with an own system; the computer opponents of the arena have none */
  kit?: KitId;
  name: string;
  /** exactly one of these decides the looks */
  costume?: CostumeId | null;
  boss?: BossId | null;
  loadout: Loadout;
  moves: Partial<Record<Slot, Move>>;
  maxHp: number;
  walkF: number; walkB: number;
  dashF: { dur: number; dist: number; armor?: number };
  dashB: { dur: number; dist: number; inv: number };
  jumpV: number; jumpG: number; jumpX: number;
  airJumps: number;
  /** half width of the push box, body height */
  half: number; tall: number;
  mods: Mods;
  traits: Trait[];
  /** what the computer player should know about unusual move sets */
  hints?: { zone?: Slot[]; ender?: Slot[]; anti?: Slot; approach?: Slot[]; heal?: Slot; /** up close: command grabs and the like (roster only) */ close?: Slot[] };
}

export type StateId =
  | 'idle' | 'walkF' | 'walkB' | 'crouch' | 'guard' | 'prejump' | 'air' | 'land' | 'dashF' | 'dashB' | 'rush'
  | 'attack' | 'block' | 'hit' | 'airhit' | 'down' | 'getup' | 'crumple' | 'wallsplat' | 'dizzy' | 'throwing' | 'thrown'
  | 'parry' | 'parryhit' | 'parryend' | 'cine' | 'ko' | 'win' | 'intro' | 'special';

export interface Fighter {
  id: 0 | 1;
  x: number; y: number; vx: number; vy: number; g: number;
  facing: 1 | -1;
  hp: number;
  /** 0..6000, 1000 = one bar */
  frost: number;
  frostWait: number;
  /** > 0 while in MELTDOWN */
  burnout: number;
  /** 0..3000 */
  rage: number;
  state: StateId;
  /** frames in this state, and its length if it has one */
  t: number; dur: number;
  slot: Slot | null;
  /** frame of the current move, 1-based */
  mt: number;
  /** bit mask of hits that already connected */
  done: number;
  contact: 0 | 1 | 2 | 3;
  contactAt: number;
  charge: number;
  loops: number;
  overdrive: boolean;
  /** Powder Rush bonus for the next attack */
  rushBonus: boolean;
  armor: number;
  crouch: boolean;
  hitstop: number;
  /** remaining push-back */
  pushD: number; pushN: number; pushK: number; pushBy: -1 | 0 | 1;
  /** reaction to show: level and strength of the last hit */
  hurtLevel: Level; hurtStr: number;
  juggle: number; kd: 'none' | 'soft' | 'hard';
  bounced: number;
  effect: Effect | '';
  airUsed: number; airJumps: number; jumpDir: number;
  airCombo: boolean;
  throwInv: number; strikeInv: number; projInv: number;
  combo: number; comboDmg: number; comboScale: number; comboTimer: number; comboRush: boolean; comboLight: boolean;
  counter: 0 | 1 | 2;
  perfect: number;
  loose: number;
  // status effects (frames left)
  burn: number; poison: number; slow: number; noseless: number; shockT: number;
  /** frames until the next ranged special, and how long that was in the beginning */
  reload: number; reloadOf: number;
  // input
  prev: number; cur: number;
  /** age of the last press of every button, and the directions held then */
  age: number[]; dirs: number[];
  tapDir: number; tapAge: number; holdBack: number;
  wake: number;
  /** scratch values for traits */
  g1: number; g2: number; g3: number; phase: number;
  /** state of the own system of a playable character, see src/sim/kits.ts */
  k1: number; k2: number; k3: number; k4: number;
  /** frames without specials and Rage moves (reported), frames glued to the floor (no walking, dashing, jumping) */
  mute: number; stuck: number;
  /** packing snow picked up: the next projectile or special is stronger. Frames left under an avalanche (Critical Mass) */
  packed: number; buried: number;
  revived: boolean;
  stats: Stats;
}

export interface Stats {
  dealt: number; taken: number; maxCombo: number; maxComboDmg: number; perfects: number; parries: number; punishes: number; counters: number;
  throws: number; techs: number; supers: number; impacts: number; taunts: number; snow: number; hits: number; blocked: number; firstHit: number;
}

export interface Projectile {
  uid: number; owner: 0 | 1; def: ProjDef;
  x: number; y: number; vx: number; vy: number; dir: 1 | -1;
  t: number; hp: number; hitsLeft: number; gap: number; stop: number;
  scale: number; over: boolean; dead: boolean; armed: boolean; bounces: number;
  /** charge level or random variant */
  v: number;
  /** made of packing snow: hits harder */
  pk?: number;
}

/** snow: as in part 1. powder: picked up fast (walking is enough, longer reach). pack: the next projectile or special hits harder.
 *  fake: artificial, a lot of it, melts twice as fast. yellow: do not pick it up */
export type SnowKind = 'snow' | 'powder' | 'pack' | 'fake' | 'yellow';
/** t: frames since it was dropped (it flies for SNOW.fly frames), m: how far it has melted (gone at SNOW.life) */
export interface Pile { uid: number; x: number; amt: number; owner: 0 | 1; t: number; kind: SnowKind; m: number }
/** Dangerous area on the floor (salt, fire, glue). */
/** brine: melts the snow of the other one, puddle: glues whoever steps in, nose: a stolen nose, its owner wants it back */
export interface Hazard { uid: number; kind: 'salt' | 'fire' | 'glue' | 'oil' | 'brine' | 'puddle' | 'nose'; x: number; w: number; owner: 0 | 1; t: number; life: number; dps: number }

export type GameEvent =
  | { e: 'swing'; who: 0 | 1; move: string; sfx?: SfxName }
  | { e: 'hit'; who: 0 | 1; by: 0 | 1; x: number; y: number; dir: 1 | -1; dmg: number; str: number; fx: VfxKind; sfx: SfxName; word?: string; counter: 0 | 1 | 2; combo: number; air: boolean; proj: boolean; move: string; level: Level; launch: boolean; tip: boolean; effect: Effect | '' }
  | { e: 'block'; who: 0 | 1; x: number; y: number; dir: 1 | -1; str: number; proj: boolean; chip: number }
  | { e: 'armor'; who: 0 | 1; x: number; y: number; dir: 1 | -1 }
  | { e: 'parry'; who: 0 | 1; x: number; y: number; perfect: boolean; dir: 1 | -1 }
  | { e: 'cue'; who: 0 | 1; cue: Cue; x: number; y: number; dir: 1 | -1 }
  | { e: 'state'; who: 0 | 1; s: 'jump' | 'doublejump' | 'land' | 'dashF' | 'dashB' | 'rush' | 'getup' | 'down' | 'bounce' | 'wall' | 'throwtech' | 'grab' | 'slam' | 'burnout' | 'burnoutEnd' | 'empty' | 'rage' | 'dizzy' | 'revive' | 'crumple' | 'reversal' | 'guardbreak'; x: number; y: number; v?: number }
  | { e: 'flash'; who: 0 | 1; level: 1 | 2 | 3; move: string }
  | { e: 'pile'; x: number; fromX: number; fromY: number; amt: number; uid: number }
  | { e: 'pickup'; who: 0 | 1; x: number; amt: number; own: boolean }
  | { e: 'proj'; what: 'spawn' | 'end' | 'clash' | 'reflect'; uid: number; id: string; x: number; y: number; by: 0 | 1; blast?: number; hit?: boolean }
  | { e: 'cine'; who: 0 | 1; id: string; t: number }
  | { e: 'cineHit'; who: 0 | 1; by: 0 | 1; dmg: number; last: boolean }
  | { e: 'trait'; who: 0 | 1; id: string; v?: number }
  | { e: 'combo'; by: 0 | 1; hits: number; dmg: number }
  | { e: 'phase'; p: World['phase'] }
  | { e: 'ko'; who: 0 | 1 | -1; by: string }
  | { e: 'taunt'; who: 0 | 1 }
  | { e: 'melt'; who: 0 | 1; amt: number; x: number; y: number }
  /** thaw, snow types, weather and Critical Mass (src/sim/thaw.ts) */
  | { e: 'snow'; what: 'yellow' | 'packed' | 'grass' | 'sleet' | 'wind' | 'grow' | 'avalanche'; who: 0 | 1 | -1; x: number; y: number; v?: number };

export interface Cine { id: string; by: 0 | 1; t: number; len: number; dmg: number; at: number[]; share: number[]; crit: boolean }

export interface WorldOpts {
  /** seconds, 0 = no limit */
  time: number;
  wall: number;
  /** training: nobody dies, gauges refill */
  training?: boolean;
  intro: number;
  /** heat of the stage: both lose mass (points per second) */
  heat?: number;
  noPiles?: boolean;
  /** the stage thaws during the fight: start value (0 = fresh snow, 1 = all thawed) and gain per second. Without it the stage
   *  stays as it is (training, tutorial, part 1). See THAW in consts.ts for the levels and THAW_VERSUS for the default of versus. */
  thaw?: { at: number; rate: number };
  /** stage of the fight: decides which snow falls (artificial snow on the ski slope, yellow snow where dogs live) */
  stage?: string;
  /** weather of the stage: warm wind that pushes (Föhn), sleet that hurts both a little, a hole in the clouds where the floor thaws much faster */
  weather?: WeatherId;
}
export type WeatherId = 'foehn' | 'sleet' | 'sunhole';

export interface World {
  frame: number;
  rng: number;
  uid: number;
  phase: 'intro' | 'fight' | 'ko' | 'over';
  phaseT: number;
  timer: number;
  winner: -1 | 0 | 1 | 2;
  freeze: number;
  freezeBy: -1 | 0 | 1;
  cine: Cine | null;
  f: [Fighter, Fighter];
  proj: Projectile[];
  piles: Pile[];
  haz: Hazard[];
  /** thaw of the stage 0..1: snow, powder, slush (from 0.5), grass patches (from 0.8) */
  thaw: number;
  /** centres of the grass patches (fixed for a fight, they grow from thaw 0.8 on) */
  bare: number[];
  /** weather: centre of the sun hole and its extra thaw, wind now (-1..1) and where it goes, frames until the weather changes */
  hole: number; holeV: number; wind: number; windTo: number; wxT: number;
  events: GameEvent[];
  /** static data, shared between snapshots */
  defs: [FighterDef, FighterDef];
  opts: WorldOpts;
}
