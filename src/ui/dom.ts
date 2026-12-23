// Small DOM toolkit: element factory, button glyphs, and focus navigation that works the same for mouse, keyboard and pad.
import { audio } from '../audio/engine.ts';
import { buttonLabel, input, type Action, type Device, type Nav } from '../game/input.ts';
import { save } from '../game/save.ts';
import { t, tr, type T } from '../game/lang.ts';
import { touch } from './players.ts';

export type Child = Node | string | number | null | undefined | false | readonly Child[];
export interface Props {
  class?: string; style?: string; html?: string; title?: string; id?: string; disabled?: boolean;
  click?: () => void;
  /** left / right on a focused element changes a value */
  adjust?: (d: 1 | -1) => void;
  focus?: () => void;
  data?: Record<string, string | number>;
}
const adjusters = new WeakMap<Element, (d: 1 | -1) => void>(), onFocus = new WeakMap<Element, () => void>();

export function h(tag: string, p?: Props | null, ...c: Child[]): HTMLElement {
  const e = document.createElement(tag);
  if (p) {
    if (p.class) e.className = p.class; if (p.style) e.style.cssText = p.style; if (p.html !== undefined) e.innerHTML = p.html; if (p.title) e.title = p.title; if (p.id) e.id = p.id;
    if (p.data) for (const k in p.data) e.dataset[k] = String(p.data[k]);
    if (p.disabled) e.classList.add('is-off');
    if (p.click) { e.classList.add('f'); const f = p.click; e.addEventListener('click', (ev) => { ev.stopPropagation(); if (e.classList.contains('is-off')) { audio.sfx('ui_deny'); return; } f(); }); }
    if (p.adjust) { e.classList.add('f'); adjusters.set(e, p.adjust); }
    if (p.focus) { e.classList.add('f'); onFocus.set(e, p.focus); }
  }
  add(e, c);
  return e;
}
function add(e: HTMLElement, c: readonly Child[]): void {
  for (const x of c) { if (x === null || x === undefined || x === false) continue; if (Array.isArray(x)) add(e, x); else e.append(x instanceof Node ? x : String(x)); }
}
export const div = (cls: string, ...c: Child[]): HTMLElement => h('div', { class: cls }, ...c);
export const span = (cls: string, ...c: Child[]): HTMLElement => h('span', { class: cls }, ...c);

// ------------------------------------------------------------------------------------------------ glyphs

