// Lower body, head and back parts, and the moves everybody has.
import type { BackId, BaseId, HeadId } from '../../assets/contracts.ts';
import { FROST, SNOW } from '../consts.ts';
import type { HitDef, Move, ProjDef, Slot } from '../types.ts';
import { finalize, move, od, type H } from './build.ts';
import { critMass } from './critmass.ts';

const MED = { chain: ['stH', 'crH', 'crB'] as Slot[], special: 'contact', super: 'contact', rush: 'contact' } as const;
const SP = { super: 'contact' } as const;
type Moves = Partial<Record<Slot, Move>>;

// ------------------------------------------------------------------------------------------------ bases
//   stand: quick bump that leaves you at an advantage     down: sweep, hard knockdown, unsafe     air: from above
//   ball: everything average   wheels: fastest, long slide   tracks: slow, heavy, armoured dash   spring: lives in the air
//   chair: multi-hit spins, best backdash   robovac: collects snow while walking, good pokes, little damage

export const BASE_MOVES: Record<BaseId, () => Moves> = {
  ball: () => ({
    stB: move('stB', 'b.ball.st', 'Belly Bump', { f: [7, 4, 13], part: 'base', motion: [[3, 9, 0.28]], cancel: MED, hit: { box: [0.1, 0.35, 0.84, 1.15], dmg: 600, str: 2, adv: [5, -2] } }),
    crB: move('crB', 'b.ball.cr', 'Roll Over', { f: [9, 5, 22], part: 'base', stance: 'crouch', motion: [[4, 14, 0.5]], low: [4, 16, 0.9], hit: { box: [0.1, 0.0, 1.0, 0.45], dmg: 750, str: 3, level: 'low', adv: [0, -12], launch: [0.028, 0.072], kd: 'hard', jug: [2, 1, 0] } }),
    airB: move('airB', 'b.ball.air', 'Cannonball', { f: [8, 12, 12], part: 'base', stance: 'air', hit: { box: [-0.42, -0.15, 0.5, 0.75], dmg: 700, str: 2, level: 'over', stun: [19, 14], float: true, air: [0.024, 0.062] }, cancel: { chain: ['airH'], chainOn: 'hit', super: 'hit' } }),
  }),
  wheels: () => ({
    stB: move('stB', 'b.wheels.st', 'Wheelie', { f: [9, 4, 15], part: 'base', motion: [[4, 12, 0.42]], cancel: MED, hit: { box: [0.1, 0.4, 0.98, 1.25], dmg: 700, str: 2, adv: [3, -4] }, cues: [{ f: 4, sfx: 'wheels_rev' }] }),
    crB: move('crB', 'b.wheels.cr', 'Drift', { f: [12, 8, 21], part: 'base', stance: 'crouch', motion: [[5, 20, 1.5]], low: [4, 22, 0.95], hit: { box: [0.0, 0.0, 0.95, 0.45], dmg: 800, str: 3, level: 'low', adv: [0, -14], launch: [0.03, 0.08], kd: 'hard', jug: [2, 1, 0] }, cues: [{ f: 4, sfx: 'wheels_rev' }] }),
    airB: move('airB', 'b.wheels.air', 'Parking Violation', { f: [9, 10, 12], part: 'base', stance: 'air', hit: { box: [-0.35, -0.15, 0.6, 0.7], dmg: 680, str: 2, level: 'over', stun: [19, 14], float: true, air: [0.024, 0.062] }, cancel: { chain: ['airH'], chainOn: 'hit', super: 'hit' } }),
  }),
  tracks: () => ({
    stB: move('stB', 'b.tracks.st', 'Ram', { f: [10, 5, 17], part: 'base', motion: [[4, 13, 0.4]], cancel: MED, hit: { box: [0.1, 0.2, 0.9, 1.1], dmg: 760, str: 2, adv: [3, -4] } }),
    crB: move('crB', 'b.tracks.cr', 'Road Works', {
      f: [13, 12, 23], part: 'base', stance: 'crouch', motion: [[6, 24, 0.7]],
      hits: [13, 17, 22].map((f, i): H => ({ at: [f, f + 2], box: [0.05, 0.0, 1.0, 0.45], dmg: i === 2 ? 450 : 240, str: i === 2 ? 3 : 2, level: 'low', ...(i === 2 ? { adv: [0, -11] as [number, number], launch: [0.03, 0.07] as [number, number], kd: 'hard' as const } : { stun: [18, 15] as [number, number], push: [0.05, 0.08] as [number, number], stop: 6 }), jug: [2, 1, 0], sfx: 'hit_saw', chip: 25 })),
    }),
    airB: move('airB', 'b.tracks.air', 'Steamroller', { f: [11, 14, 14], part: 'base', stance: 'air', hit: { box: [-0.45, -0.2, 0.55, 0.7], dmg: 900, str: 3, level: 'over', stun: [21, 16], air: [0.02, -0.14], effect: 'groundbounce' } }),
  }),
  spring: () => ({
    stB: move('stB', 'b.spring.st', 'Boing', { f: [8, 4, 15], part: 'base', motion: [[4, 10, 0.3]], cancel: { special: 'contact', super: 'contact', jump: 'hit', rush: 'contact' }, hit: { box: [0.1, 0.3, 0.92, 1.4], dmg: 660, str: 2, adv: [0, -5], launch: [0.022, 0.165], jug: [1, 1, 1], sfx: 'hit_boing' }, cues: [{ f: 5, sfx: 'spring_boing' }] }),
    crB: move('crB', 'b.spring.cr', 'Trip Wire', { f: [10, 4, 21], part: 'base', stance: 'crouch', hit: { box: [0.1, 0.0, 1.2, 0.42], dmg: 700, str: 3, level: 'low', adv: [0, -12], launch: [0.026, 0.075], kd: 'hard', jug: [2, 1, 0], sfx: 'hit_boing' } }),
    airB: move('airB', 'b.spring.air', 'Pogo Stomp', { f: [7, 26, 10], part: 'base', stance: 'air', jump: { f: 6, vx: 0.045, vy: -0.155, g: 0.004 }, script: 'pogo', hit: { box: [-0.36, -0.25, 0.42, 0.5], dmg: 700, str: 2, level: 'over', stun: [17, 12], jug: [1, 1, 2], sfx: 'hit_boing' }, cues: [{ f: 5, sfx: 'spring_boing' }] }),
  }),
  chair: () => ({
    stB: move('stB', 'b.chair.st', '360° Feedback', { f: [8, 10, 15], part: 'base', motion: [[4, 18, 0.45]], cancel: MED, hits: [{ at: [8, 9], box: [-0.2, 0.35, 0.95, 1.15], dmg: 320, str: 2, stun: [17, 14], push: [0.05, 0.1], stop: 6 }, { at: [15, 17], box: [0.0, 0.35, 0.98, 1.15], dmg: 380, str: 2, adv: [4, -3] }], cues: [{ f: 3, sfx: 'chair_spin' }] }),
    crB: move('crB', 'b.chair.cr', 'Casters', { f: [11, 10, 20], part: 'base', stance: 'crouch', motion: [[4, 22, 2.1]], low: [4, 24, 0.95], hit: { box: [-0.1, 0.0, 0.92, 0.42], dmg: 720, str: 3, level: 'low', adv: [0, -15], launch: [0.028, 0.072], kd: 'hard', jug: [2, 1, 0] }, cues: [{ f: 3, sfx: 'chair_spin' }] }),
    airB: move('airB', 'b.chair.air', 'Open-Plan Office', { f: [8, 12, 11], part: 'base', stance: 'air', hit: { box: [-0.55, -0.1, 0.62, 0.7], dmg: 620, str: 2, level: 'over', stun: [19, 14], float: true, air: [0.024, 0.062] }, cancel: { chain: ['airH'], chainOn: 'hit', super: 'hit' }, cues: [{ f: 3, sfx: 'chair_spin' }] }),
  }),
  robovac: () => ({
    stB: move('stB', 'b.robovac.st', 'Bumper', { f: [6, 4, 12], part: 'base', motion: [[2, 7, 0.22]], cancel: MED, hit: { box: [0.1, 0.1, 0.82, 0.95], dmg: 460, str: 2, adv: [4, -2] } }),
    crB: move('crB', 'b.robovac.cr', 'Suction', { f: [10, 5, 20], part: 'base', stance: 'crouch', script: 'sweep', hit: { box: [0.1, 0.0, 1.32, 0.42], dmg: 650, str: 3, level: 'low', adv: [0, -10], launch: [-0.02, 0.085], kd: 'hard', jug: [2, 1, 0] }, cues: [{ f: 5, sfx: 'vacuum_loop' }] }),
    airB: move('airB', 'b.robovac.air', 'Drop Shipping', { f: [10, 12, 13], part: 'base', stance: 'air', hit: { box: [-0.42, -0.2, 0.5, 0.6], dmg: 740, str: 2, level: 'over', stun: [19, 14], float: true, air: [0.024, 0.062] }, cancel: { chain: ['airH'], chainOn: 'hit', super: 'hit' } }),
  }),
};

