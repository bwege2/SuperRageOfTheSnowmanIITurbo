// Santa (CEO, two phases), Sunny (global warming, three phases) and Knecht Ruprecht (retail).
import * as THREE from 'three';
import { sph } from '../snow/ball.ts';
import { HAND, card, label, on, patch, pt, signedAz, upright } from '../costumes.ts';
import { blob, lathe, limb, merge, paint, rbox, slab, tint, tr, uvRect, warp, type G } from '../snow/geo.ts';
import { D, TAU, bare, fist, fleece, fluff, furRing, lock, inner, lerp, noNose, noTwigs, sleeve, sstep, type BossDef } from './common.ts';

type Data = Record<string, unknown>;
const V = new THREE.Vector3();
const gold = { rough: 0.22, metal: 1 };
const tone = (g: G, amp: number, f = 40): G => tint(g, (x, y, z, c) => { c.multiplyScalar(1 - amp + amp * 2 * (0.5 + 0.5 * Math.sin(x * f + y * f * 0.7) * Math.sin(z * f * 1.1 + y * f * 0.4))); });

// ---------------------------------------------------------------------------------------------------------- Santa
const SUIT = 0xa01322, SUIT_DARK = 0x6d0b16, FUR = 0xf6f2e8, SKIN = 0xf2b592;
export const santa: BossDef = (b) => ({
  spec: {
    dims: { baseR: 0.47, midR: 0.45, headR: 0.26, upperArm: 0.36, foreArm: 0.35 }, stretch: { mid: [1.12, 0.98, 1.08] }, shoulder: [0.4, 0.94], buttons: 0, scarf: false, leaf: false,
    snow: { color: SKIN, gloss: 0.25, lumps: 0.6 },
    face: {
      pupil: 0x6fd0ff, brow: 0xf2ede2, bushy: true, browThick: 1.7, browScale: 1.1, blush: 0xff5a4a, bags: 0xb9705a, lips: 0xb9473a, mouthScale: 1.05,
      eyes: [{ az: -31, el: 17, size: 0.88, side: 0, brow: true }, { az: 31, el: 17, size: 0.88, side: 1, brow: true }],
      faces: {
        neutral: { e: { top: 0.22, tilt: 0.26, bot: -0.8 }, b: { a: 20, y: -0.002 }, m: { w: 0.8, curve: -0.35, skew: 0.35 } },
        smug: { e: { top: 0.1, tilt: 0.2 }, b: { a: 14, y: 0.008 }, m: { w: 0.95, curve: 0.75, skew: 0.5, open: 0.035, tu: 1 } },
        grin: { m: { w: 1.15, curve: 0.9, open: 0.09, tu: 1, tl: 0.7 } },
      },
    },
  },
  build(k) {
    bare(k, 'base');
    b.after((m) => { noTwigs(m); noNose(m); });
    const mid = k.ball.mid, hr = 0.26;
    const tex = k.atlas((g) => {
      g.fillStyle = '#9a1220'; g.fillRect(8, 8, 496, 110); g.fillStyle = '#f3d9c8'; for (let i = 0; i < 38; i++) g.fillRect(12 + i * 13, 8, 2, 110);
      g.fillStyle = '#fff'; g.fillRect(8, 126, 120, 180); g.save(); g.beginPath(); g.rect(8, 126, 120, 180); g.clip(); g.strokeStyle = '#d3122a'; g.lineWidth = 17; for (let i = -6; i < 14; i++) { g.beginPath(); g.moveTo(-10, 126 + i * 36); g.lineTo(150, 126 + i * 36 - 90); g.stroke(); } g.restore();
      label(g, 140, 126, 170, 90, ['HELLO, I', 'OWN YOU'], { bg: '#fff', fg: '#a01322', border: '#a01322' });
      label(g, 322, 126, 182, 90, ['CEO'], { bg: '#e8b23a', fg: '#4a2a05', border: '#fff1b8' });
      const ink = (x: number, y: number, w: number, h: number, t: string[], rot = 0, f = HAND) => { g.fillStyle = '#f2b592'; g.fillRect(x, y, w, h); label(g, x, y, w, h, t, { fg: '#23315e', rot, font: f }); };
      ink(8, 318, 150, 80, ['NICE'], -6); g.strokeStyle = '#8a1020'; g.lineWidth = 8; g.beginPath(); g.moveTo(22, 378); g.lineTo(146, 336); g.stroke();
      ink(166, 318, 168, 80, ['NAUGHTY'], 4); ink(342, 318, 160, 80, ['HO HO HO'], -3, "Anton, 'Arial Black', Impact, sans-serif");
      ink(8, 406, 120, 98, ['RUDOLPH', 'R.I.P.'], 0); ink(136, 406, 180, 98, ['TAX', 'HAVEN'], -5); ink(324, 406, 180, 98, ['MUM', '(invoiced)'], 3);
    });
    // ---- trousers, belt, boots
    const low: G[] = [tone(paint(warp(lathe([[0, -0.42], [0.3, -0.41], [0.42, -0.28], [0.485, -0.06], [0.48, 0.14], [0.42, 0.31], [0.3, 0.42], [0, 0.44]], 40), (p) => { const c = Math.exp(-((p.z / 0.055) ** 2)) * sstep(0.1, -0.35, p.y); p.x *= 1 - 0.16 * c; }), SUIT_DARK, { rough: 0.85 }), 0.1)];
    low.push(paint(lathe([[0.44, 0.215], [0.482, 0.21], [0.462, 0.3], [0.42, 0.305]], 40), 0x111217, { rough: 0.35 }));
    low.push(paint(tr(merge([tr(rbox(0.15, 0.024, 0.03, 0.008), 0, 0.055, 0), tr(rbox(0.15, 0.024, 0.03, 0.008), 0, -0.055, 0), tr(rbox(0.024, 0.13, 0.03, 0.008), 0.07, 0, 0), tr(rbox(0.024, 0.13, 0.03, 0.008), -0.07, 0, 0)]), 0.465, 0.26, 0, 0, 90, 0), 0xffc93c, gold));
    for (const s of [1, -1]) low.push(paint(tr(warp(blob(0.13, 3), (p) => { p.x *= 1.35; p.y *= p.y < 0 ? 0.55 : 0.9; }), 0.12, -0.375, s * 0.2, 0, s * -8, 0), 0x14151b, { rough: 0.25 }), tr(furRing(0.15, 0.04, 0, FUR, 13, s + 3), 0.03, -0.265, s * 0.2));
    upright(k, k.add('base', low));
    // ---- jacket with pinstripes; goes off in phase two
    patch(k.shell('mid'), 24, 336, -84, 66, 52, 18, (_a, _e, o) => { o.h = 0.02; o.rough = 0.72; }, [504, 8, -496, 110]);
    patch(k.shell('mid'), -24, 24, -80, 58, 12, 14, (az, el, o) => { const w = lerp(1, 0.42, sstep(30, -55, el)); sph(az * w, el, o.dir); o.h = 0.012; o.color.set(0xf8f6f0); o.rough = 0.8; });
    patch(k.shell('mid'), -8, 8, -46, 54, 4, 12, (az, el, o) => { const w = el < -34 ? sstep(-47, -33, el) : 1; sph(az * Math.max(0.02, w), el, o.dir); o.h = 0.026; o.rough = 0.5; }, [128, 126, -120, 180]);
    const suit: G[] = [], cardsOn: G[] = [];
    for (const s of [1, -1]) {
      suit.push(fluff(Array.from({ length: 12 }, (_, i) => { const t = i / 11, el = lerp(62, -72, t); return pt(mid, s * 25 * lerp(1, 0.42, sstep(30, -55, el)), el, 0.022); }), [0.046, 0.044, 0.038, 0.034], 44, FUR, s + 4));
      const lp = new THREE.Shape(); lp.moveTo(0, 0.15); lp.lineTo(s * 0.1, 0.13); lp.lineTo(s * 0.135, 0.055); lp.lineTo(s * 0.095, 0.05); lp.lineTo(s * 0.02, -0.17); lp.closePath();
      suit.push(paint(on(slab(lp, 0.022, 0.006), mid, s * 35, 22, 0.044, s * 10), SUIT_DARK, { rough: 0.6 }));
    }
    for (let i = 0; i < 3; i++) suit.push(paint(on(lathe([[0, 0.012], [0.022, 0.01], [0.026, 0], [0, 0]], 12).rotateX(Math.PI / 2), mid, 13, -14 - i * 17, 0.03), 0xffc93c, gold));
    const ch = (az: number, el: number, l: number) => pt(mid, az, el, l); suit.push(paint(limb([ch(14, -30, 0.035), ch(32, -44, 0.03), ch(52, -42, 0.03), ch(66, -30, 0.03)], 0.009, { radial: 5, steps: 22 }), 0xffc93c, gold));
    const jacket = [k.add('mid', suit)];
    cardsOn.push(on(card(0.14, 0.075, [140, 126, 170, 90]), mid, 46, 12, 0.03, -5), on(card(0.085, 0.045, [322, 126, 182, 90]), mid, -44, 24, 0.045, 6)); jacket.push(k.add('mid', cardsOn, { map: tex, double: true, shadow: false }));
    const cape = k.add('mid', furRing(0.315, 0.055, 0.31, FUR, 20, 9)); jacket.push(cape);
    for (const s of ['L', 'R'] as const) {
      const pin = (g: G) => uvRect(paint(g, 0xffffff, { rough: 0.72 }), 8, 8, 496, 110);
      const up = warp(new THREE.CylinderGeometry(0.1, 0.125, 0.38, 22, 8, true).translate(0, 0.16, 0), (p) => { const w = 1 + 0.05 * Math.sin(p.y * 60 + 1); p.x *= w; p.z *= w; }), fo = warp(new THREE.CylinderGeometry(0.098, 0.1, 0.3, 22, 7, true).translate(0, 0.13, 0), (p) => { const w = 1 + 0.045 * Math.sin(p.y * 70); p.x *= w; p.z *= w; });
      jacket.push(k.add(`upper${s}`, [pin(up), uvRect(paint(tr(blob(0.135, 3), 0, 0.0, 0, 0, 0, 0, 1, 0.9, 1), SUIT, { rough: 0.75 }), 10, 20, 1, 1)], { map: tex }), k.add(`fore${s}`, [pin(fo), uvRect(paint(tr(blob(0.1, 2), 0, 0, 0), SUIT, { rough: 0.75 }), 10, 20, 1, 1)], { map: tex }), k.add(`fore${s}`, furRing(0.088, 0.036, 0.3, FUR, 12, 2)));
      k.add(`hand${s}`, [fist(SKIN, 0.088), paint(tr(new THREE.TorusGeometry(0.02, 0.007, 6, 12), 0.085, 0.045, 0.02, 0, 90, 0), 0xffc93c, gold)]);
      // ---- what is below: muscles
      const bare2 = [k.addSnow(`upper${s}`, [tr(blob(0.135, 3, 0.04, 2), 0, 0.01, 0), tr(blob(0.115, 3, 0.04, 5), 0.03, 0.19, 0, 0, 0, 0, 1.12, 1.35, 1), tr(blob(0.08, 2), 0, 0.33, 0)]), k.addSnow(`fore${s}`, [tr(blob(0.098, 3, 0.04, 7), 0, 0.11, 0, 0, 0, 0, 1, 1.5, 1), tr(blob(0.062, 2), 0, 0.28, 0, 0, 0, 0, 1, 1.3, 1)])];
      bare2.push(k.add(`upper${s}`, [card(0.17, 0.095, s === 'R' ? [324, 406, 180, 98] : [136, 406, 180, 98], -0.03).translate(0, 0.19, 0.128).rotateY(0.15)], { map: tex, double: true, shadow: false }));
      for (const m of bare2) { m.visible = false; m.userData.bare = true; }
    }
    k.add('foreL', [paint(tr(new THREE.TorusGeometry(0.082, 0.017, 6, 22), 0, 0.245, 0, 90, 0, 0), 0xffc93c, gold), paint(tr(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 18), 0.0, 0.245, 0.092, 90, 0, 0), 0xffc93c, gold), paint(tr(new THREE.CylinderGeometry(0.038, 0.038, 0.034, 18), 0, 0.245, 0.094, 90, 0, 0), 0xfafafa, { rough: 0.2, glow: 0.25 })]);
    const pec = (s: number) => on(tr(blob(0.2, 3), 0, 0, 0, 0, 0, 0, 1.08, 0.8, 0.5), mid, s * 26, 22, -0.028, s * -8), abs = [0, 1, 2].flatMap((r) => [1, -1].map((s) => on(tr(blob(0.072, 2), 0, 0, 0, 0, 0, 0, 1.15, 0.8, 0.5), mid, s * 10, -8 - r * 17, -0.006)));
    const body2 = k.addSnow('mid', [pec(1), pec(-1), ...abs]), ink2 = k.add('mid', [on(card(0.17, 0.09, [8, 318, 150, 80], 0.01), mid, 30, 25, 0.095, -6), on(card(0.18, 0.085, [166, 318, 168, 80], 0.01), mid, -30, 25, 0.095, 6), on(card(0.26, 0.12, [342, 318, 160, 80], 0.02), mid, 60, -22, 0.016, -5)], { map: tex, double: true, shadow: false });
    const hair = k.add('mid', paint(merge(Array.from({ length: 9 }, (_, i) => on(blob(0.028 + (i % 3) * 0.006, 1, 0.2, i), mid, -8 + (i % 3) * 8, 8 + Math.floor(i / 3) * 9, 0.03))), FUR, { rough: 1 }));
    const braces = k.add('mid', [1, -1].map((s) => paint(limb(Array.from({ length: 10 }, (_, i) => { const th = (-38 + 250 * (i / 9)) * D; V.set(Math.cos(th), Math.sin(th), s * 0.62).normalize(); const R = mid.radiusAt(V.x, V.y, V.z) + 0.035; return [V.x * R, V.y * R, V.z * R] as const; }), 0.026, { radial: 6, steps: 30, squash: 0.35 }), 0x15161c, { rough: 0.6 })));
    for (const m of [body2, ink2, hair, braces]) m.visible = false;
    // ---- head: beard, moustache, nose, glasses, hat
    const wool = { rough: 0.98 }, beard: G[] = [], white = [0xf8f5ec, 0xe6e2d8, 0xfffdf6, 0xd9d6ce];
    for (let i = 0; i < 46; i++) { // locks in three rows, longest in the middle
      const row = i < 18 ? 0 : i < 34 ? 1 : 2, n = row ? (row === 1 ? 16 : 12) : 18, u = ((i - (row === 0 ? 0 : row === 1 ? 18 : 34)) / (n - 1) - 0.5) * 2, a = u * (1.72 - row * 0.2), l = (0.4 - 0.2 * Math.abs(u) ** 1.5) * (1 - row * 0.2);
      const r = hr * (0.97 + row * 0.07), x = Math.cos(a) * r, z = Math.sin(a) * r, y = -0.1 - 0.055 * Math.cos(a) - row * 0.012 + 0.07 * Math.abs(u) ** 2, w = 0.02 * Math.sin(i * 4.1);
      beard.push(lock([[x * 0.96, y + 0.03, z * 0.96], [x * 1.1, y - l * 0.3, z * 1.04], [x * 1.16 + w, y - l * 0.62, z * 0.9 + w], [x * 1.08 + 0.02, y - l * 0.86, z * 0.72 - w], [x * 1.16 + 0.03, y - l, z * 0.6 - w]], 0.043, white[(i * 5) % 4]));
    }
    for (const s of [1, -1]) {
      for (let i = 0; i < 4; i++) beard.push(lock([[0.272, -0.048 - i * 0.004, s * 0.008], [0.278 - i * 0.004, -0.06 - i * 0.016, s * (0.075 + i * 0.01)], [0.225 - i * 0.012, -0.078 - i * 0.022, s * (0.165 + i * 0.004)], [0.17 - i * 0.016, -0.05 - i * 0.026, s * (0.235 + i * 0.004)]], 0.03, white[(i + 1) % 4]));
      beard.push(fluff([[0.06, -0.09, s * 0.262], [0.03, 0.02, s * 0.268], [0.0, 0.12, s * 0.238]], [0.045, 0.05, 0.035], 14, FUR, s + 8));
    }
    k.add('head', beard);
    k.add('head', paint(on(tr(blob(0.052, 3), 0, 0, 0, 0, 0, 0, 1, 0.92, 1), hr, 0, -3, 0.02), 0xe2574a, { rough: 0.35 }));
    const spec: G[] = []; for (const s of [1, -1]) spec.push(on(new THREE.TorusGeometry(0.056, 0.006, 6, 24, Math.PI).rotateZ(Math.PI), hr, s * 28, 4, 0.058), on(rbox(0.118, 0.009, 0.009, 0.003), hr, s * 28, 4, 0.058), limb([[0.2, 0.025, s * 0.2], [0.05, 0.05, s * 0.272]], 0.005, { radial: 4 })); spec.push(limb([[0.3, 0.025, 0.035], [0.31, 0.035, 0], [0.3, 0.025, -0.035]], 0.005, { radial: 4 }));
    k.add('head', paint(merge(spec), 0xffc93c, gold), { shadow: false });
    k.add('head', [paint(limb([[-0.02, 0.02, 0.275], [0.1, -0.1, 0.285], [0.21, -0.135, 0.205]], 0.008, { radial: 5 }), 0x15161c, { rough: 0.4 }), paint(tr(blob(0.024, 2), 0.215, -0.135, 0.2), 0x15161c, { rough: 1 }), paint(tr(rbox(0.06, 0.085, 0.04, 0.015), -0.02, 0.02, 0.27), 0x15161c, { rough: 0.4 })]);
    const cap = [tone(paint(limb([[0.02, 0.13, 0], [0.005, 0.24, 0], [-0.06, 0.36, 0.015], [-0.2, 0.39, 0.06], [-0.32, 0.29, 0.11], [-0.35, 0.17, 0.14]], [0.232, 0.212, 0.15, 0.1, 0.062, 0.03], { radial: 22, steps: 26 }), SUIT, { rough: 0.85 }), 0.08), tr(furRing(0.232, 0.052, 0, FUR, 22, 5), 0.016, 0.15, 0, 0, 0, 5), fleece(tr(blob(0.074, 3), -0.355, 0.13, 0.145), 0.012, FUR, 3)];
    k.add('head', cap);
    // ---- phases
    let phase = 1; const data = k.body.root.userData as Data;
    data.setPhase = (n: number) => {
      phase = n; const on2 = n >= 2, sh = (data.shells as Record<string, THREE.Mesh> | undefined)?.mid;
      if (sh) sh.visible = !on2; for (const m of jacket) m.visible = !on2; for (const m of [body2, ink2, hair, braces]) m.visible = on2;
      k.body.root.traverse((o) => { if (o.userData.bare) o.visible = on2; });
    };
    void phase; void signedAz;
  },
});

