// Interfaces between game code and art. Game code only talks to assets through these types.
//
// Conventions for every model
//   - metres, +Y up, the character FACES +X, +Z points to the camera (the right arm is the camera-side arm)
//   - materials come from mat.ts and are created with the BuildCtx that is passed in, so that hit flashes and
//     rim light work on the whole character at once
//   - no lights inside models (use emissive materials; bloom does the rest), castShadow on big parts
//   - merge static geometry where possible: a complete fighter should stay below about 40 draw calls / 60k triangles
import type * as THREE from 'three';

export type ArmId = 'twig' | 'bat' | 'chainsaw' | 'sword' | 'pan' | 'fish' | 'cane' | 'tree' | 'glove' | 'chicken';
export type HeadId = 'carrot' | 'laser' | 'chili' | 'pot' | 'gatling';
export type BaseId = 'ball' | 'wheels' | 'tracks' | 'spring' | 'chair' | 'robovac';
export type BackId = 'scarf' | 'rocket' | 'tesla' | 'fireworks' | 'sack' | 'elf';
export type HatId =
  | 'none' | 'tophat' | 'santa' | 'cone' | 'chef' | 'ushanka' | 'party' | 'beer' | 'crown' | 'halo' | 'viking'
  | 'propeller' | 'headset' | 'bucket' | 'duck';
export type CostumeId =
  | 'paul' | 'sloppy' | 'klaus' | 'karen' | 'chad' | 'harry' | 'bernd' | 'frostine' | 'dennis' | 'nils'
  // met on the trip north (part 2), not playable
  | 'janitor' | 'apres' | 'icecream' | 'tourist' | 'heater'
  // the secret evil twin: grey slush from the roadside, met on the trip, unlocked when beaten (src/game/matsch.ts)
  | 'matsch';
export type BossId = 'steve' | 'guenther' | 'bunny' | 'santa' | 'sun' | 'ruprecht';
export type StageId = 'yard' | 'market' | 'factory' | 'summit' | 'basement' | 'training' | 'shop' | 'suburb' | 'ski' | 'glacier' | 'easter' | 'skihall' | 'depot'
  // the bonus stage (src/game/bonus.ts)
  | 'airfield';
export type ProjectileId =
  | 'snowball' | 'carrot' | 'rocket' | 'gift' | 'elf' | 'parcel' | 'egg' | 'salt' | 'paper' | 'bottle' | 'flame'
  | 'sunflare' | 'jet' | 'tool' | 'coin' | 'stamp' | 'glue' | 'heart' | 'bomb' | 'sock'
  // the playable roster of part 2
  | 'plane' | 'star' | 'ringlight' | 'banner' | 'carpet' | 'fan' | 'buddy' | 'manager' | 'hollow' | 'report'
  // the opponents of the trip north
  | 'note' | 'scoop'
  // Matsch, the secret evil twin: a snowball of grey road-salt slush
  | 'slush';

/** Uniforms shared by all materials of one character. Game code animates them. */
export interface FxUniforms {
  flashColor: { value: THREE.Color };
  flashAmount: { value: number };
  rimColor: { value: THREE.Color };
  rimStrength: { value: number };
  /** 0..1, glowing cracks / hot look below 25 % mass */
  rage: { value: number };
  time: { value: number };
}
export interface BuildCtx {
  fx: FxUniforms;
  /** accent colour of the player side (scarf, trims) */
  accent: THREE.Color;
}

// ---------------------------------------------------------------------------------------------- characters

export type Face = 'neutral' | 'angry' | 'effort' | 'pain' | 'shock' | 'dizzy' | 'ko' | 'grin' | 'smug' | 'sad';
export type Segment = 'base' | 'mid' | 'head';

/** Rest pose of the rig. Heights are the centres of the segments above the floor. */
export interface RigDims {
  baseR: number; baseY: number;
  midR: number; midY: number;
  headR: number; headY: number;
  /** in the local space of the mid segment (which faces +X) */
  shoulderL: [number, number, number];
  shoulderR: [number, number, number];
  upperArm: number;
  foreArm: number;
}
/** The default snowman. Hitboxes are made for these proportions. Bosses may be up to about 1.5 times as tall. */
export const SNOWMAN_DIMS: RigDims = {
  baseR: 0.44, baseY: 0.42,
  midR: 0.33, midY: 1.02,
  headR: 0.25, headY: 1.5,
  shoulderL: [0, 0.08, -0.3],
  shoulderR: [0, 0.08, 0.3],
  upperArm: 0.34,
  foreArm: 0.34,
};

