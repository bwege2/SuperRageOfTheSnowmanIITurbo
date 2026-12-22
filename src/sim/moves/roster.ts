// Move sets of the seven playable characters of the start roster. The normals come from their part-1 build (or from
// the boss table), the specials are their own and belong to their system (src/sim/kits.ts). Made for human hands:
// every strong special announces itself and has a hole, every system has a button.
import type { ArmId, BackId, BaseId, BossId, CostumeId, HeadId } from '../../assets/contracts.ts';
import { LUNCH } from '../kits.ts';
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
function costume(id: CostumeId, name: string, l: { armL: ArmId; armR: ArmId; head?: HeadId; base?: BaseId; back?: BackId }, hp: number, own: Set): FighterDef {
  const d = buildDef(id, name, { ...STARTER, ...l }, { extra: { costume: id, kit: id as KitId } });
  for (const s of OWN) delete d.moves[s];
  Object.assign(d.moves, own); d.maxHp = hp;
  return d;
}
/** a boss body with the boss normals */
function boss(id: BossId, name: string, hp: number, own: Set): FighterDef {
  const b = BOSS_STATS[id], m = bossMoves(id);
  for (const s of OWN) delete m[s];
  return {
    key: id, name, boss: id, kit: id as KitId, loadout: { ...STARTER }, moves: { ...m, ...own }, maxHp: hp,
    walkF: 0.047 * b.speed, walkB: 0.035 * b.speed, dashF: { dur: 20, dist: 1.6 * b.speed }, dashB: { dur: 24, dist: 1.2 * b.speed, inv: 12 }, jumpV: 0.205, jumpG: 0.0107, jumpX: 0.055, airJumps: 0,
    half: b.half, tall: b.tall, mods: { ...baseMods(), dmg: b.dmg ?? 1 }, traits: [], ...b.def, hints: undefined,
  };
}

// ------------------------------------------------------------------------------------------------ Bernd
// Grappler. Gets close with a slow paper plane, catches blows and sends them back, throws you out with a stamp.
// Jumps like a filing cabinet.
function bernd(): FighterDef {
  const plane = (o: Partial<ProjDef> = {}) => shot('form', 'plane', { x: 0.65, y: 1.32, vx: 0.05, vy: -0.0004, w: 0.13, h: 0.08, life: 240, hp: 2, scale: 1.7, ...o }, { dmg: 640, stun: [27, 20], push: [0.45, 0.5], sfx: 'hit_slap', word: 'FORM 27B!' });
  const app = finalize({
    id: 'bernd.spf', name: 'Application', slot: 'spF', stance: 'stand', part: 'armL', clip: 'u.throw', total: 46, hits: [], motion: [[3, 8, 0.45]],
    grab: { from: 9, to: 11, range: 1.2, dmg: 1650, id: 'stamp', fx: 'stamp', word: 'APPROVED!' }, hurt: [[7, 28, [0.1, 0.8, 0.95, 1.4]]], cues: [{ f: 3, sfx: 'throw_grab' }],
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

// ------------------------------------------------------------------------------------------------ all of them

const SETS: Record<KitId, () => FighterDef> = { bernd } as Record<KitId, () => FighterDef>;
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
};
