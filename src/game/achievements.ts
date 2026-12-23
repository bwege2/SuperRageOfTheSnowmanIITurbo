// Small medals for big stupidity. Checked after every fight and at a few special moments; each one pays some coal.
// The first 28 are from part 1 (their ids stay, old saves keep them); the medals of part 2 have `part: 2`.
import { THAW } from '../sim/consts.ts';
import type { World } from '../sim/types.ts';
import { HATS_ALL, ARMS_ALL } from './catalog.ts';
import { tr, type T } from './lang.ts';
import { persist, save, type Save } from './save.ts';
import type { Trip } from './trip.ts';
import { TRAVELLERS } from './tripTexts.ts';

/** what just happened. `me` is the side of the player. `trip`: the trip north that is under way (or just ended).
 *  `seen`: what happened during the fight that its end no longer shows (see watch() in ui/medals.ts) */
export interface Moment {
  w?: World; me?: 0 | 1; foe?: string; boss?: boolean; won?: boolean; mode?: 'arena' | 'versus' | 'online' | 'tutorial';
  event?: 'giveup' | 'loop' | 'bought' | 'code' | 'school' | 'coldopen' | 'pass' | 'remaster' | 'coins' | 'replay' | 'jet';
  trip?: Trip; seen?: ReadonlySet<string>;
}
export interface Medal { id: string; name: T; text: T; icon: string; coal: number; secret?: boolean; part?: 2; test(m: Moment, s: Save): boolean }
const F = (m: Moment) => m.w!.f[m.me ?? 0], O = (m: Moment) => m.w!.f[(1 - (m.me ?? 0)) as 0 | 1], fight = (m: Moment) => !!m.w && m.mode !== 'tutorial', won = (m: Moment) => fight(m) && !!m.won;
const beat = (id: string) => (m: Moment) => won(m) && m.mode === 'arena' && m.foe === id;
/** the system of the opponent (a character of the roster), and a finished trip */
const foeKit = (m: Moment) => m.w!.defs[1 - (m.me ?? 0)].kit, arrived = (m: Moment) => m.trip?.done === 'won' && m.trip.legs.length > 0;
/** the weather a fight was won in, remembered in save.marks */
const WEATHER = ['sleet', 'foehn', 'sunhole'] as const;

