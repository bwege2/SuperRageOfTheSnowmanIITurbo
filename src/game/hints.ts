// One-time hints during a fight: what part 2 added (Critical Mass, thaw, kinds of snow, weather, the own systems of the
// roster) is explained once per save, the first time it happens. This file is the pure part: the texts and which moment
// asks for which hint. It only reads the world and its events, it never changes them. The card is in src/ui/hints.ts.
import { THAW } from '../sim/consts.ts';
import { CRIT } from '../sim/moves/critmass.ts';
import { levelAt } from '../sim/thaw.ts';
import type { GameEvent, KitId, Slot, SnowKind, World } from '../sim/types.ts';
import { t, tr, type T } from './lang.ts';

export interface Hint {
  /** a short name, shown next to the key caps */
  name: T;
  /** one dry line that still says what it does */
  line: T;
  /** the move whose buttons are shown, in the scheme of the player (ui/screens/moves.ts slotInput) */
  slot?: Slot;
  /** or fixed buttons in the notation of rich(): {DASH}, {F}, {TAUNT} */
  keys?: string;
  /** what the card says when there is no button to show */
  tag?: T;
}

const KITS: KitId[] = ['bernd', 'karen', 'harry', 'frostine', 'klaus', 'steve', 'bunny'];
export const HINTS = {
  crit: { slot: 'rage2', name: tr('Critical Mass', 'Kritische Masse'), line: tr('2000 Rage buys a snowball that grows with every hit and ends as an avalanche. Interest rates should work like that.', 'Für 2000 Wut gibt es einen Schneeball, der mit jedem Treffer wächst und als Lawine endet. So sollten Zinsen funktionieren.') },
  slush: { keys: '{DASH}', name: tr('Slush', 'Matsch'), line: tr('Pushes and dashes slide further now. The council calls it winter maintenance.', 'Rückstoß und Dashes rutschen jetzt weiter. Die Gemeinde nennt das Winterdienst.') },
  grass: { tag: tr('SPRING', 'FRÜHLING'), name: tr('Grass', 'Rasen'), line: tr('No snow can lie on grass: refuel on the white bits. Spring was not invited.', 'Auf Rasen bleibt kein Schnee liegen: Nachtanken geht nur an den weißen Resten. Der Frühling war nicht eingeladen.') },
  powder: { keys: '{F}', name: tr('Powder', 'Pulverschnee'), line: tr('Picked up just by walking through it. The only thing in this game that comes without effort.', 'Den sammelst du schon im Vorbeigehen auf. Das Einzige in diesem Spiel, das ohne Anstrengung kommt.') },
  pack: { slot: 'spF', name: tr('Packing snow', 'Pappschnee'), line: tr('Your next special or snowball hits 30 % harder. Sticks together like a works council.', 'Dein nächstes Spezial oder dein nächster Schneeball trifft 30 % härter. Hält zusammen wie ein Betriebsrat.') },
  fake: { tag: tr('SNOW?', 'SCHNEE?'), name: tr('Artificial snow', 'Kunstschnee'), line: tr('Half as much again, and it melts twice as fast. Paid for by the tourist board.', 'Anderthalbmal so viel, und er schmilzt doppelt so schnell. Bezahlt vom Tourismusverband.') },
  yellow: { tag: tr('NO', 'NEIN'), name: tr('Yellow snow', 'Gelber Schnee'), line: tr('Dashing through it costs mass instead of giving any. You knew that. Everybody knew that.', 'Wer durchdasht, verliert Masse, statt welche zu kriegen. Das wusstest du. Das wussten alle.') },
  'wx:foehn': { tag: tr('WIND', 'WIND'), name: tr('Föhn', 'Föhn'), line: tr('Warm wind pushes fighters and snowballs and thaws the floor. The locals blame it for their headaches too.', 'Warmer Wind schiebt Kämpfer und Schneebälle und taut den Boden. Die Einheimischen geben ihm auch an ihren Kopfschmerzen die Schuld.') },
  'wx:sleet': { tag: tr('OUCH', 'AUA'), name: tr('Sleet', 'Graupel'), line: tr('Every few seconds it hurts both of you a little, and the floor thaws slower. Fair, the way taxes are fair.', 'Alle paar Sekunden tut es euch beiden ein bisschen weh, dafür taut der Boden langsamer. Gerecht, so wie Steuern gerecht sind.') },
  'wx:sunhole': { tag: tr('SUN', 'SONNE'), name: tr('Sun hole', 'Sonnenloch'), line: tr('One stripe of the floor thaws much faster. The forecast said "partly sunny": this is the part.', 'Ein Streifen des Bodens taut viel schneller. Die Vorhersage sagte „teils sonnig“: Das hier ist der Teil.') },
  'kit:bernd': { slot: 'spN', name: tr('Lunch Break', 'Mittagspause'), line: tr('Once per round the clock stops and you eat: 5 % back. It is in the collective agreement.', 'Einmal pro Runde steht die Uhr still, und du isst: 5 % zurück. Steht so im Tarifvertrag.') },
  'kit:karen': { slot: 'spF', name: tr('The Manager', 'Der Chef'), line: tr('He blocks what flies and shoves whoever comes close. Then he is in a meeting for ten seconds.', 'Er hält auf, was fliegt, und schubst, wer zu nah kommt. Danach ist er zehn Sekunden im Meeting.') },
  'kit:harry': { slot: 'spF', name: tr('Pump', 'Pumpen'), line: tr('Your damage follows the price, ×0.6 to ×1.6. Pump it while it is up. This is not financial advice.', 'Dein Schaden folgt dem Kurs, ×0,6 bis ×1,6. Pump ihn, solange er oben ist. Keine Anlageberatung.') },
  'kit:frostine': { slot: 'spB', name: tr('Story', 'Story'), line: tr('Film yourself for followers: more followers, more damage. Every combo against you costs one.', 'Film dich für Follower: mehr Follower, mehr Schaden. Jede Combo gegen dich kostet einen.') },
  'kit:klaus': { slot: 'spD', name: tr('Glue Down', 'Festkleben'), line: tr('No knock-back, no throws, long arms, no walking. The same again for the solvent, which takes its time.', 'Kein Rückstoß, keine Würfe, lange Arme, kein Schritt. Noch mal gedrückt kommt das Lösungsmittel, und das dauert.') },
  'kit:steve': { slot: 'spB', name: tr('Rage Quit', 'Rage Quit'), line: tr('Behind on mass you tilt: faster, harder, sloppier. The plug gets you out of a combo once per round.', 'Wer hinten liegt, tiltet: schneller, härter, schlampiger. Der Stecker holt dich einmal pro Runde aus der Combo.') },
  'kit:bunny': { slot: 'spF', name: tr('Carrot Heist', 'Karottenklau'), line: tr('Steals the nose: no Frost for them until they fetch it, 15 seconds at most. Every special that lands lengthens your season.', 'Klaut die Nase: kein Frost, bis sie geholt ist, höchstens 15 Sekunden. Jedes Spezial, das trifft, verlängert deine Saison.') },
  nose: { tag: tr('NOSE', 'NASE'), name: tr('Nose stolen', 'Nase geklaut'), line: tr('It lies behind the bunny. Walk over it: no Frost until you do, 15 seconds at most. The police will not come for a carrot.', 'Sie liegt hinter dem Hasen. Lauf drüber, vorher gibt es keinen Frost, höchstens 15 Sekunden lang. Wegen einer Möhre kommt keine Polizei.') },
  muted: { tag: tr('MUTED', 'STUMM'), name: tr('Reported', 'Gemeldet'), line: tr('No specials for five seconds. Your appeal will be processed in six to eight weeks.', 'Fünf Sekunden keine Spezialangriffe. Dein Einspruch wird in sechs bis acht Wochen bearbeitet.') },
  glue: { keys: '{U}', name: tr('Glued', 'Festgeklebt'), line: tr('His puddle holds you for a second. Jump over the next one. He calls it solidarity.', 'Seine Pfütze hält dich eine Sekunde fest. Spring über die nächste. Er nennt das Solidarität.') },
  co2: { tag: tr('CO₂', 'CO₂'), name: tr('Warm start', 'Warmer Start'), line: tr('Your flights warm every later fight: the floor starts thawed and thaws faster. Above 1.5 tonnes the air melts you too.', 'Deine Flüge wärmen jeden späteren Kampf: Der Boden ist angetaut und taut schneller. Ab 1,5 Tonnen schmilzt dich auch die Luft.') },
  jet: { tag: tr('BONUS', 'BONUS'), name: tr('Bonus stage', 'Bonusrunde'), line: tr('It does not block, dodge or hit back. Every part that comes off pays, every second left pays more. The insurance pays nothing.', 'Der Jet blockt nicht, weicht nicht aus, schlägt nicht zurück. Jedes Teil, das abfällt, zahlt, jede übrige Sekunde mehr. Die Versicherung zahlt nichts.') },
  scheme: { keys: '{TAUNT}', name: tr('Too many buttons?', 'Zu viele Tasten?'), line: tr('On the select screen this switches the controls, on a trip the options do: Modern, or Snowman with one button. No shame. Some shame.', 'In der Kämpferauswahl wechselt das die Steuerung, auf der Reise das Optionsmenü: Modern oder Schneemann mit einer Taste. Keine Schande. Etwas Schande.') },
} satisfies Record<string, Hint>;
export type HintId = keyof typeof HINTS;
const PICKED: Partial<Record<SnowKind, HintId>> = { powder: 'powder', fake: 'fake' };

