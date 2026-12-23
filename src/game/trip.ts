// "Die Reise nach Norden", the trip north (milestone M4): the main single-player mode of part 2. Thirty days from the
// suburb to the Easter bonfire. One means of transport per leg: the plane is quick and makes every later fight warmer,
// the train is slow and has events, walking is slowest and pays. Every fight costs a day, so does every continue, and
// when the calendar reaches April, spring has won. Pure logic: no DOM, deterministic with the trip's own random numbers.
import type { StageId } from '../assets/contracts.ts';
import type { MusicName } from '../audio/names.ts';
import { THAW_VERSUS } from '../sim/consts.ts';
import { buildDef, MUL } from '../sim/loadout.ts';
import { isKit, kitDef } from '../sim/moves/roster.ts';
import type { FighterDef, Mods, World, WorldOpts } from '../sim/types.ts';
import { STYLES, type Style } from './ai.ts';
import { FROZEN, STAGE_WEATHER } from './climate.ts';
import { tr, type T } from './lang.ts';
import { bossDef, foeDef, opponent, type Opponent } from './opponents.ts';
import { PERKS, perkOf, type Perk } from './perks.ts';
import { MATSCH } from './matsch.ts';
import { kitStyle } from './roster.ts';
import type { Save } from './save.ts';

// ------------------------------------------------------------------------------------------------ the route

export type Travel = 'plane' | 'train' | 'foot';
export type PlaceId = 'suburb' | 'ski' | 'skihall' | 'depot' | 'glacier' | 'easter';
export interface Place {
  id: PlaceId; name: T; line: T;
  /** position on the map, in a picture of 1920 x 1080 */
  x: number; y: number;
  /** thaw of the floor when the trip arrives, before the CO₂ of the player is added */
  thaw: number;
  /** who can be met here; roster characters (src/sim/kits.ts) fight with their own system */
  foes: string[];
  /** who waits at the end of the act: a boss of part 1 or a rival from the roster */
  boss: string;
}
/** stages of the trip that came later: the desert ski hall is the detour from the ski resort (null hides it), the depot has its own stage */
export const TRIP_STAGES: { skihall: StageId | null; depot: StageId } = { skihall: 'skihall', depot: 'depot' };
export const PLACES: Record<PlaceId, Place> = {
  suburb: { id: 'suburb', name: tr('Suburbia in March', 'Vorstadt im März'), line: tr('The front yards are brown. The neighbours mow them anyway.', 'Die Vorgärten sind braun. Die Nachbarn mähen trotzdem.'), x: 330, y: 880, thaw: 0.12, foes: ['janitor', 'dennis', 'paul'], boss: 'bernd' },
  ski: { id: 'ski', name: tr('Ski Resort, Snow Not Included', 'Skigebiet ohne Schnee'), line: tr('Day pass 89 euros. Snow on request.', 'Tageskarte 89 Euro. Schnee auf Anfrage.'), x: 720, y: 600, thaw: 0.2, foes: ['apres', 'chad', 'sloppy'], boss: 'guenther' },
  skihall: { id: 'skihall', name: tr('Indoor Ski Hall, Desert', 'Skihalle in der Wüste'), line: tr('The last real winter is in a shed in the desert. Air-conditioned.', 'Der letzte echte Winter steht in einer Halle in der Wüste. Klimatisiert.'), x: 930, y: 950, thaw: 0, foes: ['nils', 'chad'], boss: 'harry' },
  depot: { id: 'depot', name: tr('Deep-Freeze Logistics Centre', 'Tiefkühl-Logistikzentrum'), line: tr('Minus twenty degrees, plus forty parcels an hour.', 'Minus zwanzig Grad, plus vierzig Pakete die Stunde.'), x: 1060, y: 430, thaw: 0.06, foes: ['icecream', 'dennis', 'paul'], boss: 'santa' },
  glacier: { id: 'glacier', name: tr('The Last Glacier', 'Der letzte Gletscher'), line: tr('Get your selfie now. Next year it is a lake.', 'Schnell noch ein Selfie. Nächstes Jahr ist es ein See.'), x: 1250, y: 260, thaw: 0.24, foes: ['tourist', 'frostine', 'nils'], boss: 'sun' },
  easter: { id: 'easter', name: tr('The Easter Bonfire', 'Das Osterfeuer'), line: tr('Where the old Christmas trees go. And the old snowmen.', 'Hier landen die alten Weihnachtsbäume. Und die alten Schneemänner.'), x: 1650, y: 470, thaw: 0.3, foes: ['heater', 'klaus'], boss: 'bunny' },
};
/** the order of the trip; the ski hall is a detour that only exists by plane */
export const ROUTE: PlaceId[] = ['suburb', 'ski', 'depot', 'glacier', 'easter'];
export const stageOf = (p: PlaceId): StageId => (p === 'depot' ? TRIP_STAGES.depot : p === 'skihall' ? TRIP_STAGES.skihall ?? 'training' : p);
const MUSIC: Partial<Record<StageId, MusicName>> = { suburb: 'yard', ski: 'market', glacier: 'summit', easter: 'boss', factory: 'factory', market: 'market', yard: 'yard', summit: 'summit', training: 'training', basement: 'ruprecht' };
export const musicOf = (s: StageId): MusicName => MUSIC[s] ?? 'yard';

