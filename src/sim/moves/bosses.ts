// Move sets of the six bosses. Same slots as everybody else, so the same computer player (and later the human player)
// can use them. Boss moves hit harder and reach further, but they announce themselves: long startup, long recovery.
import type { BossId } from '../../assets/contracts.ts';
import type { FighterDef, HitDef, Move, ProjDef, Slot } from '../types.ts';
import { finalize, move, od, type H, type Spec } from './build.ts';
import { universalMoves } from './parts.ts';

type Set = Partial<Record<Slot, Move>>;
const LIGHT: Slot[] = ['stL', 'crL', 'stB', 'stH', 'crH', 'crB'];
const L = { chain: LIGHT, special: 'contact', super: 'contact' } as const, HV = { special: 'contact', super: 'contact' } as const, SP = { super: 'contact' } as const;
const JC = { jump: 'hit', special: 'hit', super: 'contact' } as const;
const proj = (id: string, o: Partial<ProjDef>, hit: Partial<HitDef> & { dmg: number }): ProjDef => ({ id, model: 'none', kind: 'linear', x: 0.8, y: 1.1, vx: 0.1, w: 0.16, h: 0.16, life: 130, hit: { level: 'mid', str: 3, stun: [25, 18], push: [0.6, 0.6], jug: [1, 1, 2], ...hit }, ...o });
/** projectiles that appear at the opponent's position (script "atfoe") or fall from the sky ("rain"), by slot */
export const FOE_PROJ: Record<string, ProjDef> = {
  spD: proj('pillar', { model: 'flame', kind: 'static', y: 0.9, w: 0.42, h: 1, life: 66, arm: 34, hits: 1, scale: 2.4, hp: 9 }, { dmg: 900, str: 4, launch: [0.01, 0.19], effect: 'burn', fx: 'hit_fire', sfx: 'hit_fire', stun: [34, 24] }),
  rain: proj('egg', { model: 'egg', kind: 'arc', vx: 0, vy: -0.02, g: 0.0035, w: 0.15, h: 0.17, blast: 0.6 }, { dmg: 420, stun: [24, 18], launch: [0.01, 0.13], fx: 'egg', sfx: 'egg_splat', chip: 60 }),
};

/** light, low, air normals from a few numbers */
function basics(p: string, part: Spec['part'], n: [string, string, string], f: [number, number, number], dmg: number, reach: number, adv: [number, number], h: Partial<H> = {}): Set {
  const base = { str: 1 as const, adv, ...h };
  return {
    stL: move('stL', `${p}.l.st`, n[0], { f, part, cancel: { ...L, chain: [...LIGHT] }, hit: { ...base, box: [0.15, 0.9, reach, 1.45], dmg } }),
    crL: move('crL', `${p}.l.cr`, n[1], { f, part, stance: 'crouch', cancel: { ...L, chain: [...LIGHT] }, hit: { ...base, adv: [adv[0] - 2, adv[1] - 2], box: [0.15, 0.1, reach * 0.95, 0.55], dmg: Math.round(dmg * 0.85), level: 'low' } }),
    airL: move('airL', `${p}.l.air`, n[2], { f: [f[0], 8, f[2]], part, stance: 'air', cancel: { chain: ['airL', 'airB', 'airH'], chainOn: 'contact' }, hit: { ...base, adv: undefined, stun: [15, 11], level: 'over', float: true, air: [0.024, 0.062], box: [0, 0, reach * 0.92, 1.05], dmg } }),
  };
}
const air = (p: string, name: string, f: [number, number, number], dmg: number, reach: number, h: Partial<H> = {}): Move =>
  move('airH', `${p}.r.air`, name, { f, part: 'armR', stance: 'air', cancel: { super: 'hit' }, hit: { box: [0, -0.2, reach, 1.0], dmg, str: 3, level: 'over', stun: [21, 15], air: [0.03, -0.17], effect: 'groundbounce', kd: 'soft', ...h } });
const bump = (p: string, name: string, f: [number, number, number], dmg: number, reach: number, adv: [number, number], x: Partial<Spec> = {}): Move =>
  move('stB', `${p}.b.st`, name, { f, part: 'base', motion: [[3, f[0] + 2, 0.35]], cancel: { chain: ['stH', 'crH', 'crB'], ...HV }, hit: { box: [0.1, 0.3, reach, 1.2], dmg, str: 2, adv }, ...x });
const sweep = (p: string, name: string, f: [number, number, number], dmg: number, reach: number, adv: number, x: Partial<Spec> = {}): Move =>
  move('crB', `${p}.b.cr`, name, { f, part: 'base', stance: 'crouch', hit: { box: [0.1, 0, reach, 0.45], dmg, str: 3, level: 'low', adv: [0, adv], launch: [0.03, 0.075], kd: 'hard', jug: [2, 1, 0] }, ...x });
