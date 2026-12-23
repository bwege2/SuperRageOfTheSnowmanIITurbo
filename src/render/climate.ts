// What thaw, snow types, weather and Critical Mass look like in a fight (milestone M3). Reads the simulation, draws:
// the floor thaws (StageModel.setThaw), the grass patches and the sun hole of the simulation go into the floor shader,
// Föhn and sleet are particles in front of the stage, the sun hole is a shaft of light, buried fighters sit in a mound.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { StageModel, VfxSystem } from '../assets/contracts.ts';
import { PAL } from '../assets/mat.ts';
import { THAW_SIM, Weather } from '../assets/stages/thaw.ts';
import { audio } from '../audio/engine.ts';
import { t, tr } from '../game/lang.ts';
import { bareWidth, patches, SUNHOLE } from '../sim/thaw.ts';
import type { GameEvent, SnowKind, World } from '../sim/types.ts';

/** shape of a pile per kind: width and height factors */
export const PILE_SHAPE: Record<SnowKind, [number, number]> = { snow: [1, 1], powder: [1.2, 0.6], pack: [0.95, 1.05], fake: [1.05, 0.85], yellow: [1, 1] };
const YUCK = [tr('YUCK!', 'IGITT!'), tr('NOT LEMON!', 'KEIN ZITRONENEIS!'), tr('BLEAH!', 'BÄH!'), tr('WHO DID THIS?', 'WER WAR DAS?')];
const SLUSH = new THREE.Color(0x9aa2ae);

