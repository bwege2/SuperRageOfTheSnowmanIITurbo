// Stage + two fighters + everything that flies around. Turns simulation events into pictures, shakes and sounds.
import * as THREE from 'three';
import type { LoopFx, LoopKind, StageId, StageModel, VfxKind, VfxSystem } from '../assets/contracts.ts';
import { buildArm, buildProjectile, buildStage, createVfx, type ProjectileModel } from '../assets/registry.ts';
import { audio } from '../audio/engine.ts';
import type { SfxName, VoiceSet } from '../audio/names.ts';
import { makeCtx, PAL } from '../assets/mat.ts';
import type { Fighter, FighterDef, GameEvent, World } from '../sim/types.ts';
import { SNOW } from '../sim/consts.ts';
import { FOE_PROJ } from '../sim/moves/bosses.ts';
import { KIT_MODELS, LAG, LUNCH } from '../sim/kits.ts';
import { t, tr } from '../game/lang.ts';
import { FightCamera } from './camera.ts';
import { makeEnvironment } from './env.ts';
import { FighterView, mirrorLook } from './fighterView.ts';
import type { Pipeline } from './pipeline.ts';
import { Director } from './cine/director.ts';
import { ClimateView, PILE_SHAPE } from './climate.ts';
import type { SnowKind } from '../sim/types.ts';

export interface SceneOpts { stage: StageId; heat?: number; voices?: [VoiceSet, VoiceSet] }
const STATE_FX: Partial<Record<string, { vfx?: VfxKind; sfx?: SfxName; scale?: number; y?: number }>> = {
  jump: { vfx: 'snow_puff', sfx: 'jump' }, doublejump: { vfx: 'snow_puff', sfx: 'double_jump' }, land: { vfx: 'snow_land', sfx: 'land', scale: 0.7 },
  dashF: { vfx: 'snow_dash', sfx: 'dash' }, dashB: { vfx: 'snow_dash', sfx: 'backdash' }, rush: { vfx: 'rush', sfx: 'rush' }, getup: { vfx: 'snow_puff', sfx: 'getup' },
  down: { vfx: 'snow_land', sfx: 'knockdown', scale: 1.3 }, bounce: { vfx: 'ground_bounce', sfx: 'ground_bounce' }, wall: { vfx: 'wall_splat', sfx: 'wall_splat' },
  throwtech: { vfx: 'throw_tech', sfx: 'throw_tech' }, grab: { sfx: 'throw_grab' }, slam: { vfx: 'ground_bounce', sfx: 'throw_slam', scale: 1.2 }, burnout: { vfx: 'burnout', sfx: 'burnout' },
  burnoutEnd: { vfx: 'heal', sfx: 'burnout_end' }, rage: { vfx: 'rage_on', sfx: 'rage_on' }, dizzy: { sfx: 'guard_break' }, crumple: { sfx: 'punish' }, revive: { vfx: 'heal', sfx: 'rage_on', scale: 2 },
  reversal: { vfx: 'guard_break', sfx: 'impact_charge' }, empty: { sfx: 'ui_deny' }, guardbreak: { vfx: 'guard_break', sfx: 'guard_break' },
};

interface PileView { mesh: THREE.Mesh; x: number; fromX: number; fromY: number; r: number; fly: THREE.Mesh; kind: SnowKind }
interface ProjView { m: ProjectileModel; spin: number; id: string }

export class FightScene {
  readonly scene = new THREE.Scene();
  readonly camera = new FightCamera();
  readonly vfx: VfxSystem = createVfx();
  stage!: StageModel;
  views!: [FighterView, FighterView];
  private projs = new Map<number, ProjView>();
  private piles = new Map<number, PileView>();
  private haz = new Map<number, THREE.Mesh>();
  private beams = new Map<number, LoopFx>();
  private loops: Partial<Record<string, LoopFx>> = {};
  private pctx = [makeCtx(PAL.p1), makeCtx(PAL.p2)] as const;
  private keyOffset = new THREE.Vector3();
  private dark = 0; private darkWant = 0;
  private flashT = 0; private impactT = 0; private chroma = 0; private radial = 0; private glitch = 0; private fxX = 0.5; private fxY = 0.5;
  private baseExposure = 1; private keyI = 1;
  private pileGeo: THREE.BufferGeometry;
  private pileMat: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  private env: THREE.Texture;
  voices: [VoiceSet, VoiceSet] = ['snowman', 'snowman'];
  /** set by options */
  flashes = 1;
  private pipeline: Pipeline;
  private opts!: SceneOpts;
  private voiceAt = [0, 0];

  constructor(pipeline: Pipeline) {
    this.pipeline = pipeline;
    this.env = makeEnvironment(pipeline.renderer);
    this.scene.environment = this.env; this.scene.environmentIntensity = 0.5;
    this.scene.add(this.vfx.group);
    this.pileGeo = heap();
    const pm = (c: number) => new THREE.MeshStandardMaterial({ color: 0xf2f8ff, roughness: 0.92, emissive: c, emissiveIntensity: 0.16 });
    this.pileMat = [pm(PAL.p1), pm(PAL.p2)];
    this.climate = new ClimateView(this.scene, this.vfx, this.pileGeo);
  }
  /** thaw, snow types, weather, avalanches (M3) */
  readonly climate: ClimateView;

