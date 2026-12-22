// The 3D picture behind menus: a stage, one or two snowmen who do not fight, and a camera that moves.
import type { CostumeId, StageId } from '../assets/contracts.ts';
import type { VoiceSet } from '../audio/names.ts';
import { FightScene } from '../render/fightScene.ts';
import { mirrorLook } from '../render/fighterView.ts';
import type { FighterDef, StateId, World } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { app, type Mode } from './app.ts';

export interface Cam { x?: number; y?: number; z?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; fov?: number }
export interface Actor { x?: number; y?: number; z?: number; facing?: 1 | -1; visible?: boolean; state?: StateId; clip?: string; len?: number; scale?: number; turn?: number }
const KEYS = ['x', 'y', 'z', 'dist', 'yaw', 'pitch', 'roll', 'fov'] as const;

export class Show implements Mode {
  readonly scene: FightScene; w!: World;
  private cam: Required<Cam> = { x: 0, y: 1.1, z: 0, dist: 5, yaw: 0, pitch: 2, roll: 0, fov: 32 }; private want: Required<Cam> = { ...this.cam }; private speed = 5;
  private actors: [Actor, Actor] = [{}, {}]; private time = 0; private clipT = [0, 0];
  /** slow camera drift in degrees / metres */
  drift = 1;
  onFrame: ((dt: number, time: number) => void) | null = null;
  constructor() { this.scene = new FightScene(app.pipeline); }
  static async create(stage: StageId, defs: [FighterDef, FighterDef], voices?: [VoiceSet, VoiceSet]): Promise<Show> {
    const s = new Show(); s.w = createWorld(defs, { noPiles: true, intro: 1e9 }, 1); s.w.f.forEach((f) => { f.state = 'idle'; });
    await s.scene.load(defs, { stage, voices }); s.scene.flashes = 0;
    return s;
  }
  shot(c: Cam, speed = 5, cut = false): void { this.want = { ...this.want, ...c }; this.speed = speed; if (cut) this.cam = { ...this.want }; }
  actor(i: 0 | 1, a: Actor): void { const o = this.actors[i]; if (a.clip !== undefined && a.clip !== o.clip) this.clipT[i] = 0; this.actors[i] = { ...o, ...a }; const f = this.w.f[i]; if (a.state && a.state !== f.state) { f.state = a.state; f.t = 0; f.dur = 60; } }
  /** new parts on the model */
  equip(i: 0 | 1, d: FighterDef): void { this.w.defs[i] = d; const v = this.scene.views[i]; (v as { def: FighterDef }).def = d; v.equip(d); this.w.f[i].hp = d.maxHp; this.scene.views[1].setAlt(mirrorLook(this.w.defs[0], this.w.defs[1])); }
  resize(aspect: number): void { this.scene.camera.resize(aspect); }
  frame(dt: number): void {
    this.time += dt; const T = this.time, k = 1 - Math.exp(-dt * this.speed), c = this.cam;
    for (const n of KEYS) c[n] += (this.want[n] - c[n]) * k;
    const D = this.drift;
    this.scene.camera.hold({ ...c, x: c.x + Math.sin(T * 0.31) * 0.03 * D, y: c.y + Math.sin(T * 0.43 + 1) * 0.02 * D, yaw: c.yaw + Math.sin(T * 0.23) * 1.6 * D });
    for (const i of [0, 1] as const) {
      const f = this.w.f[i], a = this.actors[i], v = this.scene.views[i]; f.t += dt * 60; this.clipT[i] += dt * 60;
      f.x = a.x ?? (i ? 1 : -1); f.facing = a.facing ?? (i ? -1 : 1);
      v.override = { x: f.x, y: a.y ?? 0, z: a.z ?? 0, visible: a.visible ?? true, facing: f.facing, scale: a.scale ?? 1, ...(a.clip ? { clip: a.clip, t: this.clipT[i] / (a.len ?? 90) } : {}) };
    }
    this.onFrame?.(dt, T);
    this.scene.update(this.w, dt, dt, T); this.scene.render(T);
  }
  dispose(): void { this.scene.dispose(); }
}
export type { CostumeId };
