// Draws one fighter: picks clips from the simulation state, blends them, adds weight (springs, hit shake, dents)
// and drives the bolted-on parts. Reads the simulation, never changes it.
import * as THREE from 'three';
import type { BodyModel, BuildCtx, Face, HatId, PartModel, PartState, Segment, TrailFx } from '../assets/contracts.ts';
import { makeCtx } from '../assets/mat.ts';
import { buildArm, buildBack, buildBase, buildBody, buildBossArm, buildBossBody, buildHat, buildHeadPart, buildProjectile, createTrail, type ProjectileModel } from '../assets/registry.ts';
import { CHANNELS, STAND, type Pose } from './pose.ts';
import { applyPose, attachPart, layOf } from './rig.ts';
import { faceAt, moveClip, sample, stateClip, type Baked } from './anim.ts';
import type { Fighter, FighterDef, GameEvent, Move, World } from '../sim/types.ts';

const N = CHANNELS.length;
const CH = Object.fromEntries(CHANNELS.map((c, i) => [c, i])) as Record<(typeof CHANNELS)[number], number>;
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const TRAIL: Record<string, Parameters<TrailFx['setStyle']>[0]> = { sword: 'ice', cane: 'candy', chainsaw: 'saw' };

export interface Override {
  /** world position (feet), everything optional */
  x?: number; y?: number; z?: number; facing?: 1 | -1; scale?: number; visible?: boolean; pose?: Partial<Pose>; clip?: string; t?: number; face?: Face;
  /** weapons run, hands draw a trail (finishing films) */
  active?: number; trail?: 'L' | 'R' | 'LR';
}
let blobTex: THREE.Texture | null = null;
function blob(): THREE.Texture {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, 'rgba(4,6,22,0.85)'); r.addColorStop(0.55, 'rgba(4,6,22,0.42)'); r.addColorStop(1, 'rgba(4,6,22,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return (blobTex = new THREE.CanvasTexture(c));
}

/** how far the alternate colours of a mirror match turn along the colour wheel */
const ALT_TURN = 0.42;
const tint = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 }, metallic = (m: THREE.Material) => ((m as THREE.MeshStandardMaterial).metalness ?? 0) > 0.3;
/** turns one colour for the alternate look (as the eye sees it); false for colours that stay: snow, coal, greys, the carrot.
 *  Wood and chocolate do not turn green, they become a lighter kind: birch twigs, white chocolate. Dark grey cloth
 *  (not metal) gets a clear slate blue, a little lighter, so that a caretaker in grey or a dark robe has an alternate
 *  coat too. A cool fighter (a body made of carrot orange: Sunny) turns every bright warm colour, its flames, lava and
 *  brows, to the blues instead, red to deep blue and yellow to cyan */
