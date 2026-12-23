// The card of the one-time hints (rules, texts and timing in src/game/hints.ts): under the thermometer, in the look of the
// weather strip, with the key caps of the scheme and the device the player really uses. One at a time, only in a calm
// moment, gone after a few seconds or with the next hit. Seen hints are kept in the save; Options can switch them off.
// Never in online fights, replays, the attract mode, the tutorial or the training room.
import { audio } from '../audio/engine.ts';
import { HINTS, HintFlow, HintWatch, type Ask, type Hint, type HintId } from '../game/hints.ts';
import { t, tr } from '../game/lang.ts';
import { persist, save } from '../game/save.ts';
import type { Scheme } from '../game/schemes.ts';
import { div, h, rich, span } from './dom.ts';
import type { FightMode } from './fightMode.ts';
import { devices, Human, schemeOf, touch } from './players.ts';
import { slotInput } from './screens/moves.ts';
import type { World } from '../sim/types.ts';
import './hints.css';

/** saves from before the hints have neither the list nor the switch: on, nothing seen */
const list = (): string[] => (save.hints ??= []);
export const hintsOn = (): boolean => save.settings.hints !== false;
const seen = (id: HintId): boolean => list().includes(id);
function mark(id: HintId): void { if (!seen(id)) { list().push(id); persist(); } }
/** cut short by hits in every try of one fight: once more in a later fight of this session, then it counts as seen anyway */
const missed = new Map<HintId, number>();
function done(id: HintId, full: boolean): void { const n = (missed.get(id) ?? 0) + 1; missed.set(id, n); if (full || n >= 2) mark(id); }

export class HintCard {
  readonly el = div('hint');
  private m: FightMode; private humans: (0 | 1)[]; private flow: HintFlow;

  /** a card for this fight, or nothing if the fight is not one for hints. It is there with the switch off as well: the
   *  switch in the pause menu takes effect at once, both ways (the flow asks it every tick). `own`: a mode that has no
   *  entrance and steps the world itself but wants cards all the same (the bonus stage) asks for one after create() */
  static attach(m: FightMode, own = false): HintCard | null {
    const o = m.o, H = o.humans ?? [0];
    if (o.watch || (!own && (o.intro === 'fixed' || o.intro === 'none' || m.run.stepper)) || !H.length || m.w.opts.training) return null;
    const c = new HintCard(m, H); m.el.append(c.el);
    const tick = m.run.onTick, ev = m.run.onEvent;
    m.run.onTick = (w) => { tick?.(w); c.flow.tick(w, hintsOn()); c.turned(w); };
    m.run.onEvent = (e, w) => { ev?.(e, w); c.flow.event(e, w); };
    // a change of language in the pause menu: the card follows the rest of the fight
    const relang = m.relang.bind(m); m.relang = () => { relang(); if (c.flow.cur) c.draw(c.flow.cur); };
    // development: screenshots reach the fight and the save from outside (.work tours)
    if (import.meta.env.DEV) Object.assign(globalThis, { __hint: { m, save, card: c } });
    return c;
  }
  private constructor(m: FightMode, humans: (0 | 1)[]) {
    this.m = m; this.humans = humans;
    // the scheme switch has no button on a touch screen: whoever plays there is not asked
    const watch = new HintWatch(humans, seen, { heat: m.o.heat, foe: m.o.foe?.id, scheme: (i) => (i === 0 && touch.on ? null : this.scheme(i)) });
    this.flow = new HintFlow(watch, {
      show: (a, again) => { this.draw(a); this.el.className = 'hint'; void this.el.offsetWidth; this.el.className = `hint on p${a.side + 1}`; if (!again) audio.sfx('ui_page', { gain: 0.5 }); },
      // a hit takes it away at once, before the hit-stop shows anything
      hide: (cut) => { this.el.classList.remove('on'); this.el.classList.add('out'); this.el.classList.toggle('cut', cut); },
      read: done,
    });
  }
  private scheme(i: 0 | 1): Scheme { const s = this.m.run.sources[i]; return s instanceof Human ? s.scheme : schemeOf(this.humans.length > 1 ? i : 0); }

  /** the buttons of the move in the scheme of that side, or nothing where the scheme has no direct way to press it */
  private keys(x: Hint, side: 0 | 1): DocumentFragment | null {
    let k = x.slot ? slotInput(x.slot, this.scheme(side)) : x.keys ?? '';
    if (!k || k === '–' || /auto/i.test(k) || (k.includes('{TAUNT}') && touch.on)) return null;
    // {F} means towards the opponent: for whoever faces left right now (player 2 at the start) that is the left key
    if (this.face(side) < 0) k = k.replace(/\{([FB])\}/g, (_, d: string) => (d === 'F' ? '{L}' : '{R}'));
    return rich(k, this.humans.length > 1 ? devices(side, true)[0] : undefined);
  }
  private face(side: 0 | 1): number { return this.m.w.f[side]?.facing ?? 1; }
  /** the side drawn on the card: when that fighter turns round while it is up, its arrows follow */
  private drawn = 1;
  turned(w: World): void { const a = this.flow.cur; if (a && (w.f[a.side]?.facing ?? 1) !== this.drawn) this.draw(a); }
  private draw(a: Ask): void {
    this.drawn = this.face(a.side);
    const x: Hint = HINTS[a.id], k = this.keys(x, a.side);
    this.el.replaceChildren(span('hint-tag', t(tr('NEW IN II', 'NEU IN II')), this.humans.length > 1 ? h('small', null, `P${a.side + 1}`) : null),
      div('hint-b', div('hint-h', k ? span('hint-k', k) : x.tag ? span('hint-x', t(x.tag)) : null, h('b', null, t(x.name))), h('p', null, t(x.line))));
  }
}
