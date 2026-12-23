import { audio } from '../../audio/engine.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { buildDef } from '../../sim/loadout.ts';
import { save } from '../../game/save.ts';
import { app, type Screen } from '../app.ts';
import { div, h } from '../dom.ts';
import { icon } from '../icon.ts';
import { trainingRoom } from '../training.ts';
import { startTutorial } from '../tutorial.ts';
import { moveScreen } from './moves.ts';
import { euro } from '../../game/bonus.ts';
import { travellerScreen } from './tripScreens.ts';

/** back to the main menu after the bonus stage */
async function toMenu(): Promise<void> { const mn = await import('./menu.ts'); await app.go(() => mn.menuScreen()); }
/** the bonus stage with its stylesheet. Not inside a .then of another dynamic import: the bundler then hung the
 *  stylesheet on the inner import, and the built game showed the stage without its counter, title and tally styled */
async function smash(who: string): Promise<void> { const b = await import('../bonus.ts'); await b.bonusAlone(who, () => void toMenu()); }
/** who smashes the jet: everybody who can travel north, then the bonus stage, and back here */
function bonusPick(): void {
  const s = travellerScreen((who) => { app.close(s); void smash(who); }, () => { audio.sfx('ui_back'); app.close(s); },
    [tr('WHO SMASHES THE JET?', 'WER ZERLEGT DEN JET?'), tr('Thirty seconds. Every dent counts, the owner is in the lounge.', 'Dreißig Sekunden. Jede Delle zählt, der Besitzer ist in der Lounge.')]);
  app.push(s);
}

export function trainingMenu(): Screen {
  const e = (n: T, sub: T, ic: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: () => { audio.sfx('ui_select'); f(); } }, h('i', { class: 'ic', html: icon(ic) }), h('span', null, t(n)), h('small', null, t(sub)));
  const s: Screen = { el: div('scr sub', div('menu', h('h2', null, 'TRAINING'), e(tr('School of hard snow', 'Schule der harten Flocken'), tr('Learn to fight in three minutes', 'Kämpfen lernen in drei Minuten'), 'book', () => startTutorial(), true), e(tr('The freezer', 'Die Tiefkühltruhe'), tr('Practise on an intern', 'Üben am Praktikanten'), 'training', () => void trainingRoom()), e(tr('Combo school', 'Combo-Schule'), tr('The game finds combos for your parts and shows off', 'Das Spiel findet Combos für deine Teile und gibt damit an'), 'combo', () => void trainingRoom(undefined, true)), e(tr('Bonus stage', 'Bonusrunde'), save.bonusBest ? tr(`A private jet, 30 seconds · record ${euro(save.bonusBest, false)}`, `Ein Privatjet, 30 Sekunden · Rekord ${euro(save.bonusBest, true)}`) : tr('A private jet, 30 seconds, no witnesses', 'Ein Privatjet, 30 Sekunden, keine Zeugen'), 'rocket', () => bonusPick()), e(tr('Move list', 'Angriffe'), tr('Everything your parts can do', 'Alles, was deine Teile können'), 'fist_right', () => app.push(moveScreen(buildDef('you', 'You', save.loadout)))), e(tr('Back', 'Zurück'), tr('Knows everything already', 'Weiß schon alles'), 'arrow', () => app.close(s)))), back: () => app.close(s) };
  return s;
}