/** days until spring */
export const BUDGET = 30;
/** what a leg costs: days, tonnes of CO₂ */
export const TRAVEL: Record<Travel, { days: number; co2: number }> = { plane: { days: 1, co2: 0.9 }, train: { days: 3, co2: 0.06 }, foot: { days: 5, co2: 0 } };
/** coal found by the road on foot; the overweight fee per piece of luggage above the free allowance */
export const FOOT_COAL = 40, BAG_FREE = 6, BAG_FEE = 6;

// ------------------------------------------------------------------------------------------------ state

export type EventId = 'shop' | 'indulgence' | 'icecream' | 'heatwave' | 'hitchhiker' | 'suitcase' | 'airfield';
export type StopTag = 'road' | 'blockade' | 'sev' | 'diversion' | 'icecream'
  /** the secret fight against Matsch, the evil twin (see slushDue) */
  | 'slush';
export interface Stop {
  kind: 'fight' | 'boss' | 'event';
  foe?: string; event?: EventId;
  /** a fight somewhere else than at the place of the act (a bus, a diversion) */
  stage?: StageId; tag?: StopTag;
}
export interface Leg { from: PlaceId; to: PlaceId; by: Travel; day: number; days: number; co2: number; news: News[] }
/** what happened on the way, shown when the trip arrives */
export interface News { id: string; text: T; days?: number; coal?: number; mass?: number }
export interface Trip {
  v: 1;
  /** 'own' = the snowman with his bought parts, otherwise a character of the roster */
  who: string;
  seed: number; rng: number; difficulty: 0 | 1 | 2;
  /** today; spring comes after day BUDGET */
  day: number;
  /** tonnes of CO₂ that really went into the air, and what certificates took off on paper */
  co2: number; offset: number;
  /** extra thaw of the heat wave and how many fights it lasts */
  heat: { add: number; fights: number };
  /** index into `places`: where the trip is now */
  place: number; places: PlaceId[];
  legs: Leg[];
  /** what happens at the current place, and where we are in it */
  stops: Stop[]; at: number;
  /** share of maximum mass that is left, Rage carried over */
  mass: number; rage: number; perks: string[]; coal: number;
  /** extra luggage that is not a present (the suitcase) */
  bags: number;
  kos: number; time: number; continues: number; best: { combo: number; dmg: number };
  /** events that were already met */
  seen: string[];
  /** the regular opponents of the places so far, so that nobody stands in the way twice (missing in saves from before) */
  met?: string[];
  done: null | 'won' | 'spring' | 'quit';
}

/** the trip's own random numbers: the same seed gives the same trip */
export function roll(t: Trip): number {
  let s = t.rng | 0; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; t.rng = s >>> 0 || 1;
  return t.rng / 4294967296;
}
const pick = <X>(t: Trip, a: readonly X[]): X => a[Math.floor(roll(t) * a.length) % a.length];

export function newTrip(save: Save, who: string, seed = Math.floor(Math.random() * 1e9)): Trip {
  const t: Trip = {
    v: 1, who, seed, rng: (seed * 2654435761) >>> 0 || 7, difficulty: save.settings.difficulty, day: 1, co2: 0, offset: 0, heat: { add: 0, fights: 0 },
    place: 0, places: ['suburb'], legs: [], stops: [], at: 0, mass: 1, rage: 0, perks: [], coal: 0, bags: 0, kos: 0, time: 0, continues: 0, best: { combo: 0, dmg: 0 }, seen: [], done: null,
  };
  t.stops = actStops(t, 'suburb');
  return t;
}
export const placeNow = (t: Trip): Place => PLACES[t.places[t.place]];
export const stopNow = (t: Trip): Stop | null => t.stops[t.at] ?? null;
export const isLastPlace = (t: Trip): boolean => t.places[t.place] === 'easter';
export const daysLeft = (t: Trip): number => BUDGET - t.day + 1;
/** what the CO₂ meter says: the certificates are subtracted, on paper */
export const co2Paper = (t: Trip): number => Math.max(0, t.co2 - t.offset);
export const weight = (t: Trip): number => t.perks.length + t.bags;

/** one regular opponent, an event, the boss. At the bonfire there is no time for events */
function actStops(t: Trip, p: PlaceId): Stop[] {
  const P = PLACES[p], used = new Set([...(t.met ?? []), ...usedFoes(t)]);
  const pool = P.foes.filter((f) => !used.has(f)), foe = pool.length ? pick(t, pool.slice(0, 2)) : P.foes[0];
  t.met = [...(t.met ?? []), foe];
  const out: Stop[] = [{ kind: 'fight', foe }];
  if (p !== 'easter') out.push({ kind: 'event', event: nextEvent(t) });
  out.push({ kind: 'boss', foe: P.boss });
  return out;
}
const usedFoes = (t: Trip): string[] => t.stops.filter((s) => s.foe).map((s) => s.foe!);