export const MEDALS: Medal[] = [
  { id: 'intern', name: tr('Workplace Bullying', 'Mobbing am Arbeitsplatz'), text: tr('Finish the tutorial', 'Das Tutorial abschließen'), icon: 'book', coal: 10, test: (m) => m.mode === 'tutorial' },
  { id: 'first', name: tr('Cold-Blooded Assault', 'Körperverletzung (kalt)'), text: tr('Win a fight', 'Einen Kampf gewinnen'), icon: 'fist_right', coal: 10, test: won },
  { id: 'clean', name: tr('Not a Drop Lost', 'Keinen Tropfen verloren'), text: tr('Win without losing any mass', 'Gewinnen, ohne Masse zu verlieren'), icon: 'shield', coal: 40, test: (m) => won(m) && F(m).stats.taken < 1 },
  { id: 'combo10', name: tr('Ten in One Blow', 'Zehn auf einen Streich'), text: tr('Land a ten-hit combo', 'Eine Combo mit zehn Treffern'), icon: 'combo', coal: 20, test: (m) => fight(m) && F(m).stats.maxCombo >= 10 },
  { id: 'combo4k', name: tr('Four Grand, Cash', 'Viertausend, bar auf die Kralle'), text: tr('4000 damage in one combo', '4000 Schaden in einer Combo'), icon: 'power', coal: 30, test: (m) => fight(m) && F(m).stats.maxComboDmg >= 4000 },
  { id: 'show', name: tr('Show-Off', 'Angeber'), text: tr('Three perfect parries in one fight', 'Drei perfekte Paraden in einem Kampf'), icon: 'parry', coal: 30, test: (m) => fight(m) && F(m).stats.perfects >= 3 },
  { id: 'taunt', name: tr('Character Development', 'Charakterbildung'), text: tr('Taunt three times in a fight and still win', 'Dreimal in einem Kampf verspotten und trotzdem gewinnen'), icon: 'rage', coal: 30, test: (m) => won(m) && F(m).stats.taunts >= 3 },
  { id: 'twig', name: tr('Low Budget', 'Low Budget'), text: tr('Beat a boss with two bare twigs', 'Einen Boss mit zwei nackten Zweigen besiegen'), icon: 'twig', coal: 60, test: (m) => won(m) && m.mode === 'arena' && !!m.boss && m.w!.defs[m.me ?? 0].loadout.armL === 'twig' && m.w!.defs[m.me ?? 0].loadout.armR === 'twig' },
  { id: 'chicken', name: tr('Poultry Damage', 'Geflügelschaden'), text: tr('Win with the rubber chicken in your right hand', 'Mit dem Gummihuhn in der rechten Hand gewinnen'), icon: 'chicken', coal: 30, test: (m) => won(m) && m.w!.defs[m.me ?? 0].loadout.armR === 'chicken' },
  { id: 'thin', name: tr('Remaining Snow', 'Restschnee'), text: tr('Win with less than 8 % of your mass', 'Mit weniger als 8 % Masse gewinnen'), icon: 'mass', coal: 30, test: (m) => won(m) && F(m).hp < m.w!.defs[m.me ?? 0].maxHp * 0.08 },
  { id: 'snow', name: tr('Never Eat Yellow Snow', 'Gelber Schnee ist auch Schnee'), text: tr('Regain half a snowman\'s worth of mass in one fight', 'In einem Kampf einen halben Schneemann vom Boden aufsammeln'), icon: 'pile', coal: 30, test: (m) => fight(m) && F(m).stats.snow > 5000 },
  { id: 'tech', name: tr('Personal Space', 'Individualabstand'), text: tr('Escape two throws in one fight', 'Sich zweimal in einem Kampf aus einem Wurf befreien'), icon: 'throw', coal: 20, test: (m) => fight(m) && F(m).stats.techs >= 2 },
  { id: 'quick', name: tr('Well, That Was Quick', 'Das ging schnell'), text: tr('Lose in under fifteen seconds', 'In unter fünfzehn Sekunden verlieren'), icon: 'speed', coal: 15, secret: true, test: (m) => fight(m) && !m.won && O(m).hp > 0 && m.w!.frame < 15 * 60 + 400 && F(m).hp <= 0 },
  { id: 'both', name: tr('Peace Was Never an Option', 'Frieden war nie eine Option'), text: tr('Knock each other out at the same time', 'Sich gegenseitig gleichzeitig umhauen'), icon: 'versus', coal: 30, secret: true, test: (m) => fight(m) && F(m).hp <= 0 && O(m).hp <= 0 },
  { id: 'steve', name: tr('Reported', 'Gemeldet'), text: tr('Beat Salty Steve', 'Salzigen Steve besiegen'), icon: 'star', coal: 25, test: beat('steve') },
  { id: 'guenther', name: tr('Last Orders', 'Sperrstunde'), text: tr('Beat Mulled-Wine Günther', 'Glühwein-Günther besiegen'), icon: 'star', coal: 35, test: beat('guenther') },
  { id: 'bunny', name: tr('Cancel Easter', 'Ostern fällt aus'), text: tr('Beat Harald', 'Harald besiegen'), icon: 'star', coal: 35, test: beat('bunny') },
  { id: 'santa', name: tr('Unionised', 'Betriebsrat gegründet'), text: tr('Beat Santa', 'Santa besiegen'), icon: 'star', coal: 50, test: beat('santa') },
  { id: 'sun', name: tr('The 1.5 Degree Target', 'Das 1,5-Grad-Ziel'), text: tr('Beat Sunny. The planet says thanks and forgets about it', 'Sunny besiegen. Der Planet bedankt sich und vergisst es wieder'), icon: 'star', coal: 80, test: beat('sun') },
  { id: 'ruprecht', name: tr('Customer Service', 'Kundenservice'), text: tr('Beat Knecht Ruprecht in his own basement', 'Knecht Ruprecht im eigenen Keller besiegen'), icon: 'star', coal: 120, test: beat('ruprecht') },
  { id: 'loop', name: tr('Another Winter', 'Noch ein Winter'), text: tr('Keep going after the end', 'Nach dem Ende weitermachen'), icon: 'arena', coal: 40, test: (m) => m.event === 'loop' },
  { id: 'quit', name: tr('Rage Quit', 'Rage Quit'), text: tr('Give up', 'Aufgeben'), icon: 'back', coal: 1, secret: true, test: (m) => m.event === 'giveup' },
  { id: 'code', name: tr('Migraine', 'Migräne'), text: tr('Enter a very old code in the menu', 'Im Menü einen sehr alten Code eingeben'), icon: 'crown', coal: 30, secret: true, test: (m) => m.event === 'code' },
  { id: 'school', name: tr('Top of the Class', 'Klassenbester'), text: tr('Learn all four combos of one weapon', 'Alle vier Combos einer Waffe lernen'), icon: 'book', coal: 30, test: (_, s) => s.learned.some((k) => [0, 1, 2, 3].every((i) => s.learned.includes(`${k.split(':')[0]}:${i}`))) },
  { id: 'hats', name: tr('Hat Stand', 'Hutständer'), text: tr('Own six hats. You have one head', 'Sechs Hüte besitzen. Du hast einen Kopf'), icon: 'tophat', coal: 40, test: (_, s) => HATS_ALL.filter((k) => s.owned.includes(k)).length >= 6 },
  { id: 'arms', name: tr('Arms Race', 'Wettrüsten'), text: tr('Own every weapon', 'Alle Waffen besitzen'), icon: 'shop', coal: 150, test: (_, s) => ARMS_ALL.every((k) => s.owned.includes(k)) },
  { id: 'spender', name: tr('Coal Phase-Out Postponed', 'Kohleausstieg verschoben'), text: tr('Spend 1500 coal', '1500 Kohle ausgeben'), icon: 'coal', coal: 50, test: (_, s) => s.spent >= 1500 },
  { id: 'online', name: tr('Social Contact', 'Soziale Kontakte'), text: tr('Fight somebody online', 'Online gegen jemanden kämpfen'), icon: 'online', coal: 30, test: (m) => m.mode === 'online' && !!m.w },
  // ---------------------------------------------------------------------------------------------- part 2: the trip north
  { id: 'arrived', part: 2, name: tr('Punctual for Once', 'Ausnahmsweise pünktlich'), text: tr('Reach the Easter bonfire before spring', 'Vor dem Frühling am Osterfeuer ankommen'), icon: 'rage', coal: 60, test: (_, s) => s.endings.length > 0 },
  { id: 'rail', part: 2, name: tr('Rail Enthusiast', 'Bahnfahrer aus Überzeugung'), text: tr('Reach the bonfire by train only', 'Nur mit dem Zug am Osterfeuer ankommen'), icon: 'train', coal: 60, test: (m) => arrived(m) && m.trip!.legs.every((l) => l.by === 'train') },
  { id: 'zero', part: 2, name: tr('Carbon Neutral, Really', 'Wirklich klimaneutral'), text: tr('Reach the bonfire without flying, at zero tonnes of real CO₂', 'Ohne Flug ankommen, mit null Tonnen echtem CO₂'), icon: 'leaf', coal: 80, test: (m) => arrived(m) && m.trip!.legs.length > 0 && m.trip!.legs.every((l) => l.by !== 'plane') && m.trip!.co2 === 0 },
  { id: 'endings', part: 2, name: tr('Eight Times North', 'Achtmal nach Norden'), text: tr('See all eight endings', 'Alle acht Enden sehen'), icon: 'crown', coal: 200, test: (_, s) => TRAVELLERS.every((id) => s.endings.includes(id)) },
  { id: 'sev', part: 2, name: tr('End of the Line', 'Endstation'), text: tr('Lose to the rail replacement bus', 'Gegen den Schienenersatzverkehr verlieren'), icon: 'bus', coal: 15, secret: true, test: (m) => fight(m) && !m.won && m.trip?.stops[m.trip.at]?.tag === 'sev' },
  { id: 'offset', part: 2, name: tr('Indulgence Granted', 'Ablass erteilt'), text: tr('Buy a carbon certificate on the way', 'Unterwegs ein CO₂-Zertifikat kaufen'), icon: 'tree', coal: 5, test: (m) => (m.trip?.offset ?? 0) > 0 },
  { id: 'suitcase', part: 2, name: tr('Not Mine, Officer', 'Ist nicht meiner, Herr Wachtmeister'), text: tr('Take the suitcase that is not yours', 'Den Koffer mitnehmen, der nicht deiner ist'), icon: 'sack', coal: 20, test: (m) => (m.trip?.bags ?? 0) >= 2 },
  // ---------------------------------------------------------------------------------------------- part 2: thaw and weather
  { id: 'grass', part: 2, name: tr('Groundskeeper', 'Platzwart'), text: tr('Win a fight on grass', 'Einen Kampf auf Rasen gewinnen'), icon: 'flower', coal: 25, test: (m) => won(m) && m.w!.thaw >= THAW.grass },
  { id: 'yellow', part: 2, name: tr('We Did Warn You', 'Wir hatten dich gewarnt'), text: tr('Pick up yellow snow', 'Gelben Schnee aufheben'), icon: 'poison', coal: 1, secret: true, test: (m) => fight(m) && !!m.seen?.has('yellow') },
  { id: 'weather', part: 2, name: tr('All-Weather Snowman', 'Allwetter-Schneemann'), text: tr('Win in sleet, in the Föhn and under the sun hole', 'Bei Graupel, im Föhn und unter dem Sonnenloch gewinnen'), icon: 'frost', coal: 50, test: (_, s) => WEATHER.every((x) => s.marks.includes(`wx:${x}`)) },
  // ---------------------------------------------------------------------------------------------- part 2: the roster
  { id: 'nose', part: 2, name: tr('Rhinoplasty', 'Nasenkorrektur'), text: tr('Get your stolen nose back from Harald', 'Die geklaute Nase bei Harald wieder abholen'), icon: 'carrot', coal: 25, test: (m) => fight(m) && !!m.seen?.has('nose') },
  { id: 'glued', part: 2, name: tr('Sit-In Cleared', 'Sitzblockade geräumt'), text: tr('Beat Klaus while he is glued to the floor', 'Klaus besiegen, während er festklebt'), icon: 'slow', coal: 30, test: (m) => won(m) && foeKit(m) === 'klaus' && O(m).k1 === 1 },
  { id: 'matsch', part: 2, secret: true, name: tr('Dirty Little Secret', 'Schmutziges Geheimnis'), text: tr('Beat your evil twin by the roadside', 'Deinen bösen Zwilling am Straßenrand besiegen'), icon: 'mass', coal: 60, test: (m) => won(m) && m.foe === 'matsch' },
  { id: 'cancel', part: 2, name: tr('Cancelled', 'Gecancelt'), text: tr('Beat frostine after she has lost every follower', 'frostine besiegen, nachdem sie alle Follower verloren hat'), icon: 'headset', coal: 30, test: (m) => won(m) && foeKit(m) === 'frostine' && O(m).k4 === 1 && O(m).k1 === 0 },
  // ---------------------------------------------------------------------------------------------- part 2: what every sequel has
  { id: 'coldopen', part: 2, name: tr('Previously On', 'Was bisher geschah'), text: tr('Watch the whole cold open without skipping', 'Den ganzen Rückblick ansehen, ohne zu überspringen'), icon: 'tape', coal: 20, test: (m) => m.event === 'coldopen' },
  { id: 'pass', part: 2, name: tr('Valued Customer', 'Geschätzter Kunde'), text: tr('Buy the season pass anyway', 'Den Season Pass trotzdem kaufen'), icon: 'sale', coal: 0, test: (m) => m.event === 'pass' },
  { id: 'remaster', part: 2, name: tr('Placebo', 'Placebo'), text: tr('Turn on Remastered', 'Remastered einschalten'), icon: 'gear', coal: 10, test: (m, s) => m.event === 'remaster' || s.settings.remastered },
  { id: 'coins', part: 2, name: tr('Pay to Win', 'Pay to Win'), text: tr('Put three coins into the cabinet of 1991', 'Drei Münzen in den Automaten von 1991 werfen'), icon: 'coin', coal: 3, test: (m) => m.event === 'coins' },
  { id: 'replay', part: 2, name: tr('Director\'s Cut', 'Director\'s Cut'), text: tr('Keep a replay for good', 'Ein Replay für immer behalten'), icon: 'arrow', coal: 15, test: (m) => m.event === 'replay' },
  { id: 'jet', part: 2, name: tr('One Jet Fewer', 'Ein Jet weniger'), text: tr('Wreck the private jet of the bonus stage before the time is up', 'Den Privatjet der Bonusrunde vor Ablauf der Zeit verschrotten'), icon: 'rocket', coal: 40, test: (m) => m.event === 'jet' },
];
/** returns the medals that were just won; the coal is already in the purse */
export function checkMedals(m: Moment): Medal[] {
  remember(m, save);
  const got = MEDALS.filter((x) => !save.achievements.includes(x.id) && x.test(m, save));
  for (const x of got) { save.achievements.push(x.id); save.coal += x.coal; }
  if (got.length) persist(); return got;
}
/** what a medal needs from more than one fight goes into save.marks: the weather of every won fight */
function remember(m: Moment, s: Save): void {
  const wx = m.w?.opts.weather;
  if (wx && won(m) && !s.marks.includes(`wx:${wx}`)) { s.marks.push(`wx:${wx}`); persist(); }
}
