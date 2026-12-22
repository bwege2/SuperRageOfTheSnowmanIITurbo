// Who controls a fighter: devices of player one and two.
import type { Source } from '../game/fight.ts';
import { input, type Device } from '../game/input.ts';
import { save } from '../game/save.ts';
import { Cpu, STYLES } from '../game/ai.ts';
import { Translator, type Scheme } from '../game/schemes.ts';
import { IN, type World } from '../sim/types.ts';

/** single player: first keyboard set and every gamepad; two players: one set and one pad each */
export function devices(player: 0 | 1, two: boolean): Device[] {
  const s = save.settings, pads = input.pads(), keys: Device = { kind: 'keys', map: player ? s.keys2 : s.keys1 };
  if (!two) return [keys, ...pads.map((p): Device => ({ kind: 'pad', index: p.index, map: s.pad }))];
  // with a single pad player two gets it: player one sits at the keyboard
  const p = pads.length >= 2 ? pads[player] : player === 1 ? pads[0] : undefined;
  return p ? [keys, { kind: 'pad', index: p.index, map: s.pad }] : [keys];
}
/** the buttons on the screen are on (ui/touch.ts sets it) */
export const touch = { on: false };
/** control scheme of a player; with the buttons on the screen player 1 plays their layout */
export function schemeOf(player: 0 | 1): Scheme {
  const s = save.settings;
  return player === 0 && touch.on ? s.touchScheme : s.schemes?.[player] ?? 'classic';
}
/** development: a computer player takes the place of the human (?auto=0.8) */
export const auto = { level: 0, speed: 1 };
export class Human implements Source {
  private cpu: Cpu | null = null; private dev: Device[] = []; private n = 0; private epoch = input.epoch; private mask = 0; private player: 0 | 1; private two: boolean;
  /** the fighter in the world (online the own one can be the right one), and a scheme that does not follow the settings (tutorial) */
  private side: 0 | 1; private fixed?: Scheme; private tr: Translator;
  /** online: own buttons act this many ticks later */
  delay = 0;
  constructor(player: 0 | 1 = 0, two = false, side: 0 | 1 = player, scheme?: Scheme) { this.player = player; this.two = two; this.side = side; this.fixed = scheme; this.tr = new Translator(this.scheme); }
  get scheme(): Scheme { return this.fixed ?? schemeOf(this.player); }
  next(w?: World): number { if (import.meta.env.DEV && auto.level && w) return (this.cpu ??= new Cpu(this.side, auto.level, STYLES.balanced, w.frame + 3)).next(w); if (this.n++ % 60 === 0) this.dev = devices(this.player, this.two);
    const v = input.read(this.dev) | (this.player === 0 ? input.touch : 0);
    // buttons that are still held from the pause menu wait until they are released once; walking goes on
    if (this.epoch !== input.epoch) { this.epoch = input.epoch; this.mask = v & ~(IN.L | IN.R | IN.U | IN.D); }
    this.mask &= v;
    // the scheme is translated here, before the simulation (and the other computer) sees anything
    const sc = this.scheme; if (sc !== this.tr.scheme) this.tr = new Translator(sc);
    this.tr.delay = this.delay;
    return this.tr.next(v & ~this.mask, w, this.side);
  }
}
export const dummy: Source = { next: () => 0 };
