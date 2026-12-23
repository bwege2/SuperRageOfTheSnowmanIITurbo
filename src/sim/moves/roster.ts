// Move sets of the seven playable characters of the start roster. The normals come from their part-1 build (or from
// the boss table), the specials are their own and belong to their system (src/sim/kits.ts). Made for human hands:
// every strong special announces itself and has a hole, every system has a button.
import type { ArmId, BackId, BaseId, BossId, CostumeId, HeadId } from '../../assets/contracts.ts';
import { GLUE, LAG, LUNCH, STORY } from '../kits.ts';
import { baseMods, buildDef, STARTER } from '../loadout.ts';
import type { FighterDef, HitDef, KitId, Move, ProjDef, Slot } from '../types.ts';
import { BOSS_STATS, bossMoves } from './bosses.ts';
import { finalize, move, od } from './build.ts';

type Set = Partial<Record<Slot, Move>>;
const SP = { super: 'contact' } as const;
/** slots of the part-1 build that the own specials replace */
const OWN: Slot[] = ['spN', 'spN+', 'spF', 'spF+', 'spD', 'spD+', 'spB', 'spB+', 'spA', 'x1', 'x2', 'x3', 'x4', 'stH2', 'stH3'];
const shot = (id: string, model: ProjDef['model'], o: Partial<ProjDef>, hit: Partial<HitDef> & { dmg: number }): ProjDef => ({
  id, model, kind: 'linear', x: 0.7, y: 1.2, vx: 0.1, w: 0.16, h: 0.16, life: 130, ...o, hit: { level: 'mid', str: 2, stun: [25, 18], push: [0.5, 0.55], jug: [1, 1, 2], ...hit },
});
/** a super that is not a film: unblockable things that appear where the opponent stands. Moving away is the answer */
const drop = (id: string, model: ProjDef['model'], scale: number, hit: Partial<HitDef> & { dmg: number }, o: Partial<ProjDef> = {}): ProjDef =>
  shot(id, model, { kind: 'linear', atFoe: true, x: 0, y: 3.5, vx: 0, vy: -0.16, w: 0.26, h: 0.24, life: 34, scale, ...o }, { str: 3, stun: [34, 26], push: [0.1, 0.15], jug: [1, 0, 99], minScale: 0.9, unblockable: true, ...hit });
const rage3 = (id: string, name: string, s: Partial<Move> & { total: number }): Move =>
  finalize({ id, name, slot: 'rage3', stance: 'stand', part: 'body', flash: 58, cost: { rage: 3000 }, inv: [[1, 16, 'all']], hits: [], info: 'Level 3', ...s, cues: [{ f: 1, voice: 'super' }, ...(s.cues ?? [])] });

/** a snowman in a costume with the parts he had in part 1 */
function costume(id: CostumeId, name: string, l: { armL: ArmId; armR: ArmId; head?: HeadId; base?: BaseId; back?: BackId }, hp: number, own: Set, tune?: (d: FighterDef) => void): FighterDef {
  const d = buildDef(id, name, { ...STARTER, ...l }, { extra: { costume: id, kit: id as KitId } });
  for (const s of OWN) delete d.moves[s];
  Object.assign(d.moves, own); d.maxHp = hp; tune?.(d);
  return d;
}
/** a boss body with the boss normals */
function boss(id: BossId, name: string, hp: number, own: Set, dmg?: number): FighterDef {
  const b = BOSS_STATS[id], m = bossMoves(id);
  for (const s of OWN) delete m[s];
  const d: FighterDef = {
    key: id, name, boss: id, kit: id as KitId, loadout: { ...STARTER }, moves: { ...m, ...own }, maxHp: hp,
    walkF: 0.047 * b.speed, walkB: 0.035 * b.speed, dashF: { dur: 20, dist: 1.6 * b.speed }, dashB: { dur: 24, dist: 1.2 * b.speed, inv: 12 }, jumpV: 0.205, jumpG: 0.0107, jumpX: 0.055, airJumps: 0,
    half: b.half, tall: b.tall, mods: { ...baseMods(), dmg: dmg ?? b.dmg ?? 1 }, traits: [], ...b.def, hints: undefined,
  };
  return d;
}