const altTurn = (c: THREE.Color, metal: boolean, cool = false): boolean => {
  c.getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.s < 0.22 && hsl.l > 0.14 && hsl.l < 0.5 && !metal) { c.setHSL(0.6, 0.42, hsl.l + (0.5 - hsl.l) * 0.2, THREE.SRGBColorSpace); return true; }
  if (hsl.s < 0.22 || hsl.l < 0.08 || hsl.l > 0.93) return false;
  if (cool && hsl.l >= 0.4 && (hsl.h < 0.17 || hsl.h > 0.94)) { const w = hsl.h > 0.5 ? hsl.h - 1 : hsl.h; c.setHSL(0.58 + (0.08 - w) * 0.8, hsl.s * 0.85, hsl.l + (0.92 - hsl.l) * 0.3, THREE.SRGBColorSpace); return true; }
  if (Math.abs(hsl.h - 0.078) < 0.03 && hsl.s > 0.8) return false;
  if (hsl.h > 0.02 && hsl.h < 0.13 && hsl.l < 0.45) c.setHSL(hsl.h, hsl.s * 0.7, hsl.l + (0.8 - hsl.l) * 0.6, THREE.SRGBColorSpace);
  else c.setHSL((hsl.h + ALT_TURN) % 1, hsl.s, hsl.l, THREE.SRGBColorSpace);
  return true;
};
/** pixels are read as 32-bit words in the byte order of the machine (every browser that matters is little-endian) */
const LITTLE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
/** the two would look the same: the same boss, the same costume, the same parts */
export const mirrorLook = (a: FighterDef, b: FighterDef): boolean => (a.boss ?? null) === (b.boss ?? null) && (a.costume ?? null) === (b.costume ?? null) && JSON.stringify(a.loadout) === JSON.stringify(b.loadout);
export class FighterView {
  readonly group = new THREE.Group();
  readonly ctx: BuildCtx;
  body!: BodyModel;
  parts: Partial<Record<'armL' | 'armR' | 'head' | 'base' | 'back' | 'hat', PartModel>> = {};
  private detach: (() => void)[] = [];
  private trailL = createTrail();
  private trailR = createTrail();
  private shadow: THREE.Mesh;
  private giant: ProjectileModel | null = null;
  /** what is on the screen right now */
  readonly pose: Pose = { ...STAND };
  private cur = new Float32Array(N);
  private tgt = new Float32Array(N);
  private off = new Float32Array(N);
  private offT = 1; private offLen = 1;
  private clip: Baked | null = null;
  private clipKey = '';
  private idleT = 0; private walkT = 0; private loopT = 0;
  private px = 0; private py = 0; private seen = false;
  private roll = 0;
  private mass = 1; private shownMass = -1;
  // springs of the upper snowballs
  private sx = 0; private sy = 0; private svx = 0; private svy = 0; private lvx = 0; private lvy = 0;
  private flash = 0; private flashColor = new THREE.Color(1, 1, 1);
  private shake = 0;
  private stopMax = 1;
  private activeL = 0; private activeR = 0; private activeH = 0; private activeB = 0; private activeK = 0;
  private lastDone = 0;
  private face: Face | '' = '';
  override: Override | null = null;
  /** world positions for effects */
  readonly tipL = new THREE.Vector3(); readonly tipR = new THREE.Vector3(); readonly headPos = new THREE.Vector3(); readonly muzzle = new THREE.Vector3(); readonly nozzle = new THREE.Vector3();
  scale = 1;
  /** extra size from gimmicks (reached slowly) and a sideways stagger in degrees (fades out) */
  grow = 1; tilt = 0; private grown = 1;
  victory = 0;
  /** how far the upper body gives way because the other one stands too close (metres, see FightScene.crowd) */
  crowd = 0;
  /** poses that may give way; attacks and reactions keep their shape */
  static soft = new Set(['idle', 'walkF', 'walkB', 'guard', 'crouch', 'parry', 'block', 'intro', 'prejump']);
  /** secret: size of all heads */
  static heads = 1;
  readonly def: FighterDef;
  readonly side: 0 | 1;

