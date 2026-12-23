// Costumes of the ten regular opponents. Each one is a CostumeSpec (proportions, face, hands) plus a build function
// that dresses the body through the Kit: cloth shells that follow the snow, static props, a label atlas, updates.
import * as THREE from 'three';
import type { CostumeId, Segment } from './contracts.ts';
import { rng } from './mat.ts';
import { armGeos } from './snow/arms.ts';
import { EYE_AZ, EYE_EL } from './snow/face.ts';
import { sph, type ShellBuilder, type ShellVertex, type SnowBall } from './snow/ball.ts';
import { blob, lathe, limb, merge, paint, rbox, slab, tint, tr, uvRect, warp, type G } from './snow/geo.ts';
import type { CostumeDef, Kit } from './snow/kit.ts';
import { TRIP_COSTUMES } from './costumes2.ts';
import { MATSCH_COSTUME } from './matsch.ts';

const D = Math.PI / 180;
const N = new THREE.Vector3(), EX = new THREE.Vector3(), EY = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
const C = (h: number) => new THREE.Color(h);
const sstep = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** azimuth in -180..180, + = camera side */
export const signedAz = (az: number) => (((az + 180) % 360) + 360) % 360 - 180;

/** Put geometry that was modelled around the origin (+Z = out of the surface, +Y = up) onto a ball. */
export function on(g: G, ball: SnowBall | number, az: number, el: number, lift = 0, roll = 0): G {
  sph(az, el, N);
  const a = az * D;
  EX.set(Math.sin(a), 0, -Math.cos(a)); EY.crossVectors(N, EX);
  if (roll) { Q.setFromAxisAngle(N, roll * D); EX.applyQuaternion(Q); EY.applyQuaternion(Q); }
  const R = (typeof ball === 'number' ? ball : ball.radiusAt(N.x, N.y, N.z)) + lift;
  g.applyMatrix4(M.makeBasis(EX, EY, N).setPosition(N.x * R, N.y * R, N.z * R));
  return g;
}
/** a point on (or above) the surface of a ball */
export function pt(ball: SnowBall, az: number, el: number, lift = 0): [number, number, number] {
  sph(az, el, N);
  const R = ball.radiusAt(N.x, N.y, N.z) + lift;
  return [N.x * R, N.y * R, N.z * R];
}
/** shell patch over an azimuth / elevation range; fn may change direction, height and colour */
export function patch(sb: ShellBuilder, az0: number, az1: number, el0: number, el1: number, nu: number, nv: number, fn: (az: number, el: number, o: ShellVertex, u: number, v: number) => void, uv?: [number, number, number, number]): void {
  const wrap = Math.abs(az1 - az0) >= 359.9;
  sb.grid(nu, nv, (u, v, o) => { const az = az0 + (az1 - az0) * u, el = el0 + (el1 - el0) * v; sph(az, el, o.dir); fn(az, el, o, u, v); }, { wrapU: wrap, uv, flip: (az1 < az0) !== (el1 < el0) });
}
/** textured card (reads correctly from outside), w x h metres, atlas rectangle in pixels */
export function card(w: number, h: number, rect: [number, number, number, number], curl = 0): G {
  const g = new THREE.PlaneGeometry(w, h, 3, 3);
  if (curl) warp(g, (p) => { p.z += curl * ((p.x / w) ** 2 + (p.y / h) ** 2) * 4 * (p.x * p.y > 0 ? 1 : 0.3); });
  return uvRect(paint(g, 0xffffff, { rough: 0.75 }), rect[0], rect[1], rect[2], rect[3]);
}
interface TextOpts { bg?: string; fg?: string; font?: string; border?: string; rot?: number; pad?: number }
/** fill a rectangle of the atlas and fit lines of text into it */
export function label(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lines: string[], o: TextOpts = {}): void {
  g.save();
  if (o.bg) { g.fillStyle = o.bg; g.fillRect(x, y, w, h); }
  if (o.border) { g.strokeStyle = o.border; g.lineWidth = 6; g.strokeRect(x + 5, y + 5, w - 10, h - 10); }
  g.translate(x + w / 2, y + h / 2); if (o.rot) g.rotate(o.rot * D);
  const pad = o.pad ?? 0.86, lh = (h * pad) / lines.length;
  g.fillStyle = o.fg ?? '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((t, i) => {
    let size = lh * 0.92;
    const font = o.font ?? "Anton, 'Arial Black', Impact, 'DejaVu Sans', sans-serif";
    g.font = `900 ${size}px ${font}`;
    const tw = g.measureText(t).width;
    if (tw > w * pad) { size *= (w * pad) / tw; g.font = `900 ${size}px ${font}`; }
    g.fillText(t, 0, (i - (lines.length - 1) / 2) * lh);
  });
  g.restore();
}
export const HAND = "'Comic Sans MS', 'Comic Neue', 'Chalkboard SE', 'DejaVu Sans', cursive";
/** things on the lower ball that must not roll with it (trousers) */
export function upright(k: Kit, o: THREE.Object3D): void { k.onUpdate(() => { o.quaternion.copy(k.body.base.quaternion).invert(); }); }
/** band of cloth around the lower ball that does not follow the snow (it is counter-rotated), el0 > el1 */
export function trousers(R: number, el0: number, el1: number, seg = 30): G {
  const prof: [number, number][] = [];
  prof.push([Math.cos((el1 - 3) * D) * R * 0.99, Math.sin((el1 - 3) * D) * R * 0.99]);
  for (let i = 0; i <= 10; i++) { const e = (el1 + (el0 - el1) * (i / 10)) * D; prof.push([Math.cos(e) * R * 1.075, Math.sin(e) * R * 1.075]); }
  prof.push([Math.cos((el0 + 5) * D) * R * 0.97, Math.sin((el0 + 5) * D) * R * 0.97]);
  return lathe(prof, seg);
}
/** shirt-like shell on the middle ball */
export function shirt(k: Kit, el0: number, el1: number, gap: number, fn: (a: number, el: number, o: ShellVertex, u: number, v: number) => void, nu = 44, nv = 10): void {
  patch(k.shell('mid'), gap, 360 - gap, el0, el1, nu, nv, (az, el, o, u, v) => { o.h = 0.016; fn(signedAz(az), el, o, u, v); });
}
/** hair / hat shell on the head: `low(a)` gives the lower edge (elevation) for the signed azimuth a */
export function scalp(k: Kit, low: (a: number) => number, fn: (a: number, el: number, o: ShellVertex, v: number) => void, nu = 36, nv = 7): void {
  k.shell('head').grid(nu, nv, (u, v, o) => {
    const az = u * 360, a = signedAz(az), e0 = low(a), el = e0 + (89 - e0) * v;
    sph(az, el, o.dir); o.h = 0.02;
    fn(a, el, o, v);
  }, { wrapU: true });
}