const dropB = (p: string, name: string, dmg: number): Move => move('airB', `${p}.b.air`, name, { f: [8, 14, 12], part: 'base', stance: 'air', hit: { box: [-0.45, -0.2, 0.55, 0.8], dmg, str: 2, level: 'over', stun: [19, 14], float: true, air: [0.024, 0.062] } });
const rage = (id: string, name: string, s: Spec): Move => move('rage1', id, name, { flash: 48, cost: { rage: 1000 }, inv: [[1, 14, 'all']], part: 'body', voice: false, cancel: {}, ...s, cues: [{ f: 1, voice: 'super' }, ...(s.cues ?? [])] });

// ------------------------------------------------------------------------------------------------ Steve
const salt = (vx: number, big = false): ProjDef => proj(big ? 'salt+' : 'salt', { model: 'salt', kind: 'arc', x: 0.3, y: 1.7, vx, vy: 0.11, g: 0.007, w: 0.14, h: 0.14 }, { dmg: 380, str: 2, stun: [20, 15], push: [0.3, 0.35], fx: 'salt', sfx: 'salt_spray' });
const steve = (): Set => {
  const shake = move('spN', 'steve.sp', 'Pass the Salt', { f: [20, 17, 22], part: 'body', cancel: SP, proj: [[20, salt(0.03)], [26, salt(0.055)], [32, salt(0.085)]], cues: [{ f: 14, sfx: 'salt_spray' }], info: 'Salt stays on the floor and melts you' });
  const rush = move('spF', 'steve.spf', 'Tryhard Rush', { f: [18, 22, 28], part: 'base', cancel: SP, motion: [[12, 40, 2.8]], cues: [{ f: 6, sfx: 'chair_spin' }], hits: [18, 25, 32].map((f, i): H => ({ at: [f, f + 3], box: [-0.4, 0.2, 1.0, 1.5], dmg: i === 2 ? 600 : 320, str: i === 2 ? 4 : 3, jug: [1, 1, 3], ...(i === 2 ? { adv: [0, -13] as [number, number], launch: [0.1, 0.11] as [number, number], effect: 'wallbounce' as const } : { stun: [22, 17] as [number, number], push: [0.15, 0.2] as [number, number], stop: 7 }) })), info: 'Chair first, questions later' });
  const smash: H[] = [10, 17, 24, 31, 38].map((f) => ({ at: [f, f + 3], box: [0, 0.1, 1.7, 2.1], dmg: 330, str: 3, stun: [26, 20], push: [0.1, 0.25], stop: 7, jug: [1, 0, 99], air: [0.02, 0.07], minScale: 0.3, guard: 160 } as H));
  smash.push({ at: [50, 54], box: [0, 0, 2.0, 2.2], dmg: 900, str: 4, adv: [0, -30], launch: [0.1, 0.16], kd: 'hard', effect: 'groundbounce', jug: [1, 1, 99], minScale: 0.3, word: 'ALT+F4!' });
  return {
    ...basics('steve', 'armL', ['Left Click', 'Low Ping', 'Scroll Wheel'], [7, 3, 12], 330, 1.45, [2, -4], { sfx: 'hit_medium' }),
    stH: move('stH', 'steve.r.st', 'Keyboard Warrior', { f: [14, 3, 23], part: 'armR', dis: 0.3, cancel: HV, hit: { box: [0.2, 0.8, 1.55, 1.5], dmg: 1050, str: 3, adv: [2, -8], word: 'QWERTZ!' } }),
    crH: move('crH', 'steve.r.cr', 'Caps Lock', { f: [11, 5, 25], part: 'armR', stance: 'crouch', inv: [[6, 12, 'air']], cancel: JC, hit: { box: [0.05, 0.5, 1.1, 2.3], dmg: 900, str: 3, adv: [0, -14], launch: [0.02, 0.19], jug: [1, 1, 1] } }),
    fwH: move('fwH', 'steve.r.fw', 'Escape Key', { f: [27, 4, 26], part: 'armR', motion: [[12, 27, 0.7]], whoosh: 'whoosh_huge', hit: { box: [0.1, 0, 1.6, 2.1], dmg: 1350, str: 4, level: 'over', adv: [0, -9], launch: [0.03, 0.1], effect: 'groundbounce', kd: 'hard' } }),
    airH: air('steve', 'Aerial Reload', [10, 5, 15], 850, 1.3), stB: bump('steve', 'Chair Check', [8, 4, 15], 620, 0.95, [4, -4]), crB: sweep('steve', 'Disconnect', [11, 5, 23], 780, 1.15, -14, { motion: [[5, 15, 0.8]] }), airB: dropB('steve', 'Noob Drop', 700),
    spN: shake, 'spN+': od(shake, 'spN+', 'Dead Sea', { proj: [[14, salt(0.02, true)], [18, salt(0.045, true)], [22, salt(0.07, true)], [26, salt(0.095, true)]] }), spF: rush, 'spF+': od(rush, 'spF+', 'Pay to Win', { armor: [1, 34, 3] }, (h) => ({ ...h, dmg: Math.round(h.dmg * 1.35) })),
    spD: move('spD', 'steve.spd', 'RGB Burst', { f: [9, 8, 30], part: 'body', inv: [[1, 12, 'air']], cancel: SP, hit: { box: [-0.9, 0.2, 1.0, 2.5], dmg: 950, str: 4, adv: [0, -20], launch: [0.04, 0.17], jug: [1, 1, 3], fx: 'hit_electric', sfx: 'hit_electric' }, cues: [{ f: 9, vfx: 'electric_aura', y: 1.1 }] }),
    rage1: rage('steve.rage', 'RAGE QUIT', { f: [10, 45, 42], part: 'armR', motion: [[6, 50, 1.6]], hits: smash }),
  };
};

