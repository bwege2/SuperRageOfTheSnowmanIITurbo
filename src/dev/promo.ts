// Promotional films, rendered picture by picture from the real game: /dev/promo.html?film=pylon|rage|arcade|arcade30|sequel|sequel30   (tools/promo.mjs drives it)
// A film is a list of shots on a 60 Hz time line. Fights are simulated once in advance, so that the blow lands exactly on the beat.
import '../ui/style.ts';
import '../assets/anim/index.ts';
import { loadCore } from '../assets/registry.ts';
import { audio } from '../audio/engine.ts';
import { FightRunner, type Source } from '../game/fight.ts';
import { opponent } from '../game/opponents.ts';
import { FightScene } from '../render/fightScene.ts';
import { FighterView } from '../render/fighterView.ts';
import { Pipeline } from '../render/pipeline.ts';
import { step } from '../sim/step.ts';
import { IN, type Btn, type FighterDef, type World } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { Hud } from '../ui/hud.ts';
import { params } from './viewer.ts';
import { cone, type Cam, type Film, type Live, type Shot } from './promo-kit.ts';
import { filmPylon } from './promo-pylon.ts';
import { filmRage } from './promo-rage.ts';
import { filmArcade, filmArcade30 } from './promo-arcade.ts';
import { filmSequel, filmSequel30 } from './promo-sequel.ts';

// ------------------------------------------------------------------------------------------------ the machine
class Script implements Source {
  private ev: { at: number; bits: number; n: number }[]; t = 0;
  constructor(s: string) { this.ev = s.split(';').filter(Boolean).map((x) => { const [at, r] = x.split(':'), [b, n] = r.split('*'); return { at: Number(at), n: Number(n ?? 2), bits: b.split('+').reduce((v, k) => v | (IN[k as Btn] ?? 0), 0) }; }); }
  next(_w: World) { const t = this.t++; return this.ev.reduce((v, e) => (t >= e.at && t < e.at + e.n ? v | e.bits : v), 0); }
}
document.body.style.cssText = 'margin:0;overflow:hidden;background:#000';
const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(canvas);
const hudBox = document.createElement('div'), over = document.createElement('div'), ui = document.createElement('div'); ui.style.cssText = 'position:fixed;inset:0;overflow:hidden'; hudBox.className = 'ui'; hudBox.style.cssText = 'position:fixed;inset:0;--u:1vh'; over.style.cssText = 'position:fixed;inset:0;overflow:hidden'; document.body.append(ui, hudBox, over);
const style = document.createElement('style'); style.textContent = '.calls,.perks,.hud-extra,.center{visibility:hidden!important}'; document.head.append(style);
await Promise.all([loadCore(), document.fonts.load('40px Anton'), document.fonts.load('600 40px "Barlow Condensed"'), document.fonts.load('800 40px "Barlow Condensed"')]);

const FILMS: Record<string, () => Film> = { rage: filmRage, arcade: filmArcade, arcade30: filmArcade30, sequel: filmSequel, sequel30: filmSequel30 }, FILM: Film = FILMS[params.get('film') ?? '']?.() ?? filmPylon();
const frames = Math.round(FILM.len * 60), cut = (s: number) => Math.round(s * 60);
let now = 0, rnd = 1; performance.now = () => now * (1000 / 60); Math.random = () => { rnd = (rnd * 48271) % 2147483647; return rnd / 2147483647; };
const log: object[] = []; let logging = false;
const rec = (kind: string) => (name: string, b?: unknown, c?: unknown) => { if (logging) { const o = (kind === 'voice' ? c : b) as { gain?: number; pitch?: number; delay?: number } | undefined; log.push({ f: now, kind, name, line: kind === 'voice' ? b : undefined, gain: o?.gain ?? 1, pitch: o?.pitch ?? 1, delay: o?.delay ?? 0 }); } };
Object.assign(audio, { sfx: rec('sfx'), voice: rec('voice'), announce: () => {}, loop: () => {} });

