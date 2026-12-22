import { t, tr, txt, type Txt } from '../../game/lang.ts';
import type { FighterDef } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { div, h } from '../dom.ts';
import type { FightMode } from '../fightMode.ts';
import { moveScreen } from './moves.ts';
import { optionsScreen } from './options.ts';

/** at = 'options' when the menu is built afresh after a switch of the language, so that the focus stays on Options */
export function pauseScreen(m: FightMode, o: { quit: Txt; onQuit: () => void; defs: [FighterDef, FighterDef]; restart?: () => void; extra?: [Txt, () => void][] }, at?: 'options'): Screen {
  m.pause(true);
  const close = () => { app.close(s); m.pause(false); };
  const item = (label: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: f }, h('span', null, label));
  // every switch of the language replaces the menu below the options with a fresh one, also the second switch
  const options = () => { let live = s; app.push(optionsScreen(() => { m.relang(); const now = pauseScreen(m, o, 'options'); app.swap(live, now); live = now; })); };
  const s: Screen = {
    el: div('scr pause', div('pause-t', t(tr('PAUSE', 'PAUSE')), h('small', null, t(tr('Breathe. You cannot. You are a snowman.', 'Durchatmen. Geht nicht, du bist ein Schneemann.')))), div('menu',
      item(t(tr('Continue', 'Weiter')), close, !at), item(t(tr('Move list', 'Angriffe')), () => app.push(moveScreen(o.defs[0]))), ...(o.extra ?? []).map(([l, f]) => item(txt(l), () => { close(); f(); })),
      o.restart ? item(t(tr('Restart', 'Neu starten')), () => { app.close(s); o.restart!(); }) : null, item(t(tr('Options', 'Optionen')), options, at === 'options'),
      item(txt(o.quit), () => app.ask(txt(o.quit), t(tr('Really? The other one is already laughing.', 'Wirklich? Der andere lacht schon.')), [[t(tr('No', 'Nein')), () => {}], [t(tr('Yes', 'Ja')), () => { app.close(s); o.onQuit(); }]])))),
    back: close, nav: (n) => { if (n === 'start') { close(); return true; } return false; },
  };
  return s;
}
