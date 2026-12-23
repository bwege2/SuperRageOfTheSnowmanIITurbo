// Matsch, the secret evil twin: the snowman's own body in grey-brown road slush instead of a new model. The colour,
// the wet gloss and the dirt come from the snow material (CostumeSpec.snow); on top: grit and road-salt crystals, a
// bottle cap for a button, a stray twig, a soggy parking ticket, a drooping face with glowing eyes, and a drip that
// never stops, into a puddle that follows him around.
import * as THREE from 'three';
import { card, label, on, upright } from './costumes.ts';
import { blob, lathe, limb, merge, paint, tr, warp, type G } from './snow/geo.ts';
import type { CostumeDef, Kit } from './snow/kit.ts';

const D = Math.PI / 180;

/** small bits on a ball: dark gravel, white salt crystals that catch the light */
function bits(k: Kit, seg: 'base' | 'mid' | 'head', n: number, seed: number, make: (i: number) => G, el0 = -70, el1 = 60): G[] {
  const out: G[] = [], ball = k.ball[seg];
  for (let i = 0; i < n; i++) {
    const az = ((i * 137.5 + seed * 41) % 360) - 180, el = el0 + (((i * 61 + seed * 17) % 100) / 100) * (el1 - el0);
    out.push(on(make(i), ball, az, el, -0.004, (i * 53) % 360));
  }
  return out;
}