// ------------------------------------------------------------------------------------------------ Günther
const guenther = (): Set => {
  const fire = (n: number, reach: number, d: number): H[] => Array.from({ length: n }, (_, i): H => ({ at: [19 + i * 6, 22 + i * 6], box: [0.3, 0.5, reach, 1.8], dmg: d, str: i === n - 1 ? 4 : 2, stop: 4, fx: 'hit_fire', sfx: 'hit_fire', effect: 'burn', chip: 45, jug: [1, i === n - 1 ? 1 : 0, 3], ...(i === n - 1 ? { adv: [0, -10] as [number, number], launch: [0.08, 0.11] as [number, number] } : { stun: [20, 16] as [number, number], push: [0.1, 0.15] as [number, number] }) }));
  const flambe = move('spN', 'guenther.sp', 'Flambé', { f: [19, 22, 26], part: 'head', cancel: SP, hits: fire(4, 2.2, 260), dis: 0.9, whoosh: null, cues: [{ f: 6, sfx: 'gulp' }, { f: 17, sfx: 'fire_breath' }], info: 'Mulled wine, 80 percent' });
  const stumble = move('spF', 'guenther.spf', 'Drunken Master', { f: [21, 5, 28], part: 'body', inv: [[5, 16, 'strike']], motion: [[4, 12, 0.5], [13, 25, 1.9]], cancel: SP, hit: { box: [0, 0.1, 1.2, 1.5], dmg: 1250, str: 4, adv: [0, -14], launch: [0.08, 0.1], kd: 'hard', word: 'HICKS!' }, info: 'Evades, then falls on you' });
  return {
    ...basics('guenther', 'armL', ['Cheers', 'Low Cheers', 'Foam Party'], [7, 3, 12], 380, 1.2, [3, -3], { sfx: 'hit_bonk', fx: 'splash_wine' }),
    stH: move('stH', 'guenther.r.st', 'Last Orders', { f: [13, 4, 23], part: 'armR', cancel: HV, dis: 0.25, hit: { box: [0.2, 0.7, 1.6, 1.5], dmg: 1050, str: 3, adv: [3, -7] } }),
    crH: move('crH', 'guenther.r.cr', 'Bratwurst Uppercut', { f: [11, 4, 25], part: 'armR', stance: 'crouch', inv: [[6, 12, 'air']], cancel: JC, hit: { box: [0.05, 0.5, 1.15, 2.3], dmg: 900, str: 3, adv: [0, -14], launch: [0.02, 0.19], jug: [1, 1, 1] } }),
    fwH: move('fwH', 'guenther.r.fw', 'Keg Stand', { f: [26, 4, 25], part: 'body', motion: [[12, 26, 1.2]], whoosh: 'whoosh_huge', hit: { box: [-0.1, 0, 1.2, 1.8], dmg: 1350, str: 4, level: 'over', adv: [0, -8], launch: [0.03, 0.09], effect: 'groundbounce', kd: 'hard', guard: 900 } }),
    airH: air('guenther', 'Happy Landing', [10, 6, 16], 900, 1.2), stB: bump('guenther', 'Beer Belly', [9, 4, 15], 700, 0.98, [4, -3]), crB: sweep('guenther', 'Roll Out the Barrel', [15, 12, 26], 900, 1.0, -15, { motion: [[8, 27, 2.2]] }), airB: dropB('guenther', 'Barrel Bomb', 800),
    spN: flambe, 'spN+': od(flambe, 'spN+', 'Crème Brûlée', { hits: move('spN', 'x', 'x', { f: [19, 28, 26], hits: fire(5, 3.0, 320) }).hits, total: 74 }), spF: stumble, 'spF+': od(stumble, 'spF+', 'Very Drunken Master', { inv: [[3, 20, 'all']] }, (h) => ({ ...h, dmg: 1600 })),
    spD: finalize({ id: 'guenther.spd', name: 'One for the Road', slot: 'spD', stance: 'stand', part: 'armL', total: 78, hits: [], script: 'drink', cues: [{ f: 18, sfx: 'gulp' }, { f: 34, sfx: 'gulp' }, { f: 50, sfx: 'burp', vfx: 'burp', y: 1.5, x: 0.3 }], info: 'Heals if nobody stops him' }),
    spB: move('spB', 'guenther.spb', 'Empties', { f: [18, 1, 28], part: 'armL', cancel: SP, proj: [[18, proj('gift_wine', { model: 'bottle', kind: 'arc', vx: 0.085, vy: 0.11, g: 0.0075 }, { dmg: 600, effect: 'burn', launch: [0.03, 0.11], fx: 'splash_wine', sfx: 'hit_fire' })]], cues: [{ f: 14, sfx: 'whoosh_heavy' }] }),
    rage1: rage('guenther.rage', 'HAPPY HOUR', { f: [13, 50, 34], part: 'head', dis: 2, hits: [...[13, 20, 27, 34, 41].map((f): H => ({ at: [f, f + 4], box: [0.2, 0.1, 4.2, 2.0], dmg: 330, str: 3, stun: [26, 22], push: [0.2, 0.25], stop: 4, effect: 'burn', fx: 'hit_fire', sfx: 'hit_fire', chip: 80, jug: [1, 0, 99], air: [0.05, 0.06], minScale: 0.3 })), { at: [52, 56], box: [0.2, 0, 4.4, 2.2], dmg: 800, str: 4, adv: [0, -16], launch: [0.12, 0.14], kd: 'hard', effect: 'burn', fx: 'explosion', sfx: 'explosion', jug: [1, 1, 99], minScale: 0.3 }], cues: [{ f: 8, sfx: 'gulp' }, { f: 12, sfx: 'fire_breath' }] }),
  };
};