/** device whose buttons are shown in texts */
export function activeDevice(): Device {
  if (input.lastUsed === 'pad') { const p = input.pads()[0]; if (p) return { kind: 'pad', index: p.index, map: save.settings.pad }; }
  return { kind: 'keys', map: save.settings.keys1 };
}
/** on a touch screen the caps name the buttons on the screen, in the layout that is played */
const WHACK = tr('WHACK!', 'HAU!');
const TOUCH_CAP: Record<'snowman' | 'modern', Partial<Record<Action, T>>> = {
  snowman: { LA: WHACK, RA: tr('hold WHACK!', 'HAU! halten'), BA: WHACK, SP: WHACK, IM: WHACK, TH: tr('PARRY + WHACK!', 'PARADE + HAU!'), PA: tr('PARRY', 'PARADE'), RG: tr('hold WHACK! long', 'HAU! lange halten'), DASH: tr('▶▶', '▶▶'), TAUNT: tr('–', '–') },
  modern: { LA: tr('COMBO!', 'COMBO!'), RA: tr('HEAVY', 'SCHWER'), BA: tr('COMBO!', 'COMBO!'), SP: tr('SPECIAL', 'SPEZIAL'), TH: tr('THROW', 'WURF'), IM: tr('IMPACT', 'WUCHT'), PA: tr('PARRY', 'PARADE'), RG: tr('RAGE', 'WUT'), DASH: tr('DASH', 'DASH'), TAUNT: tr('–', '–') },
};
const STICK: Partial<Record<Action, string>> = { L: '◀', R: '▶', U: '▲', D: '▼' };
/** a lone comma or full stop is a speck on a cap (player 2 on a laptop has both): the sign alone is drawn larger */
const SPECK = /^[,.;:'`]$/;
export const cap = (a: Action, dev?: Device): HTMLElement => {
  if (!dev && touch.on && (input.lastUsed === 'touch' || (input.lastUsed === 'keys' && !input.typed))) { const l = STICK[a] ?? t(TOUCH_CAP[save.settings.touchScheme][a] ?? tr('?', '?')); return span(`key tcap act-${a}`, l); }
  const d = dev ?? activeDevice(), l = buttonLabel(a, d), speck = d.kind === 'keys' && SPECK.test(l);
  return span(`key ${d.kind === 'pad' ? `pad pad-${l}` : ''} act-${a}${speck ? ' speck' : ''}`, speck ? h('b', null, l) : l);
};
/** "Press {LA} then {RA}" -> text with key caps. {F} and {B} = towards / away from the opponent, *bold* */
export function rich(text: string, dev?: Device): DocumentFragment {
  const f = document.createDocumentFragment();
  for (const p of text.split(/(\{[A-Z]+\}(?:\s?\+\s?\{[A-Z]+\})+|\{[A-Z]+\}|\*[^*]+\*)/)) {
    if (!p) continue;
    // "{D}+{SP}" must not be torn apart at the end of a line
    if (p[0] === '{' && p.includes('+')) { const g = h('span', { class: 'chord' }); p.split('+').forEach((k, i) => { if (i) g.append('+'); g.append(rich(k.trim(), dev)); }); f.append(g); }
    else if (p[0] === '{') { const a = p.slice(1, -1); f.append(a === 'F' ? cap('R', dev) : a === 'B' ? cap('L', dev) : cap(a as Action, dev)); }
    else if (p[0] === '*' && p.length > 2) f.append(h('b', null, p.slice(1, -1)));
    else f.append(p);
  }
  return f;
}

// ------------------------------------------------------------------------------------------------ focus

export class Focus {
  root: HTMLElement | null = null; cur: HTMLElement | null = null;
  private list(): HTMLElement[] { return this.root ? [...this.root.querySelectorAll<HTMLElement>('.f')].filter((e) => e.offsetParent !== null) : []; }
  attach(root: HTMLElement | null, first?: HTMLElement | null): void {
    this.cur?.classList.remove('is-focus'); this.cur = null; this.root = root;
    if (!root) return;
    if (!root.dataset.nav) {
      root.dataset.nav = '1';
      root.addEventListener('pointermove', (e) => { const t = (e.target as HTMLElement).closest<HTMLElement>('.f'); if (t && t !== this.cur && this.root === root) this.set(t); });
    }
    const f = first ?? root.querySelector<HTMLElement>('.f.is-first') ?? this.list()[0]; if (f) this.set(f, true);
  }
  set(e: HTMLElement, silent = false): void {
    if (e === this.cur) return;
    this.cur?.classList.remove('is-focus'); this.cur = e; e.classList.add('is-focus');
    if (!silent) audio.sfx('ui_move'); onFocus.get(e)?.();
    e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  ok(): void { if (this.cur?.isConnected) this.cur.click(); }
  /** nearest element in that direction, wraps around at the end */
  move(n: Nav): boolean {
    const all = this.list(); if (!all.length) return false;
    if (!this.cur?.isConnected || !all.includes(this.cur)) { this.set(all[0]); return true; }
    if (n === 'left' || n === 'right') { const a = adjusters.get(this.cur); if (a) { a(n === 'left' ? -1 : 1); audio.sfx('ui_tick'); return true; } }
    const vert = n === 'up' || n === 'down', sign = n === 'down' || n === 'right' ? 1 : -1, r = this.cur.getBoundingClientRect();
    let best: HTMLElement | null = null, cost = Infinity, far: HTMLElement | null = null, farCost = Infinity;
    for (const e of all) {
      if (e === this.cur) continue;
      const q = e.getBoundingClientRect();
      const cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2, dx = cx - (r.left + r.right) / 2, dy = cy - (r.top + r.bottom) / 2;
      const along = (vert ? dy : dx) * sign, gap = vert ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom), off = Math.abs(vert ? dx : dy);
      if (along > (vert ? Math.min(r.height, q.height) : Math.min(r.width, q.width)) * 0.4) { const c = along + gap * 3.5 + off * 0.25; if (c < cost) { cost = c; best = e; } }
      else if (along < 0) { const c = along + gap * 6 + off * 0.25; if (c < farCost) { farCost = c; far = e; } }
    }
    const to = best ?? (vert ? far : null); if (!to) return false;
    this.set(to); return true;
  }
}
export const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
export const raf = (): Promise<number> => new Promise((r) => requestAnimationFrame(r));
