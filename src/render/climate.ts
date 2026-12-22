// What thaw, snow types, weather and Critical Mass look like in a fight (milestone M3). Reads the simulation, draws:
// the floor thaws (StageModel.setThaw), the grass patches and the sun hole of the simulation go into the floor shader,
// Föhn and sleet are particles in front of the stage, the sun hole is a shaft of light, buried fighters sit in a mound.
import * as THREE from 'three';
import type { StageModel, VfxSystem } from '../assets/contracts.ts';
import { PAL } from '../assets/mat.ts';
import { THAW_SIM, Weather } from '../assets/stages/thaw.ts';
import { audio } from '../audio/engine.ts';
import { t, tr } from '../game/lang.ts';
import { bareWidth, patches, SUNHOLE } from '../sim/thaw.ts';
import type { GameEvent, SnowKind, World } from '../sim/types.ts';

/** shape of a pile per kind: width and height factors */
export const PILE_SHAPE: Record<SnowKind, [number, number]> = { snow: [1, 1], powder: [1.18, 0.62], pack: [0.9, 1.22], fake: [1.08, 0.9], yellow: [1, 1] };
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
  readonly yellowGeo: THREE.BufferGeometry;
  constructor(scene: THREE.Scene, vfx: VfxSystem, heap: THREE.BufferGeometry) {
    this.scene = scene; this.vfx = vfx;
    this.moundMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.95, emissive: 0x9fb8e0, emissiveIntensity: 0.12 });
    // yellow snow: a white heap with a yellow top
    const g = heap.clone(), pos = g.attributes.position, col = new Float32Array(pos.count * 3), cw = new THREE.Color(0xf4f8ff), cy = new THREE.Color(0xf0c818), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = THREE.MathUtils.smoothstep(y + Math.sin(x * 9) * 0.05 + Math.cos(z * 7) * 0.05, 0.3, 0.5); c.copy(cw).lerp(cy, k); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.yellowGeo = g;
  }

  /** the material of a pile */
  pileMat(kind: SnowKind, owner: 0 | 1, base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
    if (kind === 'snow') return base;
    const key = `${kind}${owner}`; let e = this.mats.get(key);
    if (!e) {
      const tint = owner ? PAL.p2 : PAL.p1;
      const m = kind === 'powder' ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: tint, emissiveIntensity: 0.2 })
        : kind === 'pack' ? new THREE.MeshStandardMaterial({ color: 0xc9d3de, roughness: 0.5, emissive: tint, emissiveIntensity: 0.12 })
        : kind === 'fake' ? new THREE.MeshStandardMaterial({ color: 0xe8fbff, roughness: 0.22, metalness: 0.05, emissive: 0x58c8ff, emissiveIntensity: 0.32 })
        : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, vertexColors: true, emissive: tint, emissiveIntensity: 0.1 });
      e = { m, c: m.color.clone() }; this.mats.set(key, e);
    }
    return e.m;
  }
  /** all pile materials, so that they can be compiled before the fight */
  allMats(): THREE.Material[] { const out: THREE.Material[] = []; for (const k of ['powder', 'pack', 'fake', 'yellow'] as SnowKind[]) for (const o of [0, 1] as const) out.push(this.pileMat(k, o, this.moundMat)); out.push(this.moundMat); return out; }

  private make(w: World): void {
    const wx = w.opts.weather; this.made = wx ?? '';
    this.foehn?.dispose(); this.sleet?.dispose(); for (const o of [this.foehn?.group, this.sleet?.group, this.shaft, ...this.mounds]) o?.removeFromParent();
    this.foehn = this.sleet = null; this.shaft = null; this.shaftMat = []; this.mounds = [];
    if (wx === 'foehn') { this.foehn = new Weather('foehn', { strength: 1.1 }); this.scene.add(this.foehn.group); }
    if (wx === 'sleet') { this.sleet = new Weather('sleet', { strength: 1.3 }); this.scene.add(this.sleet.group); }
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
    if (this.foehn) { this.foehn.group.visible = !hide; this.foehn.setWind(w.wind, time); this.foehn.update(time); }
    if (this.sleet) { this.shower = Math.max(0, this.shower - dt * 0.6); this.sleet.group.visible = !hide; this.sleet.setStrength(0.35 + 0.65 * this.shower); this.sleet.update(time); }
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
  dispose(): void {
    this.foehn?.dispose(); this.sleet?.dispose();
    for (const o of [this.foehn?.group, this.sleet?.group, this.shaft, ...this.mounds]) o?.removeFromParent();
    for (const v of THAW_SIM.bare.value) v.set(0, 0, 0, 0); THAW_SIM.hole.value.set(0, 0, 0, 0);
  }
}

/** a lumpy mound that hides a fighter up to the neck */
const mound = (() => {
  const g = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.09 * Math.sin(x * 7 + z * 5) + 0.07 * Math.sin(y * 11 + x * 3) + 0.05 * Math.cos(z * 13); p.setXYZ(i, x * n, y * n, z * n); }
  g.computeVertexNormals(); return g;
})();