export interface ArmModel {
  /** origin = shoulder, extends along +Y for dims.upperArm */
  upper: THREE.Object3D;
  /** origin = elbow, extends along +Y for dims.foreArm */
  fore: THREE.Object3D;
  /** origin = wrist. A weapon is attached here, its length along +Y. Contains the bare hand (fingers along +Y). */
  hand: THREE.Object3D;
}

/**
 * A character body. The game positions and rotates base, mid, head, arms every frame (all are direct children of
 * `root`, NOT nested into each other), so the model must look good when the segments move apart, squash and stretch.
 */
export interface BodyModel {
  root: THREE.Group;
  dims: RigDims;
  base: THREE.Object3D;
  mid: THREE.Object3D;
  head: THREE.Object3D;
  armL: ArmModel;
  armR: ArmModel;
  /** child of head, at the top of the skull, +Y up: hats go here */
  hatSocket: THREE.Object3D;
  /** child of mid, at the centre of the mid segment: back parts go here (they sit at about x = -midR) */
  backSocket: THREE.Object3D;
  /** child of head, at the centre of the head: head parts go here */
  headSocket: THREE.Object3D;
  /** child of base, at floor level below the body */
  baseSocket: THREE.Object3D;
  setFace(face: Face): void;
  /** Visual mass, 1 = full health, can go up to 1.2. The model shrinks and gets dirtier; keep dims valid. */
  setMass(mass: number): void;
  /** A hit carved out snow. `dir` is a unit vector in the local space of the segment. strength 0..1 */
  dent(segment: Segment, dir: THREE.Vector3, strength: number): void;
  /** Fill dents again. amount 0..1, 1 = like new */
  heal(amount: number): void;
  /** the default nose (carrot); hidden when a head part replaces it */
  setNoseVisible(visible: boolean): void;
  update(dt: number, time: number): void;
  dispose(): void;
}

export interface SnowmanOptions {
  /** scarf colour etc. comes from ctx.accent */
  costume?: CostumeId | null;
  /** slight variation of shape and dirt */
  seed?: number;
}

/** What moving parts need to know each frame. */
export interface PartState {
  dt: number;
  time: number;
  /** 0..1: the attack that uses this part is running (saw spins up, rocket burns, coil glows) */
  active: number;
  /** speed over ground in m/s, signed, + = forward */
  speed: number;
  airborne: boolean;
  /** 0..1 */
  rage: number;
}

/**
 * A bolt-on part. Where `object` goes:
 *   arm   origin = grip (wrist). Weapon extends along +Y, its striking edge / face points to +X.
 *   head  origin = centre of the head, radius 0.25, looking along +X.
 *   base  origin = floor below the body, +X forward. `lift` raises the whole body by that many metres.
 *         With `hidesBall` the part replaces the lower snowball visually (it normally does not).
 *   back  origin = centre of the mid ball, radius 0.33; the part sits on the back (-X side).
 *   hat   origin = top of the head, +Y up, head radius 0.25.
 */
export interface PartModel {
  object: THREE.Object3D;
  /** weapons: empties at both ends of the striking part, used for the weapon trail and effects */
  tip?: THREE.Object3D;
  hilt?: THREE.Object3D;
  /** where beams, flames, projectiles come out (+X of this object = direction) */
  muzzle?: THREE.Object3D;
  lift?: number;
  hidesBall?: boolean;
  hidesNose?: boolean;
  update?(s: PartState): void;
  /** frees geometry and materials; called when the part is taken off for good */
  dispose?(): void;
}

// ---------------------------------------------------------------------------------------------- stages

export type StageEvent = 'light' | 'heavy' | 'super' | 'ko' | 'intro' | 'round' | 'perfect' | 'taunt';

