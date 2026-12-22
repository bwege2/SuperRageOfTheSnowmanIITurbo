// No commentator, a weather report: a strip at the bottom of the screen describes the fight as a forecast.
// Lines are picked by the clock of the fight, so both screens of an online duel show the same weather.
import { t, tr, type T } from '../game/lang.ts';
import type { GameEvent, World } from '../sim/types.ts';
import { div, h, span } from './dom.ts';

type Kind = 'start' | 'combo' | 'counter' | 'perfect' | 'throw' | 'wall' | 'big' | 'storm' | 'meltdown' | 'taunt' | 'calm' | 'low' | 'snow' | 'theft' | 'melt' | 'ko' | 'time';
/** {a} = the side it is about, {b} = the other one, {n} = a number */
const LINES: Record<Kind, T[]> = {
  start: [
    tr('Today: {a} against {b}. Chance of violence: 100 %.', 'Heute: {a} gegen {b}. Gewaltwahrscheinlichkeit: 100 %.'),
    tr('Forecast for this round: cloudy with a chance of fists.', 'Aussichten für diese Runde: wolkig, vereinzelt Fäuste.'),
    tr('Temperatures stable for now. Snowmen, less so.', 'Die Temperaturen bleiben vorerst stabil. Die Schneemänner eher nicht.'),
  ],
  combo: [
    tr('Heavy showers of hits over {b}. Up to {n} per square metre.', 'Starke Trefferschauer über {b}. Bis zu {n} pro Quadratmeter.'),
    tr('A band of {n} hits moves across {b}. No end in sight.', 'Ein Band aus {n} Treffern zieht über {b} hinweg. Kein Ende in Sicht.'),
    tr('{n} hits in a row: the wettest combo since records began.', '{n} Treffer am Stück: die nasseste Combo seit Beginn der Aufzeichnungen.'),
  ],
  counter: [
    tr('Locally counters, towards evening punishment.', 'Örtlich Konter, gegen Abend Bestrafung.'),
    tr('{b} pressed a button at the wrong time. Visibility: poor.', '{b} hat zur falschen Zeit gedrückt. Sichtweite: schlecht.'),
  ],
  perfect: [
    tr('A cold front around {a} deflects everything. Clear skies.', 'Eine Kaltfront rund um {a} lenkt alles ab. Klarer Himmel.'),
    tr('Perfect parry by {a}. Time stood still, the meteorologists too.', 'Perfekte Parade von {a}. Die Zeit stand still, die Meteorologen auch.'),
  ],
  throw: [
    tr('Gusts of up to two snowmen per second.', 'Böen bis zu zwei Schneemännern pro Sekunde.'),
    tr('{b} briefly became airborne. Landing: rough.', '{b} war kurz in der Luft. Landung: holprig.'),
  ],
  wall: [
    tr('Low pressure at the wall. Mostly {b}.', 'Tiefdruck an der Wand. Hauptsächlich {b}.'),
    tr('{b} sticks to the wall. Unusual for the season.', '{b} klebt an der Wand. Für die Jahreszeit ungewöhnlich.'),
  ],
  big: [
    tr('Hail the size of fists. Real fists.', 'Hagel in Faustgröße. Echte Fäuste.'),
    tr('A heavy impact over {b}. Snow drifts expected.', 'Ein schwerer Einschlag über {b}. Schneeverwehungen möglich.'),
  ],
  storm: [
    tr('STORM WARNING, level 3. Stay indoors. {b} cannot.', 'UNWETTERWARNUNG Stufe 3. Bleiben Sie im Haus. {b} kann das nicht.'),
    tr('Severe weather from {a}. The insurance calls it an act of snowman.', 'Unwetter von {a}. Die Versicherung nennt es höhere Schneemanngewalt.'),
  ],
  meltdown: [
    tr('Total meltdown expected around {a}. Nobody could have seen it coming. Everybody did.', 'Kernschmelze rund um {a}. Niemand hat das kommen sehen. Alle haben es kommen sehen.'),
  ],
  taunt: [
    tr('Locally hot air near {a}.', 'Örtlich heiße Luft im Raum {a}.'),
    tr('{a} produces a warm front with his mouth.', '{a} erzeugt mit dem Mund eine Warmfront.'),
  ],
  calm: [
    tr('Mostly calm. Both sides wait for better weather.', 'Überwiegend ruhig. Beide warten auf besseres Wetter.'),
    tr('Light walking in the west, light walking in the east.', 'Im Westen leichtes Gehen, im Osten leichtes Gehen.'),
    tr('Nothing happens. Good news for the climate, bad news for ratings.', 'Es passiert nichts. Gut fürs Klima, schlecht für die Quote.'),
  ],
  low: [
    tr('{a}: {n} % chance of melting before tonight.', '{a}: {n} % Wahrscheinlichkeit, noch heute zu schmelzen.'),
    tr('{a} is down to a light drizzle.', 'Von {a} ist nur noch Nieselregen übrig.'),
  ],
  snow: [
    tr('Fresh snow for {a}. Up to {n} cm.', 'Neuschnee für {a}. Bis zu {n} cm.'),
  ],
  theft: [
    tr('Snow theft by {a}. The police do not come out for that.', 'Schneediebstahl durch {a}. Dafür rückt die Polizei nicht aus.'),
  ],
  melt: [
    tr('Thaw. Temperatures rising, morale falling.', 'Tauwetter. Temperaturen steigen, die Moral sinkt.'),
  ],
  ko: [
    tr('Outlook: {b} will be a puddle by tonight.', 'Aussichten: {b} ist bis heute Abend eine Pfütze.'),
    tr('{b} has been downgraded to slush.', '{b} wurde zu Schneematsch herabgestuft.'),
    tr('Tomorrow: {a} with a high, {b} with a low.', 'Morgen: {a} im Hoch, {b} im Tief.'),
  ],
  time: [
    tr('Time is up. The weather does not care either way.', 'Die Zeit ist um. Dem Wetter ist es egal.'),
  ],
};
/** how important a line is: a more important one may cut a running one short */
const RANK: Partial<Record<Kind, number>> = { ko: 9, time: 9, storm: 8, meltdown: 7, perfect: 6, combo: 5, start: 4, wall: 4, counter: 3, big: 3, low: 3, throw: 2, theft: 2 };