// ------------------------------------------------------------------------------------------------ Harald
const egg = (vx: number, vy: number): ProjDef => proj('egg', { model: 'egg', kind: 'arc', x: 0.5, y: 1.4, vx, vy, g: 0.0075, w: 0.14, h: 0.16, blast: 0.65 }, { dmg: 520, launch: [0.03, 0.13], fx: 'egg', sfx: 'egg_splat', chip: 50 });
const bunny = (): Set => {
  const toss = move('spN', 'bunny.sp', 'Hard-Boiled', { f: [14, 13, 20], part: 'armL', cancel: SP, proj: [[14, egg(0.07, 0.1)], [26, egg(0.105, 0.09)]], cues: [{ f: 11, sfx: 'egg_throw' }, { f: 23, sfx: 'egg_throw' }], info: 'Two explosive eggs' });
  const steal = finalize({ id: 'bunny.spf', name: 'Got Your Nose', slot: 'spF', stance: 'stand', part: 'armL', total: 50, hits: [], motion: [[8, 18, 1.5]], grab: { from: 17, to: 21, range: 1.15, dmg: 1000, id: 'nose' }, hurt: [[14, 30, [0.1, 0.8, 0.9, 1.4]]], cues: [{ f: 6, sfx: 'bunny_hop' }, { f: 12, voice: 'laugh' }], info: 'Steals your nose: no head special for eight seconds' });
  const dig = move('spD', 'bunny.spd', 'Down the Rabbit Hole', { f: [38, 5, 26], part: 'body', script: 'burrow', inv: [[8, 36, 'all']], cancel: SP, hit: { box: [-0.5, 0.1, 0.9, 2.2], dmg: 1000, str: 4, adv: [0, -16], launch: [0.015, 0.2], jug: [1, 1, 3] }, cues: [{ f: 8, sfx: 'snow_chunk', vfx: 'snow_burst', y: 0.2 }, { f: 36, sfx: 'snow_chunk', vfx: 'snow_burst', y: 0.2, scale: 1.4 }], info: 'Gone. And then he is not' });
  return {
    ...basics('bunny', 'armL', ['Thump', 'Ankle Biter', 'Hop Slap'], [5, 3, 9], 290, 1.15, [4, -1]),
    stH: move('stH', 'bunny.r.st', 'Carrot Cake', { f: [10, 3, 19], part: 'armR', dis: 0.3, cancel: HV, hit: { box: [0.2, 0.8, 1.6, 1.45], dmg: 880, str: 3, adv: [3, -5] } }),
    crH: move('crH', 'bunny.r.cr', 'Rabbit Punch', { f: [8, 5, 23], part: 'armR', stance: 'crouch', inv: [[4, 10, 'air']], cancel: JC, hit: { box: [0.05, 0.6, 1.0, 2.4], dmg: 820, str: 3, adv: [0, -13], launch: [0.018, 0.195], jug: [1, 1, 1] } }),
    fwH: move('fwH', 'bunny.r.fw', 'Easter Monday', { f: [22, 5, 18], part: 'body', jump: { f: 7, vx: 0.075, vy: 0.14, g: 0.0155 }, landing: 13, hit: { box: [-0.2, -0.2, 0.8, 1.0], dmg: 950, str: 3, level: 'over', stun: [26, 19] }, cues: [{ f: 7, sfx: 'bunny_hop' }] }),
    airH: air('bunny', 'Chocolate Fountain', [8, 6, 13], 800, 1.25), stB: bump('bunny', 'Bunny Hop', [7, 4, 13], 560, 0.95, [5, -2], { cues: [{ f: 3, sfx: 'bunny_hop' }] }), crB: sweep('bunny', 'Egg Roll', [9, 5, 21], 720, 1.15, -12, { motion: [[4, 13, 0.7]] }), airB: dropB('bunny', 'Cottontail Bomb', 680),
    spN: toss, 'spN+': od(toss, 'spN+', 'Dozen Eggs', { proj: [0.04, 0.065, 0.09, 0.115].map((v, i) => [10 + i * 5, egg(v, 0.11 - i * 0.008)] as [number, ProjDef]) }),
    spF: steal, 'spF+': { ...steal, slot: 'spF+', name: 'Got Your Nose!!', id: 'bunny.spf+', clip: 'bunny.spf', cost: { frost: 2000 }, inv: [[1, 16, 'strike']] }, spD: dig,
    rage1: rage('bunny.rage', 'EASTER COMES EARLY', { f: [12, 1, 74], part: 'body', script: 'rain', cues: [{ f: 10, sfx: 'whistle' }] }),
  };
};