/** the next event card: every one at most once per trip, the shop twice */
function nextEvent(t: Trip): EventId {
  const all: EventId[] = ['shop', 'indulgence', 'icecream', 'heatwave', 'hitchhiker', 'suitcase'];
  const free = all.filter((e) => t.seen.filter((x) => x === e).length < (e === 'shop' ? 2 : 1));
  // the first card of a trip is always Ruprecht: the player should know there is a shop on the way. The airfield (the
  // bonus stage) comes at the second or the third place, once
  const jet = t.seen.length > 0 && !t.seen.includes('airfield') && (t.seen.length >= 2 || roll(t) < 0.5);
  const e = !t.seen.length ? 'shop' : jet ? 'airfield' : free.length ? pick(t, free) : 'shop';
  t.seen.push(e);
  return e;
}

// ------------------------------------------------------------------------------------------------ travelling

export interface Option { to: PlaceId; by: Travel; days: number; co2: number; fee: number; detour: boolean }
/** where the trip can go from here, and how */
export function options(t: Trip): Option[] {
  const here = t.places[t.place], out: Option[] = [];
  if (here === 'easter') return out;
  const next = here === 'skihall' ? 'depot' : ROUTE[ROUTE.indexOf(here) + 1];
  const all: Travel[] = here === 'skihall' ? ['plane'] : ['plane', 'train', 'foot'];
  for (const by of all) out.push(cost(t, next, by, false));
  if (here === 'ski' && TRIP_STAGES.skihall) out.push(cost(t, 'skihall', 'plane', true));
  return out;
}
function cost(t: Trip, to: PlaceId, by: Travel, detour: boolean): Option {
  const T = TRAVEL[by], w = weight(t);
  return { to, by, detour, co2: T.co2, days: T.days + (by === 'foot' ? Math.floor(w / 4) : 0), fee: by === 'plane' ? Math.max(0, w - BAG_FREE) * BAG_FEE : 0 };
}
/** goes, pays, and plans what happens on the way and at the place */
export function travel(t: Trip, o: Option): Leg {
  const from = t.places[t.place], leg: Leg = { from, to: o.to, by: o.by, day: t.day, days: o.days, co2: o.co2, news: [] };
  t.day += o.days; t.co2 = Math.round((t.co2 + o.co2) * 100) / 100;
  const fee = Math.min(t.coal, o.fee); if (fee > 0) { t.coal -= fee; leg.news.push({ id: 'fee', coal: -fee, text: tr(`Overweight luggage: ${fee} coal. The presents count.`, `Übergepäck: ${fee} Kohle. Die Geschenke zählen mit.`) }); }
  const pre: Stop[] = [];
  if (o.by === 'plane') {
    if (roll(t) < 0.35) { const m = 0.08; t.mass = Math.max(0.15, t.mass - m); leg.news.push({ id: 'liquids', mass: -m, text: tr('Security: no liquids over 100 ml. They took 8 % of you.', 'Sicherheitskontrolle: keine Flüssigkeiten über 100 ml. Sie haben 8 % von dir einbehalten.') }); }
    else leg.news.push({ id: 'flight', text: tr('Short-haul. Obviously. The meal was a pretzel.', 'Kurzstrecke. Natürlich. Das Essen war eine Brezel.') });
  } else if (o.by === 'train') {
    const r = roll(t);
    if (r < 0.25) leg.news.push({ id: 'ontime', text: tr('The train was on time. Nobody believes you.', 'Der Zug war pünktlich. Das glaubt dir keiner.') });
    else if (r < 0.5) { t.day += 2; leg.news.push({ id: 'cancel', days: 2, text: tr('Train cancelled. Reason: weather. It was too warm. Two days on a platform.', 'Zug fällt aus. Grund: Wetter. Es war zu warm. Zwei Tage am Bahnsteig.') }); }
    else if (r < 0.75) { t.day += 1; leg.news.push({ id: 'diversion', days: 1, text: tr('Diversion via a Christmas market that never closed. Somebody is waiting there.', 'Umleitung über einen Weihnachtsmarkt, der nie zugemacht hat. Dort wartet jemand.') }); pre.push({ kind: 'fight', foe: 'steve', stage: 'market', tag: 'diversion' }); }
    else { leg.news.push({ id: 'sev', text: tr('Rail replacement bus service. Someone on the bus wants to speak to the railway\'s manager.', 'Schienenersatzverkehr. Im Bus will jemand den Chef der Bahn sprechen.') }); pre.push({ kind: 'fight', foe: 'karen', stage: 'suburb', tag: 'sev' }); }
  } else {
    t.coal += FOOT_COAL; leg.news.push({ id: 'coal', coal: FOOT_COAL, text: tr(`Found ${FOOT_COAL} coal in a ditch. Walking pays.`, `${FOOT_COAL} Kohle im Graben gefunden. Laufen lohnt sich.`) });
    const extra = Math.floor(weight(t) / 4); if (extra) leg.news.push({ id: 'heavy', days: extra, text: tr(`Your luggage is heavy: ${extra} day${extra > 1 ? 's' : ''} more.`, `Dein Gepäck ist schwer: ${extra} Tag${extra > 1 ? 'e' : ''} mehr.`) });
    // somebody always glues himself to the road you walk on
    const glued = !t.legs.some((l) => l.news.some((n) => n.id === 'blockade')) && roll(t) < 0.5 && t.who !== 'klaus';
    if (glued) { leg.news.push({ id: 'blockade', text: tr('Road blocked. Somebody glued himself to it. For the climate, he says.', 'Straße blockiert. Jemand hat sich festgeklebt. Fürs Klima, sagt er.') }); pre.push({ kind: 'fight', foe: 'klaus', tag: 'blockade' }); }
    else { const foe = roadFoe(t); leg.news.push({ id: 'road', text: tr('Someone on the road does not like snowmen.', 'Jemand an der Straße mag keine Schneemänner.') }); pre.push({ kind: 'fight', foe, tag: 'road' }); }
  }
  t.legs.push(leg); t.places.push(o.to); t.place = t.places.length - 1;
  t.stops = [...pre, ...actStops(t, o.to)]; t.at = 0;
  if (t.day > BUDGET) t.done = 'spring';
  return leg;
}
const roadFoe = (t: Trip): string => { const used = new Set(usedFoes(t)), all = ['paul', 'dennis', 'chad', 'sloppy', 'nils'].filter((f) => !used.has(f)); return all.length ? pick(t, all) : 'paul'; };

