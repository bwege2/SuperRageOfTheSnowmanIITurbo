// The shell around everything: one canvas, one interface layer, a stack of screens, one main loop.
import { audio } from '../audio/engine.ts';
import { input, PadNav, type Nav } from '../game/input.ts';
import { t, tr } from '../game/lang.ts';
import { persist, save } from '../game/save.ts';
import { FighterView } from '../render/fighterView.ts';
import { Pipeline, type Quality } from '../render/pipeline.ts';
import { div, Focus, h, raf, wait, type Child } from './dom.ts';
import { icon } from './icon.ts';
import { tip } from './texts.ts';

/** whatever draws the 3D picture behind the interface */
/** loading: the mode builds things while it plays (the cold open), slow frames say nothing about the machine then */
export interface Mode { frame(dt: number, now: number): void; resize(aspect: number): void; dispose(): void; loading?: boolean }
export interface Screen {
  el: HTMLElement;
  /** return true if the screen handled it, otherwise focus navigation does */
  nav?(n: Nav): boolean;
  frame?(dt: number, now: number): void;
  shown?(): void; closed?(): void;
  back?(): void;
  first?: HTMLElement | null;
  /** milliseconds in which confirming does nothing once the screen is up, for a screen that comes while the player may still be mashing */
  calm?: number;
}
const KEYS: Record<string, Nav> = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', KeyJ: 'ok', Escape: 'back', Backspace: 'back', KeyQ: 'prev', KeyE: 'next', KeyX: 'alt', KeyR: 'alt',
};

class App {
  canvas!: HTMLCanvasElement; pipeline!: Pipeline;
  /** 16:9 box, --u = 1 % of its height */
  ui!: HTMLElement; private layer!: HTMLElement; private wipeEl!: HTMLElement; private tipEl!: HTMLElement; private toasts!: HTMLElement; private fpsEl!: HTMLElement;
  mode: Mode | null = null; stack: Screen[] = [];
  readonly focus = new Focus();
  private pads = new PadNav(); private held = new Map<string, number>();
  busy = false; private last = 0; private slow = 0; private times: number[] = []; private scaleI = 0; fps = 60;
  aspect = 16 / 9;
  /** where the last navigation command came from: B on a gamepad is an attack during a fight, Escape is not */
  navFrom: 'keys' | 'pad' = 'keys';

  init(): void {
    this.canvas = document.createElement('canvas'); this.canvas.id = 'game';
    this.layer = div('layer'); this.tipEl = div('wipe-tip');
    this.wipeEl = div('wipe', ...Array.from({ length: 9 }, (_, i) => h('i', { style: `--i:${i}` })), this.tipEl); this.toasts = div('toasts'); this.fpsEl = div('fps');
    this.ui = div('ui', this.layer, this.toasts);
    document.body.append(this.canvas, this.ui, this.wipeEl, this.fpsEl);
    const q = save.settings.quality; this.pipeline = new Pipeline(this.canvas, q === 'auto' ? 'high' : q);
    input.attach();
    input.onKey((code) => { audio.unlock(); if (code === 'F2') this.fpsEl.classList.toggle('on'); const n = KEYS[code]; if (n) { this.held.set(code, performance.now() + 380); this.navFrom = 'keys'; this.nav(n); } });
    addEventListener('pointerdown', () => audio.unlock());
    addEventListener('resize', () => this.size()); this.size(); this.settings();
    document.addEventListener('visibilitychange', () => { audio.muted = document.hidden; audio.applyVolume(); });
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  }
  size(): void {
    const w = Math.max(1, innerWidth), hh = Math.max(1, innerHeight), H = Math.min(hh, w / (16 / 9)), W = Math.min(w, H * 2.05);
    this.aspect = w / hh; this.pipeline.resize(w, hh); this.mode?.resize(this.aspect);
    this.ui.style.cssText = `width:${W}px;height:${H}px;left:${(w - W) / 2}px;top:${(hh - H) / 2}px;--u:${H / 100}px;--ox:${(w - W) / 2}px`; this.ui.classList.toggle('wide', w - W > 1);
    this.wipeEl.style.setProperty('--u', `${H / 100}px`);
  }
  /** volume, shake, picture quality */
  settings(): void {
    const s = save.settings; Object.assign(audio.vol, { master: s.master, music: s.music, sfx: s.sfx, voice: s.voice }); audio.applyVolume(); input.rumbles = s.rumble;
    const q = s.quality === 'auto' ? 'high' : s.quality; if (this.pipeline.quality !== q) { this.pipeline.resScale = 1; this.scaleI = 0; this.pipeline.setQuality(q); this.mode?.resize(this.aspect); }
    FighterView.heads = save.heads === 2 ? 1.75 : 1;
    document.documentElement.lang = s.lang; document.documentElement.classList.toggle('calm', !s.flashes);
  }

  // ---------------------------------------------------------------------------------------------- loop