// ------------------------------------------------------------------------------------------------ Santa
const letter = (o: Partial<ProjDef> = {}, d = 650): ProjDef => proj('paper', { model: 'paper', vx: 0.115, w: 0.2, h: 0.14, hp: 2, ...o }, { dmg: d, stun: [27, 20], launch: [0.06, 0.1], effect: 'burn', fx: 'hit_fire', sfx: 'hit_fire', word: 'FIRED!', chip: 60 });
const santa = (): Set => {
  const fired = move('spN', 'santa.sp', 'You\'re Fired', { f: [19, 1, 33], part: 'armL', cancel: SP, proj: [[19, letter()]], cues: [{ f: 6, sfx: 'stamp' }, { f: 18, sfx: 'gift_throw' }], info: 'A burning letter of dismissal' });
  const take = move('spF', 'santa.spf', 'Hostile Takeover', { f: [20, 8, 30], part: 'body', armor: [6, 27, 2], motion: [[12, 28, 3.0]], cancel: SP, whoosh: 'whoosh_huge', hit: { box: [0, 0.2, 1.1, 1.6], dmg: 1300, str: 4, adv: [0, -13], launch: [0.12, 0.1], effect: 'wallbounce', kd: 'hard', guard: 900 }, cues: [{ f: 4, sfx: 'sleigh_bells' }], info: 'Armoured belly, whole arena' });
  return {
    ...basics('santa', 'armL', ['Handshake', 'Low Performer', 'Exit Interview'], [7, 3, 12], 380, 1.2, [3, -3], { sfx: 'stamp' }),
    stH: move('stH', 'santa.r.st', 'Severance Package', { f: [16, 4, 26], part: 'armR', dis: 0.35, armor: [8, 17, 1], cancel: HV, whoosh: 'whoosh_huge', hit: { box: [0.2, 0.6, 2.0, 1.6], dmg: 1250, str: 4, adv: [0, -9], launch: [0.085, 0.1] } }),
    crH: move('crH', 'santa.r.cr', 'Promotion', { f: [12, 5, 26], part: 'armR', stance: 'crouch', inv: [[7, 13, 'air']], cancel: JC, hit: { box: [0.05, 0.5, 1.3, 2.5], dmg: 1000, str: 3, adv: [0, -14], launch: [0.02, 0.2], jug: [1, 1, 1] } }),
    fwH: move('fwH', 'santa.r.fw', 'Denied', { f: [25, 4, 24], part: 'armL', motion: [[12, 25, 0.6]], hit: { box: [0.1, 0, 1.45, 2.2], dmg: 1300, str: 4, level: 'over', adv: [0, -7], launch: [0.02, 0.1], effect: 'groundbounce', kd: 'hard', word: 'DENIED!', fx: 'stamp', sfx: 'stamp' } }),
    airH: air('santa', 'Golden Parachute', [11, 6, 17], 950, 1.4), stB: bump('santa', 'Downsizing', [9, 5, 15], 760, 1.05, [4, -4]), crB: sweep('santa', 'Budget Cuts', [12, 5, 25], 850, 1.35, -14), airB: dropB('santa', 'Market Crash', 820),
    spN: fired, 'spN+': od(fired, 'spN+', 'Mass Layoff', { proj: [[15, letter({ y: 1.3 })], [22, letter({ y: 0.7, vx: 0.13 })], [29, letter({ y: 1.2, vx: 0.15 })]], total: 58 }), spF: take, 'spF+': od(take, 'spF+', 'Very Hostile Takeover', { armor: [1, 28, 4] }, (h) => ({ ...h, dmg: 1650 })),
    spD: move('spD', 'santa.spd', 'Chimney Service', { f: [64, 4, 34], part: 'body', script: 'chimney', inv: [[9, 62, 'all']], cancel: SP, whoosh: null, hit: { box: [-0.75, 0, 0.75, 1.6], dmg: 1400, str: 4, level: 'mid', adv: [0, -18], launch: [0.05, 0.17], kd: 'hard', stop: 18 }, cues: [{ f: 9, sfx: 'jump', vfx: 'snow_burst', y: 0.2 }, { f: 46, sfx: 'chimney_drop' }], info: 'Watch the shadow' }),
    spB: move('spB', 'santa.spb', 'Pink Slip', { f: [17, 1, 29], part: 'armL', cancel: SP, proj: [[17, proj('slip', { model: 'paper', kind: 'homing', x: 0.4, y: 1.6, vx: 0.05, vy: 0.04, life: 160 }, { dmg: 450, str: 2, stun: [22, 17], push: [0.3, 0.4] })]], cues: [{ f: 12, sfx: 'printer' }] }),
    rage1: rage('santa.rage', 'HO. HO. HO.', { f: [11, 44, 40], part: 'armR', motion: [[8, 46, 2.6]], whoosh: 'whoosh_huge', hits: [...[11, 25].map((f): H => ({ at: [f, f + 5], box: [-0.6, 0, 2.0, 2.2], dmg: 620, str: 4, stun: [34, 26], push: [0.3, 0.4], stop: 12, jug: [1, 0, 99], air: [0.03, 0.12], minScale: 0.3, word: 'HO!' })), { at: [44, 50], box: [-0.6, 0, 2.2, 2.4], dmg: 1300, str: 4, adv: [0, -24], launch: [0.13, 0.15], effect: 'wallbounce', kd: 'hard', jug: [1, 1, 99], minScale: 0.3, word: 'HO!!!', stop: 20 }] }),
  };
};

