// Title and main menu. Behind them stands your snowman, as he looks right now.
import { audio } from '../../audio/engine.ts';
import { buildDef } from '../../sim/loadout.ts';
import { pickOne, t, tr } from '../../game/lang.ts';
import { save } from '../../game/save.ts';
import { foeDef, FOES } from '../../game/opponents.ts';
import { SECRET } from '../../game/roster.ts';
import { touch } from '../players.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span, type Child } from '../dom.ts';
import { DIFFICULTY, level } from '../level.ts';
import { icon } from '../icon.ts';
import { Show } from '../show.ts';
import { NEWS } from '../texts.ts';
import { Arena } from '../arena.ts';
import { Journey } from '../trip.ts';
import { tripEntry } from './tripScreens.ts';
import { optionsScreen } from './options.ts';
import { shopScreen } from './shop.ts';
import { versusMenu } from './versus.ts';
import { MEDALS } from '../../game/achievements.ts';
import { medalScreen } from '../medals.ts';
import { creditsScreen } from './credits.ts';
import { trainingMenu } from './training.ts';
import { startTutorial } from '../tutorial.ts';
import { patchNotesScreen, seasonPassScreen } from './extras.ts';

const skin = import.meta.glob<{ logoSvg?: (o?: object) => string }>('../skin/logo.ts', { eager: true });
/** the logo of part 1 with what every sequel gets stamped on */
const SEQUEL = '<b class="seq seq-super">Super</b><b class="seq seq-ii">II</b><b class="seq seq-turbo">Turbo</b>';
/** with the switch "Remastered" on, the logo says so. That is all it does */
export const logo = (): HTMLElement => h('div', { class: 'logo', html: (Object.values(skin)[0]?.logoSvg?.() ?? '<b>RAGE OF THE SNOWMAN</b>') + SEQUEL + (save.settings.remastered ? '<b class="seq seq-rm">Remastered</b>' : '') });
const ticker = () => { const items = NEWS.slice().sort(() => Math.random() - 0.5).map((n) => t(n)).join('   ❄   '); return div('ticker', h('b', null, t(tr('SNOW NEWS', 'SCHNEE-TV'))), div('tick', span('', items), span('', items))); };