// ------------------------------------------------------------------------------------------------ heads (neutral special)

const beam = (o: Partial<ProjDef>, hit: Partial<HitDef> = {}): ProjDef => ({
  id: 'laser', model: 'none', kind: 'beam', x: 0.35, y: 1.44, vx: 0, w: 4.2, h: 0.1, life: 9, hits: 1,
  hit: { dmg: 880, level: 'high', str: 4, stun: [34, 23], push: [1.1, 1.0], launch: [0.085, 0.1], jug: [1, 1, 3], fx: 'hit_electric', sfx: 'hit_electric', effect: 'burn', ...hit }, ...o,
});
const carrot = (o: Partial<ProjDef> = {}): ProjDef => ({
  id: 'carrot', model: 'carrot', kind: 'linear', x: 0.6, y: 1.4, vx: 0.2, vy: -0.0035, w: 0.15, h: 0.07, life: 60, hp: 1,
  hit: { dmg: 135, level: 'mid', str: 1, stun: [17, 13], push: [0.1, 0.18], stop: 3, guard: 70, jug: [1, 0, 2], chip: 10, sfx: 'hit_stab' }, ...o,
});

export const HEAD_MOVES: Record<HeadId, () => Move[]> = {
  carrot: () => {
    const m = move('spN', 'h.carrot', 'Nose Job', { f: [14, 5, 25], part: 'head', motion: [[5, 16, 1.25]], cancel: SP, hit: { box: [0.1, 0.95, 0.98, 1.6], dmg: 900, str: 4, adv: [0, -11], launch: [0.07, 0.1], jug: [1, 1, 3], chip: 80, sfx: 'hit_stab' }, info: 'Lunging headbutt, nose first' });
    return [m, od(m, 'spN+', 'Plastic Surgery', { motion: [[3, 13, 1.9]], inv: [[1, 12, 'proj']] }, (h) => ({ ...h, from: 11, to: 15, dmg: 1250, launch: [0.11, 0.12], effect: 'wallbounce', kd: 'hard' }))];
  },
  laser: () => {
    const m = move('spN', 'h.laser', 'Laser Eyes', { f: [21, 1, 38], part: 'head', cancel: SP, proj: [[21, beam({})]], cues: [{ f: 4, sfx: 'laser_charge' }, { f: 21, sfx: 'laser_beam' }], info: 'Full screen beam at head height. Can be ducked' });
    return [m, od(m, 'spN+', 'LASIK', { total: 58, proj: [[17, beam({ y: 0.95, h: 0.75, life: 14 }, { level: 'mid', dmg: 1400, kd: 'hard', launch: [0.1, 0.13], stun: [38, 26] })]], cues: [{ f: 2, sfx: 'laser_charge' }, { f: 17, sfx: 'laser_beam' }] })];
  },
  chili: () => {
    const mk = (n: number, reach: number, d: number): H[] => Array.from({ length: n }, (_, i): H => ({ at: [15 + i * 5, 17 + i * 5], box: [0.3, 0.5, reach, 1.6], dmg: d, str: i === n - 1 ? 4 : 2, stop: 4, fx: 'hit_fire', sfx: 'hit_fire', effect: 'burn', chip: 40, guard: 130, jug: [1, i === n - 1 ? 1 : 0, 3], ...(i === n - 1 ? { adv: [0, -5] as [number, number], launch: [0.07, 0.11] as [number, number] } : { stun: [18, 15] as [number, number], push: [0.12, 0.18] as [number, number] }) }));
    const m = move('spN', 'h.chili', 'Hot Take', { f: [15, 18, 24], part: 'head', hits: mk(4, 1.75, 240), dis: 0.7, cost: { hp: 110 }, cancel: SP, whoosh: null, cues: [{ f: 13, sfx: 'fire_breath' }], info: 'Fire breath. Burns him, melts you a little' });
    return [m, od(m, 'spN+', 'Scorching Hot Take', { hits: move('spN', 'x', 'x', { f: [13, 24, 22], hits: mk(5, 2.5, 280) }).hits, total: 60, cost: { hp: 200 } })];
  },
  pot: () => {
    const m = move('spN', 'h.pot', 'Cast-Iron Argument', { f: [18, 4, 24], part: 'head', motion: [[6, 20, 1.6]], armor: [3, 21, 1], cancel: SP, hit: { box: [0.1, 0.8, 1.0, 1.7], dmg: 1180, str: 4, adv: [0, -11], launch: [0.085, 0.09], jug: [1, 1, 3], fx: 'hit_bonk', sfx: 'hit_bonk', word: 'DONG!' }, info: 'Armoured headbutt, takes one hit' });
    return [m, od(m, 'spN+', 'Cast-Iron Debate', { armor: [1, 21, 3], motion: [[4, 20, 2.2]] }, (h) => ({ ...h, dmg: 1500, effect: 'crumple', launch: undefined }))];
  },
  gatling: () => {
    const shots = (from: number, n: number, gap: number): [number, ProjDef][] => Array.from({ length: n }, (_, i) => [from + i * gap, carrot({ y: 1.42 - (i % 3) * 0.05 })]);
    const m = move('spN', 'h.gatling', 'Five a Day', { f: [14, 25, 18], part: 'head', cancel: SP, proj: shots(14, 5, 6), loop: { btn: 'SP', from: 32, to: 38, n: 7 }, cues: [{ f: 8, sfx: 'gatling' }], info: 'Hold to keep shooting vegetables' });
    return [m, od(m, 'spN+', 'Ten a Day', { total: 58, loop: undefined, proj: Array.from({ length: 10 }, (_, i) => [12 + i * 3, carrot({ y: 1.45 - (i % 5) * 0.17, vx: 0.24, hp: 2, hit: { ...carrot().hit, dmg: 150, jug: [1, 0, 3] } })] as [number, ProjDef]) })];
  },
};