// ------------------------------------------------------------------------------------------------ Sunny
const flare = (o: Partial<ProjDef> = {}): ProjDef => proj('sunflare', { model: 'sunflare', vx: 0.105, w: 0.19, h: 0.19, hp: 2, ...o }, { dmg: 620, stun: [25, 19], effect: 'burn', fx: 'hit_fire', sfx: 'sun_flare', chip: 70, launch: [0.05, 0.1] });
const sun = (): Set => {
  const b = { fx: 'hit_fire', sfx: 'hit_fire' } as const;
  const shot = move('spN', 'sun.sp', 'Sunflare', { f: [17, 1, 30], part: 'armR', cancel: SP, proj: [[17, flare()]], cues: [{ f: 14, sfx: 'sun_flare' }], info: 'One flare. In phase three there are more' });
  const wind = move('spF', 'sun.spf', 'Solar Wind', { f: [18, 20, 27], part: 'body', cancel: SP, motion: [[10, 36, 3.1]], hits: [18, 25, 33].map((f, i): H => ({ at: [f, f + 3], box: [-0.3, 0.2, 1.15, 1.8], dmg: i === 2 ? 620 : 320, str: i === 2 ? 4 : 3, chip: 50, jug: [1, 1, 3], ...b, effect: i === 2 ? 'burn' : undefined, ...(i === 2 ? { adv: [0, -12] as [number, number], launch: [0.09, 0.12] as [number, number] } : { stun: [22, 17] as [number, number], push: [0.15, 0.2] as [number, number], stop: 6 }) })) });
  return {
    ...basics('sun', 'armL', ['Sunburn', 'Hot Feet', 'Midday Heat'], [6, 3, 11], 350, 1.3, [3, -3], { ...b, chip: 25 }),
    stH: move('stH', 'sun.r.st', 'UV Index Eleven', { f: [12, 4, 22], part: 'armR', cancel: HV, dis: 0.3, hit: { box: [0.2, 0.7, 1.8, 1.6], dmg: 1050, str: 3, adv: [2, -7], chip: 60, ...b } }),
    crH: move('crH', 'sun.r.cr', 'Solar Plexus', { f: [10, 5, 25], part: 'armR', stance: 'crouch', inv: [[5, 11, 'air']], cancel: JC, hit: { box: [0.05, 0.6, 1.2, 2.5], dmg: 950, str: 3, adv: [0, -14], launch: [0.018, 0.195], jug: [1, 1, 1], ...b } }),
    fwH: move('fwH', 'sun.r.fw', 'Climate Treaty', { f: [24, 4, 24], part: 'armR', motion: [[12, 24, 0.6]], whoosh: 'whoosh_huge', hit: { box: [0.1, 0, 1.75, 2.3], dmg: 1350, str: 4, level: 'over', adv: [0, -8], launch: [0.02, 0.1], effect: 'groundbounce', kd: 'hard', word: 'NON-BINDING!', ...b, fx: 'hit_heavy' } }),
    airH: air('sun', 'High Noon', [9, 6, 15], 900, 1.35, b), stB: bump('sun', 'Heat Bump', [8, 4, 14], 680, 1.0, [4, -3]), crB: sweep('sun', 'Rising Sea Level', [13, 7, 25], 850, 1.75, -14), airB: dropB('sun', 'Sunset', 760),
    spN: shot, 'spN+': od(shot, 'spN+', 'Three Degrees', { proj: [[13, flare({ y: 1.35 })], [20, flare({ y: 0.6, vx: 0.12 })], [27, flare({ y: 1.2, vx: 0.14 })]], total: 56 }), spF: wind, 'spF+': od(wind, 'spF+', 'Trade Wind', { armor: [1, 20, 2] }, (h) => ({ ...h, dmg: Math.round(h.dmg * 1.35) })),
    spD: finalize({ id: 'sun.spd', name: 'Melting Point', slot: 'spD', stance: 'stand', part: 'armL', total: 52, hits: [], script: 'atfoe', cancel: SP, proj: [], cues: [{ f: 8, sfx: 'sun_hum' }, { f: 16, voice: 'effort_heavy' }], info: 'The floor below you gets hot. Move' }),
    spB: move('spB', 'sun.spb', 'Oil Spill', { f: [16, 1, 26], part: 'armL', cancel: SP, proj: [[16, proj('oil', { model: 'jet', kind: 'arc', vx: 0.08, vy: 0.09, g: 0.0075 }, { dmg: 450, launch: [0.03, 0.1], fx: 'explosion', sfx: 'explosion' })]], cues: [{ f: 12, sfx: 'jet_flyby' }] }),
    rage1: rage('sun.rage', 'HEAT DEATH', { f: [16, 1, 66], part: 'head', proj: [[16, proj('laser', { kind: 'beam', x: 0.4, y: 1.0, vx: 0, w: 4.6, h: 0.62, life: 40, hits: 7, gap: 5 }, { dmg: 300, str: 3, stun: [26, 22], push: [0.22, 0.28], stop: 3, effect: 'burn', fx: 'hit_fire', sfx: 'hit_fire', chip: 90, jug: [1, 0, 99], air: [0.05, 0.05], minScale: 0.35 })]], cues: [{ f: 3, sfx: 'laser_charge' }, { f: 16, sfx: 'laser_beam' }] }),
  };
};

