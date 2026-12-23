// Knecht Ruprecht's Tools for Destruction: a supermarket flyer with a criminal record. Shop and workshop in one.
import { audio } from '../../audio/engine.ts';
import type { HatId } from '../../assets/contracts.ts';
import { available, FIRST_FREE, ITEMS, itemOf, KIND_OF, RUPRECHT, type Item } from '../../game/catalog.ts';
import { pickOne, t, tr, type T } from '../../game/lang.ts';
import { bossDef } from '../../game/opponents.ts';
import { persist, save, type PartKey } from '../../game/save.ts';
import { buildDef } from '../../sim/loadout.ts';
import type { Loadout, Slot } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span } from '../dom.ts';
import { icon } from '../icon.ts';
import { Show } from '../show.ts';
import { Arena } from '../arena.ts';
import { menuScreen } from './menu.ts';
import { award } from '../medals.ts';
import { moveRow } from './moves.ts';

type SlotKey = keyof Loadout;
const TABS: [SlotKey, T, string][] = [['armR', tr('Right arm', 'Rechter Arm'), 'fist_right'], ['armL', tr('Left arm', 'Linker Arm'), 'fist_left'], ['head', tr('Head', 'Kopf'), 'carrot'], ['base', tr('Bottom', 'Unterteil'), 'base'], ['back', tr('Back', 'Rücken'), 'rocket'], ['hat', tr('Hat', 'Hut'), 'crown']];
/** attacks that a part brings along */
const SLOTS: Record<SlotKey, Slot[]> = { armL: ['stL', 'crL', 'airL'], armR: ['stH', 'crH', 'fwH', 'airH', 'spF', 'rage3'], base: ['stB', 'crB', 'airB'], head: ['spN'], back: ['spD'], hat: [] };
const MADE_UP: T[] = [tr('was 999, now', 'statt 999 nur'), tr('100 % off* (*not really)', '100 % Rabatt* (*nein)'), tr('almost legal', 'fast legal'), tr('last one! (of 400)', 'letztes Stück! (von 400)'), tr('as seen on trial', 'bekannt aus dem Gerichtssaal'), tr('slightly used', 'kaum benutzt'), tr('fell off a sleigh', 'vom Schlitten gefallen'), tr('smells fine', 'riecht noch gut')];