const pipeline = new Pipeline(canvas, 'high'); pipeline.resize(innerWidth, innerHeight);
let live: Live | null = null, shot: Shot | null = null, runner: FightRunner | null = null, hud: Hud | null = null;
const start = (s: Shot) => { const w = createWorld(s.who, s.still ? { intro: 1e9, noPiles: true } : { intro: 0 }, s.seed ?? 3, [{ rage: s.rage ?? 0, hp: s.hp?.[0] }, { hp: s.hp?.[1] }]); const c = s.x ?? 0, d = s.dist ?? 1.4; w.f[0].x = c - d / 2; w.f[1].x = c + d / 2; if (s.still) w.f.forEach((f) => { f.state = 'idle'; }); s.prep?.(w); return w; };
const wanted = (b: NonNullable<Shot['beat']>, e: World['events'][number]) => { const x = e as { e: string; s?: string; id?: string; what?: string; counter?: number; last?: boolean }; return x.e === b.e && (!b.last || !!x.last) && (b.s === undefined || x.s === b.s || x.id === b.s || x.what === b.s) && (b.counter === undefined || x.counter === b.counter); };
/** ticks to skip, so that the wanted event happens `lead` frames after the cut */
function skip(s: Shot): number {
  if (!s.beat || s.still) return 0;
  const w = start(s), A = new Script(s.a ?? ''), B = new Script(s.b ?? ''); let n = 0;
  for (let t = 0; t < 1200; t++) { step(w, A.next(w), B.next(w)); for (const e of w.events) if (wanted(s.beat, e) && ++n === (s.beat.n ?? 1)) { if (t < s.beat.lead) console.log(`shot ${s.at}: event after ${t} ticks, lead ${s.beat.lead}`); return Math.max(0, t - s.beat.lead + 1); } }
  console.log(`shot ${s.at}: ${s.beat.e} never happens`); return 0;
}
async function open(s: Shot): Promise<void> {
  if (live) { live.extras.forEach((v) => v.dispose()); live.scene.dispose(); } hudBox.replaceChildren(); ui.replaceChildren(); hud = null; runner = null;
  const scene = new FightScene(pipeline); await scene.load(s.who, { stage: s.stage, heat: s.heat }); scene.camera.resize(innerWidth / innerHeight); scene.flashes = 0.35;
  const w = start(s); live = { scene, w, f: 0, n: cut(s.to) - cut(s.at), extras: [], props: {}, mem: {}, ui, shoot: (W, H, cam, prepare) => shoot(live!, W, H, cam, prepare) }; shot = s; rnd = 4711;
  for (const x of s.extras ?? []) { const v = new FighterView(x.def, 1, 0xff3d6e); await v.build(); if (x.cone) cone(v); scene.scene.add(v.group); live.extras.push(v); }
  if (s.cones) scene.views.forEach((v) => { if (!v.parts.hat) cone(v); });
  await s.setup?.(live);
  if (s.still) return;
  await scene.director.warm(w);
  runner = new FightRunner(w, scene, [new Script(s.a ?? ''), new Script(s.b ?? '')]);
  if (s.hud) { const t = (d: FighterDef) => opponent(d.key)?.title?.en; hud = new Hud(scene, s.who, s.names ? [{ name: s.names[0][0], title: s.names[0][1] }, { name: s.names[1][0], title: s.names[1][1] }] : [{ name: 'You', title: 'Fresh Snow' }, { name: s.who[1].name, title: t(s.who[1]) }]); hudBox.append(hud.el); faces(scene, w, hud); runner.onEvent = (e, x) => hud?.event(e, x); }
  const k = skip(s), draw = scene.render.bind(scene); scene.render = () => {}; for (let i = 0; i < k; i++) { runner.frame(1 / 60); hud?.update(w, 1 / 60); } scene.render = draw;
}
/** a still picture of the scene in another size, for portraits on the select and versus screens */
function shoot(l: Live, W: number, H: number, cam: Cam, prepare?: () => void): HTMLCanvasElement {
  const sc = l.scene; pipeline.resize(W, H); sc.camera.resize(W / H); prepare?.();
  for (const v of l.extras) v.update(l.w.f[1], l.w, 1 / 60, 0, false);
  sc.camera.hold(cam); sc.camera.cut(); sc.update(l.w, 1 / 60, 1 / 60, 0); sc.update(l.w, 0, 1 / 60, 0); sc.render(0);
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d')!.drawImage(canvas, 0, 0, W, H);
  pipeline.resize(innerWidth, innerHeight); sc.camera.resize(innerWidth / innerHeight); sc.camera.hold(null); sc.camera.cut(); return c;
}
/** the two pictures next to the health bars, like the game takes them */
function faces(scene: FightScene, w: World, h: Hud): void {
  pipeline.resize(400, 320); scene.camera.resize(1.25);
  for (const i of [0, 1] as const) {
    const f = w.f[i]; scene.camera.hold({ x: f.x, y: 1, dist: 4, yaw: 0, pitch: 0, roll: 0, fov: 24 }); scene.update(w, 1 / 60, 1 / 60, 0); const p = scene.views[i].headPos; scene.views[1 - i].group.visible = false;
    scene.camera.hold({ x: p.x + f.facing * 0.08, y: p.y + 0.05, dist: 2.5 * scene.views[i].scale * Math.max(1, w.defs[i].tall / 1.8), yaw: f.facing * 24, pitch: 2, roll: 0, fov: 22 }); scene.update(w, 0, 1 / 60, 0); scene.render(0); scene.views[1 - i].group.visible = true;
    const c = document.createElement('canvas'); c.width = 400; c.height = 320; c.style.cssText = 'width:100%;height:100%;display:block'; c.getContext('2d')!.drawImage(canvas, 0, 0, 400, 320); h.sides[i].portrait.replaceChildren(c);
  }
  pipeline.resize(innerWidth, innerHeight); scene.camera.resize(innerWidth / innerHeight); scene.camera.hold(null); scene.camera.cut();
}
const clock = new Map<Animation, number>();
function advance(draw: boolean): void {
  const s = shot!, l = live!, sc = l.scene;
  sc.camera.hold(s.cam ? s.cam(l) : null);
  if (s.still) { s.pose?.(l); for (const v of l.extras) v.update(l.w.f[1], l.w, 1 / 60, now / 60, false); sc.update(l.w, 1 / 60, 1 / 60, now / 60); if (draw) sc.render(now / 60); }
  else { s.pose?.(l); const r = sc.render.bind(sc); if (!draw) sc.render = () => {}; runner!.frame(1 / 60); if (!draw) sc.render = r; hud?.update(l.w, 1 / 60); }
  for (const a of document.getAnimations()) { const t = (clock.get(a) ?? 0) + 1000 / 60; clock.set(a, t); a.pause(); a.currentTime = t; }
  over.innerHTML = (s.over?.(l.f, l.n) ?? '') + (FILM.over?.(now) ?? '');
  l.f++;
}
/** draws picture n of the film; going forward inside a shot is cheap */
async function seek(n: number, quiet = false): Promise<void> {
  const s = FILM.shots.find((x) => n >= cut(x.at) && n < cut(x.to)); if (!s) throw new Error(`no shot at frame ${n}`);
  const want = n - cut(s.at); if (shot !== s || live!.f > want) { logging = false; now = cut(s.at); await open(s); }
  logging = !quiet; while (live!.f <= want) { now = cut(s.at) + live!.f; advance(live!.f === want); }
}
Object.assign(globalThis, { __seek: seek, __log: log, __film: { frames, cuts: FILM.shots.map((s) => cut(s.at)) }, __live: () => live, __ready: true });
