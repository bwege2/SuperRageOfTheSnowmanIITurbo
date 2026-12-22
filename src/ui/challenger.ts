// HERE COMES A NEW CHALLENGER: a second player presses a button during a fight of the trip, the fight stops, the two settle
// it in one round, and the interrupted fight starts again. Arcade rules: the trip does not care who won.
import { audio } from '../audio/engine.ts';
import { pickOne, t, tr } from '../game/lang.ts';
import { input, type KeyMap } from '../game/input.ts';
import { opponent } from '../game/opponents.ts';
import { save } from '../game/save.ts';
import { musicOf } from '../game/trip.ts';
import type { StageId } from '../assets/contracts.ts';
import type { WorldOpts } from '../sim/types.ts';
import { app, type Screen } from './app.ts';
import { div, h } from './dom.ts';
import { FightMode } from './fightMode.ts';
import { Human } from './players.ts';
import { pauseScreen } from './screens/pause.ts';
import { pickDef, randomLoadout } from './screens/versus.ts';
import './trip.css';

/** development: the next check says yes (?go=trip&view=challenger) */
export const challenge = { force: false };
/** keys a single player presses anyway: Enter, Escape and the rest that confirm or leave a menu (Enter is also the
 *  dash of the numpad set). A lone player who skips the intro with Enter must not challenge himself. */
const MENU_KEYS = ['Enter', 'NumpadEnter', 'Escape', 'Backspace', 'Space', 'Tab'];
/** a button of the second keyboard set that player one does not use, or Start on a second gamepad */
export function challengerPressed(): boolean {
  if (challenge.force) { challenge.force = false; return true; }
  const s = save.settings, own = new Set([...Object.values(s.keys1).flat(), ...MENU_KEYS]);
  const map = Object.fromEntries(Object.entries(s.keys2).map(([a, keys]) => [a, ['L', 'R', 'U', 'D'].includes(a) ? [] : keys.filter((k) => !own.has(k))])) as KeyMap;
  if (input.read([{ kind: 'keys', map }])) return true;
  return input.pads().slice(1).some((p) => p.buttons[9]?.pressed);
}

/** the red banner, two seconds, then on */
export function challengerBanner(done: () => void): Screen {
  let gone = false;
  const go = () => { if (gone) return; gone = true; done(); };
  const s: Screen = {
    el: h('div', { class: 'scr tch', click: go }, div('tch-band', h('b', { class: 'tch-a' }, t(tr('HERE COMES A', 'ACHTUNG! EIN NEUER'))), h('b', { class: 'tch-b' }, t(tr('NEW CHALLENGER!', 'HERAUSFORDERER!'))))),
    nav: () => { go(); return true; },
    shown: () => { audio.announce('challenger'); audio.sfx('airhorn', { gain: 0.6 }); setTimeout(go, 2600); },
  };
  return s;
}

/** one round, two people, then back */
export async function challengerDuel(p1: string, p2: string, stage: StageId, opts: Partial<WorldOpts>, back: () => void): Promise<void> {
  const name = (who: string, i: number) => (who === 'own' ? t(tr(`PLAYER ${i + 1}`, `SPIELER ${i + 1}`)) : t(opponent(who).name));
  const voice = (who: string) => (who === 'own' ? 'snowman' : opponent(who).voice);
  await app.go(async () => {
    const defs = [pickDef({ who: p1, load: save.loadout }, 'P1'), pickDef({ who: p2, load: randomLoadout() }, 'P2')] as const;
    const m = await FightMode.create({
      defs: [defs[0], defs[1]], info: [{ name: name(p1, 0), title: p1 === 'own' ? '' : t(opponent(p1).title) }, { name: name(p2, 1), title: t(tr('Challenger', 'Herausforderer')) }],
      stage, music: musicOf(stage), voices: [voice(p1), voice(p2)], intro: 'short', humans: [0, 1], opts, tag: t(tr('NEW CHALLENGER', 'HERAUSFORDERER')),
      sources: () => [new Human(0, true), new Human(1, true)],
      onEnd: (w) => app.push(duelEnd(w.winner, back)),
      onPause: (fm) => app.push(pauseScreen(fm, { quit: t(tr('Back to the trip', 'Zurück zur Reise')), onQuit: back, defs: fm.o.defs })),
    });
    return m.screen;
  });
}
const LINES = [
  tr('The trip goes on anyway. It is a single-player mode.', 'Die Reise geht trotzdem weiter. Es ist ein Einzelspielermodus.'),
  tr('Honour settled. Nothing else changes.', 'Die Ehre ist wiederhergestellt. Sonst ändert sich nichts.'),
  tr('Player 2 may now watch quietly from the sofa.', 'Spieler 2 darf jetzt still vom Sofa aus zusehen.'),
];
function duelEnd(winner: number, back: () => void): Screen {
  const who = winner === 0 ? t(tr('PLAYER 1 WINS', 'SPIELER 1 GEWINNT')) : winner === 1 ? t(tr('THE CHALLENGER WINS', 'DER HERAUSFORDERER GEWINNT')) : t(tr('DRAW', 'UNENTSCHIEDEN'));
  return {
    el: div('scr finish duel-end', h('h1', null, who), h('p', { class: 'obit' }, t(pickOne(LINES))), div('row', h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_start'); back(); } }, t(tr('Back to the trip', 'Zurück zur Reise'))))),
    back,
  };
}