// ------------------------------------------------------------------------------------------------ fights

export interface FightPlan {
  foe: string; o: Opponent; def: FighterDef; style: Style; stage: StageId; music: MusicName;
  boss: boolean; rival: boolean; level: number; power: number; opts: Partial<WorldOpts>; tag?: StopTag;
}
/** how far the trip is: 0 at the start, 1 at Harald */
export function progress(t: Trip): number {
  const i = Math.max(0, ROUTE.indexOf(t.places[t.place] === 'skihall' ? 'ski' : t.places[t.place])), s = stopNow(t);
  return Math.min(1, (i + (s?.kind === 'boss' ? 0.8 : (t.at / Math.max(1, t.stops.length)) * 0.6)) / (ROUTE.length - 0.2));
}
const RANGE = [[0.06, 0.52], [0.18, 0.8], [0.4, 1]] as const;
/** how well the computer plays at this point of the trip */
export function aiLevel(t: Trip): number { const [lo, hi] = RANGE[t.difficulty]; return lo + (hi - lo) * progress(t); }
export function foePower(t: Trip): number { return (0.72 + 0.33 * progress(t)) * [0.85, 1, 1.12][t.difficulty]; }

/** thaw of the stage and its rate: the start value of the place, plus the real CO₂ (certificates do not cool anything), plus the heat wave */
export function thawOf(t: Trip, stage: StageId): WorldOpts['thaw'] | undefined {
  if (FROZEN.has(stage)) return undefined;
  const base = stage === stageOf(t.places[t.place]) ? placeNow(t).thaw : 0.15;
  const at = Math.min(0.9, base + t.co2 * 0.1 + (t.heat.fights > 0 ? t.heat.add : 0));
  return { at: Math.round(at * 1000) / 1000, rate: THAW_VERSUS.rate * (1 + t.co2 * 0.25) };
}
/** above about two tonnes the air itself melts both fighters a little */
export const heatOf = (t: Trip): number => (t.co2 > 1.5 ? Math.round((t.co2 - 1.5) * 4) : 0);

export function fightPlan(t: Trip): FightPlan {
  const s = stopNow(t)!, id = s.foe!, o = opponent(id), boss = s.kind === 'boss', first = t.place === 0, power = foePower(t) * (boss ? (first ? 0.9 : 1.05) : 1), stage = s.stage ?? stageOf(t.places[t.place]);
  let def: FighterDef, style: Style;
  if (isKit(id)) {
    // a rival from the roster fights with his own system, scaled like everybody else
    def = kitDef(id); def.maxHp = Math.round(def.maxHp * power); def.mods.dmg *= 0.5 + power * 0.5; style = kitStyle(id) ?? o.style;
  } else { def = o.boss ? bossDef(o.id as never, power) : foeDef(o, power, () => roll(t)); style = o.style; }
  const thaw = thawOf(t, stage), weather = s.tag === 'sev' || FROZEN.has(stage) ? undefined : STAGE_WEATHER[stage];
  const heat = heatOf(t) + (id === 'heater' ? 10 : 0);
  return {
    foe: id, o, def, style, stage, music: boss ? (o.music ?? 'boss') : musicOf(stage), boss, rival: (isKit(id) && (boss || !!s.tag)) || s.tag === 'slush', level: Math.min(1, aiLevel(t) + (boss ? (first ? -0.05 : 0.06) : 0)), power, tag: s.tag,
    opts: { time: boss ? 120 : 99, ...(thaw ? { thaw } : {}), ...(weather ? { weather } : {}), ...(heat ? { heat } : {}) },
  };
}

