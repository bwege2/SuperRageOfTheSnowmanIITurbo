// The bonus stage "Private Jet": smash a parked jet in 30 seconds, as in every arcade fighting game, only with a jet.
// The jet is the second fighter of a normal fight: no inputs, no moves, never pushed, never thrown. The rules of the
// fight stay as they are; after every tick holdJet() puts the jet back where it is parked (a plane does not fly when
// it is hit, sadly). Single player only, so this may change the world from outside. Pure logic: no DOM, no Three.js.
import { CINES } from '../sim/cines.ts';
import { FROST_MAX } from '../sim/consts.ts';
import { buildDef } from '../sim/loadout.ts';
import type { FighterDef, Loadout, Move, World } from '../sim/types.ts';
import { tr, type T } from './lang.ts';

/** seconds on the clock */
export const BONUS_TIME = 30;
/** how much the jet takes before it lies on the apron */
export const JET_HP = 36000;
/** where it is parked: the nose is about a metre right of the middle, the tail sticks out on the right */
export const JET_X = 1.9;
/** the player never stands further right than this: the nose is a wall, also in the air */
export const PLAYER_MAX = JET_X - 0.9;
/** the apron is narrower than an arena */
export const BONUS_WALL = 4.6;
/** list price of the jet in euros; the damage counter shows how much of it is gone */
export const JET_PRICE = 12_000_000;

/** the owner: a snowman who has made it. Top hat, walking stick, the jet is offset */
export const OWNER: Loadout = { armL: 'twig', armR: 'cane', head: 'carrot', base: 'ball', back: 'scarf', hat: 'tophat' };

/** the jet as a fighter. It looks like the owner, but the owner's body is hidden until he comes running */
export function jetDef(): FighterDef {
  const d = buildDef('jet', 'Private Jet', OWNER, { extra: { half: 1.05, tall: 2.9 } });
  d.moves = {}; d.maxHp = JET_HP; d.walkF = 0; d.walkB = 0; d.jumpV = 0; d.jumpX = 0; d.airJumps = 0; d.traits = ['nothrow'];
  // never pushed away, no snow falls off it
  d.mods = { ...d.mods, push: 0, pile: 0, def: 1, regen: 0, revive: 0, thorns: 0 };
  return d;
}

/** the player's fighter without the finishing films: they are made for two snowmen. The film's damage goes into the hit */
export function noFilms(d: FighterDef): FighterDef {
  const moves: FighterDef['moves'] = {};
  for (const [k, m] of Object.entries(d.moves) as [keyof FighterDef['moves'], Move][]) {
    moves[k] = m.hits.some((h) => h.cine) ? { ...m, hits: m.hits.map((h) => (h.cine ? { ...h, cine: undefined, dmg: h.dmg + (CINES[h.cine]?.dmg ?? CINES.default.dmg) } : h)) } : m;
  }
  return { ...d, moves };
}

/** after every tick: the jet stays where it is parked, on the ground, and is always ready for the next hit */
export function holdJet(w: World): void {
  const j = w.f[1];
  j.x = JET_X; j.y = 0; j.vx = 0; j.vy = 0; j.pushN = 0; j.throwInv = 99; j.facing = w.f[0].x > JET_X ? 1 : -1;
  j.frost = FROST_MAX; j.burnout = 0; j.rage = 0; j.stuck = 0; j.burn = 0; j.poison = 0;
  // nobody gets behind it (a jump, a dash or a teleport would end inside the fuselage): the jet is a wall
  const p = w.f[0]; if (p.x > PLAYER_MAX) { p.x = PLAYER_MAX; if (p.vx > 0) p.vx = 0; }
  if (j.hp <= 0) { j.hp = 0; if (j.state !== 'ko') { j.state = 'ko'; j.t = 0; } return; }
  // a jet does not fly, fall over or get up: whatever would have thrown a snowman keeps it shaking where it stands
  if (j.state === 'airhit' || j.state === 'down' || j.state === 'getup' || j.state === 'wallsplat' || j.state === 'crumple' || j.state === 'thrown' || j.state === 'land') {
    j.state = 'hit'; j.t = 0; j.dur = 26; j.slot = null; j.mt = 0; j.effect = ''; j.kd = 'none';
  }
  // it does not defend, so long strings would only shrink the damage: the scaling stops early
  if (j.comboScale > 3) j.comboScale = 3;
}

// ------------------------------------------------------------------------------------------------ damage in steps

