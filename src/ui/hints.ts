// The card of the one-time hints (rules and texts in src/game/hints.ts): under the thermometer, in the look of the weather
// strip, with the key caps of the scheme and the device the player really uses. One at a time, only in a calm moment,
// gone after a few seconds or with the next hit. Seen hints are kept in the save; Options can switch them off.
// Never in online fights, replays, the attract mode, the tutorial or the training room.
import { audio } from '../audio/engine.ts';
import { calm, HINTS, HintWatch, type Ask, type Hint, type HintId } from '../game/hints.ts';
import { t, tr } from '../game/lang.ts';
import { persist, save } from '../game/save.ts';
import type { Scheme } from '../game/schemes.ts';
import type { GameEvent, World } from '../sim/types.ts';
import { div, h, rich, span } from './dom.ts';
import type { FightMode } from './fightMode.ts';
import { devices, Human, schemeOf, touch } from './players.ts';
import { slotInput } from './screens/moves.ts';
import './hints.css';

/** in ticks: a card counts as read after READ, waits GAP after the last one and QUIET after the last hit */
const READ = 100, GAP = 130, QUIET = 36, FIRST = 60, TRIES = 3;
/** saves from before the hints have neither the list nor the switch: on, nothing seen */
const list = (): string[] => (save.hints ??= []);
export const hintsOn = (): boolean => save.settings.hints !== false;
const seen = (id: HintId): boolean => list().includes(id);
function mark(id: HintId): void { if (!seen(id)) { list().push(id); persist(); } }

export class HintCard {
  readonly el = div('hint');
  private watch: HintWatch; private m: FightMode; private humans: (0 | 1)[];
  private cur: Ask | null = null; private shown = 0; private life = 0; private gap = FIRST; private quiet = 0; private tries = new Map<HintId, number>();

  /** a card for this fight, or nothing if the fight is not one for hints */
  static attach(m: FightMode): HintCard | null {
    const o = m.o, H = o.humans ?? [0];
    if (!hintsOn() || o.watch || o.intro === 'fixed' || o.intro === 'none' || !H.length || m.run.stepper || m.w.opts.training) return null;
    const c = new HintCard(m, H); m.el.append(c.el);
    const tick = m.run.onTick, ev = m.run.onEvent;
    m.run.onTick = (w) => { tick?.(w); c.tick(w); };
    m.run.onEvent = (e, w) => { ev?.(e, w); c.event(e, w); };
    // a change of language in the pause menu: the card follows the rest of the fight
    const relang = m.relang.bind(m); m.relang = () => { relang(); if (c.cur) c.draw(c.cur); };
    // development: screenshots reach the fight and the save from outside (.work tours)
    if (import.meta.env.DEV) Object.assign(globalThis, { __hint: { m, save, card: c } });
    return c;
  }
  private constructor(m: FightMode, humans: (0 | 1)[]) {
    this.m = m; this.humans = humans;
    // the scheme switch has no button on a touch screen: whoever plays there is not asked
    this.watch = new HintWatch(humans, seen, { heat: m.o.heat, foe: m.o.foe?.id, scheme: (i) => (i === 0 && touch.on ? null : this.scheme(i)) });
  }
  private scheme(i: 0 | 1): Scheme { const s = this.m.run.sources[i]; return s instanceof Human ? s.scheme : schemeOf(this.humans.length > 1 ? i : 0); }

  private event(e: GameEvent, w: World): void {
    this.watch.event(e, w);
    // gone at once, before the hit-stop shows anything
    if (e.e === 'hit') { this.quiet = 0; if (this.cur) this.hide(true); }
  }
  private tick(w: World): void {
    this.watch.tick(w);
    if (!hintsOn()) { if (this.cur) this.hide(); return; }
    if (this.cur) {
      this.shown++;
      if (w.phase !== 'fight' || w.cine || w.freeze > 0) this.hide(true); else if (this.shown >= this.life) this.hide();
      return;
    }
    if (this.gap > 0) { this.gap--; return; }
    if (!calm(w)) { this.quiet = 0; return; }
    if (++this.quiet < QUIET) return;
    const a = this.watch.next(); if (a) this.show(a);
  }

  /** the buttons of the move in the scheme of that side, or nothing where the scheme has no direct way to press it */
  private keys(x: Hint, side: 0 | 1): DocumentFragment | null {
    const k = x.slot ? slotInput(x.slot, this.scheme(side)) : x.keys ?? '';
    if (!k || k === '–' || /auto/i.test(k) || (k.includes('{TAUNT}') && touch.on)) return null;
    return rich(k, this.humans.length > 1 ? devices(side, true)[0] : undefined);
  }
  private draw(a: Ask): string {
    const x: Hint = HINTS[a.id], k = this.keys(x, a.side), line = t(x.line);
    this.el.replaceChildren(span('hint-tag', t(tr('NEW IN II', 'NEU IN II')), this.humans.length > 1 ? h('small', null, `P${a.side + 1}`) : null),
      div('hint-b', div('hint-h', k ? span('hint-k', k) : x.tag ? span('hint-x', t(x.tag)) : null, h('b', null, t(x.name))), h('p', null, line)));
    return line;
  }
  private show(a: Ask): void {
    const line = this.draw(a);
    this.el.className = 'hint'; void this.el.offsetWidth; this.el.className = `hint on p${a.side + 1}`;
    // about as long as it takes to read it twice
    this.cur = a; this.shown = 0; this.life = Math.round(60 * Math.min(8, Math.max(5, 2.5 + line.length / 25)));
    audio.sfx('ui_page', { gain: 0.5 });
  }
  private hide(cut = false): void {
    const a = this.cur; if (!a) return; this.cur = null; this.gap = GAP; this.el.className = `hint out${cut ? ' cut' : ''} p${a.side + 1}`;
    // cut short before anybody could read it: once more later, but not for ever
    const n = (this.tries.get(a.id) ?? 0) + 1; this.tries.set(a.id, n);
    if (this.shown >= READ || n >= TRIES) mark(a.id); else this.watch.again(a);
  }
}