// ------------------------------------------------------------------------------------------------ Ruprecht
const tool = (o: Partial<ProjDef> = {}): ProjDef => proj('tool', { model: 'tool', vx: 0.135, w: 0.17, h: 0.17, hp: 1, ...o }, { dmg: 560, stun: [24, 18] });
const ruprecht = (): Set => {
  const offer = move('spN', 'ruprecht.sp', 'Special Offer', { f: [15, 10, 20], part: 'armR', cancel: SP, proj: [[15, tool()], [23, tool({ y: 0.65, vx: 0.15 })]], cues: [{ f: 12, sfx: 'cash_register' }], info: 'Two tools for the price of your teeth' });
  const chain = finalize({ id: 'ruprecht.spf', name: 'Customer Loyalty', slot: 'spF', stance: 'stand', part: 'armR', total: 54, hits: [], script: 'hookhigh', grab: { from: 20, to: 23, range: 3.0, dmg: 1400, id: 'cane' }, hurt: [[18, 34, [0.1, 1.0, 1.4, 1.35]]], cues: [{ f: 14, sfx: 'cane_hook' }, { f: 16, voice: 'effort_heavy' }], info: 'Chain with a hook. Can be ducked' });
  return {
    ...basics('ruprecht', 'armL', ['Birch Rod', 'Ankle Rod', 'Flying Rod'], [6, 3, 12], 360, 1.9, [2, -4], { sfx: 'whip', dmg: 360 }),
    stH: move('stH', 'ruprecht.r.st', 'Pipe Wrench', { f: [12, 3, 21], part: 'armR', dis: 0.3, cancel: HV, hit: { box: [0.2, 0.8, 1.65, 1.5], dmg: 1100, str: 3, adv: [3, -6], word: 'CLANG!', sfx: 'hit_bonk' } }),
    crH: move('crH', 'ruprecht.r.cr', 'Price Hike', { f: [10, 5, 24], part: 'armR', stance: 'crouch', inv: [[5, 11, 'air']], cancel: JC, hit: { box: [0.05, 0.6, 1.2, 2.5], dmg: 950, str: 3, adv: [0, -13], launch: [0.018, 0.195], jug: [1, 1, 1] } }),
    fwH: move('fwH', 'ruprecht.r.fw', 'Old School', { f: [22, 4, 22], part: 'armL', motion: [[10, 22, 0.6]], hit: { box: [0.1, 0.1, 1.8, 2.2], dmg: 1300, str: 4, level: 'over', adv: [2, -6], stun: [34, 20], sfx: 'whip', kd: 'soft' } }),
    airH: air('ruprecht', 'Falling Prices', [9, 6, 15], 920, 1.35), stB: bump('ruprecht', 'Boot', [7, 4, 14], 660, 1.05, [5, -3]), crB: sweep('ruprecht', 'Wet Floor', [10, 5, 22], 820, 1.45, -12), airB: dropB('ruprecht', 'Coat Tails', 760),
    spN: offer, 'spN+': od(offer, 'spN+', 'Bulk Discount', { proj: [0, 1, 2, 3, 4].map((i) => [11 + i * 5, tool({ y: 0.55 + ((i * 2) % 3) * 0.4, vx: 0.14 + i * 0.008 })] as [number, ProjDef]), total: 54 }), spF: chain, 'spF+': { ...chain, slot: 'spF+', id: 'ruprecht.spf+', clip: 'ruprecht.spf', name: 'Subscription', cost: { frost: 2000 }, grab: { ...chain.grab!, from: 15, to: 19, range: 4.2, dmg: 1800 } },
    spD: finalize({ id: 'ruprecht.spd', name: 'Into the Sack', slot: 'spD', stance: 'stand', part: 'body', total: 46, hits: [], grab: { from: 9, to: 11, range: 1.15, dmg: 1900, id: 'sack' }, hurt: [[7, 26, [0.1, 0.5, 0.9, 1.5]]], cues: [{ f: 5, sfx: 'throw_grab' }], info: 'Command grab. Jump!' }),
    spB: move('spB', 'ruprecht.spb', 'Clearance Sale', { f: [17, 13, 20], part: 'armR', cancel: SP, proj: [[17, tool({ kind: 'arc', y: 1.6, vx: 0.05, vy: 0.14, g: 0.0075 })], [23, tool({ kind: 'arc', y: 1.6, vx: 0.08, vy: 0.14, g: 0.0075 })], [29, tool({ kind: 'arc', y: 1.6, vx: 0.11, vy: 0.14, g: 0.0075 })]], cues: [{ f: 12, sfx: 'gift_throw' }] }),
    rage1: rage('ruprecht.rage', 'EVERYTHING MUST GO', { f: [12, 1, 92], part: 'armR', proj: Array.from({ length: 13 }, (_, i) => [12 + i * 5, tool({ y: 0.5 + ((i * 5) % 7) * 0.2, vx: 0.15 + (i % 3) * 0.02, hit: { dmg: 300, level: 'mid', str: 3, stun: [24, 19], push: [0.3, 0.35], jug: [1, 0, 99], air: [0.05, 0.08], minScale: 0.3, chip: 60 } })] as [number, ProjDef]), cues: [{ f: 6, sfx: 'cash_register' }, { f: 30, sfx: 'cash_register' }, { f: 54, sfx: 'cash_register' }] }),
  };
};

