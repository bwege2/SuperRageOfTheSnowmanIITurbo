// Props of the playable roster of part 2: things that fly, stand or lie in the arena. Same rules as projectiles.ts:
// centred on the origin, facing +X, seen small and fast, one joke each.
import * as THREE from 'three';
import { Kit, at, blob, box, can, cone, cyl, extrude, fitText, lathe, mixCol, noise3, rbox, sph, sticker, torus, tube, warp, PAL } from './parts/kit.ts';

type Anim = (dt: number, time: number) => void;
const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;
const starPts = (n: number, R: number, r: number): [number, number][] => { const p: [number, number][] = []; for (let i = 0; i < n * 2; i++) { const a = PI / 2 + (i / (n * 2)) * PI * 2, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; };
const SNOW = (p: THREE.Vector3, n: THREE.Vector3) => mixCol(0xc9d8f2, 0xffffff, clamp(0.72 + 0.35 * n.y + 0.2 * noise3(p.x * 28, p.y * 28, p.z * 28), 0, 1));

/** a small snowman: three balls, coal eyes, a carrot. Feet at y = foot, returns the height of the head centre */
function snowman(s: Kit, foot: number, size: number): { head: number; mid: number; r: number } {
  const b = 0.17 * size, m = 0.125 * size, h = 0.095 * size, yb = foot + b * 0.92, ym = yb + b * 0.78 + m * 0.62, yh = ym + m * 0.78 + h * 0.7;
  s.add('matte', blob(b, (d) => 1 + 0.05 * noise3(d.x * 3, d.y * 3, d.z * 3), 14, 10), SNOW, at(0, yb, 0, 0, 0, 0, [1, 0.92, 1]));
  s.add('matte', blob(m, (d) => 1 + 0.05 * noise3(d.x * 3 + 4, d.y * 3, d.z * 3), 12, 9), SNOW, at(0, ym, 0));
  s.add('matte', blob(h, (d) => 1 + 0.04 * noise3(d.x * 3 + 9, d.y * 3, d.z * 3), 12, 9), SNOW, at(0, yh, 0));
  for (const z of [-0.36, 0.36]) s.add('gloss', sph(h * 0.16, 6, 5), PAL.coal, at(h * 0.86, yh + h * 0.22, z * h));
  s.add('satin', cone(h * 0.16, h * 0.9, 7), PAL.carrot, at(h * 1.25, yh, 0, 0, 0, -PI / 2));
  for (let i = 0; i < 3; i++) s.add('gloss', sph(m * 0.1, 6, 5), PAL.coal, at(m * 0.97, ym + m * (0.35 - i * 0.35), 0));
  return { head: yh, mid: ym, r: h };
}

export const ROSTER_PROPS = {
  /** Bernd: a paper plane folded from an application form */
  plane(k: Kit, s: Kit): Anim {
    const a = k.atlas(512), form = a.add(320, 128, (c, w, h) => {
      c.fillStyle = '#f7f6ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#28487f'; c.fillRect(0, 0, w, 20);
      fitText(c, ['FORM 27B  APPLICATION FOR AN APPLICATION'], 6, 2, w - 12, 16, '#fff', '900');
      c.fillStyle = '#a3a8b6'; for (let i = 0; i < 5; i++) c.fillRect(12, 34 + i * 18, w * 0.55 - i * 14, 5);
      c.save(); c.translate(w - 64, 74); c.rotate(-0.25); c.strokeStyle = '#c0101c'; c.lineWidth = 5; c.strokeRect(-48, -24, 96, 48); fitText(c, ['DENIED'], -44, -20, 88, 40, '#c0101c', '900'); c.restore();
    });
    // two wings: a label squeezed into a triangle, nose at +X, a little dihedral, and the fold below
    for (const sg of [1, -1]) s.add('decal', warp(a.quad(form, 0.38, 0.13, true), (p) => { const u = (p.x + 0.19) / 0.38, z = (p.y + 0.065) * (1 - u) * 1.05; p.set(p.x, z * 0.3, sg * z); }, false), 0xffffff);
    s.add('decal', warp(a.quad(form, 0.38, 0.13, true), (p) => { const u = (p.x + 0.19) / 0.38; p.set(p.x, -(p.y + 0.065) * (1 - u) * 0.42, 0); }, false), 0xffffff);
    return (dt, t) => { s.group.rotation.x = Math.sin(t * 2.4) * 0.35; s.group.position.y = Math.sin(t * 3.1) * 0.03; s.group.rotation.z = Math.sin(t * 1.7) * 0.08; };
  },
  /** Karen: one star out of five, with an angry face */
  star(k: Kit, s: Kit): Anim {
    s.add('gloss', extrude(starPts(5, 0.15, 0.065), 0.05, 0.012, 2), (p) => mixCol(0xffd23c, 0xff9a10, clamp(0.5 - p.y * 3, 0, 1)), at(0, 0, -0.025));
    const a = k.atlas(256), face = a.add(120, 80, (c, w, h) => {
      c.strokeStyle = '#3a1a00'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(18, 14); c.lineTo(48, 28); c.moveTo(w - 18, 14); c.lineTo(w - 48, 28); c.stroke();
      c.fillStyle = '#3a1a00'; c.beginPath(); c.arc(38, 40, 9, 0, 7); c.arc(w - 38, 40, 9, 0, 7); c.fill();
      c.beginPath(); c.arc(w / 2, h + 6, 22, PI * 1.15, PI * 1.85); c.stroke();
    });
    for (const sg of [1, -1]) s.add('decal', a.quad(face, 0.12, 0.08), 0xffffff, at(0, -0.005, sg * 0.0385, 0, sg < 0 ? PI : 0, 0));
    const tag = sticker(a, 200, 64, ['1/5 TERRIBLE'], { bg: '#fff', fg: '#d0111f', border: '#15161c', style: '900' });
    s.add('decal', a.quad(tag, 0.13, 0.042, true), 0xffffff, at(-0.05, -0.15, 0.01, 0, 0, 0.12));
    return (dt, t) => { s.group.rotation.z -= dt * 8; s.group.rotation.y = Math.sin(t * 6) * 0.4; };
  },
  /** frostine: a ring light on a tripod, the phone in the middle films you */
  ringlight(k: Kit, s: Kit): Anim {
    const ring = s.sub(); ring.group.position.set(0, 0.42, 0); ring.group.rotation.y = -0.9;
    ring.add('glow', torus(0.2, 0.035, 8, 32), 0xfff3fa, at(0, 0, 0, 0, PI / 2, 0));
    ring.add('satin', torus(0.2, 0.045, 6, 32, PI * 2), 0x2a2a34, at(-0.012, 0, 0, 0, PI / 2, 0, [1, 1, 0.6]));
    ring.add('gloss', rbox(0.014, 0.16, 0.08, 0.008, 1), 0x15161c, at(0.01, 0, 0));
    ring.add('glow', box(0.004, 0.13, 0.066), 0xff6fae, at(0.019, 0, 0));
    s.add('metal', cyl(0.012, 0.012, 0.42, 6), 0x9aa3ad, at(0, 0.21, 0));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.4; s.add('metal', tube([[0, 0.02, 0], [Math.cos(a) * 0.22, -0.55, Math.sin(a) * 0.22]], 0.01, { sides: 5, seg: 2 }), 0x9aa3ad); }
    const a = k.atlas(256), live = sticker(a, 120, 56, ['LIVE'], { bg: '#ff2a62', fg: '#fff', style: '900' });
    ring.add('decal', a.quad(live, 0.07, 0.033, true), 0xffffff, at(0.02, 0.27, 0, 0, PI / 2, 0));
    k.glow('glow').value = 3.2;
    const g = k.glow('glow');
    return (dt, t) => { g.value = 2.6 + 1.2 * Math.max(0, Math.sin(t * 9)); ring.group.rotation.x = Math.sin(t * 2) * 0.05; };
  },
  /** Klaus: hand-painted banner on two broomsticks */
  banner(k: Kit, s: Kit): Anim {
    const a = k.atlas(512), cloth = a.add(500, 230, (c, w, h) => {
      c.fillStyle = '#f2ead6'; c.fillRect(0, 0, w, h);
      fitText(c, ['STOP THE SUN!'], 16, 16, w - 32, 120, '#c0101c', 'italic 900');
      fitText(c, ['(and stop hitting me)'], 40, 140, w - 80, 70, '#1b3a8a', 'italic bold');
      c.fillStyle = 'rgba(80,60,30,.25)'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % w, (i * 53) % h, 3, 3);
    });
    const flag = s.sub();
    const g = a.quad(cloth, 0.86, 0.4, true);
    flag.add('decal', warp(g, (p) => { p.z += 0.03 * Math.sin(p.x * 9); }, false), 0xffffff, at(0, 0.32, 0));
    for (const x of [-0.45, 0.45]) s.add('satin', cyl(0.016, 0.016, 1.1, 6), 0xc99458, at(x, 0.05, 0.01));
    return (dt, t) => { flag.group.rotation.x = Math.sin(t * 4) * 0.06; flag.group.position.z = Math.sin(t * 3) * 0.01; };
  },
  /** Harry: the rug, freshly pulled */
  carpet(k: Kit, s: Kit): Anim {
    const a = k.atlas(512), rug = a.add(500, 220, (c, w, h) => {
      c.fillStyle = '#8a1424'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8b23a'; c.lineWidth = 14; c.strokeRect(14, 14, w - 28, h - 28);
      c.strokeStyle = '#1d2a6a'; c.lineWidth = 6; c.strokeRect(34, 34, w - 68, h - 68);
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#e8b23a' : '#1d2a6a'; c.beginPath(); c.moveTo(60 + i * 46, h / 2); c.lineTo(80 + i * 46, h / 2 - 24); c.lineTo(100 + i * 46, h / 2); c.lineTo(80 + i * 46, h / 2 + 24); c.fill(); }
      c.fillStyle = '#e8b23a'; c.beginPath(); c.arc(w / 2, h / 2, 46, 0, 7); c.fill(); fitText(c, ['WAGMI'], w / 2 - 40, h / 2 - 22, 80, 44, '#8a1424', '900');
    });
    // lies on the floor, tipped towards the camera so that one sees what is being pulled away
    const r = s.sub(); r.group.rotation.x = 0.55;
    r.add('decal', a.quad(rug, 1.5, 0.66, true), 0xffffff, at(0, 0, 0, -PI / 2, 0, 0));
    r.add('matte', box(1.5, 0.012, 0.66), 0x5a0c18, at(0, -0.008, 0));
    for (let i = 0; i < 12; i++) for (const x of [-0.76, 0.76]) r.add('matte', cyl(0.006, 0.004, 0.06, 4), 0xf2ead6, at(x + Math.sign(x) * 0.02, 0, -0.3 + i * 0.055, 0, 0, PI / 2));
    let t0 = -1;
    // pulled: it jerks away sideways and flaps
    return (dt, t) => { if (t0 < 0) t0 = t; const k = t - t0; r.group.position.x = k > 0.2 ? -Math.min(3, (k - 0.2) ** 2 * 30) : 0; r.group.rotation.z = k > 0.2 ? Math.sin(k * 30) * 0.12 : 0; };
  },
  /** frostine's fans: they film everything */
  fan(k: Kit, s: Kit): Anim {
    const b = s.sub(), m = snowman(b, -0.3, 1);
    b.add('satin', lathe([0.1, 0, 0.1, 0.03, 0.085, 0.08, 0.04, 0.115, 0.001, 0.12], 12), 0xff6fae, at(0, m.head + 0.04, 0, 0, 0, -0.1));
    b.add('satin', sph(0.03, 8, 6), 0xffffff, at(-0.01, m.head + 0.16, 0));
    b.add('gloss', rbox(0.012, 0.09, 0.05, 0.006, 1), 0x15161c, at(0.2, m.head + 0.03, 0.06, 0, 0, 0.2));
    b.add('glow', box(0.004, 0.078, 0.04), 0xbfe8ff, at(0.208, m.head + 0.03, 0.06, 0, 0, 0.2));
    for (const sg of [1, -1]) b.add('matte', tube([[0, m.mid + 0.03, sg * 0.1], [0.12, m.mid + 0.12, sg * 0.1], [0.19, m.head, 0.06]], 0.01, { sides: 4, seg: 4 }), 0x6b4128);
    k.glow('glow').value = 2;
    return (dt, t) => { b.group.position.y = Math.abs(Math.sin(t * 14)) * 0.05; b.group.rotation.z = Math.sin(t * 14) * 0.08; };
  },
  /** Klaus's friends: hi-vis vest, cardboard sign, will sit anywhere */
  buddy(k: Kit, s: Kit): Anim {
    const b = s.sub(), m = snowman(b, -0.3, 1);
    b.add('satin', lathe([0.001, -0.07, 0.13, -0.07, 0.135, 0.0, 0.125, 0.06, 0.09, 0.09], 14), (p) => (Math.abs(p.y + 0.01) < 0.012 ? new THREE.Color(0xd8dde4) : new THREE.Color(0xfff200)), at(0, m.mid, 0));
    const a = k.atlas(256), sign = sticker(a, 200, 120, ['ME', 'TOO!'], { bg: '#c9a46a', fg: '#15161c', style: 'italic 900', round: 2 });
    b.add('decal', a.quad(sign, 0.16, 0.1, true), 0xffffff, at(0.08, m.head + 0.2, 0.08, 0, -0.3, 0.1));
    b.add('satin', cyl(0.007, 0.007, 0.24, 4), 0xc99458, at(0.08, m.head + 0.06, 0.08));
    return (dt, t) => { b.group.rotation.z = Math.sin(t * 6) * 0.06; };
  },
  /** Karen's manager: comb-over, glasses, tie, clipboard, regrets. Turned towards the camera */
  manager(k: Kit, s: Kit): Anim {
    const b = s.sub(); b.group.rotation.y = -0.75;
    const m = snowman(b, -0.75, 2.4);
    // tie and collar on the middle ball
    b.add('satin', extrude([[0, 0.03], [0.03, -0.01], [0.016, -0.24], [0, -0.28], [-0.016, -0.24], [-0.03, -0.01]], 0.014, 0.004, 1), 0x1d2a6a, at(m.r * 1.36, m.mid + 0.16, 0, 0, PI / 2, 0.12));
    b.add('satin', box(0.05, 0.04, 0.07), 0x1d2a6a, at(m.r * 1.36, m.mid + 0.2, 0));
    for (const z of [-0.05, 0.05]) b.add('matte', box(0.03, 0.06, 0.06), 0xffffff, at(m.r * 1.32, m.mid + 0.21, z, z * 6, 0, 0));
    // glasses and the comb-over
    for (const z of [-0.075, 0.075]) b.add('gloss', torus(0.05, 0.009, 5, 14), 0x15161c, at(m.r * 0.92, m.head + 0.05, z, 0, PI / 2, 0));
    b.add('gloss', box(0.01, 0.01, 0.05), 0x15161c, at(m.r * 0.96, m.head + 0.05, 0));
    // four brave hairs, combed over from one side to the other
    for (let i = 0; i < 4; i++) { const x = -0.05 + i * 0.035, pts: [number, number, number][] = []; for (let j = 0; j <= 8; j++) { const a = -1.2 + (j / 8) * 2.4; pts.push([x, m.head + Math.cos(a) * (m.r + 0.006), Math.sin(a) * (m.r + 0.006)]); } b.add('satin', tube(pts, 0.006, { sides: 4, seg: 10 }), 0x3a2a1e); }
    const a = k.atlas(256), clip = a.add(120, 160, (c, w, h) => { c.fillStyle = '#7a4c26'; c.fillRect(0, 0, w, h); c.fillStyle = '#fbfaf2'; c.fillRect(10, 22, w - 20, h - 30); c.fillStyle = '#9aa0b0'; for (let i = 0; i < 6; i++) c.fillRect(18, 34 + i * 18, w - 40 - (i % 2) * 20, 5); fitText(c, ['POLICY'], 14, 2, w - 28, 18, '#fff', '900'); });
    b.add('decal', a.quad(clip, 0.22, 0.29, true), 0xffffff, at(0.3, m.mid - 0.02, 0.24, 0, -0.2, 0.15));
    const badge = sticker(a, 180, 60, ['MANAGER'], { bg: '#fff', fg: '#1d2a6a', border: '#1d2a6a', style: '900' });
    b.add('decal', a.quad(badge, 0.13, 0.043, true), 0xffffff, at(m.r * 1.3 + 0.02, m.mid + 0.08, 0.13, 0, PI / 2 - 0.3, 0));
    return (dt, t) => { b.group.rotation.z = -0.03 + Math.sin(t * 2.2) * 0.02; };
  },
  /** Harald: hollow chocolate in gold foil, with a fuse. Easter is cancelled */
  hollow(k: Kit, s: Kit): Anim {
    const prof: number[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16, y = -0.13 + t * 0.27, r = 0.1 * Math.sin(PI * t ** 0.85) * (1 - 0.12 * t); prof.push(Math.max(r, 0.001), y); }
    s.add('gloss', warp(lathe(prof, 22), (p) => { p.multiplyScalar(1 + 0.03 * noise3(p.x * 40, p.y * 40, p.z * 40)); }), (p) => mixCol(0xffd75a, 0xc48a10, clamp(0.5 + 0.5 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1)));
    s.add('satin', sph(0.045, 8, 6), 0x4a2410, at(0.07, 0.07, 0.04));
    s.add('gloss', torus(0.1, 0.012, 5, 22), PAL.red, at(0, 0.0, 0, PI / 2, 0, 0));
    s.add('metal', sph(0.022, 8, 6), 0xffc93c, at(0.0, -0.01, 0.1));
    s.add('matte', tube([[0, 0.14, 0], [0.02, 0.18, 0.01], [0.05, 0.2, 0]], 0.007, { sides: 5, seg: 6 }), 0xc9b48a);
    const sp = s.sub(); sp.group.position.set(0.05, 0.205, 0);
    sp.add('glow', new THREE.OctahedronGeometry(0.022), 0xffc040);
    const a = k.atlas(256), lab = sticker(a, 220, 70, ['EASTER: CANCELLED'], { bg: '#fff6dd', fg: '#d0111f', border: '#d0111f', style: '900' });
    s.add('decal', a.wrap(lab, 0.1, 0.12, 0.038, 8), 0xffffff, at(0, -0.05, 0, 0, 0.2, 0));
    k.glow('glow').value = 5;
    return (dt, t) => { s.group.rotation.z -= dt * 4; sp.group.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 29))); };
  },
  /** Steve: the report flag */
  report(k: Kit, s: Kit): Anim {
    s.add('metal', cyl(0.01, 0.01, 0.42, 6), 0xc4ccd6, at(-0.12, 0, 0, 0, 0, -PI / 2.6));
    const flag = s.sub(); flag.group.position.set(-0.04, 0.1, 0);
    flag.add('gloss', warp(extrude([[0, 0], [0.26, -0.06], [0, -0.14]], 0.01, 0.002, 1), (p) => { p.z += 0.02 * Math.sin(p.x * 18); }), 0xe3000f);
    const a = k.atlas(256), mark = a.add(80, 80, (c, w, h) => { fitText(c, ['!'], 0, 0, w, h, '#fff', '900'); });
    for (const sg of [1, -1]) flag.add('decal', a.quad(mark, 0.07, 0.07), 0xffffff, at(0.07, -0.06, sg * 0.013, 0, sg < 0 ? PI : 0, 0));
    const lab = sticker(a, 200, 56, ['REPORTED'], { bg: '#15161c', fg: '#ff3d3d', style: '900' });
    s.add('decal', a.quad(lab, 0.16, 0.045, true), 0xffffff, at(0.02, -0.08, 0.02, 0, 0, -0.1));
    return (dt, t) => { flag.group.rotation.y = Math.sin(t * 12) * 0.25; s.group.rotation.z = Math.sin(t * 5) * 0.12; };
  },
};
void can; void rbox;
