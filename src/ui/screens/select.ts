// The select screen of the duels: eighteen places, two cursors, a card for each side.
// The first time it promises eighteen fighters and shows seventeen snowmen in different hats. Then the glass breaks.
// Once Matsch is beaten on the trip, he waits in a puddle under the ?: a nineteenth place that does not change the grid.
import { audio } from '../../audio/engine.ts';
import { input, type Device } from '../../game/input.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { opponent } from '../../game/opponents.ts';
import { CELLS, GAG, KIND, PLAYS, portraitUrl, unlocked } from '../../game/roster.ts';
import { MATSCH } from '../../game/matsch.ts';
import { isKit } from '../../sim/moves/roster.ts';
import { persist, save } from '../../game/save.ts';
import { IN } from '../../sim/types.ts';
import { cap, div, h, span, wait } from '../dom.ts';
import { cycleScheme, schemeLabel, schemeOf, schemeTag } from '../schemeUi.ts';
import { touch } from '../players.ts';
import '../matsch.css';

const COLS = 6;
/** every place of the grid: the eighteen cells, then the secret one (index SLUSH), which sits inside the ? cell */
const ALL: readonly string[] = [...CELLS, MATSCH];
const SLUSH = CELLS.length, RANDOM = CELLS.indexOf('random');
const slushOpen = (): boolean => unlocked(MATSCH, save.beaten);
/** the place of a fighter on the grid (0 for anybody who has none) */
export const cellOf = (id: string): number => Math.max(0, ALL.indexOf(id));
type Col = 0 | 1;
export interface GridHooks {
  /** the cursor of a side rests on another fighter */
  hover(c: Col, id: string): void;
  /** a side has chosen; 'random' is already resolved */
  pick(c: Col, id: string): void;
  /** a side takes its choice back */
  unpick(c: Col): void;
  /** back, out of the grid */
  back(c: Col): void;
  /** which side a click with the mouse is meant for */
  clicker(): Col;
}

const CARD: Record<'own' | 'random' | 'slush' | 'locked', [T, T, T]> = {
  own: [tr('Build your own', 'Selbst gebaut'), tr('Your snowman, your parts', 'Dein Schneemann, deine Teile'), tr('Ten weapons, five heads, six bottoms. Your fault.', 'Zehn Waffen, fünf Köpfe, sechs Unterteile. Deine Schuld.')],
  random: [tr('Surprise', 'Überraschung'), tr('Fate decides', 'Das Schicksal entscheidet'), tr('Fate is drunk.', 'Das Schicksal ist betrunken.')],
  slush: [tr('Surprise', 'Überraschung'), tr('Fate decides', 'Das Schicksal entscheidet'), tr('Fate is drunk. And something grey drips underneath.', 'Das Schicksal ist betrunken. Und darunter tropft was Graues.')],
  locked: [tr('???', '???'), tr('Not yet', 'Noch nicht'), tr('Beat them in the arena first.', 'Erst in der Arena besiegen.')],
};

export class Grid {
  readonly el: HTMLElement; private box: HTMLElement; private head: HTMLElement; private cells: HTMLElement[] = [];
  readonly cards: [HTMLElement, HTMLElement];
  /** cursor of each side, index into CELLS */
  cur: [number, number] = [0, 0]; done: [boolean, boolean] = [false, false];
  /** while the joke runs nobody chooses */
  busy = false;
  private last = [0xffff, 0xffff]; private rep = [0, 0]; private skip = false; private hooks: GridHooks; private cpu: boolean;

  constructor(start: [string, string], cpu: boolean, mode: string, hooks: GridHooks) {
    this.hooks = hooks; this.cpu = cpu;
    this.cur = start.map((id) => cellOf(id)) as [number, number];
    this.head = h('h2', { class: 'sel-head' }, t(tr('CHOOSE YOUR FIGHTER', 'WÄHLE DEINEN KÄMPFER')));
    this.box = div('sel-grid');
    this.cards = [div('sel-card p1'), div('sel-card p2')];
    this.el = div('sel', this.head, span('sel-mode', mode), this.box, ...this.cards);
    this.fill([...CELLS]); this.draw();
  }

  // ---------------------------------------------------------------------------------------------- drawing