export const MATSCH_COSTUME: CostumeDef = {
  spec: {
    // slumped: a wide, sagging bottom, a middle that gives way a little
    stretch: { base: [1.1, 0.97, 1.1], mid: [1.04, 0.95, 1.03], head: [1.02, 0.97, 1.02] },
    buttons: 2, armColor: 0x2e241c, leaf: false,
    snow: { color: 0x878075, gloss: 0.55, dirt: 0.7, lumps: 1.7 },
    face: {
      pupil: 0xff4a1a, coal: 0x1a1512, brow: 0x241a12, browThick: 1.2, bags: 0x4f4840, noseColor: 0xb8642a,
      // the face sags to one side; the eyes glow (pupils are emissive) under heavy lids
      skew: [0, 3, -6],
      all: { e: { top: 0.3, tilt: 0.5, ps: 0.17 } },
      faces: {
        neutral: { e: { top: 0.28, tilt: 0.55, px: 0.24, ps: 0.17 }, b: { a: 24, y: -0.008 }, m: { w: 0.7, curve: 0.35, skew: 0.6, shift: 9 } },
        grin: { m: { w: 0.95, curve: 0.85, open: 0.035, tu: 1, skew: 0.4 } },
        smug: { m: { w: 0.75, curve: 0.55, skew: 0.8, shift: 10 } },
      },
    },
  },
  build(k) {
    const mid = k.ball.mid, base = k.ball.base, R = k.dims.baseR;
    const tex = k.atlas((g) => {
      // the parking ticket: council paper, soaked, the ink has run
      g.fillStyle = '#f1ecd2'; g.fillRect(16, 16, 230, 300);
      label(g, 16, 22, 230, 60, ['PARKING FINE'], { fg: '#c8102e' });
      label(g, 16, 84, 230, 40, ['Nº 0212-S'], { fg: '#3a3a3a' });
      label(g, 16, 128, 230, 70, ['€ 15'], { fg: '#111' });
      label(g, 16, 200, 230, 46, ['pavement, 6 wks'], { fg: '#3a3a3a' });
      g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(40 + i * 20, 262); g.lineTo(40 + i * 20, 300); g.stroke(); }
      // water damage: brown rings and runs
      g.globalAlpha = 0.35; g.fillStyle = '#7a6448';
      for (const [x, y, r] of [[60, 250, 34], [200, 70, 26], [170, 280, 40]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillRect(118, 150, 7, 120); g.fillRect(60, 110, 5, 80);
      g.globalAlpha = 1;
    });

    // grit and gravel all over the bottom, less higher up; salt crystals that glint
    const grit = (i: number) => tr(blob(0.012 + (i % 3) * 0.006, 0, 0.4, i), 0, 0, 0.004, 0, 0, 0, 1, 0.8, 0.7);
    const salt = (i: number) => tr(new THREE.OctahedronGeometry(0.011 + (i % 2) * 0.006, 0), 0, 0, 0.006, i * 20, i * 33, 0);
    k.add('base', [paint(merge(bits(k, 'base', 30, 1, grit, -55, 55)), 0x2b241f, { rough: 0.9 }), paint(merge(bits(k, 'base', 16, 2, salt, -40, 60)), 0xf4f8ff, { rough: 0.15, glow: 0.12 })]);
    k.add('mid', [paint(merge(bits(k, 'mid', 14, 3, grit, -60, 30)), 0x2b241f, { rough: 0.9 }), paint(merge(bits(k, 'mid', 10, 4, salt, -50, 50)), 0xf4f8ff, { rough: 0.15, glow: 0.12 })]);
    k.add('head', paint(merge(bits(k, 'head', 5, 5, salt, 20, 70)), 0xf4f8ff, { rough: 0.15, glow: 0.12 }));

    // a bottle cap where the top coal button was, crimped edge, a bit bent
    const cap = lathe([[0, 0.012], [0.028, 0.012], [0.031, 0.006], [0.031, -0.004], [0.026, -0.004]], 21);
    warp(cap, (p) => { const a = Math.atan2(p.z, p.x); if (Math.hypot(p.x, p.z) > 0.027) { const s = 1 + 0.09 * Math.sign(Math.sin(a * 10.5)); p.x *= s; p.z *= s; } p.y += p.x * 0.12; });
    k.add('mid', paint(on(tr(cap, 0, 0, 0, 90, 0, 0), mid, 6, 22, 0.006, 15), 0xc22a1e, { rough: 0.35, metal: 0.8 }));

    // a stray twig stuck in his side, with a dead leaf
    const twig = merge([limb([[0, 0, 0], [0.05, 0.09, 0.02], [0.08, 0.2, 0.06]], [0.011, 0.008, 0.004], { radial: 5 }), limb([[0.05, 0.09, 0.02], [0.1, 0.12, 0.0]], [0.006, 0.003], { radial: 4 })]);
    const leaf = tr(blob(0.03, 1, 0, 3, true), 0.1, 0.12, 0.0, 0, 0, 30, 1, 0.5, 0.15);
    k.add('base', [paint(on(tr(twig, 0, 0, 0, -70, 0, 0), base, -128, 28, -0.01, 0), 0x3b2c20, { rough: 0.9 }), paint(on(leaf, base, -128, 28, -0.01, 0), 0x6b4a22, { rough: 0.95 })]);

    // the parking ticket, stuck on his belly, curling at the corners
    k.add('mid', on(card(0.13, 0.17, [16, 16, 230, 300], 0.018), mid, 34, -14, 0.014, -9), { map: tex });

    // a puddle that follows him around, and the drip that fills it: the puddle stays flat however the base rolls
    const puddle = paint(tr(new THREE.CircleGeometry(1, 28), 0, -k.dims.baseY + 0.006, 0, -90, 0, 0, R * 1.35, R * 1.05, 1), 0x5f5a52, { rough: 0.05, metal: 0.2 });
    const pool = k.add('base', puddle, { shadow: false });
    upright(k, pool);
    const drops: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const d = k.add('base', paint(lathe([[0, -0.028], [0.012, -0.02], [0.016, -0.006], [0.01, 0.01], [0.004, 0.024], [0, 0.03]], 9), 0x8c867c, { rough: 0.08, glow: 0.05 }), { shadow: false });
      upright(k, d); drops.push(d);
    }
    // three drips around the lower edge, each on its own clock: it swells at the edge, lets go, falls, splashes
    const spots = [[24, 1.1], [-40, 1.7], [150, 2.3]].map(([az, period]) => ({ x: Math.cos(az * D) * R * 0.72, z: Math.sin(az * D) * R * 0.72, period }));
    const edge = -k.dims.baseY * 0.35, floor = -k.dims.baseY + 0.02;
    // positions are meant upright (around the centre of the base); the base itself rolls, so they are turned back
    const inv = new THREE.Quaternion();
    k.onUpdate((_dt, t) => {
      inv.copy(k.body.base.quaternion).invert();
      drops.forEach((d, i) => {
        const s = spots[i], ph = ((t + i * 0.73) / s.period) % 1;
        if (ph < 0.55) { const g = ph / 0.55; d.position.set(s.x, edge - g * 0.02, s.z); d.scale.set(0.4 + g * 0.6, 0.5 + g * 0.9, 0.4 + g * 0.6); }
        else { const f = (ph - 0.55) / 0.45; d.position.set(s.x, edge - 0.02 + (floor - edge) * f * f, s.z); d.scale.set(1, 1.4 - f * 0.4, 1); }
        d.position.applyQuaternion(inv);
        d.visible = ph < 0.98;
      });
      pool.scale.setScalar(1 + 0.03 * Math.sin(t * 1.7));
    });
  },
};