/** perks in the shape of modifiers: the same rules as the arena of part 1 */
export function perkMods(perks: string[]): { mods: Partial<Mods>; hp: number; mul: number } {
  const mods: Partial<Mods> = {}; let hp = 0, mul = 1;
  for (const id of perks) {
    const p = perkOf(id); hp += p.hp ?? 0; mul *= p.hpMul ?? 1;
    for (const k of Object.keys(p.mods ?? {}) as (keyof Mods)[]) mods[k] = k in mods ? (p.mods![k]! >= 0.5 && MUL.has(k) ? mods[k]! * p.mods![k]! : mods[k]! + p.mods![k]!) : p.mods![k]!;
  }
  return { mods, hp, mul };
}
/** the player: the own snowman with his parts, or a roster character, with the presents of this trip */
export function playerDef(save: Save, t: Trip): FighterDef {
  const { mods, hp, mul } = perkMods(t.perks);
  let d: FighterDef;
  if (t.who === 'own' || !isKit(t.who)) d = buildDef('you', 'You', save.loadout, { mods, hp });
  else {
    d = kitDef(t.who); d.maxHp += hp;
    for (const k of Object.keys(mods) as (keyof Mods)[]) d.mods[k] = MUL.has(k) ? d.mods[k] * mods[k]! : d.mods[k] + mods[k]!;
  }
  d.maxHp = Math.round(d.maxHp * mul);
  return d;
}
export const startRage = (t: Trip): number => Math.min(3000, t.rage + t.perks.reduce((m, id) => m + (perkOf(id).startRage ?? 0), 0));
export const coalMul = (t: Trip): number => t.perks.reduce((m, id) => m * (perkOf(id).coalMul ?? 1), 1) * [0.8, 1, 1.35][t.difficulty];

export interface Reward { label: T; coal: number }
export function rewards(t: Trip, w: World): Reward[] {
  const s = stopNow(t)!, st = w.f[0].stats, me = w.f[0], out: Reward[] = [], p = progress(t) * 4, boss = s.kind === 'boss';
  const add = (en: string, de: string, c: number) => out.push({ label: tr(en, de), coal: Math.round(c * coalMul(t)) });
  add(boss ? 'Boss bounty' : 'Prize money', boss ? 'Kopfgeld' : 'Preisgeld', boss ? 55 + p * 22 : 18 + p * 8);
  if (s.tag === 'sev') add('Compensation for the delay', 'Fahrgastrechte-Entschädigung', 25);
  if (s.tag === 'blockade') add('Road cleared', 'Straße geräumt', 20);
  if (st.taken < 60) add('Not a scratch', 'Kein Kratzer', 30);
  else if (me.hp < w.defs[0].maxHp * 0.06) add('One snowflake left', 'Eine Flocke übrig', 15);
  if (w.frame < 22 * 60 && w.timer > 0) add('In a hurry', 'Hatte noch was vor', 10);
  if (st.maxCombo >= 5) add(`${st.maxCombo} hit combo`, `${st.maxCombo}-Treffer-Combo`, Math.min(20, st.maxCombo * 1.5));
  if (st.perfects) add(st.perfects > 2 ? 'Perfect parries, show-off' : 'Perfect parry', st.perfects > 2 ? 'Perfekte Paraden, Angeber' : 'Perfekte Parade', Math.min(24, st.perfects * 6));
  if (w.thaw >= 0.8) add('Fought on grass', 'Auf Rasen gekämpft', 12);
  if (w.timer <= 0) add('Boring', 'Langweilig', -8);
  return out;
}
/** after a victory: coal, mass, and a day for every fight at a place (fights on the way happen on the way) */
export function won(t: Trip, w: World, got: number): void {
  const s = stopNow(t)!, me = w.f[0], max = w.defs[0].maxHp;
  t.kos++; t.coal += got; t.time += w.frame / 60; t.rage = me.rage; if (!s.tag) t.day++;
  t.best.combo = Math.max(t.best.combo, me.stats.maxCombo); t.best.dmg = Math.max(t.best.dmg, Math.round(me.stats.maxComboDmg));
  t.mass = Math.min(1, me.hp / max + (s.kind === 'boss' ? 1 : 0.3));
  if (t.heat.fights > 0 && --t.heat.fights === 0) t.heat.add = 0;
  t.at++;
  if (s.kind === 'boss' && isLastPlace(t)) t.done = 'won';
  else if (t.day > BUDGET) t.done = 'spring';
}
// ------------------------------------------------------------------------------------------------ the secret

/** Matsch drips in: a traveller who has not used a single continue reaches the last stop before the bonfire (the fight
 *  right before Harald at the Easter bonfire). Once per trip, before that fight. */