// ---------------------------------------------------------------------------------------------------------- Sunny
export const sun: BossDef = (b) => ({
  spec: {
    dims: { baseR: 0.4, midR: 0.42, headR: 0.31, upperArm: 0.35, foreArm: 0.35 }, stretch: { mid: [0.94, 1, 1.16] }, shoulder: [0.4, 1.02], buttons: 0, scarf: false, leaf: false,
    snow: { color: 0xffa51f, gloss: 0.4, lumps: 0.5 },
    face: {
      pupil: 0xffffff, brow: 0xff5a08, bushy: true, browThick: 1.7, browScale: 1.2, lips: 0xb23a08, mouthScale: 1.35, mouthEl: -31, teeth: 0xffffff,
      eyes: [{ az: -27, el: 12, size: 0.8, side: 0, brow: true }, { az: 27, el: 12, size: 0.8, side: 1, brow: true }], all: { b: { y: 0.055 } },
      faces: { neutral: { b: { a: 14, y: 0.06 }, m: { w: 1.0, curve: 0.8, open: 0.06, tu: 1, bias: 0.2 } }, smug: { b: { a: 10, y: 0.07 }, m: { w: 1, curve: 0.8, skew: 0.6, open: 0.04, tu: 1 } }, grin: { b: { a: 12, y: 0.06 }, m: { w: 1.2, curve: 1, open: 0.11, tu: 1, tl: 0.8 } } },
    },
  },
  build(k) {
    bare(k, 'base');
    const mid = k.ball.mid, hr = 0.31, skin = [] as THREE.MeshStandardMaterial[];
    b.after((m) => { noTwigs(m); noNose(m); });
    const tex = k.atlas((g) => {
      g.fillStyle = '#0fa3b1'; g.fillRect(8, 8, 496, 240); const r = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
      for (let i = 0; i < 15; i++) { const x = 8 + r(i) * 496, y = 8 + r(i + 40) * 240; g.save(); g.beginPath(); g.rect(8, 8, 496, 240); g.clip(); g.translate(x, y); g.rotate(r(i + 9) * 6.28); g.fillStyle = '#0b6b50'; for (let j = -3; j <= 3; j++) { g.save(); g.rotate(j * 0.28); g.beginPath(); g.ellipse(0, -30, 6, 34, 0, 0, 7); g.fill(); g.restore(); } g.restore(); }
      for (let i = 0; i < 13; i++) { const x = 30 + r(i + 70) * 452, y = 30 + r(i + 90) * 196, c = ['#ff3d7f', '#ffe14a', '#ffffff'][i % 3]; g.save(); g.translate(x, y); g.fillStyle = c; for (let j = 0; j < 5; j++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -15, 10, 16, 0, 0, 7); g.fill(); } g.fillStyle = '#b3261e'; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.restore(); }
      for (let i = 0; i < 4; i++) { g.save(); g.translate(70 + i * 120, 60 + (i % 2) * 120); g.rotate(-0.2 + i * 0.15); g.fillStyle = '#15161c'; g.fillRect(-14, -20, 28, 40); g.fillStyle = '#ffc93c'; g.fillRect(-14, -5, 28, 10); g.restore(); }
      (['+1.5°', '+2.0°', '+3.0°'] as const).forEach((t, i) => label(g, 8 + i * 168, 256, 160, 74, [t], { bg: '#0b0c10', fg: ['#ffd23c', '#ff8a1e', '#ff2a2a'][i], border: '#ffc93c' }));
      label(g, 8, 340, 240, 90, ['100 % NATURAL', 'HEAT'], { bg: '#fff', fg: '#0a7a3a', border: '#0a7a3a' }); label(g, 260, 340, 244, 90, ['CLIMATE', 'NEUTRAL*'], { bg: '#1fae55', fg: '#fff' });
    });
    // ---- flames instead of legs: three layers that turn against each other
    const legs = new THREE.Group(); inner(k, 'base').add(legs); upright(k, legs);
    // the mirror match: side two burns as a cool blue-white sun. The usual alternate colours keep the orange of the carrot,
    // which is the orange of this whole body, so the body paints its flames, skin and glow itself (setAlt below)
    const recol: { a: THREE.BufferAttribute; warm: Float32Array; cool: Float32Array }[] = [];
    const swirl = (mul: number, top: number, warm: [number, number, number], cool: [number, number, number], pw: number, add: boolean): THREE.Mesh => {
      const pr: [number, number][] = [[0.0, -0.38], [0.05, -0.36], [0.13, -0.24], [0.24, -0.06], [0.33, 0.12], [0.34, 0.26], [0.28, top]], g = warp(lathe(pr, 36), (p) => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z) * mul, tw = (p.y + 0.38) * 3.6, w = 1 + 0.22 * Math.sin(a * 3 + tw * 3) + 0.1 * Math.sin(a * 7 - tw * 4); p.x = Math.cos(a + tw) * r * w; p.z = Math.sin(a + tw) * r * w; if (p.y > 0.2) p.y += 0.05 * Math.sin(a * 5); });
      const grad = ([hot, mid2, low]: [number, number, number]): Float32Array => {
        const col = new Float32Array(g.attributes.position.count * 3), A = new THREE.Color(hot), B = new THREE.Color(mid2), C = new THREE.Color(low), c = new THREE.Color();
        for (let i = 0; i < col.length / 3; i++) { const t = sstep(-0.38, 0.35, g.attributes.position.getY(i)); c.copy(C).lerp(B, Math.min(1, t * 2)).lerp(A, Math.max(0, t * 2 - 1)); col.set([c.r * pw, c.g * pw, c.b * pw], i * 3); }
        return col;
      };
      const w = grad(warm), attr = new THREE.BufferAttribute(w.slice(), 3); g.setAttribute('color', attr); recol.push({ a: attr, warm: w, cool: grad(cool) });
      const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: add, opacity: add ? 0.55 : 1, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); m.toneMapped = false;
      const mesh = b.mesh(legs, g, m); mesh.userData.ownAlt = true; return mesh;
    };
    const s1 = swirl(0.62, 0.4, [0xfff0a0, 0xffc02a, 0xff7a10], [0xf4fbff, 0x9ad8ff, 0x3a86ff], 1.7, false), s2 = swirl(0.95, 0.38, [0xffb020, 0xff7010, 0xff3005], [0x8fd0ff, 0x3f8cff, 0x2a4dff], 1.15, true), s3 = swirl(1.18, 0.33, [0xff7010, 0xff3a08, 0xc01004], [0x3f8cff, 0x2f52ff, 0x1a1fb0], 0.9, true);
    // ---- torso: muscles and an open Hawaiian shirt
    const pec = (s: number) => on(tr(blob(0.2, 3), 0, 0, 0, 0, 0, 0, 1.02, 0.8, 0.5), mid, s * 25, 18, -0.03, s * -8), abs = [0, 1, 2].flatMap((r) => [1, -1].map((s) => on(tr(blob(0.07, 2), 0, 0, 0, 0, 0, 0, 1.15, 0.78, 0.55), mid, s * 10.5, -12 - r * 18, -0.004)));
    k.addSnow('mid', [pec(1), pec(-1), ...abs]);
    patch(k.shell('mid'), 40, 320, -66, 60, 46, 16, (az, el, o) => { const a = signedAz(az), f = Math.abs(a) < 60 ? 1 : 0; o.h = 0.024 + f * 0.02 + 0.012 * Math.sin(az * 0.35) * sstep(0, -60, el); o.rough = 0.75; }, [504, 8, -496, 240]);
    const shirt: THREE.Mesh[] = [];
    for (const s of ['L', 'R'] as const) {
      k.addSnow(`upper${s}`, [tr(blob(0.13, 3, 0.04, 2), 0, 0.01, 0), tr(blob(0.115, 3, 0.04, 5), 0.03, 0.2, 0, 0, 0, 0, 1.12, 1.35, 1), tr(blob(0.078, 2), 0, 0.33, 0)]); k.addSnow(`fore${s}`, [tr(blob(0.1, 3, 0.04, 7), 0, 0.12, 0, 0, 0, 0, 1, 1.5, 1), tr(blob(0.062, 2), 0, 0.29, 0, 0, 0, 0, 1, 1.3, 1)]); k.addSnow(`hand${s}`, [tr(fist(0xffffff, 0.09), 0, 0, 0)]);
      const sl = warp(new THREE.CylinderGeometry(0.175, 0.14, 0.22, 24, 4, true).translate(0, 0.09, 0), (p) => { const a = Math.atan2(p.z, p.x), w = 1 + (p.y > 0.1 ? 0.07 * Math.sin(a * 4) : 0); p.x *= w; p.z *= w; });
      shirt.push(k.add(`upper${s}`, [uvRect(paint(sl, 0xffffff, { rough: 0.75 }), 8, 8, 496, 240)], { map: tex, double: true }));
    }
    for (const s of [1, -1]) { const c = new THREE.Shape(); c.moveTo(0, 0.1); c.lineTo(s * 0.13, 0.1); c.lineTo(s * 0.15, 0.02); c.lineTo(s * 0.02, -0.09); c.closePath(); shirt.push(k.add('mid', [uvRect(paint(on(slab(c, 0.016, 0.004), mid, s * 33, 46, 0.045, s * -18), 0xffffff, { rough: 0.75 }), 12, 12, 2, 2)], { map: tex })); }
    k.add('mid', paint(limb(Array.from({ length: 15 }, (_, i) => { const t = i / 14, az = lerp(-78, 78, t); return pt(mid, az, 58 - 44 * Math.sin(t * Math.PI), 0.075 - 0.035 * Math.abs(t - 0.5) * 2); }), 0.013, { radial: 6, steps: 40 }), 0xffc93c, gold));
    const meters = [0, 1, 2].map((i) => { const m = k.add('mid', [on(card(0.2, 0.092, [8 + i * 168, 256, 160, 74]), mid, 3, 8, 0.1, 0)], { map: tex, double: true }); m.visible = i === 0; return m; });
    const eco = k.add('mid', [on(card(0.2, 0.078, [260, 340, 244, 90]), mid, 34, 24, 0.11, -6)], { map: tex, double: true }); eco.visible = false;
    // ---- head: corona and sunglasses
    const flameGeo = tr(warp(new THREE.ConeGeometry(0.066, 0.3, 7, 5), (p) => { const t = (p.y + 0.15) / 0.3; p.x += 0.045 * Math.sin(t * 4.2) * t; p.z *= 0.62; }), 0, 0.12, 0), fc = new Float32Array(flameGeo.attributes.position.count * 3);
    const fcCool = new Float32Array(fc.length);
    for (let i = 0; i < fc.length / 3; i++) {
      const t = sstep(-0.03, 0.25, flameGeo.attributes.position.getY(i)), c = new THREE.Color(0xffd23a).lerp(new THREE.Color(0xff3a08), t), d = new THREE.Color(0xeef8ff).lerp(new THREE.Color(0x3a78ff), t);
      fc.set([c.r * lerp(1.9, 1.3, t), c.g * lerp(1.9, 1.2, t), c.b], i * 3); fcCool.set([d.r * lerp(1.5, 1, t), d.g * lerp(1.7, 1.2, t), d.b * lerp(1.9, 1.3, t)], i * 3);
    }
    const fcAttr = new THREE.BufferAttribute(fc.slice(), 3); flameGeo.setAttribute('color', fcAttr); recol.push({ a: fcAttr, warm: fc, cool: fcCool });
    const spikes: { q: THREE.Quaternion; p: THREE.Vector3; l: number; f: number }[] = [], Y = new THREE.Vector3(0, 1, 0), N = 46;
    for (let i = 0; i < N; i++) { const y = 1 - ((i + 0.5) / N) * 1.72, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)); V.set(Math.cos(a) * r, y, Math.sin(a) * r); if (V.x > 0.5 && y < 0.82) continue; spikes.push({ q: new THREE.Quaternion().setFromUnitVectors(Y, V), p: V.clone().multiplyScalar(hr * 0.97), l: 0.75 + 0.5 * ((i * 0.618) % 1), f: i * 1.7 }); }
    const fm = new THREE.MeshBasicMaterial({ vertexColors: true }); fm.toneMapped = false; const corona = b.own(new THREE.InstancedMesh(b.own(flameGeo), b.own(fm), spikes.length)); corona.frustumCulled = false; corona.userData.ownAlt = true; inner(k, 'head').add(corona);
    const glass = { rough: 0.34, metal: 0 }, gl: G[] = [], lens = (m: number) => { const l = new THREE.Shape(); l.moveTo(-0.085 * m, 0.046); l.lineTo(0.085 * m, 0.05); l.bezierCurveTo(0.1 * m, -0.02, 0.06 * m, -0.07, 0, -0.07); l.bezierCurveTo(-0.06 * m, -0.07, -0.09 * m, -0.02, -0.085 * m, 0.046); return l; };
    for (const s of [1, -1]) { gl.push(tint(paint(on(slab(lens(-s), 0.02, 0.007), hr, s * 25, 9, 0.052), 0x0a0a12, glass), (_x, y, _z, c) => { c.lerp(new THREE.Color(0x5a1a7a), sstep(0.1, 0.0, y)); }), paint(limb([[0.23, 0.095, s * 0.2], [0.1, 0.1, s * 0.315], [-0.08, 0.07, s * 0.33]], [0.012, 0.013, 0.01], { radial: 6 }), 0x0a0a12, glass)); }
    gl.push(paint(limb([[0.345, 0.085, 0.05], [0.365, 0.092, 0], [0.345, 0.085, -0.05]], 0.011, { radial: 6 }), 0x0a0a12, glass));
    gl.push(paint(merge([1, -1].map((s) => on(rbox(0.045, 0.007, 0.004, 0.002), hr, s * 19, 14, 0.078, 24))), 0xffffff, { rough: 0.1, glow: 1.2 }));
    k.add('head', gl, { shadow: false });
    // ---- phases, greenwashing, flicker
    b.after((m) => { const seen = new Set<THREE.Material>(); for (const s of ['base', 'mid', 'head'] as const) { const x = (m[s].children[0].children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial; if (!seen.has(x)) { seen.add(x); skin.push(x); } } });
    let heat = 1, want = 1, green = 0, greenWant = 0, alt = false; const data = k.body.root.userData as Data, hot = new THREE.Color(), eco2 = new THREE.Color(0x17c24a), M = new THREE.Matrix4(), S = new THREE.Vector3();
    data.coolAlt = true; data.setAlt = (on: boolean) => { alt = on; for (const r of recol) { (r.a.array as Float32Array).set(on ? r.cool : r.warm); r.a.needsUpdate = true; } skin.forEach((m) => m.color.setHex(on ? 0xd2ecff : 0xffa51f)); };
    data.setPhase = (n: number) => { want = n; meters.forEach((m, i) => { m.visible = i === Math.min(2, Math.max(0, Math.round(n) - 1)); }); const off = n >= 3, sh = (data.shells as Record<string, THREE.Mesh> | undefined)?.mid; if (sh) sh.visible = !off; for (const m of shirt) m.visible = !off; };
    data.setGreen = (n: number) => { greenWant = n; eco.visible = n > 0.4; };
    k.onUpdate((dt, t) => {
      heat += (want - heat) * Math.min(1, dt * 2.5); green += (greenWant - green) * Math.min(1, dt * 3); const h = (heat - 1) / 2;
      hot.setHSL(alt ? lerp(0.575, 0.68, h) : lerp(0.085, 0.02, h), 1, alt ? 0.56 : 0.5).lerp(eco2, green); skin.forEach((m, i) => { m.emissive.copy(hot); m.emissiveIntensity = (i === 2 ? 0.62 : 0.4) + h * 0.5 + 0.05 * Math.sin(t * 7 + i); });
      s1.rotation.y = -t * 3.2; s2.rotation.y = t * 2.3 + 1; s3.rotation.y = -t * 1.6; s1.scale.set(1, 1 + 0.04 * Math.sin(t * 11), 1); s2.scale.setScalar(1 + 0.05 * Math.sin(t * 8) + h * 0.14); s3.scale.setScalar(1 + 0.07 * Math.sin(t * 6.1 + 2) + h * 0.25);
      const gr = 1 - green * 0.8; if (alt) fm.color.setRGB(gr, 1, gr + h * 0.3); else fm.color.setRGB(gr + h * 0.3, 1, gr);
      spikes.forEach((s, i) => { const l = s.l * (1 + h * 0.95) * (0.86 + 0.2 * Math.sin(t * 6 + s.f) + 0.1 * Math.sin(t * 13.7 + s.f * 2)); S.set(1 + h * 0.25, l, 1 + h * 0.25); corona.setMatrixAt(i, M.compose(s.p, s.q, S)); }); corona.instanceMatrix.needsUpdate = true;
    });
  },
});