async function backdrop(): Promise<Show> {
  // the secret fighter stays out of sight until he is beaten
  const you = buildDef('you', 'You', save.loadout), foe = pickOne(Object.values(FOES).filter((o) => !(SECRET as readonly string[]).includes(o.id) || save.beaten.includes(o.id)));
  const s = await Show.create('yard', [you, foeDef(foe)]);
  s.actor(0, { x: 1.5, z: 0.5, facing: -1 }); s.actor(1, { x: -2.6, z: -2.2, facing: 1, visible: true, state: 'idle' });
  s.shot({ x: 0.2, y: 1.05, dist: 5.2, yaw: 14, pitch: 3, fov: 34 }, 3, true);
  return s;
}
export async function titleScreen(): Promise<Screen> {
  const show = await backdrop(); app.setMode(show); void audio.music('title');
  show.actor(0, { x: -2.05, z: 0.2, facing: 1 }); show.actor(1, { x: 2.05, z: 0.2, facing: -1 }); show.shot({ x: 0, y: 0.98, dist: 5.6, yaw: 0, pitch: -3 }, 3, true);
  let gone = false;
  const go = () => { if (gone) return; gone = true; audio.unlock(); audio.sfx('ui_start'); audio.announce('title', 0.1); s.el.classList.add('bye'); setTimeout(() => { app.close(s); if (!save.tutorial && save.runs === 0) app.open(firstScreen(show)); else app.open(menu(show)); }, 520); };
  const s: Screen = { el: h('div', { class: 'scr title', click: go }, logo(), h('p', { class: 'press' }, touch.on ? t(tr('TAP ANYWHERE', 'IRGENDWO TIPPEN')) : t(tr('PRESS ANY KEY', 'BELIEBIGE TASTE DRÜCKEN')), h('small', null, touch.on ? t(tr('(gently, it is a phone)', '(sanft, es ist ein Handy)')) : t(tr('(not that one)', '(nicht die)')))), div('legal', t(tr('A comic fighting game about weather. No snowmen were harmed. Many were melted.', 'Ein Comic-Prügelspiel übers Wetter. Kein Schneemann wurde verletzt. Viele sind geschmolzen.')))), nav: () => { go(); return true; } };
  // really any key
  const off = (await import('../../game/input.ts')).input.onKey(() => { if (app.top === s && !app.busy) go(); });
  // nobody there: the game plays itself, like a cabinet in an arcade (src/ui/attract.ts)
  const idle = window.setTimeout(() => { if (app.top === s && !gone && !app.busy) void import('../attract.ts').then((a) => a.attract(() => void app.go(() => titleScreen()))); }, 25000);
  s.closed = () => { off(); clearTimeout(idle); };
  return s;
}
/** the very first start: who are you, and do you know how this works? */
function firstScreen(show: Show): Screen {
  show.actor(0, { x: 1.5, z: 0.5, facing: -1 }); show.actor(1, { x: -2.6, z: -2.2, facing: 1 }); show.shot({ x: 0.35, y: 1.05, dist: 4.4, yaw: 10, pitch: 1 }, 3);
  const s: Screen = {
    el: div('scr first', div('panel dialog', h('h2', null, t(tr('You were built by children.', 'Du wurdest von Kindern gebaut.'))), h('p', null, t(tr('Two sticks, one carrot, no future. Every winter ends the same way. Not this one.', 'Zwei Stöcke, eine Möhre, keine Zukunft. Jeder Winter endet gleich. Dieser nicht.'))),
      div('col', h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_select'); startTutorial(); } }, t(tr('Teach me violence (3 minutes)', 'Bring mir Gewalt bei (3 Minuten)'))), h('button', { class: 'btn', click: () => { save.tutorial = true; audio.sfx('ui_select'); Journey.start(); } }, t(tr('I have hit things before', 'Ich habe schon mal was gehauen'))), h('button', { class: 'btn small', click: () => app.push(optionsScreen(() => { app.close(s); app.open(firstScreen(show)); })) }, t(tr('Options / Deutsch', 'Optionen / English')))))),
  };
  return s;
}
export async function menuScreen(): Promise<Screen> { const show = await backdrop(); app.setMode(show); void audio.music('title'); return menu(show); }

/** writes the difficulty into the main menu that is open now */
let repaint = (): void => {};
function menu(show: Show): Screen {
  show.actor(0, { x: 1.5, z: 0.5, facing: -1 }); show.actor(1, { x: -2.6, z: -2.2, facing: 1 }); show.shot({ x: 0.2, y: 1.05, dist: 5.2, yaw: 14, pitch: 3 }, 2.5);
  const tag = h('em', { class: 'lvl-tag' }), paint = () => tag.replaceChildren(level(save.settings.difficulty, 3, DIFFICULTY[save.settings.difficulty])); paint(); repaint = paint;
  const options = () => { let under: Screen = s; const o = optionsScreen(() => { const n = menu(show); app.swap(under, n); under = n; }); o.closed = () => repaint(); app.push(o); };
  const entry = (n: string, sub: Child, ic: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: () => { audio.sfx('ui_select'); f(); } }, h('i', { class: 'ic', html: icon(ic) }), h('span', null, n), h('small', null, sub));
  const s: Screen = {
    el: div('scr main', div('main-l', logo(), div('menu',
      tripEntry(tag, () => Journey.start(), () => Journey.resume()),
      entry(t(tr('CLASSIC ARENA', 'KLASSIK-ARENA')), save.best ? t(tr(`Part 1 · record: ${save.best} victories`, `Teil 1 · Rekord: ${save.best} Siege`)) : t(tr('Part 1: climb, fight, melt, repeat', 'Teil 1: hoch, hauen, schmelzen, noch mal')), 'arena', () => Arena.start()),
      entry(t(tr('SHOP', 'LADEN')), t(tr('Ruprecht\'s Tools for Destruction', 'Ruprechts Werkzeuge der Zerstörung')), 'shop', () => void app.go(() => shopScreen())),
      entry(t(tr('VERSUS', 'DUELL')), t(tr('Friends, robots, strangers', 'Freunde, Roboter, Fremde')), 'versus', () => app.push(versusMenu())),
      entry(t(tr('TRAINING', 'TRAINING')), t(tr('In a freezer, where else', 'In der Tiefkühltruhe, wo sonst')), 'training', () => app.push(trainingMenu())),
      entry(t(tr('OPTIONS', 'OPTIONEN')), t(tr('Language, sound, controls', 'Sprache, Ton, Steuerung')), 'gear', options),
      div('menu-small', h('button', { class: 'btn small', click: () => { audio.sfx('ui_select'); app.push(medalScreen()); } }, t(tr('Trophies', 'Trophäen')), ` ${save.achievements.length}/${MEDALS.length}`), h('button', { class: 'btn small', click: () => { audio.sfx('ui_select'); app.push(creditsScreen()); } }, t(tr('Credits', 'Credits'))),
        h('button', { class: 'btn small', click: () => { audio.sfx('ui_select'); app.push(patchNotesScreen()); } }, t(tr('Patch notes', 'Patch Notes'))), h('button', { class: 'btn small', click: () => { audio.sfx('ui_select'); app.push(seasonPassScreen()); } }, t(tr('Season pass', 'Season Pass')))))),
      div('purse', h('i', { class: 'ic', html: icon('coal') }), h('b', null, String(save.coal)), save.wins ? span('wins', `★ ${save.wins}`) : null), ticker()),
  };
  return s;
}