const SETS: Record<BossId, () => Set> = { steve, guenther, bunny, santa, sun, ruprecht };
export interface BossStats { hp: number; dmg?: number; speed: number; half: number; tall: number; traits: FighterDef['traits']; def: Partial<FighterDef> }
export const BOSS_STATS: Record<BossId, BossStats> = {
  steve: { hp: 10600, speed: 0.98, half: 0.4, tall: 1.95, traits: ['lag', 'salty'], def: { hints: { zone: ['spN', 'spN', 'spF'], ender: ['spF', 'spD'], anti: 'spD', approach: ['spF'] } } },
  guenther: { hp: 11600, dmg: 0.95, speed: 0.9, half: 0.45, tall: 1.95, traits: ['drunk'], def: { hints: { zone: ['spB', 'spD', 'spB'], ender: ['spN', 'spF'], approach: ['spF'], heal: 'spD' } } },
  bunny: { hp: 12000, dmg: 1.1, speed: 1.2, half: 0.36, tall: 1.9, traits: [], def: { jumpV: 0.226, jumpX: 0.064, hints: { zone: ['spN', 'spN', 'spD'], ender: ['spN'], approach: ['spF', 'spD', 'fwH'] } } },
  santa: { hp: 12200, dmg: 0.92, speed: 0.92, half: 0.46, tall: 2.1, traits: ['phase2'], def: { hints: { zone: ['spN', 'spB', 'spD'], ender: ['spF', 'spN'], approach: ['spF', 'spD'] } } },
  sun: { hp: 11000, dmg: 0.8, speed: 1.02, half: 0.44, tall: 2.15, traits: ['heat', 'levitate'], def: { hints: { zone: ['spN', 'spD', 'spB', 'spN'], ender: ['spF', 'spN'], approach: ['spF'] } } },
  ruprecht: { hp: 12400, dmg: 0.86, speed: 1.06, half: 0.38, tall: 2.15, traits: ['catalog'], def: { hints: { zone: ['spN', 'spB', 'spF'], ender: ['spN'], approach: ['spF', 'spD'] } } },
};
export function bossMoves(id: BossId): Set {
  const u = universalMoves();
  return { impact: u.impact, reversal: u.reversal, throw: u.throw, taunt: u.taunt, rage2: u.rage2, ...SETS[id]() };
}