// ---------------------------------------------------------------------------------------------------------- Ruprecht
const ROBE = 0x3a2c28, ROBE2 = 0x211819, HAIR = 0xb9bcc4;
export const ruprecht: BossDef = (b) => ({
  spec: {
    dims: { baseR: 0.49, midR: 0.42, headR: 0.232, upperArm: 0.4, foreArm: 0.4 }, stretch: { mid: [0.82, 1.04, 0.92] }, shoulder: [0.42, 0.84], buttons: 0, scarf: false, leaf: false,
    snow: { color: 0xcdb8a8, gloss: 0.1, lumps: 0.9 },
    face: {
      pupil: 0xff4a1c, brow: 0xa9adb6, bushy: true, browThick: 2, browScale: 1.2, bags: 0x7d6478, lips: 0x7a5a58, teeth: 0xd9c98a, mouthScale: 0.95,
      eyes: [{ az: -33, el: 13, size: 0.86, side: 0, brow: true }, { az: 33, el: 13, size: 0.86, side: 1, brow: true }],
      faces: { neutral: { e: { top: 0.12, tilt: 0.3, bot: -0.8, ps: 0.34 }, b: { a: 24, y: -0.004 }, m: { w: 0.72, curve: -0.3, skew: 0.3 } }, smug: { e: { top: 0.1, tilt: 0.24 }, b: { a: 18, y: 0.002 }, m: { w: 0.9, curve: 0.7, skew: 0.6, open: 0.03, tu: 1, wob: 0.4 } }, grin: { e: { top: 0.2, tilt: 0.3 }, b: { a: 22 }, m: { w: 1.1, curve: 1, open: 0.07, tu: 1, tl: 1, wob: 0.5 } } },
    },
  },
  build(k) {
    bare(k, 'base');
    b.after((m) => { noTwigs(m); noNose(m); });
    const mid = k.ball.mid, hr = 0.232, wool = { rough: 0.96 };
    const tex = k.atlas((g) => {
      g.fillStyle = '#fff'; g.fillRect(8, 8, 240, 160); g.fillStyle = '#e3000f'; g.fillRect(8, 8, 240, 50); label(g, 8, 8, 240, 50, ['HELLO, MY NAME IS'], { fg: '#fff' }); label(g, 8, 58, 240, 72, ['RUPRECHT'], { fg: '#111', font: HAND }); label(g, 8, 130, 240, 34, ['HERE TO JUDGE'], { fg: '#555' });
      label(g, 260, 8, 244, 110, ['EMPLOYEE OF', 'THE CENTURY'], { bg: '#ffe100', fg: '#111', border: '#e3000f' });
      label(g, 260, 130, 120, 120, ['-70%'], { bg: '#e3000f', fg: '#ffe100', rot: -8 }); label(g, 390, 130, 114, 120, ['NO', 'REFUNDS'], { bg: '#fff', fg: '#e3000f' });
      label(g, 8, 262, 330, 160, ['TOOLS FOR', 'DESTRUCTION'], { bg: '#6b4a2c', fg: '#f2dcae' }); label(g, 350, 262, 154, 90, ['NAUGHTY', 'ONLY'], { bg: '#fff6dc', fg: '#111', font: HAND, rot: 3 });
    });
    // ---- robe down to the floor, boots, snow on the hem
    const f = -0.468, skirt = warp(lathe([[0.02, f + 0.05], [0.4, f + 0.02], [0.455, f + 0.03], [0.44, -0.3], [0.395, -0.1], [0.35, 0.12], [0.31, 0.32], [0.26, 0.44], [0, 0.47]], 72), (p) => { const a = Math.atan2(p.z, p.x), low = sstep(0.4, -0.45, p.y), w = 1 + low * (0.06 * Math.cos(a * 9 + 1.2) + 0.035 * Math.cos(a * 17)), sl = 1 - 0.2 * low * Math.exp(-((a / 0.16) ** 2)); p.x *= w * sl * 0.95; p.z *= w; if (p.y < -0.36) p.y += 0.035 * Math.sin(a * 11) * Math.sin(a * 4); });
    const low: G[] = [tint(paint(skirt, ROBE, wool), (x, y, z, c) => { const a = Math.atan2(z, x), n = Math.cos(a * 9 + 1.2); c.multiplyScalar(0.78 + 0.26 * n + 0.1 * Math.sin(x * 90) * Math.sin(y * 70)); const s = sstep(-0.34, -0.44, y + 0.035 * Math.sin(a * 13)); c.lerp(new THREE.Color(0xdfe9f7), s * 0.75); })];
    for (const s of [1, -1]) low.push(paint(tr(warp(blob(0.11, 3), (p) => { p.x *= 1.6; p.y *= p.y < 0 ? 0.5 : 0.8; if (p.x > 0.08) p.y += (p.x - 0.08) * 0.5; }), 0.36, f + 0.058, s * 0.15, 0, s * -10, 0), 0x17130f, { rough: 0.4 }), paint(tr(rbox(0.05, 0.02, 0.15, 0.006), 0.4, f + 0.14, s * 0.155, 0, s * -10, -14), 0x9a7a3a, { rough: 0.3, metal: 1 }));
    upright(k, k.add('base', low));
    patch(k.shell('mid'), 0, 360, -88, 80, 60, 18, (az, el, o) => { const n = Math.sin(az * 0.16 + 2) * Math.sin(az * 0.07); o.h = 0.022 + 0.014 * n; o.color.set(ROBE).multiplyScalar(0.85 + 0.25 * n + 0.06 * Math.sin(az * 2.1) * Math.sin(el * 1.7)); o.rough = 0.96; });
    // shoulder cape with a ragged edge
    patch(k.shell('mid'), 0, 360, 4, 84, 60, 8, (az, el, o, _u, v) => { const e = v < 0.1 ? el + 6 * Math.sin(az * 0.33) + 4 * Math.sin(az * 0.9) : el; sph(az, e, o.dir); o.h = 0.05 + 0.012 * Math.sin(az * 0.21); o.color.set(ROBE2).multiplyScalar(1 + 0.2 * Math.sin(az * 0.4)); o.rough = 0.95; });
    // ---- belt full of merchandise
    k.shell('mid').band(-42, -30, 0.042, 0x6b4020, { rough: 0.6 }, 44);
    const steel = { rough: 0.28, metal: 1 }, belt: G[] = [];
    const hang = (az: number, gs: G[]) => belt.push(...gs.map((g) => on(g, mid, az, -38, 0.075)));
    hang(8, [paint(merge([tr(rbox(0.11, 0.016, 0.02, 0.005), 0, 0.04, 0), tr(rbox(0.11, 0.016, 0.02, 0.005), 0, -0.04, 0), tr(rbox(0.016, 0.09, 0.02, 0.005), 0.048, 0, 0), tr(rbox(0.016, 0.09, 0.02, 0.005), -0.048, 0, 0)]), 0xb9c0cc, steel)]);
    hang(48, [paint(tr(new THREE.CylinderGeometry(0.014, 0.017, 0.26, 8), 0, -0.1, 0.01, 0, 0, 8), 0xb8793a, { rough: 0.7 }), paint(tr(rbox(0.12, 0.05, 0.05, 0.012), 0.015, 0.04, 0.01, 0, 0, 8), 0x8d97a4, steel)]);
    hang(78, [paint(tr(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 20), 0, -0.06, 0.0, 90, 0, 0), 0xffe100, { rough: 0.4 }), paint(tr(rbox(0.1, 0.1, 0.03, 0.02), 0, -0.06, -0.004), 0x15161c, { rough: 0.5 }), paint(tr(rbox(0.026, 0.1, 0.004, 0.001), 0.03, -0.15, 0.0), 0xf6e14a, { rough: 0.4 })]);
    hang(104, [paint(limb([[-0.02, 0.02, 0], [-0.05, -0.1, 0], [-0.03, -0.2, 0]], [0.014, 0.018, 0.014], { radial: 7 }), 0xd3122a, { rough: 0.5 }), paint(limb([[0.02, 0.02, 0], [0.05, -0.1, 0], [0.03, -0.2, 0]], [0.014, 0.018, 0.014], { radial: 7 }), 0xd3122a, { rough: 0.5 }), paint(tr(rbox(0.05, 0.08, 0.022, 0.008), 0, 0.055, 0), 0x8d97a4, steel)]);
    hang(-44, [paint(tr(rbox(0.045, 0.13, 0.04, 0.01), 0, -0.08, 0), 0xff8a1e, { rough: 0.45 }), paint(tr(rbox(0.12, 0.06, 0.045, 0.012), 0.02, 0.0, 0), 0xff8a1e, { rough: 0.45 })]);
    k.add('mid', belt);
    k.add('mid', [on(card(0.19, 0.126, [8, 8, 240, 160]), mid, 50, 19, 0.08, -5), on(card(0.1, 0.1, [260, 130, 120, 120]), mid, 104, 14, 0.08, 8), on(card(0.2, 0.09, [260, 8, 244, 110]), mid, 130, -4, 0.07, -4)], { map: tex, double: true, shadow: false });
    // ---- the sack
    const bag: G[] = [tone(paint(tr(warp(blob(0.3, 3, 0.07, 6), (p) => { p.y *= 1.18; if (p.y > 0.2) { const w = lerp(1, 0.5, sstep(0.2, 0.34, p.y)); p.x *= w; p.z *= w; } }), -0.5, -0.08, 0.02, 0, 0, 8), 0x7a5634, wool), 0.14, 60), paint(tr(furRing(0.11, 0.03, 0, 0x6b4a2c, 10, 3), -0.54, 0.285, 0.02), 0x8a6440, wool), paint(tr(new THREE.TorusGeometry(0.115, 0.016, 6, 16), -0.535, 0.25, 0.02, 90, 0, 0), 0xc9a46a, wool)];
    bag.push(paint(tr(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), -0.6, 0.4, 0.07, 14, 0, 16), 0xb8793a, { rough: 0.7 }), paint(tr(rbox(0.16, 0.07, 0.06, 0.014), -0.645, 0.56, 0.11, 14, 0, 16), 0x8d97a4, steel), tint(paint(limb([[-0.5, 0.25, -0.05], [-0.48, 0.46, -0.09], [-0.42, 0.53, -0.1], [-0.36, 0.48, -0.1]], 0.022, { radial: 8, steps: 18 }), 0xffffff, { rough: 0.3 }), (x, y, _z, c) => { if (Math.sin(y * 60 + x * 60) > 0) c.set(0xd3122a); }), paint(tr(new THREE.ConeGeometry(0.035, 0.2, 9), -0.52, 0.42, 0.11, 10, 0, -10), 0xff7f1a, { rough: 0.6 }));
    for (const s of [1, -1]) bag.push(paint(limb([[-0.4, 0.22, s * 0.13], [-0.18, 0.43, s * 0.2], [0.16, 0.36, s * 0.2], [0.33, 0.08, s * 0.16]], 0.022, { radial: 6, steps: 18, squash: 0.45 }), 0x5a3a20, { rough: 0.7 }));
    k.add('mid', bag); k.add('mid', [tr(card(0.3, 0.146, [8, 262, 330, 160], -0.05), -0.5, -0.08, 0.335, 0, -8, 6)], { map: tex, double: true, shadow: false });
    // ---- head: hood, beard, nose
    const hood = warp(new THREE.SphereGeometry(0.295, 34, 22), (p) => {
      const d = p.x / 0.295, up = p.y / 0.295; if (d > 0.1) { const op = Math.hypot(up * 1.02 + 0.06, p.z / 0.295); p.x = op < 0.86 ? -0.1 + 0.12 * op : lerp(p.x, 0.15, 0.45); }
      if (p.y > 0.12) { const t = (p.y - 0.12) / 0.18; p.x -= 0.14 * t; p.y += 0.07 * t * t; } if (p.y < -0.14) { const w = 1 + (-0.14 - p.y) * 1.2; p.z *= w; p.y *= 0.95; }
    });
    const tip = limb([[-0.17, 0.26, 0], [-0.3, 0.27, 0.01], [-0.39, 0.15, 0.02], [-0.4, 0.04, 0.02]], [0.17, 0.1, 0.05, 0.014], { radial: 12, steps: 16 });
    k.add('head', [tint(paint(hood, ROBE2, wool), (x, y, z, c) => { if (x > -0.12 && Math.hypot(y, z) < 0.2) c.multiplyScalar(0.12); else c.multiplyScalar(1 + 0.25 * Math.sin(y * 34 + z * 20) * Math.sin(x * 28)); }), tone(paint(tip, ROBE2, wool), 0.12, 30), paint(limb(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [0.135 - 0.03 * Math.sin(a) + 0.012 * Math.sin(a * 5), Math.sin(a) * 0.268 + 0.012, Math.cos(a) * 0.262] as const; }), 0.032, { radial: 7, steps: 48 }), 0x5b4a40, wool)], { double: true });
    const bd: G[] = [], grey = [0xb9bcc4, 0x8d919c, 0xd5d8de, 0xa2a6b0];
    for (let i = 0; i < 26; i++) { const u = (i % 13) / 12 - 0.5, r = i < 13 ? 0 : 1, a = u * 2.5, l = (0.62 - Math.abs(u) * 0.62) * (r ? 0.72 : 1), x0 = Math.cos(a) * hr * 0.93, z0 = Math.sin(a) * hr * 0.98, y0 = -0.085 - 0.05 * Math.cos(a) - r * 0.02; bd.push(paint(limb([[x0, y0, z0], [x0 + 0.06 + r * 0.03, y0 - l * 0.38, z0 * 0.92], [x0 + 0.09 + r * 0.02 + 0.015 * Math.sin(i * 3), y0 - l * 0.75, z0 * 0.6 + 0.02 * Math.sin(i * 5)], [x0 + 0.05, y0 - l, z0 * 0.4 + 0.03 * Math.sin(i * 2)]], [0.026, 0.04, 0.027, 0.004], { radial: 6, steps: 12 }), grey[(i * 7) % 4], { rough: 0.95 })); }
    for (const s of [1, -1]) bd.push(paint(limb([[hr * 1.04, -0.05, s * 0.012], [hr * 1.03, -0.07, s * 0.07], [hr * 0.86, -0.12, s * 0.14], [hr * 0.8, -0.24, s * 0.17]], [0.022, 0.031, 0.026, 0.004], { radial: 7, steps: 14 }), HAIR, { rough: 0.95 }));
    k.add('head', bd);
    k.add('head', tint(paint(limb([[hr * 0.86, 0.05, 0], [hr * 1.16, 0.022, 0.004], [hr * 1.5, -0.02, 0.006], [hr * 1.52, -0.062, 0.004], [hr * 1.3, -0.055, 0]], [0.026, 0.036, 0.037, 0.024, 0.012], { radial: 9, steps: 18 }), 0xc9a090, { rough: 0.7 }), (x, _y, _z, c) => { c.lerp(new THREE.Color(0xc04a3a), sstep(hr * 1.2, hr * 1.55, x) * 0.7); }));
    // ---- long arms in wide sleeves, bony hands
    for (const s of ['L', 'R'] as const) {
      k.add(`upper${s}`, tone(sleeve(0.4, 0.115, 0.1, ROBE, { folds: 0.07, rough: 0.96, seed: 2 }), 0.12, 50));
      k.add(`fore${s}`, [tone(paint(warp(lathe([[0.03, -0.04], [0.085, -0.03], [0.1, 0.06], [0.12, 0.2], [0.15, 0.31], [0.145, 0.325], [0.105, 0.28], [0.06, 0.1]], 22), (p) => { const a = Math.atan2(p.z, p.x); if (p.y > 0.2) { p.y += 0.02 * Math.sin(a * 5); if (p.x < 0) p.x *= 1.15; } }), ROBE, wool), 0.12, 50), paint(tr(new THREE.CylinderGeometry(0.036, 0.042, 0.2, 10), 0, 0.31, 0), 0xc9b2a2, { rough: 0.7 })], { double: true });
      k.add(`hand${s}`, fist(0xc9b2a2, 0.078, { rough: 0.65 }));
    }
    void on;
  },
});