  async load(defs: [FighterDef, FighterDef], o: SceneOpts): Promise<void> {
    this.opts = o; this.voices = o.voices ?? ['snowman', 'snowman'];
    this.stage = await buildStage(this.pipeline.renderer, o.stage);
    const s = this.stage;
    this.scene.add(s.group); this.scene.background = s.background as THREE.Color;
    this.scene.fog = s.fog ? new THREE.Fog(s.fog.color, s.fog.near, s.fog.far) : null;
    this.keyOffset.copy(s.key.position).sub(s.key.target.position); this.keyI = s.key.intensity;
    if (!s.key.target.parent) this.scene.add(s.key.target);
    s.key.castShadow = true; s.key.shadow.mapSize.set(2048, 2048); s.key.shadow.bias = -0.0004; s.key.shadow.normalBias = 0.02; s.key.shadow.radius = 3;
    Object.assign(s.key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -3, near: 0.5, far: 40 }); s.key.shadow.camera.updateProjectionMatrix();
    const g = this.pipeline.grade, gr = s.grade ?? {};
    g.exposure = this.baseExposure = gr.exposure ?? 1; g.saturation = (gr.saturation ?? 1) * 1.08; g.shadows.set(gr.shadows ?? 0xffffff); g.highlights.set(gr.highlights ?? 0xffffff); g.bloom = 0.55 * (gr.bloom ?? 1);
    this.views = [new FighterView(defs[0], 0, PAL.p1), new FighterView(defs[1], 1, PAL.p2)];
    for (const v of this.views) { await v.build(); v.ctx.fx.rimColor.value.setHex(s.rim); this.scene.add(v.group); }
    this.views[1].setAlt(mirrorLook(defs[0], defs[1]));
    this.camera.tall = Math.max(1.88, ...defs.map((d) => d.tall * 1.09)); this.camera.cut();
    await this.warm(defs);
  }

  /** Everything that can appear later (projectiles, snow, effects) is built and drawn once behind the curtain:
   *  the first rocket of a fight must not cost half a second. */
  private spare: THREE.Group | null = null; private spareModels: ProjectileModel[] = [];
  private lateMats = [new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), new THREE.MeshStandardMaterial({ metalness: 1, roughness: 0.28, transparent: true, opacity: 0.42, flatShading: true, depthWrite: false })];
  private async warm(defs: [FighterDef, FighterDef]): Promise<void> {
    const g = (this.spare = new THREE.Group()), cam = this.camera;
    defs.forEach((d, i) => {
      const ids = new Set<string>(d.mods.elfHelper ? ['snowball'] : []); if (d.boss) for (const p of Object.values(FOE_PROJ)) ids.add(p.model); if (d.traits.includes('manager')) ids.add('paper');
      for (const m of Object.values(d.moves)) for (const [, p] of m.proj ?? []) for (const q of p === 'random' ? (['gift', 'bomb', 'sock', 'coin', 'bottle', 'heart', 'snowball'] as const) : [p.model, ...(p.alt ?? []).map((x) => x.model)]) ids.add(q);
      if (d.kit) for (const q of KIT_MODELS[d.kit]) ids.add(q);
      for (const id of ids) if (id !== 'none') { const m = buildProjectile(this.pctx[i], id as Parameters<typeof buildProjectile>[1]); this.spareModels.push(m); g.add(m.object); }
      g.add(new THREE.Mesh(this.pileGeo, this.pileMat[i]), new THREE.Mesh(chunk, this.pileMat[i]));
    });
    for (const m of this.climate.allMats()) g.add(new THREE.Mesh(this.climate.yellowGeo, m));
    // puddles, glue and gold foil are see-through (a shader of their own, the flat foil another one), powder glitters:
    // all of them appear in the middle of a fight, and building their shaders there stopped the picture for 50-80 ms
    for (const m of this.lateMats) g.add(new THREE.Mesh(chunk, m));
    g.add(this.climate.glitterPoints());
    g.traverse((o) => { o.frustumCulled = false; o.castShadow = true; }); g.position.set(0, 1, -0.5); g.scale.setScalar(0.02); this.scene.add(g);
    for (const v of this.views) v.group.visible = true;
    cam.update(-1.2, 0, 1.2, 0, 0, 0); this.vfx.update(0, cam.cam);
    await this.pipeline.compile(this.scene, cam.cam);
    this.pipeline.render(this.scene, cam.cam, 0); this.vfx.update(0, cam.cam); this.pipeline.render(this.scene, cam.cam, 0);
    g.visible = false;
  }

  // ---------------------------------------------------------------------------------------------- per frame

  /** two round heads do not fit into one place: whoever is not busy leans back until there is room */
  private crowd(w: World, dt: number): void {
    const [va, vb] = this.views, [a, b] = w.f, soft = (f: Fighter) => FighterView.soft.has(f.state) && f.y <= 0.02;
    const gap = Math.abs(va.headPos.x - vb.headPos.x) - va.crowd - vb.crowd, high = Math.abs(va.headPos.y - vb.headPos.y) < 0.45, sa = soft(a), sb = soft(b), n = (sa ? 1 : 0) + (sb ? 1 : 0);
    const need = !w.cine && high && n > 0 && a.facing !== b.facing && a.y <= 0.02 && b.y <= 0.02 ? Math.max(0, (va.body.dims.headR + vb.body.dims.headR) * va.scale * 1.12 - gap) : 0, k = Math.min(1, dt * 16);
    va.crowd += ((sa ? Math.min(0.3, need / n) : 0) - va.crowd) * k; vb.crowd += ((sb ? Math.min(0.3, need / n) : 0) - vb.crowd) * k;
  }

  /** dt: seconds of fight time (slow motion included), real: seconds of wall clock time */
  update(w: World, dt: number, real: number, time: number, alpha = 1): void {
    const [a, b] = w.f, frozen = w.freeze > 0;
    this.director.update(w, dt, time);
    this.kitPoses(w);
    this.views[0].update(a, w, dt, time, frozen || a.hitstop > 0, alpha); this.views[1].update(b, w, dt, time, frozen || b.hitstop > 0, alpha);
    this.crowd(w, real);
    this.camera.update(a.x, a.y, b.x, b.y, real, time);
    audio.listenX = this.camera.state.x;
    const mx = (a.x + b.x) / 2;
    this.stage.key.target.position.set(mx, 0.6, 0); this.stage.key.position.copy(this.stage.key.target.position).add(this.keyOffset);
    this.stage.update(dt, time); this.climate.update(w, this.stage, dt, time, this.inCine);
    this.projectiles(w, dt, time); this.snow(w, dt); this.hazards(w, time); this.auras(w, dt); this.audience(w, dt, real); this.naps(w, dt);
    // slow motion of the knock-out: the explosion goes by faster than the fighters, otherwise it hides them for a second
    this.vfx.update(w.phase === 'ko' && dt > 0 ? Math.max(dt, real * 0.6) : dt, this.camera.cam);
    // screen effects
    this.dark += (this.darkWant - this.dark) * Math.min(1, real * 12);
    this.stage.key.intensity = this.keyI * (1 - this.dark * 0.55);
    const fx = this.pipeline.fx, g = this.pipeline.grade;
    g.exposure = this.baseExposure * (1 - this.dark * 0.5);
    this.flashT = Math.max(0, this.flashT - real * 7); fx.flash = this.flashT * this.flashT * 0.5 * this.flashes;
    this.impactT = Math.max(0, this.impactT - real * 60); fx.impact = this.flashes > 0.5 && this.impactT > 0 ? (this.impactT > 2.5 ? 2 : 1) : 0;
    this.chroma *= Math.exp(-real * 9); this.radial *= Math.exp(-real * 8);
    this.glitch *= Math.exp(-real * 5); fx.glitch = this.glitch * (this.flashes > 0.5 ? 1 : 0.3);
    fx.chroma = this.chroma; fx.radial = this.radial; fx.centerX = this.fxX; fx.centerY = this.fxY;
    // the sun gets hotter the more it loses: the stage melts along, the air only starts to shimmer later
    const boss = this.views.findIndex((v) => v.def.boss === 'sun'), lost = boss < 0 ? 0 : 1 - Math.max(0, w.f[boss].hp) / this.views[boss].def.maxHp, warm = this.opts.heat ?? 0;
    fx.heat = boss < 0 ? warm : warm * (0.35 + 0.65 * lost); this.stage.setHeat?.(boss < 0 ? warm * 0.4 : 0.12 + 0.88 * lost);
  }
  render(time: number): void { this.pipeline.render(this.scene, this.camera.cam, time); }

  /** comic word in a fight: never under the health bars, never cut off at the edge of the picture */
  private shout(text: string, x: number, y: number, z: number, scale: number, dir = 1): void {
    const cam = this.camera.cam, q = this.vfx.wordSize?.(text) ?? { w: 0.55, h: 0.2 }, w = q.w * scale, h = q.h * scale + w * 0.08;
    v3.set(x, y, z).project(cam); const ax = v3.x, ay = v3.y; v3.set(x + w, y + h, z).project(cam); const hw = Math.abs(v3.x - ax), hh = Math.abs(v3.y - ay);
    const into = (p: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.max(a, Math.min(b, p)));
    if (hw > 0 && hh > 0) { x += ((into(ax, hw - 0.97, 0.97 - hw) - ax) / hw) * w; y += ((into(ay, hh - 0.8, 0.62 - hh) - ay) / hh) * h; }
    this.vfx.word(text, { x, y, z, dir, scale });
  }
  private center(x: number, y: number) { v3.set(x, y, 0).project(this.camera.cam); this.fxX = v3.x * 0.5 + 0.5; this.fxY = v3.y * 0.5 + 0.5; }
  /** two-tone impact frames */
  private impactFrames(n: number, color = 0x08101f) { this.impactT = n; this.pipeline.fx.impactColor.setHex(color); }
  darken(v: number) { this.darkWant = v; }
  /** shaders and textures of props that join later */
  warmProps(o: THREE.Object3D): Promise<unknown> { return this.pipeline.warm(o, this.camera.cam, this.scene); }
  /** a line for the finishing films */
  say(i: 0 | 1, line: Parameters<typeof audio.voice>[1]) { this.voice(i, line, this.views[i].headPos.x, true); }
  flash(v: number) { this.flashT = Math.max(this.flashT, v); }
  readonly director = new Director(this);

  private projectiles(w: World, dt: number, time: number) {
    const live = new Set<number>();
    for (const p of w.proj) {
      live.add(p.uid);
      if (p.def.kind === 'beam') {
        let l = this.beams.get(p.uid); if (!l) { l = this.vfx.loop('laser'); this.beams.set(p.uid, l); }
        const v = this.views[p.owner], own = w.f[p.owner];
        const x = v.muzzle.lengthSq() > 0.01 ? v.muzzle.x : p.x; l.set(x, p.def.h > 0.3 ? p.y + 0.4 : p.y, own.facing, 1, p.def.w * 2);
        continue;
      }
      let q = this.projs.get(p.uid);
      if (!q) {
        const m = p.def.id === 'chicken' ? { object: wrap(buildArm(this.pctx[p.owner], 'chicken').object) } : p.def.model === 'none' ? { object: new THREE.Group() } : buildProjectile(this.pctx[p.owner], p.def.model);
        q = { m, spin: 0, id: p.def.id }; this.projs.set(p.uid, q); this.scene.add(m.object); if (p.def.model === 'rocket') audio.sfx('rocket_fly', { x: p.x, gain: 0.6 });
      }
      const o = q.m.object; o.visible = true;
      o.position.set(p.x, p.y, 0.05); const s = p.scale; o.scale.set(s * (p.def.kind === 'linear' && Math.sign(p.vx) < 0 ? -1 : 1), s, s);
      if (p.def.kind === 'held' || UPRIGHT.has(p.def.model)) { o.rotation.z = 0; o.scale.x = s * (p.def.kind === 'held' || p.def.kind === 'static' ? w.f[p.owner].facing : Math.sign(w.f[1 - p.owner].x - p.x) || 1); }
      else if (p.def.kind === 'linear' && !p.def.id.startsWith('snowball')) o.rotation.z = Math.atan2(p.vy, Math.abs(p.vx)) * (p.vx < 0 ? -1 : 1);
      else if (p.def.kind === 'ground' && p.def.id === 'critmass') { const r = 0.24 * s; q.spin -= dt * 60 * p.vx / r; o.rotation.z = q.spin; o.position.y = r; o.scale.setScalar(s * 2); }     // Critical Mass: model radius 0.12, drawn twice as big, rolls
      else if (p.def.kind === 'ground') { o.rotation.z = 0; o.scale.x = s * (p.vx < 0 ? -1 : 1); }
      else if (p.def.model === 'rocket') o.rotation.z = Math.atan2(p.vy, p.vx);
      else { q.spin -= dt * (p.def.id === 'chicken' ? 24 : 11) * Math.sign(p.vx || 1); o.rotation.z = q.spin; }
      q.m.update?.(dt, time);
      if (p.def.model === 'snowball' && w.frame % 5 === 0 && dt > 0) this.vfx.spawn('snow_puff', { x: p.x, y: p.y, dir: -Math.sign(p.vx || 1), scale: 0.25 * s });
    }
    for (const [uid, q] of this.projs) if (!live.has(uid)) { q.m.object.removeFromParent(); q.m.dispose?.(); this.projs.delete(uid); }
    for (const [uid, l] of this.beams) if (!live.has(uid)) { l.stop(); this.beams.delete(uid); }
  }

  private tidy = 1;
  private snow(w: World, dt: number) {
    // after the fight the heaps sink into the floor: nothing may stand in front of the winner
    this.tidy = (w.phase === 'ko' || w.phase === 'over') && w.phaseT > 60 ? Math.max(0, this.tidy - dt * 2) : 1;
    const live = new Set<number>();
    if (this.inCine) { for (const v of this.piles.values()) v.mesh.visible = v.fly.visible = false; return; }
    for (const p of w.piles) {
      live.add(p.uid); const v = this.piles.get(p.uid); if (!v) continue;
      const k = Math.min(1, p.t / SNOW.fly), end = Math.max(0, Math.min(1, (SNOW.life - p.m) / 90)), r = 0.15 + Math.sqrt(p.amt) * 0.0082, [kx, ky] = PILE_SHAPE[v.kind];
      v.r += (r - v.r) * Math.min(1, dt * 10);
      const grow = k < 1 ? 0 : Math.min(1, (p.t - SNOW.fly + 2) / 7), pop = k < 1 ? 0 : 1 + Math.sin(Math.min(1, (p.t - SNOW.fly) / 10) * Math.PI) * 0.25;
      const blink = (end < 1 && p.t % 12 < 5 ? 0.82 : 1) * this.tidy;
      v.mesh.visible = grow > 0 && this.tidy > 0.01; v.mesh.position.set(p.x, 0, 0.1); v.mesh.scale.set(v.r * grow * end * blink * 1.25 * kx, v.r * grow * end * pop * 0.9 * ky * (1 - Math.max(0, w.thaw - 0.4) * 0.4), v.r * grow * end * blink * kx);
      v.fly.visible = k < 1; if (k < 1) { v.fly.position.set(v.fromX + (p.x - v.fromX) * k, v.fromY + (0.1 - v.fromY) * k + 4 * 0.75 * k * (1 - k), 0.1); v.fly.rotation.z -= dt * 12; v.fly.scale.setScalar(v.r * 0.42); }
    }
    for (const [uid, v] of this.piles) if (!live.has(uid)) { v.mesh.removeFromParent(); v.fly.removeFromParent(); this.piles.delete(uid); }
  }
  private addPile(e: Extract<GameEvent, { e: 'pile' }>, owner: 0 | 1, kind: SnowKind = 'snow') {
    if (this.piles.has(e.uid)) { const v = this.piles.get(e.uid)!; v.mesh.scale.multiplyScalar(1.2); return; }
    const mat = this.climate.pileMat(kind, owner, this.pileMat[owner]);
    const mesh = new THREE.Mesh(this.climate.geo(kind, this.pileGeo), mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.rotation.y = e.uid * 1.7; mesh.visible = false; this.climate.decorate(kind, mesh);
    const fly = new THREE.Mesh(chunk, kind === 'yellow' ? this.pileMat[owner] : mat); fly.castShadow = true;
    this.scene.add(mesh, fly); this.piles.set(e.uid, { mesh, fly, x: e.x, fromX: e.fromX, fromY: e.fromY, r: 0.1, kind });
  }

  private hazards(w: World, time: number) {
    const live = new Set<number>();
    for (const m of this.haz.values()) m.visible = !this.inCine;
    for (const h of w.haz) {
      live.add(h.uid); let m = this.haz.get(h.uid);
      // a stolen nose lies on the floor and turns, waiting to be fetched
      if (!m && h.kind === 'nose') { m = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff7a1e, roughness: 0.55, emissive: 0x803000, emissiveIntensity: 0.4 })); m.castShadow = true; this.haz.set(h.uid, m); this.scene.add(m); }
      if (h.kind === 'nose') { m!.position.set(h.x, 0.08 + Math.abs(Math.sin(time * 4)) * 0.08, 0.3); m!.rotation.y = time * 2.5; m!.visible = !this.inCine && h.t <= h.life; continue; }
      if (!m) {
        const c = { salt: 0xffffff, fire: 0xff7a1e, glue: 0xe9d36a, oil: 0x120f18, brine: 0xdfeaf2, puddle: 0xf4dc6a, nose: 0xff8a1e }[h.kind];
        m = new THREE.Mesh(new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c, roughness: h.kind === 'salt' ? 1 : 0.12, transparent: true, opacity: 0.85, emissive: h.kind === 'fire' ? 0xff4a08 : h.kind === 'salt' ? 0x8899aa : 0, emissiveIntensity: h.kind === 'fire' ? 2 : 0.3, depthWrite: false }));
        m.receiveShadow = true; this.haz.set(h.uid, m); this.scene.add(m);
      }
      const g = Math.min(1, h.t / 8) * Math.min(1, (h.life - h.t) / 40);
      m.position.set(h.x, 0.015, 0.05); m.scale.set(h.w * g, 1, h.w * 0.55 * g);
      if (h.kind === 'fire' && w.frame % 4 === 0) this.vfx.spawn('hit_fire', { x: h.x + Math.sin(time * 37) * h.w * 0.7, y: 0.15, dir: 1, angle: 1.5, scale: 0.4 });
    }
    for (const [uid, m] of this.haz) if (!live.has(uid)) { free(m); this.haz.delete(uid); }
  }

  private loop(id: string, kind: LoopKind, on: boolean, x = 0, y = 0, dir = 1, s = 1) {
    let l = this.loops[id];
    if (!on) { if (l) { l.stop(); delete this.loops[id]; } return; }
    if (!l) l = this.loops[id] = this.vfx.loop(kind);
    l.set(x, y, dir, s);
  }
  /** how many people watch: the freezer, the shop and the cellar have none */
  private static readonly PEOPLE: Partial<Record<StageId, number>> = { yard: 0.4, market: 1, factory: 0.6, summit: 0.75, suburb: 0.35, ski: 0.7, glacier: 0.5, easter: 0.95, skihall: 0.6, depot: 0.4 };
  private mood = 0; private dull = 0; private cheerAt = 0;
  private audience(w: World, dt: number, real: number): void {
    const n = FightScene.PEOPLE[this.opts.stage] ?? 0; if (!n || dt <= 0) return;
    this.mood *= Math.exp(-real * 0.8);
    audio.loop('crowd', 'crowd_loop', n * (this.inCine ? 0.15 : 0.3 + 0.7 * this.mood), 1 + 0.06 * this.mood);
    // nobody paid to see two snowmen look at each other
    if (w.phase !== 'fight' || this.inCine || w.f.some((f) => f.combo > 0 || f.hitstop > 0 || f.state === 'attack' || f.state === 'down')) this.dull = 0;
    else if ((this.dull += dt) > 6.5) { this.dull = -4; this.crowdSays('crowd_boo', 0.75, 0.2); }
  }
  /** the mood also sets how loud the murmur is for the next seconds */
  private crowdSays(name: 'crowd_cheer' | 'crowd_gasp' | 'crowd_boo' | 'crowd_laugh', gain: number, mood: number, delay = 0): void {
    const n = FightScene.PEOPLE[this.opts.stage] ?? 0, now = performance.now(); if (!n) return;
    this.mood = Math.max(this.mood, mood); if (gain < 0.8 && now - this.cheerAt < 1400) return;
    this.cheerAt = now; audio.sfx(name, { gain: gain * (0.45 + 0.55 * n), delay });
  }
  /** whoever stands around for too long falls asleep */
  private bored = [0, 0];
  private naps(w: World, dt: number): void {
    for (const f of w.f) {
      const i = f.id; if (f.state !== 'idle' || w.phase !== 'fight' || this.inCine) { this.bored[i] = Math.min(0, this.bored[i]); continue; }
      const before = this.bored[i], now = (this.bored[i] += dt); if (now < 9) continue;
      const k = Math.floor((now - 9) / 2.4), v = this.views[i];
      if (k !== Math.floor((before - 9) / 2.4) || before < 9) { audio.sfx('snore', { x: f.x, gain: 0.55 }); this.vfx.word(['Z', 'Z z', 'Z z z'][k] ?? 'Z', { x: v.headPos.x + f.facing * 0.25, y: v.headPos.y + 0.35, z: 0.4, dir: f.facing, scale: 0.6 + k * 0.1 }); }
      if (k >= 2) this.bored[i] = -25;
    }
  }
  private lastX = [0, 0];
  private auras(w: World, dt: number) {
    for (const f of w.f) {
      const i = f.id, v = this.views[i], alive = f.hp > 0 && w.phase !== 'over', d = this.views[i].def;
      const mid = f.y + 1, mv0 = f.state === 'attack' ? d.moves[f.slot!] : undefined;
      if (d.boss === 'sun') (v.body.root.userData as { setGreen?(n: number): void }).setGreen?.(f.g1 > 0 && alive ? 1 : 0);
      // the rocket on the back burns as long as it pushes
      const jet = f.state === 'attack' && !!f.slot && d.loadout.back === 'rocket' && !!mv0 && mv0.id.startsWith('k.rocket') && f.mt >= mv0.first - 3 && f.mt <= mv0.last && v.nozzle.lengthSq() > 0;
      this.loop(`jet${i}`, 'rocket_trail', jet, v.nozzle.x, v.nozzle.y, f.facing, 1);
      this.loop(`rage${i}`, 'rage_aura', alive && f.hp < d.maxHp * 0.25 && f.state !== 'cine', f.x, mid, f.facing, 0.8);
      this.loop(`parry${i}`, 'parry_shield', f.state === 'parry' || f.state === 'parryhit', f.x + f.facing * 0.5, mid + 0.1, f.facing, 1);
      this.loop(`steam${i}`, 'burnout_steam', f.burnout > 0 && alive, f.x, f.y + 1.7, f.facing, 1);
      this.loop(`dizzy${i}`, 'dizzy', f.state === 'dizzy', v.headPos.x, v.headPos.y + 0.3, f.facing, 1);
      const mv = mv0;
      this.loop(`ex${i}`, 'ex_aura', !!mv && f.overdrive && f.mt <= mv.last + 4, f.x, mid, f.facing, 1);
      this.loop(`imp${i}`, 'impact_aura', !!mv && (f.slot === 'impact' || f.slot === 'reversal') && f.mt <= mv.last, f.x, mid, f.facing, Math.min(1, f.mt / 14));
      this.loop(`flame${i}`, 'flame', !!mv && mv.id.startsWith('h.chili') && f.mt >= mv.first - 2 && f.mt <= mv.last, v.headPos.x + f.facing * 0.25, v.headPos.y - 0.02, f.facing, f.overdrive ? 1.4 : 1);
      const part = mv?.part === 'armL' ? 'armL' : mv?.part === 'armR' ? 'armR' : null;
      const saw = part && d.loadout[part] === 'chainsaw' && mv && f.mt >= mv.first - 6 && f.mt <= mv.last + 3;
      this.loop(`spark${i}`, 'sparks', !!saw && f.contact > 0 && f.hitstop > 0, part === 'armL' ? v.tipL.x : v.tipR.x, part === 'armL' ? v.tipL.y : v.tipR.y, f.facing, 1);
      const went = Math.abs(f.x - this.lastX[i]); this.lastX[i] = f.x; if (dt <= 0) continue;
      audio.loop(`track${i}`, 'tracks_loop', d.loadout.base === 'tracks' && f.y <= 0.02 && went > 0.004 && f.state !== 'cine' ? Math.min(0.7, 0.25 + went * 5) : 0, 0.9 + Math.min(0.5, went * 5));
      audio.loop(`saw${i}`, 'saw_idle', d.loadout.armL === 'chainsaw' || d.loadout.armR === 'chainsaw' ? (saw ? 0.85 : 0.1) : 0, saw ? 1.35 : 1);
      audio.loop(`roll${i}`, 'roll_loop', f.state === 'attack' && f.slot === 'rage1' && f.mt > 7 && f.mt < 44 ? 1 : 0, 1);
    }
  }

  // ---------------------------------------------------------------------------------------------- events

  private voice(i: 0 | 1, line: Parameters<typeof audio.voice>[1], x: number, force = false, time = performance.now()) {
    if (!force && time - this.voiceAt[i] < 260) return; this.voiceAt[i] = time;
    audio.voice(this.voices[i], line, { x, gain: force ? 1 : 0.85 });
  }

  event(e: GameEvent, w: World): void {
    const C = this.camera, V = this.vfx;
    if (e.e === 'snow') { this.climate.event(e, w); if (e.what === 'avalanche') { C.shake(0.6); this.flash(0.3); } return; }
    switch (e.e) {
      case 'hit': {
        const v = this.views[e.who], vic = w.f[e.who], s = 0.7 + e.str * 0.17 + (e.counter ? 0.2 : 0);
        v.hit(e, vic);
        V.spawn(e.fx, { x: e.x, y: e.y, z: 0.35, dir: e.dir, angle: e.launch ? 0.9 : 0, scale: s });
        V.spawn('snow_burst', { x: e.x, y: e.y, z: 0.2, dir: e.dir, angle: e.launch ? 0.8 : 0.15, scale: 0.45 + Math.min(1.1, e.dmg / 1100) });
        // above the head: the face of the one who was hit is the best part
        if (e.word) this.shout(e.word, v.headPos.x + e.dir * 0.12, Math.max(e.y + 0.45, v.headPos.y + v.body.dims.headR * v.scale + 0.3), 0.6, 0.74 + e.str * 0.11, e.dir);
        // he never lets go of money, except like this
        if (e.word === 'JACKPOT!' || (v.def.boss === 'ruprecht' && e.str >= 3)) { V.spawn('coins', { x: e.x, y: e.y, z: 0.4, dir: e.dir, scale: e.counter ? 1.5 : 1 }); audio.sfx('ui_coal', { x: e.x, gain: 0.7 }); }
        if (e.counter) { V.spawn(e.counter === 2 ? 'punish' : 'counter', { x: e.x, y: e.y, z: 0.4, dir: e.dir, scale: 1 }); audio.sfx(e.counter === 2 ? 'punish' : 'counter', { x: e.x }); }
        audio.sfx(e.sfx, { x: e.x }); if (e.sfx.startsWith('hit_') && e.str >= 3) audio.sfx('hit_heavy', { x: e.x, gain: 0.5, pitch: 0.94 });
        audio.sfx('snow_chunk', { x: e.x, gain: 0.25 + e.str * 0.14, pitch: 1.25 - e.str * 0.08 });
        this.voice(e.who, e.str >= 3 ? 'hurt_heavy' : 'hurt_light', e.x);
        C.shake([0, 0.16, 0.26, 0.42, 0.55][e.str] + (e.counter === 2 ? 0.2 : e.counter ? 0.1 : 0), e.dir, e.launch ? 1 : 0);
        if (e.str >= 3) { C.zoom(0.35 + (e.counter === 2 ? 0.5 : 0)); this.center(e.x, e.y); this.chroma = Math.max(this.chroma, 0.012 + e.str * 0.004 + (e.counter ? 0.012 : 0)); this.stage.react(e.str >= 4 || e.counter === 2 ? 'heavy' : 'light', e.x); }
        if (e.counter === 2) { this.radial = 0.1; this.flashT = 0.6; C.tilt(e.dir * -1.6); this.crowdSays('crowd_gasp', 0.5, 0.6); } else this.mood = Math.max(this.mood, Math.min(0.7, 0.12 * e.combo));
        break;
      }
      case 'block': V.spawn(e.str >= 3 ? 'block_heavy' : 'block', { x: e.x, y: e.y, z: 0.35, dir: e.dir, scale: 0.75 + e.str * 0.12 }); audio.sfx(e.str >= 3 ? 'block_heavy' : 'block_light', { x: e.x }); C.shake(0.06 + e.str * 0.05, e.dir); if (e.chip > 20) V.spawn('snow_burst', { x: e.x, y: e.y, dir: e.dir, scale: 0.35 }); break;
      case 'armor': V.spawn('armor', { x: e.x, y: e.y, z: 0.35, dir: e.dir, scale: 1 }); audio.sfx('armor', { x: e.x }); C.shake(0.3, e.dir); this.views[e.who].flashNow(0x62d8ff, 0.9); break;
      case 'parry':
        V.spawn(e.perfect ? 'perfect_parry' : 'parry', { x: e.x, y: e.y, z: 0.4, dir: e.dir, scale: e.perfect ? 1.3 : 0.9 }); audio.sfx(e.perfect ? 'perfect_parry' : 'parry', { x: e.x });
        if (e.perfect) { this.center(e.x, e.y); this.radial = 0.14; this.chroma = 0.03; this.flashT = 0.8; C.zoom(1.1); this.darkWant = 0.7; this.impactFrames(3, 0x0b2a4a); audio.duck(0.3, 0.6); this.stage.react('perfect', e.x); setTimeout(() => { if (this.darkWant === 0.7) this.darkWant = 0; }, 620); } else C.shake(0.12, -e.dir);
        break;
      case 'state': {
        const s = STATE_FX[e.s]; if (!s) break;
        const pow = e.s === 'down' && e.v ? 1.25 : 1;
        if (s.vfx) V.spawn(s.vfx, { x: e.x, y: e.s === 'wall' ? e.y : e.y, z: 0.15, dir: e.s === 'dashB' ? -w.f[e.who].facing : w.f[e.who].facing, scale: (s.scale ?? 1) * pow });
        if (s.sfx) audio.sfx(s.sfx, { x: e.x, gain: e.s === 'land' ? 0.7 : 1 });
        if (e.s === 'down' || e.s === 'slam' || e.s === 'bounce') C.shake(e.s === 'down' ? 0.22 * pow : 0.42, 0, -1);
        if (e.s === 'wall') { C.shake(0.6, Math.sign(e.x)); C.zoom(0.4); this.stage.react('heavy', e.x); }
        if (e.s === 'guardbreak') { C.shake(0.6); C.zoom(0.7); this.shout('CRACK!', e.x, 1.8, 0.6, 1.1); }
        if (e.s === 'burnout') { C.shake(0.35); audio.announce('meltdown'); }
        if (e.s === 'rage') { this.views[e.who].flashNow(0xff5a1f, 1); this.shout('RAGE!', e.x, e.y + 1.1, 0.5, 0.9); }
        if (e.s === 'revive') { C.zoom(1); this.flashT = 1; }
        break;
      }
      case 'cue': {
        const c = e.cue;
        if (c.sfx) audio.sfx(c.sfx, { x: e.x }); if (c.vfx) V.spawn(c.vfx, { x: e.x, y: e.y, z: 0.2, dir: e.dir, scale: c.scale ?? 1, angle: c.angle });
        if (c.voice && (c.voice !== 'effort_light' || Math.random() < 0.45) && (c.voice !== 'effort_heavy' || Math.random() < 0.8)) this.voice(e.who, c.voice, e.x, c.voice === 'super' || c.voice === 'taunt');
        if (c.word) this.shout(c.word, e.x, e.y + 0.5, 0.5, 1, e.dir);
        break;
      }
      case 'flash': {
        const f = w.f[e.who], v = this.views[e.who];
        this.darkWant = 0.95; audio.sfx('super_flash'); audio.duck(0.25, 1.1); V.spawn('super_flash', { x: v.headPos.x, y: v.headPos.y, z: 0.4, dir: f.facing, scale: e.level === 3 ? 1.6 : 1.1 });
        this.voice(e.who, 'super', f.x, true);
        if (e.level === 3) { const id = v.def.moves.rage3?.hits[0]?.cine; if (id) this.director.prepare(w, e.who, id); }
        C.look({ x: f.x + f.facing * 0.25, y: f.y + 1.28, dist: e.level === 3 ? 2.1 : 2.9, yaw: f.facing * (e.level === 3 ? 28 : 14), pitch: -4, roll: f.facing * -4 }, 16);
        const n = e.level === 3 ? 900 : 660; setTimeout(() => { this.darkWant = e.level === 3 ? 0.4 : 0; C.look(null, 14); setTimeout(() => { if (!this.inCine) this.darkWant = 0; }, 500); }, n);
        break;
      }
      case 'pile': { const p = w.piles.find((q) => q.uid === e.uid); this.addPile(e, p?.owner ?? 0, p?.kind); break; }
      case 'pickup': V.spawn('snow_pickup', { x: e.x, y: 0.4, z: 0.2, dir: w.f[e.who].facing, scale: 0.8 + e.amt / 1500 }); audio.sfx('snow_pickup', { x: e.x }); this.views[e.who].heal(Math.min(1, e.amt / 1200)); break;
      case 'proj': {
        if (e.what === 'spawn') {
          const v = this.views[e.by], m = e.id === 'carrot' ? v.muzzle : e.id === 'elf' || e.id === 'mortar' ? v.nozzle : null;
          if (m && m.lengthSq() > 0) V.spawn('muzzle', { x: m.x, y: m.y, z: 0.35, dir: w.f[e.by].facing, angle: e.id === 'carrot' ? 0 : 1.1, scale: e.id === 'carrot' ? 0.9 : 1.3 });
          break;
        }
        const big = (e.blast ?? 0) > 0.9;
        if (e.what === 'reflect') { V.spawn('armor', { x: e.x, y: e.y, z: 0.3, dir: w.f[e.by].facing, scale: 1 }); audio.sfx('hit_bat', { x: e.x }); C.shake(0.25); break; }
        if (e.what === 'clash') { V.spawn('snowball_hit', { x: e.x, y: e.y, z: 0.2, dir: 1, scale: 1 }); audio.sfx('snowball_hit', { x: e.x }); break; }
        if (e.blast) { const fire = e.id === 'mortar'; V.spawn(fire ? 'firework' : 'explosion', { x: e.x, y: Math.max(0.3, e.y), z: 0.2, dir: 1, scale: big ? 1.3 : 0.9 }); audio.sfx(fire ? 'firework_burst' : 'explosion', { x: e.x }); C.shake(big ? 0.6 : 0.3); }
        else if (e.id.startsWith('snowball') || e.id === 'elfball') { V.spawn('snowball_hit', { x: e.x, y: e.y, z: 0.2, dir: 1, scale: 0.9 }); if (!e.hit) audio.sfx('snowball_hit', { x: e.x, gain: 0.6 }); }
        else if (e.id !== 'laser' && e.id !== 'carrot') V.spawn('snow_puff', { x: e.x, y: e.y, dir: 1, scale: 0.6 });
        break;
      }
      case 'phase': if (e.p === 'fight') this.stage.react('round', 0); break;
      case 'ko': {
        const l = e.who >= 0 ? w.f[e.who as 0 | 1] : null; this.stage.react('ko', l?.x ?? 0); this.crowdSays(e.by === 'time' ? 'crowd_boo' : 'crowd_cheer', 1, 1, e.by === 'time' ? 1.2 : 0.7);
        if (l && e.by === 'ko') { const v = this.views[l.id]; V.spawn('ko', { x: l.x, y: l.y + 1, z: -0.45, dir: -l.facing, scale: 1.4 }); V.spawn('snow_burst', { x: l.x, y: l.y + 1, z: 0.2, dir: -l.facing, scale: 2.2 }); v.flashNow(0xffffff, 1); this.voice(l.id, 'ko', l.x, true); audio.sfx('ko_boom', { gain: 0.8 }); C.shake(0.95, -l.facing, 0.5); C.zoom(1.5); this.center(l.x, 1.1); this.radial = 0.22; this.chroma = 0.05; this.impactFrames(7); }
        break;
      }
      case 'melt': V.spawn('melt', { x: e.x, y: e.y, z: 0.2, dir: 1, scale: 0.5 }); break;
      // whoever shows off while losing is funny, whoever does it while winning is not
      case 'taunt': { const f = w.f[e.who], o = w.f[1 - e.who]; this.stage.react('taunt', f.x); this.crowdSays(f.hp / this.views[e.who].def.maxHp > o.hp / this.views[1 - e.who].def.maxHp + 0.15 ? 'crowd_boo' : 'crowd_laugh', 0.7, 0.4, 0.25); break; }
      case 'combo': if (e.hits >= 5 || e.dmg > 2600) this.crowdSays('crowd_cheer', 0.6, 0.8); break;
      case 'cineHit': { const d = w.f[e.who], s = e.last ? 1.5 : 0.8; this.views[e.who].flashNow(0xffffff, 1); C.shake(e.last ? 0.9 : 0.4); this.chroma = e.last ? 0.04 : 0.02; if (e.last) { this.flashT = 1; this.impactFrames(6); this.stage.react('super', d.x); this.crowdSays('crowd_cheer', 0.85, 1, 0.5); } void s; break; }
      case 'trait': this.trait(e, w); break;
      default: break;
    }
  }
  /** systems of the roster that change how a fighter is drawn: Bernd eats while time stands still */
  private kitOv: [boolean, boolean] = [false, false];
  private kitPoses(w: World): void {
    for (const f of w.f) {
      const i = f.id, v = this.views[i], d = v.def;
      const lunch = d.kit === 'bernd' && w.freeze > 0 && w.freezeBy === i && f.state === 'attack' && d.moves[f.slot!]?.script === 'lunch' && !w.cine;
      // the lag switch: he flickers away and comes back somewhere else
      const mv = f.state === 'attack' && f.slot ? d.moves[f.slot] : undefined, lag = mv?.script === 'lag' && f.mt >= 3 && f.mt <= LAG.at + 3;
      if (lunch) { v.override = { clip: 'special.lunch', t: Math.min(1, 1 - w.freeze / LUNCH.freeze) }; this.kitOv[i] = true; }
      else if (lag) { v.override = { visible: w.frame % 4 === 0 }; this.kitOv[i] = true; }
      else if (this.kitOv[i]) { v.override = null; this.kitOv[i] = false; }
      // a pool of glue under whoever is glued to the floor
      const glued = ((d.kit === 'klaus' && f.k1 === 1) || f.stuck > 0) && !this.inCine && f.hp > 0;
      let pool = this.pools[i];
      if (glued && !pool) { pool = this.pools[i] = new THREE.Mesh(new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf0d660, roughness: 0.1, transparent: true, opacity: 0.9, depthWrite: false })); this.scene.add(pool); }
      // Harald wrapped in gold foil
      const wrapped = d.kit === 'bunny' && f.k3 > 0 && !this.inCine && f.hp > 0;
      let foil = this.foils[i];
      if (wrapped && !foil) { foil = this.foils[i] = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: 1, roughness: 0.28, transparent: true, opacity: 0.42, flatShading: true, depthWrite: false })); this.scene.add(foil); }
      if (foil) { foil.visible = wrapped; const k = 1 + 0.03 * Math.sin(w.frame * 0.3); foil.position.set(v.group.position.x || f.x, 0.95 + f.y, 0.02); foil.scale.set(0.62 * k, 1.05 * k, 0.55 * k); foil.rotation.y = w.frame * 0.02; }
      if (pool) { pool.visible = glued; pool.position.set(f.x, 0.018, 0.05); const k = 0.62 + 0.04 * Math.sin(w.frame * 0.1 + i); pool.scale.set(k, 1, k * 0.5); }
    }
  }
  private pools: (THREE.Mesh | null)[] = [null, null];
  private foils: (THREE.Mesh | null)[] = [null, null];
  private sips = 0;
  /** what the gimmicks of the opponents look and sound like */
  private trait(e: Extract<GameEvent, { e: 'trait' }>, w: World): void {
    const f = w.f[e.who], v = this.views[e.who], V = this.vfx, x = f.x, up = v.headPos.y || 1.7, n = e.v ?? 0;
    const data = v.body.root.userData as { setPhase?(n: number): void; setDrunk?(n: number): void };
    // most of these come with a speech bubble above the head: the word stands in front of the belly
    const over = (word: string, s = 0.9) => this.shout(word, x, up * 0.42, 0.75, s);
    switch (e.id) {
      case 'phase':
        data.setPhase?.(n); v.flashNow(0xff7a1e, 1); this.camera.shake(0.8); this.camera.zoom(1.2); this.flashT = 0.8; this.center(x, 1.1); this.radial = 0.2; this.darkWant = 0.6; setTimeout(() => { if (this.darkWant === 0.6) this.darkWant = 0; }, 700);
        V.spawn('rage_on', { x, y: 1, z: 0.3, dir: f.facing, scale: 1.6 }); audio.sfx('rage_on', { x }); audio.sfx(v.def.boss === 'sun' ? 'sun_flare' : 'sleigh_bells', { x }); this.voice(e.who, 'super', x, true); this.stage.react('super', x); break;
      case 'drink': data.setDrunk?.(Math.min(1, ++this.sips * 0.34)); V.spawn('splash_wine', { x: x + f.facing * 0.3, y: up, z: 0.3, dir: f.facing, scale: 0.8 }); audio.sfx('gulp', { x }); setTimeout(() => { V.spawn('burp', { x: v.headPos.x + f.facing * 0.3, y: v.headPos.y, z: 0.3, dir: f.facing, scale: 1 }); audio.sfx('burp', { x }); }, 520); break;
      case 'stagger': v.tilt = (f.pushD > 0 ? 1 : -1) * 15; if (Math.random() < 0.3) audio.sfx('burp', { x, gain: 0.5 }); break;
      case 'glitch': this.glitch = 1; V.spawn('glitch', { x: n, y: 1, z: 0.3, dir: 1, scale: 1 }); V.spawn('glitch', { x, y: 1, z: 0.3, dir: 1, scale: 1 }); audio.sfx('glitch', { x }); break;
      case 'lag': this.glitch = 0.7; over('LAG…'); audio.sfx('modem', { x, gain: 0.7 }); break;
      case 'lag_end': this.glitch = 0.9; V.spawn('teleport', { x: n, y: 1, z: 0.2, dir: 1, scale: 1 }); V.spawn('teleport', { x, y: 1, z: 0.2, dir: 1, scale: 1 }); audio.sfx('glitch', { x }); break;
      case 'burrow': V.spawn('snow_land', { x, y: 0, z: 0.2, dir: 1, scale: 1.4 }); V.spawn('snow_burst', { x, y: 0.3, z: 0.2, dir: 1, angle: 1.5, scale: 1.2 }); break;
      case 'market': V.spawn(n > 0 ? 'money_up' : 'money_down', { x, y: up + 0.2, z: 0.4, dir: 1, scale: 1 }); audio.sfx(n > 0 ? 'money_up' : 'money_down', { x }); over(`${n > 0 ? '+' : '−'}${Math.abs((n / v.def.maxHp) * 100).toFixed(1)} %`, 0.8); break;
      case 'followers': v.grow = 1 + n * 0.018; V.spawn('hearts', { x, y: up, z: 0.4, dir: 1, scale: 0.8 }); V.spawn('flash_photo', { x: x + f.facing * 0.5, y: up, z: 0.4, dir: f.facing, scale: 0.7 }); audio.sfx('phone_ding', { x }); over(`+${n}k`, 0.7); break;
      case 'manager': audio.sfx('printer', { x }); break;
      // the summit likes it
      case 'greenwash': V.spawn('greenwash', { x, y: 1.15, z: 0.35, dir: f.facing, scale: 1 }); audio.sfx('stamp', { x }); audio.sfx('glue_stretch', { x, gain: 0.7 }); over('CO₂ NEUTRAL*'); this.crowdSays('crowd_cheer', 0.7, 1); break;
      case 'greenwash_off': V.spawn('greenwash', { x, y: 1.15, z: 0.35, dir: -f.facing, scale: n ? 1 : 0.6 }); audio.sfx(n ? 'record_scratch' : 'nose_pop', { x, gain: 0.8 }); over('*BY 2085', 0.75); break;
      case 'bite': audio.sfx('bite', { x }); V.spawn('heal', { x, y: 1.2, z: 0.3, dir: 1, scale: 0.6 }); break;
      case 'lunch': audio.sfx('whistle', { x }); break;
      case 'lunch_interrupted': V.spawn('scream', { x: v.headPos.x, y: up, z: 0.4, dir: f.facing, scale: 1 }); audio.sfx('scream', { x }); this.camera.shake(0.4); break;
      case 'ragequit': V.spawn('scream', { x: v.headPos.x, y: up, z: 0.4, dir: f.facing, scale: 1.2 }); audio.sfx('scream', { x }); this.camera.shake(0.5); over('RAGE QUIT'); break;
      case 'elfhelper': audio.sfx('elf_launch', { x, gain: 0.6 }); break;
      case 'zap': V.spawn('hit_electric', { x, y: 1, z: 0.35, dir: 1, scale: 0.8 }); audio.sfx('tesla_zap', { x, gain: 0.7 }); break;
      // ---- the systems of the playable roster (src/sim/kits.ts)
      case 'kit_lunch': audio.sfx('whistle', { x }); setTimeout(() => audio.sfx('bite', { x }), 500); setTimeout(() => audio.sfx('bite', { x }), 1500); setTimeout(() => audio.sfx('burp', { x }), 2700);
        over(t(tr('LUNCH BREAK', 'MITTAGSPAUSE')), 1); V.spawn('heal', { x, y: 1.2, z: 0.3, dir: 1, scale: 1 }); this.darkWant = 0.35; setTimeout(() => { if (this.darkWant === 0.35) this.darkWant = 0; }, 2900); break;
      case 'kit_ruined': V.spawn('scream', { x: v.headPos.x, y: up, z: 0.4, dir: f.facing, scale: 1 }); audio.sfx('scream', { x }); over(t(tr('MY SANDWICH!', 'MEIN BROT!')), 0.8); break;
      case 'kit_filed': audio.sfx('stamp', { x }); V.spawn('stamp', { x: x + f.facing * 0.5, y: 1.1, z: 0.4, dir: f.facing, scale: 0.8 }); break;
      case 'kit_resubmit': audio.sfx('printer', { x }); break;
      case 'kit_glued': audio.sfx('glue_stretch', { x }); over(t(tr('GLUED!', 'KLEBT!')), 0.8); V.spawn('snow_land', { x, y: 0, z: 0.2, dir: 1, scale: 0.8 }); break;
      case 'kit_loose': audio.sfx('salt_spray', { x }); over(t(tr('LOOSE', 'LOSE')), 0.7); break;
      case 'kit_sitin': this.crowdSays('crowd_cheer', 0.8, 1); over(t(tr('SIT-IN!', 'SITZBLOCKADE!')), 1); break;
      case 'stuck': audio.sfx('glue_stretch', { x }); over(t(tr('STUCK!', 'KLEBT!')), 0.7); break;
      case 'kit_pump': V.spawn('money_up', { x, y: up + 0.2, z: 0.4, dir: 1, scale: 1 }); audio.sfx('money_up', { x }); over(`+${(n / 10).toFixed(0)} %`, 0.8); break;
      case 'kit_crash': V.spawn('money_down', { x, y: up + 0.2, z: 0.4, dir: 1, scale: 1.3 }); audio.sfx('money_down', { x }); audio.sfx('sad_trombone', { x, delay: 0.3 }); over(t(tr('MARKET CRASH', 'KURSSTURZ')), 1); break;
      case 'kit_follow': v.grow = 1 + (f.k1 ?? 0) * 0.012; V.spawn('hearts', { x, y: up, z: 0.4, dir: 1, scale: 0.8 }); audio.sfx('phone_ding', { x }); over(`+${n}k`, 0.7); break;
      case 'kit_unfollow': v.grow = 1 + n * 0.012; over(t(tr('UNFOLLOWED', 'ENTFOLGT')), 0.6); break;
      case 'kit_lag': this.glitch = 0.8; V.spawn('teleport', { x, y: 1, z: 0.3, dir: f.facing, scale: 1 }); V.spawn('glitch', { x, y: 1, z: 0.3, dir: 1, scale: 1 }); audio.sfx('modem', { x, gain: 0.7 }); over('LAG…', 0.7); break;
      case 'kit_plug': this.glitch = 1.2; this.camera.shake(0.4); V.spawn('hit_electric', { x, y: 1, z: 0.35, dir: 1, scale: 1.3 }); audio.sfx('tesla_zap', { x }); over(t(tr('PLUG PULLED', 'STECKER GEZOGEN')), 1); break;
      case 'kit_tilt': V.spawn('scream', { x: v.headPos.x, y: up, z: 0.4, dir: f.facing, scale: 0.8 }); audio.sfx('record_scratch', { x, gain: 0.6 }); over(`TILT${'!'.repeat(n)}`, 0.8); break;
      case 'kit_muted': audio.sfx('stamp', { x }); over(t(tr('MUTED', 'STUMMGESCHALTET')), 1); break;
      case 'kit_season': if (n > 0) { V.spawn('confetti', { x, y: up, z: 0.4, dir: 1, scale: 0.6 }); over(t(tr(`SEASON ${n}`, `SAISON ${n}`)), 0.6); } break;
      case 'kit_nose': audio.sfx('nose_pop', { x }); this.crowdSays('crowd_laugh', 0.7, 1); break;
      case 'kit_foil': V.spawn('coins', { x, y: 1, z: 0.4, dir: 1, scale: 1 }); audio.sfx('cash_register', { x }); over(t(tr('GOLD FOIL', 'GOLDFOLIE')), 0.8); break;
      case 'kit_foil_hit': V.spawn('coins', { x, y: 1.1, z: 0.4, dir: 1, scale: 0.6 }); break;
      case 'kit_foil_off': audio.sfx('gift_open', { x }); break;
      case 'kit_dud': audio.sfx('bite', { x }); over(t(tr('CHOCOLATE', 'SCHOKOLADE')), 0.6); break;
      case 'nose_back': audio.sfx('nose_pop', { x }); over(t(tr('NOSE BACK', 'NASE WIEDER DA')), 0.6); break;
      case 'kit_manager': audio.sfx('phone_ding', { x }); over(t(tr('MANAGER!', 'CHEF!')), 0.8); break;
      default: break;
    }
  }
  inCine = false;

  dispose(): void {
    this.director.dispose(); this.climate.dispose();
    this.director.end();
    for (const id of Object.keys(this.loops)) this.loops[id]?.stop();
    this.loops = {}; for (const l of this.beams.values()) l.stop(); this.beams.clear();
    for (const q of this.projs.values()) { q.m.object.removeFromParent(); q.m.dispose?.(); } this.projs.clear();
    for (const v of this.piles.values()) { v.mesh.removeFromParent(); v.fly.removeFromParent(); } this.piles.clear();
    for (const m of this.haz.values()) free(m); this.haz.clear();
    for (const p of [...this.pools, ...this.foils]) if (p) free(p); this.pools = [null, null]; this.foils = [null, null];
    // what the scene made for itself: the models built to warm the shaders, the heaps
    this.spare?.removeFromParent(); this.spare = null; for (const m of this.spareModels) m.dispose?.(); this.spareModels = [];
    this.pileGeo.dispose(); for (const m of [...this.pileMat, ...this.lateMats]) m.dispose();
    this.views?.forEach((v) => v.dispose()); this.vfx.clear(); (this.vfx as VfxSystem & { dispose?(): void }).dispose?.(); this.darkWant = this.dark = 0;
    if (this.stage) { this.stage.group.removeFromParent(); this.stage.key.target.removeFromParent(); this.stage.dispose(); }
    const fx = this.pipeline.fx; fx.flash = fx.impact = fx.chroma = fx.radial = fx.heat = fx.glitch = 0; audio.stopLoops();
  }
}

/** props that stand or march: never spun, never tilted */
const UPRIGHT = new Set<string>(['fan', 'buddy', 'manager', 'ringlight', 'banner', 'carpet']);
const v3 = new THREE.Vector3();
function lumpy(g: THREE.BufferGeometry, amp: number, seed: number): THREE.BufferGeometry {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 5.1 + seed) * Math.sin(z * 4.3 + seed * 2) + Math.sin(x * 11 + z * 9 + seed) * 0.4; const k = 1 + n * amp; p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
const heap = () => { const g = new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.62, 1); return lumpy(g, 0.12, 3); };
const chunk = lumpy(new THREE.IcosahedronGeometry(1, 2), 0.14, 8);
/** a mesh of its own (geometry and material made for it alone) leaves the scene and the graphics card */
function free(m: THREE.Mesh): void { m.removeFromParent(); m.geometry.dispose(); for (const x of [m.material].flat()) x.dispose(); }
/** weapons have their origin at the grip: centre them so that they spin around the middle */
function wrap(o: THREE.Object3D): THREE.Group { const g = new THREE.Group(); o.position.y = -0.35; g.add(o); return g; }
export type { Fighter };