export interface Ask { id: HintId; side: 0 | 1 }
/** Watches one fight and asks for the hints its moments call for. Every hint is asked for once per fight at most; whether
 *  it has been seen before is up to the caller (`seen`). `humans` are the sides played in front of this screen. */
export class HintWatch {
  readonly asked = new Set<HintId>(); readonly queue: Ask[] = [];
  private humans: (0 | 1)[]; private seen: (id: HintId) => boolean;
  /** piles of the last tick: a pickup event no longer finds its pile, it is gone in the same tick */
  private piles: { x: number; kind: SnowKind }[] = [];
  private ticks = 0; private o: { heat?: number; scheme?: (side: 0 | 1) => string | null; foe?: string };
  constructor(humans: (0 | 1)[], seen: (id: HintId) => boolean, o: { heat?: number; scheme?: (side: 0 | 1) => string | null; foe?: string } = {}) { this.humans = humans; this.seen = seen; this.o = o; }
  private ask(id: HintId, side: 0 | 1): void {
    if (this.asked.has(id) || this.seen(id)) return;
    this.asked.add(id); this.queue.push({ id, side });
  }
  private mine(side: number): side is 0 | 1 { return this.humans.includes(side as 0 | 1); }

  /** every event of the simulation, in the order of the tick */
  event(e: GameEvent, w: World): void {
    if (w.phase !== 'fight') return;
    if (e.e === 'pickup' && this.mine(e.who)) { const k = this.piles.find((p) => Math.abs(p.x - e.x) < 1e-6)?.kind, id = k && PICKED[k]; if (id) this.ask(id, e.who); }
    if (e.e === 'snow' && this.mine(e.who)) { if (e.what === 'packed') this.ask('pack', e.who); else if (e.what === 'yellow') this.ask('yellow', e.who); }
    if (e.e === 'trait') {
      const other = (1 - e.who) as 0 | 1;
      // the bunny says kit_nose; the one without a nose is the other one
      if (e.id === 'kit_nose' && this.mine(other)) this.ask('nose', other);
      if (e.id === 'kit_muted' && this.mine(e.who)) this.ask('muted', e.who);
      if (e.id === 'stuck' && this.mine(e.who)) this.ask('glue', e.who);
    }
    // somebody who just ate a long combo with every button of part 1 may want fewer buttons
    if (e.e === 'combo' && e.hits >= 5 && this.mine(1 - e.by) && this.o.scheme?.((1 - e.by) as 0 | 1) === 'classic') this.ask('scheme', (1 - e.by) as 0 | 1);
  }

