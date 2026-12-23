// Checks of the trophies (src/game/achievements.ts): the ids of part 1 stay (old saves), every medal has both languages
// and an icon that exists, and the medals of part 2 fire on the moments they are meant for and not on others.
// Called from tools/test.ts.
import { MEDALS, type Moment } from '../src/game/achievements.ts';
import { tr } from '../src/game/lang.ts';
import { defaults, type Save } from '../src/game/save.ts';
import { newTrip, type Trip } from '../src/game/trip.ts';
import { dialogue, TRAVELLERS } from '../src/game/tripTexts.ts';
import { buildDef, STARTER } from '../src/sim/loadout.ts';
import { kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { KitId, World } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';
import { ICON_NAMES } from '../src/ui/skin/icons.ts';

type Ok = (c: unknown, name: string) => void;
const PART1 = ['intern', 'first', 'clean', 'combo10', 'combo4k', 'show', 'taunt', 'twig', 'chicken', 'thin', 'snow', 'tech', 'quick', 'both', 'steve', 'guenther', 'bunny', 'santa', 'sun', 'ruprecht', 'loop', 'quit', 'code', 'school', 'hats', 'arms', 'spender', 'online'];

/** a short fight against a character of the roster that the player has won (or lost) on paper */
function fight(foe: KitId | null, won = true, o: Partial<World['opts']> = {}): World {
  const w = createWorld([buildDef('you', 'You', STARTER), foe ? kitDef(foe) : buildDef('x', 'X', STARTER)], { time: 99, intro: 0, ...o }, 5);
  for (let i = 0; i < 30; i++) step(w, 0, 0);
  w.f[won ? 1 : 0].hp = 0; w.winner = won ? 0 : 1; w.phase = 'over';
  return w;
}
const trip = (f: (t: Trip) => void): Trip => { const t = newTrip(defaults(), 'own', 7); f(t); return t; };

export function medalChecks(ok: Ok): void {
  const ids = MEDALS.map((m) => m.id), two = MEDALS.filter((m) => m.part === 2);
  ok(new Set(ids).size === ids.length, 'medals: every id once');
  ok(PART1.every((id, i) => ids[i] === id && MEDALS[i].part !== 2), 'medals: the 28 ids of part 1 are still there, in their order');
  ok(two.length >= 14 && two.length <= 20, `medals: about 14 to 18 medals of part 2 (${two.length})`);
  for (const m of MEDALS) {
    ok(ICON_NAMES.includes(m.icon), `medal ${m.id}: icon ${m.icon} exists`);
    ok(m.name.en && m.name.de && m.text.en && m.text.de, `medal ${m.id}: both languages`);
    ok(Number.isInteger(m.coal) && m.coal >= 0, `medal ${m.id}: coal is a whole number`);
  }
  const by = (id: string) => MEDALS.find((m) => m.id === id)!;
  const fires = (id: string, m: Moment, s: Save = defaults()) => by(id).test(m, s);

  // the trip north
  const walked = trip((t) => { t.done = 'won'; t.legs = ['suburb', 'ski', 'depot', 'glacier'].map((from, i) => ({ from: from as never, to: 'x' as never, by: 'foot' as const, day: i * 6, days: 5, co2: 0, news: [] })); });
  const railed = trip((t) => { t.done = 'won'; t.co2 = 0.24; t.legs = walked.legs.map((l) => ({ ...l, by: 'train' as const, co2: 0.06 })); });
  ok(fires('zero', { trip: walked }) && !fires('rail', { trip: walked }), 'medals: on foot only is zero CO₂, not by train');
  ok(fires('rail', { trip: railed }) && !fires('zero', { trip: railed }), 'medals: by train only is the rail medal');
  const jetted = trip((t) => { t.done = 'won'; t.co2 = 0; t.legs = walked.legs.map((l) => ({ ...l, by: 'train' as const, co2: 0.06 })); });
  const flownJet = trip((t) => { t.done = 'won'; t.co2 = 0; t.legs = walked.legs.map((l, i) => ({ ...l, by: i ? 'train' as const : 'plane' as const })); });
  ok(fires('zero', { trip: jetted }) && !fires('zero', { trip: flownJet }), 'medals: by train with the jet wrecked is zero CO₂ too, but not after a flight');
  ok(!fires('zero', { trip: trip((t) => { t.done = 'won'; }) }) && !fires('zero', { trip: { ...walked, done: 'spring' } }), 'medals: no CO₂ medal without travelling or without arriving');
  const s = defaults(); ok(!fires('arrived', {}, s), 'medals: nobody has arrived in a new save');
  s.endings = ['own']; ok(fires('arrived', {}, s) && !fires('endings', {}, s), 'medals: one ending is arriving, not all of them');
  s.endings = [...TRAVELLERS]; ok(fires('endings', {}, s), 'medals: all eight endings');
  const bus = trip((t) => { t.stops = [{ kind: 'fight', foe: 'karen', stage: 'suburb', tag: 'sev' }]; t.at = 0; });
  ok(fires('sev', { w: fight('karen', false), me: 0, won: false, trip: bus }) && !fires('sev', { w: fight('karen'), me: 0, won: true, trip: bus }), 'medals: losing to the rail replacement bus, not beating it');
  ok(!fires('sev', { w: fight('karen', false), me: 0, won: false, trip: trip(() => {}) }), 'medals: losing elsewhere is not the bus');
  ok(fires('offset', { trip: trip((t) => { t.offset = 1; }) }) && !fires('offset', { trip: trip(() => {}) }), 'medals: the carbon certificate');
  ok(fires('suitcase', { trip: trip((t) => { t.bags = 2; }) }) && !fires('suitcase', { trip: trip((t) => { t.bags = 1; }) }), 'medals: the suitcase, not the hitchhiker');

  // thaw and weather
  const grass = fight(null, true, { thaw: { at: 0.9, rate: 0 } });
  ok(fires('grass', { w: grass, me: 0, won: true, mode: 'versus' }) && !fires('grass', { w: fight(null), me: 0, won: true, mode: 'versus' }), 'medals: a win on grass');
  ok(fires('yellow', { w: fight(null), me: 0, seen: new Set(['yellow']) }) && !fires('yellow', { w: fight(null), me: 0 }), 'medals: yellow snow comes from what was seen');
  const wx = defaults(); wx.marks = ['wx:sleet', 'wx:foehn']; ok(!fires('weather', {}, wx), 'medals: two kinds of weather are not all three');
  wx.marks.push('wx:sunhole'); ok(fires('weather', {}, wx), 'medals: all three kinds of weather');

  // the roster
  const klaus = fight('klaus'); ok(!fires('glued', { w: klaus, me: 0, won: true }), 'medals: Klaus beaten while loose is not the sit-in');
  klaus.f[1].k1 = 1; ok(fires('glued', { w: klaus, me: 0, won: true }), 'medals: Klaus beaten while glued');
  const fro = fight('frostine'); ok(fro.f[1].k4 === 1 && fro.f[1].k1 > 0 && !fires('cancel', { w: fro, me: 0, won: true }), 'medals: frostine with followers is not cancelled');
  fro.f[1].k1 = 0; ok(fires('cancel', { w: fro, me: 0, won: true }) && !fires('cancel', { w: fro, me: 0, won: false }), 'medals: frostine without followers, beaten');
  ok(fires('nose', { w: fight('bunny'), me: 0, seen: new Set(['nose']) }), 'medals: the nose comes from what was seen');

  // sequel jokes and the market
  for (const [id, event] of [['coldopen', 'coldopen'], ['pass', 'pass'], ['remaster', 'remaster'], ['coins', 'coins'], ['replay', 'replay']] as const) {
    ok(fires(id, { event }) && !fires(id, { event: 'loop' }), `medals: ${id} fires on its own moment only`);
  }
  const rm = defaults(); rm.settings.remastered = true; ok(fires('remaster', {}, rm), 'medals: Remastered also from the saved settings');
  // no medal of part 2 fires on an empty moment in a fresh save
  ok(two.every((m) => !m.test({}, defaults())), 'medals: nothing of part 2 in a fresh save');
  // the rail replacement bus can come on more than one train leg: Karen does not say the same lines twice
  const buses = (n: number) => trip((t) => { for (let i = 0; i < n; i++) t.legs.push({ from: 'suburb', to: 'ski', by: 'train', day: 1, days: 1, co2: 0.06, news: [{ id: 'sev', text: tr('', '') }] }); });
  const said = (n: number) => dialogue('karen', buses(n)).map((l) => l.text.en).join('|');
  ok(said(1) !== said(2) && said(2) !== said(3) && dialogue('karen', buses(2)).length === 5, 'trip: Karen on the second and third replacement bus has new lines');
}