// ------------------------------------------------------------------------------------------------ Bernd
// Grappler. Gets close with a slow paper plane, catches blows and sends them back, throws you out with a stamp.
// Jumps like a filing cabinet.
function bernd(): FighterDef {
  const plane = (o: Partial<ProjDef> = {}) => shot('form', 'plane', { x: 0.65, y: 1.32, vx: 0.05, vy: -0.0004, w: 0.13, h: 0.08, life: 240, hp: 2, scale: 1.7, ...o }, { dmg: 640, stun: [27, 20], push: [0.45, 0.5], sfx: 'hit_slap', word: 'FORM 27B!' });
  const app = finalize({
    id: 'bernd.spf', name: 'Application', slot: 'spF', stance: 'stand', part: 'armL', clip: 'u.throw', total: 46, hits: [], motion: [[3, 8, 0.45]],
    grab: { from: 9, to: 11, range: 1.1, dmg: 1650, id: 'stamp', fx: 'stamp', word: 'APPROVED!' }, hurt: [[7, 28, [0.1, 0.8, 0.95, 1.4]]], cues: [{ f: 3, sfx: 'throw_grab' }],
    info: 'Command grab: stamped and thrown out. Jump, or hit him first',
  });
  const filed = finalize({ id: 'bernd.spd', name: 'Resubmission', slot: 'spD', stance: 'stand', part: 'armL', clip: 'r.pan.sp', total: 44, hits: [], counter: { from: 4, to: 22, into: 'x1' }, cues: [{ f: 2, sfx: 'printer' }], info: 'Catches a blow. Three seconds later it comes back as a stamp. Throws beat it' });
  const form = move('spB', 'bernd.spb', 'Form 27B', { f: [16, 1, 27], part: 'armL', clip: 'u.snowball', cancel: SP, proj: [[16, plane()]], cues: [{ f: 10, sfx: 'printer' }, { f: 16, sfx: 'whoosh_light' }], info: 'Slow paper plane. It gets there. Takes two snowballs' });
  const no = { dmg: 620 } as const;
  return costume('bernd', 'Bernd', { armR: 'bat', armL: 'cane', base: 'chair', back: 'sack' }, 10300, {
    spN: finalize({ id: 'bernd.spn', name: 'Lunch Break', slot: 'spN', stance: 'stand', part: 'back', clip: 'u.taunt', total: LUNCH.at + 26, hits: [], script: 'lunch', cues: [{ f: 4, sfx: 'whistle' }, { f: 14, sfx: 'gift_open' }], info: 'Once per round: time stops, he eats, 5 percent come back. Unless you hit him first' }),
    spF: app, 'spF+': od(app, 'spF+', 'In Triplicate', { grab: { ...app.grab!, from: 7, to: 10, range: 1.6, dmg: 2250 } }),
    spD: filed, x1: finalize({ id: 'bernd.x1', name: 'Filed', slot: 'x1', stance: 'stand', part: 'armL', clip: 'r.pan.x1', total: 40, hits: [], cues: [{ f: 6, sfx: 'stamp', vfx: 'stamp', x: 0.5, y: 1.1 }, { f: 6, word: 'FILED!' }] }),
    spB: form, 'spB+': od(form, 'spB+', 'Form 27B/6', { total: 50, proj: [[14, plane({ y: 1.55, hit: { ...plane().hit, dmg: 520 } })], [24, plane({ y: 0.7, vx: 0.058, hit: { ...plane().hit, dmg: 520, level: 'low' } })]] }),
    rage3: rage3('bernd.rage3', 'Application Denied', { total: 76, part: 'armR', clip: 'u.rage3', proj: [[10, drop('denied', 'stamp', 1.5, { ...no, word: 'NO!' })], [24, drop('denied', 'stamp', 1.5, { ...no, word: 'NO!!' })], [40, drop('denied!', 'stamp', 3.4, { dmg: 2700, str: 4, launch: [0.03, 0.17], kd: 'hard', word: 'DENIED!', stop: 20 }, { w: 0.28, h: 0.26 })]], cues: [{ f: 8, sfx: 'stamp' }, { f: 22, sfx: 'stamp' }, { f: 38, sfx: 'whoosh_huge' }] }),
  });
}