// ------------------------------------------------------------------------------------------------ backs (down + special)

const mortar = (vx: number, o: Partial<ProjDef> = {}): ProjDef => ({
  id: 'mortar', model: 'rocket', kind: 'arc', x: -0.25, y: 1.5, vx, vy: 0.185, g: 0.0082, w: 0.14, h: 0.14, life: 120, blast: 0.68,
  hit: { dmg: 440, level: 'mid', str: 3, stun: [26, 20], push: [0.5, 0.5], launch: [0.02, 0.15], jug: [1, 1, 2], fx: 'firework', sfx: 'firework_burst', chip: 40 }, ...o,
});
const elf = (o: Partial<ProjDef> = {}): ProjDef => ({
  id: 'elf', model: 'elf', kind: 'ground', x: 0.5, y: 0.6, vx: 0.072, vy: 0.04, g: 0.008, w: 0.24, h: 0.34, life: 130, hp: 1, arm: 6,
  hit: { dmg: 560, level: 'mid', str: 3, stun: [25, 19], push: [0.6, 0.6], launch: [0.03, 0.13], jug: [1, 1, 2] }, ...o,
});

export const BACK_MOVES: Record<BackId, () => Move[]> = {
  scarf: () => {
    const m = move('spD', 'k.scarf', 'Scarf-Copter', {
      f: [6, 16, 24], part: 'back', jump: { f: 8, vx: 0.018, vy: 0.155, g: 0.0082 }, landing: 17, inv: [[1, 12, 'air'], [1, 7, 'throw']], cancel: SP,
      hits: [{ at: [6, 9], box: [-0.2, 0.5, 0.85, 2.0], dmg: 780, str: 4, adv: [0, -26], launch: [0.02, 0.165], jug: [1, 1, 3], stun: [30, 14] }, ...[13, 18].map((f): H => ({ at: [f, f + 2], box: [-0.6, 0.6, 0.85, 2.1], dmg: 260, str: 2, air: [0.022, 0.1], jug: [1, 0, 6], stun: [24, 12], stop: 5 }))],
      cues: [{ f: 4, sfx: 'scarf_copter' }], info: 'Rising anti-air. Very unsafe when blocked',
    });
    return [m, od(m, 'spD+', 'Turbo Scarf-Copter', { inv: [[1, 13, 'all']], jump: { f: 7, vx: 0.026, vy: 0.17, g: 0.0082 } }, (h, i) => ({ ...h, dmg: i === 0 ? 800 : 380 }))];
  },
  rocket: () => {
    const m = move('spD', 'k.rocket', 'Lift-Off', {
      f: [8, 11, 24], part: 'back', jump: { f: 7, vx: 0.105, vy: 0.13, g: 0.0078 }, landing: 12, inv: [[1, 11, 'air']], cancel: SP,
      hit: { box: [0.0, 0.7, 0.98, 1.9], dmg: 1300, str: 4, stun: [30, 14], launch: [0.05, 0.16], jug: [1, 1, 3] }, cues: [{ f: 3, sfx: 'rocket_ignite' }, { f: 7, vfx: 'rocket_boost', y: 0.6, x: -0.3 }], info: 'Flying headbutt, diagonally up',
    });
    const dive = move('spA', 'k.rocket.air', 'Re-Entry', { f: [10, 30, 10], part: 'back', stance: 'air', jump: { f: 9, vx: 0.13, vy: -0.11, g: 0.002 }, landing: 13, hit: { box: [0.0, -0.1, 0.8, 0.95], dmg: 900, str: 4, level: 'over', stun: [24, 14], air: [0.05, 0.1], jug: [1, 1, 2] }, cues: [{ f: 5, sfx: 'rocket_ignite' }] });
    return [m, od(m, 'spD+', 'Moon Landing', { inv: [[1, 14, 'all']] }, (h) => ({ ...h, dmg: 1650, kd: 'hard', fx: 'explosion', sfx: 'explosion' })), dive];
  },
  tesla: () => {
    const m = move('spD', 'k.tesla', 'Static Shock', {
      f: [10, 14, 20], part: 'back', cancel: SP, whoosh: null, hit: { box: [-0.95, 0.0, 1.0, 2.0], dmg: 850, str: 4, adv: [10, -7], push: [0.25, 0.8], stop: 18, effect: 'shock', fx: 'hit_electric', sfx: 'hit_electric', jug: [1, 1, 3], air: [0.01, 0.12], chip: 60 },
      dis: 0.2, cues: [{ f: 3, sfx: 'tesla_charge' }, { f: 10, vfx: 'electric_aura', y: 1 }, { f: 10, sfx: 'tesla_zap' }], info: 'Electric aura. Stuns long enough for a follow-up',
    });
    return [m, od(m, 'spD+', 'Tangled Again', { inv: [[1, 12, 'strike']] }, (h) => ({ ...h, from: 9, to: 24, box: [-1.35, 0, 1.4, 2.5], dmg: 1100, adv: [17, -2] }))];
  },
  fireworks: () => {
    const m = move('spD', 'k.fireworks', 'Leftover Mortar', { f: [17, 13, 20], part: 'back', cancel: SP, proj: [[17, mortar(0.034)], [23, mortar(0.06)], [29, mortar(0.088)]], cues: [{ f: 15, sfx: 'firework_launch' }, { f: 21, sfx: 'firework_launch' }, { f: 27, sfx: 'firework_launch' }], info: 'Three rockets that land in front of you, one after the other' });
    return [m, od(m, 'spD+', 'Grand Finale', { proj: [0.024, 0.042, 0.06, 0.078, 0.096].map((vx, i) => [12 + i * 5, mortar(vx, { hit: { ...mortar(0).hit, dmg: 650 } })] as [number, ProjDef]), total: 48 })];
  },
  sack: () => {
    const m = move('spD', 'k.sack', 'Mystery Present', { f: [15, 1, 27], part: 'back', cancel: SP, proj: [[15, 'random']], cues: [{ f: 8, sfx: 'gift_throw' }], info: 'Could be a bomb. Could be socks' });
    return [m, od(m, 'spD+', 'Christmas Eve', { proj: [[10, 'random'], [18, 'random'], [26, 'random']], total: 44 })];
  },
  elf: () => {
    const m = move('spD', 'k.elf', 'Zero-Hour Contract', { f: [17, 1, 24], part: 'back', cancel: SP, proj: [[17, elf()]], cues: [{ f: 15, sfx: 'elf_launch' }], info: 'An elf runs at the enemy. He is not insured' });
    return [m, od(m, 'spD+', 'Mass Hiring', { proj: [[12, elf({ vx: 0.095 })], [20, elf({ vx: 0.075 })], [28, elf({ vx: 0.055 })]], total: 46 })];
  },
};

