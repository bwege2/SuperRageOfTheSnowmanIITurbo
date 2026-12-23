// Buttons on the screen for phones and tablets: a stick that appears where the left thumb lands, big comic buttons on
// the right in the layout of the Modern or the Schneemann scheme, a pause button, a back button for the menus and a hint
// to turn a phone that is held upright. The buttons only set input bits of player 1 (input.touch); the scheme turns
// them into the classic ones like every other device.
import { audio } from '../audio/engine.ts';
import { input } from '../game/input.ts';
import { t, tr, type T } from '../game/lang.ts';
import { save } from '../game/save.ts';
import { IN } from '../sim/types.ts';
import { app } from './app.ts';
import { div, h, span } from './dom.ts';
import type { FightMode } from './fightMode.ts';
import { touch } from './players.ts';

interface Key { bits: number; label: T; cls: string; sub?: T }
/** right thumb: the one button and the parry of Schneemann, or the Modern set */
const LAYOUT: Record<'snowman' | 'modern', Key[]> = {
  snowman: [
    { bits: IN.LA, label: tr('WHACK!', 'HAU!'), cls: 'k-big k-attack', sub: tr('tap · hold · with a direction', 'tippen · halten · mit Richtung') },
    { bits: IN.PA, label: tr('PARRY', 'PARADE'), cls: 'k-mid k-parry', sub: tr('+ WHACK = throw', '+ HAU = Wurf') },
  ],
  modern: [
    { bits: IN.LA, label: tr('COMBO!', 'COMBO!'), cls: 'k-big k-attack', sub: tr('mash', 'hämmern') },
    { bits: IN.RA, label: tr('HEAVY', 'SCHWER'), cls: 'k-mid k-heavy' },
    { bits: IN.SP, label: tr('SPECIAL', 'SPEZIAL'), cls: 'k-mid k-special', sub: tr('+ direction', '+ Richtung') },
    { bits: IN.PA, label: tr('PARRY', 'PARADE'), cls: 'k-mid k-parry' },
    { bits: IN.TH, label: tr('THROW', 'WURF'), cls: 'k-small k-throw' },
    { bits: IN.IM, label: tr('IMPACT', 'WUCHT'), cls: 'k-small k-impact' },
    { bits: IN.RG, label: tr('RAGE', 'WUT'), cls: 'k-small k-rage' },
    { bits: IN.DASH, label: tr('DASH', 'DASH'), cls: 'k-small k-dash' },
  ],
};
const HINT: [T, T] = [tr('Turn me sideways.', 'Dreh mich quer.'), tr('Snowmen only fight in landscape. Union rules.', 'Schneemänner kämpfen nur im Querformat. Gewerkschaftsregel.')];

type Ptr = { kind: 'stick'; x0: number; y0: number; x: number; y: number } | { kind: 'key'; el: HTMLElement; bits: number } | { kind: 'tap' };

class TouchPad {
  readonly el = div('touch'); private keys = div('t-keys'); private base = div('t-base', div('t-knob')); private knob!: HTMLElement; private ghost = div('t-ghost');
  private pause = h('button', { class: 't-pause', title: 'Pause' }, span('', 'II')); private back = h('button', { class: 'touch-back' }, '◀');
  private ptr = new Map<number, Ptr>(); private layout: 'snowman' | 'modern' | '' = ''; private lang = '';
  /** a finger touched the screen once: in the automatic mode that is enough */
  private tick = 0; private touched = false; private coarse = false; private shown = false; private fight: FightMode | null = null; private rageOn = false;

