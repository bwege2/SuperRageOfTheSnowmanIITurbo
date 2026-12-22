// Easter Bonfire: the final stage. A village square at night, timber-framed houses, and behind the fighters a huge bonfire
// made of every Christmas tree nobody collected. Easter fountain, egg garlands, straw bales with Harald's bunny fan club,
// the volunteer fire brigade (nervous), a grill hut. The fire flares up on heavy hits and knock-outs. setThaw() melts the
// last snow on the square into wet cobbles that mirror the fire.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import { Atlas, BODY, Batch, Glows, HAND, M, Motes, cyl, disposeAll, extrude, grime, keyLight, litMat, post, rbox, sph, text, tube, unlitMat, type BakeLight, type Slot } from './common-b.ts';
import { BULB, Bulbs, Contacts, Life, Puffs, Sky, floor, h2, lamp, lump, mixHex, noiseTex, pick, pillow, rng, sagging, snowFolk, tileTex, type FigOpts, type P3, type P4 } from './kit.ts';
import { Thaw } from './thaw.ts';

const FX = 0.4, FZ = -7.6, FIRE = 0xff6a1e, WARM = 0xffb860, EGGS = [0xff6aa8, 0xffd23a, 0x5ac8ff, 0x7ad85a, 0xb07aff, 0xff8a3a, 0xf4f4f4];

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(91), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.5): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const sBanner = board(640, 140, '#f4ead0', (w, h) => { g.fillStyle = '#7ad85a'; for (let x = 0; x < w; x += 40) { g.beginPath(); g.ellipse(x + 20, 12, 12, 9, 0, 0, 7); g.fill(); g.fillStyle = g.fillStyle === '#7ad85a' ? '#ff6aa8' : '#7ad85a'; } text(g, 'EASTER BONFIRE', w / 2, 66, w - 60, 62, { color: '#c8321e' }); text(g, 'tonight · bring your old Christmas tree · free entry', w / 2, 116, w - 60, 26, { color: '#3a2a1a', font: BODY }); }, 0.3);
  const sCollect = board(300, 170, '#1f5a2a', (w, h) => { g.strokeStyle = '#f4ead0'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); text(g, 'CHRISTMAS TREE', w / 2, 44, w - 40, 34, { color: '#f4ead0' }); text(g, 'COLLECTION', w / 2, 84, w - 40, 34, { color: '#f4ead0' }); text(g, 'here. finally.', w / 2, 132, w - 60, 32, { color: '#ffd23a', font: HAND }); });
  const sDistance = board(300, 200, '#f4f4f0', (w, h) => { g.fillStyle = '#d8202c'; g.fillRect(0, 0, w, 50); text(g, 'SNOWMEN', w / 2, 27, w - 40, 36, { color: '#fff' }); text(g, 'please keep', w / 2, 80, w - 40, 26, { color: '#1a1a22', font: BODY }); text(g, '10 m', w / 2, 122, w - 40, 50, { color: '#d8202c' }); text(g, 'from the fire', w / 2, 160, w - 40, 26, { color: '#1a1a22', font: BODY }); text(g, '(yes, you)', w / 2, 186, w - 60, 18, { color: '#5a5a6a', font: HAND }); });
  const sMenu = board(260, 230, '#2a1a12', (w, h) => { text(g, 'GRILL HUT', w / 2, 30, w - 30, 34, { color: '#ffd23a' }); const row = (y: number, a: string, b: string, c = '#f4ead0') => { text(g, a, 18, y, 150, 22, { color: c, font: BODY, align: 'left' }); text(g, b, w - 18, y, 80, 22, { color: c, font: BODY, align: 'right' }); };
    row(74, 'Stick bread', '2.00'); row(104, 'Sausage', '3.50'); row(134, 'Hot punch', '4.00'); row(164, 'Ice cubes', 'sold out', '#ff8a6a'); text(g, 'no snowmen behind the counter', w / 2, 204, w - 30, 16, { color: '#c8a878', font: HAND }); });
  const sLost = board(200, 250, '#f8f4e8', (w, h) => { text(g, 'LOST', w / 2, 40, w - 30, 46, { color: '#d8202c' }); text(g, '1 snowman', w / 2, 86, w - 30, 26, { color: '#1a1a22' }); g.fillStyle = '#d8dce8'; g.beginPath(); g.arc(w / 2, 140, 22, 0, 7); g.arc(w / 2, 176, 30, 0, 7); g.fill(); text(g, 'last seen near the fire', w / 2, 220, w - 20, 16, { color: '#3a3a4a', font: BODY }); text(g, 'reward: a carrot', w / 2, 240, w - 30, 14, { color: '#7a2010', font: HAND }); });
  const sBrigade = board(320, 110, '#c8202a', (w, h) => { text(g, 'VOLUNTEER FIRE BRIGADE', w / 2, 34, w - 30, 30, { color: '#fff' }); text(g, 'on duty since 18:00', w / 2, 68, w - 40, 22, { color: '#ffe0d0', font: BODY }); text(g, 'melting since 18:05', w / 2, 94, w - 40, 22, { color: '#ffd23a', font: HAND }); });
  const sGo = board(220, 120, '#ffd23a', (w, h) => { g.strokeStyle = '#c8321e'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'GO HARALD!', w / 2, 58, w - 30, 46, { color: '#c8321e' }); text(g, '♥ fan club, est. last Tuesday', w / 2, 98, w - 30, 16, { color: '#3a2a1a', font: BODY }); });
  const sBakery = board(320, 80, '#5a3a22', (w, h) => { text(g, 'BAKERY', w / 2, 30, w - 30, 36, { color: '#ffe0b0' }); text(g, 'Easter bread: sold out since Tuesday', w / 2, 64, w - 30, 18, { color: '#ffb87a', font: BODY }); });
  const sHall = board(320, 70, '#e8dcc0', (w, h) => { text(g, 'VILLAGE HALL', w / 2, 36, w - 30, 44, { color: '#3a2a1a' }); });
  const sEgg = board(240, 120, '#f4f4f0', (w, h) => { text(g, 'EGG HUNT', w / 2, 34, w - 30, 36, { color: '#2f7ad8' }); text(g, 'cancelled: eggs found', w / 2, 72, w - 30, 20, { color: '#1a1a22', font: BODY }); text(g, 'in the bonfire', w / 2, 98, w - 30, 20, { color: '#d8202c', font: HAND }); });

  // ---------------------------------------------------------------------------------------- batches
  const near = new Batch(), cast = new Batch(), far = new Batch(), farSign = new Batch(), sign = new Batch(), crowd = new Batch(), roofSnow = new Batch(), pile = new Batch(), water = new Batch();
  const bulbs = new Bulbs(), halo = new Glows(40), pools = new Glows(16, true, 1.5), shade = new Contacts(), fire = new Puffs(noise, true, 3), smoke = new Puffs(noise, false, 7), grill = new Puffs(noise, false, 13), spots: P3[] = [];
  const lights: BakeLight[] = [lamp(FX, 1.6, FZ + 1.4, FIRE, 1.9, 10.5), lamp(FX, 3.5, FZ + 0.6, 0xff8a3a, 0.9, 6.5)], farLights: BakeLight[] = [lamp(FX, 2.5, FZ, FIRE, 1.5, 16)];

  // ---------------------------------------------------------------------------------------- the square
  const stones = tileTex(384, (u, v, o) => {
    const n = 8, row = Math.floor(v * n), su = u * n + (row % 2) * 0.5, cx = Math.floor(su) % n, fx = su - Math.floor(su) - 0.5, fy = v * n - row - 0.5, k = h2(cx, row), q = 0.4 + 0.05 * k;
    const dx = Math.max(0, Math.abs(fx) - q + 0.2), dy = Math.max(0, Math.abs(fy) - q + 0.2), d = Math.sqrt(dx * dx + dy * dy) / 0.2, e = Math.max(0, 1 - d * d), j = e <= 0 ? 1 : 0, t = 0.72 + 0.4 * k + 0.1 * Math.sin(u * 50 + v * 31);
    o[0] = e * (0.72 + 0.28 * k) + j * 0.12; o[1] = j ? 0.24 : 0.5 * t * (0.6 + 0.4 * e); o[2] = j ? 0.22 : 0.44 * t * (0.6 + 0.4 * e); o[3] = j ? 0.22 : 0.4 * t * (0.6 + 0.4 * e);
  }, 2.6, 0.6);
  const rows = [5.2, 4.1, 3.4, 2.7, 2.1, 1.6, 1.1, 0.7, 0.3, -0.1, -0.5, -0.9, -1.3, -1.7, -2.1, -2.5, -3, -3.5, -4, -4.6, -5.3, -6.1, -7, -8, -9.2, -10.6, -12.2, -14, -17, -22];
  const square = new Batch().add(floor(-19, 19, rows, 0.3, (x) => Math.max(0, Math.abs(x) - 9) * 0.03, (x, z, c) => { const k = 0.85 + 0.15 * Math.sin(x * 0.8 + z * 1.3) * Math.sin(z * 0.9 - x * 0.35), soot = Math.exp(-((x - FX) ** 2 + (z - FZ) ** 2) / 6); c.setRGB(k * (1 - soot * 0.6), k * (1 - soot * 0.65), k * (1 - soot * 0.7)); }), 0xffffff);

  // ---------------------------------------------------------------------------------------- the bonfire: Christmas trees in a tepee
  const oldTree = (b: Batch, m: THREE.Matrix4, h: number, burnt: number, slim = 1) => {
    b.add(post(h * 0.025, h * 0.04, h * 0.3, 6), 0x4a3020, m.clone().multiply(M(0, -h * 0.06, 0)));
    for (let i = 0; i < 4; i++) { const t = i / 4, R = h * (0.24 - 0.17 * t) * slim; b.add(new THREE.ConeGeometry(R, h * 0.34, 7, 1, true), mixHex(mixHex(0x6a6a2e, 0x2e5a2a, r() * 0.7), 0x2a1a12, burnt * (1 - t * 0.5)), m.clone().multiply(M(0, h * (0.28 + 0.2 * t), 0, 0, r() * 3)), { shade: 0.5 }); }
    if (r() < 0.5) b.add(tube([[-h * 0.18, h * 0.3, h * 0.05], [0, h * 0.42, h * 0.18], [h * 0.14, h * 0.55, h * 0.05]].map((p) => [p[0] * slim, p[1], p[2] * slim] as P3), 0.012, 6, 3), 0xd8dce8, m);
    if (r() < 0.5) b.add(sph(0.06, 8, 6), pick(r, [0xd8323c, 0xffc93c, 0x3a8ad8]), m.clone().multiply(M(h * 0.1, h * 0.36, h * 0.15)));
  };
  { const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), d = new THREE.Vector3();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + r() * 0.3, R = 1.6 + r() * 0.8, bx = FX + Math.cos(a) * R, bz = FZ + Math.sin(a) * R * 0.85, top = new THREE.Vector3(FX + (r() - 0.5) * 0.9, 3.8 + r() * 2.2, FZ + (r() - 0.5) * 0.6), len = top.distanceTo(new THREE.Vector3(bx, 0, bz));
      d.set(top.x - bx, top.y, top.z - bz).normalize(); q.setFromUnitVectors(up, d); const m = new THREE.Matrix4().compose(new THREE.Vector3(bx, 0.05, bz), q, new THREE.Vector3(1, 1, 1)).multiply(M(0, 0, 0, 0, r() * 6)); oldTree(pile, m, len * (1.0 + r() * 0.2), 0.45 + r() * 0.3, 0.42 + r() * 0.12); }
    for (let i = 0; i < 22; i++) { const a = r() * Math.PI * 2, R = 0.6 + r() * 1.9, y = 0.3 + (2.4 - R) * 0.75 * r(); oldTree(pile, M(FX + Math.cos(a) * R, y, FZ + Math.sin(a) * R * 0.8, (r() - 0.5) * 0.8, a + Math.PI / 2 + (r() - 0.5) * 1.2, Math.PI / 2 - 0.3 + r() * 0.6), 1.6 + r() * 0.9, 0.2 + r() * 0.5, 0.75); }
    // the inner glow and the embers
    for (let i = 0; i < 9; i++) pile.add(lump(0.35 + r() * 0.3, r, 0.3, 7, 5), pick(r, [0xff5a14, 0xff8a2a, 0xffb040]), M(FX + (r() - 0.5) * 2.4, 0.2 + r() * 0.6, FZ + (r() - 0.5) * 1.6), { glow: 2.2 + r() * 1.5 });
    for (let i = 0; i < 12; i++) { const a = r() * Math.PI * 2, R = 2.2 + r() * 0.8; cast.add(cyl(0.07, 0.08, 0.9 + r() * 0.6, 6), pick(r, [0x2a1a12, 0x3a2418]), M(FX + Math.cos(a) * R, 0.07, FZ + Math.sin(a) * R * 0.8, Math.PI / 2, a + 1.5, 0)); }
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, R = 2.0 + r() * 1.0; near.add(lump(0.12, r, 0.3, 5, 4), 0xff6a1a, M(FX + Math.cos(a) * R, 0.04, FZ + Math.sin(a) * R * 0.8), { glow: 2.5 }); }
    shade.add(FX, FZ, 6.5, 4.4, 0.75);
    fire.add(FX, 0.4, FZ + 0.9, { n: 48, vel: [0, 2.4, 0.15], size: [2.2, 0.6], life: 1.3, color: FIRE, power: 1.6, alpha: 0.9, spread: 3.6 });
    fire.add(FX, 1.4, FZ + 0.5, { n: 36, vel: [0, 3.0, 0.1], size: [1.9, 0.4], life: 1.2, color: 0xffa040, power: 1.5, alpha: 0.8, spread: 2.6 });
    fire.add(FX, 3.2, FZ + 0.2, { n: 26, vel: [0, 3.0, 0], size: [1.6, 0.25], life: 1.2, color: 0xffd070, power: 1.4, alpha: 0.7, spread: 1.8 }); fire.add(FX, 0.9, FZ + 1.4, { n: 18, vel: [0, 1.4, 0.1], size: [1.0, 0.3], life: 0.8, color: 0xffd060, power: 1.8, alpha: 0.85, spread: 3.4 });
    smoke.add(FX, 7.4, FZ, { n: 12, vel: [0.35, 1.1, -0.1], size: [1.2, 4.2], life: 5.5, color: 0x3a2a2e, alpha: 0.3, spread: 1.4 });
    halo.add(FX, 2.6, FZ + 0.8, 10, 8.5, FIRE, 0.42, 0.25); halo.add(FX, 1.4, FZ + 1.6, 5.5, 3.6, 0xffa040, 0.5, 0.35); pools.add(FX, 0.02, FZ + 2.4, 13, 9, FIRE, 0.45); }
  // the queue of trees that still wait for their turn
  { const x = -5.2, z = -7.6; for (let i = 0; i < 6; i++) oldTree(cast, M(x + (r() - 0.5) * 1.6, 0.18 + (i % 3) * 0.18, z + (r() - 0.5) * 0.8, (r() - 0.5) * 0.3, (i % 2 ? Math.PI : 0) + (r() - 0.5) * 0.6, Math.PI / 2 - 0.1), 1.6 + r() * 0.7, 0);
    sign.add(at.quad(sCollect, 0.95), 0xffffff, M(x - 1.1, 1.5, z + 0.4, 0, 0.25)); cast.add(rbox(0.99, 0.58, 0.04, 0.01), 0x1a2a1a, M(x - 1.1, 1.5, z + 0.38, 0, 0.25)); cast.add(post(0.03, 0.04, 1.25, 6), 0x4a3020, M(x - 1.1, 0, z + 0.34)); shade.add(x, z, 2.6, 1.4, 0.6); }

  // ---------------------------------------------------------------------------------------- houses around the square
  const house = (x: number, z: number, w: number, h: number, ry: number, plaster: number, wins: number, o: { slot?: Slot; dark?: boolean } = {}) => {
    const m = M(x, 0, z, 0, ry), A = (q: THREE.Matrix4) => m.clone().multiply(q), d = 5, roofH = w * 0.55, beam = 0x3a2418;
    far.add(rbox(w, h, d, 0.04), plaster, A(M(0, h / 2, 0))); far.add(extrude([[-w / 2 - 0.3, 0], [w / 2 + 0.3, 0], [0, roofH]], d + 0.6, 0.04), 0x6a2a22, A(M(0, h, -d / 2 - 0.3)));
    far.add(extrude([[-w / 2, 0], [w / 2, 0], [0, roofH - 0.25]], 0.05, 0.01), plaster, A(M(0, h, d / 2 - 0.04)));
    roofSnow.add(pillow(w * 0.62, d + 0.4, 0.14, r, 0.05), 0xffffff, A(M(-w * 0.27, h + roofH * 0.5, 0, 0, 0, Math.atan2(roofH, w / 2 + 0.3)))); roofSnow.add(pillow(w * 0.62, d + 0.4, 0.14, r, 0.05), 0xffffff, A(M(w * 0.27, h + roofH * 0.5, 0, 0, 0, -Math.atan2(roofH, w / 2 + 0.3))));
    const fz = d / 2 + 0.02, floors = Math.round(h / 2.6);
    for (let f = 0; f <= floors; f++) far.add(rbox(w, 0.14, 0.06, 0.01), beam, A(M(0, Math.min(h - 0.07, f * (h / floors) + 0.07), fz)));
    for (let k = 0; k <= wins * 2; k++) far.add(rbox(0.14, h, 0.06, 0.01), beam, A(M(-w / 2 + 0.07 + ((w - 0.14) * k) / (wins * 2), h / 2, fz)));
    for (let f = 0; f < floors; f++) for (let k = 0; k < wins * 2; k++) { const cx = -w / 2 + ((w - 0.14) * (k + 0.5)) / (wins * 2) + 0.07, y0 = f * (h / floors), fh = h / floors, isWin = k % 2 === 1 || f === 0;
      if (!isWin || (f === 0 && k % 2 === 0)) { const s = k % 4 < 2 ? 1 : -1; far.add(rbox(0.1, Math.hypot(fh, (w / (wins * 2)) * 0.9), 0.05, 0.01), beam, A(M(cx, y0 + fh / 2, fz + 0.01, 0, 0, s * Math.atan2((w / (wins * 2)) * 0.9, fh)))); continue; }
      const lit = !o.dark && h2(x + k, f + z) > 0.3, ww = Math.min(0.9, w / (wins * 2) - 0.3);
      far.add(rbox(ww, fh * 0.48, 0.04, 0.01), lit ? WARM : 0x1a1a2e, A(M(cx, y0 + fh * 0.55, fz + 0.02)), lit ? { glow: 1.1 + h2(k, f) * 0.5 } : undefined); far.add(rbox(0.04, fh * 0.48, 0.05, 0.005), beam, A(M(cx, y0 + fh * 0.55, fz + 0.04)));
      if (f > 0) { far.add(rbox(ww + 0.2, 0.18, 0.24, 0.02), 0x5a3a22, A(M(cx, y0 + fh * 0.27, fz + 0.12))); for (let e = 0; e < 4; e++) far.add(sph(0.06, 6, 4), pick(r, EGGS), A(M(cx - ww / 2 + 0.1 + e * (ww - 0.2) / 3, y0 + fh * 0.27 + 0.13, fz + 0.12, 0, 0, 0, 0.8, 1.15, 0.8))); } }
    if (o.slot) farSign.add(at.quad(o.slot, Math.min(w - 0.6, 3.2)), 0xffffff, A(M(0, (h / floors) * 0.93, fz + 0.06)));
    if (!o.dark) farLights.push(lamp(x + Math.sin(ry) * 3.2, 2.0, z + Math.cos(ry) * 3.2, WARM, 0.45, 3.5));
  };
  house(-15.2, -17.5, 5.2, 7.2, 0.3, 0xf0e2c4, 2, { slot: sBakery }); house(-8.6, -20.5, 5.6, 8.0, 0.08, 0xe8d0c0, 3); house(-1.6, -22, 6.4, 8.6, 0, 0xf2e8d2, 3, { slot: sHall }); house(5.6, -21.5, 5.4, 7.6, -0.06, 0xdcc8b0, 3); house(12.6, -19.6, 5.4, 7.4, -0.25, 0xe8dcc4, 2, { dark: true }); house(18.6, -15.6, 5.4, 7.0, -0.55, 0xece0cc, 2);
  house(-19.4, -9, 5, 6.8, 1.15, 0xe4d4b8, 2, { dark: true }); house(19.6, -7.6, 5, 7.0, -1.2, 0xece0cc, 2);
  // the banner over the square and the garlands of eggs with fairy lights
  { const a: P3 = [-5.8, 6.4, -18.6], b: P3 = [3.0, 6.4, -18.8]; far.add(tube(sagging(a, b, 0.3, 12), 0.015, 24, 3), 0x1a1a22); farSign.add(at.quad(sBanner, 5.4), 0xffffff, M(-1.4, 5.6, -18.6)); }
  for (const [a, b, sag] of [[[-13.4, 5.0, -15.2], [-5.2, 5.4, -12.6], 0.6], [[-5.2, 5.4, -12.6], [5.6, 5.4, -12.8], 0.8], [[5.6, 5.4, -12.8], [14.4, 5.0, -15.4], 0.6], [[-13.4, 4.4, -15.2], [-17.2, 4.4, -7], 0.5], [[14.4, 4.4, -15.4], [17.6, 4.4, -6.4], 0.5]] as [P3, P3, number][]) {
    const pts = sagging(a, b, sag, 18); far.add(tube(pts, 0.01, 36, 3), 0x1a1a22); bulbs.line(pts, 0.32, [WARM, 0xffe0a0], { size: 0.08, mode: BULB.twinkle, power: 1.6 });
    for (let i = 1; i < pts.length - 1; i += 1) far.add(sph(0.11, 8, 6), EGGS[i % EGGS.length], M(pts[i][0], pts[i][1] - 0.16, pts[i][2], 0, 0, 0, 0.75, 1.05, 0.75), { glow: 0.9 });
  }

  // ---------------------------------------------------------------------------------------- the Easter fountain on the left
  { const x = -8.4, z = -4.6; cast.add(cyl(1.05, 1.15, 0.62, 10), 0x8a8478, M(x, 0.31, z), { shade: 0.6 }); near.add(cyl(1.12, 1.12, 0.08, 10), 0x9a9488, M(x, 0.64, z)); water.add(new THREE.CircleGeometry(0.95, 16).rotateX(-Math.PI / 2), 0xffffff, M(x, 0.55, z));
    cast.add(cyl(0.16, 0.2, 1.7, 8), 0x8a8478, M(x, 0.85, z)); cast.add(sph(0.22, 10, 7), 0x8a8478, M(x, 1.75, z));
    for (const ry of [0, Math.PI / 2]) { const arc: P3[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [x + Math.cos(a) * 1.0 * Math.cos(ry), 0.66 + Math.sin(a) * 1.8, z + Math.cos(a) * 1.0 * Math.sin(ry)]; });
      cast.add(tube(arc, 0.11, 24, 6), 0x2a5a2a); for (let i = 0; i < 26; i++) { const p = arc[Math.floor((i / 26) * 12)], q = arc[Math.min(12, Math.floor((i / 26) * 12) + 1)], t = ((i / 26) * 12) % 1; cast.add(sph(0.075, 7, 5), EGGS[i % EGGS.length], M(p[0] + (q[0] - p[0]) * t + (r() - 0.5) * 0.08, p[1] + (q[1] - p[1]) * t + (r() - 0.5) * 0.08, p[2] + (q[2] - p[2]) * t + 0.1, r(), r(), 0, 0.8, 1.1, 0.8)); } }
    cast.add(new THREE.TorusGeometry(1.05, 0.1, 6, 20), 0x2a5a2a, M(x, 0.7, z, Math.PI / 2)); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; cast.add(sph(0.08, 7, 5), EGGS[i % EGGS.length], M(x + Math.cos(a) * 1.05, 0.78, z + Math.sin(a) * 1.05, 0, 0, 0, 0.8, 1.1, 0.8)); }
    for (const q of [-1, 1]) cast.add(rbox(0.05, 0.6, 0.02, 0.005), 0xffd23a, M(x + q * 0.12, 2.2, z + 0.2, 0, 0, q * 0.3)); shade.add(x, z, 2.8, 2.6, 0.6); lights.push(lamp(x + 1.4, 1.6, z + 1.2, 0x8aa8ff, 0.3, 3)); }
  // the grill hut on the right
  { const x = 8.9, z = -4.6, ry = -0.5, m = M(x, 0, z, 0, ry), A = (q: THREE.Matrix4) => m.clone().multiply(q);
    cast.add(rbox(2.6, 2.3, 1.6, 0.04), 0x6a4a30, A(M(0, 1.15, -0.2)), { shade: 0.6 }); near.add(rbox(2.2, 1.0, 0.04, 0.02), 0x2a1a12, A(M(0, 1.6, 0.61))); near.add(rbox(2.0, 0.8, 0.04, 0.02), 0xffb060, A(M(0, 1.6, 0.58)), { glow: 1.0 });
    cast.add(rbox(2.8, 0.1, 0.6, 0.02), 0x8a6a48, A(M(0, 1.05, 0.85))); cast.add(extrude([[-1.6, 0], [1.6, 0], [0, 0.7]], 2.0, 0.03), 0x7a2a22, A(M(0, 2.3, -1.1)));
    sign.add(at.quad(sMenu, 0.9), 0xffffff, A(M(1.75, 1.35, 0.7, 0, -0.2))); cast.add(rbox(0.95, 0.84, 0.04, 0.01), 0x1a1210, A(M(1.75, 1.35, 0.68, 0, -0.2))); cast.add(post(0.03, 0.04, 0.95, 6), 0x3a2418, A(M(1.75, 0, 0.66)));
    cast.add(rbox(0.9, 0.12, 0.45, 0.02), 0x1a1a1e, A(M(-0.6, 1.15, 0.85))); for (let i = 0; i < 5; i++) cast.add(cyl(0.035, 0.035, 0.32, 6), 0xb0583a, A(M(-0.9 + i * 0.15, 1.24, 0.85, 0, 0, Math.PI / 2)));
    const p = new THREE.Vector3(-0.6, 1.3, 0.85).applyMatrix4(m); grill.add(p.x, p.y, p.z, { n: 8, vel: [0.1, 0.6, 0.05], size: [0.2, 1.0], life: 2.4, color: 0x8a8090, alpha: 0.25 });
    bulbs.line([[-1.3, 2.3, 0.62], [0, 2.4, 0.66], [1.3, 2.3, 0.62]].map((q) => { const v = new THREE.Vector3(...q).applyMatrix4(m); return [v.x, v.y, v.z] as P3; }), 0.22, [0xff6aa8, 0xffd23a, 0x5ac8ff, 0x7ad85a], { size: 0.07, mode: BULB.chase, power: 1.8 });
    lights.push(lamp(x - 0.4, 1.6, z + 1.5, WARM, 1.2, 3.8)); shade.add(x, z, 3.2, 2.2, 0.7, ry); }
  // the volunteer fire brigade, a little too close and a little too melted
  { const x = 6.4, z = -7.6; cast.add(rbox(1.8, 0.9, 1.1, 0.06), 0xc8202a, M(x, 0.75, z), { shade: 0.6 }); for (const q of [-0.6, 0.6]) cast.add(cyl(0.3, 0.3, 0.14, 12).rotateX(Math.PI / 2), 0x1a1a1e, M(x + q, 0.3, z + 0.58));
    cast.add(new THREE.TorusGeometry(0.32, 0.07, 6, 16), 0xd8d0c0, M(x, 1.5, z + 0.1)); cast.add(cyl(0.08, 0.08, 0.5, 8), 0x8a8a90, M(x, 1.5, z + 0.1, Math.PI / 2));
    cast.add(tube([[x - 0.3, 1.3, z + 0.3], [x - 1.0, 0.1, z + 0.9], [x - 1.8, 0.06, z + 1.1], [x - 2.3, 0.5, z + 1.3]], 0.045, 16, 5), 0xd8d0c0);
    sign.add(at.quad(sBrigade, 1.5), 0xffffff, M(x, 2.25, z + 0.02)); cast.add(rbox(1.55, 0.56, 0.04, 0.01), 0x2a1012, M(x, 2.25, z)); for (const q of [-0.6, 0.6]) cast.add(cyl(0.025, 0.025, 1.0, 5), 0x8a8a90, M(x + q, 1.7, z - 0.04));
    snowFolk(crowd, x - 2.5, 0, z + 1.4, 0.9, r, { snow: 0xdfe4ef, hat: 'helmet', hatColor: 0xd8202c, scarf: 0xffd23a, mood: 'wow', ry: 0.6 }); cast.add(cyl(0.16, 0.13, 0.3, 10), 0xd8202c, M(x - 2.0, 0.15, z + 1.9)); shade.add(x - 1.2, z + 0.6, 3.6, 1.8, 0.6); }
  // straw bales round the fire, and the people
  const bale = (x: number, z: number, ry: number, y = 0) => { cast.add(rbox(1.1, 0.5, 0.55, 0.06), mixHex(0xd8b860, 0xc8a048, r()), M(x, y + 0.25, z, 0, ry), { shade: 0.7 }); for (const q of [-0.3, 0.3]) near.add(rbox(0.03, 0.51, 0.56, 0.01), 0x8a6a2a, M(x, y + 0.25, z, 0, ry).multiply(M(q, 0, 0))); shade.add(x, z, 1.3, 0.8, 0.55, ry); };
  for (const [x, z, ry] of [[-3.9, -4.9, 0.25], [-2.7, -4.6, 0.12], [-1.5, -4.45, 0.04], [2.4, -4.45, -0.05], [3.6, -4.6, -0.12], [4.8, -4.9, -0.25]]) bale(x, z, ry);
  bale(-2.1, -4.55, 0.08, 0.5);
  const folk = (x: number, z: number, s: number, o: FigOpts, y = 0) => { snowFolk(crowd, x, y, z, s, r, { snow: 0xdfe4ef, ...o }); if (y < 0.1) shade.add(x, z, 0.7 * s, 0.55 * s, 0.5); if (o.hold === 'phone' || o.hold === 'phoneUp') spots.push([x, y + (o.hold === 'phone' ? 1.25 : 1.65) * s, z + 0.4]); };
  const hats = ['beanie', 'bobble', 'cap', 'muffs', 'top'] as const, cols = [0xd8323c, 0x2f7ad8, 0xffd23a, 0x5aa83a, 0xb07aff, 0xff8a3a];
  for (const [x, z, hold, mood] of [[-4.6, -5.8, 'mug', 'drunk'], [-3.5, -5.6, 'cheer', 'happy'], [-1.0, -5.4, 'phoneUp', 'wow'], [1.6, -5.5, 'mug', 'happy'], [2.9, -5.5, 'cheer', 'happy'], [4.1, -5.7, 'phone', 'wow'], [5.3, -5.9, 'mug', 'drunk'], [-6.3, -2.6, 'cheer', 'angry'], [-5.5, -3.2, 'mug', 'happy'], [6.1, -2.7, 'phoneUp', 'wow'], [7.0, -3.0, 'cheer', 'happy'], [-10.6, -2.8, 'mug', 'drunk'], [11.0, -2.4, 'cheer', 'happy'], [-0.2, -6.2, 'none', 'wow']] as [number, number, FigOpts['hold'], FigOpts['mood']][])
    folk(x, z, 0.8 + r() * 0.14, { hat: pick(r, hats), hatColor: pick(r, cols), scarf: pick(r, cols), hold, mood, sway: mood === 'drunk' ? 2 : 0, ry: Math.atan2(-x, 5) * 0.4 });
  // Harald's fan club: bunnies on the straw bales, one with a sign
  const bunny = (x: number, y: number, z: number, s: number, fur: number, ry: number, sg?: Slot) => {
    const an: P4 = [x, y, z, 1.02 + r() * 0.96], m = M(x, y, z, 0, ry, 0, s), A = (q: THREE.Matrix4) => m.clone().multiply(q), o = { anim: an }, hd = { anim: an, head: 0.8 };
    crowd.add(lump(0.3, r, 0.05, 12, 9), fur, A(M(0, 0.3, 0, 0, 0, 0, 1, 1.05, 0.95)), { anim: an, shade: 0.6 }); crowd.add(sph(0.22, 12, 9), fur, A(M(0, 0.72, 0.04)), hd);
    for (const q of [-1, 1]) { crowd.add(sph(0.07, 8, 6), fur, A(M(q * 0.09, 1.02, 0.0, 0, 0, q * 0.2, 0.7, 2.6, 0.55)), hd); crowd.add(sph(0.045, 8, 6), 0xffa8c8, A(M(q * 0.095, 1.02, 0.03, 0, 0, q * 0.2, 0.55, 2.2, 0.3)), hd); crowd.add(sph(0.03, 6, 4), 0x11131f, A(M(q * 0.08, 0.76, 0.2)), hd); }
    crowd.add(sph(0.035, 6, 4), 0xff7aa8, A(M(0, 0.7, 0.24)), hd); crowd.add(sph(0.07, 8, 6), 0xffffff, A(M(0, 0.18, -0.3)), o);
    if (sg) { crowd.add(cyl(0.015, 0.015, 0.9, 5), 0x8a6238, A(M(0.22, 0.8, 0.14)), o); sign.add(at.quad(sg, 0.62), 0xffffff, A(M(0.22, 1.35, 0.16)), o); } else crowd.add(cyl(0.012, 0.012, 0.3, 4), 0xffd23a, A(M(0.24, 0.6, 0.16, 0.6, 0, -0.3)), o);
    spots.push([x, y + 0.8 * s, z + 0.3]);
  };
  bunny(-3.9, 0.5, -4.85, 0.9, 0xd8c8b0, 0.25, sGo); bunny(-2.8, 0.5, -4.6, 0.85, 0xb89878, 0.15); bunny(-2.1, 1.0, -4.55, 0.8, 0xf0ece4, 0.1); bunny(-1.5, 0.5, -4.4, 0.9, 0x9a8a7a, 0.05);
  // signs at the front and Easter things
  { const x = -5.4, z = -1.9, m = M(x, 1.05, z, -0.06, 0.35, 0.02); sign.add(at.quad(sDistance, 0.7), 0xffffff, m.clone().multiply(M(0, 0, 0.03))); cast.add(rbox(0.74, 0.5, 0.04, 0.01), 0x4a4c58, m); cast.add(cyl(0.025, 0.025, 0.9, 6), 0x8a8e98, M(x, 0.45, z - 0.03)); shade.add(x, z, 0.6, 0.4, 0.5); }
  { const x = 10.3, z = -6.6; sign.add(at.quad(sLost, 0.55), 0xffffff, M(x, 1.65, z + 0.13, 0, -0.5)); cast.add(cyl(0.12, 0.14, 3.2, 10), 0x4a4c58, M(x, 1.6, z)); cast.add(sph(0.18, 10, 7), 0xffe0a0, M(x, 3.35, z), { glow: 2.5 }); halo.add(x, 3.35, z, 1.4, 1.4, WARM, 0.6); lights.push(lamp(x, 3.2, z + 0.4, WARM, 0.9, 4)); }
  { const x = -11.2, z = -6.8; cast.add(cyl(0.12, 0.14, 3.2, 10), 0x4a4c58, M(x, 1.6, z)); cast.add(sph(0.18, 10, 7), 0xffe0a0, M(x, 3.35, z), { glow: 2.5 }); halo.add(x, 3.35, z, 1.4, 1.4, WARM, 0.6); lights.push(lamp(x, 3.2, z + 0.4, WARM, 0.9, 4)); sign.add(at.quad(sEgg, 0.7), 0xffffff, M(x, 1.75, z + 0.14, 0, 0.4)); }
  const bigEgg = (x: number, z: number, s: number, a: number, b: number, ry: number) => { cast.add(sph(0.5, 16, 12), a, M(x, 0.68 * s, z, 0, ry, 0.08, s * 0.95, s * 1.35, s * 0.95), { shade: 0.6 }); for (const y of [-0.25, 0.05, 0.35]) cast.add(new THREE.TorusGeometry(0.5 * Math.sqrt(1 - (y / 0.68) ** 2) * s * 0.97, 0.035 * s, 5, 22), b, M(x, 0.68 * s + y * s * 1.35, z, Math.PI / 2 + 0.08 * Math.sin(ry), 0.08, 0)); shade.add(x, z, 1.2 * s, 1.0 * s, 0.6); };
  bigEgg(-6.6, -1.4, 0.9, 0xff6aa8, 0xffd23a, 0.3); bigEgg(7.6, -1.6, 0.75, 0x5ac8ff, 0xffffff, -0.2); bigEgg(12, -1.2, 1.1, 0xffd23a, 0x7ad85a, 0); bigEgg(-12.4, -1.0, 1.0, 0x7ad85a, 0xff6aa8, 0.2);
  // a bare tree full of eggs at the right front
  { const x = 9.6, z = -0.6, br: P3[][] = [[[x, 0, z], [x + 0.1, 1.6, z]], [[x + 0.1, 1.3, z], [x - 0.7, 2.3, z + 0.1]], [[x + 0.1, 1.4, z], [x + 0.8, 2.4, z - 0.1]], [[x + 0.1, 1.6, z], [x + 0.2, 2.8, z]], [[x - 0.4, 1.8, z], [x - 0.9, 2.0, z + 0.2]], [[x + 0.5, 2.0, z], [x + 1.0, 2.1, z + 0.2]]];
    for (const [a, b] of br) cast.add(tube([a, b], a[1] === 0 ? 0.09 : 0.035, 2, 5), 0x4a3424); for (const [, b] of br) for (let k = 0; k < 3; k++) { const ex = b[0] - 0.2 * k * Math.sign(b[0] - x - 0.1), ey = b[1] - 0.2 - k * 0.15; cast.add(tube([[ex, ey + 0.18, b[2]], [ex, ey + 0.06, b[2]]], 0.004, 1, 3), 0xd8d8d8); cast.add(sph(0.07, 8, 6), pick(r, EGGS), M(ex, ey, b[2], 0, 0, 0, 0.8, 1.1, 0.8)); } shade.add(x, z, 1.4, 1.0, 0.6); }

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots, 0xffe8c8), thaw = new Thaw(noise), surf = { noise, noiseScale: 0.8, noiseAmount: 0.4 }, amb: [number, number] = [0x2e2e70, 0.22], sky: [number, number] = [0x5a60b8, 0.1], add = (...o: THREE.Object3D[]) => { group.add(...o); };
  for (const b of [near, cast, sign, crowd]) b.bake(lights, amb, sky); pile.bake([lamp(FX, 1.0, FZ + 0.4, FIRE, 1.4, 3.6)], [0x2a1a30, 0.4], [0x4a4890, 0.15]); square.bake(lights, undefined, undefined, 0.5); roofSnow.bake(lights, [0x5a64b8, 0.45], [0x8a98e0, 0.35]);
  far.bake(farLights, [0x2a2868, 0.36], [0x5a60b0, 0.22], 0.35, [[0.3, 0.8, 0.5, 0x8fa0ff, 0.18]]); farSign.bake(farLights, [0x6a68a0, 0.5]);
  const floorMat = litMat({ map: stones.map, normalMap: stones.normal, normalScale: 1.1, noise, noiseScale: 0.3, noiseAmount: 0.4, rough: 0.55, env: 0.2 });
  const lit = litMat({ ...surf, snow: 0.4, snowFrom: 0.62, snowColor: 0xa0aee8, rim: 0xffa050, rimPower: 0.3, shake: life.shake, env: 0.2 }), snowMat = litMat({ noise, noiseScale: 0.9, noiseAmount: 0.25, rough: 0.8, env: 0.1 });
  thaw.floor(floorMat, { mode: 'cover', snow: 0xb0b8e0, slush: 0x6a6a7c, water: 0x10142a, sky: 0x4a4478, box: [-17, 17, -4.4, 6], scale: 0.32 }); thaw.props(lit); thaw.caps(snowMat, 0x8a8aa0);
  add(square.lit(floorMat), near.lit(lit, 'receive'), cast.lit(lit, 'both'), pile.lit(litMat({ ...surf, rim: 0xffa050, rimPower: 0.5, env: 0.1 }), 'cast'), roofSnow.unlit(snowMat), sign.lit(litMat({ map: at.tex, rough: 0.8, alphaTest: 0.4, env: 0.1, shake: life.shake, side: THREE.DoubleSide })));
  add(far.unlit(unlitMat({ ...surf, noiseScale: 0.4, noiseAmount: 0.35 })), farSign.unlit(unlitMat({ map: at.tex })), crowd.lit(litMat({ ...surf, noiseAmount: 0.2, crowd: life.crowd, rim: 0xffa050, rimPower: 0.8, rimNarrow: 2.4, env: 0.2 }), 'none'));
  const T = { value: 0 }, fountain = water.unlit(new THREE.ShaderMaterial({ uniforms: { t: T, n: { value: noise } }, vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec3 w; uniform float t; uniform sampler2D n; void main() { float a = texture2D(n, w.xz * 0.7 + vec2(t * 0.05, t * -0.04)).r, b = texture2D(n, w.xz * 1.6 - vec2(t * 0.07, 0.0)).g; gl_FragColor = vec4(mix(vec3(0.05, 0.06, 0.14), vec3(1.0, 0.55, 0.22), smoothstep(0.55, 0.85, a * 0.6 + b * 0.5) * 0.8), 1.0); }' }));
  add(fountain, shade.build(0x0a0612), bulbs.build(), halo.mesh, pools.mesh, smoke.build(), grill.build(), fire.build(), life.flash);
  const sparks = new Motes({ count: 170, min: [FX - 2.2, 0.8, FZ - 1.4], max: [FX + 2.2, 11, FZ + 1.4], vel: [0.2, 1.9, 0.05], size: 0.035, color: 0xffa040, power: 2.2, wobble: 0.7, additive: true, seed: 3 });
  const snowfall = new Motes({ count: 120, min: [-11, 0, -3.5], max: [11, 5, 3.5], vel: [-0.12, -0.5, 0.03], size: 0.045, color: 0xd8dcff, additive: false, alpha: 0.7, wobble: 0.2, seed: 21 });
  const night = new Sky({ noise, top: 0x05061e, mid: 0x161848, low: 0x6a2e3a, span: 0.32, stars: 1.0, moon: { az: 0.45, el: 0.5, r: 0.03, color: 0xfff2dc, power: 2.4, halo: 0.8 }, clouds: { lit: 0x6a3a5a, dark: 0x1a1640, cover: 0.38, scale: 1.2, speed: 0.0015 } });
  add(sparks.mesh, snowfall.mesh, night.mesh);

  // ---------------------------------------------------------------------------------------- real lights: the moon with the shadow, the fire behind the fighters
  const key = keyLight(group, 0xc8d4ff, 1.5, 3.6, 8.0, 6.4), hemi = new THREE.HemisphereLight(0x5a5ab0, 0x3a2018, 0.55), fireL = new THREE.PointLight(FIRE, 26, 18, 1.7); fireL.position.set(FX, 2.2, FZ + 1.8); add(hemi, fireL);
  let roar = 0;
  return {
    group, key, fog: { color: 0x241a34, near: 16, far: 62 }, background: new THREE.Color(0x120e2a), rim: 0xffa050,
    grade: { exposure: 1.06, saturation: 1.1, shadows: 0xece4ff, highlights: 0xfff0e0, bloom: 1.1 },
    update(dt, time) {
      life.update(dt, time, key.target.position.x); thaw.update(time); T.value = time; bulbs.update(time, life.boost); halo.update(time); pools.update(time); fire.update(time); smoke.update(time); grill.update(time); sparks.update(time); snowfall.update(time); night.update(time);
      roar = Math.max(0, roar - dt * 0.7); const fl = 0.84 + 0.1 * Math.sin(time * 9.3) * Math.sin(time * 4.1 + 1) + 0.06 * Math.sin(time * 17);
      fireL.intensity = 26 * fl + roar * 40; fire.u.uGain.value = 1 + roar * 0.9; sparks.uniforms.uAlpha.value = 1 + roar * 2; halo.mesh.scale.setScalar(1);
    },
    react(e, x) { life.react(e, x); if (e === 'heavy') roar = Math.max(roar, 0.6); else if (e === 'ko' || e === 'super') roar = 1.2; },
    setThaw(v) { thaw.set(v); snowfall.mesh.visible = v < 0.5; },
    dispose() { disposeAll(group, [noise, at.tex, stones.map, stones.normal, key.shadow.map ?? key]); },
  };
}