// ------------------------------------------------------------------------------------------------ Karen
// Zoner. One-star reviews at three heights, a manager who stands in the way. Up close she has nothing but a scream
// that takes ages to finish.
function karen(): FighterDef {
  const star = (y: number, level: HitDef['level'], o: Partial<ProjDef> = {}) => shot('review', 'star', { x: 0.7, y, vx: 0.092, w: 0.13, h: 0.13, life: 150, scale: 1.3, ...o }, { dmg: 740, level, stun: [24, 18], push: [0.5, 0.55], sfx: 'hit_slap', word: level === 'low' ? '1/5' : level === 'high' ? 'RUDE!' : '★☆☆☆☆' });
  const charge = { btn: 'SP' as const, at: 12, max: 30, levels: [0, 12, 26] };
  const review = (o: Partial<ProjDef> = {}): ProjDef => ({ ...star(1.12, 'mid', o), alt: [star(1.12, 'mid', o), star(1.62, 'high', o), star(0.3, 'low', o)] });
  const manager = (o: Partial<ProjDef> = {}, hits = 3): ProjDef => shot('manager', 'manager', { kind: 'static', x: 1.3, y: 0.76, vx: 0, w: 0.3, h: 0.72, life: 300, hp: 4, hits, gap: 45, ...o },
    { dmg: 300, str: 1, stun: [20, 14], push: [1.5, 1.3], sfx: 'hit_slap', word: 'POLICY!', jug: [1, 1, 2] });
  const mgr = move('spF', 'karen.spf', 'I Want Your Manager', { f: [16, 1, 24], part: 'head', clip: 'u.taunt', proj: [[16, manager()]], reload: 0, cues: [{ f: 4, voice: 'taunt' }, { f: 14, sfx: 'phone_ding' }], info: 'He comes, stands in the way, eats what flies and shoves who comes close. Then a long meeting' });
  const rev = move('spB', 'karen.spb', 'One-Star Review', { f: [18, 1, 26], part: 'armL', clip: 'u.snowball', charge, proj: [[18, review()]], cancel: SP, cues: [{ f: 4, sfx: 'phone_ding' }, { f: 18, sfx: 'whoosh_light' }], info: 'Tap: chest high. Hold a little: head high, duck it. Hold long: at the feet, block low' });
  const voucher = move('spD', 'karen.spd', 'Voucher', { f: [10, 3, 22], part: 'armR', clip: 'r.pan.st', hit: { box: [0.2, 0.6, 1.0, 1.45], dmg: 500, str: 1, frost: 1500, stun: [20, 14], sfx: 'cash_register', word: 'VOUCHER!', fx: 'coins' }, info: 'Takes one and a half bars of Frost. Half of it on block' });
  const scream = move('spN', 'karen.spn', 'Scream', { f: [14, 6, 34], part: 'head', clip: 'h.chili', hit: { box: [0.2, 0.5, 1.75, 1.95], dmg: 700, str: 2, stun: [22, 16], push: [1.7, 1.5], sfx: 'scream', fx: 'scream', word: 'EXCUSE ME?!' }, cues: [{ f: 10, sfx: 'scream' }], info: 'Pushes everything away. And then she needs a moment' });
  const avalanche: [number, ProjDef][] = [-0.5, 0.4, -0.2, 0.55, 0, -0.4].map((x, i) => [8 + i * 6, drop('avalanche', 'star', 1.5, { dmg: 320, word: '1/5' }, { x, track: 4 })] as [number, ProjDef]);
  return costume('karen', 'Karen Coldfront', { armR: 'pan', armL: 'fish', base: 'wheels', head: 'chili' }, 10000, {
    spN: scream, 'spN+': od(scream, 'spN+', 'Scream for the Manager', {}, (h) => ({ ...h, dmg: 1050, push: [2.2, 1.8], launch: [0.04, 0.13], kd: 'soft' })),
    spF: mgr, 'spF+': od(mgr, 'spF+', 'Regional Manager', { proj: [[16, manager({ hp: 8, life: 420 }, 5)]] }),
    spB: rev, 'spB+': od(rev, 'spB+', 'Review Bombing', { charge: undefined, proj: [[18, star(1.12, 'mid')], [26, star(0.3, 'low', { vx: 0.1 })]] }),
    spD: voucher, 'spD+': od(voucher, 'spD+', 'Store Credit', {}, (h) => ({ ...h, dmg: 750, frost: 2800 })),
    rage3: rage3('karen.rage3', 'Review Avalanche', { total: 84, part: 'head', clip: 'u.rage3', proj: [...avalanche, [48, drop('avalanche!', 'star', 3.2, { dmg: 1900, str: 4, launch: [0.03, 0.16], kd: 'hard', word: 'ZERO STARS!', stop: 18 }, { w: 0.16, h: 0.16 })]], cues: [{ f: 6, sfx: 'phone_ding' }, { f: 20, sfx: 'phone_ding' }, { f: 34, sfx: 'phone_ding' }, { f: 46, sfx: 'whoosh_huge' }] }),
  });
}

