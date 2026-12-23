// Medals: toast when one is won, and a wall to look at them (two pages: the trip north of part 2, the winter of part 1).
import { audio } from '../audio/engine.ts';
import { checkMedals, MEDALS, type Medal, type Moment } from '../game/achievements.ts';
import { t, tr } from '../game/lang.ts';
import { save } from '../game/save.ts';
import type { GameEvent, World } from '../sim/types.ts';
import { app, type Screen } from './app.ts';
import { div, h, span } from './dom.ts';
import { icon } from './icon.ts';
import './medals.css';

/** what happened in a fight that its end no longer shows, per side ("yellow0", "nose1"). Keyed by the static data of the
 *  world, which every snapshot of the same fight shares */
const seen = new WeakMap<object, Set<string>>();
/** FightMode hands every event of every fight in here */
export function watch(e: GameEvent, w: World): void {
  const note = (k: string, who: number) => { let s = seen.get(w.defs); if (!s) seen.set(w.defs, (s = new Set())); s.add(`${k}${who}`); };
  if (e.e === 'snow' && e.what === 'yellow' && e.who !== -1) note('yellow', e.who);
  // only the roster's Harald throws the nose behind him: fetching it is the trophy
  if (e.e === 'trait' && e.id === 'nose_back' && w.defs[1 - e.who].kit === 'bunny') note('nose', e.who);
}
const seenBy = (m: Moment): Set<string> | undefined => {
  const s = m.w && seen.get(m.w.defs); if (!s) return undefined;
  const me = String(m.me ?? 0); return new Set([...s].filter((k) => k.endsWith(me)).map((k) => k.slice(0, -1)));
};

const toastOf = (x: Medal, host?: HTMLElement, life?: number) => app.toast(x.icon, t(x.name), `${t(x.text)} · +${x.coal} ${t(tr('coal', 'Kohle'))}`, host, life);
/** the trophies of a moment are won (and paid) at once; their toasts may wait (awardHeld) */
const earn = (m: Moment): Medal[] => { const got = checkMedals({ seen: seenBy(m), ...m }); if (got.length) document.querySelectorAll('.purse b').forEach((b) => { b.textContent = String(save.coal); }); return got; };
export function award(m: Moment): void { earn(m).forEach((x, i) => setTimeout(() => toastOf(x), i * 900)); }

/** Trophies for a screen with a place of its own for them (the trip endings, under the stats): won now, shown later with
 *  `show(host)`, one after another so that they never reach the drawing. Toasts still waiting when the screen is left go
 *  to the usual corner with `flush()`. */
export function awardHeld(m: Moment): { show(host: HTMLElement): void; flush(): void } {
  const left = earn(m), timers: number[] = [], EACH = 3400;
  return {
    show: (host) => left.forEach((x, i) => timers.push(window.setTimeout(() => { left.splice(left.indexOf(x), 1); toastOf(x, host, EACH); }, i * EACH))),
    flush: () => { timers.forEach(clearTimeout); left.splice(0).forEach((x, i) => setTimeout(() => toastOf(x), i * 900)); },
  };
}

app.onSecret = () => award({ event: 'code' });

const PAGES: [ReturnType<typeof tr>, (x: Medal) => boolean][] = [[tr('THE TRIP NORTH', 'DIE REISE NACH NORDEN'), (x) => x.part === 2], [tr('THE FIRST WINTER', 'DER ERSTE WINTER'), (x) => x.part !== 2]];
export function medalScreen(): Screen {
  const n = save.achievements.length, grid = div('medal-grid');
  const card = (x: Medal) => {
    const got = save.achievements.includes(x.id), hide = !got && x.secret;
    return div(`medal${got ? ' got' : ''}${hide ? ' secret' : ''}`, h('i', { class: 'ic', html: icon(got ? x.icon : 'lock') }), div('medal-t', h('b', null, hide ? '???' : t(x.name)), h('small', null, hide ? t(tr('You will find out. Painfully.', 'Findest du noch raus. Schmerzhaft.')) : t(x.text))), span('medal-c', `+${x.coal}`));
  };
  let page = 0;
  const tabs = PAGES.map(([name, of], i) => {
    const all = MEDALS.filter(of), have = all.filter((x) => save.achievements.includes(x.id)).length;
    return h('button', { class: 'tab', click: () => show(i) }, t(name), h('small', null, `${have}/${all.length}`));
  });
  const show = (i: number) => {
    if (i !== page) audio.sfx('ui_move');
    page = i; tabs.forEach((b, k) => b.classList.toggle('on', k === i));
    // the arrows switch pages without moving the focus: it follows, or the first tab stays lit next to the chosen one
    if (app.focus.cur && tabs.includes(app.focus.cur)) app.focus.set(tabs[i], true);
    grid.replaceChildren(...MEDALS.filter(PAGES[i][1]).map(card)); grid.scrollTop = 0;
  };
  show(0);
  const s: Screen = {
    el: div('scr medals', div('panel big', h('h2', null, t(tr('TROPHIES', 'TROPHÄEN')), ' ', h('small', null, `${n}/${MEDALS.length}`)), div('tabs medal-tabs', ...tabs), grid)),
    back: () => app.close(s), nav: (k) => {
      if (k === 'up' || k === 'down') { grid.scrollBy({ top: (k === 'down' ? 1 : -1) * grid.clientHeight * 0.4, behavior: 'smooth' }); return true; }
      if (k === 'left' || k === 'right' || k === 'prev' || k === 'next') { show((page + 1) % PAGES.length); return true; }
      if (k === 'ok') { app.close(s); return true; } return false;
    },
  };
  return s;
}