  private fill(ids: string[], gag = false): void {
    this.cells = ids.map((id, k) => {
      const open = gag || unlocked(id, save.beaten);
      const pic = id === 'random' ? span('sel-q', '?') : h('img', { class: open ? '' : 'is-locked' }) as HTMLImageElement;
      if (pic instanceof HTMLImageElement) pic.src = portraitUrl(id);
      const e = h('div', { class: `sel-cell${open ? '' : ' locked'}${id === 'random' ? ' rnd' : ''}`, style: `--k:${k}` }, div('sel-pic', pic), open ? null : span('sel-lock', '🔒'));
      if (!gag) {
        e.addEventListener('mouseenter', () => { if (this.busy) return; const c = this.hooks.clicker(); if (this.done[c]) return; this.cur[c] = k; this.moved(c); });
        e.addEventListener('click', () => { if (this.busy) return; const c = this.hooks.clicker(); if (this.done[c]) return; this.cur[c] = k; this.moved(c); this.confirm(c); });
      }
      return e;
    });
    // the secret: a puddle with Matsch in it, inside the ? cell, a place of its own for cursor, mouse and finger
    if (!gag && slushOpen()) {
      const img = h('img') as HTMLImageElement; img.src = portraitUrl(MATSCH);
      const e = h('div', { class: 'sel-slush' }, div('sel-slush-in', img)), rnd = this.cells[RANDOM];
      const take = (ev: Event, click: boolean) => { ev.stopPropagation(); if (this.busy) return; const c = this.hooks.clicker(); if (this.done[c]) return; this.cur[c] = SLUSH; this.moved(c); if (click) this.confirm(c); };
      e.addEventListener('mouseenter', (ev) => take(ev, false)); e.addEventListener('click', (ev) => take(ev, true));
      // back out of the puddle onto the ? around it (its own mouseenter does not fire again)
      e.addEventListener('mouseleave', () => { if (this.busy) return; const c = this.hooks.clicker(); if (this.done[c] || this.cur[c] !== SLUSH) return; this.cur[c] = RANDOM; this.moved(c); });
      rnd.classList.add('has-slush'); rnd.append(e); this.cells.push(e);
    }
    this.box.replaceChildren(...this.cells.slice(0, CELLS.length));
  }
  draw(): void {
    this.cells.forEach((e, k) => {
      const a = this.cur[0] === k && !this.busy, b = this.cur[1] === k && !this.busy;
      e.classList.toggle('c1', a); e.classList.toggle('c2', b); e.classList.toggle('ok1', a && this.done[0]); e.classList.toggle('ok2', b && this.done[1]);
      e.dataset.tag = a && b ? '' : a ? '1P' : b ? (this.cpu ? 'CPU' : '2P') : '';
    });
    for (const c of [0, 1] as const) this.card(c);
  }
  private card(c: Col): void {
    const id = ALL[this.cur[c]], el = this.cards[c];
    if (this.busy) { el.replaceChildren(); return; }
    const locked = !unlocked(id, save.beaten), o = id === 'own' || id === 'random' || locked ? null : opponent(id);
    const [name, title, line] = o ? [o.name, o.title, (isKit(id) || id === MATSCH ? PLAYS[id] : undefined) ?? o.hint ?? o.intro[0]] : CARD[locked ? 'locked' : id === 'random' && slushOpen() ? 'slush' : (id as 'own' | 'random')];
    const kind = locked ? '' : t(KIND[id] ?? tr('Chance', 'Zufall'));
    el.replaceChildren(...[
      div('sel-who', c ? (this.cpu ? 'CPU' : t(tr('PLAYER 2', 'SPIELER 2'))) : t(tr('PLAYER 1', 'SPIELER 1'))),
      kind ? span('sel-kind', kind) : null, h('b', { class: 'sel-name' }, t(name)), div('sel-title', t(title)), div('sel-line', t(line)),
      this.done[c] ? span('sel-ok', 'OK') : null,
      this.cpu && c === 1 ? null : this.scheme(c),
    ].filter((x): x is HTMLElement => !!x));
    el.classList.toggle('done', this.done[c]);
  }

  /** the control scheme of a human side: one button (or a tap) changes it */
  private scheme(c: Col): HTMLElement {
    // on a touch screen the button itself is tapped, there is no key to show
    const sc = schemeOf(c), key = c === 0 && touch.on ? null : cap('TAUNT', c ? { kind: 'keys', map: save.settings.keys2 } : undefined);
    return h('button', { class: 'sel-scheme', click: () => this.nextScheme(c) }, span('sel-scheme-l', t(tr('Controls', 'Steuerung'))), schemeTag(sc), h('b', null, schemeLabel(sc)), key);
  }
  private nextScheme(c: Col): void { cycleScheme(c); audio.sfx('ui_tick'); this.card(c); }

  // ---------------------------------------------------------------------------------------------- choosing

