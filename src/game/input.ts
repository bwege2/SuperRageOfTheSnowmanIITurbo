// Keyboard and gamepads -> input bits of the simulation. Bindings can be changed in the options.
import { IN, type Btn } from '../sim/types.ts';

export type Action = 'L' | 'R' | 'U' | 'D' | Btn;
export const ACTIONS: Action[] = ['L', 'R', 'U', 'D', 'LA', 'RA', 'BA', 'SP', 'TH', 'IM', 'PA', 'RG', 'DASH', 'TAUNT'];
export type KeyMap = Record<Action, string[]>;
export type PadMap = Record<Btn, number[]>;

/** physical keys (KeyboardEvent.code), so that it works on every keyboard layout */
export const PRESETS: Record<'wasd' | 'arrows' | 'numpad' | 'laptop', KeyMap> = {
  wasd: { L: ['KeyA'], R: ['KeyD'], U: ['KeyW'], D: ['KeyS'], LA: ['KeyJ'], RA: ['KeyK'], BA: ['KeyL'], SP: ['KeyI'], TH: ['KeyU'], IM: ['KeyO'], PA: ['ShiftLeft', 'Semicolon'], RG: ['KeyP'], DASH: ['Space'], TAUNT: ['KeyT'] },
  arrows: { L: ['ArrowLeft'], R: ['ArrowRight'], U: ['ArrowUp'], D: ['ArrowDown'], LA: ['KeyA'], RA: ['KeyS'], BA: ['KeyD'], SP: ['KeyW'], TH: ['KeyQ'], IM: ['KeyE'], PA: ['ShiftLeft'], RG: ['KeyR'], DASH: ['Space'], TAUNT: ['KeyT'] },
  // player 2 on a laptop without a number pad: the arrows, and the keys to the left of them, clear of WASD + JKL
  laptop: { L: ['ArrowLeft'], R: ['ArrowRight'], U: ['ArrowUp'], D: ['ArrowDown'], LA: ['Comma'], RA: ['Period'], BA: ['Slash'], SP: ['Quote'], TH: ['KeyM'], IM: ['BracketLeft'], PA: ['ShiftRight'], RG: ['BracketRight'], DASH: ['Enter'], TAUNT: ['Backslash'] },
  numpad: { L: ['ArrowLeft'], R: ['ArrowRight'], U: ['ArrowUp'], D: ['ArrowDown'], LA: ['Numpad4'], RA: ['Numpad5'], BA: ['Numpad6'], SP: ['Numpad8'], TH: ['Numpad7'], IM: ['Numpad9'], PA: ['Numpad0', 'ControlRight'], RG: ['NumpadAdd'], DASH: ['NumpadEnter', 'Enter'], TAUNT: ['NumpadDecimal'] },
};
/** player 2 by default: the laptop keys and the number pad at the same time, so that it works on every keyboard */
export const keys2Default = (): KeyMap => Object.fromEntries(ACTIONS.map((a) => [a, [...new Set([...PRESETS.laptop[a], ...PRESETS.numpad[a]])]])) as KeyMap;
/** standard gamepad: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 back, 9 start, 10 L3, 11 R3, 12-15 d-pad */
export const PAD: PadMap = { LA: [2], RA: [3], BA: [0], SP: [1], TH: [4], IM: [5], PA: [6], RG: [7], DASH: [10], TAUNT: [8] };

const BIT: Record<Action, number> = { L: IN.L, R: IN.R, U: IN.U, D: IN.D, LA: IN.LA, RA: IN.RA, BA: IN.BA, SP: IN.SP, TH: IN.TH, IM: IN.IM, PA: IN.PA, RG: IN.RG, DASH: IN.DASH, TAUNT: IN.TAUNT };
const RESERVED = new Set(['F5', 'F11', 'F12']);

export type Device = { kind: 'keys'; map: KeyMap } | { kind: 'pad'; index: number; map: PadMap };

/** the stick, plus the directional pad of simple gamepads without the standard layout, which report it as two more axes */
const stick = (p: Gamepad): [number, number] => {
  let x = p.axes[0] ?? 0, y = p.axes[1] ?? 0;
  if (p.mapping !== 'standard' && p.axes.length >= 8) { if (Math.abs(p.axes[6]) > 0.5) x = p.axes[6]; if (Math.abs(p.axes[7]) > 0.5) y = p.axes[7]; }
  return [x, y];
};

class Input {
  readonly down = new Set<string>();
  /** pressed since the last poll: a key that goes down and up between two frames is not lost */
  private tapped = new Set<string>();
  private listeners = new Set<(code: string) => void>();
  lastUsed: 'keys' | 'pad' | 'touch' = 'keys';
  /** menus switch this off */
  captureAll = false;
  /** touch or other virtual buttons */
  virtual = 0;
  /** the buttons on the screen (ui/touch.ts): they belong to player 1 only */
  touch = 0;
  /** a key was pressed at some point: somebody has a keyboard */
  typed = false;

