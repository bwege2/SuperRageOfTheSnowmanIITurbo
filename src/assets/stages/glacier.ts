// The Last Glacier: the fight is on the last tongue of ice. Right behind the fighters the ice ends (sign: TODAY), far down
// the bare valley stand the signs of 2010 and 1990. Fleece blankets keep the sun off the ice, tourists take selfies on the
// platform, the melt water runs. On a knock-out a piece of the edge breaks off. setThaw() turns the old snow into bare ice
// and blue puddles.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import { Atlas, BODY, Batch, Glows, HAND, M, Motes, cyl, disposeAll, extrude, grime, keyLight, litMat, post, rbox, smooth, sph, text, tube, unlitMat, type Slot } from './common-b.ts';
import { Contacts, Life, Puffs, Sky, floor, lump, mixHex, noiseTex, pick, pillow, rng, snowFolk, type FigOpts, type P3 } from './kit.ts';
import { Thaw } from './thaw.ts';

const EDGE = -2.9, DROP = 1.4, JACKETS = [0xe8323c, 0x2f7ad8, 0xffc21e, 0x22b07a, 0xff5aa8, 0xff8a1e, 0x7a4ad8];

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(71), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.6): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const marker = (year: string, note: string, hot = false) => board(300, 200, '#f2c21e', (w, h) => {
    g.strokeStyle = '#1a160c'; g.lineWidth = 9; g.strokeRect(8, 8, w - 16, h - 16); text(g, 'ICE EDGE', w / 2, 46, w - 50, 36, { color: '#1a160c' }); text(g, year, w / 2, 106, w - 50, 70, { color: hot ? '#d8202c' : '#1a160c' }); text(g, note, w / 2, 160, w - 40, 24, { color: '#3a2a10', font: BODY });
  });
  const sToday = marker('TODAY', '(as of this morning)', true), s2010 = marker('2010', 'it was all ice from here'), s1990 = marker('1990', 'mind the gap: 3.4 km');
  const sSelfie = board(280, 130, '#1c4a8a', (w, h) => { text(g, 'SELFIE POINT', w / 2, 40, w - 30, 46, { color: '#fff' }); text(g, 'last chance - glacier leaving soon', w / 2, 88, w - 30, 22, { color: '#9adcff', font: BODY }); text(g, 'please smile, it is for science', w / 2, 112, w - 40, 17, { color: '#c8e0ff', font: BODY }); });
  const sGrotto = board(300, 120, '#0c2a4a', (w, h) => { g.strokeStyle = '#7ad8ff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'ICE GROTTO', w / 2, 44, w - 30, 46, { color: '#bff0ff' }); text(g, 'open while supplies last', w / 2, 88, w - 40, 26, { color: '#7ad8ff', font: HAND }); });
  const sFleece = board(260, 150, '#f2f2ee', (w, h) => { g.fillStyle = '#d8202c'; g.fillRect(0, 0, w, 40); text(g, 'DO NOT DISTURB', w / 2, 22, w - 30, 28, { color: '#fff' }); text(g, 'Glacier is resting', w / 2, 72, w - 30, 30, { color: '#1a1a22' }); text(g, 'under its blanket', w / 2, 108, w - 30, 26, { color: '#1a1a22', font: BODY }); text(g, '(do not lift)', w / 2, 134, w - 60, 18, { color: '#7a2010', font: HAND }); });
  const sTouch = board(240, 140, '#e8f4fa', (w, h) => { g.fillStyle = '#1c4a8a'; g.fillRect(0, 0, w, 36); text(g, 'PLEASE', w / 2, 20, w - 30, 26, { color: '#fff' }); text(g, 'DO NOT TOUCH', w / 2, 66, w - 30, 34, { color: '#d8202c' }); text(g, 'THE GLACIER', w / 2, 100, w - 30, 28, { color: '#1c4a8a' }); text(g, 'body heat: 37 °C', w / 2, 126, w - 40, 18, { color: '#5a6a7a', font: BODY }); });
  const sBus = board(300, 110, '#2a6a3a', (w, h) => { text(g, 'GLACIER PARKING', w / 2, 36, w - 30, 40, { color: '#fff' }); text(g, 'walk to the ice: 3 h (rising)', w / 2, 80, w - 30, 26, { color: '#d8ffd0', font: BODY }); });
  const sNext = board(160, 120, '#f2c21e', (w, h) => { g.strokeStyle = '#1a160c'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); text(g, 'NEXT YEAR', w / 2, 34, w - 26, 28, { color: '#1a160c' }); text(g, '↓', w / 2, 82, 60, 56, { color: '#d8202c' }); });
  const sCafe = board(320, 90, '#5a2a1a', (w, h) => { text(g, 'GLACIER CAFÉ', w / 2, 34, w - 30, 40, { color: '#ffe0b0' }); text(g, 'ice cubes from local production', w / 2, 70, w - 30, 20, { color: '#ffb87a', font: BODY }); });

  // ---------------------------------------------------------------------------------------- batches
  const glass = new Batch(), near = new Batch(), cast = new Batch(), far = new Batch(), sign = new Batch(), farSign = new Batch(), crowd = new Batch(), ice = new Batch(), fleece = new Batch(), cracks = new Batch(), flow = new Batch(), fall = new Batch(), chunk = new Batch();
  const halo = new Glows(30), shade = new Contacts(), mist = new Puffs(noise, false, 5), spots: P3[] = [];

  // ---------------------------------------------------------------------------------------- the ice where they fight
  const ground = (x: number, z: number) => { const side = Math.max(0, Math.abs(x) - 8.2); return side * side * 0.18 + (z > 2.6 ? (z - 2.6) * 0.06 : 0) + Math.sin(x * 1.3 + z * 0.7) * 0.02; };
  const iceC = new THREE.Color(0x9ccaea), old = new THREE.Color(0xeef4fa), dust = new THREE.Color(0x8a96a0), deep = new THREE.Color(0x5a9ccc);
  const rows = [5.2, 4.1, 3.4, 2.8, 2.3, 1.9, 1.5, 1.2, 0.9, 0.6, 0.3, 0, -0.3, -0.6, -0.9, -1.2, -1.5, -1.8, -2.1, -2.4, -2.65, EDGE];
  const iceFloor = new Batch().add(floor(-18, 18, rows, 0.25, ground, (x, z, c) => {
    const band = 0.5 + 0.5 * Math.sin(z * 2.6 + Math.sin(x * 0.4) * 1.5), n = 0.5 + 0.5 * Math.sin(x * 1.7 - z * 0.9) * Math.cos(z * 2.2 + x * 0.3);
    c.copy(iceC).lerp(old, smooth(0.45, 0.7, n) * 0.85).lerp(dust, Math.pow(band, 6) * 0.45).lerp(deep, (1 - n) * 0.35 * smooth(6, 10, Math.abs(x)));
  }), 0xffffff);
  // the edge: a cliff of ice, then the bare valley
  { const W = 36, seg = 72, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
    for (let i = 0; i <= seg; i++) { const x = -W / 2 + (W * i) / seg, j = Math.sin(x * 1.9) * 0.12 + Math.sin(x * 0.7) * 0.18; for (let k = 0; k <= 6; k++) { const t = k / 6, y = ground(x, EDGE) - t * (DROP + 0.4 + Math.sin(x * 0.5) * 0.4), z = EDGE - 0.05 + j - t * (0.5 + Math.sin(x * 3.1 + k) * 0.15); pos.push(x, y, z); c.setHex(0x4a8ec4).lerp(new THREE.Color(0x1c4a7a), t * 0.6); col.push(c.r, c.g, c.b); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < 6; k++) { const a = i * 7 + k, b = a + 7; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); ice.add(geo, 0xffffff); }
  for (let x = -16; x < 16; x += 0.35 + r() * 0.5) { if (x > 3.8 && x < 8.2) continue; const w = 0.3 + r() * 0.5; ice.add(rbox(w, 0.18 + r() * 0.3, 0.3 + r() * 0.3, 0.05), pick(r, [0x8cc8ec, 0x6aaedc, 0xb8dcf2]), M(x, ground(x, EDGE) - 0.04, EDGE + 0.06 + r() * 0.12, (r() - 0.5) * 0.5, r() - 0.5, (r() - 0.5) * 0.4)); }
  const valley = (x: number, z: number) => { const d = Math.max(0, EDGE - 0.8 - z), bend = Math.sin(d * 0.03) * 4, w = Math.max(0, Math.abs(x - bend) - 11 - d * 0.22); return -DROP - 0.2 - Math.min(d, 40) * 0.05 - Math.max(0, d - 40) * 0.02 + Math.pow(w, 1.3) * 0.38 + smooth(60, 130, d) * (16 + 7 * Math.sin(x * 0.045 + 1) + 5 * Math.sin(x * 0.13)); };
  const river = (d: number) => Math.sin(d * 0.08) * 2.2 + Math.sin(d * 0.21) * 0.8;
  const vrows: number[] = []; for (let z = EDGE - 0.6; z > -160; z -= z > -20 ? 0.8 : z > -60 ? 2 : 4) vrows.push(z);
  far.add(floor(-110, 110, vrows, 1.4, valley, (x, z, c) => {
    const d = EDGE - 0.8 - z, h = valley(x, z), n = 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.5) * Math.cos(x * 0.31 - z * 0.83), up = h + DROP + 0.2 + Math.min(d, 40) * 0.05 + Math.max(0, d - 40) * 0.02;
    c.setHex(0x9a9288).lerp(new THREE.Color(0x7a726a), n * 0.6); if (d > 18 && up < 4) c.lerp(new THREE.Color(0x7aa04a), smooth(18, 50, d) * (1 - smooth(1, 4, up)) * 0.8);
    if (up > 2) c.lerp(new THREE.Color(0x6e9a48), smooth(2, 5, up) * (1 - smooth(7, 12, up)) * 0.7); if (up > 9) c.lerp(new THREE.Color(0x7a7068), smooth(9, 14, up)); if (up > 15 + n * 5) c.setHex(0xeef4fa);
    if (Math.abs(x - river(d) - Math.sin(d * 0.03) * 4) < 0.7 + d * 0.012 && up < 1.5) c.setHex(0x7ac8d8);
  }), 0xffffff);
  // the gravel that the ice has left behind: humps and boulders below the edge
  for (let i = 0; i < 60; i++) { const z = EDGE - 3 - r() * 30, x = (r() - 0.5) * (14 + (EDGE - z) * 0.5), y = valley(x, z); far.add(lump(0.25 + r() * 0.7, r, 0.3, 7, 5), mixHex(0x7a7672, 0x9a948c, r()), M(x, y + 0.1, z, r() * 3, r() * 3, 0, 1, 0.6, 1)); }

  // ---------------------------------------------------------------------------------------- the markers: today behind the fighters, 2010 and 1990 down the valley
  const mark = (s: Slot, x: number, z: number, w: number, y: number, tilt = 0) => { const h = w / s.aspect, top = y + w * 1.9; far.add(post(w * 0.03, w * 0.04, top, 6), 0x4a3a2a, M(x, y, z)); farSign.add(at.quad(s, w, h), 0xffffff, M(x, top - h / 2, z + w * 0.05, 0, 0, tilt)); far.add(rbox(w + 0.06 * w, h + 0.06 * w, w * 0.03, 0.01), 0x2a2010, M(x, top - h / 2, z + w * 0.03, 0, 0, tilt)); };
  { const x = 0.25, y = ground(x, EDGE + 0.4); cast.add(post(0.045, 0.06, 1.75, 8), 0x4a3a2a, M(x, y - 0.05, EDGE + 0.4)); sign.add(at.quad(sToday, 0.82), 0xffffff, M(x, y + 1.42, EDGE + 0.44, -0.04, 0.04, 0.05)); cast.add(rbox(0.86, 0.59, 0.03, 0.01), 0x2a2010, M(x, y + 1.42, EDGE + 0.42, -0.04, 0.04, 0.05)); shade.add(x, EDGE + 0.4, 0.5, 0.4, 0.6); }
  mark(s2010, -3.2, -14, 1.3, valley(-3.2, -14), -0.05); mark(s1990, 4.6, -34, 2.6, valley(4.6, -34), 0.04);
  for (const [x, z] of [[-3.2, -14], [4.6, -34]]) for (let k = -3; k <= 3; k++) if (k) far.add(rbox(0.25 * (1 + (EDGE - z) * 0.03), 0.06, 0.25, 0.02), 0xf2c21e, M(x + k * (1.6 + (EDGE - z) * 0.05), valley(x + k * 2, z) + 0.05, z));
  // the car park of 1990 with a bus, far down
  { const x = -8, z = -54, y = valley(x, z); far.add(rbox(14, 0.1, 7, 0.02), 0x5a5a5e, M(x, y + 0.05, z)); for (let i = 0; i < 3; i++) { const bx = x - 4 + i * 4; far.add(rbox(3.2, 1.3, 1.1, 0.2), pick(r, [0xe8e4d8, 0xd8202c, 0x2f7ad8]), M(bx, y + 0.8, z + 1, 0, 0.1)); far.add(rbox(3.0, 0.35, 1.12, 0.05), 0x3a4656, M(bx, y + 1.05, z + 1, 0, 0.1)); } farSign.add(at.quad(sBus, 6), 0xffffff, M(x + 1, y + 4.2, z + 4)); far.add(post(0.12, 0.15, 3.6, 6), 0x4a3a2a, M(x - 1.6, y, z + 3.95)); far.add(post(0.12, 0.15, 3.6, 6), 0x4a3a2a, M(x + 3.6, y, z + 3.95)); }
  for (let i = 0; i < 30; i++) { const z = -60 - r() * 60, x = (r() - 0.5) * 60, y = valley(x, z); if (Math.abs(x - river(EDGE - 0.8 - z)) < 4) continue; for (let k = 0; k < 3; k++) far.add(new THREE.ConeGeometry(0.9 + r() * 0.6, 3 + r() * 2, 6), mixHex(0x2a4a3a, 0x3a5a3a, r()), M(x + (r() - 0.5) * 3, y + 1.4, z + (r() - 0.5) * 3)); }

  // ---------------------------------------------------------------------------------------- ice at the sides: seracs, blankets, crevasses, the grotto
  /** one faceted block of ice: an uneven prism with a slanted top, each side a low pyramid of four facets; the edges are
   *  light (light comes through thin ice), the middle of a face deep blue; cracks and a chipped highlight on some faces */
  const shard = (m: THREE.Matrix4, w: number, h: number, d: number, col: number) => {
    const n = 5 + Math.floor(r() * 3), a0 = r() * 6.3, cut = (r() - 0.5) * 0.5, ca = r() * 6.3, bot: THREE.Vector3[] = [], top: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.5, k = 0.75 + r() * 0.25, x = Math.cos(a) * w * 0.5 * k, z = Math.sin(a) * d * 0.5 * k, t = 0.62 + r() * 0.3;
      bot.push(new THREE.Vector3(x, -0.08, z)); top.push(new THREE.Vector3(x * t + (r() - 0.5) * w * 0.08, h * (0.86 + r() * 0.14) + cut * (x * Math.cos(ca) + z * Math.sin(ca)), z * t)); }
    const pos: number[] = [], cl: number[] = [], deep = new THREE.Color(col).lerp(new THREE.Color(0x0e4a9a), 0.5), lite = new THREE.Color(col).lerp(new THREE.Color(0xa8f0ff), 0.55), topC = new THREE.Color(0xe0f6ff);
    const tri = (p: THREE.Vector3[], c: THREE.Color[]) => { for (let i = 0; i < 3; i++) { pos.push(p[i].x, p[i].y, p[i].z); cl.push(c[i].r, c[i].g, c[i].b); } };
    const faces: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, b0 = bot[i], b1 = bot[j], t0 = top[i], t1 = top[j], c = b0.clone().add(b1).add(t0).add(t1).multiplyScalar(0.25), out = new THREE.Vector3(c.x, 0, c.z).normalize();
      c.addScaledVector(out, Math.min(w, d) * (0.04 + r() * 0.08)); const tc = lite.clone().lerp(topC, 0.25), cc = deep.clone().lerp(lite, r() * 0.25);
      tri([b0, b1, c], [deep, deep, cc]); tri([b1, t1, c], [deep, tc, cc]); tri([t1, t0, c], [tc, tc, cc]); tri([t0, b0, c], [tc, deep, cc]); faces.push([c, out, t0.clone().add(t1).multiplyScalar(0.5)]);
    }
    const tcn = top.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / n); tcn.y += 0.06; for (let i = 0; i < n; i++) tri([top[i], top[(i + 1) % n], tcn], [topC, topC, topC]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeVertexNormals(); ice.add(g, 0xffffff, m);
    // cracks: a jagged dark line from the top edge down into the face, with a chipped light edge next to it
    for (let q = 0; q < 2; q++) { if (r() < 0.35) continue; const [c, out, te] = faces[Math.floor(r() * n)], side = new THREE.Vector3(-out.z, 0, out.x), pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 4; k++) pts.push(te.clone().lerp(c, (k / 4) * (0.55 + r() * 0.35)).addScaledVector(side, (r() - 0.5) * 0.1).addScaledVector(out, 0.012));
      for (const [wd, o, cc] of [[0.018, 0, 0x1e5494], [0.01, 0.03, 0xd8f4ff]] as [number, number, number][]) { const cp: number[] = [];
        for (let k = 0; k < 4; k++) { const a = pts[k].clone().addScaledVector(side, o), b = pts[k + 1].clone().addScaledVector(side, o), s0 = side.clone().multiplyScalar(wd * (1 - k / 5)), s1 = side.clone().multiplyScalar(wd * (1 - (k + 1) / 5));
          cp.push(a.x - s0.x, a.y, a.z - s0.z, a.x + s0.x, a.y, a.z + s0.z, b.x + s1.x, b.y, b.z + s1.z, a.x - s0.x, a.y, a.z - s0.z, b.x + s1.x, b.y, b.z + s1.z, b.x - s1.x, b.y, b.z - s1.z); }
        const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cracks.add(cg, cc, m); } }
  };
  const serac = (x: number, z: number, w: number, h: number, d: number, ry: number) => {
    const base = M(x, 0, z, 0, ry);
    for (let k = 0; k < 7; k++) { const t = k / 6, bw = w * (0.22 + r() * 0.16), bh = h * (0.35 + r() * 0.55) * (1 - Math.abs(t - 0.5) * 0.6), bx = (t - 0.5) * w * 0.85, bz = (r() - 0.5) * d * 0.6, bd = d * (0.35 + r() * 0.3), tilt = M(bx, -0.05, bz, (r() - 0.5) * 0.2, (r() - 0.5) * 0.8, (r() - 0.5) * 0.25);
      shard(base.clone().multiply(tilt), bw * 1.25, bh, bd * 1.2, pick(r, [0x6aaedc, 0x7cbce4, 0x4a8ac8, 0x8ccaec, 0x5a9ed4])); }
  };
  for (const [x, z, w, h, d, ry] of [[-11.0, -1.6, 4.2, 3.6, 3.4, 0.3], [-12.8, 1.4, 4, 5.6, 3.6, 0.8], [-11.6, 4.2, 2.4, 2.6, 2.2, 0.1], [10.6, -1.4, 4.4, 4.0, 3.6, -0.4], [12.6, 1.8, 4.2, 6, 4, -0.9], [11.4, 4.4, 2.2, 2.8, 2, 0.4], [-15, -3.6, 5, 7, 4, 0.2], [15.5, -3.4, 5, 7.5, 4, -0.2]]) serac(x, z, w, h, d, ry);
  // white fleece over the big seracs and over the edge behind the fight, held down by sandbags
  const blanket = (m: THREE.Matrix4, w: number, d: number, h: number) => { fleece.add(pillow(w, d, h, r, 0.12, 18, 14), 0xe4dfd2, m); for (let k = 1; k < 4; k++) fleece.add(rbox(0.03, h * 1.1, d * 1.02, 0.01), 0xa8a296, m.clone().multiply(M(-w / 2 + (w * k) / 4, h * 0.6, 0))); };
  blanket(M(-10.4, 3.2, -1.7, 0.15, 0.3, -0.12), 3.6, 2.6, 0.9); blanket(M(12.7, 4.4, 1.6, -0.1, -0.9, 0.15), 3.6, 3, 1.0); blanket(M(-15, 5.0, -3.6, 0.1, 0.2, 0.1), 4.2, 3, 1.0);
  // the blanket on the edge: lies on the ice, hangs over the cliff
  { const pts: number[] = [], cl: number[] = [], id: number[] = [], nx = 24, nz = 8, x0 = 3.9, x1 = 8.1; for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const x = x0 + ((x1 - x0) * i) / nx, t = k / nz, z = EDGE + 0.9 - t * 1.4, over = Math.max(0, z - EDGE) > 0 ? 0 : (EDGE - z) * 2.2, y = ground(x, z) + 0.06 + Math.sin(x * 4 + t * 3) * 0.045 - over + Math.sin(i * 0.9) * 0.03 * t; pts.push(x, y, z - over * 0.15); const f = i % 6 === 0 ? 0.68 : 0.9 - (i % 6) * 0.006; cl.push(f, f * 0.975, f * 0.92); }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = i * (nz + 1) + k, b = a + nz + 1; id.push(a, b, a + 1, a + 1, b, b + 1); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geo.setIndex(id); geo.computeVertexNormals(); fleece.add(geo, 0xffffff);
    for (const x of [4.2, 5.3, 6.4, 7.5]) cast.add(lump(0.16, r, 0.2, 7, 5), 0xa89878, M(x + r() * 0.3, ground(x, EDGE + 0.6) + 0.08, EDGE + 0.6, 0, r() * 3, 0, 1.4, 0.6, 1)); sign.add(at.quad(sFleece, 0.62), 0xffffff, M(6.0, 0.62, EDGE + 1.05, -0.25)); cast.add(rbox(0.65, 0.38, 0.03, 0.01), 0x8a8a90, M(6.0, 0.62, EDGE + 1.03, -0.25)); cast.add(cyl(0.02, 0.02, 0.65, 5), 0x8a8a90, M(6.0, 0.3, EDGE + 0.98)); }
  for (const [x, z] of [[-10.4, -0.2], [-9.1, -2.6], [9.6, 0.1], [11.1, -2.9]]) cast.add(lump(0.18, r, 0.2, 7, 5), 0xa89878, M(x, ground(x, z) + 0.12 + (Math.abs(x) - 8.5) * 0.4, z, 0, r() * 3, 0, 1.4, 0.6, 1));
  // crevasses: dark blue cuts in the ice, away from the fight line
  const crev = (x: number, z: number, len: number, w: number, ry: number) => { const m = M(x, ground(x, z) + 0.012, z, 0, ry); for (let k = 0; k < 3; k++) { const f = 1 - k * 0.32; cracks.add(new THREE.PlaneGeometry(len * (1 - k * 0.08), w * f, 8, 1).rotateX(-Math.PI / 2), [0x8ad0f8, 0x2a6aa8, 0x06142a][k], m.clone().multiply(M(0, k * 0.002, 0))); } };
  crev(-6.6, 2.0, 2.6, 0.22, 0.25); crev(5.8, 2.2, 3.0, 0.26, -0.2); crev(-2.4, 2.7, 1.8, 0.14, 0.1); crev(-3.9, -1.75, 2.0, 0.16, 0.3); crev(1.9, -1.7, 1.4, 0.12, -0.25); crev(8.4, 3.2, 2.4, 0.3, -0.4); crev(-11.6, -0.8, 2.6, 0.3, 1.2); crev(11.4, 0.6, 2.8, 0.32, -1.1);
  // the grotto in the right serac, with its glow and its queue
  { const x = 9.1, z = -0.9; near.add(new THREE.CircleGeometry(0.85, 20, 0, Math.PI), 0x0a2a4a, M(x - 0.9, 0.02, z + 1.2, 0, -0.9), { glow: 0.6 }); halo.add(x - 0.85, 0.7, z + 1.3, 2.6, 2.2, 0x5ad0ff, 0.35, 0.03); sign.add(at.quad(sGrotto, 0.9), 0xffffff, M(x - 1.6, 1.6, z + 1.7, 0, -0.75), { glow: 0.2 }); cast.add(rbox(0.95, 0.39, 0.04, 0.01), 0x1a2a3a, M(x - 1.6, 1.6, z + 1.67, 0, -0.75));
    for (let k = 0; k < 4; k++) { cast.add(post(0.025, 0.03, 0.9, 6), 0xc8a032, M(x - 2.3 + k * 0.55, 0, z + 2.4 + k * 0.1)); if (k) near.add(tube([[x - 2.85 + k * 0.55, 0.85, z + 2.3 + k * 0.1], [x - 2.57 + k * 0.55, 0.7, z + 2.35 + k * 0.1], [x - 2.3 + k * 0.55, 0.85, z + 2.4 + k * 0.1]], 0.025, 6, 4), 0xd8202c); } }
  // things on the ice: a "do not touch" sign, the "next year" arrow, a stream of melt water
  { const x = -5.7, z = -2.1, m = M(x, 0.95, z, -0.03, 0.2, -0.04); sign.add(at.quad(sTouch, 0.62), 0xffffff, m.clone().multiply(M(0, 0, 0.02))); cast.add(rbox(0.66, 0.4, 0.03, 0.01), 0x4a4c58, m); cast.add(cyl(0.025, 0.025, 0.85, 6), 0x8a8e98, M(x, 0.42, z - 0.02)); shade.add(x, z, 0.6, 0.4, 0.5); }
  { const x = 7.0, z = 4.0, m = M(x, 0.7, z, -0.04, -0.3, 0.06); sign.add(at.quad(sNext, 0.5), 0xffffff, m.clone().multiply(M(0, 0, 0.02))); cast.add(rbox(0.54, 0.41, 0.03, 0.01), 0x4a4c58, m); cast.add(cyl(0.025, 0.025, 0.65, 6), 0x8a8e98, M(x, 0.32, z - 0.02)); }
  const stream = (pts: [number, number][], w: number) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); const q = new THREE.PlaneGeometry(w, len + 0.05, 1, 4).rotateX(-Math.PI / 2); flow.add(q, 0xffffff, M((x0 + x1) / 2, ground((x0 + x1) / 2, (z0 + z1) / 2) + 0.018, (z0 + z1) / 2, 0, a)); } };
  stream([[-8.3, 5.2], [-8.0, 3.8], [-8.6, 2.2], [-8.1, 0.6], [-8.5, -1], [-8.2, EDGE]], 0.42); stream([[8.4, 5.2], [8.0, 3.0], [8.5, 1.4], [8.1, -0.6], [8.3, EDGE]], 0.36); stream([[2.6, 5.2], [3.4, 4.2], [3.0, 3.4]], 0.2);
  for (const [x, w] of [[-8.25, 0.7], [8.3, 0.6], [0.8, 0.45]]) fall.add(new THREE.PlaneGeometry(w, DROP + 0.6, 1, 6), 0xffffff, M(x, -DROP / 2 + 0.1, EDGE - 0.4, 0.15));

  // ---------------------------------------------------------------------------------------- the selfie platform on the left, over the edge
  { const x0 = -7.4, x1 = -3.4, z0 = EDGE + 0.3, z1 = EDGE - 2.2, y = 0.22;
    cast.add(rbox(x1 - x0, 0.12, z0 - z1, 0.02), 0x8a8e98, M((x0 + x1) / 2, y, (z0 + z1) / 2)); for (let k = 0; k < 9; k++) near.add(rbox(x1 - x0 - 0.1, 0.01, 0.12, 0.004), 0x6a6e78, M((x0 + x1) / 2, y + 0.065, z0 - 0.15 - k * 0.27));
    for (const [a, b] of [[x0 + 0.2, z1 + 0.2], [x1 - 0.2, z1 + 0.2]]) cast.add(rbox(0.16, DROP + 1, 0.16, 0.02), 0x5a5e68, M(a, y - (DROP + 1) / 2, b)); cast.add(tube([[x0 + 0.2, -DROP, z1 + 1.6], [x0 + 0.2, y - 0.1, z1 + 0.25]], 0.06, 4, 5), 0x5a5e68); cast.add(tube([[x1 - 0.2, -DROP, z1 + 1.6], [x1 - 0.2, y - 0.1, z1 + 0.25]], 0.06, 4, 5), 0x5a5e68);
    for (const [ax, az, bx, bz] of [[x0, z0, x0, z1], [x0, z1, x1, z1], [x1, z1, x1, z0 - 0.6]]) { const n = Math.max(2, Math.round(Math.hypot(bx - ax, bz - az) / 0.5)); for (let k = 0; k <= n; k++) cast.add(cyl(0.02, 0.02, 1.0, 5), 0x9aa0aa, M(ax + ((bx - ax) * k) / n, y + 0.5, az + ((bz - az) * k) / n)); cast.add(tube([[ax, y + 1.02, az], [bx, y + 1.02, bz]], 0.035, 4, 5), 0xb8bec8); glass.add(new THREE.PlaneGeometry(Math.hypot(bx - ax, bz - az), 0.8), 0xc8ecff, M((ax + bx) / 2, y + 0.5, (az + bz) / 2, 0, Math.atan2(-(bz - az), bx - ax))); }
    sign.add(at.quad(sSelfie, 1.4), 0xffffff, M((x0 + x1) / 2, y + 1.55, z1 + 0.02)); cast.add(rbox(1.46, 0.71, 0.04, 0.01), 0x1c2a4a, M((x0 + x1) / 2, y + 1.55, z1)); for (const q of [-0.6, 0.6]) cast.add(cyl(0.025, 0.025, 1.0, 5), 0x5a5e68, M((x0 + x1) / 2 + q, y + 1.0, z1 - 0.02));
    const tourist = (x: number, z: number, s: number, o: FigOpts) => { snowFolk(crowd, x, y + 0.07, z, s, r, { snow: 0xe8eef6, scarf: pick(r, JACKETS), ...o }); cast.add(rbox(0.36 * s, 0.42 * s, 0.2 * s, 0.06 * s), pick(r, JACKETS), M(x, y + 0.07 + 0.95 * s, z - 0.36 * s, -0.15)); if (o.hold === 'phone' || o.hold === 'phoneUp') spots.push([x, y + (o.hold === 'phone' ? 1.3 : 1.7) * s, z + 0.4]); };
    tourist(-6.8, EDGE - 0.6, 0.86, { hat: 'bobble', hatColor: 0xd8202c, trim: 0xf2f2ee, hold: 'phoneUp', ry: 0.4 }); tourist(-5.9, EDGE - 1.4, 0.92, { hat: 'cap', hatColor: 0x2f7ad8, hold: 'phoneUp', mood: 'wow' }); tourist(-5.0, EDGE - 0.8, 0.8, { hat: 'muffs', hatColor: 0xff5aa8, hold: 'phone' });
    tourist(-4.1, EDGE - 1.6, 0.9, { hat: 'bucket', hatColor: 0xf2e8c8, hold: 'cheer' }); tourist(-6.4, EDGE - 1.7, 0.62, { hat: 'bobble', hatColor: 0x7a4ad8, hold: 'cheer' }); shade.add(-5.4, EDGE - 1, 4, 2.4, 0.35, 0, y + 0.08); }
  // more visitors on the ice to the right, behind a rope
  { for (let k = 0; k < 4; k++) cast.add(post(0.025, 0.03, 0.85, 6), 0xd8a030, M(1.0 + k * 0.9, 0, -2.15)); near.add(tube(Array.from({ length: 7 }, (_, i) => [1.0 + i * 0.45, 0.78 - (i % 2) * 0.07, -2.15] as P3), 0.015, 18, 4), 0xd8202c);
    for (const [x, z, s, h, hold] of [[1.5, -2.55, 0.84, 'helmet', 'phone'], [2.6, -2.5, 0.9, 'beanie', 'cheer'], [3.5, -2.7, 0.7, 'bobble', 'phoneUp'], [9.2, -0.4, 0.86, 'cap', 'phoneUp']] as [number, number, number, FigOpts['hat'], FigOpts['hold']][]) { snowFolk(crowd, x, ground(x, z), z, s, r, { snow: 0xe8eef6, hat: h, hatColor: pick(r, JACKETS), scarf: pick(r, JACKETS), hold }); cast.add(rbox(0.36 * s, 0.42 * s, 0.2 * s, 0.06 * s), pick(r, JACKETS), M(x, 0.95 * s, z - 0.36 * s, -0.15)); shade.add(x, z, 0.8 * s, 0.6 * s, 0.5); if (hold === 'phone' || hold === 'phoneUp') spots.push([x, 1.5 * s, z + 0.4]); } }
  // a café on the left, on the rocks above the edge
  { const x = -11.6, z = -4.4, y = 0.6; cast.add(rbox(3.4, 2.2, 2.4, 0.05), 0x6a4a32, M(x, y + 1.1, z), { shade: 0.6 }); cast.add(extrude([[-2.1, 0], [2.1, 0], [0, 1.1]], 2.8, 0.03), 0x8a2a22, M(x, y + 2.2, z)); sign.add(at.quad(sCafe, 2.2), 0xffffff, M(x, y + 1.75, z + 1.22)); near.add(rbox(1.2, 0.8, 0.04, 0.02), 0xffd890, M(x - 0.6, y + 0.9, z + 1.21), { glow: 1.2 }); cast.add(rbox(4.4, y + 0.1, 3.4, 0.1), 0x7a7672, M(x, (y + 0.1) / 2 - 0.05, z)); }

  // ---------------------------------------------------------------------------------------- the piece that breaks off on a knock-out
  chunk.add(rbox(1.3, 1.1, 0.8, 0.08), 0x7ab8e0, M(0, -0.25, -0.4, 0.06, 0.1, -0.04)); chunk.add(rbox(0.6, 0.7, 0.5, 0.06), 0x5a9ed4, M(-0.35, -0.2, -0.45, 0.1, -0.3, 0.12)); chunk.add(pillow(1.3, 0.8, 0.14, r, 0.04), 0xf0f4f8, M(0, 0.32, -0.4, 0.06, 0.1, -0.04)); cracks.add(new THREE.PlaneGeometry(1.4, 0.06).rotateX(-Math.PI / 2), 0x123a6a, M(-2.6, ground(-2.6, EDGE + 0.06) + 0.014, EDGE + 0.06));

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots, 0xffffff), thaw = new Thaw(noise), surf = { noise, noiseScale: 0.6, noiseAmount: 0.3 }, add = (...o: THREE.Object3D[]) => { group.add(...o); };
  const SUN: [number, number, number, number, number] = [-0.45, 0.75, 0.5, 0xfff6ea, 0.8];
  far.bake([], [0x8aa8d0, 0.5], [0xd8e8fa, 0.45], 0.3, [SUN]); farSign.bake([], [0xffffff, 1]);
  const floorMat = litMat({ noise, noiseScale: 0.35, noiseAmount: 0.3, bump: [0.5, 1.2], rough: 0.3, env: 0.1, glitter: 1.2 }), lit = litMat({ ...surf, rim: 0xd8f0ff, rimPower: 0.25, shake: life.shake, env: 0.35 });
  const iceMat = litMat({ ...surf, noiseAmount: 0.35, rim: 0xbff0ff, rimPower: 0.5, rimNarrow: 2.2, rough: 0.22, env: 1.0, snow: 0.8, snowFrom: 0.55, snowColor: 0xf2f6fa }), fleeceMat = litMat({ noise, noiseScale: 2.5, noiseAmount: 0.12, rough: 0.95, env: 0.2, side: THREE.DoubleSide });
  thaw.floor(floorMat, { mode: 'snow', ground: [0x6aaad6, 0x8a9caa], slush: 0xa8c8dc, water: 0x1a5a9a, sky: 0x8ac4f4, scale: 0.3 }); thaw.props(iceMat);
  const glassMat = litMat({ rough: 0.1, env: 1, transparent: true, opacity: 0.3, side: THREE.DoubleSide }); glassMat.depthWrite = false; add(iceFloor.lit(floorMat), glass.lit(glassMat, 'none'), far.unlit(unlitMat({ noise, noiseScale: 0.3, noiseAmount: 0.3 })), farSign.unlit(unlitMat({ map: at.tex })), ice.lit(iceMat, 'both'), fleece.lit(fleeceMat, 'both'), near.lit(lit, 'receive'), cast.lit(lit, 'both'));
  add(sign.lit(litMat({ map: at.tex, rough: 0.7, shake: life.shake, env: 0.2, alphaTest: 0.4 })), crowd.lit(litMat({ ...surf, noiseAmount: 0.2, crowd: life.crowd, rim: 0xd8f0ff, rimPower: 0.3, rimNarrow: 2.6, rough: 0.55, env: 0.3 }), 'none'));
  const cr = cracks.unlit(unlitMat({ transparent: false })); (cr.material as THREE.MeshBasicMaterial).polygonOffset = true; (cr.material as THREE.MeshBasicMaterial).polygonOffsetFactor = -2; add(cr);
  const T = { value: 0 }, waterV = 'varying vec2 v; varying vec3 w; void main() { v = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }';
  const streams = flow.unlit(new THREE.ShaderMaterial({ uniforms: { t: T, n: { value: noise }, k: thaw.u }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, vertexShader: waterV,
    fragmentShader: 'varying vec2 v; varying vec3 w; uniform float t, k; uniform sampler2D n; void main() { float e = 1.0 - abs(v.x * 2.0 - 1.0), a = texture2D(n, vec2(w.x * 0.3, w.z * 0.25 + t * 0.35)).r, b = texture2D(n, vec2(w.x * 0.9 + 0.3, w.z * 0.8 + t * 0.9)).g; vec3 c = mix(vec3(0.1, 0.38, 0.7), vec3(0.75, 0.92, 1.0), smoothstep(0.55, 0.85, b) * 0.8 + 0.15 * a); gl_FragColor = vec4(c, smoothstep(0.0, 0.35 - 0.1 * k, e) * (0.85 + 0.15 * k)); }' }));
  const falls = fall.unlit(new THREE.ShaderMaterial({ uniforms: { t: T, n: { value: noise }, k: thaw.u }, transparent: true, depthWrite: false, vertexShader: waterV,
    fragmentShader: 'varying vec2 v; varying vec3 w; uniform float t, k; uniform sampler2D n; void main() { float s = texture2D(n, vec2(v.x * 0.4 + w.x * 0.1, v.y * 0.3 + t * 0.55)).r, q = texture2D(n, vec2(v.x * 1.3 + w.x, v.y * 0.6 + t * 0.9)).r, a = smoothstep(1.0, 0.5, abs(v.x * 2.0 - 1.0) + (q - 0.5) * 0.5) * (0.45 + 0.55 * smoothstep(0.35, 0.6, s)); gl_FragColor = vec4(mix(vec3(0.3, 0.6, 0.85), vec3(0.95, 0.98, 1.0), smoothstep(0.45, 0.7, q * 0.6 + s * 0.4)), a * (0.7 + 0.3 * k)); }' }));
  streams.renderOrder = 0.4; falls.renderOrder = 2; add(streams, falls);
  mist.add(-8.25, -DROP + 0.2, EDGE - 0.8, { n: 5, vel: [0.05, 0.35, 0.1], size: [0.4, 1.4], life: 3, color: 0xe8f4ff, alpha: 0.35 }); mist.add(8.3, -DROP + 0.2, EDGE - 0.8, { n: 5, vel: [-0.05, 0.35, 0.1], size: [0.4, 1.4], life: 3, color: 0xe8f4ff, alpha: 0.35 }); mist.add(0.8, -DROP + 0.2, EDGE - 0.8, { n: 4, vel: [0, 0.3, 0.1], size: [0.3, 1.1], life: 3, color: 0xe8f4ff, alpha: 0.3 });
  const shards = new Puffs(noise, false, 11); shards.add(0, 0, 0, { n: 14, vel: [0, 1.6, 0.4], size: [0.4, 2.2], life: 1.6, color: 0xeef6ff, alpha: 0.75, spread: 2.2 }); const burst = shards.build(); burst.visible = false;
  const piece = chunk.lit(iceMat, 'both'); piece.position.set(-2.6, 0, EDGE + 0.05); add(shade.build(0x0c2a4a), halo.mesh, mist.build(), burst, piece, life.flash);
  const sparkle = new Motes({ count: 160, min: [-10, 0.2, -3], max: [10, 4.5, 3.5], vel: [0.12, 0.05, 0.03], size: 0.03, color: 0xffffff, power: 1.6, wobble: 0.4, seed: 19 }); add(sparkle.mesh);
  const sky = new Sky({ noise, top: 0x0f3a98, mid: 0x3a7ad0, low: 0xb0d0ee, span: 0.38, moon: { az: -0.55, el: 0.55, r: 0.035, color: 0xfffcf0, power: 3.2, halo: 1.0 }, clouds: { lit: 0xffffff, dark: 0xc0d0e8, cover: 0.7, scale: 1.4, speed: 0.003 } }); add(sky.mesh);

  // ---------------------------------------------------------------------------------------- real lights: high mountain sun
  const key = keyLight(group, 0xfff6ec, 2.9, -4.2, 9, 5.4), hemi = new THREE.HemisphereLight(0xa8ccff, 0x8a9cb0, 1.2); add(hemi);
  let fallT = -1;
  return {
    group, key, fog: { color: 0xa8c8e6, near: 24, far: 170 }, background: new THREE.Color(0xa8c8e6), rim: 0xd8f0ff,
    grade: { exposure: 0.98, saturation: 1.08, shadows: 0xe2ecff, highlights: 0xfffaf4, bloom: 0.8 },
    update(dt, time) {
      life.update(dt, time, key.target.position.x); thaw.update(time); T.value = time; halo.update(time); mist.update(time); sparkle.update(time); sky.update(time);
      if (fallT >= 0) {
        // the piece of the edge leans over, slides off and lands in the melt water; a new one is "there" by the next round
        fallT += dt; const a = Math.min(1, fallT / 0.7), f = Math.max(0, fallT - 0.7); piece.rotation.x = -a * a * 0.5 - Math.min(1.1, f * 2.2); piece.position.set(-2.6, -f * f * 9, EDGE + 0.05 - f * 1.2);
        piece.visible = piece.position.y > -DROP - 1.5; burst.visible = fallT > 1.05 && fallT < 2.8; burst.position.set(-2.6, -DROP + 0.1, EDGE - 1.2); shards.update(fallT - 1.05); if (fallT > 6) { fallT = -1; piece.visible = true; piece.position.set(-2.6, 0, EDGE + 0.05); piece.rotation.x = 0; burst.visible = false; }
      }
    },
    react(e, x) { life.react(e, x); if (e === 'ko' && fallT < 0) fallT = 0; },
    setThaw(v) { thaw.set(v); sparkle.mesh.visible = v < 0.7; },
    dispose() { disposeAll(group, [noise, at.tex, key.shadow.map ?? key]); },
  };
}