// ---------------------------------------------------------------------------------------------------------------
const paul: CostumeDef = {
  spec: {
    dims: { baseR: 0.42, midR: 0.315 },
    face: {
      bags: 0x7d70a8, pupil: 0xc3d3ea, browThick: 0.8,
      faces: {
        neutral: { e: { top: 0.28, tilt: -0.14, py: -0.3, px: 0.08, ps: 0.24 }, b: { a: -15, y: 0.012 }, m: { w: 0.46, curve: -0.25, wob: 0.6, shift: 9 } },
        grin: { e: { top: 0.4, tilt: -0.1, bot: -0.3, arc: 0.3 }, b: { a: -10, y: 0.02 }, m: { w: 0.7, curve: 0.6, open: 0.03, tu: 1, bias: 0.2, wob: 0.4 } },
        smug: { e: { top: 0.3, tilt: -0.1 }, b: { a: -8, y: 0.01 }, m: { w: 0.5, curve: 0.3, skew: 0.3, shift: 9 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, base = k.ball.base, head = k.ball.head;
    const tex = k.atlas((g) => {
      // badge
      g.fillStyle = '#f4f4f4'; g.fillRect(16, 16, 200, 264);
      label(g, 16, 16, 200, 62, ['INTERN'], { bg: '#e3000f', fg: '#fff' });
      g.fillStyle = '#b9c4d2'; g.fillRect(66, 92, 100, 96); g.fillStyle = '#8a94a6';
      g.beginPath(); g.arc(116, 128, 24, 0, 7); g.fill(); g.beginPath(); g.arc(116, 196, 44, Math.PI, 0); g.fill();
      label(g, 16, 190, 200, 44, ['PAUL (?)'], { fg: '#111' });
      label(g, 16, 232, 200, 44, ['salary:', 'experience'], { fg: '#555' });
      // sticky notes
      label(g, 232, 16, 128, 128, ['TODO:', 'every-', 'thing'], { bg: '#ffe100', fg: '#222', font: HAND, rot: -4 });
      label(g, 376, 16, 128, 128, ['ASAP', '!!!'], { bg: '#ff8fc7', fg: '#222', font: HAND, rot: 5 });
      label(g, 232, 160, 128, 128, ['KICK', 'ME'], { bg: '#9dff8a', fg: '#222', font: HAND, rot: 3 });
      label(g, 376, 160, 128, 128, ['pls fix', 'by 9am', ':)'], { bg: '#ffe100', fg: '#222', font: HAND, rot: -6 });
      // cup sleeve
      label(g, 16, 300, 320, 110, ['INTERN FUEL', 'your only benefit'], { bg: '#7a4a22', fg: '#ffe9c4' });
    });
    // lanyard: two straps from the neck to the badge
    for (const s of [1, -1]) k.shell('mid').grid(12, 2, (u, v, o) => {
      sph(s * (50 - 45 * u) + (v - 0.5) * 9, 60 - 68 * u, o.dir); o.h = 0.012; o.rough = 0.6;
      o.color.set(Math.floor(u * 14) % 4 === 0 ? 0xffffff : 0xff5a1f);
    });
    const props: G[] = [];
    props.push(on(card(0.15, 0.2, [16, 16, 200, 264]), mid, 1, -14, 0.022, 7));
    props.push(paint(on(rbox(0.04, 0.03, 0.02, 0.006), mid, 1, 3, 0.02), 0xb9c4d2, { rough: 0.3, metal: 1 }));
    // the cup lives in a hole in his side: free cup holder
    const cup = paint(lathe([[0, 0], [0.044, 0], [0.058, 0.16], [0.062, 0.164], [0.062, 0.176], [0.05, 0.182], [0.046, 0.196], [0.02, 0.2], [0, 0.2]], 16), 0xfdfdfd, { rough: 0.6 });
    tint(cup, (_x, y, _z, c) => { if (y > 0.162) c.set(0x2a2018); });
    const sleeve = uvRect(paint(new THREE.CylinderGeometry(0.057, 0.05, 0.075, 16, 1, true).translate(0, 0.09, 0), 0xffffff, { rough: 0.8 }), 16, 300, 320, 110);
    const stir = paint(limb([[0.02, 0.19, 0], [0.03, 0.27, 0.01]], 0.004, { radial: 4 }), 0xc8a070);
    props.push(on(tr(merge([cup, sleeve, stir]), 0, -0.06, 0.0, 62, 0, 0), mid, 78, -16, 0.0));
    // sticky notes all over him
    const notes: [SnowBall, Segment, number, number, number, [number, number, number, number]][] = [
      [mid, 'mid', 128, 14, 12, [232, 16, 128, 128]], [mid, 'mid', 180, 8, -8, [232, 160, 128, 128]],
      [base, 'base', 38, 22, -10, [376, 16, 128, 128]], [base, 'base', 105, 30, 8, [376, 160, 128, 128]], [head, 'head', 150, 22, 14, [232, 16, 128, 128]],
    ];
    const bySeg: Record<Segment, G[]> = { base: [], mid: props, head: [] };
    for (const [b, s, az, el, roll, r] of notes) bySeg[s].push(on(card(0.12, 0.12, r, 0.02), b, az, el, 0.012, roll));
    for (const s of ['base', 'mid', 'head'] as const) if (bySeg[s].length) k.add(s, bySeg[s], { map: tex });
  },
};

// ---------------------------------------------------------------------------------------------------------------
const sloppy: CostumeDef = {
  spec: {
    dims: { headR: 0.265, midR: 0.31, baseR: 0.45 }, stretch: { mid: [1.06, 1, 0.94], head: [0.97, 1.03, 1.02] },
    snow: { gloss: 0.8, color: 0xf3f0ff, lumps: 0.35 },
    buttons: 0, leaf: false,
    handL: { fingers: 7, wild: true }, handR: { fingers: 7, wild: true },
    face: {
      eyes: [
        { az: -33, el: 18, size: 0.92, side: 0, brow: true }, { az: 43, el: 8, size: 1.2, side: 1, brow: true, roll: -8 },
        { az: 9, el: 44, size: 0.66, side: 1, brow: false, roll: 24 },
      ],
      skew: [10, 4, -7], nose2: true, pupil: 0x4fffe0, mouthScale: 1.12, noseAz: -6, noseEl: 1,
      all: { e: { tilt: 0, top: 1.3 } },
      faces: {
        neutral: { e: { ps: 0.2, px: 0 }, eL: { px: 0.3, py: 0.2 }, bL: { a: -12, y: 0.02 }, bR: { a: 20, y: -0.006 }, m: { w: 1.22, curve: 0.95, open: 0.055, bias: 0.3, tu: 1, tl: 1, round: 0.45, shift: 6 } },
        angry: { e: { top: 1.3, ps: 0.14 }, m: { w: 1.2, curve: 0.9, open: 0.06, tu: 1, tl: 1 } },
        pain: { m: { w: 1.1, curve: 0.8, open: 0.07, tu: 1, tl: 1, wob: 0.9 } },
        sad: { e: { top: 1.3 }, m: { w: 1.0, curve: 0.9, open: 0.03, tu: 1, tl: 1 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, head = k.ball.head;
    const tex = k.atlas((g) => {
      label(g, 0, 440, 512, 72, ['CERTIFIED HUMAN-MADE \u2713  NOT A ROBTO \u2713  HANDS: NORMAL \u2713'], { bg: '#ffe100', fg: '#e3000f', pad: 0.95 });
      label(g, 16, 16, 220, 120, ['MERY', 'CHRISMAS'], { bg: '#1f7a3d', fg: '#fff', border: '#ffe100' });
    });
    // sash from the shoulder to the hip, like a pageant winner
    k.shell('mid').grid(48, 2, (u, v, o) => {
      sph(u * 360, (v - 0.5) * 17, o.dir);
      const y = o.dir.y, z = o.dir.z, c = Math.cos(-38 * D), s = Math.sin(-38 * D);
      o.dir.y = y * c - z * s; o.dir.z = y * s + z * c;
      o.h = 0.02; o.rough = 0.45;
    }, { wrapU: true, uv: [512, 440, -512, 72] });
    // melting buttons: too many, in the wrong places, running down
    const tar: G[] = [];
    const spots: [number, number][] = [[6, 30], [-4, 8], [9, -14], [70, 4], [-30, -30], [1, -38]];
    spots.forEach(([az, el], i) => {
      tar.push(on(tr(blob(0.042, 2, 0.12, i), 0, 0, 0, 0, 0, 0, 1 + (i % 2) * 0.3, 1, 0.45), mid, az, el, 0.004));
      const n = 2 + (i % 3);
      for (let d = 0; d < n; d++) {
        const a0 = az + (d - (n - 1) / 2) * 5.5, len = 9 + ((i * 7 + d * 5) % 11);
        tar.push(limb([pt(mid, a0, el - 3, 0.006), pt(mid, a0 + 0.6, el - len * 0.5, 0.007), pt(mid, a0 - 0.4, el - len, 0.008)], [0.012, 0.008, 0.012], { radial: 5, steps: 6 }));
      }
    });
    k.add('mid', paint(merge(tar), 0x0e0f14, { rough: 0.1 }));
    // an arm where no arm belongs, with a hand on a hand
    const a = armGeos({ upper: 0.3, fore: 0.27, hand: { fingers: 7, wild: true }, seed: 9, side: 1, leaf: false });
    const fore = tr(merge([a.fore, tr(a.hand, 0, 0.27, 0, 0, 40, 0)]), 0, 0.3, 0, 0, 0, -58);
    const arm3 = k.add('head', on(tr(merge([a.upper, fore]), 0, 0, 0, 90, 0, 0), head, 158, 52, -0.05, 30));
    // a human ear, lovingly rendered, on the cheek
    const ear = paint(merge([tr(new THREE.TorusGeometry(0.045, 0.017, 6, 12, Math.PI * 1.5), 0, 0.005, 0.01, 0, 0, 110), tr(blob(0.022, 1), 0.012, -0.045, 0.012), tr(blob(0.028, 1), 0, 0.005, 0, 0, 0, 0, 1, 1.3, 0.4)]), 0xeeb08c, { rough: 0.5 });
    tint(ear, (x, y, _z, c) => { if (Math.hypot(x, y) < 0.03) c.multiplyScalar(0.7); });
    const sign = card(0.2, 0.11, [16, 16, 220, 120]);
    k.add('head', [on(ear, head, 96, -4, 0.0, -10), on(sign, head, 205, 14, 0.012, -12)], { map: tex });
    // the watermark of the stock site nobody paid
    k.onUpdate((_dt, t) => {
      const g = Math.floor(t * 7) % 23 === 0 ? 1 : 0; // glitch frames
      arm3.rotation.set(Math.sin(t * 2.3) * 0.12 + g * 0.3, Math.sin(t * 1.7) * 0.1, g * -0.25);
    });
  },
};

// ---------------------------------------------------------------------------------------------------------------
const klaus: CostumeDef = {
  spec: {
    buttons: 0,
    face: {
      pupil: 0xa6ff3a, browThick: 0.9,
      faces: {
        neutral: { e: { top: 0.9, tilt: -0.25, ps: 0.22 }, b: { a: -16, y: 0.02 }, m: { w: 0.62, curve: -0.35, open: 0.05, tu: 0.7, round: 0.5, shift: 12 } },
        smug: { m: { w: 0.7, curve: 0.5, skew: 0.5, shift: 10 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, R = k.dims.baseR, floor = -k.dims.baseY;
    const tex = k.atlas((g) => {
      g.fillStyle = '#b98b56'; g.fillRect(16, 16, 480, 320);
      label(g, 16, 16, 480, 320, ['NO MORE', 'SUMMER!'], { fg: '#16130f', font: HAND, rot: -3, pad: 0.8 });
      g.fillStyle = '#e3000f'; g.font = `900 34px ${HAND}`; g.fillText('(pls)', 380, 318);
      g.fillStyle = '#b98b56'; g.fillRect(16, 352, 300, 150);
      label(g, 16, 352, 300, 150, ["I'M WITH", 'STUPID \u2192'], { fg: '#16130f', font: HAND, rot: 2 });
      label(g, 330, 352, 170, 150, ['MEGA', 'GLUE', 'holds: roads,', 'art, grudges'], { bg: '#ffe100', fg: '#e3000f' });
    });
    // hi-vis vest: neon, reflective bands, orange piping
    shirt(k, -58, 43, 15, (a, el, o, u, v) => {
      o.color.set(0xd6ff1f); o.rough = 0.6; o.glow = 0.16;
      if ((el > -34 && el < -24) || (el > -8 && el < 2) || (Math.abs(Math.abs(a) - 48) < 5.5 && el > -8)) { o.color.set(0xeef3f8); o.metal = 0.75; o.rough = 0.22; o.glow = 0.1; }
      if (u < 0.035 || u > 0.965 || v < 0.1 || v > 0.92) { o.color.set(0xff6a00); o.glow = 0.2; o.metal = 0; }
    });
    // the sign: rammed into his back, towers over him
    const stick = paint(limb([[-0.2, 0.0, -0.06], [-0.3, 0.4, -0.05], [-0.38, 0.98, -0.04]], [0.022, 0.02, 0.018], { radial: 6, knots: 2 }), 0x8a6238, { rough: 0.85 });
    const board = paint(warp(rbox(0.6, 0.4, 0.016, 0.004), (p) => { p.z += Math.sin(p.x * 9) * 0.008; if (p.x > 0.24 && p.y > 0.14) p.z -= 0.03; }), 0xa87c48, { rough: 0.9 });
    const front = tr(card(0.6, 0.4, [16, 16, 480, 320]), 0, 0, 0.012), back = tr(card(0.6, 0.4, [16, 352, 300, 150]), 0, 0, -0.012, 0, 180, 0);
    const tape = paint(tr(rbox(0.1, 0.045, 0.004, 0.001), 0.02, 0.185, 0.016, 0, 0, 12), 0xd9d2c0, { rough: 0.5 });
    const sign = k.add('mid', [stick, tr(merge([board, front, back, tape]), -0.37, 0.86, -0.04, 0, 34, 5)], { map: tex });
    k.onUpdate((_dt, t) => { sign.rotation.z = Math.sin(t * 1.9) * 0.02; });
    // glued to the road: a puddle, strands up the ball, the empty tube
    const puddle = warp(lathe([[0, 0.012], [R * 1.1, 0.016], [R * 1.42, 0.012], [R * 1.52, 0.004], [R * 1.54, -0.004]], 30), (p) => {
      const a = Math.atan2(p.z, p.x), k2 = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 7) + 0.05 * Math.sin(a * 11 + 2), r = Math.hypot(p.x, p.z);
      if (r > R * 0.9) { p.x *= k2; p.z *= k2; }
    });
    const glueC = { rough: 0.22, glow: 0.14 };
    const tube = warp(tr(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 14, 4), 0, 0, 0, 0, 0, 90), (p) => { const t = (p.x + 0.15) / 0.3; p.y *= 0.25 + 0.75 * t; p.z *= 1.25 - 0.25 * t; });
    const tubeG = uvRect(paint(tube, 0xffffff, { rough: 0.35 }), 330, 352, 170, 150);
    const capG = paint(tr(lathe([[0.022, 0], [0.03, 0.01], [0.03, 0.05], [0.014, 0.055], [0, 0.055]], 10), 0.15, 0, 0, 0, 0, -90), 0xe3000f, { rough: 0.4 });
    const blobG = paint(tr(blob(0.05, 2, 0.2, 2), 0.24, -0.04, 0, 0, 0, 0, 1.4, 0.5, 1), 0xf6f0d2, glueC);
    // the puddle stays flat on the road while the ball rolls
    upright(k, k.add('base', [tr(paint(puddle, 0xf6f0d2, glueC), 0, floor, 0), tr(merge([tubeG, capG, blobG]), R * 1.05, floor + 0.075, R * 0.72, 0, 35, 0)], { map: tex }));
    patch(k.shell('base'), 0, 360, -89, -30, 40, 5, (az, _el, o, _u, v) => {
      const top = -40 + 13 * Math.sin(az * D * 3) + 8 * Math.sin(az * D * 8 + 1) + 6 * Math.sin(az * D * 13);
      sph(az, lerp(-89, top, v), o.dir);
      o.h = 0.014 + 0.012 * (1 - v); o.color.set(0xf6f0d2); o.rough = 0.22; o.glow = 0.28;
    });
    // beanie with a fold, knitted by his flat-share
    scalp(k, () => 42, (a, el, o, v) => {
      o.h = v < 0.22 ? 0.034 : 0.02; o.rough = 0.95;
      o.color.set(v < 0.22 ? 0x2f5d3a : Math.floor(el / 9) % 2 ? 0x3f7d4f : 0x2f5d3a).multiplyScalar(0.85 + 0.15 * Math.sin(a * 1.9));
    }, 32, 8);
    k.add('head', paint(tr(blob(0.06, 2, 0.2, 4), -0.02, k.dims.headR + 0.045, 0), 0xe8e2cf, { rough: 1 }));
    void mid;
  },
};

// ---------------------------------------------------------------------------------------------------------------
const karen: CostumeDef = {
  spec: {
    buttons: 0, leaf: false,
    face: {
      pupil: 0x8fe3ff, lips: 0xd4103c, lashes: 0x15161c, mouthScale: 1.42, browThick: 0.55, brow: 0x7a5524, browScale: 0.95,
      faces: {
        neutral: { e: { top: 0.42, tilt: 0.5, ps: 0.2 }, b: { a: 20, y: 0.024 }, m: { w: 0.78, curve: -0.7, open: 0.05, tu: 0.9, round: 0.4, shift: 8 } },
        angry: { m: { w: 0.95, curve: -0.5, open: 0.085, tu: 1, tl: 0.6, round: 0.45 } },
        grin: { m: { w: 0.9, curve: 0.9, open: 0.05, tu: 1, bias: 0.15 } },
      },
    },
  },
  build(k) {
    const head = k.ball.head;
    const r = rng(5);
    const tex = k.atlas((g) => {
      g.fillStyle = '#c9995a'; g.fillRect(8, 200, 504, 312);
      for (let i = 0; i < 150; i++) {
        const x = 8 + r() * 504, y = 200 + r() * 312, s = 9 + r() * 12;
        g.fillStyle = '#a8651f'; g.beginPath(); g.ellipse(x, y, s * 0.6, s * 0.45, r() * 3, 0, 7); g.fill();
        g.strokeStyle = '#2a1a0e'; g.lineWidth = 4 + r() * 3; g.beginPath(); g.ellipse(x, y, s * 0.75, s * 0.6, r() * 3, r() * 2, r() * 2 + 4.2); g.stroke();
      }
      label(g, 16, 16, 300, 90, ['MANAGER?'], { bg: '#fff', fg: '#e3000f', border: '#e3000f' });
    });
    // leopard top
    patch(k.shell('mid'), 0, 360, -62, 40, 40, 9, (_az, _el, o) => { o.h = 0.016; o.rough = 0.55; }, [512, 200, -504, 312]);
    // the haircut: long at the front and on the camera side, stacked and spiky at the back
    scalp(k, (a) => {
      const side = sstep(52, 78, Math.abs(a)), back = sstep(118, 165, Math.abs(a));
      return lerp(50, lerp(a > 0 ? -60 : -30, 2, back), side);
    }, (a, _el, o, v) => {
      const side = sstep(52, 78, Math.abs(a)), back = sstep(118, 165, Math.abs(a));
      o.h = 0.034 + 0.05 * Math.pow(1 - v, 1.6) * side * (1 - back * 0.5) + back * 0.045 * Math.abs(Math.sin(a * D * 8)) * (1 - v * 0.6) + 0.012 * Math.sin(a * D * 5 + v * 4);
      o.color.set(0xf0cc62).lerp(C(0xfff3c0), 0.5 + 0.5 * Math.sin(a * 0.55 + v * 3)).lerp(C(0x9a7634), sstep(0.8, 1, v) * 0.8);
      o.rough = 0.45;
    }, 40, 8);
    // sunglasses pushed up into the hair
    const lens = (z: number) => tr(blob(0.062, 2), 0, 0, z, 0, 0, 0, 0.35, 0.8, 1);
    const shades = merge([paint(merge([lens(0.068), lens(-0.068)]), 0x0c0d12, { rough: 0.05, metal: 0.6 }), paint(merge([tr(rbox(0.012, 0.012, 0.03, 0.004), 0, 0.01, 0), limb([[0, 0.01, 0.12], [-0.1, 0.0, 0.16], [-0.16, -0.03, 0.17]], 0.006, { radial: 4 }), limb([[0, 0.01, -0.12], [-0.1, 0.0, -0.16], [-0.16, -0.03, -0.17]], 0.006, { radial: 4 })]), 0xffc93c, { rough: 0.25, metal: 1 })]);
    const R = k.dims.headR + 0.07;
    k.add('head', [tr(shades, Math.cos(64 * D) * R, Math.sin(64 * D) * R, 0, 0, 0, 64 - 90 + 68), on(card(0.16, 0.05, [16, 16, 300, 90]), head, 150, -8, 0.05, 8)], { map: tex });
    // handbag in the crook of the heavy arm, swinging
    const sh = paint(rbox(0.22, 0.16, 0.085, 0.022), 0xe3000f, { rough: 0.3 });
    tint(sh, (x, y, _z, c) => { c.multiplyScalar(0.82 + 0.18 * Math.abs(Math.sin(x * 70) * Math.sin(y * 70))); });
    const hp: [number, number, number][] = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; hp.push([Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0]); }
    const strap = paint(merge([limb(hp, 0.009, { radial: 5, steps: 16 }), limb([[0.075, 0, 0], [0.08, -0.1, 0]], 0.009, { radial: 5 }), limb([[-0.075, 0, 0], [-0.08, -0.1, 0]], 0.009, { radial: 5 })]), 0x7a0a1c, { rough: 0.4 });
    const gold = paint(merge([tr(rbox(0.05, 0.035, 0.02, 0.006), 0, -0.13, 0.045), tr(blob(0.014, 1), 0.08, -0.1, 0.02), tr(blob(0.014, 1), -0.08, -0.1, 0.02)]), 0xffc93c, { rough: 0.2, metal: 1 });
    const bag = k.add('foreR', merge([tr(sh, 0, -0.185, 0), strap, gold]));
    bag.position.set(0, 0.1, 0);
    const inv = new THREE.Matrix4(), down = new THREE.Vector3(), tq = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0);
    k.onUpdate((dt, t) => {
      const p = bag.parent!;
      p.updateWorldMatrix(true, false);
      down.set(Math.sin(t * 3.1) * 0.1, -1, Math.sin(t * 2.3) * 0.06).transformDirection(inv.copy(p.matrixWorld).invert());
      bag.quaternion.slerp(tq.setFromUnitVectors(DOWN, down), 1 - Math.exp(-dt * 9));
    });
  },
};

// ---------------------------------------------------------------------------------------------------------------
const chad: CostumeDef = {
  spec: {
    dims: { baseR: 0.3, midR: 0.45, headR: 0.215 }, stretch: { mid: [0.96, 1, 1.18] }, shoulder: [0.36, 1.07],
    armThick: 1.45, buttons: 0, leaf: false, snow: { color: 0xf2d6ba },
    face: {
      pupil: 0x8fe3ff, browThick: 1.5, browScale: 1.05, mouthScale: 1.22,
      eyes: [{ az: -36, el: 16, size: 0.88, side: 0, brow: true }, { az: 36, el: 16, size: 0.88, side: 1, brow: true }],
      faces: {
        neutral: { e: { top: 0.36, tilt: 0.3 }, b: { a: 16 }, m: { w: 1.0, curve: 0.8, open: 0.05, bias: 0.15, tu: 1, shift: 6 } },
        smug: { m: { w: 0.9, curve: 0.7, open: 0.03, tu: 1, bias: 0.15, skew: 0.5 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid;
    const tex = k.atlas((g) => { label(g, 16, 16, 400, 220, ['DO YOU EVEN', 'DRIFT?'], { bg: '#15161c', fg: '#fff' }); label(g, 16, 260, 300, 150, ['WHEY', 'TOO MUCH', '200% protein'], { bg: '#e3000f', fg: '#ffe100' }); });
    // muscles made of snow: pecs, abs, shoulders, biceps, forearms
    const pec = (s: number) => on(tr(blob(0.2, 3), 0, 0, 0, 0, 0, 0, 1, 0.82, 0.52), mid, s * 27, 16, -0.035, s * -8);
    const body: G[] = [pec(1), pec(-1)];
    k.addSnow('mid', body);
    for (const s of ['L', 'R'] as const) {
      const z = s === 'R' ? 1 : -1;
      k.addSnow(`upper${s}`, [tr(blob(0.112, 3, 0.05, 2), 0, 0.0, 0.01 * z, 0, 0, 0, 1, 1, 1), tr(blob(0.105, 3, 0.05, 5), 0.03, 0.2, 0, 0, 0, 0, 1.05, 1.3, 1)]);
      k.addSnow(`fore${s}`, [tr(blob(0.09, 3, 0.05, 7), 0.0, 0.12, 0, 0, 0, 0, 1, 1.45, 1)]);
      // the vein
      k.add(`upper${s}`, paint(limb([[0.1, 0.08, 0.05 * z], [0.135, 0.17, 0.02 * z], [0.125, 0.25, 0.045 * z], [0.1, 0.31, 0.03 * z]], [0.008, 0.01, 0.009, 0.006], { radial: 5, steps: 10 }), 0x6f9fe0, { rough: 0.5 }), { shadow: false });
    }
    // stringer tank top: low cut so the pecs show
    const sb = k.shell('mid');
    patch(sb, 0, 360, -74, -12, 40, 6, (az, el, o) => { const a = signedAz(az); o.h = 0.018; o.color.set(0x15161c); o.rough = 0.6; if (el > -22 && Math.abs(a) < 70) sph(az, el - 14 * Math.cos(a * D * 1.28) * sstep(-30, -12, el), o.dir); });
    for (const s of [1, -1]) sb.grid(16, 2, (u, v, o) => {
      const th = (-16 + 212 * u) * D;
      o.dir.set(Math.cos(th), Math.sin(th), s * (0.62 + (v - 0.5) * 0.2)); o.h = 0.018; o.color.set(0x15161c); o.rough = 0.6;
    }, { flip: s > 0 });
    patch(sb, -34, 34, -60, -26, 8, 4, (_a, _e, o) => { o.h = 0.024; }, [416, 16, -400, 220]);
    // headband with flying ends
    patch(k.shell('head'), 0, 360, 45, 60, 28, 2, (_a, _e, o) => { o.h = 0.016; o.color.set(0xe02030); o.rough = 0.7; });
    const hr = k.dims.headR;
    k.add('head', paint(merge([tr(blob(0.03, 1), -hr * 0.66, hr * 0.8, 0), limb([[-hr * 0.66, hr * 0.8, 0], [-hr * 1.1, hr * 0.7, 0.03], [-hr * 1.5, hr * 0.42, 0.05]], [0.02, 0.022, 0.018], { radial: 6, squash: 0.3 }), limb([[-hr * 0.66, hr * 0.8, 0], [-hr * 1.05, hr * 0.55, -0.03], [-hr * 1.3, hr * 0.15, -0.04]], [0.02, 0.022, 0.018], { radial: 6, squash: 0.3 })]), 0xe02030, { rough: 0.7 }));
    // shaker in the waistband
    const bottle = paint(lathe([[0, 0], [0.05, 0], [0.056, 0.02], [0.056, 0.15], [0.05, 0.16]], 14), 0xbfe8ff, { rough: 0.15 });
    tint(bottle, (_x, y, _z, c) => { if (y < 0.1) c.set(0xff9ec4); });
    const lid = paint(merge([lathe([[0.058, 0.155], [0.06, 0.2], [0.04, 0.215], [0, 0.215]], 14), tr(rbox(0.03, 0.03, 0.03, 0.008), 0.03, 0.225, 0)]), 0x15161c, { rough: 0.4 });
    const lab = uvRect(paint(new THREE.CylinderGeometry(0.0575, 0.0575, 0.08, 14, 1, true).translate(0, 0.075, 0), 0xffffff, { rough: 0.5 }), 16, 260, 300, 150);
    const pm = pt(mid, 98, -44, 0.03);
    k.add('mid', tr(merge([bottle, lid, lab]), pm[0], pm[1] - 0.03, pm[2], 12, 200, 0), { map: tex });
  },
};

// ---------------------------------------------------------------------------------------------------------------
const harry: CostumeDef = {
  spec: {
    buttons: 0, leaf: false, handL: { kind: 'diamond' }, handR: { kind: 'diamond' },
    face: {
      pupil: 0xff2a2a, browThick: 0.9,
      faces: { neutral: { b: { a: 6, y: 0.034 }, bR: { a: -6, y: 0.045 }, m: { w: 0.78, curve: 0.6, skew: 0.55, shift: 10 } }, sad: { m: { w: 0.6, curve: -1, wob: 0.8, shift: 12 } } },
    },
  },
  build(k) {
    const mid = k.ball.mid, head = k.ball.head, hood = 0x35285e;
    const tex = k.atlas((g) => {
      g.fillStyle = '#2a2050'; g.fillRect(8, 8, 496, 300);
      // the chart: to the moon, then not
      g.strokeStyle = '#3aff8a'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, 250); g.lineTo(90, 220); g.lineTo(140, 235); g.lineTo(210, 120); g.lineTo(260, 60); g.stroke();
      g.strokeStyle = '#ff2a3d'; g.beginPath(); g.moveTo(260, 60); g.lineTo(300, 150); g.lineTo(330, 130); g.lineTo(400, 270); g.lineTo(480, 292); g.stroke();
      label(g, 250, 20, 250, 110, ['HODL'], { fg: '#ffc93c' });
      label(g, 16, 320, 180, 180, ['$NOW'], { bg: '#ffc93c', fg: '#7a4a00' });
      g.strokeStyle = '#7a4a00'; g.lineWidth = 10; g.beginPath(); g.arc(106, 410, 80, 0, 7); g.stroke();
    });
    // hoodie with kangaroo pocket
    const sb = k.shell('mid');
    patch(sb, 0, 360, -68, 47, 44, 10, (az, el, o, _u, v) => {
      const a = signedAz(az), pocket = Math.abs(a) < 44 && el > -56 && el < -28;
      o.h = 0.02 + (pocket ? 0.014 : 0) + (v < 0.1 ? 0.008 : 0); o.rough = 0.92;
      o.color.set(hood).multiplyScalar(pocket ? 1.25 : v < 0.1 ? 0.7 : 1);
      if (Math.abs(a) < 2.5 && el > -28) o.color.set(0x15161c);
    });
    patch(sb, -36, 36, -24, 26, 8, 6, (_a, _e, o) => { o.h = 0.026; o.rough = 0.6; }, [504, 8, -496, 300]);
    // hood up: sides and back first, then the top with its thick rim
    const hs = k.shell('head');
    patch(hs, 66, 294, -72, 89, 26, 9, (az, el, o, u) => {
      const a = signedAz(az), front = Math.min(u, 1 - u);
      o.h = 0.03 + 0.032 * Math.exp(-((front / 0.1) ** 2)) + 0.04 * Math.exp(-(((Math.abs(a) - 180) / 50) ** 2)) * sstep(20, 70, el);
      o.color.set(hood).multiplyScalar(0.88 + 0.12 * Math.sin(a * 0.3 + el * 0.2)); o.rough = 0.92;
    });
    patch(hs, -74, 74, 56, 89, 12, 4, (_az, _el, o, _u, v) => { o.h = 0.036 + 0.03 * (1 - sstep(0, 0.45, v)); o.color.set(hood).multiplyScalar(0.95); o.rough = 0.92; });
    // drawstrings, chain, coin
    const strings: G[] = [];
    for (const s of [1, -1]) {
      strings.push(limb([pt(mid, s * 15, 46, 0.03), pt(mid, s * 14, 28, 0.034), pt(mid, s * 12 + 2, 6 - s * 4, 0.034)], 0.008, { radial: 5, steps: 8 }));
      strings.push(tr(blob(0.014, 1), ...pt(mid, s * 12 + 2, 4 - s * 4, 0.034)));
    }
    const chainPts: [number, number, number][] = [];
    for (let i = 0; i <= 14; i++) { const u = i / 14; chainPts.push(pt(mid, -46 + 92 * u, 46 - 50 * Math.sin(Math.PI * u), 0.04)); }
    const chain = paint(limb(chainPts, 0.019, { radial: 6, steps: 42, knots: 0 }), 0xffc93c, { rough: 0.2, metal: 1 });
    tint(chain, (_x, _y, _z, c, i) => { c.multiplyScalar(Math.floor(i / 14) % 2 ? 1 : 0.6); });
    const coin = paint(tr(lathe([[0, 0.014], [0.08, 0.014], [0.09, 0.006], [0.09, -0.006], [0.08, -0.014], [0, -0.014]], 20), 0, 0, 0, 90, 0, 0), 0xffc93c, { rough: 0.2, metal: 1 });
    const coinFace = uvRect(paint(new THREE.CircleGeometry(0.078, 20), 0xffffff, { rough: 0.3, metal: 0.8 }), 16, 320, 180, 180).translate(0, 0, 0.0155);
    k.add('mid', [paint(merge(strings), 0xf2f2f2, { rough: 0.8 }), chain, on(merge([coin, coinFace]), mid, 0, -16, 0.055, 6)], { map: tex });
    // laser eyes, the wearable kind
    const R = k.dims.headR;
    const lensG: G[] = [], frame: G[] = [];
    for (const s of [1, -1]) {
      lensG.push(on(rbox(0.145, 0.082, 0.014, 0.006), head, s * EYE_AZ, EYE_EL, 0.05));
      frame.push(limb([pt(head, s * 62, EYE_EL + 2, 0.04), pt(head, s * 82, EYE_EL + 2, 0.045), pt(head, s * 100, EYE_EL, 0.04)], 0.008, { radial: 4 }));
    }
    const bar: [number, number, number][] = [];
    for (let a = -58; a <= 58; a += 14.5) bar.push([Math.cos(a * D) * Math.cos((EYE_EL + 9) * D) * (R + 0.056), Math.sin((EYE_EL + 9) * D) * (R + 0.056), Math.sin(a * D) * Math.cos((EYE_EL + 9) * D) * (R + 0.056)]);
    frame.push(limb(bar, 0.011, { radial: 5, steps: 16 }));
    k.add('head', [paint(merge(lensG), 0xff1a1a, { rough: 0.12, glow: 3.2 }), paint(merge(frame), 0x0c0d12, { rough: 0.3 })]);
  },
};

// ---------------------------------------------------------------------------------------------------------------
const bernd: CostumeDef = {
  spec: {
    buttons: 0, leaf: false,
    face: {
      pupil: 0xcfd8e6, browThick: 1.15, brow: 0x4a3a2c, browScale: 0.9,
      faces: {
        neutral: { e: { top: 0.2, tilt: 0.02, py: -0.15, px: 0.1, ps: 0.24 }, b: { a: 2, y: 0.004 }, m: { w: 0.48, curve: -0.12, shift: 7 } },
        grin: { e: { top: 0.3, tilt: 0.05 }, b: { a: 4 }, m: { w: 0.6, curve: 0.4, shift: 7 } },
        angry: { e: { top: 0.2, tilt: 0.3 }, b: { a: 12 }, m: { w: 0.6, curve: -0.6, shift: 6 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, head = k.ball.head, blue = 0xd8c690, hair = 0x5b4a3a;
    const tex = k.atlas((g) => { label(g, 16, 16, 260, 120, ['DENIED'], { bg: '#f4ecd8', fg: '#c8102e', border: '#c8102e', rot: -6 }); label(g, 16, 160, 200, 260, ['FORM', '27-B/6', '(in triplicate)'], { bg: '#f7f7f2', fg: '#333' }); });
    // short-sleeved shirt with breast pocket
    const sb = k.shell('mid');
    patch(sb, 0, 360, -66, 46, 44, 10, (az, el, o) => {
      const a = signedAz(az), pocket = a > 17 && a < 44 && el > -2 && el < 24;
      o.h = 0.016 + (pocket ? 0.008 : 0); o.rough = 0.8;
      o.color.set(blue).multiplyScalar(pocket && (a < 20 || a > 41 || el < 1) ? 0.72 : 1);
      if (Math.abs(a) < 3) o.color.multiplyScalar(0.8);
      if (el < -56) o.color.set(0x3a2a1c); // belt
    });
    // the tie: too short, too wide, mustard
    sb.grid(4, 14, (u, v, o) => {
      const w = v < 0.12 ? 5.5 : v < 0.86 ? lerp(4, 10.5, (v - 0.12) / 0.74) : lerp(10.5, 0, (v - 0.86) / 0.14);
      const az = (u - 0.5) * 2 * w + 1.5 + v * 3, el = 47 - 66 * v;
      sph(az, el, o.dir); o.h = 0.03; o.rough = 0.5;
      o.color.set(Math.floor((v * 60 + u * 8)) % 4 < 2 ? 0x8a1a2c : 0x3a0a14);
    }, { flip: true });
    const props: G[] = [];
    const pens = [0xe3000f, 0x1a4fd0, 0x15161c];
    pens.forEach((c, i) => { props.push(paint(on(merge([limb([[0, -0.03, 0], [0, 0.05, 0]], 0.007, { radial: 5 }), tr(rbox(0.006, 0.04, 0.006, 0.002), 0, 0.03, 0.009)]), mid, 23 + i * 7, 25, 0.03, (i - 1) * 6), c, { rough: 0.3 })); });
    for (let i = 0; i < 4; i++) props.push(paint(on(tr(blob(0.011, 1), 0, 0, 0, 0, 0, 0, 1, 1, 0.4), mid, 0.5, -12 - i * 14, 0.02), 0xf7f7f2, { rough: 0.4 }));
    props.push(paint(on(rbox(0.07, 0.05, 0.016, 0.006), mid, 0, -61, 0.022), 0xc9a441, { rough: 0.3, metal: 1 }));
    props.push(on(card(0.09, 0.12, [16, 160, 200, 260]), mid, 31, 19, 0.021, -4));
    // the stamp on his belt, loaded
    const stamp = merge([
      paint(lathe([[0, 0.17], [0.03, 0.165], [0.036, 0.14], [0.022, 0.11], [0.018, 0.06], [0.03, 0.04], [0.03, 0.03]], 12), 0x6b4128, { rough: 0.5 }),
      paint(tr(rbox(0.13, 0.03, 0.08, 0.008), 0, 0.018, 0), 0x3a2a1c, { rough: 0.6 }), paint(tr(rbox(0.12, 0.012, 0.07, 0.003), 0, -0.002, 0), 0xc8102e, { rough: 0.7 }),
    ]);
    const sp = pt(mid, 82, -52, 0.08);
    props.push(tr(stamp, sp[0], sp[1] - 0.05, sp[2], 0, 0, 0), tr(card(0.12, 0.055, [16, 16, 260, 120]), sp[0], sp[1] - 0.085, sp[2] + 0.07, -20, 0, 0));
    props.push(paint(limb([pt(mid, 82, -57, 0.02), [sp[0], sp[1] + 0.13, sp[2]]], 0.005, { radial: 4 }), 0x8e98a6, { rough: 0.3, metal: 1 }));
    k.add('mid', props, { map: tex });
    for (const s of ['L', 'R'] as const) k.add(`upper${s}`, tint(paint(lathe([[0.058, -0.03], [0.07, 0.06], [0.084, 0.15], [0.08, 0.156], [0.066, 0.15]], 12), blue, { rough: 0.8 }), (_x, y, _z, c) => { if (y > 0.13) c.multiplyScalar(0.72); }), { double: true });
    // side parting, combed with a ruler
    scalp(k, (a) => lerp(56 + 5 * Math.cos(a * D * 2), lerp(-4, -26, sstep(110, 160, Math.abs(a))), sstep(58, 80, Math.abs(a))), (a, el, o, v) => {
      const part = Math.exp(-(((a - 34) / 5) ** 2)) * sstep(50, 60, el);
      o.h = 0.022 * (1 - part * 0.8) + 0.012 * sstep(34, -60, a) * sstep(0.5, 1, v);
      o.color.set(hair).multiplyScalar(0.8 + 0.25 * Math.abs(Math.sin(a * D * 14 + v * 2))).lerp(C(0x9a8f86), 0.25 * sstep(60, 110, Math.abs(a)));
      o.rough = 0.4;
    }, 40, 8);
    // glasses and moustache
    const fr: G[] = [];
    for (const s of [1, -1]) {
      const loop: [number, number, number][] = [];
      for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), q = Math.max(Math.abs(x), Math.abs(y)); loop.push([(x / q) * 0.074 * (0.82 + 0.18 * q), (y / q) * 0.058 * (0.82 + 0.18 * q), 0]); }
      fr.push(on(limb(loop, 0.0095, { radial: 5, steps: 36, closed: true }), head, s * EYE_AZ, EYE_EL - 1, 0.045));
      fr.push(limb([pt(head, s * 57, EYE_EL + 1, 0.04), pt(head, s * 80, EYE_EL, 0.03), pt(head, s * 98, EYE_EL - 3, 0.02)], 0.007, { radial: 4 }));
    }
    fr.push(limb([pt(head, -21, EYE_EL + 2, 0.05), pt(head, 0, EYE_EL + 5, 0.062), pt(head, 21, EYE_EL + 2, 0.05)], 0.008, { radial: 5 }));
    const stache = merge([on(tr(blob(0.042, 2, 0.1, 2), 0, 0, 0, 0, 0, 0, 1.7, 0.62, 0.55), head, 12, -15, 0.012, 14), on(tr(blob(0.042, 2, 0.1, 3), 0, 0, 0, 0, 0, 0, 1.7, 0.62, 0.55), head, -12, -15, 0.012, -14)]);
    k.add('head', [paint(merge(fr), 0x15161c, { rough: 0.3 }), tint(paint(stache, hair, { rough: 0.7 }), (x, y, z, c) => { c.multiplyScalar(0.75 + 0.3 * Math.abs(Math.sin(z * 260 + y * 40 + x))); })]);
  },
};

// ---------------------------------------------------------------------------------------------------------------
const frostine: CostumeDef = {
  spec: {
    leaf: false,
    face: {
      pupil: 0xff8fe0, lips: 0xff2f7a, lashes: 0x15161c, blush: 0xff8fb5, browThick: 0.5, brow: 0x5a3a2a, browScale: 0.9, mouthScale: 0.95,
      faces: {
        neutral: { e: { top: 0.5, tilt: -0.18, ps: 0.3, px: -0.1, py: 0.05 }, b: { a: -6, y: 0.028 }, m: { w: 0.3, curve: 0.2, open: 0.022, round: 0.6, shift: 13 } },
        grin: { m: { w: 0.85, curve: 0.9, open: 0.05, tu: 1, bias: 0.15 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, base = k.ball.base, pink = 0xff5fa8, R = k.dims.headR;
    const tex = k.atlas((g) => {
      const gr = g.createLinearGradient(0, 16, 0, 376); gr.addColorStop(0, '#ff9de0'); gr.addColorStop(1, '#7a5cff');
      g.fillStyle = gr; g.fillRect(16, 16, 200, 360);
      g.fillStyle = '#eefaff'; g.beginPath(); g.arc(116, 200, 52, 0, 7); g.fill(); g.beginPath(); g.arc(116, 300, 80, Math.PI, 0); g.fill();
      g.fillStyle = '#15161c'; g.beginPath(); g.arc(98, 192, 9, 0, 7); g.arc(134, 192, 9, 0, 7); g.fill(); g.fillStyle = '#ff5fa8'; g.fillRect(74, 140, 84, 26);
      label(g, 24, 24, 86, 38, ['LIVE'], { bg: '#e3000f', fg: '#fff' }); label(g, 116, 24, 96, 38, ['\u25cf 3'], { fg: '#fff' });
      label(g, 16, 316, 200, 56, ['\u2665 like & subscribe'], { fg: '#fff' });
      label(g, 240, 16, 256, 110, ['#AD', '#blessed'], { bg: '#fff', fg: '#ff2f7a', border: '#ff2f7a' });
    });
    // puffer vest
    shirt(k, -52, 43, 13, (_a, el, o, _u, v) => {
      o.h = 0.02 + 0.02 * Math.abs(Math.sin((el + 52) * D * 6.5)); o.rough = 0.3;
      o.color.set(0xffb3d6).multiplyScalar(0.8 + 0.2 * Math.abs(Math.sin((el + 52) * D * 6.5)));
      if (v > 0.93) { o.color.set(0xfdf6ff); o.h = 0.05; o.rough = 1; }
    }, 44, 16);
    // beanie with fold and pompom
    scalp(k, () => 45, (a, el, o, v) => {
      o.h = v < 0.24 ? 0.04 : 0.024; o.rough = 0.95;
      o.color.set(pink).multiplyScalar(0.82 + 0.18 * Math.abs(Math.sin(a * D * 18))); if (v < 0.24) o.color.multiplyScalar(1.12);
      void el;
    }, 36, 8);
    // head-mounted selfie rig: the phone is always in her face
    const rig = paint(merge([
      limb([[0.02, R * 0.86, 0.12], [0.22, R + 0.13, 0.18], [0.5, R + 0.04, 0.2]], [0.012, 0.011, 0.01], { radial: 6, steps: 10 }),
      tr(rbox(0.05, 0.03, 0.05, 0.008), 0.03, R * 0.88, 0.12), tr(blob(0.02, 1), 0.5, R + 0.04, 0.2),
    ]), 0x2a2d3a, { rough: 0.35, metal: 0.6 });
    const phoneBody = paint(rbox(0.016, 0.2, 0.105, 0.007), 0xff8fc7, { rough: 0.25 });
    const screen = tr(card(0.094, 0.186, [16, 16, 200, 360]), -0.0085, 0, 0, 0, -90, 0);
    (screen.attributes.aPbr as THREE.BufferAttribute).array.fill(0); for (let i = 0; i < screen.attributes.aPbr.count; i++) (screen.attributes.aPbr as THREE.BufferAttribute).setXYZ(i, 0.2, 0, 1.5);
    const cam = paint(merge([tr(blob(0.012, 1), 0.01, 0.07, 0.03), tr(blob(0.012, 1), 0.01, 0.07, 0.003)]), 0x15161c, { rough: 0.1 });
    const pom = paint(tr(blob(0.075, 2, 0.2, 6), -0.03, R + 0.07, 0), 0xfdf6ff, { rough: 1 });
    k.add('head', [rig, tr(merge([phoneBody, screen, cam]), 0.5, R - 0.07, 0.2, 0, -14, 8), pom], { map: tex });
    // ring light on the back: frames her head for the camera
    const n = sph(52, 0, new THREE.Vector3());
    const ring = paint(new THREE.TorusGeometry(0.36, 0.03, 8, 36), 0xfff6e8, { rough: 0.3, glow: 3.4 });
    const housing = paint(tr(new THREE.TorusGeometry(0.36, 0.042, 8, 36), 0, 0, -0.016), 0x1b1c22, { rough: 0.5 });
    const pole = paint(merge([limb([[0, -0.36, -0.02], [0, -0.52, -0.02], [0, -0.6, 0.12]], 0.016, { radial: 6 }), tr(rbox(0.09, 0.06, 0.07, 0.012), 0, -0.6, 0.14)]), 0x2a2d3a, { rough: 0.35, metal: 0.7 });
    const light = k.add('mid', tr(merge([ring, housing, pole]), -n.x * 0.36, 0.53, -n.z * 0.36, 0, 90 - 52, 0));
    void light;
    // likes
    const hs = new THREE.Shape(); hs.moveTo(0, -0.05); hs.bezierCurveTo(0.09, 0.01, 0.05, 0.075, 0, 0.035); hs.bezierCurveTo(-0.05, 0.075, -0.09, 0.01, 0, -0.05);
    const heart = () => paint(slab(hs, 0.02, 0.006), 0xff2f7a, { rough: 0.2, glow: 0.5 });
    k.add('mid', [on(heart(), mid, 62, -30, 0.03, -12), on(tr(heart(), 0, 0, 0, 0, 0, 0, 0.7), mid, 82, -8, 0.03, 16), on(card(0.16, 0.07, [240, 16, 256, 110]), mid, -28, -20, 0.045, 6)], { map: tex });
    k.add('base', [on(heart(), base, 30, 28, 0.012, 10), on(tr(heart(), 0, 0, 0, 0, 0, 0, 1.3), base, 95, 20, 0.012, -14)]);
  },
};

// ---------------------------------------------------------------------------------------------------------------
const dennis: CostumeDef = {
  spec: {
    buttons: 0, leaf: false,
    face: {
      pupil: 0xffe08a, bags: 0x9488b8,
      faces: {
        neutral: { e: { size: 1.06, ps: 0.17, px: 0.1, top: 1.1 }, b: { a: -11, y: 0.022 }, m: { w: 0.42, curve: -0.45, wob: 0.5, shift: 10 } },
        smug: { m: { w: 0.6, curve: 0.4, skew: 0.4, shift: 10 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, brown = 0x5e3d24, yellow = 0xffc93c, R = k.dims.baseR, hr = k.dims.headR;
    const tex = k.atlas((g) => {
      const box = (x: number, y: number, lines: string[], fg: string, extra?: () => void) => {
        g.fillStyle = '#b98b56'; g.fillRect(x, y, 160, 160); g.fillStyle = '#d9c9a0'; g.fillRect(x, y + 64, 160, 30);
        label(g, x + 14, y + 12, 132, 48, lines, { bg: '#f7f7f2', fg });
        g.fillStyle = '#111'; for (let i = 0; i < 16; i++) g.fillRect(x + 20 + i * 7, y + 112, i % 3 ? 3 : 5, 30);
        extra?.();
      };
      box(16, 16, ['FRAGILE'], '#e3000f');
      box(192, 16, ['THIS SIDE', 'UP'], '#111', () => { g.fillStyle = '#111'; g.beginPath(); g.moveTo(320, 150); g.lineTo(336, 118); g.lineTo(304, 118); g.fill(); });
      box(368, 16, ['HEAVY', '(rocks)'], '#111');
      label(g, 16, 200, 300, 180, ['SORRY WE', 'MISSED YOU', '(you were home)'], { bg: '#ffe100', fg: '#111', border: '#e3000f' });
      label(g, 336, 200, 160, 80, ['DENNIS'], { bg: '#ffc93c', fg: '#5e3d24' });
      label(g, 336, 300, 160, 80, ['PRCL'], { bg: '#ffc93c', fg: '#5e3d24', border: '#5e3d24' });
    });
    // uniform shirt
    patch(k.shell('mid'), 0, 360, -64, 45, 44, 10, (az, el, o) => {
      const a = signedAz(az);
      o.h = 0.016; o.rough = 0.8; o.color.set(brown);
      if (el > 8 && el < 15) o.color.set(yellow);
      if (Math.abs(a) < 3 && el > 15) o.color.multiplyScalar(0.6);
    });
    // parcels on his back, roped on, one of them sat on
    const crate = (w: number, h: number, d: number, rect: [number, number, number, number], crush = 0): G => {
      const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
      if (crush) warp(g, (p) => { if (p.y > 0 && p.x > -w * 0.1) { p.y -= crush * (p.x / w + 0.5) * (p.y / h + 0.3); p.z *= 1 + crush * 1.5 * (p.y / h); } });
      return uvRect(paint(g, 0xffffff, { rough: 0.85 }), ...rect);
    };
    const rope: G[] = [];
    for (const y of [-0.06, 0.1]) { const pts: [number, number, number][] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([-0.24 + Math.cos(a) * 0.46, y + Math.sin(a * 2) * 0.012, Math.sin(a) * 0.37]); } rope.push(limb(pts, 0.011, { radial: 5, steps: 34, closed: true })); }
    rope.push(limb([[-0.47, -0.2, 0.2], [-0.5, 0.2, 0.18], [-0.47, 0.5, 0.1], [-0.44, 0.68, 0.0]], 0.01, { radial: 5 }));
    k.add('mid', [
      tr(crate(0.38, 0.36, 0.4, [16, 16, 160, 160], 0.07), -0.5, 0.0, 0, 0, 8, 0), tr(crate(0.3, 0.26, 0.32, [192, 16, 160, 160]), -0.48, 0.31, 0.02, 180, -14, 4),
      tr(crate(0.21, 0.17, 0.22, [368, 16, 160, 160]), -0.45, 0.525, -0.02, 0, 27, -7),
      paint(merge(rope), 0xd9c9a0, { rough: 0.9 }),
      on(card(0.19, 0.115, [16, 200, 300, 180], 0.012), mid, 34, -30, 0.03, -9), on(card(0.11, 0.055, [336, 200, 160, 80]), mid, 38, 26, 0.022, 3),
    ], { map: tex });
    // cap
    scalp(k, () => 41, (a, _el, o, v) => { o.h = 0.024; o.rough = 0.8; o.color.set(Math.abs(a) < 42 && v < 0.75 ? yellow : brown); if (v > 0.93) o.color.set(yellow); }, 32, 7);
    const vs = new THREE.Shape(); vs.moveTo(0, -0.15); vs.bezierCurveTo(0.2, -0.15, 0.27, -0.06, 0.27, 0); vs.bezierCurveTo(0.27, 0.06, 0.2, 0.15, 0, 0.15); vs.closePath();
    const visor = paint(warp(tr(slab(vs, 0.018, 0.006), 0, 0, 0, -90, 0, 0), (p) => { p.y -= p.x * p.x * 0.9 + p.z * p.z * 1.2; }), brown, { rough: 0.6 });
    k.add('head', [tr(visor, hr * 0.74, hr * 0.74, 0, 0, 0, -10), on(card(0.11, 0.055, [336, 300, 160, 80]), k.ball.head, 0, 58, 0.03)], { map: tex });
    // shorts. In December. Two empty legs.
    const shorts = paint(trousers(R, 40, -20), 0x8a6a3f, { rough: 0.85 });
    tint(shorts, (x, y, z, c) => { if (y > R * 0.5) c.set(0x3a2a1c); if (Math.abs(z) < 0.012 && x > 0) c.multiplyScalar(0.6); });
    const legs: G[] = [];
    for (const s of [1, -1]) {
      legs.push(tr(lathe([[0.15, 0.03], [0.17, -0.13], [0.165, -0.14], [0.14, -0.13]], 14), R * 0.74, -R * 0.34, s * R * 0.42, 0, 0, -18));
      legs.push(tr(rbox(0.03, 0.13, 0.13, 0.012), Math.cos(s * 78 * D) * R * 1.09, 0.0, Math.sin(s * 78 * D) * R * 1.09, 0, -s * 78, 0));
    }
    const sm = k.add('base', [shorts, paint(merge(legs), 0x7a5c35, { rough: 0.85 }), paint(tr(rbox(0.02, 0.05, 0.07, 0.006), R * 1.07 * Math.cos(34 * D), R * 1.07 * Math.sin(34 * D), 0, 0, 0, 34), 0xc9a441, { rough: 0.3, metal: 1 })], { double: true });
    upright(k, sm);
  },
};

// ---------------------------------------------------------------------------------------------------------------
const nils: CostumeDef = {
  spec: {
    buttons: 0, leaf: false,
    face: {
      pupil: 0x9dffe0, browThick: 0.85, brow: 0x4a2f1c,
      faces: {
        neutral: { e: { top: -0.05, tilt: -0.12, bot: -0.34, ps: 0 }, b: { a: -9, y: 0.02 }, m: { w: 0.5, curve: 0.5, shift: 9 } },
        smug: { e: { top: -0.05, tilt: -0.12, bot: -0.34, ps: 0 }, b: { a: -9, y: 0.03 }, m: { w: 0.6, curve: 0.6, skew: 0.4, shift: 9 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, head = k.ball.head, R = k.dims.baseR, floor = -k.dims.baseY, hair = 0x4a2f1c;
    // open linen shirt
    shirt(k, -58, 44, 22, (a, el, o, u, v) => {
      o.h = 0.018; o.rough = 0.95; o.color.set(0xe6dcc0).multiplyScalar(0.9 + 0.1 * Math.sin(a * 2.1 + el * 1.3));
      if (u < 0.04 || u > 0.96 || v < 0.08) o.color.set(0x9a7a4a);
    });
    // mala: wooden beads down to the belly, with a tassel
    const beads: G[] = [], gems: G[] = [];
    for (let i = 0; i <= 26; i++) { const u = i / 26, p = pt(mid, -50 + 100 * u, 47 - 66 * Math.sin(Math.PI * u), 0.022); (i % 6 === 3 ? gems : beads).push(tr(blob(i === 13 ? 0.034 : 0.023, 1), p[0], p[1], p[2])); }
    const tassel: G[] = [];
    for (let i = 0; i < 5; i++) tassel.push(limb([pt(mid, 0, -20, 0.03), pt(mid, (i - 2) * 2.2, -34, 0.03)], [0.006, 0.004], { radial: 4 }));
    k.add('mid', [paint(merge(beads), 0x8a5a2e, { rough: 0.35 }), paint(merge(gems), 0x2fd6c4, { rough: 0.15, glow: 0.5 }), paint(merge(tassel), 0xe02030, { rough: 0.8 }),
      // rolled yoga mat on the back
      tr(tint(paint(new THREE.CylinderGeometry(0.085, 0.085, 0.66, 16, 1), 0x7b4fd0, { rough: 0.8 }), (x, y, z, c) => { if (Math.abs(y) > 0.32) c.multiplyScalar(0.55 + 0.45 * Math.abs(Math.sin(Math.hypot(x, z) * 150))); }), -0.4, 0.08, 0, 0, 0, 32),
      paint(tr(new THREE.TorusGeometry(0.09, 0.012, 5, 14), -0.4, 0.08, 0, 90, 0, 32), 0xe6dcc0, { rough: 0.9 }),
    ]);
    // undercut and man bun
    scalp(k, (a) => lerp(54, lerp(-8, -24, sstep(110, 160, Math.abs(a))), sstep(58, 80, Math.abs(a))), (a, el, o, v) => {
      const under = el < 22 ? 1 : 0;
      o.h = under ? 0.008 : 0.026 + 0.008 * Math.sin(a * D * 11);
      o.color.set(hair).multiplyScalar(under ? 0.7 : 0.85 + 0.3 * Math.abs(Math.sin(a * D * 13 + v))); o.rough = under ? 0.9 : 0.4;
    }, 40, 8);
    const bun = tint(paint(blob(0.078, 2, 0.14, 3), hair, { rough: 0.4 }), (x, y, z, c) => { c.multiplyScalar(0.8 + 0.35 * Math.abs(Math.sin(Math.atan2(z, x) * 5 + y * 60))); });
    k.add('head', [on(bun, head, 172, 60, 0.05), paint(on(new THREE.TorusGeometry(0.045, 0.012, 5, 12), head, 172, 60, 0.012), 0x2fd6c4, { rough: 0.4, glow: 0.4 })]);
    // galaxy leggings, and the glow of someone who tells you about his chakras
    const pants = paint(trousers(R, 44, -64, 32), 0x5a2fa0, { rough: 0.35 });
    tint(pants, (x, y, z, c, i) => {
      const a = Math.atan2(z, x);
      c.set(0x5a2fa0).lerp(C(0x19c8c8), 0.5 + 0.5 * Math.sin(a * 3 + y * 9)).lerp(C(0xff5fa8), Math.max(0, Math.sin(a * 5 - y * 14)) * 0.5);
      if ((i * 7919) % 23 === 0) c.set(0xffffff);
      if (y > R * 0.62) c.set(0x15161c);
    });
    const aura = paint(tr(new THREE.TorusGeometry(R * 1.08, 0.02, 5, 40), 0, floor + 0.02, 0, 90), 0x4fffe0, { rough: 0.3, glow: 2.4 });
    const pm = k.add('base', [pants, aura]);
    upright(k, pm);
  },
};

export const COSTUMES: Record<CostumeId, CostumeDef> = { paul, sloppy, klaus, karen, chad, harry, bernd, frostine, dennis, nils, ...TRIP_COSTUMES, matsch: MATSCH_COSTUME };