  /** once per tick, after the events */
  tick(w: World): void {
    this.piles = w.piles.map((p) => ({ x: p.x, kind: p.kind }));
    if (w.phase !== 'fight') return;
    this.ticks++;
    // what the fight is: asked a moment after FIGHT!, in this order
    if (this.ticks === 30) {
      const wx = w.opts.weather; if (wx) this.ask(`wx:${wx}`, this.humans[0]);
      // only where the floor thaws: the depot is minus twenty whatever the trip did
      if ((this.o.heat ?? 0) >= 0.2 && this.o.foe !== 'sun' && w.opts.thaw) this.ask('co2', this.humans[0]);
      // the bonus stage (game/bonus.ts): the other side is a parked jet
      if (w.defs[1].key === 'jet' && this.mine(0)) this.ask('jet', 0);
      for (const i of this.humans) { const k = w.defs[i].kit; if (k && KITS.includes(k)) this.ask(`kit:${k}`, i); }
    }
    for (const i of this.humans) {
      const f = w.f[i];
      if (f.rage >= CRIT.cost && w.defs[i].moves.rage2 && f.mute <= 0) this.ask('crit', i);
      if (w.opts.thaw && !w.opts.training) {
        const lv = levelAt(w, f.x); if (lv === 'slush' || lv === 'grass') this.ask('slush', i);
      }
    }
    if (w.opts.thaw && !w.opts.training && w.thaw + w.holeV >= THAW.grass) this.ask('grass', this.humans[0]);
  }
  /** the next hint to show, if any */
  next(): Ask | undefined { return this.queue.shift(); }
  /** a hint that was cut short goes back to the front */
  again(a: Ask): void { this.queue.unshift(a); }
}