  private loop(now: number): void {
    requestAnimationFrame((t) => this.loop(t));
    const real = Math.max(0.001, (now - this.last) / 1000), dt = Math.min(0.1, real); this.last = now;
    this.pads.poll(now, (n) => { audio.unlock(); this.navFrom = 'pad'; this.nav(n); });
    for (const [c, t] of this.held) { if (!input.down.has(c)) this.held.delete(c); else if (now > t) { const n = KEYS[c]; if (n === 'up' || n === 'down' || n === 'left' || n === 'right') { this.held.set(c, now + 100); this.nav(n, true); } } }
    const t0 = performance.now();
    this.mode?.frame(dt, now / 1000);
    for (const s of [...this.stack]) s.frame?.(dt, now / 1000);
    this.work += (performance.now() - t0) / 1000; this.adapt(Math.min(1, real));
  }
  /** Lowers the render resolution when the machine cannot keep up. If two steps bring nothing, the graphics card was not the
   *  reason (a slow processor, a screen with 50 pictures per second): then the full sharpness comes back */
  private trial: { from: number; avg: number } | null = null; private rest = 0; private pause = 45; private work = 0;
  /** the last two do without smooth edges, which is what weak graphics cards need most */
  private static readonly STEPS: [number, Quality][] = [[1, 'high'], [0.85, 'high'], [0.72, 'high'], [0.6, 'medium'], [0.5, 'medium'], [0.85, 'low'], [0.6, 'low']];
  private scaleTo(i: number): void {
    const [scale, quality] = App.STEPS[i]; this.scaleI = i; this.pipeline.resScale = scale; this.pipeline.setQuality(quality); this.mode?.resize(this.aspect);
  }
  private adapt(dt: number): void {
    this.fps += (1 / dt - this.fps) * 0.05;
    if (this.fpsEl.classList.contains('on')) { const i = this.pipeline.renderer.info.render; this.fpsEl.textContent = `${this.fps.toFixed(0)} fps  ${i.calls} calls  ${(i.triangles / 1000).toFixed(0)}k tris  x${this.pipeline.resScale.toFixed(2)}`; }
    if (save.settings.quality !== 'auto' || document.hidden || this.busy || !this.mode || this.mode.loading) { this.slow = this.work = this.times.length = 0; return; }
    this.slow += dt; this.times.push(dt);
    if (this.slow < 1.6) return;
    // without the slowest frames: a single hiccup says nothing about the machine. own = share of the time that the game itself needs
    const l = this.times.sort((a, b) => a - b), n = Math.max(1, Math.floor(l.length * 0.95)), avg = l.slice(0, n).reduce((a, b) => a + b, 0) / n, own = this.work / this.slow;
    this.rest = Math.max(0, this.rest - this.slow); this.slow = this.work = this.times.length = 0;
    if (avg <= 1 / 51) { this.trial = null; return; }
    if (this.trial && this.scaleI - this.trial.from >= 2) {
      const { from, avg: before } = this.trial; this.trial = null;
      if (avg > before * 0.92) { this.scaleTo(own > 0.6 ? 0 : from); this.rest = this.pause; this.pause = Math.min(600, this.pause * 2); return; }
    }
    if (this.rest || this.scaleI >= App.STEPS.length - 1) return;
    this.trial ??= { from: this.scaleI, avg }; this.scaleTo(this.scaleI + 1);
  }

  // ---------------------------------------------------------------------------------------------- screens