  private moved(c: Col): void {
    audio.sfx('ui_move'); this.draw();
    const id = ALL[this.cur[c]]; if (id !== 'random' && unlocked(id, save.beaten)) this.hooks.hover(c, id);
  }
  private move(c: Col, dx: number, dy: number): void {
    // the puddle hangs under the ? cell: down from ? goes into it, up (or left) leaves it, right and down wrap like the row
    if (this.cur[c] === SLUSH) { this.cur[c] = dy > 0 ? RANDOM % COLS : dx > 0 ? RANDOM - (RANDOM % COLS) : RANDOM; this.moved(c); return; }
    if (this.cur[c] === RANDOM && dy > 0 && slushOpen()) { this.cur[c] = SLUSH; this.moved(c); return; }
    const n = CELLS.length, rows = Math.ceil(n / COLS); let x = this.cur[c] % COLS, y = Math.floor(this.cur[c] / COLS);
    x = (x + dx + COLS) % COLS; y = (y + dy + rows) % rows; this.cur[c] = Math.min(n - 1, y * COLS + x); this.moved(c);
  }
  confirm(c: Col): void {
    let id: string = ALL[this.cur[c]];
    if (!unlocked(id, save.beaten)) { audio.sfx('ui_deny'); this.cells[this.cur[c]].classList.remove('no'); void this.cells[this.cur[c]].offsetWidth; this.cells[this.cur[c]].classList.add('no'); return; }
    if (id === 'random') { const open = CELLS.filter((x) => x !== 'random' && unlocked(x, save.beaten)); id = open[Math.floor(Math.random() * open.length)]; this.cur[c] = CELLS.indexOf(id as (typeof CELLS)[number]); audio.sfx('ui_perk'); }
    else audio.sfx('ui_select');
    this.done[c] = true; this.draw(); this.hooks.pick(c, id);
  }
  undo(c: Col, quiet = false): void { if (!this.done[c]) return; this.done[c] = false; if (!quiet) audio.sfx('ui_back'); this.draw(); this.hooks.unpick(c); }
  /** buttons that are down now count only after they have been let go (after a change of who reads the device) */
  hold(c: Col): void { this.last[c] = 0xffff; this.rep[c] = 0; }
  /** the own device of one side */
  poll(c: Col, dev: Device[], dt: number): void {
    const now = input.read(dev), hit = now & ~this.last[c]; this.rep[c] = now & 15 ? this.rep[c] + dt : 0; let d = hit; if (this.rep[c] > 0.35) { this.rep[c] -= 0.09; d |= now & 15; } this.last[c] = now;
    if (!d) return;
    if (this.busy) { if (d & (IN.LA | IN.SP | IN.RA)) this.skip = true; return; }
    if (d & IN.TAUNT && !(this.cpu && c === 1)) { this.nextScheme(c); return; }
    if (this.done[c]) { if (d & (IN.RA | IN.BA | IN.TH)) this.undo(c); return; }
    if (d & IN.L) this.move(c, -1, 0); else if (d & IN.R) this.move(c, 1, 0); else if (d & IN.U) this.move(c, 0, -1); else if (d & IN.D) this.move(c, 0, 1);
    // a long frame (the fighter under the cursor being built) can bring a move and the confirm in one poll: both count, in that order
    if (d & (IN.LA | IN.SP)) this.confirm(c); else if (!(d & 15) && d & (IN.RA | IN.BA | IN.TH)) this.hooks.back(c);
  }

  // ---------------------------------------------------------------------------------------------- the joke, once

  /** true if it ran */
  async gag(): Promise<boolean> {
    if (save.select) return false;
    save.select = true; persist(); this.busy = true; this.skip = false; this.el.classList.add('gag');
    const real = this.head.textContent, ids = [...GAG.map((_, i) => `gag${i}`), 'random'];
    this.fill(ids, true); this.draw();
    this.head.replaceChildren(t(tr('18 FIGHTERS!', '18 KÄMPFER!')), span('sel-sub', t(tr('each one unique', 'jeder einzigartig'))));
    const pause = async (ms: number) => { for (let left = ms; left > 0 && !this.skip; left -= 50) await wait(50); };
    audio.sfx('stamp'); await pause(1500);
    // the cursor tries two of them, as if there were a difference
    for (const k of [7, 8, 2]) { if (this.skip) break; this.cells.forEach((e, i) => e.classList.toggle('c1', i === k)); audio.sfx('ui_move'); await pause(380); }
    if (!this.skip) { this.el.classList.add('crack'); audio.sfx('guard_break'); audio.sfx('record_scratch', { gain: 0.7 }); await pause(900); }
    this.el.classList.add('fly'); this.cells.forEach((e, i) => { e.style.setProperty('--dx', `${((i % COLS) - 2.5) * 22 + ((i * 37) % 11) - 5}vh`); e.style.setProperty('--dy', `${(Math.floor(i / COLS) - 1) * 18 + 30 + ((i * 53) % 13)}vh`); e.style.setProperty('--r', `${((i * 71) % 90) - 45}deg`); });
    if (!this.skip) { audio.sfx('impact_hit', { gain: 0.6 }); await pause(520); }
    this.el.classList.remove('gag', 'crack', 'fly'); this.head.replaceChildren(t(tr('OKAY. FOR REAL.', 'OKAY. JETZT ECHT.')));
    this.fill([...CELLS]); this.busy = false; this.draw(); audio.sfx('ui_start');
    setTimeout(() => { if (this.head.isConnected) this.head.textContent = real; }, 1600);
    return true;
  }
}