/** a moment in which a card can come up: nobody is hit, frozen or in a film */
export function calm(w: World): boolean {
  return w.phase === 'fight' && !w.cine && w.freeze <= 0 && w.f.every((f) => f.hitstop <= 0 && f.combo === 0 && f.state !== 'hit' && f.state !== 'airhit' && f.state !== 'thrown');
}

/** in ticks: a card counts as read after READ, waits GAP after the last one, FIRST after FIGHT! and QUIET after the last hit;
 *  hits leave it standing for its first HOLD ticks, so it can be read; a card cut short by a super flash, a film or the end
 *  of the round comes back in the next calm moment with the time it had, at most TRIES times */
export const FLOW = { READ: 120, HOLD: 120, GAP: 130, QUIET: 36, FIRST: 60, TRIES: 5 };
/** about as long as it takes to read the line twice, 5 to 8 seconds */
export const lifeOf = (a: Ask): number => Math.round(60 * Math.min(8, Math.max(5, 2.5 + t(HINTS[a.id].line).length / 25)));
/** what the flow asks of the card: draw it (`again` after a hit cut it short), take it away (at once or fading), keep it as read (`full`: it was on long enough) */
export interface FlowUi { show(a: Ask, again: boolean): void; hide(cut: boolean): void; read(id: HintId, full: boolean): void }
/** When a card comes and goes: one at a time, only in a calm moment, gone after its time, with a hit once it could be read,
 *  at once with a super flash, a film or the end of the round. Counts in ticks of the fight, so a pause stops it. The card itself only draws (ui/hints.ts). */
export class HintFlow {
  readonly watch: HintWatch; cur: Ask | null = null; shown = 0;
  private life = 0; private gap = FLOW.FIRST; private quiet = 0; private tries = new Map<HintId, number>(); private had = new Map<HintId, number>();
  private ui: FlowUi;
  constructor(watch: HintWatch, ui: FlowUi) { this.watch = watch; this.ui = ui; }
  event(e: GameEvent, w: World): void {
    this.watch.event(e, w);
    // a hit takes it away at once, before the hit-stop shows anything, once it has stood long enough to be read
    if (e.e === 'hit') { this.quiet = 0; if (this.shown >= FLOW.HOLD) this.end(true); }
  }
  /** `on` = the switch in the options */
  tick(w: World, on = true): void {
    this.watch.tick(w);
    if (!on) { this.end(false); return; }
    if (this.cur) {
      this.shown++;
      if (w.phase !== 'fight' || w.cine || w.freeze > 0) this.end(true); else if (this.shown >= this.life) this.end(false);
      return;
    }
    if (this.gap > 0) { this.gap--; return; }
    if (!calm(w)) { this.quiet = 0; return; }
    if (++this.quiet < FLOW.QUIET) return;
    const a = this.watch.next(); if (!a) return;
    this.cur = a; this.shown = 0; this.life = lifeOf(a) - (this.had.get(a.id) ?? 0); this.ui.show(a, this.tries.has(a.id));
  }
  private end(cut: boolean): void {
    const a = this.cur; if (!a) return; this.cur = null; this.ui.hide(cut);
    // cut short before anybody could read it: back in the next calm moment with the time it had, but not for ever
    const n = (this.tries.get(a.id) ?? 0) + 1, had = (this.had.get(a.id) ?? 0) + this.shown; this.tries.set(a.id, n); this.had.set(a.id, had);
    const full = had >= FLOW.READ; this.gap = full ? FLOW.GAP : 0;
    if (full || n >= FLOW.TRIES) this.ui.read(a.id, full); else this.watch.again(a);
  }
}