// ------------------------------------------------------------------------------------------------ everybody

const snowball: ProjDef = {
  id: 'snowball', model: 'snowball', kind: 'linear', x: 0.75, y: 1.08, vx: 0.1, w: 0.15, h: 0.15, life: 130, hp: 1, snow: SNOW.ballCost[0], onEnd: 'splash',
  hit: { dmg: 550, level: 'mid', str: 2, stun: [25, 18], push: [0.6, 0.65], jug: [1, 1, 2], fx: 'snowball_hit', sfx: 'snowball_hit', guard: 250 },
};

export function universalMoves(): Moves {
  const ball = move('spB', 'u.snowball', 'Snowball', { f: [14, 1, 28], part: 'body', proj: [[14, snowball]], charge: { btn: 'SP', at: 10, max: 46, levels: [0, 20, 44] }, cost: { hp: SNOW.ballCost[0] }, cancel: SP, cues: [{ f: 3, sfx: 'snowball_charge' }, { f: 14, sfx: 'snowball_throw' }], info: 'Costs a bit of you. Hold to make it bigger' });
  const roll: H[] = [9, 14, 19, 24, 29, 34].map((f) => ({ at: [f, f + 3], box: [-0.2, 0.0, 0.95, 1.6], dmg: 215, str: 3, stun: [26, 20], push: [0.55, 0.5], stop: 4, jug: [1, 0, 99], air: [0.1, 0.055], minScale: 0.3, guard: 120 } as H));
  roll.push({ at: [40, 43], box: [-0.2, 0.0, 1.1, 1.8], dmg: 640, str: 4, adv: [0, -24], launch: [0.1, 0.16], kd: 'hard', jug: [1, 1, 99], minScale: 0.3, stop: 18, guard: 600 });
  return {
    spB: ball,
    'spB+': od(ball, 'spB+', 'Ice Ball', { charge: undefined, cost: { hp: 100 }, total: 36, proj: [[11, { ...snowball, id: 'snowball_ice', vx: 0.165, hp: 2, hits: 2, gap: 8, scale: 1.2, hit: { ...snowball.hit, dmg: 480, effect: 'freeze', launch: [0.05, 0.12], jug: [1, 1, 4], str: 3 } }]] }),
    impact: move('impact', 'u.impact', 'Snow Impact', {
      f: [26, 3, 34], part: 'body', motion: [[12, 27, 1.5]], armor: [1, 28, 2], cost: { frost: FROST.impact }, whoosh: 'whoosh_huge', cancel: {}, cues: [{ f: 1, sfx: 'impact_charge', vfx: 'impact_charge', y: 1.1 }],
      hit: { box: [0.1, 0.3, 1.35, 1.6], dmg: 850, str: 4, adv: [12, -4], push: [1.8, 1.5], effect: 'wallsplat', fx: 'impact_hit', sfx: 'impact_hit', guard: FROST.impactBlocked, stop: 20, jug: [1, 1, 2], air: [0.12, 0.1], pc: { effect: 'crumple' }, ch: { effect: 'crumple' } },
      info: 'Absorbs two hits. Breaks guards at the wall',
    }),
    reversal: move('reversal', 'u.reversal', 'Melt Reversal', { f: [16, 4, 30], part: 'body', inv: [[1, 20, 'all']], cost: { frost: FROST.reversal }, motion: [[10, 18, 0.5]], hit: { box: [0.0, 0.2, 1.35, 1.7], dmg: 450, str: 4, adv: [0, -8], launch: [0.1, 0.1], fx: 'block_heavy', sfx: 'guard_break' }, info: 'Press Impact while blocking' }),
    throw: finalize({ id: 'u.throw', name: 'Throw', slot: 'throw', stance: 'stand', part: 'body', total: 30, hits: [], grab: { from: 5, to: 7, range: 1.0, dmg: 1200, id: 'throw' }, hurt: [[4, 22, [0.1, 0.8, 0.75, 1.3]]], cues: [{ f: 2, sfx: 'throw_grab' }], info: 'Hold back to throw behind you. Press Throw to escape' }),
    rage1: move('rage1', 'u.rage1', 'Snowball Effect', { f: [9, 35, 34], part: 'body', flash: 44, cost: { rage: 1000 }, inv: [[1, 13, 'all']], motion: [[8, 42, 5.2]], hits: roll, cancel: {}, voice: false, whoosh: null, cues: [{ f: 1, voice: 'super' }, { f: 6, sfx: 'snowball_big_roll' }], info: 'Level 1: become a giant snowball' }),
    rage2: critMass(),
    taunt: finalize({ id: 'u.taunt', name: 'Taunt', slot: 'taunt', stance: 'stand', part: 'body', total: 84, hits: [], script: 'taunt', cues: [{ f: 8, voice: 'taunt' }], info: 'Finishing it fills some Rage. And hurts feelings' }),
  };
}
