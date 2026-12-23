// The rival dialogues of the trip north (src/game/tripTalk.ts): every pair of rival and roster traveller that can meet
// has a dialogue of its own, in both languages, in the shape of the others, and every line fits the dialogue box.
import { tr } from '../src/game/lang.ts';
import { defaults } from '../src/game/save.ts';
import { newTrip, PLACES, type Trip } from '../src/game/trip.ts';
import { TALK } from '../src/game/tripTalk.ts';
import { dialogue, MIRROR, RIVALS, TRAVELLERS, type Line } from '../src/game/tripTexts.ts';

type Ok = (c: unknown, name: string) => void;
/** the longest line the box takes: as long as the longest of the snowman's own lines (Santa, in German), which fits
 *  in two rows on a phone at 844 x 390 and in two rows at 1600 x 900 */
export const LINE_MAX = 115;

/** who can meet whom on the trip (src/game/trip.ts): the boss of every place, Karen on the rail replacement bus,
 *  Steve on the diversion, Klaus glued to the road. A traveller never meets himself: that is the mirror match */
export function talkPairs(): [string, string][] {
  const rivals = [...new Set([...Object.values(PLACES).map((p) => p.boss), 'karen', 'steve', 'klaus'])];
  return rivals.flatMap((foe) => TRAVELLERS.filter((who) => who !== 'own' && who !== foe).map((who): [string, string] => [foe, who]));
}

export function talkChecks(ok: Ok): void {
  const s = defaults(), pairs = talkPairs();
  // a trip that flew `planes` times and took `sevs` rail replacement buses so far
  const trip = (who: string, planes: number, sevs: number): Trip => {
    const t = newTrip(s, who, 3);
    for (let i = 0; i < planes; i++) t.legs.push({ from: 'suburb', to: 'ski', by: 'plane', day: 1, days: 1, co2: 0.9, news: [] });
    for (let i = 0; i < sevs; i++) t.legs.push({ from: 'suburb', to: 'ski', by: 'train', day: 1, days: 3, co2: 0.06, news: [{ id: 'sev', text: tr('', '') }] });
    t.co2 = planes * 0.9 + sevs * 0.06;
    return t;
  };
  const states: [number, number][] = [[0, 0], [0, 1], [1, 1], [0, 2], [2, 2], [0, 3], [4, 7], [2, 0], [3, 0], [4, 0]];
  const said = (l: Line[]) => l.map((x) => `${x.me ? '>' : '<'}${x.text.en}|${x.text.de}`).join('/');

  const missing: string[] = [], shape: string[] = [], text: string[] = [], long: string[] = [], fallback: string[] = [], same: string[] = [];
  let longest = 0;
  for (const [foe, who] of pairs) {
    const talk = TALK[foe]?.[who];
    if (!talk) { missing.push(`${foe}->${who}`); continue; }
    for (const [planes, sevs] of states) {
      const t = trip(who, planes, sevs), lines = dialogue(foe, t), id = `${foe}->${who} (${planes} flights, ${sevs} buses)`;
      if (said(lines) !== said(talk(t))) fallback.push(id);
      if (lines.length < 4 || lines.length > 5 || lines[0].me || lines[lines.length - 1].me || lines.some((l, i) => l.me !== (i % 2 === 1))) shape.push(id);
      for (const l of lines) {
        for (const x of [l.text.en, l.text.de]) {
          if (!x.trim() || x !== x.trim() || /undefined|NaN|\$\{|\{|\}|\s\s/.test(x)) text.push(`${id}: "${x}"`);
          if (x.length > LINE_MAX) long.push(`${id}: ${x.length} "${x}"`);
          longest = Math.max(longest, x.length);
        }
      }
      // the German is written, not forgotten: most lines differ from the English
      if (lines.filter((l) => l.text.en !== l.text.de).length < lines.length - 1) same.push(id);
    }
  }
  ok(!missing.length, `talk: every rival has a dialogue of its own with every roster traveller he can meet, ${pairs.length - missing.length} of ${pairs.length} (${missing.join(', ')})`);
  ok(!fallback.length, `talk: the trip shows these dialogues and not the snowman's with two stock answers (${fallback.slice(0, 5).join(', ')})`);
  ok(!shape.length, `talk: 4 or 5 lines, foe and traveller take turns, the foe speaks first and last (${shape.slice(0, 5).join(', ')})`);
  ok(!text.length, `talk: no line is empty or has a hole in it (${text.slice(0, 5).join(', ')})`);
  ok(!long.length, `talk: every line fits the box, at most ${LINE_MAX} characters; longest ${longest} (${long.slice(0, 5).join(', ')})`);
  ok(!same.length, `talk: every dialogue is written in German too (${same.slice(0, 5).join(', ')})`);

  // no dialogue for a pair that can never happen (a typo in a key would be one)
  const can = new Set(pairs.map(([f, w]) => `${f}->${w}`));
  const stray = Object.entries(TALK).flatMap(([foe, row]) => Object.keys(row).map((who) => `${foe}->${who}`)).filter((k) => !can.has(k));
  ok(!stray.length, `talk: no dialogue for a pair that cannot meet (${stray.join(', ')})`);
  ok(Object.keys(TALK).every((foe) => !!RIVALS[foe]), 'talk: every rival of the table also has the snowman\'s dialogue');

  // the traveller answers in character: no answer is used for two pairs
  const answers = new Map<string, string>(), twice: string[] = [];
  for (const [foe, who] of pairs) for (const [planes, sevs] of states) for (const l of TALK[foe]?.[who]?.(trip(who, planes, sevs)) ?? []) {
    if (!l.me) continue;
    const prev = answers.get(l.text.en); if (prev && prev !== `${foe}->${who}`) twice.push(`"${l.text.en}" (${prev}, ${foe}->${who})`); answers.set(l.text.en, `${foe}->${who}`);
  }
  ok(!twice.length, `talk: no traveller's answer is used for two rivals (${[...new Set(twice)].slice(0, 4).join(', ')})`);

  // Karen remembers: the first bus, the second, the third and later ones are each said differently, for every traveller
  const karen = pairs.filter(([f]) => f === 'karen').map(([, w]) => w), bus = (who: string, n: number) => said(dialogue('karen', trip(who, 0, n)));
  ok(karen.length === 6 && karen.every((w) => bus(w, 1) !== bus(w, 2) && bus(w, 2) !== bus(w, 3) && bus(w, 3) !== bus(w, 4) && bus(w, 0) === bus(w, 1)), 'talk: Karen on the second, third and fourth replacement bus has new lines for every traveller');
  // the sun knows whether you flew, and how often
  const sun = pairs.filter(([f]) => f === 'sun').map(([, w]) => w), lit = (who: string, planes: number) => said(dialogue('sun', trip(who, planes, 0)));
  ok(sun.length === 7 && sun.every((w) => lit(w, 0) !== lit(w, 2) && lit(w, 2) !== lit(w, 3) && lit(w, 1) === lit(w, 0)), 'talk: Sunny talks about the flights from 1.5 tonnes of CO₂ on, with their number, for every traveller');
  // the own snowman keeps his dialogues, the mirror match stays
  ok(Object.keys(RIVALS).every((foe) => said(dialogue(foe, trip('own', 3, 2))) === said(RIVALS[foe](trip('own', 3, 2)))), 'talk: the own snowman keeps his dialogues');
  ok(['bernd', 'harry', 'bunny', 'karen', 'steve'].every((w) => dialogue(w, trip(w, 0, 0)) === MIRROR), 'talk: a traveller who meets himself gets the mirror match');
}