export type StepId = 'dents' | 'cracks' | 'door' | 'windows' | 'wing' | 'smoke' | 'tail' | 'wreck';
export interface Step { id: StepId; at: number; name: T }
/** what breaks, by the share of the jet that is gone */
export const STEPS: Step[] = [
  { id: 'dents', at: 0.07, name: tr('DENTED!', 'VERBEULT!') },
  { id: 'cracks', at: 0.17, name: tr('CRACKED GLASS!', 'SCHEIBEN GESPRUNGEN!') },
  { id: 'door', at: 0.29, name: tr('DOOR OFF!', 'TÜR AB!') },
  { id: 'windows', at: 0.41, name: tr('NO MORE WINDOWS!', 'FENSTER WEG!') },
  { id: 'wing', at: 0.54, name: tr('WING OFF!', 'FLÜGEL AB!') },
  { id: 'smoke', at: 0.67, name: tr('ENGINE SMOKING!', 'TRIEBWERK QUALMT!') },
  { id: 'tail', at: 0.82, name: tr('TAIL FIN OFF!', 'LEITWERK AB!') },
  { id: 'wreck', at: 1, name: tr('WRECKED!', 'SCHROTT!') },
];
/** share of the jet that is gone, 0..1 */
export const wreckOf = (w: World): number => Math.min(1, Math.max(0, 1 - w.f[1].hp / w.defs[1].maxHp));
/** how many steps are done at this share */
export const stepsAt = (frac: number): number => STEPS.filter((s) => frac >= s.at - 1e-9).length;

// ------------------------------------------------------------------------------------------------ the score

export interface BonusResult {
  /** damage dealt, share of the jet, steps broken */
  dmg: number; frac: number; steps: number;
  /** wrecked before the time was up, and the whole seconds still on the clock then */
  perfect: boolean; left: number;
  maxCombo: number;
  /** the score: euros of damage, plus a time bonus for a perfect */
  euros: number;
  /** coal before the multipliers of a trip, and tonnes of CO₂ that will not fly any more */
  coal: number; co2: number;
}
export function score(dmg: number, perfect: boolean, left: number, maxCombo = 0): BonusResult {
  const frac = Math.min(1, Math.max(0, dmg / JET_HP)), l = perfect ? Math.max(0, Math.floor(left)) : 0;
  const euros = Math.round((frac * JET_PRICE) / 1000) * 1000 + l * 250_000;
  const coal = Math.round(5 + 45 * frac) + (perfect ? 20 + 2 * l : 0);
  const co2 = perfect ? 0.6 : Math.round(50 * frac) / 100;
  return { dmg: Math.round(dmg), frac, steps: stepsAt(frac), perfect, left: l, maxCombo, euros, coal, co2 };
}
export function bonusResult(w: World): BonusResult {
  const j = w.f[1], dmg = w.defs[1].maxHp - Math.max(0, j.hp), perfect = j.hp <= 0;
  return score(dmg, perfect, perfect ? w.timer / 60 : 0, w.f[0].stats.maxCombo);
}
/** 4950000 -> "4.950.000 €" / "€4,950,000" */
export const euro = (n: number, de: boolean): string => (de ? `${Math.round(n).toLocaleString('de-DE')} €` : `€${Math.round(n).toLocaleString('en-GB')}`);

// ------------------------------------------------------------------------------------------------ the owner

/** what the owner says when he sees it: by how much is left of his jet */
export function ownerLine(r: BonusResult, n: number): T {
  const pick = (l: T[]) => l[Math.abs(n) % l.length];
  if (r.perfect) return pick([
    tr('Careful! That one was carbon neutral!', 'Vorsicht! Der war kompensiert!'),
    tr('My jet! I planted a tree for that jet!', 'Mein Jet! Für den hab ich einen Baum pflanzen lassen!'),
    tr('No matter. I have three more. All offset.', 'Egal. Ich hab noch drei. Alle kompensiert.'),
  ]);
  if (r.frac >= 0.5) return pick([
    tr('It only ever flew to the bakery and back!', 'Der ist doch nur zum Bäcker und zurück geflogen!'),
    tr('That is vandalism! The certificate says so!', 'Das ist Vandalismus! Steht so im Zertifikat!'),
  ]);
  if (r.frac >= 0.1) return pick([
    tr('Only scratches. My offset covers scratches.', 'Nur Kratzer. Das deckt meine Kompensation.'),
    tr('I will fly it to the garage. It is only 40 kilometres.', 'Den fliege ich in die Werkstatt. Sind nur 40 Kilometer.'),
  ]);
  return pick([tr('Thank you for not touching it. It is sustainable.', 'Danke, dass du ihn nicht angefasst hast. Der ist nachhaltig.')]);
}