// ------------------------------------------------------------------------------------------------ Klaus
// Fortress. Glues himself to the floor and becomes a wall with long arms; the solvent takes its time. Loose he is slow.
// Hates everything that comes from above.
function klaus(): FighterDef {
  const head = buildDef('x', 'x', { ...STARTER, head: 'gatling' }).moves;
  const puddle = (x: number, vx: number): ProjDef => shot('puddle', 'glue', { kind: 'arc', x, y: 1.3, vx, vy: 0.09, g: 0.009, w: 0.14, h: 0.12, life: 120, hp: 1 }, { dmg: 300, str: 1, stun: [18, 12], push: [0.3, 0.3], sfx: 'glue_stretch', word: 'STICKY!' });
  const banner: ProjDef = { id: 'banner', model: 'banner', kind: 'held', x: 0.55, y: 1.05, vx: 0, w: 0.16, h: 0.6, life: 90, hp: 99, hits: 0, scale: 1, hit: { dmg: 0, level: 'mid', str: 1 } };
  const swing = move('x1', 'klaus.x1', 'Banner Swing', { f: [6, 4, 24], part: 'armR', clip: 'r.glove.fw', hit: { box: [0.2, 0.3, 1.5, 2.0], dmg: 1100, str: 3, launch: [0.05, 0.15], kd: 'soft', stun: [30, 20], sfx: 'hit_bat', word: 'NO!' } });
  const transp = finalize({ id: 'klaus.spb', name: 'Protest Banner', slot: 'spB', stance: 'stand', part: 'armR', clip: 'r.pan.sp', total: 46, hits: [], counter: { from: 5, to: 30, into: 'x1', reflect: true }, proj: [[4, banner]], reload: 0, cues: [{ f: 3, sfx: 'whoosh_light' }], info: 'Holds up the banner: what flies sticks to it, who hits it gets hit back. Throws beat it' });
  const glue = finalize({ id: 'klaus.spd', name: 'Glue Down', slot: 'spD', stance: 'crouch', part: 'body', clip: 'r.glove.cr', total: GLUE.on, hits: [], cues: [{ f: 4, sfx: 'glue_stretch' }], info: 'Glued: no knock-back, no throws, long arms. And no walking' });
  const solvent = finalize({ id: 'klaus.x3', name: 'Solvent', slot: 'x3', stance: 'stand', part: 'body', clip: 'u.taunt', total: GLUE.off, hits: [], cues: [{ f: 4, sfx: 'salt_spray' }, { f: GLUE.off - 6, sfx: 'glue_stretch' }], info: 'The same button again, when glued. It takes its time' });
  const pud = move('spF', 'klaus.spf', 'Glue Puddle', { f: [16, 1, 24], part: 'armL', clip: 'u.snowball', proj: [[16, puddle(0.5, 0.05)]], cues: [{ f: 16, sfx: 'glue_stretch' }], info: 'Lands on the floor. Whoever steps in sticks for a second' });
  return costume('klaus', 'Gluey Klaus', { armR: 'glove', armL: 'cane', head: 'gatling', back: 'elf' }, 10800, {
    spN: head.spN, 'spN+': head['spN+'],
    spD: glue, 'spD+': { ...glue, id: 'klaus.spd+', slot: 'spD+', name: 'Superglue', total: 8, cost: { frost: 2000 }, cues: [{ f: 1, sfx: 'ex', vfx: 'ex', y: 1 }, { f: 2, sfx: 'glue_stretch' }] }, x3: solvent,
    spF: pud, 'spF+': od(pud, 'spF+', 'Glue Bucket', { proj: [[16, puddle(0.5, 0.04)], [22, puddle(0.5, 0.065)]] }),
    spB: transp, x1: swing,
    rage3: rage3('klaus.rage3', 'Sit-In', { total: 70, part: 'armR', clip: 'u.rage3', motion: [[2, 10, 0.9]], hits: [{ from: 10, to: 14, box: [-0.1, 0.1, 1.5, 2.0], dmg: 700, level: 'mid', str: 3, stun: [70, 30], push: [0.1, 0.4], jug: [1, 1, 99], minScale: 0.9, sfx: 'glue_stretch', word: 'GLUED!', stop: 14 }], cues: [{ f: 6, sfx: 'whoosh_huge' }] }),
  }, (d) => { d.walkF *= 0.85; d.walkB *= 0.85; });
}
/** Klaus's friends: they come when the sit-in hit */
export const BUDDIES: ProjDef[] = [3.2, 4.0, 4.8, 5.6, 6.4].map((y, i) => drop('buddy', 'buddy', 1.7, { dmg: 260, word: ['ME TOO!', 'SIT-IN!', 'SOLIDARITY!', 'WE SHALL NOT BE MOVED!', 'MEEP!'][i], stun: [44, 30] },
  // they fall on him, hit once, and then sit down around him until the glue lets go
  { kind: 'ground', vy: -0.04, g: 0.008, x: [-0.55, 0.5, -0.2, 0.75, 0.15][i], y, life: 300, hits: 2, gap: 999 }));