  init(): void {
    this.knob = this.base.firstElementChild as HTMLElement;
    this.el.append(this.ghost, this.base, this.keys, this.pause);
    document.body.append(this.el, this.back, div('rotate-hint', div('rot-phone', h('i')), h('b', null, ''), h('p', null, '')));
    this.coarse = matchMedia('(pointer: coarse)').matches;
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && !this.touched) { this.touched = true; this.refresh(); } }, { capture: true });
    for (const [n, f] of [['pointerdown', (e: PointerEvent) => this.down(e)], ['pointermove', (e: PointerEvent) => this.move(e)], ['pointerup', (e: PointerEvent) => this.up(e)], ['pointercancel', (e: PointerEvent) => this.up(e)]] as const) this.el.addEventListener(n, f as (e: Event) => void);
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.back.addEventListener('click', (e) => { e.stopPropagation(); audio.unlock(); app.nav('back'); });
    const loop = () => { this.frame(); requestAnimationFrame(loop); }; this.refresh(); requestAnimationFrame(loop);
    // phones like to scroll and zoom: not in a fight (the lists of the menus still scroll, see .is-touch in skin.css)
    document.addEventListener('touchmove', (e) => { if (this.shown) e.preventDefault(); }, { passive: false });
  }
  /** on or off, following the setting */
  private refresh(): void {
    const s = save.settings.touch;
    touch.on = s === 'on' || (s === 'auto' && (this.coarse || this.touched));
    document.documentElement.classList.toggle('is-touch', touch.on);
  }
  private build(): void {
    const l = save.settings.touchScheme; if (l === this.layout && this.lang === save.settings.lang) return;
    this.layout = l; this.lang = save.settings.lang; this.el.dataset.layout = l;
    this.keys.replaceChildren(...LAYOUT[l].map((k) => h('div', { class: `t-key ${k.cls}`, data: { b: k.bits, hold: t(tr('HOLD!', 'HALTEN!')) } }, h('b', null, t(k.label)), k.sub ? h('small', null, t(k.sub)) : null)));
    const r = document.querySelector('.rotate-hint'); if (r) { r.querySelector('b')!.textContent = t(HINT[0]); r.querySelector('p')!.textContent = t(HINT[1]); }
  }

  private frame(): void {
    this.refresh(); this.build();
    const m = app.mode as FightMode | null, fight = !!m && 'run' in m && 'hud' in m ? m : null;
    const show = touch.on && !!fight && app.top === fight.screen && !app.busy && !fight.o.watch;
    if (show !== this.shown || fight !== this.fight) { this.shown = show; this.fight = fight; this.el.classList.toggle('on', show); if (!show) this.release(); }
    // the back button of the menus: wherever a screen can be left
    this.back.classList.toggle('on', touch.on && !show && !app.busy && !!app.top?.back && !(fight && app.top === fight.screen));
    if (show && fight) {
      // the pause button hangs below the clock, wherever the clock is on this screen
      if (this.tick++ % 30 === 0) { const c = fight.hud.el.querySelector('.clock')?.getBoundingClientRect(); if (c) this.pause.style.top = `${Math.round(c.bottom + 6)}px`; }
      // the Rage is ready: the big button says so
      const f = fight.w.f[0], on = f.rage >= 3000; if (on !== this.rageOn) { this.rageOn = on; this.el.classList.toggle('rage-full', on); }
    }
  }

  // ---------------------------------------------------------------------------------------------- fingers

  private keyAt(x: number, y: number): HTMLElement | null { return (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('.t-key') ?? null; }
  private down(e: PointerEvent): void {
    e.preventDefault(); audio.unlock(); input.lastUsed = 'touch';
    const f = this.fight;
    // once the fight is decided the pause button is a tap like any other, as Start and Escape are on keys and pads:
    // a pause menu there could leave before the result (the tally of the bonus stage, the trip's win) was booked
    if (e.target instanceof Element && e.target.closest('.t-pause')) { if (f?.started && (f.w.phase === 'ko' || f.w.phase === 'over')) app.nav('ok'); else if (f?.started) f.o.onPause?.(f); return; }
    try { this.el.setPointerCapture(e.pointerId); } catch { /* old browsers */ }
    // before the fight and after it a tap is a tap: skip the entrance, skip the last words
    if (f && (!f.started || f.w.phase !== 'fight')) { app.nav('ok'); }
    const k = this.keyAt(e.clientX, e.clientY);
    if (k) { this.ptr.set(e.pointerId, { kind: 'key', el: k, bits: Number(k.dataset.b) }); navigator.vibrate?.(8); }
    else if (e.clientX < innerWidth * 0.5) this.ptr.set(e.pointerId, { kind: 'stick', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
    else this.ptr.set(e.pointerId, { kind: 'tap' });
    this.update();
  }
  private move(e: PointerEvent): void {
    const p = this.ptr.get(e.pointerId); if (!p) return; e.preventDefault();
    if (p.kind === 'stick') {
      p.x = e.clientX; p.y = e.clientY;
      // the stick follows a thumb that wandered off
      const R = this.radius(), dx = p.x - p.x0, dy = p.y - p.y0, d = Math.hypot(dx, dy);
      if (d > R * 1.5) { p.x0 = p.x - (dx / d) * R * 1.5; p.y0 = p.y - (dy / d) * R * 1.5; }
    } else if (p.kind === 'key') {
      // sliding from one button to the next presses the next one, like on a real arcade stick
      const k = this.keyAt(e.clientX, e.clientY); if (k && k !== p.el) { p.el = k; p.bits = Number(k.dataset.b); navigator.vibrate?.(6); }
    }
    this.update();
  }
  private up(e: PointerEvent): void { if (this.ptr.delete(e.pointerId)) this.update(); }
  private release(): void { this.ptr.clear(); this.update(); }
  private radius(): number { return Math.min(innerHeight * 0.11, innerWidth * 0.07); }

  private update(): void {
    let bits = 0, stick: Ptr | null = null;
    for (const p of this.ptr.values()) { if (p.kind === 'key') bits |= p.bits; else if (p.kind === 'stick') stick = p; }
    for (const k of this.keys.children) (k as HTMLElement).classList.toggle('down', [...this.ptr.values()].some((p) => p.kind === 'key' && p.el === k));
    if (stick && stick.kind === 'stick') {
      const R = this.radius(), dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy), c = d > R ? R / d : 1;
      if (dx < -R * 0.38) bits |= IN.L; if (dx > R * 0.38) bits |= IN.R; if (dy < -R * 0.5) bits |= IN.U; if (dy > R * 0.45) bits |= IN.D;
      this.base.style.transform = `translate(${stick.x0}px,${stick.y0}px)`; this.knob.style.transform = `translate(${dx * c}px,${dy * c}px)`;
      this.base.classList.add('on'); this.ghost.classList.add('off');
    } else { this.base.classList.remove('on'); this.ghost.classList.remove('off'); }
    input.touch = bits;
  }
}
export const touchPad = new TouchPad();
