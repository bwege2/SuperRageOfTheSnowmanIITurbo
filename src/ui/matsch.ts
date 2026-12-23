// The secret of the trip north: Matsch drips in (a grey, dirty variant of HERE COMES A NEW CHALLENGER), and what comes
// after: the unlock when he is beaten, or a shrug when he wins, because a secret never punishes (game/trip.ts).
import { audio } from '../audio/engine.ts';
import { pickOne, t, tr } from '../game/lang.ts';
import { MATSCH_FOE } from '../game/matsch.ts';
import { portraitUrl } from '../game/roster.ts';
import type { Screen } from './app.ts';
import { div, h, span } from './dom.ts';
import './matsch.css';

const pic = (cls: string): HTMLElement => { const img = h('img', { class: cls }) as HTMLImageElement; img.src = portraitUrl('matsch'); return img; };
/** sleet across the screen and grey drips running down from the top edge */
const weather = (): HTMLElement[] => [div('msh-sleet'), div('msh-drips', ...Array.from({ length: 14 }, (_, i) => { const e = span('', ''); e.style.setProperty('--i', String(i)); return e; }))];

/** the screen goes dark and slushy: A CHALLENGER DRIPS IN. About three seconds, any key or a click goes on */
export function slushBanner(done: () => void): Screen {
  let gone = false, timer = 0;
  const go = () => { if (gone) return; gone = true; clearTimeout(timer); done(); };
  return {
    el: h('div', { class: 'scr msh', click: go }, ...weather(), pic('msh-ghost'),
      div('msh-band', h('b', { class: 'msh-a' }, t(tr('A CHALLENGER', 'EIN HERAUSFORDERER'))), h('b', { class: 'msh-b' }, t(tr('DRIPS IN!', 'TROPFT HEREIN!'))), span('msh-sub', t(MATSCH_FOE.title)))),
    nav: () => { go(); return true; }, back: go,
    shown: () => { audio.sfx('record_scratch', { gain: 0.5 }); audio.announce('challenger', 0.5); audio.sfx('melt', { gain: 0.9 }); setTimeout(() => audio.sfx('salt_spray', { gain: 0.7 }), 700); timer = window.setTimeout(go, 3400); },
    closed: () => clearTimeout(timer),
  };
}

/** Matsch is beaten: the first time he is unlocked (and says where he waits), after that he simply drips off */
export function slushBeaten(first: boolean, done: () => void): Screen {
  const btn = h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_start'); done(); } }, t(tr('Go on', 'Weiter')));
  const text = first
    ? [h('h1', { class: 'msh-stamp' }, t(tr('UNLOCKED!', 'FREIGESCHALTET!'))), h('h2', null, t(MATSCH_FOE.name).toUpperCase(), h('small', null, t(MATSCH_FOE.title))),
      h('p', null, t(tr('The evil twin is yours: now in versus, against the computer and online. He waits under the ? of the select screen.', 'Der böse Zwilling gehört dir: jetzt im Duell, gegen den Computer und online. Er wartet unter dem ? der Kämpferauswahl.')))]
    : [h('h1', { class: 'msh-stamp again' }, t(tr('BEATEN AGAIN', 'WIEDER BESIEGT'))), h('h2', null, t(MATSCH_FOE.name).toUpperCase(), h('small', null, t(MATSCH_FOE.title)))];
  return {
    el: div(`scr msh msh-end${first ? ' won' : ''}`, ...weather(), div('msh-frame', pic('msh-pic'), first ? span('msh-q', '?') : null), div('msh-txt', ...text, div('msh-say', `${t(tr('“', '„'))}${t(pickOne(MATSCH_FOE.lose))}${t(tr('”', '“'))}`), div('row', btn))),
    first: btn, back: done,
    shown: () => { if (first) { audio.sfx('ui_unlock'); audio.sfx('crowd_cheer', { gain: 0.6 }); } else audio.sfx('melt'); },
  };
}

/** Matsch won: it was a secret, so nothing is lost. His win quote, then the trip goes on */
export function slushWon(photo: HTMLCanvasElement | null, done: () => void): Screen {
  const btn = h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_start'); done(); } }, t(tr('Go on', 'Weiter')));
  return {
    el: div('scr msh msh-end lost', ...weather(), div('msh-frame', pic('msh-pic')), photo ? div('msh-photo', photo) : null,
      div('msh-txt', h('h1', { class: 'msh-stamp again' }, t(tr('HE DRIPS OFF', 'ER TROPFT AB'))), div('msh-say', `${t(tr('“', '„'))}${t(pickOne(MATSCH_FOE.win))}${t(tr('”', '“'))}`),
        h('p', null, t(tr('It was a secret. Nothing is lost: no continue, no day. Maybe next trip.', 'Es war ein Geheimnis. Nichts ist verloren: keine Kur, kein Tag. Vielleicht auf der nächsten Reise.'))), div('row', btn))),
    first: btn, back: done,
    shown: () => audio.sfx('melt'),
  };
}