// ------------------------------------------------------------------------------------------------ Harry
// Gambler. Everything he does is worth what the chart says. Pump it with a dash, hold it with diamond hands, drop
// coins from the sky; his super pulls the rug, and then his own price crashes.
function harry(): FighterDef {
  const head = buildDef('x', 'x', { ...STARTER, head: 'laser' }).moves;
  const coin = (x: number) => shot('airdrop', 'coin', { kind: 'linear', atFoe: true, x, y: 3.6, vx: 0, vy: -0.15, w: 0.16, h: 0.16, life: 40, scale: 1.6, track: 6 }, { dmg: 720, level: 'over', str: 2, stun: [26, 18], push: [0.2, 0.3], sfx: 'cash_register', word: 'AIRDROP!' });
  const pump = move('spF', 'harry.spf', 'Pump', { f: [14, 4, 24], part: 'armL', clip: 'r.glove.fw', motion: [[3, 15, 1.7]], hit: { box: [0.2, 0.5, 1.05, 1.6], dmg: 900, str: 3, stun: [28, 16], push: [0.9, 0.8], sfx: 'money_up', word: 'PUMP!', fx: 'money_up' }, info: 'Dashes in. A hit makes the price jump' });
  const hodl = finalize({ id: 'harry.spd', name: 'HODL', slot: 'spD', stance: 'crouch', part: 'body', clip: 'crouch', total: 46, hits: [], armor: [4, 40, 3], loop: { btn: 'SP', from: 20, to: 40, n: 6 }, cues: [{ f: 2, sfx: 'pan_stance' }], info: 'Diamond hands: hold the button. Takes three hits, the price cannot fall. No walking' });
  const drop1 = move('spB', 'harry.spb', 'Airdrop', { f: [16, 1, 24], part: 'back', clip: 'k.fireworks', proj: [[16, coin(0)]], cues: [{ f: 14, sfx: 'firework_launch' }], info: 'A coin falls on him from the sky. Block it standing' });
  const rug: ProjDef = { ...shot('rug', 'carpet', { kind: 'static', atFoe: true, x: 0, y: 0.06, vx: 0, w: 0.75, h: 0.12, life: 34, arm: 12, scale: 1.3 }, { dmg: 2900, str: 4, level: 'low', unblockable: true, launch: [0.0, 0.2], kd: 'hard', stun: [40, 30], minScale: 0.9, sfx: 'record_scratch', word: 'RUG PULL!', stop: 20, jug: [1, 1, 99] }), hits: 1 };
  return costume('harry', 'HODL Harry', { armR: 'cane', armL: 'glove', head: 'laser', base: 'spring', back: 'fireworks' }, 9800, {
    spN: head.spN, 'spN+': head['spN+'],
    spF: pump, 'spF+': od(pump, 'spF+', 'Pump and Dump', { motion: [[3, 15, 2.1]] }, (h) => ({ ...h, dmg: 1250, launch: [0.05, 0.14], kd: 'soft' })),
    spD: hodl, 'spD+': { ...hodl, id: 'harry.spd+', slot: 'spD+', name: 'Diamond Hands', armor: [2, 40, 6], cost: { frost: 2000 }, cues: [{ f: 1, sfx: 'ex', vfx: 'ex', y: 1 }] },
    spB: drop1, 'spB+': od(drop1, 'spB+', 'Airdrop Season', { proj: [[16, coin(-0.4)], [24, coin(0.4)]] }),
    rage3: rage3('harry.rage3', 'Rug Pull', { total: 80, part: 'armR', clip: 'u.throw', proj: [[12, rug]], cues: [{ f: 10, sfx: 'whoosh_huge' }, { f: 24, sfx: 'record_scratch' }], info: 'Level 3. Jump it. Afterwards the price is at the bottom' }),
  });
}