export async function shopScreen(): Promise<Screen> {
  const boss = bossDef('ruprecht'); let load: Loadout = { ...save.loadout };
  const you = () => buildDef('you', 'You', load);
  const show = await Show.create('shop', [you(), boss], ['snowman', 'ruprecht']); app.setMode(show); void audio.music('shop');
  show.actor(0, { x: -1.35, z: 0.55, facing: 1, state: 'idle' }); show.actor(1, { x: 0.15, z: -1.25, facing: -1, state: 'idle' });
  const wide = { x: 0.75, y: 1.12, dist: 5.6, yaw: -6, pitch: 3, fov: 34 }, close = { x: 0.2, y: 1.0, dist: 4.4, yaw: -4, pitch: 2, fov: 34 };
  // a phone held sideways (the same test as the phone rules in skin.css): the flyer covers three quarters of the picture, so
  // the camera keeps the snowman a little smaller in the middle of the strip on the left, whatever the shape of the screen,
  // and does not move in on Ruprecht behind the flyer
  const phone = matchMedia('(max-height: 520px)'), slim = () => ({ x: -1.35 + 1.38 * app.aspect, y: 1.3, dist: 6.4, yaw: -6, pitch: 3, fov: 34 });
  show.shot(phone.matches ? slim() : wide, 4, true);

  const first = !save.firstFree; let tab: SlotKey = 'armR'; let talkT = 0;
  const bubble = div('rup-say'), purse = h('b', null, String(save.coal)), grid = div('flyer-grid'), detail = div('flyer-detail'), tabs = div('flyer-tabs');
  const say = (x: T) => { bubble.textContent = t(x); bubble.classList.remove('on'); void bubble.offsetWidth; bubble.classList.add('on'); audio.voice('ruprecht', 'talk'); talkT = 5; };
  const owned = (k: string) => save.owned.includes(k as PartKey), keyFor = (slot: SlotKey, id: string) => `${KIND_OF[slot]}:${id}`;
  const free = (i: Item) => !save.firstFree && FIRST_FREE.includes(i.key);
  const wear = (slot: SlotKey, id: string, keep: boolean) => { const next = { ...(keep ? save.loadout : save.loadout), [slot]: id } as Loadout; if (keep) save.loadout = next; load = next; show.equip(0, buildDef('you', 'You', next)); };
  let pv = 0;
  const preview = (i: Item) => { clearTimeout(pv); pv = globalThis.setTimeout(() => { wear(tab, i.id, false); }, 90) as unknown as number; info(i); };

  const info = (i: Item) => {
    const own = owned(i.key), d = buildDef('x', 'x', { ...save.loadout, [tab]: i.id } as Loadout), star = (n: number) => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n), open = available(i, save);
    detail.replaceChildren(...[
      h('h3', null, open ? t(i.name) : '???'), h('p', { class: 'line' }, open ? t(i.line) : t(tr(`Still in the cellar. Beat ${i.after} boss${i.after === 1 ? '' : 'es'} first.`, `Steht noch im Keller. Besiege erst ${i.after} Boss${i.after === 1 ? '' : 'e'}.`))),
      open ? h('p', { class: 'use' }, t(i.use)) : null,
      open && i.stats ? div('st', ...[tr('Reach', 'Reichweite'), tr('Power', 'Wucht'), tr('Speed', 'Tempo')].map((n, k) => div('st-r', span('', t(n)), div('pipsb', ...Array.from({ length: 5 }, (_, j) => h('i', { class: j < i.stats![k] ? 'on' : '' })))))) : null,
      open && SLOTS[tab].length ? div('mv-list mini', ...SLOTS[tab].filter((s) => d.moves[s]).map((s) => moveRow(d.moves[s]!, s))) : null,
      open ? div('review', h('b', null, star(i.review[0])), h('em', null, `»${t(i.review[1])}«`)) : null,
      open && i.warn ? div('warnl', '⚠ ', t(i.warn)) : null,
      own ? div('note', save.loadout[tab] === i.id ? t(tr('You are wearing this.', 'Trägst du gerade.')) : t(tr('Yours. Press OK to wear it.', 'Gehört dir. OK zum Anlegen.'))) : null,
    ].filter((x): x is HTMLElement => !!x));
  };
  const card = (i: Item, n: number): HTMLElement => {
    const own = owned(i.key), on = save.loadout[tab] === i.id, open = available(i, save), gift = free(i), poor = !own && !gift && save.coal < i.price;
    const b = h('button', { class: `item${own ? ' own' : ''}${on ? ' on' : ''}${open ? '' : ' locked'}${poor ? ' poor' : ''}${on ? ' is-first' : ''}`, style: `--n:${n}`, focus: () => (open ? preview(i) : info(i)), click: () => act(i) },
      h('i', { class: 'ic', html: icon(open ? i.id : 'lock') }), h('b', null, open ? t(i.name) : '???'),
      on ? span('tag worn', t(tr('WORN', 'ANGELEGT'))) : own ? span('tag mine', t(tr('OWNED', 'GEHÖRT DIR'))) : open ? div('burst', gift ? h('b', null, t(tr('FREE', 'GRATIS'))) : h('b', null, String(i.price)), gift ? null : h('small', null, t(MADE_UP[(n * 5 + i.id.length) % MADE_UP.length]))) : span('tag', t(tr('CELLAR', 'KELLER'))));
    return b;
  };
  const act = (i: Item) => {
    if (!available(i, save)) { audio.sfx('ui_deny'); say(tr('That one is not for sale. Not to somebody your size.', 'Das ist nicht zu verkaufen. Nicht an jemanden deiner Größe.')); return; }
    if (!owned(i.key)) {
      const gift = free(i);
      if (!gift && save.coal < i.price) { audio.sfx('ui_deny'); say(pickOne(RUPRECHT.poor)); purse.parentElement?.classList.remove('no'); void purse.offsetWidth; purse.parentElement?.classList.add('no'); return; }
      if (gift) save.firstFree = true; else { save.coal -= i.price; save.spent += i.price; }
      save.owned.push(i.key); purse.textContent = String(save.coal); audio.sfx('ui_buy'); say(pickOne(RUPRECHT.buy)); award({ event: 'bought' }); show.scene.vfx.spawn('snow_burst', { x: -1.35, y: 1.1, z: 0.9, dir: 1, scale: 1.2 });
    } else if (save.loadout[tab] !== i.id) { audio.sfx('ui_equip'); if (Math.random() < 0.5) say(pickOne(RUPRECHT.equip)); } else { audio.sfx('ui_deny'); return; }
    clearTimeout(pv); wear(tab, i.id, true); show.actor(0, { state: 'win' }); setTimeout(() => show.actor(0, { state: 'idle' }), 900); persist(); draw(i.key);
  };
  const draw = (focusKey?: string) => {
    tabs.replaceChildren(...TABS.map(([k, n, ic]) => h('button', { class: `ftab${k === tab ? ' on' : ''}`, click: () => { tab = k; audio.sfx('ui_page'); draw(); } }, h('i', { class: 'ic', html: icon(ic) }), span('', t(n)), h('small', null, t(itemOf(keyFor(k, save.loadout[k])).name)))));
    const list = ITEMS.filter((i) => i.kind === KIND_OF[tab]), cards = list.map(card); grid.replaceChildren(...cards); grid.classList.toggle('many', list.length > 10);
    const f = cards[Math.max(0, list.findIndex((i) => (focusKey ? i.key === focusKey : save.loadout[tab] === i.id)))]; if (app.top === s) app.focus.attach(s.el, f); else s.first = f;
    info(list[Math.max(0, cards.indexOf(f))]);
  };
  const turn = (d: 1 | -1) => { const k = TABS.findIndex(([x]) => x === tab); tab = TABS[(k + d + TABS.length) % TABS.length][0]; audio.sfx('ui_page'); draw(); };
  const s: Screen = {
    el: div('scr shop', div('shop-l', bubble, div('shop-go', h('button', { class: 'btn big', click: () => { audio.sfx('ui_select'); say(pickOne(RUPRECHT.bye)); setTimeout(() => Arena.start(), 700); } }, t(tr('TO THE ARENA', 'IN DIE ARENA'))), h('button', { class: 'btn', click: () => { audio.sfx('ui_back'); void app.go(() => menuScreen()); } }, t(tr('Menu', 'Menü'))))),
      div('flyer', div('flyer-head', div('brand', h('small', null, 'Knecht Ruprecht\'s'), h('b', null, t(tr('TOOLS FOR DESTRUCTION', 'TOOLS FOR DESTRUCTION'))), h('em', null, t(tr('Crazy prices! Crazier customers!', 'Irre Preise! Irrere Kunden!')))), div('purse', h('i', { class: 'ic', html: icon('coal') }), purse)), tabs, div('flyer-body', grid, detail), div('flyer-foot', t(tr('*All prices in coal. No refunds. Offer valid while the cashier is.', '*Alle Preise in Kohle. Kein Umtausch. Angebot gilt, solange der Verkäufer atmet.'))))),
    back: () => void app.go(() => menuScreen()), nav: (n) => { if (n === 'prev') { turn(-1); return true; } if (n === 'next') { turn(1); return true; } return false; },
    shown: () => { draw(first ? 'arm:bat' : undefined); setTimeout(() => say(first ? RUPRECHT.first : pickOne(RUPRECHT.hello)), 500); },
    frame: (dt) => { if (talkT > 0) { talkT -= dt; if (talkT <= 0) bubble.classList.remove('on'); } show.shot(phone.matches ? slim() : talkT > 3 ? close : wide, 2.5); }, closed: () => clearTimeout(pv),
  };
  return s;
}
export type { HatId };