  get top(): Screen | undefined { return this.stack[this.stack.length - 1]; }
  /** hands that still hammer the quick arm after the knock-out must not wave the win quote away or pick a present or an
   *  event card unseen: for a moment after a fight (and a shorter one after every change of screen) confirming does nothing */
  private calm = 0; private still = 0; private fightLeft = -1e9;
  private settle(fromFight: boolean): void {
    const now = performance.now(); if (fromFight) this.fightLeft = now; const hot = now - this.fightLeft < 6000; this.calm = now + (hot ? 1000 : 300);
    // right after a fight nothing moves for that second: a key still held from the fight (walking forward, crouching) does not repeat
    // on the new screen, and a stray direction or Escape cannot pick "No, I melt" on the continue screen
    if (hot) { this.still = this.calm; this.held.clear(); }
  }
  private fromFight(): boolean { return !!this.top?.el.classList.contains('fight'); }
  nav(n: Nav, repeat = false): void {
    if (this.busy) return; const s = this.top; if (!s) return;
    const now = performance.now(); if (now < this.still || ((n === 'ok' || n === 'start') && now < this.calm)) return;
    if (!repeat && this.secret(n)) return;
    if (s.nav?.(n)) return;
    if (repeat && (n === 'ok' || n === 'back')) return;
    if (n === 'back') { if (s.back) { audio.sfx('ui_back'); s.back(); } return; }
    if (n === 'ok' || n === 'start') { this.focus.ok(); return; }
    this.focus.move(n);
  }
  /** some things never change */
  private typed = '';
  private secret(n: Nav): boolean {
    this.typed = (this.typed + ({ up: 'U', down: 'D', left: 'L', right: 'R' } as Record<string, string>)[n]).slice(-8);
    if (this.typed !== 'UUDDLRLR' || !this.top?.el.classList.contains('main')) return false;
    this.typed = ''; save.heads = save.heads === 2 ? 1 : 2; persist(); this.settings(); audio.sfx('airhorn');
    this.toast('crown', t(save.heads === 2 ? tr('BIG HEADS', 'DICKKÖPFE') : tr('NORMAL HEADS', 'NORMALE KÖPFE')), t(save.heads === 2 ? tr('Same brain, more packaging. Enter it again to get rid of them', 'Gleiches Hirn, mehr Verpackung. Noch mal eingeben, dann sind sie weg') : tr('Back to reality', 'Zurück in die Wirklichkeit')));
    this.onSecret?.(); return true;
  }
  onSecret: (() => void) | null = null;
  setMode(m: Mode | null): void { if (m === this.mode) return; this.mode?.dispose(); this.mode = m; m?.resize(this.aspect); }
  /** puts a screen on top of the others */
  open(s: Screen): void {
    this.top?.el.classList.add('is-under'); this.stack.push(s); this.layer.append(s.el); this.focus.attach(s.el, s.first); s.shown?.();
  }
  close(s = this.top): void {
    const i = s ? this.stack.indexOf(s) : -1; if (i < 0) return;
    for (const x of this.stack.splice(i)) { x.closed?.(); x.el.remove(); }
    const t = this.top; if (t) { t.el.classList.remove('is-under'); this.focus.attach(t.el, this.remember.get(t) ?? t.first); }
  }
  private remember = new Map<Screen, HTMLElement>();
  /** opens a screen and comes back to the same button afterwards */
  push(s: Screen): void { const t = this.top; if (t && this.focus.cur) this.remember.set(t, this.focus.cur); if (this.fromFight() && !s.el.classList.contains('pause')) this.settle(true); if (s.calm) this.calm = Math.max(this.calm, performance.now() + s.calm); this.open(s); }
  /** puts a fresh copy in the place of a screen, also of one that lies under others (after a change of the language) */
  swap(old: Screen, now: Screen): void {
    const i = this.stack.indexOf(old); if (i < 0) return;
    const all = (s: Screen) => [...s.el.querySelectorAll<HTMLElement>('.f')], r = this.remember.get(old), f = r && all(now)[all(old).indexOf(r)];
    this.remember.delete(old); if (f) this.remember.set(now, f);
    now.el.classList.toggle('is-under', i < this.stack.length - 1); old.closed?.(); old.el.replaceWith(now.el); this.stack[i] = now;
    if (this.top === now) this.focus.attach(now.el, f ?? now.first);
  }
  private clear(): void { for (const x of this.stack.splice(0)) { x.closed?.(); x.el.remove(); } this.remember.clear(); this.focus.attach(null); }

  /** replaces everything behind a wall of snow */
  async go(build: () => Screen | Promise<Screen>): Promise<void> {
    if (this.busy) return; this.busy = true; const fight = this.fromFight();
    this.tipEl.textContent = ''; this.wipeEl.className = 'wipe in'; audio.sfx('ui_page');
    const show = setTimeout(() => { this.tipEl.textContent = tip(); this.wipeEl.classList.add('is-slow'); }, 900);
    await wait(430);
    try { this.clear(); const s = await build(); this.open(s); } catch (e) { console.error(e); }
    clearTimeout(show);
    // two frames so that new shaders are compiled behind the snow
    await raf(); await raf(); await raf();
    this.busy = false; this.settle(fight); this.wipeEl.classList.remove('is-slow', 'in'); this.wipeEl.classList.add('out');
    setTimeout(() => { if (!this.busy) this.wipeEl.className = 'wipe'; }, 600);
  }
  /** `host`: a place of the screen's own for it (the trip endings put trophies under their stats), `life` in ms */
  toast(ic: string, title: string, text: string, host?: HTMLElement, life = 5200): void {
    const e = div('toast', h('i', { class: 'ic', html: icon(ic) }), div('toast-t', h('b', null, title), h('span', null, text))); (host ?? this.toasts).append(e); audio.sfx('ui_unlock'); setTimeout(() => e.remove(), life);
  }
  ask(title: Child, text: Child, buttons: [string, () => void][]): void {
    const s: Screen = { el: div('scr modal', div('panel dialog', h('h2', null, title), h('p', null, text), div('row', ...buttons.map(([l, f], i) => h('button', { class: `btn${i ? '' : ' is-first'}`, click: () => { audio.sfx('ui_select'); this.close(s); f(); } }, l))))), back: () => { this.close(s); buttons[buttons.length - 1][1](); } };
    this.push(s);
  }
}
export const app = new App();