// ------------------------------------------------------------------------------------------------ frostine
// Trapper. Lives on her followers: combos, counters and perfect parries bring them, being hit costs them. A ring
// light that blinds, a selfie stick that reaches far, a story that takes two seconds and pays off. Weak when nobody
// is watching.
function frostine(): FighterDef {
  const head = buildDef('x', 'x', { ...STARTER, head: 'laser' }).moves;
  const ring = (x: number): ProjDef => shot('ringlight', 'ringlight', { kind: 'static', x, y: 0.6, vx: 0, w: 0.26, h: 0.56, life: 420, arm: 18, hp: 2 }, { dmg: 250, str: 1, stun: [48, 20], push: [0.2, 0.3], sfx: 'camera_shutter', fx: 'flash_photo', word: 'BLINDED!' });
  const stick = move('spF', 'frostine.spf', 'Selfie Stick', { f: [14, 3, 25], part: 'armR', clip: 'r.glove.sp', hit: { box: [0.3, 0.9, 1.85, 1.55], dmg: 640, str: 2, stun: [24, 16], push: [0.6, 0.6], sfx: 'camera_shutter', word: 'SMILE!' }, info: 'The longest arm in the game. Thin at the end' });
  const light = move('spD', 'frostine.spd', 'Ring Light', { f: [14, 1, 22], part: 'armL', clip: 'u.snowball', proj: [[14, ring(1.5)]], cues: [{ f: 12, sfx: 'camera_shutter' }], info: 'A trap on the floor. Whoever walks in is blinded for a moment. Jump over it. One at a time' });
  const story = finalize({ id: 'frostine.spb', name: 'Story', slot: 'spB', stance: 'stand', part: 'head', clip: 'u.taunt', total: STORY.total, hits: [], script: 'story', cues: [{ f: 4, sfx: 'camera_shutter', vfx: 'flash_photo', x: 0.4, y: 1.6 }, { f: 40, sfx: 'camera_shutter', vfx: 'flash_photo', x: 0.4, y: 1.6 }, { f: 70, sfx: 'camera_shutter', vfx: 'flash_photo', x: 0.4, y: 1.6 }, { f: 98, sfx: 'phone_ding' }], info: 'Films herself for two seconds: three thousand new followers. Unless somebody interrupts' });
  const fans = [0, 1, 2, 3, 4].map((i): [number, ProjDef] => [8 + i * 7, shot('collab', 'fan', { kind: 'linear', x: -0.4, y: 0.52, vx: 0.15, w: 0.2, h: 0.45, life: 90, scale: 1.4 }, { dmg: 330, str: 2, unblockable: true, minScale: 0.9, stun: [30, 20], push: [0.25, 0.3], jug: [1, 0, 99], sfx: 'camera_shutter', word: ['OMG!', 'SO REAL!', 'FIRST!', 'ICONIC!', 'SLAY!'][i] })]);
  return costume('frostine', 'frostine_official', { armR: 'glove', armL: 'fish', head: 'laser', base: 'wheels', back: 'tesla' }, 9000, {
    spN: head.spN, 'spN+': head['spN+'],
    spF: stick, 'spF+': od(stick, 'spF+', 'Selfie Stick Pro', {}, (h) => ({ ...h, dmg: 1000, box: [0.3, 0.9, 2.4, 1.6], launch: [0.04, 0.12], kd: 'soft' })),
    spD: light, 'spD+': od(light, 'spD+', 'Studio Lights', { proj: [[14, ring(1.2)], [20, ring(2.2)]] }),
    spB: story, 'spB+': { ...story, id: 'frostine.spb+', slot: 'spB+', name: 'Live Stream', total: STORY.fast, cost: { frost: 2000 }, cues: [{ f: 1, sfx: 'ex', vfx: 'ex', y: 1 }, { f: 4, sfx: 'camera_shutter' }, { f: STORY.fast - 12, sfx: 'phone_ding' }] },
    rage3: rage3('frostine.rage3', 'Collab', { total: 80, part: 'head', clip: 'u.rage3', proj: [...fans, [44, shot('collab!', 'fan', { kind: 'linear', x: -0.4, y: 0.75, vx: 0.16, w: 0.3, h: 0.7, life: 90, scale: 2.4 }, { dmg: 1250, str: 4, unblockable: true, minScale: 0.9, launch: [0.05, 0.17], kd: 'hard', stun: [40, 30], jug: [1, 0, 99], sfx: 'crowd_cheer', word: 'COLLAB!', stop: 18 })]], cues: [{ f: 6, sfx: 'crowd_cheer' }] }),
  });
}