export interface StageModel {
  group: THREE.Group;
  /** Directional key light with shadow. The game moves light + target along with the fighters. */
  key: THREE.DirectionalLight;
  fog?: { color: number; near: number; far: number };
  background: THREE.Color | THREE.Texture;
  /** colour grading per stage: exposure 1 = neutral, tint multiplies shadows / highlights, saturation 1 = neutral */
  grade?: { exposure?: number; saturation?: number; shadows?: number; highlights?: number; bloom?: number };
  /** rim light colour on the characters, from behind */
  rim: number;
  update(dt: number, time: number): void;
  /** crowd reactions, shaking props, flickering light. x = where it happened */
  react(event: StageEvent, x: number): void;
  /** temperature of the final boss etc., 0..1 */
  setHeat?(heat: number): void;
  /** thaw of the floor and the snow on props: 0 = fresh snow, 1 = everything thawed (slush, puddles, grass, mud) */
  setThaw?(v: number): void;
  dispose(): void;
}

// ---------------------------------------------------------------------------------------------- effects

export type VfxKind =
  // impacts (pos = point of contact, dir = direction of the hit)
  | 'hit_light' | 'hit_medium' | 'hit_heavy' | 'hit_slash' | 'hit_saw' | 'hit_bonk' | 'hit_slap' | 'hit_electric'
  | 'hit_fire' | 'hit_prickle' | 'hit_squeak' | 'counter' | 'punish' | 'block' | 'block_heavy' | 'armor' | 'parry'
  | 'perfect_parry' | 'guard_break' | 'throw_tech' | 'wall_splat' | 'ground_bounce' | 'ko'
  // snow
  | 'snow_burst' | 'snow_puff' | 'snow_land' | 'snow_dash' | 'snow_pickup' | 'snowball_hit' | 'melt'
  // system
  | 'impact_charge' | 'impact_hit' | 'rush' | 'ex' | 'super_flash' | 'super_hit' | 'burnout' | 'rage_on' | 'heal'
  // parts and bosses
  | 'explosion' | 'firework' | 'muzzle' | 'electric_aura' | 'rocket_boost' | 'salt' | 'egg' | 'splash_wine' | 'burp'
  | 'stamp' | 'glitch' | 'coins' | 'hearts' | 'money_up' | 'money_down' | 'scream' | 'confetti' | 'flash_photo'
  | 'greenwash' | 'teleport' | 'glue';

export interface VfxOpts {
  x: number; y: number; z?: number;
  /** +1 = hit travels to the right, -1 = left */
  dir?: number;
  /** direction in the fight plane in radians, 0 = along dir, + = upwards */
  angle?: number;
  scale?: number;
  color?: number;
  /** seconds that are already over (a comic word that stays in the picture across a camera cut) */
  age?: number;
}

/** Effects that stay attached and are updated every frame until stopped. */
export type LoopKind = 'laser' | 'flame' | 'rage_aura' | 'ex_aura' | 'parry_shield' | 'rocket_trail' | 'sparks' | 'heat' | 'dizzy' | 'burnout_steam' | 'impact_aura';
export interface LoopFx {
  /** x,y in world space, dir +1/-1, strength 0..1, length in metres for beams */
  set(x: number, y: number, dir: number, strength: number, length?: number): void;
  stop(): void;
}

export interface VfxSystem {
  group: THREE.Group;
  spawn(kind: VfxKind, o: VfxOpts): void;
  /** short comic word that pops up in the scene, e.g. "BONK!" */
  word(text: string, o: VfxOpts): void;
  /** removes all words at once (camera cuts in films) */
  hush?(): void;
  /** half width and half height of a comic word at scale 1, in metres */
  wordSize?(text: string): { w: number; h: number };
  loop(kind: LoopKind): LoopFx;
  update(dt: number, camera: THREE.Camera): void;
  clear(): void;
}

/** Ribbon that follows a weapon between hilt and tip. */
export interface TrailFx {
  object: THREE.Object3D;
  /** call every rendered frame with world positions; `on` fades the ribbon in and out */
  push(hilt: THREE.Vector3, tip: THREE.Vector3, on: boolean, dt: number): void;
  setStyle(style: 'plain' | 'ice' | 'fire' | 'candy' | 'saw' | 'ex' | 'rage'): void;
  clear(): void;
}