export function slushDue(t: Trip): boolean {
  const s = stopNow(t);
  return !t.done && t.continues === 0 && isLastPlace(t) && t.who !== MATSCH && s?.kind === 'fight' && !s.tag && t.stops[t.at + 1]?.kind === 'boss' && !t.stops.some((x) => x.tag === 'slush');
}
/** puts the secret fight in front of the stop the trip is at */
export function slushIn(t: Trip): void { t.stops.splice(t.at, 0, { kind: 'fight', foe: MATSCH, tag: 'slush' }); }
/** lost against Matsch: it is a secret, so it never punishes. No continue, no day, the mass as it was, on to the next stop */
export function slushLost(t: Trip, w: World): void {
  t.time += w.frame / 60; t.at++;
  t.best.combo = Math.max(t.best.combo, w.f[0].stats.maxCombo); t.best.dmg = Math.max(t.best.dmg, Math.round(w.f[0].stats.maxComboDmg));
}

/** what a continue costs: three days in a health resort */
export const CONTINUE_DAYS = 3;
export const canContinue = (t: Trip): boolean => t.day + CONTINUE_DAYS <= BUDGET;
/** after a defeat: the same fight again, three days later, with a fresh body */
export function lost(t: Trip, w: World): void {
  t.time += w.frame / 60; t.continues++; t.day += CONTINUE_DAYS; t.rage = 0; t.mass = Math.max(t.mass, 0.7);
  t.best.combo = Math.max(t.best.combo, w.f[0].stats.maxCombo); t.best.dmg = Math.max(t.best.dmg, Math.round(w.f[0].stats.maxComboDmg));
  if (t.day > BUDGET) t.done = 'spring';
}

// ------------------------------------------------------------------------------------------------ presents

