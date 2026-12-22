// Costumes of the opponents met on the trip north (part 2). Same kit as costumes.ts: cloth shells that follow the snow,
// static props on the segments, one label atlas each.
import * as THREE from 'three';
import { card, HAND, label, on, patch, scalp, shirt, trousers, upright } from './costumes.ts';
import { blob, lathe, limb, merge, paint, rbox, slab, tint, tr, uvRect, warp, type G } from './snow/geo.ts';
import type { CostumeDef, Kit } from './snow/kit.ts';

const D = Math.PI / 180;
/** a moustache under the nose, two lumps that meet in the middle */
const tache = (k: Kit, col: number, w = 1): THREE.Mesh => {
  const half = (s: number) => tr(blob(0.05, 2, 0.25, s === 1 ? 3 : 4), 0, 0, s * 0.045 * w, 0, 0, s * -12, 0.55, 0.42, 1.25 * w);
  return k.add('head', on(paint(merge([half(1), half(-1)]), col, { rough: 0.9 }), k.ball.head, 0, -12, 0.012));
};
/** the peak of a cap, in front of a scalp */
const visor = (k: Kit, col: number, len = 0.27, tilt = -10): G => {
  const hr = k.dims.headR, vs = new THREE.Shape();
  vs.moveTo(0, -0.15); vs.bezierCurveTo(len * 0.75, -0.15, len, -0.06, len, 0); vs.bezierCurveTo(len, 0.06, len * 0.75, 0.15, 0, 0.15); vs.closePath();
  return tr(paint(warp(tr(slab(vs, 0.018, 0.006), 0, 0, 0, -90, 0, 0), (p) => { p.y -= p.x * p.x * 0.9 + p.z * p.z * 1.2; }), col, { rough: 0.7 }), hr * 0.74, hr * 0.72, 0, 0, 0, tilt);
};
/** two straps over the shoulders from the front of the mid ball to something on the back */
const straps = (col: number, front = 0.24, back = -0.32): G => paint(merge([1, -1].map((s) => limb([[back, 0.2, s * 0.14], [0, 0.34, s * 0.2], [front, 0.18, s * 0.24]], 0.012, { radial: 5 }))), col, { rough: 0.7 });

