// Who can be picked on the select screen, how each one plays, and the seventeen snowmen of the joke in front of it.
import type { Loadout } from '../sim/types.ts';
import { tr, type T } from './lang.ts';

/** the first look at the select screen: "18 fighters!", seventeen of them are you in another hat */
export const GAG: Partial<Loadout>[] = [
  { hat: 'tophat' }, { hat: 'santa' }, { hat: 'cone' }, { hat: 'chef' }, { hat: 'ushanka' }, { hat: 'party' },
  { hat: 'beer' }, { hat: 'crown' }, { hat: 'halo' }, { hat: 'viking' }, { hat: 'propeller' }, { hat: 'headset' },
  { hat: 'bucket' }, { hat: 'duck' }, { hat: 'none', head: 'laser' }, { hat: 'none', head: 'chili' }, { hat: 'none', head: 'pot' },
];
/** the kind of fighter, as fighting games put it */
export const KIND: Record<string, T> = {
  own: tr('All-rounder', 'Allrounder'), paul: tr('Punching bag', 'Sandsack'), sloppy: tr('Glitch', 'Glitch'), klaus: tr('Fortress', 'Festung'),
  karen: tr('Zoner', 'Zonerin'), chad: tr('Brawler', 'Schläger'), harry: tr('Gambler', 'Zocker'), bernd: tr('Grappler', 'Grappler'),
  frostine: tr('Trapper', 'Fallenstellerin'), dennis: tr('Hit and run', 'Zuschlagen, wegrennen'), nils: tr('Counter', 'Konter'),
  steve: tr('Teleporter', 'Teleporter'), guenther: tr('Drunken master', 'Betrunkener Meister'), bunny: tr('Rushdown', 'Rushdown'),
  santa: tr('Big body', 'Schwerer Brocken'), sun: tr('Stage control', 'Bühnenkontrolle'), ruprecht: tr('Shopkeeper', 'Händler'),
};
/** a picture rendered by tools/portraits.mjs */
export const portraitUrl = (id: string): string => `./portraits/${id}.webp`;

/** the eighteen places of the select screen: you, the ten in costume, the six bosses, chance */
export const CELLS = ['own', 'paul', 'sloppy', 'klaus', 'karen', 'chad', 'harry', 'bernd', 'frostine', 'dennis', 'nils', 'steve', 'bunny', 'guenther', 'santa', 'sun', 'ruprecht', 'random'] as const;
/** bosses that can be picked from the start; the others have to be beaten in the arena first */
export const START_BOSSES = ['steve', 'bunny'];
export const BOSS_IDS = ['steve', 'guenther', 'bunny', 'santa', 'sun', 'ruprecht'];
export const unlocked = (id: string, beaten: readonly string[]): boolean => !BOSS_IDS.includes(id) || START_BOSSES.includes(id) || beaten.includes(id);