export function offers(t: Trip, n = 3): Perk[] {
  const count = (id: string) => t.perks.filter((p) => p === id).length;
  const pool = PERKS.filter((p) => count(p.id) < (p.stack ?? 1)), out: Perk[] = [];
  const boss = t.stops[t.at - 1]?.kind === 'boss';
  while (out.length < n && pool.length) {
    const w = pool.map((p) => [10, boss ? 8 : 5, boss ? 5 : 1.6][p.rarity]), sum = w.reduce((a, b) => a + b, 0);
    let x = roll(t) * sum, i = 0; while ((x -= w[i]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
export function takePerk(t: Trip, p: Perk, save: Save): void {
  const before = playerDef(save, t).maxHp; t.perks.push(p.id); if (p.coal) t.coal += p.coal;
  const after = playerDef(save, t).maxHp;
  t.mass = Math.min(1, (t.mass * before + (p.heal ?? 0)) / after);
}

// ------------------------------------------------------------------------------------------------ events

export interface Choice { id: string; label: T; sub?: T; coal?: number; perk?: string }
export interface Outcome { text: T; coal?: number; days?: number; mass?: number; co2?: number; perk?: string; fight?: boolean; /** the bonus stage comes next */ bonus?: boolean }
/** Ruprecht's prices on the road: a little more than in the shop, he has to pay for petrol */
export const PRICE = [35, 60, 95] as const;

export function choices(t: Trip, e: EventId): Choice[] {
  const leave: Choice = { id: 'leave', label: tr('Walk on', 'Weitergehen') };
  switch (e) {
    case 'shop': {
      const wares = offersFor(t);
      return [...wares.map((p): Choice => ({ id: `buy:${p.id}`, perk: p.id, coal: PRICE[p.rarity], label: p.name, sub: p.text })), { id: 'refill', coal: 30, label: tr('Fresh snow, one bag', 'Frischer Schnee, ein Sack'), sub: tr('+35 % mass', '+35 % Masse') }, leave];
    }
    case 'indulgence': return [
      { id: 'small', coal: 30, label: tr('One certificate', 'Ein Zertifikat'), sub: tr('-1 t CO₂ (on paper)', '-1 t CO₂ (auf dem Papier)') },
      { id: 'big', coal: 70, label: tr('The Platinum Package', 'Das Platin-Paket'), sub: tr('-3 t CO₂, a tree is planted somewhere, probably', '-3 t CO₂, irgendwo wird ein Baum gepflanzt, vermutlich') },
      { id: 'leave', label: tr('No thanks', 'Nein danke') },
    ];
    case 'icecream': return [{ id: 'eat', coal: 10, label: tr('A big sundae', 'Ein großer Eisbecher'), sub: tr('+40 % mass. The ice-cream man looks at you funny', '+40 % Masse. Der Eismann guckt komisch') }, leave];
    case 'heatwave': return [
      { id: 'sweat', label: tr('Sweat it out', 'Durchschwitzen'), sub: tr('The next two fights thaw much faster', 'Die nächsten zwei Kämpfe tauen viel schneller') },
      { id: 'fan', coal: 20, label: tr('Buy a fan', 'Einen Ventilator kaufen'), sub: tr('A little warmer for two fights', 'Zwei Kämpfe lang etwas wärmer') },
      { id: 'freezer', label: tr('Hide in a supermarket freezer', 'Im Tiefkühlregal verstecken'), sub: tr('Two days lost, nothing thaws', 'Zwei Tage weg, nichts taut') },
    ];
    case 'hitchhiker': return [
      { id: 'take', label: tr('Take him along', 'Mitnehmen'), sub: tr('He says he has something for you', 'Er sagt, er hat was für dich') },
      { id: 'ask', label: tr('Ask for the way', 'Nach dem Weg fragen'), sub: tr('He seems to know the area', 'Er scheint sich auszukennen') },
      { id: 'leave', label: tr('Drive past', 'Vorbeifahren') },
    ];
    case 'suitcase': return [{ id: 'take', label: tr('Take it', 'Mitnehmen'), sub: tr('A present, and two kilos more luggage', 'Ein Geschenk und zwei Kilo mehr Gepäck') }, { id: 'leave', label: tr('Not mine', 'Ist nicht meiner') }];
    case 'airfield': return [
      { id: 'smash', label: tr('Smash it', 'Zerlegen'), sub: tr('Bonus stage, 30 seconds. Coal for every dent, and one jet less in the air', 'Bonusrunde, 30 Sekunden. Kohle für jede Delle und ein Jet weniger in der Luft') },
      { id: 'leave', label: tr('Walk on', 'Weitergehen'), sub: tr('It is not your jet. It is not your planet either, apparently', 'Ist nicht dein Jet. Dein Planet ist es wohl auch nicht') },
    ];
  }
}
/** Ruprecht's three wares at this stop, the same ones if the screen is opened again */
function offersFor(t: Trip): Perk[] {
  const keep = t.rng, out = offers(t); t.rng = keep;
  return out;
}
export const affordable = (t: Trip, c: Choice): boolean => (c.coal ?? 0) <= t.coal;

/** does what the player chose; the event is over afterwards (or a fight is put in front of the next stop) */
export function choose(t: Trip, e: EventId, c: Choice, save: Save): Outcome {
  if (!affordable(t, c)) return { text: tr('Not enough coal. Ruprecht does not do credit.', 'Nicht genug Kohle. Ruprecht gibt keinen Kredit.') };
  const pay = c.coal ?? 0; t.coal -= pay;
  const done = (o: Outcome): Outcome => { t.at++; return { coal: pay ? -pay : undefined, ...o }; };
  if (c.id === 'leave' && e === 'airfield') return done({ text: tr('You walk on. Ten minutes later the jet takes off, empty, to pick up a dog from the hairdresser.', 'Du gehst weiter. Zehn Minuten später hebt der Jet ab, leer, um einen Hund vom Friseur abzuholen.') });
  if (c.id === 'leave') return done({ text: e === 'indulgence' ? tr('The salesman shrugs. "Your conscience, your planet."', 'Der Verkäufer zuckt mit den Schultern. „Ihr Gewissen, Ihr Planet.“') : e === 'hitchhiker' ? tr('He waves with a twig. It falls off.', 'Er winkt mit einem Zweig. Der fällt ab.') : tr('You walk on. Something is missing. Probably nothing.', 'Du gehst weiter. Irgendwas fehlt. Wahrscheinlich nichts.') });
  switch (e) {
    case 'shop': {
      if (c.id === 'refill') { t.mass = Math.min(1, t.mass + 0.35); return done({ mass: 0.35, text: tr('A bag of fresh snow. Ruprecht swears it is not from the ski resort.', 'Ein Sack Frischschnee. Ruprecht schwört, der ist nicht aus dem Skigebiet.') }); }
      const p = perkOf(c.perk!); takePerk(t, p, save);
      return done({ perk: p.id, text: tr('"No refunds. No receipts. No questions."', '„Kein Umtausch. Kein Kassenbon. Keine Fragen.“') });
    }
    case 'indulgence': {
      const off = c.id === 'big' ? 3 : 1; t.offset = Math.round((t.offset + off) * 100) / 100;
      return done({ co2: -off, text: c.id === 'big' ? tr('Congratulations, you are now climate neutral. The glacier was not informed.', 'Glückwunsch, du bist jetzt klimaneutral. Dem Gletscher hat das keiner gesagt.') : tr('Compensated! The CO₂ is still up there, but now it has a certificate.', 'Kompensiert! Das CO₂ ist immer noch da oben, aber jetzt mit Urkunde.') });
    }
    case 'icecream': {
      t.mass = Math.min(1, t.mass + 0.4);
      if (roll(t) < 0.45) { t.stops.splice(t.at + 1, 0, { kind: 'fight', foe: 'icecream', tag: 'icecream' }); return done({ mass: 0.4, fight: true, text: tr('Delicious. Then the ice-cream man recognises you: "That is MY stock walking around!"', 'Köstlich. Dann erkennt dich der Eismann: „Das ist doch MEINE Ware, die da rumläuft!“') }); }
      return done({ mass: 0.4, text: tr('Delicious. Strawberry, vanilla and a bit of yourself.', 'Köstlich. Erdbeer, Vanille und ein bisschen du selbst.') });
    }
    case 'heatwave': {
      if (c.id === 'freezer') { t.day += 2; if (t.day > BUDGET) t.done = 'spring'; return done({ days: 2, text: tr('Two days between the fish fingers. A security guard asks if you are on special offer.', 'Zwei Tage zwischen den Fischstäbchen. Ein Wachmann fragt, ob du im Angebot bist.') }); }
      t.heat = { add: c.id === 'fan' ? 0.12 : 0.3, fights: 2 };
      return done({ text: c.id === 'fan' ? tr('The fan blows warm air. But it blows.', 'Der Ventilator bläst warme Luft. Aber er bläst.') : tr('Twenty-six degrees in March. "Lovely weather", say the neighbours.', 'Sechsundzwanzig Grad im März. „Herrliches Wetter“, sagen die Nachbarn.') });
    }
    case 'hitchhiker': {
      if (c.id === 'ask') { t.day = Math.max(1, t.day - 1); return done({ days: -1, text: tr('He knows a shortcut. It really is one. You are as surprised as we are. One day saved.', 'Er kennt eine Abkürzung. Die ist wirklich eine. Du bist genauso überrascht wie wir. Ein Tag gespart.') }); }
      const p = offers(t, 1)[0]; if (p) takePerk(t, p, save); t.bags += 1;
      return done({ perk: p?.id, text: tr('He gives you a present and his whole life story. The present is better.', 'Er schenkt dir etwas und erzählt seine ganze Lebensgeschichte. Das Geschenk ist besser.') });
    }
    case 'suitcase': {
      const p = offers(t, 1)[0]; if (p) takePerk(t, p, save); t.bags += 2;
      return done({ perk: p?.id, text: tr('Inside: socks, a toothbrush and this. Heavy, though.', 'Darin: Socken, eine Zahnbürste und das hier. Schwer ist er aber.') });
    }
    // the event is over before the stage is played: whoever leaves in the middle of it gets nothing, and nothing twice
    case 'airfield': return done({ bonus: true, text: tr('You crack your knuckles. Snow does not crack, but it sounds good.', 'Du lässt die Knöchel knacken. Schnee knackt nicht, aber es klingt gut.') });
  }
}
/** after the bonus stage of the airfield: coal by the damage, and the real CO₂ of the trip goes down, one private jet fewer */
export function airfieldReward(t: Trip, r: { coal: number; co2: number }): { coal: number; co2: number } {
  const coal = Math.round(r.coal * coalMul(t)), before = t.co2;
  t.coal += coal; t.co2 = Math.max(0, Math.round((t.co2 - r.co2) * 100) / 100);
  return { coal, co2: Math.round((before - t.co2) * 100) / 100 };
}

// ------------------------------------------------------------------------------------------------ the end

/** coal for every day that was left when the trip arrived */
export const DAY_BONUS = 8;
/** writes a finished trip into the save game; returns the coal earned */
export function settle(save: Save, t: Trip): number {
  const won = t.done === 'won', bonus = won ? daysLeft(t) * DAY_BONUS : 0, consolation = won ? 0 : Math.round((10 + t.kos * 5) * [0.8, 1, 1.35][t.difficulty]);
  const total = Math.max(0, t.coal + bonus + consolation);
  save.coal += total; save.kos += t.kos; save.runs++;
  save.records.combo = Math.max(save.records.combo, t.best.combo); save.records.comboDmg = Math.max(save.records.comboDmg, t.best.dmg);
  if (won) { save.wins++; if (!save.endings.includes(t.who)) save.endings.push(t.who); }
  save.trips++; save.tripBest = Math.max(save.tripBest, ROUTE.indexOf(t.places[t.place] === 'skihall' ? 'ski' : t.places[t.place]) + (won ? 1 : 0));
  save.trip = null;
  return total;
}
export const finalBonus = (t: Trip): { days: number; coal: number } => ({ days: daysLeft(t), coal: t.done === 'won' ? daysLeft(t) * DAY_BONUS : 0 });

/** the computer's choice of transport in the balance tool: plane when time is short, otherwise a mix */
export function autoTravel(t: Trip, policy: Travel | 'mix'): Option {
  const o = options(t).filter((x) => !x.detour), legsLeft = ROUTE.length - 1 - ROUTE.indexOf(t.places[t.place] === 'skihall' ? 'ski' : t.places[t.place]);
  if (policy !== 'mix') { const want = o.find((x) => x.by === policy)!; return t.day + want.days + legsLeft * 2.2 + 2 > BUDGET ? o[0] : want; }
  const spare = BUDGET - t.day - legsLeft * 2.5;
  return spare > 9 ? o.find((x) => x.by === 'foot')! : spare > 3 ? o.find((x) => x.by === 'train')! : o[0];
}
void STYLES;
