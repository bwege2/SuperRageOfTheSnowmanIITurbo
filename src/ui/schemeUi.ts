// Names, jokes and the little letter of the three control schemes, for the options, the select screen and the fight.
import { t, tr, type T } from '../game/lang.ts';
import { persist, save } from '../game/save.ts';
import { SCHEME_TAG, SCHEMES, type Scheme } from '../game/schemes.ts';
import { h } from './dom.ts';
import { schemeOf, touch } from './players.ts';

export const SCHEME_NAME: Record<Scheme, T> = { classic: tr('Classic', 'Klassisch'), modern: tr('Modern', 'Modern'), snowman: tr('Snowman', 'Schneemann') };
/** what it is, in one line */
export const SCHEME_HOW: Record<Scheme, T> = {
  classic: tr('Every button of part 1. For players with thumbs.', 'Alle Tasten aus Teil 1. Für Spieler mit Daumen.'),
  modern: tr('Mash the quick arm: the combo makes itself. Specials on one button with a direction.', 'Den schnellen Arm hämmern: Die Combo macht sich von selbst. Spezialangriffe auf einer Taste mit Richtung.'),
  snowman: tr('One button. Tap, hold, add a direction. Parry on a second one, or just hold back.', 'Eine Taste. Tippen, halten, Richtung dazu. Parade auf einer zweiten, oder einfach zurückhalten.'),
};
/** the tooltip of the letter */
export const SCHEME_JOKE: Record<Scheme, T> = {
  classic: tr('C for Classic. Also for the chiropractor you will need.', 'C wie Classic. Und wie Chiropraktiker, den du danach brauchst.'),
  modern: tr('M for Modern. Professionals hate this one trick.', 'M wie Modern. Profis hassen diesen einen Trick.'),
  snowman: tr('S for Snowman. Tested on toddlers, cats and a man on a train.', 'S wie Schneemann. Getestet an Kleinkindern, Katzen und einem Mann im Zug.'),
};
/** the letter: C, M or S, like the little badges in real fighting games */
export const schemeTag = (s: Scheme, cls = ''): HTMLElement => h('span', { class: `scheme-tag is-${s}${cls ? ` ${cls}` : ''}`, title: t(SCHEME_JOKE[s]) }, SCHEME_TAG[s]);
/** the next scheme of a player, saved. With the buttons on the screen player 1 switches their layout */
export function cycleScheme(player: 0 | 1, d: 1 | -1 = 1): Scheme {
  const s = save.settings;
  if (player === 0 && touch.on) { s.touchScheme = s.touchScheme === 'snowman' ? 'modern' : 'snowman'; persist(); return s.touchScheme; }
  const cur = s.schemes[player], n = SCHEMES[(SCHEMES.indexOf(cur) + d + SCHEMES.length) % SCHEMES.length];
  s.schemes = (player ? [s.schemes[0], n] : [n, s.schemes[1]]) as [Scheme, Scheme];
  persist(); return n;
}
export { schemeOf };
export const schemeLabel = (s: Scheme): string => t(SCHEME_NAME[s]);