// ------------------------------------------------------------------------------------------------ Steve
// Teleporter. Tilts when he is behind: faster and harder, but every move takes longer to end. Teleports through
// lag, salts the floor so that your snow melts before you get it back, pulls the plug once per round, reports you.
function steve(): FighterDef {
  const b = bossMoves('steve');
  const lag = finalize({ id: 'steve.lag', name: 'Lag Switch', slot: 'spF', stance: 'stand', part: 'body', clip: 'steve.spd', total: LAG.total, hits: [], script: 'lag', inv: [[3, 16, 'all']], cues: [{ f: 2, sfx: 'modem' }], info: 'Gone, and then behind you. Or in front, if you stand in the corner' });
  const spike = move('spF+', 'steve.lag+', 'Lag Spike', {
    f: [LAG.at + 8, 4, 24], part: 'body', clip: 'steve.spd', script: 'lag', inv: [[3, 16, 'all']], cost: { frost: 2000 },
    hit: { box: [0.05, 0.3, 1.25, 1.7], dmg: 1000, str: 3, launch: [0.05, 0.13], kd: 'soft', word: 'DESYNC!', sfx: 'hit_electric', fx: 'hit_electric' },
    cues: [{ f: 1, sfx: 'ex', vfx: 'ex', y: 1 }, { f: 2, sfx: 'modem' }], info: 'The same, with a blow on arrival',
  });
  const brine = shot('brine', 'salt', { kind: 'arc', x: 0.3, y: 1.7, vx: 0.062, vy: 0.1, g: 0.0065, w: 0.16, h: 0.16, scale: 1.7, life: 160 }, { dmg: 420, str: 2, stun: [22, 16], push: [0.3, 0.35], fx: 'salt', sfx: 'salt_spray', word: 'SALTY!' });
  const salt = move('spD', 'steve.brine', 'Salt the Earth', { f: [18, 1, 24], part: 'body', clip: 'steve.sp', cancel: SP, proj: [[18, brine]], cues: [{ f: 12, sfx: 'salt_spray' }], info: 'Salt water on the floor: it melts whoever stands in it, and every snow pile of the other one' });
  const plug = move('spB', 'steve.plug', 'Pull the Plug', { f: [6, 5, 30], part: 'body', clip: 'steve.rage', inv: [[1, 18, 'all']], reload: 0, hit: { box: [-0.7, 0, 1.45, 2.3], dmg: 250, str: 4, push: [1.6, 1.6], launch: [0.09, 0.1], kd: 'soft', jug: [1, 1, 99], word: 'ALT+F4!', sfx: 'hit_electric', fx: 'hit_electric' }, cues: [{ f: 1, sfx: 'modem' }], info: 'Once per round, even in the middle of a combo against him: back and special' });
  const report = drop('report', 'report', 1.5, { dmg: 1700, str: 4, launch: [0.03, 0.15], kd: 'hard', stun: [40, 30], sfx: 'stamp', word: 'REPORTED!', stop: 18 }, { y: 4.2, vy: -0.13, life: 44, track: 10 });
  return boss('steve', 'Salty Steve', 10500, {
    // his own salt only stays on the floor when he means it (down and special)
    spN: { ...b.spN!, info: 'Three shakers of salt in an arc' }, 'spN+': { ...b['spN+']!, info: 'Four, bigger' },
    spF: lag, 'spF+': spike,
    spD: salt, 'spD+': od(salt, 'spD+', 'Dead Sea Scrolls', { proj: [[18, brine], [24, { ...brine, vx: 0.04 }], [30, { ...brine, vx: 0.085 }]] }),
    spB: plug,
    rage3: rage3('steve.rage3', 'Report!', { total: 72, part: 'armR', clip: 'u.throw', proj: [[12, report]], cues: [{ f: 8, sfx: 'whistle' }], info: 'Level 3. Whoever is hit is muted for five seconds: no specials, no rage' }),
  });
}