export class Weather {
  readonly el: HTMLElement; private text: HTMLElement;
  /** ticks left for the current line, its rank, ticks of quiet */
  private left = 0; private rank = 0; private quiet = 0; private lowSaid = [false, false]; private said = new Set<Kind>();
  private names: [string, string];
  constructor(names: [string, string]) {
    this.names = names; this.text = span('wx-t');
    this.el = div('wx', h('b', { class: 'wx-l' }, span('wx-i', '☁'), t(tr('WEATHER', 'WETTER'))), this.text);
  }
  private show(k: Kind, w: World, a: 0 | 1, n = 0): void {
    const r = RANK[k] ?? 1;
    if (this.left > 0 && r <= this.rank && k !== 'ko') return;
    const l = LINES[k], line = t(l[(w.frame * 7 + a * 3 + (this.said.has(k) ? 1 : 0)) % l.length]);
    this.said.add(k);
    this.text.textContent = line.replace('{a}', this.names[a]).replace('{b}', this.names[1 - a]).replace('{n}', String(n));
    this.el.classList.remove('on'); void this.el.offsetWidth; this.el.classList.add('on');
    this.left = 60 * 4.2; this.rank = r; this.quiet = 0;
  }
  event(e: GameEvent, w: World): void {
    if (w.opts.training) return;
    switch (e.e) {
      case 'phase': if (e.p === 'fight') this.show('start', w, 0); break;
      case 'combo': if (e.hits >= 5) this.show('combo', w, e.by, e.hits); break;
      case 'hit':
        this.quiet = 0;
        if (e.counter && !e.proj) this.show('counter', w, e.by);
        else if (e.dmg >= 1400) this.show('big', w, e.by);
        break;
      case 'parry': if (e.perfect) this.show('perfect', w, e.who); break;
      case 'state':
        if (e.s === 'slam') this.show('throw', w, (1 - e.who) as 0 | 1);
        else if (e.s === 'wall') this.show('wall', w, (1 - e.who) as 0 | 1);
        else if (e.s === 'burnout') this.show('meltdown', w, e.who);
        break;
      case 'flash': if (e.level === 3) this.show('storm', w, e.who); break;
      case 'taunt': this.show('taunt', w, e.who); break;
      case 'pickup': if (!e.own && e.amt > 0) this.show('theft', w, e.who); else if (e.amt >= 600) this.show('snow', w, e.who, Math.round(e.amt / 40)); break;
      case 'ko': if (e.who === -1 || e.by === 'time') this.show('time', w, 0); else this.show('ko', w, (1 - e.who) as 0 | 1); break;
      default: break;
    }
  }
  /** once per tick of the fight */
  tick(w: World): void {
    if (w.opts.training) return;
    if (this.left > 0 && --this.left === 0) { this.el.classList.remove('on'); this.rank = 0; }
    if (w.phase !== 'fight') return;
    if (++this.quiet > 60 * 7 && this.left <= 0) this.show('calm', w, 0);
    for (const i of [0, 1] as const) {
      const f = w.f[i], max = w.defs[i].maxHp;
      if (!this.lowSaid[i] && f.hp > 0 && f.hp < max * 0.2) { this.lowSaid[i] = true; this.show('low', w, i, 80 + ((w.frame >> 2) % 19)); }
    }
  }
}
