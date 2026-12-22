// Posed pictures for the itch.io page: cover (630 x 500) and wide posters.  /dev/poster.html?pose=cover
import '../ui/style.ts';
import { loadCore } from '../assets/registry.ts';
import '../assets/anim/index.ts';
import type { BossId, StageId, VfxKind } from '../assets/contracts.ts';
import { bossDef } from '../game/opponents.ts';
import { pickDef } from '../game/picks.ts';
import { FightScene } from '../render/fightScene.ts';
import type { Override } from '../render/fighterView.ts';
import { Pipeline } from '../render/pipeline.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import type { FighterDef, Loadout } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { logoSvg } from '../ui/skin/logo.ts';
import { num, params } from './viewer.ts';

const me = (o: Partial<Loadout>): FighterDef => buildDef('A', 'A', { ...STARTER, ...o } as Loadout), boss = (id: BossId): FighterDef => bossDef(id);
interface Poster {
  stage: StageId; heat?: number; thaw?: number; sequel?: boolean; who: [FighterDef, FighterDef]; pose: [Override, Override]; cam: Record<string, number>;
  fx?: [number, VfxKind, number, number, number, number][]; word?: [number, string, number, number, number]; logo?: string; frames?: number;
}
const POSTERS: Record<string, () => Poster> = {
  // hero against the sun: cold blue on the left, hot orange on the right
  cover: () => ({
    stage: 'yard', who: [me({ armL: 'chainsaw', armR: 'fish', back: 'fireworks' }), boss('sun')],
    pose: [
      { x: -0.74, z: 0.35, facing: 1, face: 'angry', active: 1, clip: 'idle', t: 0, pose: { lean: 6, twist: -50, crouch: 0.2, hturn: 40, hnod: -2, htilt: 8, hx: 0.05, lx: 0.62, ly: 1.5, lz: -0.42, lp: 62, lw: -6, rx: -0.34, ry: 1.26, rz: 0.5, rp: 98, rw: 6 } },
      { x: 1.02, z: -0.3, facing: -1, face: 'smug', clip: 'idle', t: 0.2, pose: { hturn: 40, hnod: 2, htilt: -6, twist: -40, rx: 0.2, ry: 0.86, rz: 0.75, rp: 20, rw: 30, lx: 0.1, ly: 1.75, lz: -0.6, lp: 80 } },
    ],
    cam: { x: 0.05, y: 0.92, dist: 4.7, yaw: 4, pitch: -5, roll: -3, fov: 33 },
    fx: [[38, 'snow_burst', -0.5, 0.5, 1, 1.2]],
    logo: 'bottom:1%;left:20%;width:60%', frames: 46,
  }),
  // part 2: March in the suburb, the snow half gone, against the Easter Bunny, who finally has work
  cover2: () => ({
    stage: 'suburb', thaw: 0.72, sequel: true, who: [me({ armL: 'chainsaw', armR: 'fish', back: 'fireworks' }), pickDef({ who: 'bunny', load: STARTER }, 'B')],
    pose: [
      { x: -0.74, z: 0.35, facing: 1, face: 'angry', active: 1, clip: 'idle', t: 0, pose: { lean: 6, twist: -50, crouch: 0.2, hturn: 40, hnod: -2, htilt: 8, hx: 0.05, lx: 0.62, ly: 1.5, lz: -0.42, lp: 62, lw: -6, rx: -0.34, ry: 1.26, rz: 0.5, rp: 98, rw: 6 } },
      { x: 1.02, z: -0.3, facing: -1, face: 'smug', clip: 'idle', t: 0.2, pose: { hturn: 20, hnod: 4, htilt: -8, twist: -20, rx: 0.45, ry: 1.0, rz: 0.4, rp: 30 } },
    ],
    cam: { x: 0.1, y: 0.62, dist: 5.3, yaw: 4, pitch: -4, roll: -3, fov: 33 },
    fx: [[38, 'snow_burst', -0.5, 0.5, 1, 1.2]],
    logo: 'bottom:2.5%;left:26%;width:48%', frames: 46,
  }),
};

document.body.style.cssText = 'margin:0;overflow:hidden;background:#000';
const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(canvas);
await loadCore();
const pipeline = new Pipeline(canvas, 'high'), scene = new FightScene(pipeline), P = POSTERS[params.get('pose') ?? 'cover']();
await scene.load(P.who, { stage: (params.get('stage') ?? P.stage) as StageId, heat: P.heat }); scene.flashes = 0;
const w = createWorld(P.who, { intro: 1e9, noPiles: true, ...(P.thaw !== undefined ? { thaw: { at: P.thaw, rate: 0 } } : {}) }, 3); w.f.forEach((f) => { f.state = 'idle'; });
if (P.thaw !== undefined) w.thaw = P.thaw;
pipeline.resize(innerWidth, innerHeight); scene.camera.resize(innerWidth / innerHeight);
scene.views.forEach((v, i) => { v.override = P.pose[i]; w.f[i].x = P.pose[i].x ?? 0; w.f[i].facing = P.pose[i].facing ?? 1; });
scene.camera.hold(P.cam);
const n = num('frames', P.frames ?? 40);
for (let i = 0; i <= n; i++) {
  for (const [at, kind, x, y, dir, s] of P.fx ?? []) if (at === i) scene.vfx.spawn(kind, { x, y, z: 0.5, dir: dir as 1 | -1, scale: s });
  if (P.word && P.word[0] === i) scene.vfx.word(P.word[1], { x: P.word[2], y: P.word[3], z: 0.8, dir: 1, scale: P.word[4] });
  scene.update(w, 1 / 60, 1 / 60, i / 60); if (i > n - 3) scene.render(i / 60);
}
if (P.logo && !params.has('plain')) { const l = document.createElement('div'); l.style.cssText = `position:fixed;filter:drop-shadow(0 1.2vh 0 rgba(8,10,28,.75));${P.logo}`; l.className = 'logo'; l.innerHTML = logoSvg() + (P.sequel ? '<b class="seq seq-super">Super</b><b class="seq seq-ii">II</b><b class="seq seq-turbo">Turbo</b>' : ''); l.querySelector('svg')!.style.cssText = 'display:block;width:100%;height:auto'; document.body.append(l); }
(globalThis as unknown as { __ready: boolean }).__ready = true;
