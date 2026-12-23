// Building blocks of the promotional films: what a shot is, who stands in it, words on top, dancing.
import type * as THREE from 'three';
import type { StageId } from '../assets/contracts.ts';
import { buildHat } from '../assets/registry.ts';
import { bossDef, foeDef, opponent } from '../game/opponents.ts';
import type { FightScene } from '../render/fightScene.ts';
import type { FighterView, Override } from '../render/fighterView.ts';
import { STAND, type Pose } from '../render/pose.ts';
import { attachPart } from '../render/rig.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import type { FighterDef, Loadout, World } from '../sim/types.ts';
import { logoSvg } from '../ui/skin/logo.ts';

export interface Cam { x?: number; y?: number; z?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; fov?: number }
export interface Live {
  scene: FightScene; w: World; f: number; n: number; extras: FighterView[]; props: Record<string, THREE.Object3D>; mem: Record<string, number>;
  /** a layer between picture and words that lives as long as the shot: built in setup, changed in pose */
  ui: HTMLElement;
  /** a picture of the scene in another size, e.g. a portrait; prepare places the people */
  shoot: (w: number, h: number, cam: Cam, prepare?: () => void) => HTMLCanvasElement;
}
export interface Shot {
  /** seconds */
  at: number; to: number;
  stage: StageId; who: [FighterDef, FighterDef]; heat?: number; dist?: number; x?: number;
  /** scripts "0:RA;20:SP+D*10"; ticks count from the start of the script */
  a?: string; b?: string; rage?: number; hp?: [number?, number?]; seed?: number;
  /** which event has to happen `lead` frames after the cut */
  beat?: { e: 'hit' | 'cineHit' | 'parry' | 'block' | 'ko' | 'proj' | 'state' | 'trait' | 'snow'; s?: string; counter?: number; n?: number; last?: boolean; lead: number };
  /** changes the fresh world before anything happens, e.g. the clock or the gauges */
  prep?: (w: World) => void;
  hud?: boolean;
  /** names and titles under the health bars (default: You, and the name of the other one) */
  names?: [[string, string?], [string, string?]];
  /** posed instead of fought */
  still?: boolean; extras?: { def: FighterDef; cone?: boolean }[]; cones?: boolean;
  cam?: (l: Live) => Cam | null;
  pose?: (l: Live) => void;
  /** HTML on top, p = frame since the cut, n = frames of the shot */
  over?: (p: number, n: number) => string;
  setup?: (l: Live) => void | Promise<void>;
}
export interface Film { len: number; shots: Shot[]; over?: (f: number) => string }

// ------------------------------------------------------------------------------------------------ helpers for the films
export const me = (o: Partial<Loadout> = {}): FighterDef => buildDef('you', 'You', { ...STARTER, hat: 'cone', ...o } as Loadout);
export const foe = (id: string, o: Partial<Loadout> = {}): FighterDef => { const p = opponent(id); if (p.boss) return bossDef(id as never); const d = foeDef({ ...p, loadout: { ...p.loadout, ...o }, random: undefined } as never, 1, () => 0.4); return d; };
export const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** comes in too big, settles down */
export const slam = (p: number, d = 9) => { const t = Math.min(1, Math.max(0, p / d)); return p < 0 ? 0 : 1 + (1 - t) ** 3 * 1.6 - Math.sin(Math.min(1, t) * Math.PI) * 0.06; };
export const text = (s: string, o: { x?: number; y?: number; size?: number; color?: string; rot?: number; scale?: number; op?: number; box?: string; font?: string; align?: string } = {}) =>
  `<div style="position:absolute;left:${o.x ?? 50}%;top:${o.y ?? 82}%;transform:translate(${o.align === 'left' ? 0 : -50}%,-50%) rotate(${o.rot ?? -3}deg) scale(${o.scale ?? 1});opacity:${o.op ?? 1};white-space:nowrap;font:400 ${o.size ?? 10}vh/1.05 ${o.font ?? 'Anton'};text-transform:${o.font ? 'none' : 'uppercase'};color:${o.color ?? '#fff'};${o.box ? `background:${o.box};padding:.16em .5em;border:.07em solid #15161c;box-shadow:0 0 0 .06em #fff,.12em .14em 0 .06em rgba(6,8,20,.7)` : `-webkit-text-stroke:.16em #15161c;paint-order:stroke fill;text-shadow:.05em .07em 0 #15161c`}">${s}</div>`;
export const logo = (o: { x?: number; y?: number; w?: number; scale?: number; rot?: number } = {}) => `<div style="position:absolute;left:${o.x ?? 50}%;top:${o.y ?? 45}%;width:${o.w ?? 70}vh;transform:translate(-50%,-50%) scale(${o.scale ?? 1}) rotate(${o.rot ?? 0}deg);filter:drop-shadow(0 1.2vh 0 rgba(8,10,28,.75))">${logoSvg({ width: '100%' })}</div>`;
export const black = (op: number) => (op <= 0 ? '' : `<div style="position:absolute;inset:0;background:#05070f;opacity:${op}"></div>`);
export const pose = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
/** party on the beat: ph = beats since the start, i = who */
export function dance(ph: number, i: number, style = i): Partial<Pose> {
  const b = ph - Math.floor(ph), hop = Math.abs(Math.sin(Math.PI * b)), side = Math.floor(ph + i) % 2 ? 1 : -1, sw = side * Math.cos(Math.PI * b);
  const up = { lx: 0.25, ly: 1.72 + hop * 0.12, lz: -0.5, lp: 80, rx: 0.2, ry: 1.72 + hop * 0.12, rz: 0.52, rp: 82 };
  const pump = side > 0 ? { ...up, ry: 1.05, rx: 0.4 } : { ...up, ly: 1.05, lx: 0.4 };
  const s = style % 3;
  return { crouch: 0.42 * (1 - hop), y: s === 1 ? hop * 0.2 : hop * 0.05, lean: s === 0 ? 4 : sw * 9, roll: sw * (s === 2 ? 9 : 5), twist: -70, hturn: 30, hnod: 10 * (1 - hop) - 4, htilt: sw * 10, ...(s === 1 ? pump : up) };
}
export const actor = (v: FighterView, o: Override) => { v.override = { visible: true, ...o }; };
export function cone(v: FighterView): void { const h = buildHat(v.ctx, 'cone'); h.object.traverse((o) => { o.frustumCulled = false; }); attachPart(v.body, 'hat', h); (v as unknown as { cone: THREE.Object3D }).cone = h.object; }
