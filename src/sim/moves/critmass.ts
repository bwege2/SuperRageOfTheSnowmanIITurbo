// Critical Mass (Kritische Masse, M3): Rage level 2 for everybody, the snowman with any parts and the whole roster.
// A snowball is bowled along the floor. It rolls the opponent up, grows with every hit (and with every blow its owner
// adds) and ends as a small avalanche that buries him for a moment. The rolling and growing is in step.ts (critmass*).
import type { HitDef, Move, ProjDef } from '../types.ts';
import { move } from './build.ts';

/** hits of the ball, growth per hit (scale, damage level), growth per own blow, speed while it carries somebody,
 *  frames under the avalanche, snow that stays behind, combo scaling added by the avalanche (what follows is cheap) */
export const CRIT = { hits: 6, grow: 0.17, v: 0.3, feed: 0.1, feedV: 0.12, speed: 0.085, carry: 0.05, bury: 52, pile: 420, maxScale: 2.8, cost: 2000, scale: 5 };
export const CRIT_BALL: ProjDef = {
  id: 'critmass', model: 'snowball', kind: 'ground', x: 0.7, y: 0.3, vx: CRIT.speed, g: 0.02, w: 0.3, h: 0.3, life: 200, hp: 9, hits: CRIT.hits, gap: 9, scale: 1.1, snow: 160,
  hit: { dmg: 200, level: 'mid', str: 3, stun: [34, 24], push: [0.05, 0.45], jug: [1, 0, 99], air: [0.02, 0.07], minScale: 0.45, guard: 160, chip: 40, fx: 'snowball_hit', sfx: 'snowball_hit', rageMul: 0 },
};
/** the end: cannot be blocked (he is inside the ball anyway) */
export const CRIT_AVALANCHE: HitDef = { from: 1, to: 1, box: [0, 0, 0, 0], dmg: 520, level: 'mid', str: 4, unblockable: true, stun: [CRIT.bury, 0], push: [0, 0], jug: [1, 0, 99], minScale: 0.5, fx: 'snow_burst', sfx: 'snowball_hit', stop: 16, rageMul: 0 };

export function critMass(): Move {
  return move('rage2', 'u.rage2', 'Critical Mass', {
    f: [12, 1, 32], part: 'armR', flash: 40, cost: { rage: CRIT.cost }, inv: [[1, 12, 'all']], proj: [[12, CRIT_BALL]], cancel: {}, voice: false,
    cues: [{ f: 1, voice: 'super' }, { f: 4, sfx: 'snowball_charge' }, { f: 12, sfx: 'snowball_big_roll' }],
    info: 'Level 2: bowls a snowball that rolls him up, grows with every hit and ends as an avalanche',
  });
}
