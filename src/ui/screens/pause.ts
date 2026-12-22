import { t, tr } from '../../game/lang.ts';
import type { FighterDef } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { div, h } from '../dom.ts';
import type { FightMode } from '../fightMode.ts';
import { moveScreen } from './moves.ts';
import { optionsScreen } from './options.ts';

export function pauseScreen(m: FightMode, o: { quit: string; onQuit: () => void; defs: [FighterDef, FighterDef]; restart?: () => void; extra?: [string, () => void][] }): Screen {
  m.pause(true);
  const close = () => { app.close(s); m.pause(false); };
  const item = (label: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: f }, h('span', null, label));
  const s: Screen = {
    el: div('scr pause', div('pause-t', t(tr('PAUSE', 'PAUSE')), h('small', null, t(tr('Breathe. You cannot. You are a snowman.', 'Durchatmen. Geht nicht, du bist ein Schneemann.')))), div('menu',
      item(t(tr('Continue', 'Weiter')), close, true), item(t(tr('Move list', 'Angriffe')), () => app.push(moveScreen(o.defs[0]))), ...(o.extra ?? []).map(([l, f]) => item(l, () => { close(); f(); })),
      o.restart ? item(t(tr('Restart', 'Neu starten')), () => { app.close(s); o.restart!(); }) : null, item(t(tr('Options', 'Optionen')), () => app.push(optionsScreen(() => app.swap(s, pauseScreen(m, o))))),
      item(o.quit, () => app.ask(o.quit, t(tr('Really? The other one is already laughing.', 'Wirklich? Der andere lacht schon.')), [[t(tr('No', 'Nein')), () => {}], [t(tr('Yes', 'Ja')), () => { app.close(s); o.onQuit(); }]])))),
    back: close, nav: (n) => { if (n === 'start') { close(); return true; } return false; },
  };
  return s;
}
