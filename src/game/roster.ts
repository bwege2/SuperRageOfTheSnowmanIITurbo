// Who can be picked on the select screen, how each one plays, and the seventeen snowmen of the joke in front of it.
import type { Loadout } from '../sim/types.ts';
import { STYLES, type Style } from './ai.ts';
import { tr, type T } from './lang.ts';
import { MATSCH, MATSCH_KIND, MATSCH_PLAYS } from './matsch.ts';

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
  matsch: MATSCH_KIND,
};
/** a picture rendered by tools/portraits.mjs */
export const portraitUrl = (id: string): string => `./portraits/${id}.webp`;

/** the eighteen places of the select screen: you, the ten in costume, the six bosses, chance */
export const CELLS = ['own', 'paul', 'sloppy', 'klaus', 'karen', 'chad', 'harry', 'bernd', 'frostine', 'dennis', 'nils', 'steve', 'bunny', 'guenther', 'santa', 'sun', 'ruprecht', 'random'] as const;
/** bosses that can be picked from the start; the others have to be beaten in the arena first */
export const START_BOSSES = ['steve', 'bunny'];
export const BOSS_IDS = ['steve', 'guenther', 'bunny', 'santa', 'sun', 'ruprecht'];
/** the secret fighters: not on the grid of eighteen; once beaten on the trip, Matsch waits under the ? (ui/screens/select.ts) */
export const SECRET = [MATSCH] as const;
export const unlocked = (id: string, beaten: readonly string[]): boolean => ((SECRET as readonly string[]).includes(id) || BOSS_IDS.includes(id) ? START_BOSSES.includes(id) || beaten.includes(id) : true);

/** the own system of each playable character of the start roster (see src/sim/kits.ts): name and one line */
export const SYSTEM: Record<string, { name: T; text: T }> = {
  bernd: { name: tr('Lunch Break', 'Mittagspause'), text: tr('Once per round {SP} stops the clock: both stand still for three seconds, Bernd eats and gets 5 percent back. A hit before the first bite and the sandwich is gone.', 'Einmal pro Runde hält {SP} die Uhr an: Drei Sekunden stehen beide still, Bernd isst und bekommt 5 Prozent zurück. Ein Treffer vor dem ersten Bissen und das Brot ist weg.') },
  karen: { name: tr('The Manager', 'Der Chef'), text: tr('{F} + {SP} calls the manager. He stands in the way, blocks what flies and shoves whoever comes too close. Then he is in a meeting for ten seconds.', '{F} + {SP} ruft den Chef. Er steht im Weg, hält auf, was fliegt, und schubst, wer zu nah kommt. Danach ist er zehn Sekunden im Meeting.') },
  harry: { name: tr('$COAL', '$KOHLE'), text: tr('His damage follows the price: from ×0.6 to ×1.6, new every second. {F} + {SP} pumps it, {D} + {SP} holds it. At the bottom it likes to stay.', 'Sein Schaden folgt dem Kurs: von ×0,6 bis ×1,6, jede Sekunde neu. {F} + {SP} pumpt, {D} + {SP} hält. Unten bleibt er gern hängen.') },
  frostine: { name: tr('Followers', 'Follower'), text: tr('Stories, long combos, counters and perfect parries bring followers; every combo against her costs one. More followers, more damage. Without them she is nothing.', 'Storys, lange Combos, Konter und perfekte Paraden bringen Follower; jede Combo gegen sie kostet einen. Mehr Follower, mehr Schaden. Ohne sie ist sie nichts.') },
  klaus: { name: tr('Glued', 'Festgeklebt'), text: tr('{D} + {SP} glues him to the floor: no knock-back, no throws, long reach, but no walking. Again and the solvent needs its time. Loose he is slow.', '{D} + {SP} klebt ihn fest: kein Rückstoß, keine Würfe, lange Reichweite, aber kein Schritt. Nochmal, und das Lösungsmittel braucht seine Zeit. Lose ist er langsam.') },
  steve: { name: tr('Tilt', 'Tilt'), text: tr('Whoever is behind gets faster and harder, but sloppier: every move takes longer to recover. {B} + {SP} pulls the plug once per round, even in the middle of your combo.', 'Wer hinten liegt, wird schneller und härter, aber schlampiger: Nach jedem Angriff erholt er sich langsamer. {B} + {SP} zieht einmal pro Runde den Stecker, sogar mitten in deiner Combo.') },
  bunny: { name: tr('Season', 'Saison'), text: tr('Every special that hits adds to the season: up to five stacks, each eight percent more damage. A hard knock-down costs one. Little life, short arms.', 'Jedes Spezial, das trifft, verlängert die Saison: bis zu fünf Stufen, je acht Prozent mehr Schaden. Ein harter Niederschlag kostet eine. Wenig Leben, kurze Arme.') },
};
/** what the select screen says about them now that people can play them */
export const PLAYS: Record<string, T> = {
  bernd: tr('Grabs you with an application, files your blows for later, and takes his lunch break by law. Cannot jump.', 'Packt dich mit einem Antrag, legt deine Schläge auf Wiedervorlage und macht Mittagspause, ist Vorschrift. Springen kann er nicht.'),
  karen: tr('Throws one-star reviews at three heights and calls the manager. Helpless up close.', 'Wirft Ein-Stern-Bewertungen in drei Höhen und ruft den Chef. Aus der Nähe hilflos.'),
  harry: tr('Hits as hard as the chart says. Pump it, hold it, or pull the rug.', 'Schlägt so hart, wie der Kurs sagt. Pumpen, halten oder den Teppich ziehen.'),
  frostine: tr('Traps you in her ring light and gets stronger with every follower. Make it short.', 'Fängt dich im Ringlicht und wird mit jedem Follower stärker. Mach es kurz.'),
  klaus: tr('Glues himself down and becomes a wall. Jump on him before he notices.', 'Klebt sich fest und wird zur Mauer. Spring ihm drauf, bevor er es merkt.'),
  steve: tr('Teleports through lag, salts your snow and rage-quits your combo. Gets worse when he loses.', 'Teleportiert per Lag, versalzt deinen Schnee und ragequittet deine Combo. Wird schlimmer, wenn er verliert.'),
  bunny: tr('Steals your nose, lays eggs, gets stronger all season. Folds in two hits.', 'Klaut dir die Nase, legt Eier, wird die ganze Saison stärker. Knickt nach zwei Treffern ein.'),
  matsch: MATSCH_PLAYS,
};
/** how the computer plays them in versus: as fighters with a system, not as the gimmicks of the arena */
const KIT_STYLE: Record<string, Style> = {
  bernd: { ...STYLES.grappler, jump: 0.04, parry: 0.3, zoning: 0.3 },
  karen: { ...STYLES.zoner, aggression: 0.2, zoning: 0.9, throws: 0.05, jump: 0.04, special: 0.6 },
  harry: { ...STYLES.wild, jump: 0.25, special: 0.6 },
  frostine: { ...STYLES.balanced, zoning: 0.45, special: 0.55, parry: 0.35 },
  klaus: { ...STYLES.turtle, zoning: 0.6, jump: 0, throws: 0.15 },
  steve: { ...STYLES.balanced, aggression: 0.6, special: 0.5 },
  bunny: { ...STYLES.rushdown, jump: 0.35 },
};
export const kitStyle = (id: string): Style | undefined => KIT_STYLE[id];
