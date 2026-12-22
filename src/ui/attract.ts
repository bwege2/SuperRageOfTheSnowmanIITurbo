// Attract mode: nobody has touched the title screen for a while, so the game plays itself, like a cabinet in an arcade.
// Two computer fighters on a stage of part 2, a DEMO tag, a blinking PRESS ANY KEY; any key or tap, the end of the round
// or half a minute brings the title back.
import { Cpu, STYLES } from '../game/ai.ts';
import { input } from '../game/input.ts';
import { t, tr } from '../game/lang.ts';
import { opponent } from '../game/opponents.ts';
import { pickDef } from '../game/picks.ts';
import { CELLS, kitStyle, unlocked } from '../game/roster.ts';
import { save } from '../game/save.ts';
import type { FighterDef } from '../sim/types.ts';
import { app } from './app.ts';
import { div, h } from './dom.ts';
import { FightMode } from './fightMode.ts';
import { touch } from './players.ts';
import { STAGES } from './screens/versus.ts';
import './attract.css';

/** the longest demo in seconds (the title screen waits 25 s for somebody, see titleScreen) */
const LONGEST = 30;
/** the stages of part 2: the demo shows what is new */
const NEW = ['suburb', 'ski', 'glacier', 'easter', 'skihall', 'depot'];

let running = false;
/** plays one demo fight; `back` builds the title screen again */
export async function attract(back: () => void, o: { stage?: string; who?: [string, string] } = {}): Promise<void> {
  if (running || app.busy) return; running = true;
  const pick = <X>(a: readonly X[]): X => a[Math.floor(Math.random() * a.length)];
  const pool = CELLS.filter((c) => c !== 'random' && c !== 'own' && unlocked(c, save.beaten));
  const a = o.who?.[0] ?? pick(pool); let b = o.who?.[1] ?? pick(pool); while (b === a && pool.length > 1) b = pick(pool);
  const stages = STAGES.filter((s) => NEW.includes(s[0])), st = stages.find((s) => s[0] === o.stage) ?? pick(stages);
  let left = false, timer = 0, off = (): void => {};
  const leave = () => {
    if (left) return; left = true; clearTimeout(timer); off();
    // a screen change that is still under way would swallow the way back
    const go = () => { if (app.busy) setTimeout(go, 50); else { running = false; back(); } }; go();
  };
  const style = (who: string) => kitStyle(who) ?? opponent(who).style ?? STYLES.balanced;
  await app.go(async () => {
    const defs: [FighterDef, FighterDef] = [pickDef({ who: a, load: save.loadout }, 'P1'), pickDef({ who: b, load: save.loadout }, 'P2')];
    const m = await FightMode.create({
      defs, info: [{ name: t(opponent(a).name), title: t(opponent(a).title) }, { name: t(opponent(b).name), title: t(opponent(b).title) }], stage: st[0], music: st[2],
      voices: [opponent(a).voice, opponent(b).voice], intro: 'short', humans: [], watch: true,
      sources: () => [new Cpu(0, 0.78, style(a), (Math.random() * 0xffff) | 0), new Cpu(1, 0.78, style(b), (Math.random() * 0xffff) | 0)],
      onEnd: () => leave(), onPause: () => leave(),
      prepare: (fm) => {
        fm.el.append(div('attract', h('b', { class: 'demo' }, t(tr('DEMO', 'DEMO'))), h('p', { class: 'press' }, touch.on ? t(tr('TAP TO PLAY', 'TIPPEN ZUM SPIELEN')) : t(tr('PRESS ANY KEY', 'BELIEBIGE TASTE DRÜCKEN')))));
        fm.el.addEventListener('pointerdown', leave);
      },
    });
    return m.screen;
  });
  if (left) return;
  // the first key that is pressed only ends the demo, it does not also open the menu
  off = input.onKey(() => { if (!app.busy) leave(); });
  timer = window.setTimeout(leave, LONGEST * 1000);
}