  constructor(def: FighterDef, side: 0 | 1, accent: number) {
    this.def = def; this.side = side;
    this.ctx = makeCtx(accent);
    this.group.add(this.trailL.object, this.trailR.object);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, opacity: 0.8 }));
    this.shadow.renderOrder = 1;
    this.group.add(this.shadow);
    sample(stateClip('idle'), 0, this.cur);
  }

  async build(): Promise<void> {
    const d = this.def, ctx = this.ctx;
    this.body = d.boss ? await buildBossBody(ctx, d.boss) : buildBody(ctx, { costume: d.costume ?? null, seed: this.side + 1 });
    this.group.add(this.body.root);
    this.equip(d);
  }

  /** frees the geometry and materials of the bolted-on parts */
  private drop(): void { for (const p of Object.values(this.parts)) if (p.dispose) p.dispose(); else freeTree(p.object); this.parts = {}; }

  equip(d: FighterDef): void {
    for (const f of this.detach) f();
    this.unpaintMaps(); this.drop(); this.detach = [];
    const ctx = this.ctx, l = d.loadout;
    const put = (slot: 'armL' | 'armR' | 'head' | 'base' | 'back' | 'hat', p: PartModel | null) => { if (!p) return; this.parts[slot] = p; this.detach.push(attachPart(this.body, slot, p)); };
    if (d.boss) { put('armL', buildBossArm(ctx, d.boss, 'L')); put('armR', buildBossArm(ctx, d.boss, 'R')); }
    else {
      put('armL', buildArm(ctx, l.armL)); put('armR', buildArm(ctx, l.armR)); put('head', buildHeadPart(ctx, l.head)); put('base', buildBase(ctx, l.base)); if (d.costume !== 'dennis') put('back', buildBack(ctx, l.back)); // his pile of parcels is his sack
      // a pot covers the skull, there is no room for a hat
      if (l.hat !== 'none' && l.head !== 'pot') put('hat', buildHat(ctx, l.hat as HatId));
    }
    this.body.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.frustumCulled = false; } });
    if (this.alt) this.paint();
  }

  // ---------------------------------------------------------------------------------------------- alternate colours
  /** a mirror match: the right side wears its alternate colours, as in every fighting game. Only the picture changes:
   *  every coloured material, vertex colour and painted texture (a leopard top, a checked shirt, the colours of a
   *  label) turns along the colour wheel; grey cloth turns slate blue; snow, coal, steel and the carrot stay. Sunny, whose
   *  whole body is carrot orange, becomes a cool blue-white sun (coolAlt and setAlt on the body) */
  private alt = false; private orig = new WeakMap<THREE.Material, number>(); private origV = new WeakMap<THREE.BufferAttribute, ArrayLike<number>>();
  /** painted textures: the original of every material that wears a turned copy, and the copies made for this view */
  private origMap = new Map<THREE.MeshStandardMaterial, THREE.Texture>(); private altMaps = new Map<THREE.Texture, THREE.Texture | null>();
  setAlt(on: boolean): void { if (on !== this.alt) { this.alt = on; this.paint(); } }
  /** the materials get their own textures back (before parts are freed, so that the originals are given back too) */
  private unpaintMaps(): void {
    for (const [m, t] of this.origMap) m.map = t;
    this.origMap.clear(); for (const t of this.altMaps.values()) t?.dispose(); this.altMaps.clear();
  }
  /** a copy of a painted texture with every pixel turned like a colour; null if nothing in it turns or it is no picture */
  private altMap(t: THREE.Texture, metal: boolean, cool: boolean): THREE.Texture | null {
    const had = this.altMaps.get(t); if (had !== undefined) return had;
    const img = t.image as HTMLCanvasElement | HTMLImageElement | ImageBitmap | undefined;
    const ok = LITTLE && !!img && (img instanceof HTMLCanvasElement || img instanceof HTMLImageElement || img instanceof ImageBitmap) && img.width > 0 && img.height > 0;
    let out: THREE.Texture | null = null;
    if (ok) {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0);
      // one word per pixel (A B G R from the high byte down); drawn pictures are mostly flat fills, so the last pixel
      // is asked first and the memo of colours second
      const d = g.getImageData(0, 0, c.width, c.height), px = new Uint32Array(d.data.buffer), memo = new Map<number, number>();
      let n = 0, lastP = -1, lastQ = 0;
      for (let i = 0; i < px.length; i++) {
        const p = px[i];
        if (p === lastP) { px[i] = lastQ; continue; }
        let q = memo.get(p);
        if (q === undefined) {
          q = p;
          if (p >>> 24) {
            tint.setRGB((p & 255) / 255, ((p >>> 8) & 255) / 255, ((p >>> 16) & 255) / 255, THREE.SRGBColorSpace);
            if (altTurn(tint, metal, cool)) { const h = tint.getHex(THREE.SRGBColorSpace); q = ((p & 0xff000000) | ((h & 255) << 16) | (h & 0xff00) | (h >>> 16)) >>> 0; n++; }
          }
          memo.set(p, q);
        }
        px[i] = q; lastP = p; lastQ = q;
      }
      if (n) { g.putImageData(d, 0, 0); out = t.clone(); out.source = new THREE.TextureSource(c); out.needsUpdate = true; }
    }
    this.altMaps.set(t, out);
    return out;
  }
  private paint(): void {
    if (!this.alt) this.unpaintMaps();
    const own = this.body.root.userData as { setAlt?(on: boolean): void; coolAlt?: boolean }, cool = !!own.coolAlt;
    this.body.root.traverse((o) => {
      // a body that paints its own alternate colours marks those meshes (Sunny's flames)
      if (o.userData.ownAlt) return;
      const mesh = o as THREE.Mesh, m = mesh.material, mats = Array.isArray(m) ? m : m ? [m] : [];
      for (const x of mats) {
        const sm = x as THREE.MeshStandardMaterial;
        if (this.alt && sm.map && !this.origMap.has(sm)) { const a = this.altMap(sm.map, !(mesh.isMesh && mesh.geometry.getAttribute('aPbr')) && metallic(x), cool); if (a) { this.origMap.set(sm, sm.map); sm.map = a; } }
        const c = sm.color; if (!c) continue;
        const was = this.orig.get(x);
        if (!this.alt) { if (was !== undefined) { c.setHex(was); this.orig.delete(x); } continue; }
        if (was === undefined) { const keep = c.getHex(); if (altTurn(c, metallic(x), cool)) this.orig.set(x, keep); }
      }
      // most parts carry their colours in the vertices; every fighter builds its own geometry, so it can change in place
      const col = mesh.isMesh && mats.some((x) => x.vertexColors) ? mesh.geometry.getAttribute('color') as THREE.BufferAttribute | undefined : undefined;
      if (!col?.isBufferAttribute) return;
      const was = this.origV.get(col), arr = col.array as unknown as { set(a: ArrayLike<number>): void; slice(): ArrayLike<number> };
      if (!this.alt) { if (was) { arr.set(was); col.needsUpdate = true; this.origV.delete(col); } return; }
      if (was) return;
      this.origV.set(col, arr.slice());
      // the toy material of costumes and hats is metal 1 on the material and keeps the real value per vertex (aPbr.y):
      // only that one says whether a grey is cloth (it turns slate blue) or steel (it stays)
      const pbr = mesh.geometry.getAttribute('aPbr') as THREE.BufferAttribute | undefined, metal = !pbr && mats.some(metallic);
      for (let i = 0; i < col.count; i++) { tint.fromBufferAttribute(col, i); if (altTurn(tint, pbr ? pbr.getY(i) > 0.3 : metal, cool)) col.setXYZ(i, tint.r, tint.g, tint.b); }
      col.needsUpdate = true;
    });
    // last, so that its colours win: a body whose own colours would not turn well (Sunny's skin, glow and flames) paints itself
    own.setAlt?.(this.alt);
  }

  // ---------------------------------------------------------------------------------------------- clip selection

  private lost = false;
  private was = { x: 0, y: 0, state: '' as string, slot: null as string | null, mt: 0, t: 0 };
  private back = 0;
  /** call before every simulated tick */
  before(f: Fighter): void { this.was.x = f.x; this.was.y = f.y; this.was.state = f.state; this.was.slot = f.slot; this.was.mt = f.mt; this.was.t = f.t; }

  private pick(f: Fighter, w: World): { b: Baked; t: number; key: string; face: Face | null } {
    const base = this.def.boss ?? this.def.loadout.base, bk = this.back;
    const n = f.dur > 0 ? Math.min(1, Math.max(0, f.t - bk) / f.dur) : 0;
    const S = (t: number, ...ids: string[]) => { const b = stateClip(...ids); return { b, t, key: b.clip.id, face: faceAt(b, b.clip.loop ? t - Math.floor(t) : t) }; };
    const str = Math.max(1, Math.min(4, f.hurtStr));
    switch (f.state) {
      case 'idle': return S(this.idleT, f.hp < this.def.maxHp * 0.25 ? 'idle.low' : '', `idle.${base}`, 'idle');
      case 'walkF': return S(this.walkT, `walkF.${base}`, 'walkF');
      case 'walkB': return S(this.walkT, `walkB.${base}`, 'walkB');
      case 'crouch': return S(this.idleT, `crouch.${base}`, 'crouch');
      case 'guard': return S(0, f.crouch ? 'guard.low' : 'guard.high');
      case 'prejump': return S(Math.min(1, f.t / 4), 'prejump');
      case 'air': {
        const v0 = this.def.jumpV, t = Math.min(1, Math.max(0, (v0 - f.vy) / (2 * v0)));
        const dir = f.jumpDir * f.facing;
        return S(t, dir > 0 ? 'air.fwd' : dir < 0 ? 'air.back' : 'air.up');
      }
      case 'land': return S(n, f.dur > 6 ? 'land.heavy' : 'land.light');
      case 'dashF': return S(n, `dashF.${base}`, 'dashF');
      case 'dashB': return S(n, `dashB.${base}`, 'dashB');
      case 'rush': return S(n, 'rush');
      case 'attack': {
        const mv = this.def.moves[f.slot!];
        if (!mv) return S(0, 'idle');
        const b = moveClip(mv);
        return { b, t: Math.max(1, f.mt - bk), key: `${mv.id}:${f.slot}`, face: faceAt(b, f.mt) ?? 'effort' };
      }
      case 'block': return S(n, f.crouch ? `block.low.${str}` : `block.high.${str}`);
      case 'hit': return S(n, ...(f.effect ? [`hit.${f.effect}`] : []), f.crouch ? `hit.crouch.${str}` : f.hurtLevel === 'low' ? `hit.low.${str}` : f.hurtLevel === 'over' || f.hurtLevel === 'high' ? `hit.high.${str}` : `hit.mid.${str}`);
      case 'airhit': {
        if (f.effect === 'spin') return S(f.t / 22, 'airhit.spin', 'airhit');
        const t = Math.min(1, Math.max(0, 0.5 - f.vy / 0.34));
        return S(t, 'airhit');
      }
      case 'down': return S(Math.min(1, f.t / 10), 'down');
      case 'getup': return S(n, f.holdBack ? 'getup.back' : 'getup.up');
      case 'crumple': return S(n, 'crumple');
      case 'wallsplat': return S(n, 'wallsplat');
      case 'dizzy': return S(f.t / 50, 'dizzy');
      case 'throwing': { const g = this.def.moves[f.slot ?? 'throw']?.grab?.id ?? 'throw'; return S(Math.min(1, f.t / 38), g !== 'throw' ? `throwing.${g}` : f.g3 < 0 ? 'throwing.back' : 'throwing.fwd'); }
      case 'thrown': return S(Math.min(1, f.t / 38), w.f[(1 - f.id) as 0 | 1].g3 < 0 ? 'thrown.back' : 'thrown.fwd');
      case 'parry': return S(Math.min(1, f.t / 8), 'parry');
      case 'parryhit': return S(n, 'parry.hit', 'parry');
      case 'parryend': return S(n, 'parry.end', 'special');
      case 'special': return S(n, f.g2 > 0 && this.def.traits.includes('lunch') ? 'special.lunch' : f.strikeInv > 20 ? 'special.phase' : 'special.recover');
      case 'ko': return S(Math.min(1, f.t / 30), 'ko');
      case 'win': return S(this.loopT, `win.${this.def.boss ?? this.victory}`, `win.${this.victory}`, 'win');
      case 'intro': return S(this.loopT, `intro.${this.def.costume ?? this.def.boss ?? this.victory}`, 'intro');
      case 'cine': return S(this.loopT, 'cine');
    }
    return S(0, 'idle');
  }

  // ---------------------------------------------------------------------------------------------- frame

  /** dt in seconds (real time scaled by slow motion), steps = simulated ticks since the last call */
  update(f: Fighter, w: World, dt: number, time: number, frozen: boolean, alpha = 1): void {
    const ov = this.override, a = this.was, same = a.state === f.state && a.slot === f.slot;
    const x = ov?.x ?? a.x + (f.x - a.x) * alpha, y = ov?.y ?? a.y + (f.y - a.y) * alpha, facing = ov?.facing ?? f.facing;
    // between two ticks (slow motion)
    // only what has really moved on may be drawn in between: after a hit stop the clock stands still for one more tick
    this.back = alpha < 1 && same && !frozen && (f.mt !== this.was.mt || f.t !== this.was.t) ? 1 - alpha : 0;
    if (!this.seen) { this.before(f); this.px = x; this.py = y; this.seen = true; this.mass = f.hp / this.def.maxHp; }
    const dx = x - this.px, dy = y - this.py; this.px = x; this.py = y;
    const running = frozen ? 0 : dt;
    this.idleT += (running * 60) / (stateClip(`idle.${this.def.boss ?? this.def.loadout.base}`, 'idle').clip.len ?? 64) * (f.hp < this.def.maxHp * 0.25 ? 1.35 : 1);
    this.loopT = f.t / Math.max(1, this.clip?.clip.len ?? 60);
    this.walkT += Math.abs(dx) / 0.95;

    // clip
    let p = this.pick(f, w);
    if (ov?.clip) { const b = stateClip(ov.clip); p = { b, t: ov.t ?? 0, key: ov.clip, face: faceAt(b, ov.t ?? 0) }; }
    const restart = p.key !== this.clipKey || (f.state === 'attack' && f.mt === 1 && this.lastDone !== 0) || ((f.state === 'hit' || f.state === 'block') && f.t === 0 && f.hitstop > 0 && this.shake < 0.5);
    this.lastDone = f.state === 'attack' ? f.mt : 0;
    sample(p.b, p.t, this.tgt);
    if (restart) {
      this.clipKey = p.key; this.clip = p.b;
      const len = p.b.clip.blend ?? (f.state === 'attack' ? 3 : f.state === 'hit' || f.state === 'airhit' ? 2 : 5);
      for (let i = 0; i < N; i++) this.off[i] = this.cur[i] - this.tgt[i];
      // full turns are not worth blending
      for (const c of [CH.flip, CH.spin, CH.lp, CH.rp, CH.lr, CH.rr, CH.broll]) this.off[c] -= Math.round(this.off[c] / 360) * 360;
      this.offT = 0; this.offLen = len / 60;
    }
    this.offT += dt;
    const k = this.offT >= this.offLen ? 0 : 1 - smooth(0, 1, this.offT / this.offLen);
    for (let i = 0; i < N; i++) this.cur[i] = this.tgt[i] + this.off[i] * k;
    for (let i = 0; i < N; i++) (this.pose as Record<string, number>)[CHANNELS[i]] = this.cur[i];
    const P = this.pose;
    if (ov?.pose) Object.assign(P, ov.pose);

    // springs: upper balls lag behind the movement
    if (running > 0) {
      const vx = (dx / running) * facing, vy = dy / running, ax = (vx - this.lvx) / running, ay = (vy - this.lvy) / running; this.lvx = vx; this.lvy = vy;
      const h = Math.min(running, 1 / 40);
      this.svx += (-260 * this.sx - 15 * this.svx - Math.max(-60, Math.min(60, ax)) * 0.32) * h; this.sx += this.svx * h;
      this.svy += (-300 * this.sy - 15 * this.svy - Math.max(-60, Math.min(60, ay)) * 0.22) * h; this.sy += this.svy * h;
      this.sx = Math.max(-0.14, Math.min(0.14, this.sx)); this.sy = Math.max(-0.1, Math.min(0.12, this.sy));
    }
    if (f.state !== 'down' && f.state !== 'ko') { P.mx += this.sx * 0.5; P.hx += this.sx; P.my += this.sy * 0.45; P.hy += this.sy * 0.9; P.msq -= this.sy * 0.6; P.hsq -= this.sy * 0.5; }

    // hit-stop: the one who was hit shakes
    let ox = 0;
    if (f.hitstop > 0 && !w.cine) {
      this.stopMax = Math.max(this.stopMax, f.hitstop);
      if (f.state === 'hit' || f.state === 'airhit' || f.state === 'crumple' || f.state === 'wallsplat' || f.state === 'dizzy') ox = (f.hitstop % 2 ? 1 : -1) * 0.011 * (1.4 + f.hurtStr) * (0.35 + f.hitstop / this.stopMax);
      else if (f.state === 'block') ox = (f.hitstop % 2 ? 1 : -1) * 0.011;
    } else this.stopMax = 1;
    if (f.shockT > 0 && f.state === 'hit') ox += (f.shockT % 4 < 2 ? 1 : -1) * 0.02;
    this.shake = f.hitstop > 0 ? Math.min(1, this.shake + 0.34) : 0;

    // rolling
    const basePart = this.parts.base, lift = basePart?.lift ?? 0;
    if (this.def.loadout.base === 'ball' && !this.def.boss && y < 0.05) this.roll += (dx * facing) / this.body.dims.baseR;
    this.grown += (this.grow - this.grown) * Math.min(1, dt * 5); this.tilt *= Math.exp(-dt * 3.2); P.roll += this.tilt;
    const sc = (ov?.scale ?? 1) * this.scale * this.grown;
    // Nils really does hover. A bit
    const hover = this.def.traits.includes('levitate') && !this.def.boss && f.state !== 'down' && f.state !== 'getup' && f.hp > 0 ? 0.1 + Math.sin(time * 2.1) * 0.03 : 0;
    if (this.crowd > 0.001) { P.lean -= this.crowd * 44; P.mx -= this.crowd * 0.12; P.hx -= this.crowd * 0.26; P.hnod -= this.crowd * 22; }
    const heads = FighterView.heads; if (heads > 1) P.hy += 0.16 * (heads - 1);
    applyPose(this.body, P, { x: x + ox, y: y + hover, z: ov?.z ?? 0, facing, lift, lay: lift ? layOf(basePart) : undefined, rolling: this.roll, scale: sc });
    if (heads > 1) this.body.head.scale.multiplyScalar(heads);
    // wheels, spring and chair stay under the ball
    if (basePart && !this.def.boss) { const k = this.body.dims.headY / 1.5; basePart.object.position.set(P.bx * k, Math.max(0, P.by) * k, P.bz * k); }

    // giant snowball (Rage level 1)
    const big = !this.def.boss && f.state === 'attack' && f.slot === 'rage1' && f.mt >= 5 && f.mt <= 44 ? smooth(4, 10, f.mt) * (1 - smooth(42, 45, f.mt)) : 0;
    if (big > 0) {
      this.giant ??= buildProjectile(this.ctx, 'snowball');
      const g = this.giant.object; if (!g.parent) this.group.add(g);
      g.visible = true; g.position.set(x, 0.82 * big, 0); g.scale.setScalar(5.6 * big); g.rotation.z = -(x * 1.3); this.giant.update?.(dt, time);
    } else if (this.giant) this.giant.object.visible = false;

    // faces
    const face: Face = ov?.face ?? p.face ?? (f.state === 'attack' ? 'effort' : f.hp < this.def.maxHp * 0.25 ? 'angry' : 'neutral');
    if (face !== this.face) { this.face = face; this.body.setFace(face); }

    // mass
    const m = Math.max(0.04, f.hp / this.def.maxHp);
    this.mass += (m - this.mass) * Math.min(1, dt * 9);
    if (Math.abs(this.mass - this.shownMass) > 0.004) { this.shownMass = this.mass; this.body.setMass(Math.min(1.2, this.mass)); }

    // shared uniforms
    const fx = this.ctx.fx;
    this.flash = Math.max(0, this.flash - dt * 9);
    fx.flashAmount.value = this.flash * this.flash; fx.flashColor.value.copy(this.flashColor);
    fx.time.value = time;
    const rage = f.hp > 0 && f.hp < this.def.maxHp * 0.25 ? 1 : 0;
    fx.rage.value += (rage - fx.rage.value) * Math.min(1, dt * 4);
    if (f.burn > 0) { fx.flashColor.value.setHex(0xff6a1a); fx.flashAmount.value = Math.max(fx.flashAmount.value, 0.16 + 0.1 * Math.sin(time * 30)); }
    else if (f.shockT > 0 && f.state === 'hit') { fx.flashColor.value.setHex(0xbfe8ff); fx.flashAmount.value = f.shockT % 6 < 3 ? 0.65 : 0; }
    else if (f.armor > 0 && f.state === 'attack') { fx.flashColor.value.setHex(0x62d8ff); fx.flashAmount.value = Math.max(fx.flashAmount.value, 0.1 + 0.08 * Math.sin(time * 40)); }
    else if (f.perfect > 0 && w.freeze > 0) { fx.flashColor.value.setHex(0x9adfff); fx.flashAmount.value = Math.max(fx.flashAmount.value, 0.25); }
    // poisoned snow is yellow; the road salt in Matsch's slush leaves a grey-brown mark instead
    if (f.poison > 0) { const salt = w.defs[1 - f.id]?.costume === 'matsch'; fx.flashColor.value.setHex(salt ? 0x5e5246 : 0xe8e21a); fx.flashAmount.value = Math.max(fx.flashAmount.value, salt ? 0.3 : 0.14); }

    // Harald has it
    const lost = f.noseless > 0;
    if (lost !== this.lost) { this.lost = lost; const h = this.parts.head; if (h?.hidesNose) h.object.visible = !lost; else this.body.setNoseVisible(!lost); }

    // parts
    const mv = f.state === 'attack' ? this.def.moves[f.slot!] ?? null : null;
    const on = (part: string) => (mv && (mv.part === part || (part === 'base' && (f.slot === 'rage1'))) && f.mt >= mv.first - 12 && f.mt <= mv.last + 6 ? 1 : 0);
    const ramp = (v: number, t: number) => v + (t - v) * Math.min(1, dt * 18);
    const film = ov?.active ?? 0; this.activeL = ramp(this.activeL, Math.max(film, on('armL'))); this.activeR = ramp(this.activeR, Math.max(film, on('armR'))); this.activeH = ramp(this.activeH, on('head')); this.activeB = ramp(this.activeB, on('base')); this.activeK = ramp(this.activeK, on('back'));
    const st: PartState = { dt: running, time, active: 0, speed: running > 0 ? (dx / running) * facing : 0, airborne: y > 0.02, rage: fx.rage.value };
    this.extend(this.parts.armL, mv, 'armL', f, P.lx); this.extend(this.parts.armR, mv, 'armR', f, P.rx);
    const upd = (q: PartModel | undefined, a: number) => { if (q?.update) { st.active = a; q.update(st); } };
    upd(this.parts.armL, this.activeL); upd(this.parts.armR, this.activeR); upd(this.parts.head, this.activeH); upd(this.parts.base, this.activeB); upd(this.parts.back, this.activeK); upd(this.parts.hat, 0);
    this.body.update(running, time);
    this.body.root.visible = ov?.visible ?? true;
    this.body.root.updateMatrixWorld(true);
    this.body.head.getWorldPosition(this.headPos);
    this.parts.head?.muzzle?.getWorldPosition(this.muzzle); this.parts.back?.muzzle?.getWorldPosition(this.nozzle);
    this.trail(this.trailL, this.parts.armL, this.tipL, mv, 'armL', f, dt); this.trail(this.trailR, this.parts.armR, this.tipR, mv, 'armR', f, dt);

    // contact shadow
    const hi = Math.max(0, 1 - y / 2.4), s = (1.15 + 0.35 * (1 - hi)) * sc * (0.75 + 0.25 * Math.min(1, this.mass)) * (big > 0 ? 1.5 : 1);
    this.shadow.position.set(x, 0.012, ov?.z ?? 0); this.shadow.scale.set(s, 1, s * 0.72); (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.75 * hi; this.shadow.visible = ov?.visible ?? true;
  }

  /** boxing glove: the spring shoots out as far as the hit box reaches */
  private extend(p: PartModel | undefined, mv: Move | null, part: string, f: Fighter, hand: number) {
    const fn = p?.object.userData.extend as ((m: number) => void) | undefined;
    if (!fn) return;
    if (!mv || mv.part !== part || !mv.hits.length) { fn(0); return; }
    const h = mv.hits[0], b = (typeof h.box[0] === 'number' ? h.box : (h.box as number[][])[0]) as number[], up = b[3] > 2.2;
    const want = Math.max(0, (up ? b[3] - 1.45 : b[2] - hand) - 0.42);
    fn(want * smooth(mv.first - 4, mv.first, f.mt) * (1 - smooth(mv.last + 1, mv.last + 10, f.mt)));
  }

  private trail(t: TrailFx, p: PartModel | undefined, tip: THREE.Vector3, mv: Move | null, part: 'armL' | 'armR', f: Fighter, dt: number) {
    const arm = part === 'armL' ? this.body.armL : this.body.armR;
    if (p?.tip && p.hilt) { p.tip.getWorldPosition(tip); p.hilt.getWorldPosition(hilt); } else { arm.hand.getWorldPosition(tip); arm.fore.getWorldPosition(hilt); hilt.lerp(tip, 0.55); }
    const on = !!this.override?.trail?.includes(part === 'armL' ? 'L' : 'R') || (!!mv && mv.part === part && f.mt >= mv.first - 4 && f.mt <= mv.last + 2 && mv.hits.length > 0);
    if (on) t.setStyle(f.slot === 'rage3' ? 'rage' : f.overdrive ? 'ex' : TRAIL[this.def.loadout[part]] ?? 'plain');
    t.push(hilt, tip, on, f.hitstop > 0 ? 0 : dt);
  }

  // ---------------------------------------------------------------------------------------------- events

  hit(e: Extract<GameEvent, { e: 'hit' }>, f: Fighter): void {
    const strong = e.str / 4;
    this.flash = e.counter ? 1 : 0.55 + strong * 0.3; this.flashColor.setHex(e.effect === 'burn' ? 0xffb060 : e.effect === 'shock' ? 0xc8f0ff : 0xffffff);
    const rel = (e.y - f.y) / (this.body.dims.headY / 1.5), seg: Segment = rel > 1.28 ? 'head' : rel > 0.72 ? 'mid' : 'base';
    const front = e.dir * f.facing < 0 ? 1 : -1;
    tmp.set(front, seg === 'mid' ? (rel - 1.02) * 1.5 : 0.15, 0.35 + (e.combo % 3) * 0.2).normalize();
    this.body.dent(seg, tmp, 0.25 + strong * 0.65);
    // the blow travels through the snowballs
    this.svx += -front * (1.1 + e.str * 0.75); this.svy += e.launch ? 1.2 : 0.3;
  }
  heal(amount: number): void { this.body.heal(amount); this.flash = 0.5; this.flashColor.setHex(0x9fe8ff); }
  flashNow(color: number, v = 1): void { this.flash = v; this.flashColor.setHex(color); }

  dispose(): void {
    for (const f of this.detach) f();
    this.unpaintMaps(); this.drop(); this.body?.dispose(); this.giant?.dispose?.(); (this.shadow.material as THREE.Material).dispose(); this.shadow.geometry.dispose(); for (const t of [this.trailL, this.trailR]) { t.clear(); freeTree(t.object); }
    this.group.removeFromParent();
  }
}
/** gives back everything on the graphics card that hangs below an object (shared things are simply uploaded again) */
export function freeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh; m.geometry?.dispose();
    for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { for (const v of Object.values(x)) if ((v as THREE.Texture | null)?.isTexture) (v as THREE.Texture).dispose(); x.dispose(); }
  });
}
const hilt = new THREE.Vector3(), tmp = new THREE.Vector3();
