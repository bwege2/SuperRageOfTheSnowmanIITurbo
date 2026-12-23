// Progress and settings in localStorage. Works (without memory) when storage is blocked inside an iframe.
import type { ArmId, BackId, BaseId, HatId, HeadId } from '../assets/contracts.ts';
import type { Loadout } from '../sim/types.ts';
import { STARTER } from '../sim/loadout.ts';
import { keys2Default, PAD, PRESETS, type KeyMap, type PadMap } from './input.ts';
import type { Scheme } from './schemes.ts';
import type { Trip } from './trip.ts';
import type { RankState } from './ranks.ts';

export type PartKey = `arm:${ArmId}` | `head:${HeadId}` | `base:${BaseId}` | `back:${BackId}` | `hat:${HatId}`;
export interface Settings {
  lang: 'en' | 'de'; quality: 'auto' | 'low' | 'medium' | 'high'; shake: number; flashes: boolean; kg: boolean; hitboxes: boolean;
  master: number; music: number; sfx: number; voice: number; difficulty: 0 | 1 | 2;
  keys1: KeyMap; keys2: KeyMap; pad: PadMap; layout: 'wasd' | 'arrows' | 'custom'; fullscreen: boolean; rumble: boolean;
  /** changes nothing, see the patch notes */
  remastered: boolean;
  /** control scheme of player 1 and 2 (game/schemes.ts) */
  schemes: [Scheme, Scheme];
  /** buttons on the screen: automatically on touch screens, always, never; and which of the two layouts */
  touch: 'auto' | 'on' | 'off'; touchScheme: 'modern' | 'snowman';
  /** one-time hints during a fight (game/hints.ts) */
  hints: boolean;
  /** the keys of player 2 know the laptop set: saves from before it are brought up to date once when they load (upgrade) */
  p2laptop?: boolean;
}
export interface Save {
  v: 1;
  coal: number; owned: PartKey[]; loadout: Loadout;
  /** which parts are offered in the shop */
  seen: string[];
  runs: number; wins: number; best: number; bestLoop: number; kos: number; spent: number;
  tutorial: boolean; firstFree: boolean; beaten: string[]; achievements: string[];
  records: { combo: number; comboDmg: number; parries: number };
  /** online name: two numbers, see net/insults.ts */
  nick: [number, number] | null;
  /** found by accident: 0 = never, 1 = known but off, 2 = everybody has a huge head */
  heads: 0 | 1 | 2;
  /** combos from the combo school: weapon:tier */
  learned: string[];
  /** the joke of the select screen has been seen */
  select: boolean;
  /** the trip north: the one under way (continued from the menu), how many were started, the furthest place, who finished it */
  trip: Trip | null; trips: number; tripBest: number; endings: string[];
  /** rank points of this computer (game/ranks.ts); an empty season means: never played for points */
  rank: RankState;
  /** small facts that trophies collect over several fights, e.g. "wx:sleet" (game/achievements.ts) */
  marks: string[];
  /** the one-time hints that have been read (game/hints.ts), e.g. "crit", "wx:foehn" */
  hints: string[];
  /** the bonus stage on its own (game/bonus.ts): the best score in euros of damage, and how often it was played */
  bonusBest: number; bonusPlays: number;
  settings: Settings;
}
const KEY = 'super-rage-of-the-snowman-2';
export const defaults = (): Save => ({
  v: 1, coal: 0, owned: ['arm:twig', 'head:carrot', 'base:ball', 'back:scarf', 'hat:none'], loadout: { ...STARTER }, seen: [], runs: 0, wins: 0, best: 0, bestLoop: 0, kos: 0, spent: 0, heads: 0, learned: [], select: false, trip: null, trips: 0, tripBest: 0, endings: [], rank: { pts: 0, season: '', best: 0, w: 0, l: 0 }, marks: [], hints: [], bonusBest: 0, bonusPlays: 0,
  tutorial: false, firstFree: false, beaten: [], achievements: [], records: { combo: 0, comboDmg: 0, parries: 0 }, nick: null,
  settings: {
    lang: (globalThis.navigator?.language ?? 'en').toLowerCase().startsWith('de') ? 'de' : 'en', quality: 'auto', shake: 1, flashes: true, kg: false, hitboxes: false, master: 0.8, music: 0.55, sfx: 0.9, voice: 0.9, difficulty: 1,
    keys1: structuredClone(PRESETS.wasd), keys2: keys2Default(), pad: structuredClone(PAD), layout: 'wasd', fullscreen: false, rumble: true, remastered: false,
    schemes: ['classic', 'classic'], touch: 'auto', touchScheme: 'snowman', hints: true, p2laptop: true,
  },
});
const sameKeys = (a: KeyMap | undefined, b: KeyMap): boolean => !!a && Object.keys(b).length === Object.keys(a).length && (Object.keys(b) as (keyof KeyMap)[]).every((k) => a[k]?.length === b[k].length && b[k].every((c) => a[k].includes(c)));
/** a stored save as the game knows it now: fields it does not have yet come from the defaults. Player 2 of a save from
 *  before the laptop set has the number pad alone (the old default): untouched, it gets the new default with both sets.
 *  Keys the player set by hand stay as they are, and so does the number pad picked as a preset in a save that knows the
 *  laptop set (p2laptop). */
export function upgrade(s: Partial<Save>): Save {
  const d = defaults(), out: Save = { ...d, ...s, records: { ...d.records, ...s.records }, loadout: { ...d.loadout, ...s.loadout }, settings: { ...d.settings, ...s.settings } };
  if (s.settings && !s.settings.p2laptop && sameKeys(s.settings.keys2, PRESETS.numpad)) out.settings.keys2 = keys2Default();
  return out;
}
function read(): Save {
  try {
    const raw = localStorage.getItem(KEY); if (!raw) return defaults();
    return upgrade(JSON.parse(raw) as Partial<Save>);
  } catch { return defaults(); }
}
export let save: Save = read();
let timer = 0;
export function persist(): void {
  clearTimeout(timer);
  timer = globalThis.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } }, 60) as unknown as number;
}
export function reset(): void { const s = save.settings; save = defaults(); save.settings = s; persist(); }
export const owns = (k: PartKey): boolean => save.owned.includes(k);