export class ClimateView {
  private scene: THREE.Scene; private vfx: VfxSystem;
  private foehn: Weather | null = null; private sleet: Weather | null = null;
  private shaft: THREE.Group | null = null; private shaftMat: THREE.MeshBasicMaterial[] = [];
  private mounds: THREE.Mesh[] = []; private moundMat: THREE.MeshStandardMaterial;
  private shower = 0; private made: string | null = null; private bare = [0, 0, 0, 0];
  /** pile materials per kind and owner, and their colours when fresh */
  private mats = new Map<string, { m: THREE.MeshStandardMaterial; c: THREE.Color }>();
  readonly yellowGeo: THREE.BufferGeometry; private packGeo: THREE.BufferGeometry; private fakeGeo: THREE.BufferGeometry;
  /** twinkling glitter on powder */
  private glitter: THREE.PointsMaterial; private glitterGeo: THREE.BufferGeometry;
  constructor(scene: THREE.Scene, vfx: VfxSystem, heap: THREE.BufferGeometry) {
    this.scene = scene; this.vfx = vfx;
    this.moundMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.95, emissive: 0x9fb8e0, emissiveIntensity: 0.12 });
    // yellow snow: a white heap with a yellow top
    const g = heap.clone(), pos = g.attributes.position, col = new Float32Array(pos.count * 3), cw = new THREE.Color(0xf4f8ff), cy = new THREE.Color(0xf0c818), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = THREE.MathUtils.smoothstep(y + Math.sin(x * 9) * 0.05 + Math.cos(z * 7) * 0.05, 0.3, 0.5); c.copy(cw).lerp(cy, k); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.yellowGeo = g;
    // packing snow: a heap of ready-made snowballs
    const balls: THREE.BufferGeometry[] = [];
    for (const [x, y, z, r] of [[-0.42, 0.3, 0.12, 0.36], [0.4, 0.3, -0.1, 0.38], [0, 0.3, -0.38, 0.34], [0.05, 0.3, 0.42, 0.33], [0, 0.72, 0, 0.36]]) balls.push(new THREE.SphereGeometry(r, 16, 12).translate(x, y, z));
    this.packGeo = mergeGeometries(balls)!;
    // artificial snow: an unnaturally smooth dome
    this.fakeGeo = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.66, 1);
    const n = 18, gp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n) * 0.95, y = Math.sqrt(Math.max(0, 1 - r * r)) * 0.62 + 0.04; gp.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
    this.glitterGeo = new THREE.BufferGeometry(); this.glitterGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
    const c2 = document.createElement('canvas'); c2.width = c2.height = 32; const x2 = c2.getContext('2d')!, rg = x2.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, '#fff'); rg.addColorStop(0.25, 'rgba(220,240,255,.9)'); rg.addColorStop(1, 'rgba(200,230,255,0)'); x2.fillStyle = rg; x2.fillRect(0, 0, 32, 32);
    x2.fillStyle = '#fff'; x2.fillRect(15, 2, 2, 28); x2.fillRect(2, 15, 28, 2);
    this.glitter = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c2), size: 0.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff });
  }
  /** shape of a pile */
  geo(kind: SnowKind, heap: THREE.BufferGeometry): THREE.BufferGeometry { return kind === 'yellow' ? this.yellowGeo : kind === 'pack' ? this.packGeo : kind === 'fake' ? this.fakeGeo : heap; }
  /** the glitter alone, to build its shader before the fight */
  glitterPoints(): THREE.Points { const p = new THREE.Points(this.glitterGeo, this.glitter); p.frustumCulled = false; return p; }
  /** extras on a pile: glitter on powder */
  decorate(kind: SnowKind, mesh: THREE.Mesh): void { if (kind === 'powder') { const p = new THREE.Points(this.glitterGeo, this.glitter); p.frustumCulled = false; mesh.add(p); } }

  /** the material of a pile */
  pileMat(kind: SnowKind, owner: 0 | 1, base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
    if (kind === 'snow') return base;
    const key = `${kind}${owner}`; let e = this.mats.get(key);
    if (!e) {
      const tint = owner ? PAL.p2 : PAL.p1;
      const m = kind === 'powder' ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: new THREE.Color(tint).lerp(new THREE.Color(0xffffff), 0.5), emissiveIntensity: 0.22 })
        : kind === 'pack' ? new THREE.MeshStandardMaterial({ color: 0xd8e0ea, roughness: 0.62, emissive: tint, emissiveIntensity: 0.14 })
        : kind === 'fake' ? new THREE.MeshStandardMaterial({ color: 0xd8f6ff, roughness: 0.12, metalness: 0.1, emissive: 0x38b8ff, emissiveIntensity: 0.45 })
        : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, vertexColors: true, emissive: tint, emissiveIntensity: 0.1 });
      e = { m, c: m.color.clone() }; this.mats.set(key, e);
    }
    return e.m;
  }
  /** all pile materials, so that they can be compiled before the fight */
  allMats(): THREE.Material[] { const out: THREE.Material[] = []; for (const k of ['powder', 'pack', 'fake', 'yellow'] as SnowKind[]) for (const o of [0, 1] as const) out.push(this.pileMat(k, o, this.moundMat)); out.push(this.moundMat); return out; }

  private make(w: World): void {
    const wx = w.opts.weather; this.made = wx ?? '';
    this.drop();
    if (wx === 'foehn') { this.foehn = new Weather('foehn', { strength: 1.3, size: 2.2 }); this.scene.add(this.foehn.group); }
    if (wx === 'sleet') { this.sleet = new Weather('sleet', { strength: 1.4, size: 1.9 }); this.scene.add(this.sleet.group); }
    if (wx === 'sunhole') {
      // a shaft of sunshine through a hole in the clouds: two crossed planes with a soft gradient, and a bright spot on the floor
      const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d')!;
      const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,240,190,0)'); v.addColorStop(0.35, 'rgba(255,240,190,0.55)'); v.addColorStop(1, 'rgba(255,236,170,1)');
      g.fillStyle = v; g.fillRect(0, 0, 64, 256); const hz = g.createLinearGradient(0, 0, 64, 0); hz.addColorStop(0, 'rgba(0,0,0,1)'); hz.addColorStop(0.25, 'rgba(0,0,0,0)'); hz.addColorStop(0.75, 'rgba(0,0,0,0)'); hz.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = hz; g.fillRect(0, 0, 64, 256);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const grp = new THREE.Group(), W = SUNHOLE.w * 2.3;
      for (const a of [0, Math.PI / 2]) {
        const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
        const p = new THREE.Mesh(new THREE.PlaneGeometry(W, 11), m); p.position.y = 5.5; p.rotation.y = a; p.renderOrder = 5; grp.add(p); this.shaftMat.push(m);
      }
      const sm = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
      const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), sm); spot.scale.set(SUNHOLE.w * 1.05, 1, 1.6); spot.position.y = 0.03; grp.add(spot); this.shaftMat.push(sm);
      grp.rotation.z = -0.12; grp.position.set(w.hole + 0.6, 0, 0.2); this.shaft = grp; this.scene.add(grp);
    }
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(mound, this.moundMat); m.visible = false; m.castShadow = true; m.receiveShadow = true; this.mounds.push(m); this.scene.add(m); }
  }

  update(w: World, stage: StageModel, dt: number, time: number, hide: boolean): void {
    const on = !!w.opts.thaw || !!w.opts.weather;
    if (this.made !== (w.opts.weather ?? '')) this.make(w);
    if (on) stage.setThaw?.(w.thaw);
    // grass patches grow smoothly towards what the simulation says
    const ps = on ? patches(w) : [];
    for (let i = 0; i < 4; i++) {
      const c = ps[i], r = c === undefined ? 0 : bareWidth(w, c);
      this.bare[i] += (r - this.bare[i]) * Math.min(1, dt * 3);
      THAW_SIM.bare.value[i].set(c ?? 0, this.bare[i] > 0.02 ? this.bare[i] : 0, 1, i === 0 && on && !!w.opts.thaw ? 1 : 0);
    }
    THAW_SIM.hole.value.set(w.hole, SUNHOLE.w, w.holeV, w.opts.weather === 'sunhole' ? 1 : 0);
    // slush: the piles get grey and sink a little
    const grey = on ? Math.max(0, Math.min(1, (w.thaw - 0.35) / 0.6)) : 0;
    for (const e of this.mats.values()) e.m.color.copy(e.c).lerp(SLUSH, grey * 0.45);
    this.glitter.size = 0.07 + 0.06 * Math.abs(Math.sin(time * 5.3)); this.glitter.opacity = (0.55 + 0.45 * Math.sin(time * 8.1)) * (1 - grey);
    if (this.foehn) { this.foehn.group.visible = !hide; this.foehn.setWind(w.wind, time); this.foehn.update(time); }
    if (this.sleet) { this.shower = Math.max(0, this.shower - dt * 0.6); this.sleet.group.visible = !hide; this.sleet.setStrength(0.55 + 0.45 * this.shower); this.sleet.update(time); }
    if (this.shaft) {
      const k = Math.min(1, w.holeV / SUNHOLE.extra * 1.5 + 0.25), flick = 0.92 + 0.08 * Math.sin(time * 1.7);
      this.shaftMat.forEach((m, i) => { m.opacity = (i < 2 ? 0.2 : 0.22) * k * flick; }); this.shaft.visible = !hide;
    }
    // buried: a mound of snow over whoever is under the avalanche
    w.f.forEach((f, i) => {
      const m = this.mounds[i], b = f.buried > 0 && !hide; m.visible = b; if (!b) return;
      const up = Math.min(1, (60 - Math.min(60, f.buried)) / 5 + 0.2), out = Math.min(1, f.buried / 8);
      m.position.set(f.x, 0, 0.05); m.scale.set(0.95 * out, 1.32 * up * out, 0.8 * out); m.rotation.y = i * 1.3;
    });
  }

  event(e: GameEvent, w: World): void {
    if (e.e !== 'snow') return;
    const V = this.vfx;
    switch (e.what) {
      case 'yellow': V.spawn('snow_burst', { x: e.x, y: 0.3, z: 0.1, dir: 1, scale: 0.6 }); V.word(t(YUCK[(w.frame + e.who) % YUCK.length]), { x: w.f[e.who as 0 | 1].x, y: 2.05, z: 0.4, dir: 1, scale: 0.8 }); audio.sfx('sad_trombone', { x: e.x, gain: 0.5 }); break;
      case 'packed': V.spawn('snow_pickup', { x: e.x, y: 1, z: 0.3, dir: 1, scale: 1.2 }); V.word(t(tr('PACKED!', 'PAPPSCHNEE!')), { x: e.x, y: 2.0, z: 0.4, dir: 1, scale: 0.6 }); audio.sfx('snowball_charge', { x: e.x, gain: 0.5, pitch: 1.2 }); break;
      case 'grass': V.spawn('melt', { x: e.x, y: 0.15, z: 0.2, dir: 1, scale: 0.7 }); audio.sfx('melt', { x: e.x, gain: 0.35 }); break;
      case 'sleet': this.shower = 1; audio.sfx('salt_spray', { gain: 0.45, pitch: 0.7 }); for (const f of w.f) V.spawn('snow_puff', { x: f.x, y: 1.9, z: 0.2, dir: 1, scale: 0.5 }); break;
      case 'wind': audio.sfx('whoosh_huge', { gain: 0.3, pitch: 0.55 }); break;
      case 'grow': V.spawn('snow_burst', { x: e.x, y: 0.5 * (e.v ?? 1), z: 0.3, dir: 1, scale: 0.5 + 0.2 * (e.v ?? 1) }); break;
      case 'avalanche':
        V.spawn('snow_burst', { x: e.x, y: 0.6, z: 0.3, dir: 1, scale: 2.4 }); V.spawn('snow_land', { x: e.x, y: 0.05, z: 0.3, dir: 1, scale: 2.6 }); V.spawn('super_hit', { x: e.x, y: 1, z: 0.4, dir: 1, scale: 1.2 });
        V.word(t(tr('AVALANCHE!', 'LAWINE!')), { x: e.x, y: 2.5, z: 0.5, dir: 1, scale: 1.25 });
        audio.sfx('explosion', { x: e.x, gain: 0.7, pitch: 0.6 }); audio.sfx('snow_chunk', { x: e.x, gain: 0.9, pitch: 0.7 }); break;
    }
  }
  /** weather, shaft of sun and mounds leave the scene and the graphics card */
  private drop(): void {
    this.foehn?.dispose(); this.sleet?.dispose();
    for (const o of [this.foehn?.group, this.sleet?.group, this.shaft, ...this.mounds]) o?.removeFromParent();
    this.shaft?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    for (const m of this.shaftMat) { m.map?.dispose(); m.dispose(); }
    this.foehn = this.sleet = null; this.shaft = null; this.shaftMat = []; this.mounds = [];
  }
  dispose(): void {
    this.drop();
    for (const v of THAW_SIM.bare.value) v.set(0, 0, 0, 0); THAW_SIM.hole.value.set(0, 0, 0, 0);
    // what every fight makes for its piles
    for (const e of this.mats.values()) e.m.dispose(); this.mats.clear(); this.moundMat.dispose();
    this.glitter.map?.dispose(); this.glitter.dispose(); this.glitterGeo.dispose(); for (const g of [this.yellowGeo, this.packGeo, this.fakeGeo]) g.dispose();
  }
}

/** a lumpy mound that hides a fighter up to the neck */
const mound = (() => {
  const g = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.09 * Math.sin(x * 7 + z * 5) + 0.07 * Math.sin(y * 11 + x * 3) + 0.05 * Math.cos(z * 13); p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g;
})();