  attach(target: Window = window): void {
    target.addEventListener('keydown', (e) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (!RESERVED.has(e.code) && !e.metaKey && !(e.ctrlKey && e.code !== 'ControlRight')) e.preventDefault();
      if (e.repeat) return;
      this.down.add(e.code); this.tapped.add(e.code); this.lastUsed = 'keys'; this.typed = true;
      for (const l of [...this.listeners]) l(e.code);
    });
    target.addEventListener('keyup', (e) => { this.down.delete(e.code); });
    target.addEventListener('blur', () => { this.down.clear(); this.tapped.clear(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.down.clear(); this.tapped.clear(); } });
  }
  onKey(f: (code: string) => void): () => void { this.listeners.add(f); return () => this.listeners.delete(f); }

  /** input bits of one player for one tick */
  read(dev: Device[], used = this.tapped): number {
    let v = this.virtual;
    for (const d of dev) {
      if (d.kind === 'keys') { for (const a of ACTIONS) for (const k of d.map[a]) if (this.down.has(k) || used.has(k)) v |= BIT[a]; }
      else {
        const p = navigator.getGamepads?.()[d.index]; if (!p) continue;
        const b = (i: number) => p.buttons[i]?.pressed || (p.buttons[i]?.value ?? 0) > 0.35;
        const [x, y] = stick(p);
        if (b(14) || x < -0.45) v |= IN.L; if (b(15) || x > 0.45) v |= IN.R; if (b(12) || y < -0.55) v |= IN.U; if (b(13) || y > 0.5) v |= IN.D;
        for (const a in d.map) for (const i of d.map[a as Btn]) if (b(i)) v |= BIT[a as Btn];
        if (v) this.lastUsed = 'pad';
      }
    }
    return v;
  }
  /** call once after all players were read */
  endTick(): void { this.tapped.clear(); }
  /** a menu over the fight was closed: what was pressed in there does not count as an attack */
  release(): void { this.tapped.clear(); this.epoch++; }
  epoch = 0;
  /** lets the gamepads shake: strong = left motor, weak = right motor, 0..1 */
  rumble(strong: number, weak: number, ms: number, pads: Gamepad[] = this.pads()): void {
    if (!this.rumbles || this.lastUsed !== 'pad') return;
    for (const p of pads) void (p as unknown as { vibrationActuator?: { playEffect?(t: string, o: object): Promise<unknown> } }).vibrationActuator?.playEffect?.('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, weak) })?.catch(() => {});
  }
  rumbles = true;
  pads(): Gamepad[] { return [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p && p.connected); }
}
export const input = new Input();

// ------------------------------------------------------------------------------------------------ menus

export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'alt' | 'prev' | 'next' | 'start';
/** gamepad navigation with key repeat; keyboard goes through DOM events */
export class PadNav {
  private hold: Partial<Record<Nav, number>> = {};
  poll(now: number, emit: (n: Nav) => void): void {
    const on = new Set<Nav>();
    for (const p of input.pads()) {
      const b = (i: number) => p.buttons[i]?.pressed, [x, y] = stick(p);
      if (b(12) || y < -0.6) on.add('up'); if (b(13) || y > 0.6) on.add('down'); if (b(14) || x < -0.6) on.add('left'); if (b(15) || x > 0.6) on.add('right');
      if (b(0)) on.add('ok'); if (b(1)) on.add('back'); if (b(2) || b(3)) on.add('alt'); if (b(4)) on.add('prev'); if (b(5)) on.add('next'); if (b(9)) on.add('start');
    }
    for (const n of ['up', 'down', 'left', 'right', 'ok', 'back', 'alt', 'prev', 'next', 'start'] as Nav[]) {
      if (!on.has(n)) { delete this.hold[n]; continue; }
      const t = this.hold[n];
      if (t === undefined) { this.hold[n] = now + 380; input.lastUsed = 'pad'; emit(n); }
      else if (now > t && n !== 'ok' && n !== 'back' && n !== 'alt' && n !== 'start') { this.hold[n] = now + 110; emit(n); }
    }
  }
}

/** readable name of a key for the current layout */
export function keyName(code: string): string {
  const m: Record<string, string> = { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R-Shift', ControlRight: 'R-Ctrl', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Enter: 'Enter', Semicolon: ';', Comma: ',', Period: '.', NumpadAdd: 'Num +', NumpadEnter: 'Num ⏎', NumpadDecimal: 'Num .' };
  return m[code] ?? layout.get(code) ?? FALLBACK[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ');
}
/** when the browser does not tell the layout: the US one */
const FALLBACK: Record<string, string> = { Slash: '/', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=' };
const layout = new Map<string, string>();
export async function readLayout(): Promise<void> {
  const kb = (navigator as unknown as { keyboard?: { getLayoutMap(): Promise<Map<string, string>> } }).keyboard;
  try { const m = await kb?.getLayoutMap(); m?.forEach((v, k) => { if (/^Key|^Semicolon|^Comma|^Period|^Slash|^Quote|^Bracket/.test(k)) layout.set(k, v.toUpperCase()); }); } catch { /* not allowed inside some frames */ }
}
export const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3'];
export function buttonLabel(a: Action, dev: Device): string {
  if (dev.kind === 'keys') return keyName(dev.map[a][0]);
  if (a === 'L') return '←'; if (a === 'R') return '→'; if (a === 'U') return '↑'; if (a === 'D') return '↓';
  return PAD_NAMES[dev.map[a][0]] ?? '?';
}