// ------------------------------------------------------------------------------------------------ Harald
// Rushdown. The season makes him stronger with every special that lands. Steals your nose (no frost until you
// fetch it back), hides eggs (one of them is not chocolate), wraps himself in gold foil. Little life, short arms.
function bunny(): FighterDef {
  const b = bossMoves('bunny');
  const heist = finalize({
    id: 'bunny.heist', name: 'Carrot Heist', slot: 'spF', stance: 'stand', part: 'armL', clip: 'bunny.spf', total: 48, hits: [], motion: [[6, 16, 1.3]],
    grab: { from: 15, to: 19, range: 1.1, dmg: 700, id: 'carrot', word: 'GOT YOUR NOSE!' }, hurt: [[12, 30, [0.1, 0.8, 0.9, 1.4]]], cues: [{ f: 5, sfx: 'bunny_hop' }, { f: 12, voice: 'laugh' }],
    info: 'Command grab. Your nose lands behind him: no frost comes back until you fetch it',
  });
  const eggs = finalize({ id: 'bunny.eggs', name: 'Egg Hunt', slot: 'spD', stance: 'crouch', part: 'body', clip: 'bunny.spd', total: 40, hits: [], cues: [{ f: 8, sfx: 'egg_throw' }, { f: 14, sfx: 'bunny_hop' }], info: 'Hides three eggs on the floor in front of him. One of them explodes. Jump, or guess' });
  const foil = finalize({ id: 'bunny.foil', name: 'Gold Foil', slot: 'spB', stance: 'stand', part: 'body', clip: 'u.taunt', total: 34, hits: [], cues: [{ f: 4, sfx: 'gift_open' }, { f: 20, sfx: 'cash_register' }], info: 'Wrapped in gold foil for eight seconds: the next two blows only do a third. Not again for twelve seconds' });
  const bomb = drop('hollow', 'hollow', 2.4, { dmg: 2700, str: 4, launch: [0.06, 0.18], kd: 'hard', stun: [40, 30], fx: 'explosion', sfx: 'explosion', word: 'EASTER IS CANCELLED!', stop: 20 }, { y: 4.4, vy: -0.11, life: 50, track: 14, w: 0.5, h: 0.5 });
  return boss('bunny', 'Harald', 9800, {
    spN: b.spN, 'spN+': b['spN+'],
    spF: heist, 'spF+': { ...heist, id: 'bunny.heist+', slot: 'spF+', name: 'Grand Carrot Heist', cost: { frost: 2000 }, inv: [[1, 16, 'strike']], grab: { ...heist.grab!, range: 1.35, dmg: 1000 }, cues: [{ f: 1, sfx: 'ex', vfx: 'ex', y: 1 }, ...heist.cues!] },
    spD: eggs, 'spD+': { ...eggs, id: 'bunny.eggs+', slot: 'spD+', name: 'Egg Hunt Deluxe', cost: { frost: 2000 }, cues: [{ f: 1, sfx: 'ex', vfx: 'ex', y: 1 }, ...eggs.cues!], info: 'The same, but two of the three explode' },
    spB: foil,
    rage3: rage3('bunny.rage3', 'Easter Is Cancelled', { total: 80, part: 'armR', clip: 'u.throw', proj: [[12, bomb]], cues: [{ f: 8, voice: 'laugh' }], info: 'Level 3. A hollow chocolate bomb falls where you stand. Move' }),
  }, 1.17);
}

// ------------------------------------------------------------------------------------------------ all of them

const SETS: Record<KitId, () => FighterDef> = { bernd, karen, klaus, harry, frostine, steve, bunny };
export const KITS = Object.keys(SETS) as KitId[];
export const isKit = (id: string): id is KitId => (KITS as string[]).includes(id);
/** a fresh definition every time: the computer player keeps notes per definition */
export function kitDef(id: KitId): FighterDef {
  const d = SETS[id]();
  // jumps like a filing cabinet
  if (id === 'bernd') { d.jumpV = 0.172; d.jumpX = 0.036; }
  d.hints = HINTS[id];
  return d;
}
/** what the computer player should know: what to throw from afar, what ends a combo, what to do against jumps */
const HINTS: Partial<Record<KitId, FighterDef['hints']>> = {
  bernd: { zone: ['spB'], close: ['spF', 'spF', 'spF+'], heal: 'spN' },
  karen: { zone: ['spB', 'spB', 'spF', 'spB+'], anti: 'spN' },
  klaus: { zone: ['spN', 'spN', 'spF'] },
  harry: { zone: ['spB', 'spN', 'spB'], approach: ['spF'] },
  // the selfie stick does not move her: it is no way in from the middle (see the AI)
  frostine: { zone: ['spN', 'spD', 'spN'] },
  // the lag switch from the middle: see the AI, it depends on how good the player is
  steve: { zone: ['spN', 'spD', 'spN'] },
  bunny: { zone: ['spN'], close: ['spF', 'spF', 'spF+'], approach: ['fwH'] },
};
