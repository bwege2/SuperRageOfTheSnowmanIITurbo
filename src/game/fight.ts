// Runs a fight in real time: fixed 60 Hz simulation, slow motion, events to scene / HUD / sounds.
import { audio } from '../audio/engine.ts';
import type { FightScene } from '../render/fightScene.ts';
import { step } from '../sim/step.ts';
import type { GameEvent, World } from '../sim/types.ts';

export interface Source { next(w: World): number }
export const TICK = 1 / 60;
/** frame times close to a multiple of the tick are snapped, so that a 60 Hz display gets exactly one tick per frame */
export function snap(dt: number): number {
  for (const hz of [60, 120, 144, 165, 240, 30]) { const t = 1 / hz; if (Math.abs(dt - t) < t * 0.14) return t; }
  return Math.min(dt, 0.1);
}

export class FightRunner {
  readonly w: World; readonly scene: FightScene;
  sources: [Source, Source];
  paused = false;
  /** training tools: frame by frame */
  advance = 0;
  speed = 1;
  private acc = 0; private time = 0;
  private slow: { left: number; to: number } | null = null;
  onEvent: ((e: GameEvent, w: World) => void) | null = null;
  onTick: ((w: World) => void) | null = null;
  /** replaces the local simulation step (online play); returns false while it has to wait for the opponent */
  stepper: ((w: World) => boolean) | null = null;
  /** the buttons of both sides per tick, for a replay */
  tape: [number[], number[]] | null = null;
  constructor(w: World, scene: FightScene, sources: [Source, Source]) { this.w = w; this.scene = scene; this.sources = sources; }

  slowmo(to: number, seconds: number): void { this.slow = { left: seconds, to }; audio.muffle(0.55); audio.sfx('slowmo_in', { gain: 0.4 }); }

  tick(): void {
    const w = this.w, v = this.scene.views;
    v[0].before(w.f[0]); v[1].before(w.f[1]);
    let ran = true; if (this.stepper) ran = this.stepper(w); else { const a = this.sources[0].next(w), b = this.sources[1].next(w); if (this.tape) { this.tape[0].push(a); this.tape[1].push(b); } step(w, a, b); }
    for (const e of w.events) { this.scene.event(e, w); if (e.e === 'ko') this.slowmo(0.22, 1.15); this.onEvent?.(e, w); }
    if (ran) this.onTick?.(w);
  }

  frame(realDt: number): void {
    const real = snap(realDt);
    let scale = this.speed;
    if (this.slow) { scale *= this.slow.to; this.slow.left -= real; if (this.slow.left <= 0) { this.slow = null; audio.muffle(0); audio.sfx('slowmo_out', { gain: 0.5 }); } }
    let dt = real * scale;
    if (this.paused) { dt = 0; if (this.advance > 0) { this.advance--; this.tick(); dt = TICK; } }
    else {
      this.acc += dt;
      let n = 0; while (this.acc >= TICK - 1e-6 && n < 5) { this.acc -= TICK; this.tick(); n++; }
      if (n === 5) this.acc = 0;
    }
    this.time += dt;
    const alpha = scale < 0.9 && !this.paused ? Math.min(1, this.acc / TICK) : 1;
    this.scene.update(this.w, dt, real, this.time, alpha);
    this.scene.render(this.time);
  }
}
