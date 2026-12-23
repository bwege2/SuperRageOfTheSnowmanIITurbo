// Things that fly. Centred on the origin, flying towards +X. The game moves (and may scale) `object`; all own
// motion happens on groups inside it. Seen small and fast: big shapes, loud colours, one joke each.
import * as THREE from 'three';
import type { BuildCtx, ProjectileId } from './contracts.ts';
import { ROSTER_PROPS } from './rosterprops.ts';
import { TRIP_PROPS } from './tripprops.ts';
import { MATSCH_PROPS } from './matschprops.ts';
import { Kit, at, lathe, tube, rbox, box, sph, cyl, cone, torus, can, extrude, blob, warp, noise3, mixCol, sticker, fitText, joinGeo, rng, PAL, type Atlas, type Rect, type V3 } from './parts/kit.ts';

export interface Projectile { object: THREE.Object3D; update(dt: number, time: number): void; dispose(): void }
type Anim = (dt: number, time: number) => void;

const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;
const alongX = (x = 0, y = 0, z = 0) => at(x, y, z, 0, 0, -PI / 2);
const col = (c: number) => new THREE.Color(c);
/** tool variants are handed out in turn, so the sequence is deterministic */
let toolCount = 0;

/** subdivided, bendable, double-sided label sheet in the XY plane */
function sheet(a: Atlas, r: Rect, w: number, h: number, sx: number, sy: number, bend: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const one = (flip: boolean) => {
    const g = new THREE.PlaneGeometry(w, h, sx, sy), uv = g.attributes.uv, s = a.size;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.x + 1 + (r.w - 2) * uv.getX(i)) / s, 1 - (r.y + 1 + (r.h - 2) * (1 - uv.getY(i))) / s);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bend(v); p.setXYZ(i, v.x, v.y, v.z); }
    if (flip) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); } }
    g.computeVertexNormals();
    return g;
  };
  return joinGeo([one(false), one(true)]);
}
const star = (n: number, R: number, r: number): [number, number][] => { const p: [number, number][] = []; for (let i = 0; i < n * 2; i++) { const a = PI / 2 + (i / (n * 2)) * PI * 2, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; };

const BUILD: Record<ProjectileId, (k: Kit, s: Kit) => Anim> = {
  snowball(k, s) {
    const r = rng(3);
    s.add('matte', blob(0.12, (d) => 1 + 0.07 * noise3(d.x * 2.2, d.y * 2.2, d.z * 2.2) + 0.025 * noise3(d.x * 6, d.y * 6, d.z * 6), 18, 14), (p, n) => mixCol(0xd4e2fa, 0xffffff, clamp(0.7 + 0.4 * n.y + 0.25 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1)));
    for (let i = 0; i < 9; i++) { const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.118); s.add(i < 5 ? 'gloss' : 'matte', new THREE.OctahedronGeometry(i < 5 ? 0.02 : 0.011, 0), i < 5 ? 0xd8f3ff : 0x4a4038, at(d.x, d.y, d.z, r() * 6, r() * 6, 0)); }
    return (dt) => { s.group.rotation.z -= dt * 7; s.group.rotation.x += dt * 1.3; };
  },
  carrot(k, s) {
    s.add('satin', lathe([0.001, -0.085, 0.022, -0.08, 0.032, -0.05, 0.03, 0.0, 0.018, 0.06, 0.001, 0.095], 9), (p) => mixCol(0xff8a1e, 0xd9600c, clamp(0.5 + 0.5 * Math.sin(p.y * 160), 0, 1)), alongX());
    for (const a of [0, 2.1, 4.2]) s.add('satin', cone(0.01, 0.04, 4), 0x3f9a3c, at(-0.095, Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0, 0, PI / 2 + 0.3 * Math.cos(a)));
    return (dt) => { s.group.rotation.x += dt * 22; };
  },
  rocket(k, s) {
    s.add('gloss', lathe([0.02, 0, 0.042, 0.004, 0.042, 0.19, 0.05, 0.19, 0.03, 0.26, 0.001, 0.31], 10), (p) => (p.y > 0.19 ? col(0xffc93c) : Math.floor((Math.atan2(p.z, p.x) / (PI * 2) + 0.5) * 6 + p.y * 14) % 2 ? col(0xe02030) : col(0xf4f1e6)), alongX(-0.06));
    s.add('matte', cyl(0.006, 0.006, 0.42, 5), 0xc99458, alongX(-0.2, -0.045, 0));
    for (let i = 0; i < 2; i++) s.add('satin', torus(0.045, 0.006, 4, 10), 0x9aa3ad, at(-0.02 + i * 0.09, -0.004, 0, 0, PI / 2, 0));
    const f = s.sub();
    f.group.position.x = -0.06;
    f.add('glow', lathe([0.001, -0.2, 0.022, -0.1, 0.034, -0.02, 0.02, 0.0], 8), (p) => mixCol(0xffd060, 0xff4a10, clamp(-p.y * 6, 0, 1)), alongX());
    f.add('glow', new THREE.OctahedronGeometry(0.03), 0xffffff, at(-0.01, 0, 0));
    k.glow('glow').value = 4;
    return (dt, t) => { s.group.rotation.x = Math.sin(t * 9) * 0.25; f.group.scale.set(0.8 + 0.4 * Math.sin(t * 61), 0.9 + 0.3 * Math.sin(t * 47), 0.9 + 0.3 * Math.sin(t * 53)); };
  },
  gift(k, s) {
    s.add('gloss', rbox(0.24, 0.22, 0.24, 0.012, 1), (p) => mixCol(0xe02030, 0xb0121e, clamp(0.5 - p.y * 3, 0, 1)));
    s.add('gloss', box(0.246, 0.226, 0.05), 0xffc93c); s.add('gloss', box(0.05, 0.226, 0.246), 0xffc93c);
    for (const sg of [1, -1]) s.add('gloss', torus(0.045, 0.016, 6, 12), 0xffd95a, at(sg * 0.05, 0.14, 0, 0, 0, sg * 0.5, [1.2, 0.8, 1.6]));
    s.add('gloss', sph(0.026, 8, 6), 0xffc93c, at(0, 0.125, 0));
    const a = k.atlas(256), tag = sticker(a, 200, 120, ['TO: YOU'], { bg: '#fff6dd', fg: '#1b3a22', border: '#d0111f', style: 'italic 900' });
    s.add('decal', a.quad(tag, 0.11, 0.066), 0xffffff, at(-0.04, -0.03, 0.1215, 0, 0, 0.15));
    s.add('decal', a.quad(tag, 0.11, 0.066), 0xffffff, at(0.04, -0.03, -0.1215, 0, PI, 0.15));
    return (dt) => { s.group.rotation.z -= dt * 5; s.group.rotation.y += dt * 2.3; };
  },
  elf(k, s) {
    const SKIN = 0xf6c9a0, GREEN = 0x2f9e4f, YEL = 0xffc93c;
    // body with head and hard hat
    s.add('satin', lathe([0.001, -0.09, 0.085, -0.085, 0.07, 0.0, 0.05, 0.045, 0.001, 0.05], 10), (p) => (p.y < -0.06 ? col(0xd3222f) : col(GREEN)));
    s.add('satin', torus(0.064, 0.012, 5, 12), 0x15161b, at(0, -0.035, 0, PI / 2, 0, 0));
    s.add('satin', sph(0.078, 12, 9), SKIN, at(0.012, 0.115, 0));
    for (const sg of [1, -1]) {
      s.add('satin', cone(0.022, 0.09, 5), SKIN, at(0.0, 0.125, sg * 0.095, sg * 1.2, 0, 0, [0.5, 1, 1]));
      s.add('satin', sph(0.022, 8, 6), 0xffffff, at(0.072, 0.13, sg * 0.03));
      s.add('satin', sph(0.009, 5, 4), 0x08080a, at(0.091, 0.13, sg * 0.03));
    }
    s.add('satin', sph(0.022, 8, 6), 0x3a1010, at(0.082, 0.085, 0, 0, 0, 0, [0.5, 1.1, 1]));
    s.add('satin', lathe([0.105, 0.0, 0.108, 0.01, 0.085, 0.016, 0.082, 0.05, 0.06, 0.082, 0.001, 0.095], 12), YEL, at(0.006, 0.145, 0, 0, 0, -0.1));
    s.add('satin', rbox(0.016, 0.03, 0.16, 0.005, 1), 0xf4f1e6, at(0.0, 0.215, 0, 0, 0, -0.1));
    const limb = (x: number, y: number, z: number, arm: boolean) => {
      const l = s.sub();
      l.group.position.set(x, y, z);
      if (arm) { l.add('satin', tube([[0, 0, 0], [0.0, -0.11, 0]], 0.02, { sides: 6, seg: 2 }), GREEN); l.add('satin', sph(0.026, 6, 5), 0xd3222f, at(0, -0.12, 0)); }
      else {
        l.add('satin', lathe([0.024, -0.13, 0.03, 0.0], 6), (p) => (Math.floor(p.y * 50) % 2 ? col(0xd3222f) : col(0xf4f1e6)));
        l.add('satin', tube([[-0.02, -0.14, 0], [0.04, -0.145, 0], [0.085, -0.13, 0], [0.09, -0.1, 0]], (t) => 0.026 * (1 - 0.7 * t), { sides: 6, seg: 8 }), 0x2a7a3a);
        l.add('satin', sph(0.012, 5, 4), YEL, at(0.09, -0.092, 0));
      }
      return l;
    };
    const legL = limb(0, -0.075, -0.035, false).group, legR = limb(0, -0.075, 0.035, false).group, armL = limb(0.01, 0.03, -0.085, true).group;
    // the other arm carries his demands
    const armR = limb(0.01, 0.03, 0.085, true);
    armR.add('satin', cyl(0.006, 0.006, 0.2, 4), 0xc99458, at(0, -0.2, 0));
    const a = k.atlas(256), sign = sticker(a, 240, 150, ['ON STRIKE', '(still running)'], { bg: '#fff', fg: '#d0111f', border: '#111', style: '900' });
    armR.add('decal', a.quad(sign, 0.15, 0.094, true), 0xffffff, at(0, -0.3, 0.004, 0, 0, PI));
    armR.group.rotation.z = PI - 0.2;
    return (dt, t) => {
      const ph = t * 19, sw = Math.sin(ph);
      legL.rotation.z = sw * 1.05; legR.rotation.z = -sw * 1.05; armL.rotation.z = -sw * 1.2;
      armR.group.rotation.z = PI - 0.25 + Math.sin(ph * 2) * 0.12;
      s.group.position.y = 0.045 + Math.abs(Math.cos(ph)) * 0.03;
      s.group.rotation.z = -0.28 + Math.sin(ph * 2) * 0.05;
    };
  },
  parcel(k, s) {
    const g = warp(new THREE.BoxGeometry(0.3, 0.22, 0.24, 3, 3, 3), (p) => { const d = Math.hypot(p.x - 0.15, p.y - 0.11, p.z - 0.12); if (d < 0.13) { const f = 1 - 0.45 * (1 - d / 0.13); p.set(0.15 + (p.x - 0.15) * 1, p.y * f + (1 - f) * 0.0, p.z * f); p.x -= 0.05 * (1 - d / 0.13); } p.multiplyScalar(1 + 0.02 * noise3(p.x * 9, p.y * 9, p.z * 9)); }, false);
    s.add('matte', g, (p) => mixCol(0xc49a60, 0x9c7440, clamp(0.5 + 0.5 * noise3(p.x * 14, p.y * 40, p.z * 14), 0, 1)));
    s.add('satin', box(0.306, 0.226, 0.055), 0xe2cf9c); s.add('satin', box(0.07, 0.226, 0.246), 0xe2cf9c, at(-0.04, 0, 0));
    const a = k.atlas(512);
    const frag = sticker(a, 300, 110, ['FRAGILE'], { bg: '#fff', fg: '#e3000f', border: '#e3000f', style: '900' });
    const up = a.add(140, 180, (c, w, h) => { c.strokeStyle = '#1d1208'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#1d1208'; c.beginPath(); c.moveTo(w / 2, 20); c.lineTo(w - 26, 76); c.lineTo(w / 2 + 16, 76); c.lineTo(w / 2 + 16, 122); c.lineTo(w / 2 - 16, 122); c.lineTo(w / 2 - 16, 76); c.lineTo(26, 76); c.fill(); fitText(c, ['THIS SIDE', 'UP'], 14, 126, w - 28, 44, '#1d1208', '900'); });
    const miss = sticker(a, 300, 120, ['SORRY WE', 'MISSED YOU'], { bg: '#ffe100', fg: '#111', style: 'italic 900' });
    s.add('decal', a.quad(frag, 0.2, 0.073), 0xffffff, at(-0.03, 0.05, 0.1235, 0, 0, -0.08));
    s.add('decal', a.quad(up, 0.075, 0.096), 0xffffff, at(0.09, -0.04, 0.1235, 0, 0, PI));
    s.add('decal', a.quad(frag, 0.2, 0.073), 0xffffff, at(0.03, -0.04, -0.1235, 0, PI, 0.1));
    s.add('decal', a.quad(miss, 0.16, 0.064), 0xffffff, at(-0.06, 0.1135, 0, -PI / 2, 0, 0.2));
    s.add('decal', a.quad(miss, 0.16, 0.064), 0xffffff, at(-0.05, -0.05, 0.1235, 0, 0, 0.12));
    return (dt) => { s.group.rotation.z -= dt * 4.2; s.group.rotation.x += dt * 1.7; };
  },
  egg(k, s) {
    const BANDS = [0xff3d6e, 0xffe100, 0x19c8ff, 0x8a3df0, 0x2f9e4f];
    const prof: number[] = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, y = -0.085 + t * 0.175, r = 0.066 * Math.sin(PI * t ** 0.86) * (1 - 0.14 * t); prof.push(Math.max(r, 0.001), y); }
    s.add('gloss', lathe(prof, 20), (p) => {
      const a = Math.atan2(p.z, p.x), v = (p.y + 0.085) / 0.175 + 0.035 * Math.abs(((a * 5) / PI) % 2 - 1), b = Math.floor(v * 6);
      return b % 2 ? col(0xfff6f0) : col(BANDS[(b / 2) % 5 | 0]);
    }, alongX());
    return (dt, t) => { s.group.rotation.x += dt * 9; s.group.rotation.z = Math.sin(t * 5) * 0.5; };
  },
  salt(k, s) {
    const r = rng(8);
    const cube = (sz: number, x: number, y: number, z: number, big: boolean) => s.add(big ? 'gloss' : 'glow', rbox(sz, sz, sz, sz * 0.12, 1), big ? 0xf4f8ff : 0xdfeaff, at(x, y, z, r() * 3, r() * 3, r() * 3));
    cube(0.11, 0, 0, 0, true); cube(0.07, 0.07, 0.05, 0.02, true); cube(0.06, -0.06, -0.05, 0.04, true);
    for (let i = 0; i < 9; i++) cube(0.018 + r() * 0.022, (r() - 0.5) * 0.3 - 0.05, (r() - 0.5) * 0.26, (r() - 0.5) * 0.24, false);
    k.glow('glow').value = 1.1;
    return (dt) => { s.group.rotation.z -= dt * 5; s.group.rotation.y += dt * 3.1; };
  },
  paper(k, s) {
    const a = k.atlas(512);
    const letter = a.add(300, 420, (c, w, h) => {
      c.fillStyle = '#fbfaf2'; c.fillRect(0, 0, w, h);
      fitText(c, ['NORTH POLE HOLDINGS'], 20, 14, w - 40, 30, '#1f7a3d', '900'); c.fillStyle = '#1f7a3d'; c.fillRect(20, 48, w - 40, 4);
      fitText(c, ["YOU'RE", 'FIRED'], 24, 66, w - 48, 150, '#e3000f', 'italic 900');
      c.fillStyle = '#9a9a92'; for (let i = 0; i < 7; i++) c.fillRect(28, 236 + i * 17, (w - 56) * (i === 6 ? 0.45 : 1 - (i % 3) * 0.06), 6);
      fitText(c, ['Merry Christmas.  - S. Claus, CEO'], 28, 366, w - 56, 26, '#222', 'italic bold');
    });
    const mk = (i: number) => { const p = s.sub(); p.add('decal', sheet(a, letter, 0.25, 0.35, 5, 7, (v) => { v.z = 0.05 * Math.sin(v.y * 9 + i * 2) + 0.35 * v.x * v.x * (i ? -1 : 1); }), 0xffffff); return p.group; };
    const p0 = mk(0), p1 = mk(1);
    p1.position.set(-0.16, 0.05, -0.07); p1.scale.setScalar(0.8);
    return (dt, t) => {
      p0.rotation.set(Math.sin(t * 7) * 0.5, 0.45 + Math.sin(t * 5.3) * 0.5, -0.25 + Math.sin(t * 3.1) * 0.35);
      p1.rotation.set(Math.cos(t * 6) * 0.7, -0.3 + Math.sin(t * 4.1 + 1) * 0.7, 0.6 + Math.sin(t * 3.7) * 0.5);
      p0.position.y = Math.sin(t * 9) * 0.02;
    };
  },
  bottle(k, s) {
    // mulled wine mug from the Christmas market
    s.add('gloss', lathe([0.001, -0.09, 0.066, -0.09, 0.072, -0.08, 0.074, -0.06, 0.074, -0.0599, 0.076, 0.06, 0.076, 0.0601, 0.076, 0.07, 0.084, 0.09, 0.076, 0.09, 0.068, 0.07, 0.064, -0.07, 0.001, -0.072], 16), (p) => (p.y > 0.0605 || p.y < -0.0605 ? col(0xf4f1e6) : col(0x163f96)));
    s.add('gloss', torus(0.045, 0.014, 6, 12, PI * 1.1), 0x163f96, at(-0.072, 0, 0, 0, 0, PI / 2 - 0.1));
    s.add('gloss', cyl(0.066, 0.066, 0.004, 14), 0x5a0a1c, at(0, 0.068, 0));
    for (const [x, y, z, r] of [[0.03, 0.12, 0.01, 0.04], [0.07, 0.17, -0.01, 0.028], [0.0, 0.2, 0.02, 0.02], [0.11, 0.21, 0.0, 0.016]] as const) s.add('gloss', blob(r, (d) => 1 + 0.25 * noise3(d.x * 2 + x * 30, d.y * 2, d.z * 2), 8, 6), 0x7a0f24, at(x, y, z, 0, 0, 0.5, [1, 1.3, 1]));
    s.add('gloss', tube([[0.0, 0.07, 0], [0.015, 0.1, 0.005], [0.03, 0.12, 0.01]], 0.022, { sides: 6, seg: 5 }), 0x7a0f24);
    const a = k.atlas(512), name = sticker(a, 400, 130, ['MULLED WINE'], { bg: '#163f96', fg: '#f4f1e6', border: '#f4f1e6', style: 'italic 900' });
    const dep = sticker(a, 300, 80, ['deposit 9.00 - no refunds'], { bg: '#ffe100', fg: '#111', style: '900' });
    s.add('decal', a.wrap(name, 0.0755, 0.15, 0.05, 8), 0xffffff, at(0, 0.005, 0));
    s.add('decal', a.wrap(dep, 0.0755, 0.14, 0.036, 8), 0xffffff, at(0, 0.0, 0, 0, PI, 0));
    return (dt) => { s.group.rotation.z -= dt * 6; };
  },
  flame(k, s) {
    const tear = (r: number, len: number) => lathe([0.001, -len, r * 0.35, -len * 0.6, r * 0.8, -len * 0.25, r, 0, r * 0.75, r * 0.6, 0.001, r * 0.95], 10);
    s.add('glowO', tear(0.1, 0.3), (p) => mixCol(0xff5a10, 0xe01a10, clamp(-p.y * 4, 0, 1)), alongX(0.04));
    s.add('glowM', tear(0.07, 0.2), 0xffc030, alongX(0.055));
    s.add('glowC', tear(0.04, 0.11), 0xfff6d0, alongX(0.07));
    const licks = [0, 1].map((i) => { const l = s.sub(); l.add('glowO', tear(0.045, 0.16), 0xff7a1a, alongX()); l.group.position.set(-0.1, i ? -0.06 : 0.06, i ? 0.03 : -0.03); l.group.rotation.z = i ? 0.5 : -0.5; return l.group; });
    k.glow('glowO').value = 2.4; k.glow('glowM').value = 3.6; k.glow('glowC').value = 6;
    return (dt, t) => {
      s.group.scale.set(1 + 0.18 * Math.sin(t * 37), 1 + 0.14 * Math.sin(t * 51 + 1), 1 + 0.14 * Math.sin(t * 43 + 2));
      s.group.rotation.x += dt * 5;
      for (let i = 0; i < 2; i++) licks[i].scale.setScalar(0.7 + 0.5 * Math.sin(t * (29 + i * 13) + i * 2));
    };
  },
  sunflare(k, s) {
    s.add('glowC', sph(0.1, 14, 10), (p) => mixCol(0xffd040, 0xffffff, clamp(0.6 + p.z * 5, 0, 1)));
    const ring = (n: number, r0: number, len: number, w: number, c: number, bucket: string) => { const g = s.sub(); for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; g.add(bucket, cone(w, len * (i % 2 ? 0.6 : 1), 4, true), c, at(Math.cos(a) * r0, Math.sin(a) * r0, 0, 0, 0, a - PI / 2, [1, 1, 0.5])); } return g.group; };
    const r1 = ring(10, 0.09, 0.14, 0.035, 0xffc020, 'glowM'), r2 = ring(8, 0.085, 0.09, 0.03, 0xff7a10, 'glowO');
    r2.position.z = -0.02;
    const corona = s.sub();
    corona.add('glowO', torus(0.15, 0.012, 4, 24), 0xff5a10);
    k.glow('glowC').value = 6; k.glow('glowM').value = 3.6; k.glow('glowO').value = 2.6;
    return (dt, t) => { r1.rotation.z += dt * 4; r2.rotation.z -= dt * 6; const p = 1 + 0.12 * Math.sin(t * 17); r1.scale.setScalar(p); corona.group.scale.setScalar(1 + 0.25 * ((t * 2.5) % 1)); corona.group.rotation.x = 0.4 * Math.sin(t * 3); };
  },
  jet(k, s) {
    const WHITE = 0xf4f6fa, GOLD = 0xffc93c;
    s.add('gloss', lathe([0.001, -0.3, 0.018, -0.29, 0.036, -0.22, 0.048, -0.05, 0.048, 0.14, 0.04, 0.22, 0.02, 0.28, 0.001, 0.3], 12), (p) => mixCol(WHITE, 0xc9d2e2, clamp(0.3 - p.x * 8, 0, 1)), alongX());
    // cockpit glass, gold cheat line, windows
    s.add('gloss', blob(0.04, () => 1, 8, 6), 0x101822, at(0.185, 0.016, 0, 0, 0, -0.25, [1.5, 0.75, 0.82]));
    for (const sg of [1, -1]) {
      s.add('gloss', box(0.36, 0.01, 0.004), GOLD, at(-0.03, -0.002, sg * 0.0475));
      for (let i = 0; i < 5; i++) s.add('gloss', sph(0.01, 6, 4), 0x101822, at(-0.1 + i * 0.045, 0.016, sg * 0.0445, 0, 0, 0, [1, 1, 0.3]));
      // swept wing with winglet, engine on a pylon
      s.add('gloss', extrude([[0.06, 0], [-0.04, 0], [-0.17, 0.24], [-0.11, 0.24]], 0.012, 0.004, 1), WHITE, at(0.0, -0.02, sg * 0.03, sg * PI / 2 - sg * 0.08, 0, 0));
      s.add('gloss', extrude([[0, 0], [-0.055, 0], [-0.085, 0.06], [-0.05, 0.06]], 0.008, 0.002, 1), GOLD, at(-0.112, 0.0, sg * 0.268));
      s.add('gloss', lathe([0.02, -0.07, 0.03, -0.055, 0.03, 0.05, 0.024, 0.06, 0.02, 0.06], 8), WHITE, alongX(-0.18, 0.03, sg * 0.075));
      s.add('glow', cyl(0.02, 0.02, 0.004, 8), 0xff9a40, alongX(-0.251, 0.03, sg * 0.075));
      s.add('gloss', extrude([[0.03, 0], [-0.025, 0], [-0.07, 0.11], [-0.035, 0.11]], 0.008, 0.002, 1), WHITE, at(-0.25, 0.145, 0, sg * PI / 2, 0, 0));
    }
    s.add('gloss', extrude([[0.07, 0], [-0.04, 0], [-0.095, 0.115], [-0.045, 0.115]], 0.012, 0.004, 1), (p) => (p.y > 0.06 ? col(GOLD) : col(WHITE)), at(-0.2, 0.035, 0));
    const a = k.atlas(512), co2 = a.add(440, 70, (c, w, h) => { fitText(c, ['CO2 NEUTRAL*'], 4, 2, w - 8, h - 4, '#1f7a3d', 'italic 900'); });
    for (const sg of [1, -1]) s.add('decal', a.quad(co2, 0.2, 0.032), 0xffffff, at(0.02, -0.022, sg * 0.049, 0, sg < 0 ? PI : 0, 0));
    k.glow('glow').value = 4;
    return (dt, t) => { s.group.rotation.x = Math.sin(t * 3.1) * 0.35 + 0.15; s.group.rotation.z = Math.sin(t * 2.3) * 0.06; };
  },
  tool(k, s) {
    const kind = toolCount++ % 3, STEEL = 0xc4ccd6;
    if (kind === 0) {
      // spanner
      const sh = new THREE.Shape();
      sh.moveTo(-0.11, -0.018); sh.lineTo(0.09, -0.02); sh.lineTo(0.12, -0.05); sh.lineTo(0.17, -0.05); sh.lineTo(0.185, -0.022); sh.lineTo(0.14, -0.02); sh.lineTo(0.125, 0); sh.lineTo(0.14, 0.02); sh.lineTo(0.185, 0.022); sh.lineTo(0.17, 0.05); sh.lineTo(0.12, 0.05); sh.lineTo(0.09, 0.02); sh.lineTo(-0.11, 0.018);
      sh.absarc(-0.14, 0, 0.042, 0.45, PI * 2 - 0.45, false);
      const hole = new THREE.Path(); hole.absarc(-0.14, 0, 0.02, 0, PI * 2, true); sh.holes.push(hole);
      s.add('metal', extrude(sh, 0.022, 0.005, 1, 10), STEEL);
      s.add('satin', box(0.12, 0.014, 0.024), PAL.red, at(-0.02, 0, 0));
    } else if (kind === 1) {
      // claw hammer
      s.add('satin', lathe([0.016, -0.18, 0.02, -0.17, 0.017, -0.05, 0.014, 0.13], 8), (p) => mixCol(0xd9a25e, 0x9a6230, clamp(0.5 + 0.5 * noise3(p.x * 60, p.y * 6, p.z * 60), 0, 1)), alongX());
      s.add('satin', lathe([0.019, -0.18, 0.023, -0.17, 0.021, -0.07], 8), 0xe02030, alongX());
      s.add('metal', rbox(0.06, 0.1, 0.05, 0.012, 2), STEEL, at(0.14, 0.01, 0));
      s.add('metal', can(0.03, 0.05, 0.008, 10), 0xe8eef5, at(0.14, 0.05, 0));
      for (const z of [-0.012, 0.012]) s.add('metal', tube([[0.14, -0.03, z], [0.15, -0.07, z * 1.3], [0.12, -0.105, z * 1.6]], (t) => 0.014 * (1 - 0.6 * t), { sides: 5, seg: 6 }), STEEL);
    } else {
      // hand saw
      const pts: [number, number][] = [[-0.06, 0.045], [0.2, 0.02], [0.2, -0.012]];
      for (let i = 0; i < 13; i++) pts.push([0.19 - i * 0.02, -0.03 - (i % 1) * 0], [0.18 - i * 0.02, -0.012 - i * 0.0025]);
      pts.push([-0.06, -0.05]);
      s.add('metal', extrude(pts, 0.006, 0.001, 1), (p) => mixCol(0xe8eef5, 0x9aa3ad, clamp(0.5 + p.y * 14, 0, 1)));
      const h = new THREE.Shape([[-0.05, 0.06], [-0.05, -0.07], [-0.14, -0.08], [-0.17, -0.02], [-0.15, 0.06]].map((p) => new THREE.Vector2(p[0], p[1])));
      const hole = new THREE.Path(); hole.absellipse(-0.108, -0.012, 0.03, 0.04, 0, PI * 2, true, 0); h.holes.push(hole);
      s.add('satin', extrude(h, 0.03, 0.008, 2, 8), 0xff8a1e);
      for (const y of [0.03, -0.04]) s.add('metal', cyl(0.008, 0.008, 0.034, 6), 0xffc93c, at(-0.065, y, 0, PI / 2, 0, 0));
    }
    return (dt) => { s.group.rotation.z -= dt * 11; s.group.rotation.x = 0.35; };
  },
  coin(k, s) {
    const GOLD = 0xffc93c;
    s.add('gloss', lathe([0.001, -0.014, 0.088, -0.014, 0.1, -0.018, 0.104, 0, 0.1, 0.018, 0.088, 0.014, 0.001, 0.014], 24), (p) => mixCol(GOLD, 0xd99a10, Math.hypot(p.x, p.z) > 0.09 ? 0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 40) : 0.2), at(0, 0, 0, PI / 2, 0, 0));
    for (const sg of [1, -1]) {
      s.add('gloss', extrude(star(6, 0.062, 0.02), 0.008, 0.003, 1), 0xfff3b8, at(0, 0.008, sg * 0.016));
      s.add('gloss', cyl(0.014, 0.014, 0.008, 6), 0x15161b, at(0, 0.008, sg * 0.018, PI / 2, 0, 0));
    }
    const a = k.atlas(256), hodl = a.add(250, 60, (c, w, h) => { fitText(c, ['HODL  1 COAL'], 2, 2, w - 4, h - 4, '#5a3a00', '900'); });
    for (const sg of [1, -1]) s.add('decal', a.quad(hodl, 0.12, 0.029), 0xffffff, at(0, -0.066, sg * 0.0148, 0, sg < 0 ? PI : 0, 0));
    for (const [x, y] of [[0.13, 0.09], [-0.12, -0.1]] as const) s.add('glow', extrude(star(4, 0.03, 0.007), 0.004, 0, 1), 0xfff6c0, at(x, y, 0));
    k.glow('glow').value = 3;
    return (dt, t) => { s.group.rotation.y += dt * 13; s.group.rotation.z = Math.sin(t * 4) * 0.2; };
  },
  stamp(k, s) {
    // flies face first, turned a little towards the camera
    const m = at(0, 0, 0, 0, -0.6, 0);
    s.add('satin', lathe([0.001, -0.17, 0.03, -0.165, 0.042, -0.14, 0.04, -0.115, 0.02, -0.09, 0.018, -0.03, 0.035, -0.01], 12), (p) => mixCol(0x9a6230, 0x6b4128, clamp(0.5 + 0.5 * noise3(p.x * 50, p.y * 8, p.z * 50), 0, 1)), m.clone().multiply(alongX()));
    s.add('satin', rbox(0.04, 0.13, 0.22, 0.01, 1), 0x7a4c26, m.clone().multiply(at(0.01, 0, 0)));
    s.add('matte', box(0.018, 0.118, 0.208), 0xc0101c, m.clone().multiply(at(0.038, 0, 0)));
    const a = k.atlas(512);
    const denied = a.add(400, 220, (c, w, h) => { c.translate(w, 0); c.scale(-1, 1); c.strokeStyle = '#5a0008'; c.lineWidth = 12; c.strokeRect(12, 12, w - 24, h - 24); fitText(c, ['DENIED'], 30, 30, w - 60, h - 60, '#5a0008', '900'); });
    s.add('decal', a.quad(denied, 0.2, 0.11), 0xffffff, m.clone().multiply(at(0.0475, 0, 0, 0, PI / 2, 0)));
    for (const [x, y, z, r] of [[0.11, 0.07, 0.02, 0.018], [0.09, -0.08, -0.05, 0.013], [0.15, -0.01, 0.07, 0.01]] as const) s.add('gloss', sph(r, 6, 5), 0xd0111f, at(x, y, z, 0, 0, 0, [1.5, 1, 1]));
    return (dt, t) => { s.group.rotation.x = Math.sin(t * 6) * 0.3; s.group.rotation.z = Math.sin(t * 11) * 0.08; };
  },
  glue(k, s) {
    const GLUE = 0xf4dc6a;
    s.add('gloss', blob(0.12, (d) => 1 + 0.2 * noise3(d.x * 2.2, d.y * 2.2, d.z * 2.2) + 0.3 * Math.max(0, d.x) ** 2 - 0.2 * Math.max(0, -d.x), 16, 12), (p) => mixCol(GLUE, 0xd9a82a, clamp(0.35 - p.y * 5, 0, 1)), at(0, 0, 0, 0, 0, 0, [1.15, 0.85, 0.9]));
    for (const [x, z, l] of [[0.04, 0.02, 0.1], [-0.04, -0.02, 0.17], [-0.1, 0.03, 0.09]] as const) {
      s.add('gloss', tube([[x, -0.05, z], [x - 0.03, -0.06 - l * 0.6, z], [x - 0.055, -0.06 - l, z]], (t) => 0.03 * (1 - 0.8 * t) + 0.004, { sides: 6, seg: 8 }), GLUE);
      s.add('gloss', sph(0.02, 7, 5), 0xe9c84a, at(x - 0.055, -0.065 - l, z, 0, 0, 0, [1, 1.3, 1]));
    }
    // the tube it came from is still in there
    s.add('satin', rbox(0.14, 0.05, 0.022, 0.01, 1), 0xf4f1e6, at(0.05, 0.07, 0.07, 0.2, 0.3, 0.6));
    s.add('satin', cyl(0.014, 0.02, 0.03, 6), 0xe02030, at(0.105, 0.146, 0.086, 0.2, 0.3, 0.6 - PI / 2));
    const a = k.atlas(256), lab = sticker(a, 200, 60, ['LAST GENERATION GLUE'], { bg: '#e02030', fg: '#fff', style: '900', round: 4 });
    s.add('decal', a.quad(lab, 0.1, 0.03), 0xffffff, at(0.05, 0.07, 0.07, 0.2, 0.3, 0.6).multiply(at(0, 0, 0.0115)));
    return (dt, t) => { const w = Math.sin(t * 14); s.group.scale.set(1 + 0.14 * w, 1 - 0.1 * w, 1 - 0.06 * w); s.group.rotation.z = Math.sin(t * 5) * 0.2 + 0.15; };
  },
  heart(k, s) {
    const h = new THREE.Shape();
    h.moveTo(0, -0.1); h.bezierCurveTo(-0.16, 0.0, -0.13, 0.12, -0.055, 0.1); h.bezierCurveTo(-0.02, 0.09, 0, 0.06, 0, 0.045); h.bezierCurveTo(0, 0.06, 0.02, 0.09, 0.055, 0.1); h.bezierCurveTo(0.13, 0.12, 0.16, 0.0, 0, -0.1);
    s.add('glowH', extrude(h, 0.075, 0.024, 3, 10), (p) => mixCol(0xff2a62, 0xff7aa0, clamp(p.y * 6 + 0.4, 0, 1)));
    s.add('gloss', blob(0.022, () => 1, 6, 5), 0xffffff, at(-0.06, 0.05, 0.062, 0, 0, 0.6, [1.6, 0.8, 0.3]));
    const sp = s.sub();
    for (const [x, y, sz] of [[0.14, 0.1, 0.035], [-0.15, -0.04, 0.025], [0.1, -0.11, 0.02]] as const) sp.add('glow', extrude(star(4, sz, sz * 0.25), 0.004, 0, 1), 0xfff0f6, at(x, y, 0.03));
    k.glow('glowH').value = 0.55; k.glow('glow').value = 4;
    const gh = k.glow('glowH');
    return (dt, t) => {
      const b = (t * 2.4) % 1, beat = 1 + 0.2 * Math.exp(-b * 9) + 0.12 * Math.exp(-Math.abs(b - 0.3) * 14);
      s.group.scale.setScalar(beat); s.group.rotation.y = Math.sin(t * 4) * 0.6; gh.value = 0.45 + 1.1 * (beat - 1);
      sp.group.rotation.z = t * 2; sp.group.scale.setScalar(0.8 + 0.3 * Math.sin(t * 13));
    };
  },
  bomb(k, s) {
    s.add('satin', sph(0.12, 18, 14), (p) => mixCol(0x1c1e26, 0x3a3f4c, clamp(p.y * 4 + p.z * 3, 0, 1)));
    s.add('iron', can(0.04, 0.035, 0.006, 10), 0x4a5260, at(0.045, 0.105, 0, 0, 0, -0.4));
    s.add('matte', tube([[0.058, 0.135, 0], [0.085, 0.18, 0.01], [0.13, 0.19, 0.0], [0.15, 0.225, -0.01]], 0.008, { sides: 5, seg: 10 }), 0xc9b48a);
    // festive ribbon with a bow, because it is a present, technically
    s.add('gloss', torus(0.122, 0.014, 5, 24), PAL.red, at(0, 0, 0, 0, PI / 2, 0, [1, 1, 1.8]));
    for (const sg of [1, -1]) s.add('gloss', torus(0.03, 0.012, 5, 10), PAL.red, at(0, -0.02 + sg * 0.035, 0.128, 0, 0, sg * 0.3, [0.8, 1.2, 1]));
    const a = k.atlas(256), skull = a.add(160, 160, (c, w) => {
      c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(w / 2, 66, 54, 0, 7); c.fill(); c.fillRect(48, 96, 64, 44);
      c.fillStyle = '#15161b'; c.beginPath(); c.arc(56, 66, 17, 0, 7); c.arc(104, 66, 17, 0, 7); c.fill(); c.beginPath(); c.moveTo(80, 84); c.lineTo(70, 102); c.lineTo(90, 102); c.fill();
      for (let i = 0; i < 3; i++) c.fillRect(63 + i * 16, 112, 4, 28);
    });
    s.add('decal', a.wrap(skull, 0.1215, 0.1, 0.1, 6), 0xffffff, at(0, 0.0, 0, 0, 0.75, 0));
    s.add('decal', a.wrap(skull, 0.1215, 0.1, 0.1, 6), 0xffffff, at(0, 0.0, 0, 0, -0.75 + PI, 0));
    const sp = s.sub();
    sp.group.position.set(0.152, 0.23, -0.01);
    sp.add('glow', new THREE.OctahedronGeometry(0.03), 0xffc040); sp.add('glow', extrude(star(4, 0.06, 0.012), 0.004, 0, 1), 0xffffff);
    k.glow('glow').value = 5;
    return (dt, t) => { s.group.rotation.z -= dt * 3.2; sp.group.rotation.z = t * 17; sp.group.scale.setScalar(0.6 + 0.5 * Math.abs(Math.sin(t * 31))); };
  },
  sock(k, s) {
    const path: V3[] = [[-0.07, 0.15, 0], [-0.07, 0.03, 0], [-0.05, -0.06, 0], [0.03, -0.095, 0], [0.12, -0.09, 0]];
    s.add('matte', tube(path, (t) => 0.052 * (t > 0.85 ? Math.sqrt(1 - ((t - 0.85) / 0.16) ** 2 * 0.8) : 1) * (1 + 0.06 * Math.sin(t * 11)), { seg: 26, sides: 10 }), (p) => {
      if (p.x > 0.09) return col(0xd3222f);
      if (p.x < -0.06 && p.y < -0.04 && p.y > -0.13) return col(0xd3222f);
      const v = p.y > -0.03 ? p.y : -p.x * 0.9 - 0.05;
      return Math.floor(v * 28 + 20) % 2 ? col(0x2f9e4f) : col(0xf4f1e6);
    });
    for (let i = 0; i < 3; i++) s.add('matte', torus(0.054, 0.012, 5, 14), 0xf4f1e6, at(-0.07, 0.125 + i * 0.016, 0, PI / 2, 0, 0));
    // hole at the toe with something looking out
    s.add('matte', sph(0.026, 8, 6), 0x15161b, at(0.15, -0.075, 0.03, 0, 0, 0, [0.6, 1, 1]));
    s.add('satin', sph(0.017, 8, 6), 0xff8a1e, at(0.165, -0.073, 0.034));
    const st = k.sub();
    for (let i = 0; i < 3; i++) { const pts: V3[] = []; for (let j = 0; j <= 6; j++) pts.push([-0.1 + i * 0.045 + 0.022 * Math.sin(j * 1.5 + i), 0.19 + j * 0.03, 0.02 * Math.cos(j * 1.3 + i)]); st.add('glow', tube(pts, (t) => 0.009 * Math.sin(PI * (0.1 + 0.9 * t)) + 0.002, { seg: 14, sides: 4 }), 0x8aff3a); }
    k.glow('glow').value = 2.2;
    return (dt, t) => { s.group.rotation.z = Math.sin(t * 4) * 0.5 - 0.2; st.group.rotation.z = s.group.rotation.z * 0.6; st.group.position.y = ((t * 0.5) % 1) * 0.04; st.group.scale.set(1 + 0.2 * Math.sin(t * 6), 1 + 0.1 * Math.sin(t * 4), 1); };
  },  ...ROSTER_PROPS, ...TRIP_PROPS, ...MATSCH_PROPS,
};

export function buildProjectile(ctx: BuildCtx, id: ProjectileId): Projectile {
  const k = new Kit(ctx), s = k.sub();
  const anim = BUILD[id](k, s);
  const object = k.bake();
  return { object, update: anim, dispose: () => k.dispose() };
}

void [cyl, can, sticker];