// ---------------------------------------------------------------------------------------------------------------
/** Gerd, caretaker: grey work coat, flat cap, a sack of road salt on his back, keys for every door but yours */
const janitor: CostumeDef = {
  spec: {
    dims: { baseR: 0.43, midR: 0.33 }, stretch: { mid: [1.04, 0.98, 1.02] }, buttons: 0, leaf: false,
    face: {
      pupil: 0x9fb4c8, bags: 0x7a6f9a, browThick: 1.1, brow: 0x5a5a5a,
      faces: {
        neutral: { e: { top: 0.75, tilt: -0.3, ps: 0.2 }, b: { a: -18, y: 0.012 }, m: { w: 0.5, curve: -0.5, wob: 0.3, shift: 6 } },
        smug: { m: { w: 0.56, curve: 0.25, skew: 0.5, shift: 8 } },
        angry: { m: { w: 0.66, curve: -0.6, open: 0.05, tu: 0.8 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, R = k.dims.baseR, grey = 0x6f7a86;
    const tex = k.atlas((g) => {
      label(g, 16, 16, 230, 90, ['CARETAKER', 'GERD'], { bg: '#fff', fg: '#1d2b4a', border: '#1d2b4a' });
      g.fillStyle = '#e8dcc0'; g.fillRect(16, 130, 480, 300);
      label(g, 16, 130, 480, 170, ['ROAD SALT'], { fg: '#c8102e' });
      label(g, 16, 290, 480, 140, ['25 kg · for the pavement', 'in front of MY door only'], { fg: '#1d2b4a' });
      label(g, 262, 16, 230, 100, ['QUIET', 'HOURS!'], { bg: '#ffe100', fg: '#111', font: HAND, rot: -4 });
    });
    // work coat, buttoned, with a breast pocket full of pens
    shirt(k, -64, 44, 0, (a, el, o) => {
      o.rough = 0.85; o.color.set(grey).multiplyScalar(0.9 + 0.1 * Math.sin(el * 0.7));
      if (Math.abs(a) < 2.2) o.color.multiplyScalar(0.55);
      if (a > 18 && a < 40 && el > 4 && el < 20) { o.color.set(0x5d6873); o.h = 0.022; }
    });
    const pens = [0x1d4fd8, 0xe3000f, 0x111111].map((c, i) => paint(tr(limb([[0, 0, 0], [0, 0.085, 0]], 0.008, { radial: 6 }), (i - 1) * 0.02, 0.02, 0), c, { rough: 0.3 }));
    const buttons: G[] = [-30, -14, 2, 18, 32].map((el) => on(tr(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10), 0, 0, 0, 90, 0, 0), mid, 3, el, 0.018));
    k.add('mid', [on(merge(pens), mid, 29, 18, 0.02), paint(merge(buttons), 0x2a2a2a, { rough: 0.4 })]);
    k.add('mid', [on(card(0.15, 0.06, [16, 16, 230, 90]), mid, -26, 16, 0.024, 4), on(card(0.1, 0.045, [262, 16, 230, 100], 0.01), mid, 120, 20, 0.022, -8)], { map: tex });
    // the salt sack on his back, tied on with string, leaking
    const sack = warp(rbox(0.36, 0.46, 0.2, 0.08), (p) => { p.z *= 1 + 0.4 * Math.cos(p.y * 5); p.x *= 1 + 0.12 * Math.sin(p.y * 9); if (p.y > 0.18) { p.x *= 0.55; p.z *= 0.6; } });
    const sackG = uvRect(paint(sack, 0xffffff, { rough: 0.95 }), 16, 130, 480, 300);
    k.add('mid', [tr(sackG, -0.4, 0.06, 0, 0, -90, 6), straps(0xc8b48a, 0.24, -0.3)], { map: tex });
    const grains: G[] = []; for (let i = 0; i < 14; i++) grains.push(tr(blob(0.012, 0), -0.5 - (i % 3) * 0.02, -0.16 - i * 0.03, (((i * 37) % 9) - 4) * 0.008));
    k.add('mid', paint(merge(grains), 0xf4f7ff, { rough: 0.3, glow: 0.1 }));
    // trousers and the key ring
    const pants = paint(trousers(R, 40, -50, 30), 0x3e4650, { rough: 0.85 });
    const ring = paint(tr(new THREE.TorusGeometry(0.05, 0.007, 6, 18), R * 0.98, R * 0.46, R * 0.42, 0, 40, 0), 0xc9cfd8, { rough: 0.25, metal: 1 });
    const keys = merge([0, 1, 2, 3].map((i) => tr(merge([rbox(0.016, 0.06, 0.006, 0.002), tr(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 10), 0, 0.04, 0, 90, 0, 0)]), R + 0.01, R * 0.46 - 0.07, R * 0.42 + (i - 1.5) * 0.024, 0, 40, (i - 1.5) * 14)));
    upright(k, k.add('base', [pants, ring, paint(keys, 0xd4a73a, { rough: 0.3, metal: 1 })]));
    // flat cap and a grey moustache
    scalp(k, () => 44, (a, el, o, v) => { o.h = 0.026; o.rough = 0.95; o.color.set(0x4a4f45).multiplyScalar(0.85 + 0.15 * Math.sin(a * 0.4 + el * 0.5)); if (v > 0.9) o.color.multiplyScalar(0.8); }, 32, 7);
    k.add('head', visor(k, 0x3f443b, 0.2, -16));
    tache(k, 0x8d8d8d);
  },
};

// ---------------------------------------------------------------------------------------------------------------
/** Après Andi: a neon one-piece ski suit from 1989, goggles he has never pulled down, a speaker on his back */
const apres: CostumeDef = {
  spec: {
    dims: { midR: 0.33, headR: 0.24 }, buttons: 0, leaf: false,
    face: {
      pupil: 0xff5fa2, browThick: 0.7,
      faces: {
        neutral: { e: { top: 0.3, tilt: 0.1, ps: 0.18, arc: 0.2 }, b: { a: 8, y: 0.026 }, m: { w: 0.9, curve: 0.9, open: 0.06, tu: 1, tl: 0.6, bias: 0.15, shift: 4 } },
        grin: { m: { w: 1.0, curve: 1, open: 0.08, tu: 1, tl: 1 } },
        smug: { m: { w: 0.8, curve: 0.6, skew: 0.4, shift: 6 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, R = k.dims.baseR, hr = k.dims.headR;
    const pink = 0xff2f8e, teal = 0x14d6c4, yel = 0xffe100, purple = 0x6a2fd8;
    const tex = k.atlas((g) => {
      label(g, 16, 16, 300, 150, ['SKI PASS', '∞ · VIP'], { bg: '#ffe100', fg: '#6a2fd8', border: '#ff2f8e' });
      g.fillStyle = '#16131c'; g.fillRect(16, 190, 480, 300);
      label(g, 16, 190, 480, 140, ['DJ ANDI'], { fg: '#ff2f8e' });
      label(g, 16, 330, 480, 150, ['LOUDER THAN', 'THE AVALANCHE'], { fg: '#14d6c4' });
    });
    // the suit: three colours in diagonal bands with a yellow seam between them
    const band = (d: number) => { const m = (((d + 400) % 22) + 22) % 22; return Math.abs(m - 11) > 9.5 ? yel : [pink, teal, purple][Math.floor((d + 400) / 22) % 3]; };
    shirt(k, -64, 44, 0, (a, el, o) => { o.rough = 0.35; o.color.set(band(el + a * 0.35)); if (Math.abs(a) < 2) { o.color.set(0xd8dde6); o.metal = 0.6; } });
    const pants = paint(trousers(R, 42, -56, 40), teal, { rough: 0.35 });
    tint(pants, (x, y, z, c) => { const a = Math.abs(Math.atan2(z, x) / D); if (Math.abs(a - 90) < 9) c.set(pink); if (y > R * 0.55) c.set(purple); });
    upright(k, k.add('base', pants));
    // the ski pass on its spiral cord
    const cord: [number, number, number][] = []; for (let i = 0; i <= 30; i++) { const t = i / 30; cord.push([0.3 + Math.cos(t * 40) * 0.012, 0.2 - t * 0.26, 0.16 + Math.sin(t * 40) * 0.012]); }
    k.add('mid', paint(limb(cord, 0.004, { radial: 4, steps: 60 }), yel, { rough: 0.4 }));
    k.add('mid', on(card(0.13, 0.065, [16, 16, 300, 150], 0.01), mid, 22, -12, 0.028, -6), { map: tex });
    // the speaker on his back throbs to a beat only he can hear
    const box = uvRect(paint(rbox(0.22, 0.34, 0.3, 0.03), 0xffffff, { rough: 0.6 }), 16, 190, 480, 300);
    const cone = (y: number, r: number) => tr(lathe([[0, -0.01], [r * 0.35, 0], [r, 0.03], [r * 1.08, 0.035], [r * 1.1, 0.03]], 18), -0.475, y, 0, 0, 0, 90);
    const cones = paint(merge([cone(0.17, 0.075), cone(-0.04, 0.1)]), 0x2a2733, { rough: 0.3 });
    const ring = paint(merge([tr(new THREE.TorusGeometry(0.1, 0.008, 6, 24), -0.48, -0.04, 0, 0, 90, 0), tr(new THREE.TorusGeometry(0.078, 0.008, 6, 24), -0.48, 0.17, 0, 0, 90, 0)]), pink, { glow: 1, rough: 0.3 });
    const spk = k.add('mid', [tr(box, -0.36, 0.06, 0, 0, 90, 0), cones, ring, straps(0x16131c, 0.22, -0.3)], { map: tex });
    k.onUpdate((_dt, t) => { const b = Math.max(0, Math.sin(t * 13.1)) ** 4; spk.scale.setScalar(1 + b * 0.03); });
    // headband with mirrored goggles, never pulled down
    patch(k.shell('head'), 0, 360, 24, 38, 40, 3, (az, _el, o) => { o.h = 0.024; o.rough = 0.5; o.color.set(Math.floor(az / 30) % 2 ? yel : pink); });
    const lens = warp(rbox(0.07, 0.09, 0.3, 0.03), (p) => { p.x -= p.z * p.z * 1.8; });
    const goggles = merge([paint(lens, 0xff9a2a, { rough: 0.04, metal: 0.95 }), paint(tr(rbox(0.08, 0.1, 0.32, 0.03), -0.012, 0, 0), 0x16131c, { rough: 0.5 })]);
    k.add('head', tr(goggles, Math.cos(40 * D) * (hr + 0.03), Math.sin(40 * D) * (hr + 0.03), 0, 0, 0, 40));
    // a tuft of blond hair sticking out of the top: the last of the eighties
    k.add('head', paint(merge([0, 1, 2, 3, 4].map((i) => limb([[0, hr * 0.96, 0], [0.02 + i * 0.01, hr + 0.08, (i - 2) * 0.03], [0.06 + i * 0.015, hr + 0.12 - i * 0.01, (i - 2) * 0.05]], [0.022, 0.016, 0.006], { radial: 5 }))), 0xf2d36a, { rough: 0.6 }));
  },
};

// ---------------------------------------------------------------------------------------------------------------
/** Kalle, ice-cream man: white jacket, striped apron, paper hat, a cool box on his back that says what is inside */
const icecream: CostumeDef = {
  spec: {
    dims: { baseR: 0.45, midR: 0.34 }, stretch: { mid: [1.08, 0.96, 1.04], base: [1.04, 0.98, 1.04] }, buttons: 0, leaf: false,
    snow: { color: 0xfbf7ff },
    face: {
      pupil: 0xff8fc7, browThick: 0.75, brow: 0x3a2a20,
      faces: {
        neutral: { e: { top: 0.2, tilt: 0.15, ps: 0.2, arc: 0.35 }, b: { a: 10, y: 0.024 }, m: { w: 0.8, curve: 0.75, open: 0.03, tu: 1, bias: 0.1, shift: 4 } },
        angry: { e: { top: 0.9, tilt: -0.3 }, m: { w: 0.8, curve: -0.6, open: 0.06, tu: 1, tl: 0.5 } },
        smug: { m: { w: 0.7, curve: 0.5, skew: 0.4, shift: 8 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, R = k.dims.baseR, hr = k.dims.headR;
    const tex = k.atlas((g) => {
      label(g, 16, 16, 240, 100, ['KALLE', 'ICE CREAM SINCE 1987'], { bg: '#fff', fg: '#d6249c', border: '#d6249c' });
      g.fillStyle = '#e9f6ff'; g.fillRect(16, 150, 480, 300);
      label(g, 16, 150, 480, 150, ['ICE CREAM'], { fg: '#d6249c' });
      label(g, 16, 300, 480, 140, ['100 % LOCAL SNOW', '(do not ask whose)'], { fg: '#1d4fd8' });
    });
    // white jacket, double-breasted
    shirt(k, -50, 44, 0, (a, el, o) => { o.rough = 0.55; o.color.set(0xfdfdfd); if (Math.abs(a - 8) < 1.4 && el > -40) o.color.set(0xd8dde6); });
    const studs: G[] = []; for (const el of [-26, -8, 10, 26]) for (const a of [-10, 26]) studs.push(on(blob(0.014, 1), mid, a, el, 0.02));
    k.add('mid', paint(merge(studs), 0xd6249c, { rough: 0.3 }));
    k.add('mid', on(card(0.15, 0.065, [16, 16, 240, 100]), mid, -30, 18, 0.024, 5), { map: tex });
    // striped apron over the belly, tied at the back with a bow
    patch(k.shell('mid'), -58, 58, -64, -10, 26, 6, (az, el, o) => { o.h = 0.03; o.rough = 0.7; o.color.set(Math.floor((az + 60) / 9) % 2 ? 0xff8fc7 : 0xffffff); if (el > -16) o.color.set(0xd6249c); });
    k.add('mid', paint(merge([tr(blob(0.05, 2), -0.35, -0.12, 0.06, 0, 0, 0, 0.5, 0.7, 1.2), tr(blob(0.05, 2), -0.35, -0.12, -0.06, 0, 0, 0, 0.5, 0.7, 1.2), tr(blob(0.025, 1), -0.36, -0.12, 0)]), 0xd6249c, { rough: 0.7 }));
    // bow tie
    const wing = (s: number) => tr(lathe([[0, 0], [0.03, 0.005], [0.034, 0.05], [0, 0.056]], 8), 0, 0, 0, 0, 0, s * 90, 1, 1, 0.6);
    k.add('mid', on(paint(merge([wing(1), wing(-1), blob(0.016, 1)]), 0xd6249c, { rough: 0.5 }), mid, 0, 40, 0.03));
    // the cool box on his back
    const coolbox = merge([uvRect(paint(rbox(0.26, 0.3, 0.42, 0.04), 0xffffff, { rough: 0.5 }), 16, 150, 480, 300), paint(tr(rbox(0.28, 0.06, 0.44, 0.03), 0, 0.17, 0), 0x1d4fd8, { rough: 0.4 })]);
    k.add('mid', [tr(coolbox, -0.43, 0.02, 0, 0, 0, 6), straps(0x1d4fd8, 0.24, -0.3)], { map: tex });
    // three spare cones in a holder at his hip, and white trousers
    const cone = (i: number) => {
      const c = paint(lathe([[0, -0.12], [0.034, 0], [0.036, 0.01], [0, 0.012]], 10), 0xd9a35a, { rough: 0.9 });
      tint(c, (x, y, z, col) => { if ((Math.floor(y * 60) + Math.floor(Math.atan2(z, x) * 3)) % 2) col.multiplyScalar(0.8); });
      return tr(merge([c, paint(tr(blob(0.038, 2, 0.15, i), 0, 0.03, 0), [0xff8fc7, 0x7a3f1d, 0xfff4d6][i], { rough: 0.5 })]), R * 0.86, R * 0.55, -R * 0.5 + i * 0.07, 0, 0, -10);
    };
    upright(k, k.add('base', [paint(trousers(R, 30, -30, 30), 0xeaeef4, { rough: 0.6 }), cone(0), cone(1), cone(2)]));
    // paper hat, a little boat on his head
    const hat = new THREE.Shape(); hat.moveTo(-0.2, 0); hat.lineTo(0.2, 0); hat.bezierCurveTo(0.17, 0.05, 0.08, 0.11, 0, 0.12); hat.bezierCurveTo(-0.08, 0.11, -0.17, 0.05, -0.2, 0); hat.closePath();
    const hatG = paint(warp(slab(hat, 0.12, 0.01), (p) => { p.z *= Math.max(0.1, 1 - p.y * 6); }), 0xffffff, { rough: 0.8 });
    tint(hatG, (_x, y, _z, c) => { if (y < 0.025) c.set(0xd6249c); });
    k.add('head', tr(hatG, -0.01, hr * 0.86, 0, 0, 0, -6));
    tache(k, 0x3a2a20, 0.9);
  },
};

// ---------------------------------------------------------------------------------------------------------------
/** Gabi, glacier tourist: red outdoor jacket, bucket hat, a camera on her chest, a bum bag, map in the pocket */
const tourist: CostumeDef = {
  spec: {
    dims: { headR: 0.25, midR: 0.31 }, buttons: 0, leaf: false,
    face: {
      pupil: 0x6ad1ff, lashes: 0x15161c, lips: 0xff5a7a, browThick: 0.6, brow: 0x8a5a2a,
      faces: {
        neutral: { e: { top: 0.25, tilt: 0.2, ps: 0.21, arc: 0.3 }, b: { a: 14, y: 0.03 }, m: { w: 0.75, curve: 0.8, open: 0.04, tu: 1, bias: 0.1, shift: 4 } },
        smug: { m: { w: 0.7, curve: 0.6, skew: 0.3, shift: 6 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, R = k.dims.baseR, hr = k.dims.headR, red = 0xe8322c;
    const tex = k.atlas((g) => {
      g.fillStyle = '#f2ead2'; g.fillRect(16, 16, 300, 200);
      g.strokeStyle = '#2f8fe8'; g.lineWidth = 6; g.beginPath(); g.moveTo(30, 180); g.bezierCurveTo(120, 60, 200, 200, 300, 40); g.stroke();
      g.fillStyle = '#7a8a5a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(40 + i * 45, 140); g.lineTo(60 + i * 45, 90); g.lineTo(80 + i * 45, 140); g.fill(); }
      label(g, 16, 16, 300, 60, ['GLACIER · LAST CHANCE'], { fg: '#e3000f' });
      label(g, 332, 16, 164, 90, ['I ♥', 'ICE'], { bg: '#fff', fg: '#e3000f', border: '#2f8fe8' });
    });
    // outdoor jacket with a black zip, a black collar and reflective piping
    shirt(k, -62, 46, 0, (a, el, o) => {
      o.rough = 0.4; o.color.set(red).multiplyScalar(0.92 + 0.08 * Math.sin(el * 0.9));
      if (Math.abs(a) < 2) { o.color.set(0x16131c); o.h = 0.022; }
      if (Math.abs(Math.abs(a) - 70) < 2.5) { o.color.set(0xdfe6ee); o.metal = 0.6; o.rough = 0.2; }
      if (el > 38) o.color.set(0x16131c);
    });
    // the camera on its strap, lens to the front, flash ready
    const body = paint(rbox(0.16, 0.1, 0.06, 0.012), 0x1b1c22, { rough: 0.5 });
    const lens = paint(tr(lathe([[0, 0], [0.038, 0], [0.04, 0.05], [0.034, 0.06], [0, 0.06]], 18), 0, 0, 0.03, 90, 0, 0), 0x2a2b32, { rough: 0.3, metal: 0.5 });
    const glass = paint(tr(new THREE.CircleGeometry(0.03, 18), 0, 0, 0.091), 0x3a6ad8, { rough: 0.02, metal: 0.9 });
    const flash = paint(tr(rbox(0.04, 0.025, 0.01, 0.004), 0.05, 0.065, 0.01), 0xffffff, { glow: 0.6 });
    k.add('mid', [on(merge([body, lens, glass, flash]), mid, 6, -6, 0.05), paint(merge([1, -1].map((s) => limb([[0.3, -0.02, s * 0.07], [0.28, 0.2, s * 0.16], [0.14, 0.34, s * 0.18]], 0.009, { radial: 5 }))), 0x16131c, { rough: 0.7 })]);
    // folded map in the pocket, a badge
    k.add('mid', [on(card(0.13, 0.09, [16, 16, 300, 200], 0.02), mid, -48, -26, 0.03, 16), on(card(0.075, 0.042, [332, 16, 164, 90]), mid, 36, 22, 0.024, -8)], { map: tex });
    // hiking trousers and a bum bag
    const pants = paint(trousers(R, 40, -56, 30), 0x6a7357, { rough: 0.8 });
    const bag = paint(tr(warp(rbox(0.2, 0.1, 0.07, 0.03), (p) => { p.z -= p.x * p.x * 0.9; }), R * 1.02, R * 0.52, 0, 0, 90, 0), 0x2f8fe8, { rough: 0.5 });
    const belt = paint(tr(new THREE.TorusGeometry(R * 0.88, 0.012, 5, 40), 0, R * 0.52, 0, 90, 0, 0), 0x16131c, { rough: 0.6 });
    upright(k, k.add('base', [pants, bag, belt]));
    // bucket hat
    k.add('head', [paint(lathe([[0, hr * 1.14], [hr * 0.5, hr * 1.12], [hr * 0.86, hr * 1.04], [hr * 0.99, hr * 0.66], [hr * 1.06, hr * 0.5], [hr * 1.5, hr * 0.36], [hr * 1.52, hr * 0.33], [hr * 1.02, hr * 0.42], [0, hr * 0.42]], 28), 0xc9b98a, { rough: 0.9 }),
      paint(tr(new THREE.TorusGeometry(hr * 1.03, 0.013, 5, 36), 0, hr * 0.56, 0, 90, 0, 0), 0x6a7357, { rough: 0.8 })]);
  },
};

// ---------------------------------------------------------------------------------------------------------------
/** Heinz, beer-garden landlord: checked shirt, apron, a towel over the shoulder and a patio heater strapped to his back */
const heater: CostumeDef = {
  spec: {
    dims: { baseR: 0.46, midR: 0.36 }, stretch: { mid: [1.1, 0.96, 1.05] }, buttons: 0, leaf: false,
    snow: { color: 0xfff2ea, gloss: 0.7 },
    face: {
      pupil: 0xffb000, bags: 0xc06a5a, browThick: 1.0, brow: 0x3a2418,
      faces: {
        neutral: { e: { top: 0.5, tilt: -0.05, ps: 0.2 }, b: { a: -6, y: 0.02 }, m: { w: 0.7, curve: 0.4, open: 0.02, tu: 0.8, shift: 6 } },
        grin: { m: { w: 0.9, curve: 0.9, open: 0.05, tu: 1 } },
        angry: { m: { w: 0.8, curve: -0.5, open: 0.06, tu: 1, tl: 0.6 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, R = k.dims.baseR;
    const tex = k.atlas((g) => {
      g.fillStyle = '#2a2018'; g.fillRect(16, 16, 480, 220);
      label(g, 16, 16, 480, 120, ['BEER GARDEN'], { fg: '#ffb000' });
      label(g, 16, 130, 480, 100, ['heated · all year · no exceptions'], { fg: '#fff' });
      label(g, 16, 260, 230, 110, ['RESERVED', '(for me)'], { bg: '#fff', fg: '#c8102e', border: '#c8102e' });
    });
    // checked shirt, a dark apron with the name of the place
    shirt(k, -50, 44, 0, (a, el, o) => { o.rough = 0.8; o.color.set((Math.floor((a + 200) / 10) + Math.floor((el + 100) / 10)) % 2 ? 0xc8102e : 0xf2e6d8); });
    patch(k.shell('mid'), -62, 62, -66, 8, 28, 7, (_az, _el, o) => { o.h = 0.032; o.rough = 0.85; }, [496, 16, -480, 220]);
    // towel over the shoulder
    const towel = paint(warp(rbox(0.08, 0.36, 0.012, 0.004), (p) => { p.z += Math.sin(p.y * 12) * 0.01; }), 0xffffff, { rough: 0.9 });
    tint(towel, (_x, y, _z, c) => { if (Math.abs(y) > 0.12 && Math.abs(y) < 0.14) c.set(0x1d4fd8); });
    k.add('mid', on(towel, mid, 52, 36, 0.03, 20));
    // the patio heater: a pole on his back, a reflector, a flame that never goes out
    const pole = paint(merge([limb([[-0.34, -0.1, 0], [-0.4, 0.5, 0], [-0.42, 1.05, 0]], 0.022, { radial: 8 }), tr(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 14), -0.34, -0.08, 0)]), 0x9aa3ad, { rough: 0.25, metal: 1 });
    const hood = paint(tr(lathe([[0, 0.06], [0.06, 0.05], [0.3, -0.04], [0.32, -0.05], [0.3, -0.055], [0.06, 0.03], [0, 0.04]], 24), -0.42, 1.12, 0), 0xc9cfd8, { rough: 0.2, metal: 1 });
    const grid = paint(merge([0, 1, 2, 3, 4, 5].map((i) => tr(rbox(0.006, 0.16, 0.006, 0.002), -0.42 + Math.cos(i * 60 * D) * 0.072, 0.98, Math.sin(i * 60 * D) * 0.072))), 0x2a2018, { rough: 0.5 });
    k.add('mid', [pole, hood, grid, straps(0x2a2018, 0.22, -0.32), on(card(0.1, 0.05, [16, 260, 230, 110]), mid, 150, 6, 0.03, 6)], { map: tex });
    const flame = k.add('mid', paint(tr(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 14, 1, true), -0.42, 0.98, 0), 0xff6a1e, { glow: 1, rough: 0.4 }), { double: true });
    k.onUpdate((_dt, t) => { const f = 1 + 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 37); flame.scale.set(1, f, 1); flame.position.y = (1 - f) * 0.98; });
    k.add('mid', paint(tr(blob(0.12, 2), -0.42, 0.88, 0, 0, 0, 0, 1, 0.35, 1), 0xff8a1e, { glow: 0.5, rough: 1 }));
    upright(k, k.add('base', paint(trousers(R, 38, -44, 30), 0x4a3828, { rough: 0.9 })));
    tache(k, 0x3a2418, 1.2);
  },
};

export const TRIP_COSTUMES = { janitor, apres, icecream, tourist, heater };
