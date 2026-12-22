// Suburbia in March: the front yard of December, three months later. The snow is grey and on its way out, the Christmas
// lights are still on, the Easter decoration is already up, the neighbour blows his slush onto the street and the city
// has postponed the collection of the Christmas trees. setThaw() melts the last snow of the lawn.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import { Atlas, BODY, Batch, Glows, HAND, M, Motes, canvas, cyl, disposeAll, extrude, grime, keyLight, lathe, litMat, post, rbox, sph, tex, text, tube, unlitMat, type Slot } from './common-b.ts';
import { BULB, Bulbs, Contacts, Life, Puffs, Sky, cable, fir, floor, heap, icicles, lump, mixHex, noiseTex, pick, pillow, rng, sagging, snowFolk, starPts, type FigOpts, type P3, type P4 } from './kit.ts';
import { Thaw, Weather } from './thaw.ts';

const PARTY = [0xff3848, 0xffc22e, 0x35f06a, 0x3f7bff, 0xff4fd2, 0x44e6ff], EGG = [0xff8ec0, 0x7fd2ff, 0xffdc6a, 0x9ae890, 0xc8a0ff, 0xffa870];
const S = 0.86, HZ = -10.4, HOUSES = [-8.95, -2.65, 3.65, 9.95], SNOW = 0xd2d8e2, GREY = 0xa8adb6;

/** Bare branches: a trunk that forks twice. */
function bare(b: Batch, x: number, z: number, h: number, r: () => number, color = 0x4a4038, y = 0): void {
  const grow = (p: P3, dir: P3, len: number, rad: number, depth: number) => {
    const e: P3 = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len], m: P3 = [(p[0] + e[0]) / 2 + (r() - 0.5) * len * 0.15, (p[1] + e[1]) / 2, (p[2] + e[2]) / 2 + (r() - 0.5) * len * 0.1];
    b.add(tube([p, m, e], rad, 3, 4), color);
    if (depth > 0) for (let i = 0; i < (depth > 1 ? 3 : 2); i++) { const a = r() * 6.28, s = 0.45 + r() * 0.5, d: P3 = [dir[0] * 0.5 + Math.cos(a) * s, dir[1] * 0.75 + 0.25, dir[2] * 0.5 + Math.sin(a) * s * 0.4], l = Math.hypot(...d); grow(e, [d[0] / l, d[1] / l, d[2] / l], len * (0.55 + r() * 0.2), rad * 0.55, depth - 1); }
  };
  grow([x, y, z], [0, 1, 0], h * 0.42, h * 0.035, 2);
}
/** Plastic egg standing on y = 0 (or hanging from its top when hang is set). */
const egg = (s: number) => lathe([[0, 0], [0.32, 0.06], [0.48, 0.3], [0.44, 0.62], [0.28, 0.9], [0, 1]].map((p) => [p[0] * s, p[1] * s * 1.3] as [number, number]), 10);

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(31), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.8): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const card = (w: number, h: number) => { g.fillStyle = 'rgba(70,40,15,0.16)'; for (let i = 0; i < w; i += 5) g.fillRect(i, 0, 2, h); g.strokeStyle = 'rgba(50,28,10,0.5)'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); };
  const sTrees = board(300, 250, '#e8eae4', (w, h) => {
    g.fillStyle = '#1d6a3c'; g.fillRect(0, 0, w, 46); text(g, 'CITY SANITATION', w / 2, 25, w - 30, 30, { color: '#fff' }); text(g, 'CHRISTMAS TREE', w / 2, 76, w - 30, 38, { color: '#16202c' }); text(g, 'COLLECTION', w / 2, 112, w - 50, 38, { color: '#16202c' });
    g.save(); g.translate(w / 2, 168); g.rotate(-0.12); g.strokeStyle = '#d0202c'; g.lineWidth = 7; g.strokeRect(-122, -32, 244, 64); text(g, 'POSTPONED', 0, 2, 226, 52, { color: '#d0202c' }); g.restore();
    text(g, 'New date: after Easter. Probably.', w / 2, 226, w - 30, 21, { color: '#2a3a44', font: BODY });
  });
  const sSale = board(190, 230, '#d5d2c6', (w) => {
    g.fillStyle = '#d8202c'; g.fillRect(0, 0, w, 92); text(g, 'FOR SALE', w / 2, 48, w - 20, 62); g.save(); g.translate(w / 2, 128); g.rotate(-0.1); g.fillStyle = '#ffe14a'; g.fillRect(-88, -24, 176, 48); text(g, 'PRICE REDUCED', 0, 2, 166, 34, { color: '#1a1a1a' }); g.restore();
    text(g, 'reason: still', w / 2, 172, w - 20, 26, { color: '#222', font: BODY }); text(g, 'THEM', w / 2 + 18, 206, w - 70, 44, { color: '#d8202c' }); g.fillStyle = '#d8202c'; g.beginPath(); g.moveTo(14, 206); g.lineTo(44, 188); g.lineTo(44, 224); g.fill();
  });
  const sHoa = board(300, 226, '#c9d3cc', (w, h) => {
    g.fillStyle = '#0d5a3c'; g.fillRect(0, 0, w, 52); g.strokeStyle = '#0d5a3c'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    text(g, 'HOA NOTICE 115', w / 2, 29, w - 40, 32, { color: '#fff' }); text(g, 'DECORATIONS OFF', w / 2, 86, w - 34, 48, { color: '#16202c' }); text(g, 'BY JAN 15', w / 2, 140, w - 60, 60, { color: '#d8202c' });
    text(g, '4th reminder. Easter decorations count double.', w / 2, 197, w - 30, 19, { color: '#2a3a44', font: BODY });
  });
  const sFound = board(170, 210, '#efe9d4', (w) => {
    text(g, 'FOUND', w / 2, 30, w - 16, 50, { color: '#1a1a22' }); text(g, 'in the lawn:', w / 2, 64, w - 20, 22, { color: '#333', font: HAND });
    g.save(); g.translate(w / 2 - 4, 104); g.rotate(-0.3); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(-44, 7); g.quadraticCurveTo(-28, -16, 36, -14); g.quadraticCurveTo(46, 0, 36, 14); g.quadraticCurveTo(-10, 18, -44, 7); g.fill(); g.restore();
    g.fillStyle = '#15161c'; for (const x of [50, 120]) { g.beginPath(); g.arc(x, 138, 9, 0, 7); g.fill(); }
    text(g, '1 nose, 2 coal, 1 scarf', w / 2, 166, w - 14, 21, { color: '#333', font: HAND }); text(g, 'OWNER: MELTED', w / 2, 192, w - 14, 22, { color: '#c0202c', font: BODY });
  });
  const sDoor = at.slot(96, 176, (_, w, h) => {
    g.fillStyle = '#3a5a8c'; g.fillRect(0, 0, w, h); g.fillStyle = '#2c4870'; for (const [x, y, a, b] of [[12, 16, 30, 60], [54, 16, 30, 60], [12, 96, 30, 66], [54, 96, 30, 66]]) g.fillRect(x, y, a, b);
    g.strokeStyle = '#5a3a20'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, 56, 23, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; g.fillStyle = EGG.map((c) => `#${c.toString(16).padStart(6, '0')}`)[i % 6]; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 23, 56 + Math.sin(a) * 23, 5, 7, a, 0, 7); g.fill(); }
    g.fillStyle = '#2c7a40'; g.fillRect(w / 2 - 22, 92, 44, 8); g.fillStyle = '#ffcf4a'; g.fillRect(w - 16, 88, 8, 12);
  });
  const sSame = board(400, 168, '#b98a52', (w, h) => { card(w, h); text(g, 'STILL SAME', w * 0.6, h * 0.54, w * 0.72, 120, { color: '#1a130f', font: HAND }); g.strokeStyle = '#1a130f'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(84, 88); g.lineTo(18, 92); g.moveTo(46, 62); g.lineTo(16, 92); g.lineTo(48, 120); g.stroke(); });
  const sOoo = board(250, 150, '#b98a52', (w, h) => { card(w, h); text(g, 'OUT OF OFFICE', w / 2, 48, w - 26, 50, { color: '#1a130f', font: HAND }); text(g, 'back in December', w / 2, 100, w - 40, 34, { color: '#1a130f', font: HAND }); text(g, '(maybe)', w / 2, 130, w - 120, 22, { color: '#7a2010', font: HAND }); });
  const sWinter = board(220, 148, '#cfcab8', (w, h) => { g.strokeStyle = '#2f6ab0'; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10); text(g, 'BRING BACK', w / 2, 48, w - 30, 46, { color: '#1a1a22' }); text(g, 'WINTER', w / 2, 104, w - 30, 58, { color: '#2f6ab0' }); });
  // windows by day: the sky in the glass, curtains, a neighbour with binoculars
  const win = (w: number, h: number, kind: number) => at.slot(w, h, () => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#c8d2de'); l.addColorStop(0.55, '#6a7688'); l.addColorStop(1, '#3a4252'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const man = (x: number, k: number, c = '#2a2830') => { g.fillStyle = c; g.beginPath(); g.arc(x, h * 0.98, 34 * k, 0, 7); g.arc(x, h * 0.98 - 46 * k, 22 * k, 0, 7); g.fill(); };
    if (kind === 0) { man(w * 0.6, 1.2); g.fillStyle = '#15161c'; g.fillRect(w * 0.6 - 26, h * 0.98 - 62, 52, 16); g.fillStyle = '#c8d8ff'; g.fillRect(w * 0.6 - 22, h * 0.98 - 58, 12, 8); g.fillRect(w * 0.6 + 10, h * 0.98 - 58, 12, 8); }
    if (kind === 1) { g.fillStyle = '#3a5a2a'; g.beginPath(); g.moveTo(w * 0.7, h * 0.2); g.lineTo(w * 0.95, h); g.lineTo(w * 0.45, h); g.fill(); for (let i = 0; i < 12; i++) { g.fillStyle = pick(r, ['#ff5048', '#ffe070', '#60e0ff']); g.fillRect(w * (0.56 + r() * 0.26), h * (0.45 + r() * 0.5), 5, 5); } }
    if (kind === 2) { man(w * 0.35, 1); man(w * 0.68, 0.8, '#3a2a36'); }
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.3, 0); g.lineTo(w * 0.05, h); g.lineTo(0, h); g.fill();
    g.fillStyle = ['#e8c8d8', '#d8e8c8', '#f0e0b0', '#c8d8f0'][kind]; for (const q of [0, 1]) { g.beginPath(); g.moveTo(q * w, 0); g.lineTo(q ? w * 0.78 : w * 0.22, 0); g.quadraticCurveTo(q ? w * 0.9 : w * 0.1, h * 0.5, q * w, h * 0.85); g.fill(); }
    g.fillStyle = '#f2f2ee'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h * 0.44, w, 7);
  });
  const wins = [win(190, 130, 0), win(190, 130, 1), win(190, 130, 2), win(190, 130, 3)];
  const sShovel = board(240, 120, '#c49a62', (w, h) => { card(w, h); text(g, 'SNOW SHOVEL', w / 2, 30, w - 24, 34, { color: '#1a130f', font: HAND }); text(g, 'barely used', w / 2, 64, w - 60, 26, { color: '#1a130f', font: HAND }); text(g, 'swap for sunscreen', w / 2, 96, w - 24, 26, { color: '#a02010', font: HAND }); });
  const sEaster = board(330, 120, '#f6e6f0', (w, h) => { g.strokeStyle = '#ff8ec0'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'HAPPY EASTER', w / 2, 46, w - 30, 46, { color: '#b03070' }); text(g, 'AND A MERRY CHRISTMAS', w / 2, 91, w - 40, 26, { color: '#2a7a40', font: BODY }); });
  const sKeep = board(180, 120, '#2a6a3a', (w, h) => { g.strokeStyle = '#e8f0e0'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); text(g, 'KEEP OFF', w / 2, 40, w - 30, 36, { color: '#fff' }); text(g, 'THE GRASS', w / 2, 76, w - 30, 30, { color: '#fff' }); text(g, '(if you find it)', w / 2, 102, w - 40, 18, { color: '#c8f0b0', font: BODY }); });
  const sPool = board(200, 92, '#2f7ad0', (w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'POOL SEASON', w / 2, 34, w - 30, 34, { color: '#fff' }); text(g, 'NOW OPEN', w / 2, 66, w - 50, 30, { color: '#ffe14a' }); });
  const sWash = at.slot(260, 84, (_, w, h) => { text(g, 'WASH ME', w / 2, h / 2, w - 12, 74, { color: '#e8e0d0', font: HAND }); });
  const sFinal = board(170, 60, '#c0283a', (w, h) => text(g, 'FINAL NOTICE', w / 2, h / 2 + 2, w - 16, 40, { color: '#fff' }), 0.5);

  // ---------------------------------------------------------------------------------------- batches
  const near = new Batch(), cast = new Batch(), far = new Batch(), sign = new Batch(), farSign = new Batch(), crowd = new Batch(), caps = new Batch(), heaps = new Batch(), water = new Batch();
  const bulbs = new Bulbs(), show = new Bulbs(), halo = new Glows(60), shade = new Contacts(), puffs = new Puffs(noise), spots: P3[] = [];

  // ---------------------------------------------------------------------------------------- ground
  const ground = (x: number, z: number) => {
    const side = Math.max(0, Math.abs(x) - 7.6), n = Math.sin(x * 2.3 + z) * Math.cos(z * 3.1 - x * 0.7);
    return Math.min(0.45, side * side * 0.14) + (z > -2.4 && z < 1.4 ? 0 : z > 1.4 ? (z - 1.4) * 0.05 * (1 + n) : 0) - (z < -4.02 && z > -7 ? 0.12 : 0);
  };
  const rows = [5.2, 4.1, 3.4, 2.8, 2.3, 1.9, 1.5, 1.2, 0.9, 0.6, 0.3, 0, -0.3, -0.6, -0.9, -1.2, -1.45, -1.7, -1.95, -2.2, -2.45, -2.7, -2.95, -3.2, -3.5, -3.8, -3.96, -4.04, -4.3, -4.7, -5.2, -5.8, -6.5, -6.96, -7.04, -7.3, -8.3, -9.5, -11, -13, -17, -24];
  const grass = new THREE.Color(0x667c38), dead = new THREE.Color(0x8c8452), mud = new THREE.Color(0x6a5840), stone = new THREE.Color(0x9a9a96), tar = new THREE.Color(0x3a3d42), tmp = new THREE.Color();
  const lawn = new Batch().add(floor(-17, 17, rows, 0.25, ground, (x, z, c) => {
    const n = 0.5 + 0.3 * Math.sin(x * 1.3 + z * 2.1) * Math.cos(z * 1.7 - x * 0.6) + 0.2 * Math.sin(x * 3.7 - z * 2.9);
    c.copy(grass).lerp(dead, Math.min(1, Math.max(0, n * 1.3 - 0.2))).lerp(mud, Math.max(0, 0.6 - Math.abs(x - 0.67) * 0.7) * (z > -2.4 ? 1 : 0));
    if (z < -2.85 && z > -3.96) c.copy(stone).multiplyScalar(0.92 + 0.08 * Math.sin(x * 6)); else if (z <= -3.96 && z > -4.04) c.setHex(0xb4b4ae);
    else if (z <= -4.04 && z > -6.96) { c.copy(tar).multiplyScalar(0.9 + 0.1 * Math.sin(x * 0.7 + z * 3)); if (z > -4.4) c.lerp(tmp.setHex(0x25282c), 0.6); } else if (z <= -6.96 && z > -7.9) c.copy(stone).multiplyScalar(0.95);
    if (z < -9) c.lerp(tmp.setHex(0x8a9098), Math.min(0.7, (-9 - z) * 0.08));
  }), 0xffffff);
  // a path of slabs from the gate to the camera, shovelled in December, never again
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) lawn.add(rbox(0.6 + r() * 0.06, 0.05, 0.56, 0.035), mixHex(0x9a9890, 0x84827c, r()), M(0.38 + j * 0.64 + (r() - 0.5) * 0.04, -0.006 + r() * 0.006, -2.25 + i * 0.63, 0, (r() - 0.5) * 0.08));
  // curb, gutter with melt water
  lawn.add(rbox(34, 0.14, 0.16, 0.03), 0xaaa9a2, M(0, -0.06, -3.98));
  water.add(new THREE.PlaneGeometry(34, 0.34).rotateX(-Math.PI / 2), null, M(0, -0.105, -4.24));

  // ---------------------------------------------------------------------------------------- snow: grey heaps along the fence, the ridge of the snow plough
  const dirty = (k: number) => mixHex(SNOW, 0x7a7870, k);
  for (const [x, z, R, h] of [[-6.6, -2.0, 0.9, 0.5], [-4.6, -2.15, 0.7, 0.36], [-2.95, -1.95, 0.62, 0.42], [2.1, -2.1, 0.55, 0.3], [5.4, -2.05, 0.8, 0.46], [7.6, -1.75, 1.0, 0.62], [-8.3, -1.4, 1.1, 0.7], [9.2, -0.9, 1.6, 1.0], [-7.6, 1.9, 0.8, 0.35], [8.4, 2.2, 0.9, 0.4]]) { heaps.add(heap(R, h, r, 0.22, 14, 6), dirty(0.12 + r() * 0.15), M(x, -0.03, z, 0, r() * 6), { shade: 0.6 }); shade.add(x, z, R * 2.3, R * 1.6, 0.4); }
  for (let i = 0; i < 26; i++) { const x = -16 + i * 1.3 + r() * 0.5; heaps.add(heap(0.7 + r() * 0.5, 0.42 + r() * 0.3, r, 0.3, 12, 5), dirty(0.35 + r() * 0.25), M(x, -0.08, -4.55 - r() * 0.2, 0, r() * 6), { shade: 0.45 }); }
  for (let i = 0; i < 40; i++) near.add(lump(0.03 + r() * 0.03, r, 0.3, 5, 4), pick(r, [0x3a3530, 0x5a4a3a, 0x2a2a2e]), M(-16 + r() * 32, 0.28 + r() * 0.3, -4.45 - r() * 0.35));
  // things that the snow gives back: a glove, a bottle, a sledge, a lost sock
  near.add(lump(0.09, r, 0.25, 7, 5), 0xc83a3a, M(-3.6, 0.32, -4.4, 0, 0, 0, 1.4, 0.5, 1)); near.add(cyl(0.035, 0.04, 0.26, 8).rotateZ(1.2), 0x2f7a3a, M(1.9, 0.36, -4.5)); near.add(rbox(0.9, 0.05, 0.36, 0.02), 0xd8402c, M(4.6, 0.48, -4.45, 0.1, 0.3, -0.35));

  // ---------------------------------------------------------------------------------------- fence, gate, mailbox
  const paint = 0xdcd8cc;
  for (let x = -7.35; x < 7.4; x += 0.27) {
    if ((x > -0.2 && x < 1.5) || r() < 0.04) continue; const h = 0.62 + (r() - 0.5) * 0.05, y = ground(x, -2.4) - 0.04, tilt = (r() - 0.5) * 0.09 + (x > 3 && x < 4.2 ? 0.25 : 0);
    near.add(rbox(0.155, h, 0.045, 0.02), mixHex(paint, 0x8a8478, r() * 0.45), M(x, y + h / 2, -2.4, 0, 0, tilt), { shade: 0.5 }); near.add(new THREE.ConeGeometry(0.11, 0.08, 4).rotateY(Math.PI / 4), mixHex(paint, 0x8a8478, r() * 0.4), M(x - tilt * h / 2, y + h + 0.035, -2.4, 0, 0, tilt, 1, 1, 0.3));
    if (r() < 0.3) caps.add(lump(0.07, r, 0.15, 6, 4), SNOW, M(x - tilt * h / 2, y + h + 0.03, -2.4, 0, 0, 0, 1, 0.5, 0.7));
  }
  for (const [a, b] of [[-7.45, -0.1], [1.45, 7.45]]) for (const y of [0.24, 0.5]) near.add(rbox(b - a, 0.07, 0.04, 0.015), 0xb8b2a4, M((a + b) / 2, y, -2.44));
  for (const x of [-0.12, 1.46]) {
    cast.add(rbox(0.26, 1.02, 0.26, 0.04), 0xc8c2b4, M(x, 0.51, -2.4), { shade: 0.55 }); cast.add(rbox(0.34, 0.07, 0.34, 0.025), 0xd8d2c4, M(x, 1.04, -2.4)); caps.add(pillow(0.3, 0.3, 0.08, r, 0.02), SNOW, M(x, 1.08, -2.4));
    near.add(rbox(0.2, 0.26, 0.2, 0.02), 0xfff0c8, M(x, 1.22, -2.4), { glow: 1.6 }); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) near.add(rbox(0.03, 0.28, 0.03, 0.008), 0x2a2c34, M(x + p * 0.1, 1.22, -2.4 + q * 0.1)); near.add(new THREE.ConeGeometry(0.2, 0.15, 4).rotateY(Math.PI / 4), 0x2a2c34, M(x, 1.42, -2.4));
    halo.add(x, 1.24, -2.25, 1.2, 1.2, 0xffc070, 0.25, 0.05); shade.add(x, -2.38, 0.6, 0.6, 0.6);
  }
  sign.add(at.quad(sFound, 0.22), 0xffffff, M(1.46, 0.72, -2.26, -0.03, 0, 0.06));
  // the arch over the gate: fairy lights from December, plastic eggs from March
  const arch: P3[] = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [0.67 - Math.cos(a) * 0.79, 1.2 + Math.sin(a) * 0.92, -2.42]; });
  near.add(tube(arch, 0.035, 20, 6), 0x3a5a3a); bulbs.line(arch.map((p) => [p[0], p[1], p[2] + 0.05] as P3), 0.115, [0xffd27a, 0xff5a50], { size: 0.12, mode: BULB.chase, phase: (i, n) => (i / n) * 3 });
  for (let i = 1; i < 14; i += 2) { const p = arch[i], l = 0.12 + r() * 0.12; near.add(cyl(0.004, 0.004, l, 3), 0xeeeeee, M(p[0], p[1] - l / 2, p[2] + 0.02)); cast.add(egg(0.11), EGG[i % 6], M(p[0], p[1] - l - 0.14, p[2] + 0.02, 0, 0, 0.15 * (r() - 0.5)), { shade: 0.7 }); }
  { const x = -1.9, z = -1.72; cast.add(rbox(0.1, 0.8, 0.1, 0.02), 0x5a4a3a, M(x, 0.4, z, 0, 0, 0.08), { shade: 0.5 }); const m = M(x - 0.03, 0.97, z, 0, 0.45, 0.08);
    cast.add(extrude([[-0.17, -0.15], [0.17, -0.15], [0.17, 0.05], [0.13, 0.15], [0.06, 0.2], [-0.06, 0.2], [-0.13, 0.15], [-0.17, 0.05]], 0.62, 0.02), 0x2f6a9a, m); sign.add(at.quad(sFinal, 0.5), 0xffffff, m.clone().multiply(M(0.197, -0.03, 0, 0, Math.PI / 2)));
    near.add(rbox(0.34, 0.03, 0.28, 0.01), 0x24557c, m.clone().multiply(M(0, -0.2, 0.42, 0.5))); near.add(rbox(0.02, 0.24, 0.09, 0.008), 0xd8323c, m.clone().multiply(M(0.2, 0.2, -0.16)));
    for (let i = 0; i < 13; i++) near.add(rbox(0.2, 0.012, 0.13, 0.004), pick(r, [0xe8e8f0, 0xf0d6a8, 0xf0b8b8, 0xd83a3a]), m.clone().multiply(M((r() - 0.5) * 0.14, -0.1 + i * 0.022, 0.3 + r() * 0.14, (r() - 0.5) * 0.5, (r() - 0.5) * 0.8, (r() - 0.5) * 0.4)));
    for (let i = 0; i < 15; i++) near.add(rbox(0.2, 0.012, 0.13, 0.004), pick(r, [0xd8d8e0, 0xc8c0b0, 0xe6cc9a, 0xe0a8a8]), M(x + (r() - 0.35) * 1.2, 0.02 + r() * 0.02, z + 0.25 + r() * 0.4, (r() - 0.5) * 0.2, r() * 6, (r() - 0.5) * 0.2)); shade.add(x, z, 0.9, 0.7, 0.5); }

  // ---------------------------------------------------------------------------------------- things on the lawn
  const signpost = (s: Slot, x: number, y: number, z: number, w: number, o: { ry?: number; rz?: number; frame?: number; legs?: number } = {}) => {
    const h = w / s.aspect, m = M(x, y, z, -0.04, o.ry ?? 0, o.rz ?? 0); sign.add(at.quad(s, w, h), 0xffffff, m.clone().multiply(M(0, 0, 0.026))); cast.add(rbox(w + 0.06, h + 0.06, 0.045, 0.015), o.frame ?? 0x4a4c58, m);
    for (const q of o.legs === 1 ? [0] : [-0.36, 0.36]) cast.add(rbox(0.055, y - h / 2 + 0.12, 0.05, 0.012), 0x5a4a3a, m.clone().multiply(M(q * w, -h / 2 - (y - h / 2) / 2 + 0.05, -0.02))); shade.add(x, z, w * 1.1, 0.4, 0.6);
  };
  signpost(sHoa, 2.75, 0.86, -1.8, 1.12, { ry: -0.12, rz: 0.03 });
  // the snowman from December is out of office
  { const x = -3.75, z = -1.55; heaps.add(heap(0.62, 0.34, r, 0.18, 14, 6), 0xc8ced8, M(x, -0.02, z), { shade: 0.65 }); cast.add(sph(0.24, 12, 9), 0xd4dae4, M(x + 0.12, 0.3, z + 0.12, 0.3, 0, -0.5, 1, 0.82, 1), { shade: 0.7 });
    for (const q of [-1, 1]) near.add(sph(0.04, 7, 5), 0x15161c, M(x + 0.12 + q * 0.08, 0.36, z + 0.33, 0, 0, 0, 1, 0.55, 0.6)); near.add(sph(0.045, 7, 5), 0x15161c, M(x + 0.5, 0.03, z + 0.35));
    near.add(new THREE.ConeGeometry(0.045, 0.24, 7).rotateX(Math.PI / 2), 0xff7a1e, M(x + 0.12, 0.27, z + 0.44, 0.9)); near.add(tube([[x - 0.3, 0.12, z + 0.2], [x - 0.6, 0.03, z + 0.4], [x - 0.75, 0.02, z + 0.3]], 0.016, 6, 4), 0x5a3a20); near.add(tube([[x + 0.4, 0.15, z + 0.1], [x + 0.7, 0.03, z + 0.2], [x + 0.85, 0.02, z + 0.05]], 0.016, 6, 4), 0x5a3a20);
    cast.add(cyl(0.16, 0.16, 0.3, 14), 0x1c1c24, M(x - 0.45, 0.14, z + 0.35, 1.3, 0.4, 0)); cast.add(cyl(0.25, 0.25, 0.02, 14), 0x1c1c24, M(x - 0.36, 0.17, z + 0.3, 1.3, 0.4, 0)); near.add(rbox(0.9, 0.02, 0.14, 0.01), 0xc83a3a, M(x + 0.1, 0.02, z + 0.5, 0, 0.3), { shade: 0.8 });
    signpost(sOoo, x + 0.85, 0.66, z - 0.15, 0.62, { legs: 1, ry: -0.25, rz: -0.06, frame: 0x7a5a32 }); shade.add(x, z, 1.6, 1.2, 0.5); }
  // Santa from December, out of air
  { const m = M(-5.75, 0.02, -1.55, 0, 0.25), A = (q: THREE.Matrix4) => m.clone().multiply(q);
    near.add(lump(0.6, r, 0.22, 14, 8), 0xc8243a, A(M(0, 0.05, 0, 0, 0, 0, 1.5, 0.14, 0.9)), { shade: 0.8 }); near.add(lump(0.38, r, 0.2, 12, 7), 0xe8eef6, A(M(-0.95, 0.06, 0.05, 0, 0, 0, 1.1, 0.16, 1)), { shade: 0.85 }); near.add(sph(0.3, 12, 7), 0xe7a888, A(M(-0.9, 0.08, 0.05, 0, 0, 0, 1, 0.25, 1)));
    for (const q of [-1, 1]) { near.add(sph(0.06, 8, 6), 0x15161c, A(M(-0.88 + q * 0.03, 0.16, 0.05 + q * 0.12, 0, 0, 0, 1, 0.4, 1))); near.add(rbox(0.1, 0.02, 0.02, 0.005), 0x15161c, A(M(-0.78, 0.165, 0.05 + q * 0.12, 0, q * 0.3))); near.add(lump(0.22, r, 0.2, 9, 6), 0x15161c, A(M(0.75, 0.04, q * 0.35, 0, 0, 0, 1.3, 0.3, 0.8))); }
    near.add(sph(0.08, 8, 6), 0xd85a4a, A(M(-0.97, 0.15, 0.05, 0, 0, 0, 1, 0.6, 1))); near.add(lump(0.3, r, 0.25, 10, 6), 0xc8243a, A(M(-1.45, 0.05, 0.2, 0, 0, 0, 1.4, 0.18, 0.7))); near.add(sph(0.09, 8, 6), 0xe8eef6, A(M(-1.8, 0.05, 0.3)));
    cast.add(cyl(0.14, 0.14, 0.22, 12).rotateZ(Math.PI / 2), 0x24262e, A(M(0.95, 0.14, -0.35))); cable(near, [[-4.8, 0.06, -1.95], [-4.0, 0.02, -2.2], [-3.4, 0.02, -2.3]], 0.012, 0x15161c); shade.add(-5.9, -1.55, 2.6, 1.3, 0.35); }
  // kiddie pool full of melt water, a duck and somebody's nose
  { const x = 4.45, z = -1.7; cast.add(lathe([[0.62, 0], [0.66, 0.02], [0.68, 0.2], [0.64, 0.24], [0.6, 0.22], [0.6, 0.02]], 24), 0x3a9ad8, M(x, 0, z), { shade: 0.7 }); for (let i = 0; i < 6; i++) near.add(rbox(0.06, 0.2, 0.02, 0.01), 0xffe14a, M(x + Math.cos(i * 1.05) * 0.665, 0.11, z + Math.sin(i * 1.05) * 0.665, 0, -i * 1.05 + Math.PI / 2));
    water.add(new THREE.CircleGeometry(0.61, 24).rotateX(-Math.PI / 2), null, M(x, 0.17, z)); cast.add(sph(0.08, 10, 7), 0xffd23a, M(x + 0.15, 0.22, z + 0.1, 0, 0, 0, 1.2, 0.8, 1)); cast.add(sph(0.055, 9, 6), 0xffd23a, M(x + 0.22, 0.29, z + 0.12)); near.add(new THREE.ConeGeometry(0.025, 0.06, 6).rotateZ(-Math.PI / 2), 0xff7a1a, M(x + 0.29, 0.285, z + 0.12)); near.add(sph(0.012, 5, 4), 0x15161c, M(x + 0.25, 0.31, z + 0.16));
    near.add(new THREE.ConeGeometry(0.03, 0.18, 7).rotateZ(Math.PI / 2), 0xff7a1e, M(x - 0.2, 0.18, z - 0.05, 0, 0.5)); signpost(sPool, x - 0.05, 0.55, z - 0.62, 0.48, { legs: 1, rz: 0.05, frame: 0xd8d8d8 }); shade.add(x, z, 1.6, 1.4, 0.5); }
  // gnomes: one buried, one on holiday, one with a shovel and a sign
  const gnome = (x: number, z: number, s: number, coat: number, hat: number, ry = 0, sun = false) => { const m = M(x, 0.02, z, 0, ry, 0, s); cast.add(lathe([[0.2, 0], [0.22, 0.16], [0.17, 0.34], [0.08, 0.42]], 12), coat, m, { shade: 0.6 }); cast.add(sph(0.13, 10, 7), 0xe0a080, m.clone().multiply(M(0, 0.47, 0.02))); cast.add(new THREE.ConeGeometry(0.16, 0.42, 11), hat, m.clone().multiply(M(0, 0.72, 0, -0.12))); near.add(new THREE.ConeGeometry(0.13, 0.28, 9).rotateX(Math.PI), 0xf2f2ee, m.clone().multiply(M(0, 0.34, 0.11, 0.2))); near.add(sph(0.04, 7, 5), 0xd86a4a, m.clone().multiply(M(0, 0.47, 0.16))); if (sun) for (const q of [-1, 1]) near.add(rbox(0.09, 0.05, 0.02, 0.01), 0x15161c, m.clone().multiply(M(q * 0.055, 0.51, 0.13))); shade.add(x, z, 0.7 * s, 0.6 * s, 0.5); return m; };
  gnome(-2.95, -1.95, 1, 0x2f7ac0, 0xc8323c); heaps.add(heap(0.36, 0.48, r, 0.2, 12, 5), dirty(0.15), M(-2.95, 0, -1.92)); // only the hat looks out
  { const m = gnome(3.55, -1.25, 0.95, 0x7a3fb0, 0xd8323c, -0.4, true); for (const [a, b] of [[0, 0], [0.5, 0.25]]) cast.add(rbox(0.6, 0.03, 0.4, 0.01), 0x2a8ad8, m.clone().multiply(M(0, 0.1 + b * 0.3, -0.1 - a * 0.25, -0.4 - a * 1.6))); for (let i = 0; i < 4; i++) near.add(rbox(0.62, 0.004, 0.06, 0.002), 0xf2f2ee, m.clone().multiply(M(0, 0.12, -0.02 - i * 0.12, -0.4))); }
  { const m = gnome(6.75, -1.45, 1.05, 0x3a8a4a, 0xe0a020, -0.3); cast.add(cyl(0.02, 0.02, 1.0, 6), 0x9a6a3a, m.clone().multiply(M(0.3, 0.5, 0.05, 0, 0, -0.2))); cast.add(rbox(0.3, 0.34, 0.03, 0.01), 0xff6a24, m.clone().multiply(M(0.38, 0.06, 0.06, 0.1, 0, -0.2))); signpost(sShovel, 7.35, 0.62, -1.6, 0.56, { legs: 1, ry: -0.35, rz: 0.06, frame: 0x7a5a32 }); }
  gnome(-6.6, -1.05, 0.8, 0xd04040, 0x2f7ac0, 0.4); signpost(sKeep, -7.15, 0.5, -1.35, 0.42, { legs: 1, ry: 0.3, rz: -0.12, frame: 0xe8f0e0 });
  // spring is coming through: daffodils and crocuses along the fence
  for (let i = 0; i < 34; i++) { const x = -7.2 + r() * 14.4, z = -2.25 + r() * 0.35; if (Math.abs(x - 0.67) < 0.9) continue; const h = 0.12 + r() * 0.14, c = pick(r, [0xffd23a, 0xffe46a, 0xb07ae8, 0xf2f2ee]); near.add(cyl(0.006, 0.008, h, 4), 0x4a8a2a, M(x, h / 2, z)); near.add(new THREE.ConeGeometry(0.035, 0.06, 6).rotateX(Math.PI), c, M(x, h + 0.02, z + 0.01, -0.4), { glow: 0 }); near.add(new THREE.ConeGeometry(0.02, 0.18, 4), 0x3a7a2a, M(x + 0.03, 0.09, z, 0, 0, 0.2)); }
  // the egg tree: a bare bush, thirty plastic eggs and the fairy lights that nobody took down
  { const x = 5.9, z = -1.95; bare(cast, x, z, 1.9, r, 0x5a4a3a); cast.add(cyl(0.3, 0.24, 0.3, 12), 0x8a5a3a, M(x, 0.15, z), { shade: 0.6 }); shade.add(x, z, 1.4, 1, 0.5);
    for (let i = 0; i < 30; i++) { const a = r() * 6.28, h = 0.7 + r() * 1.05, R = 0.12 + (h - 0.6) * 0.42 * r(), px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R * 0.6; near.add(cyl(0.003, 0.003, 0.08, 3), 0xeeeeee, M(px, h + 0.04, pz)); cast.add(egg(0.085), EGG[i % 6], M(px, h - 0.13, pz, 0, 0, (r() - 0.5) * 0.3), { shade: 0.75 }); }
    for (let i = 0; i < 26; i++) { const t = i / 26, a = t * 14, R = 0.15 + t * 0.4; bulbs.add(x + Math.cos(a) * R, 0.55 + t * 1.2, z + Math.sin(a) * R * 0.6 + 0.05, pick(r, PARTY), 0.1, BULB.twinkle, r(), 1.1); } }

  // ---------------------------------------------------------------------------------------- left end: the car, the tree on its roof, the lamp, the trees that nobody collects
  { const m = M(-9.75, 0, -0.35, 0, 0.16, 0), car = 0x8a3a3c, at2 = (q: THREE.Matrix4) => m.clone().multiply(q);
    cast.add(extrude([[-2.2, 0.35], [2.15, 0.35], [2.25, 0.75], [1.95, 1.02], [1.25, 1.14], [0.72, 1.78], [-1.95, 1.84], [-2.2, 1.2]], 1.75, 0.07), car, m, { shade: 0.55 }); for (const x of [-1.4, 1.4]) { cast.add(cyl(0.36, 0.36, 0.26, 16).rotateX(Math.PI / 2), 0x15161c, at2(M(x, 0.36, 0.84))); near.add(cyl(0.19, 0.19, 0.04, 10).rotateX(Math.PI / 2), 0xa8acb8, at2(M(x, 0.36, 0.985))); }
    for (const [x, w] of [[-1.35, 0.86], [-0.35, 0.86]]) near.add(rbox(w, 0.5, 0.03, 0.04), 0x3a4656, at2(M(x, 1.42, 0.945))); near.add(extrude([[0.2, 1.2], [1.05, 1.2], [0.66, 1.66], [0.2, 1.67]], 0.03, 0.01), 0x3a4656, at2(M(0, 0, 0.945)));
    near.add(rbox(0.03, 0.2, 0.34, 0.02), 0xfff0c8, at2(M(2.24, 0.82, 0.58))); near.add(rbox(4.5, 0.12, 0.05, 0.03), 0x2a2c34, at2(M(0, 0.46, 0.95))); near.add(rbox(4.3, 0.5, 0.02, 0.04), 0x6a5a44, at2(M(-0.1, 0.62, 0.95)), { shade: 0.5 }); sign.add(at.quad(sWash, 1.35), 0xffffff, at2(M(-0.95, 0.87, 0.967, 0, 0, 0.03)));
    caps.add(pillow(1.2, 1.4, 0.1, r, 0.02), SNOW, at2(M(-1.4, 1.86, 0))); for (const q of [-0.7, 0.4]) near.add(rbox(0.06, 0.02, 1.85, 0.008), 0x1c1c24, at2(M(q, 1.94, 0)));
    const T = at2(M(0.35, 2.1, 0, 0, 0, Math.PI / 2 - 0.08)); deadTree(cast, T, 2.6); shade.add(-9.6, -0.3, 5, 2.6, 0.75, 0.16); }
  { const x = -7.45, z = -3.15; cast.add(post(0.045, 0.07, 3.1, 8), 0x3a3e48, M(x, 0, z)); near.add(tube([[x, 3.05, z], [x + 0.05, 3.3, z + 0.05], [x + 0.35, 3.4, z + 0.15]], 0.035, 8, 6), 0x3a3e48); near.add(cyl(0.1, 0.22, 0.14, 12), 0x3a3e48, M(x + 0.4, 3.34, z + 0.17));
    sign.add(at.quad(sTrees, 0.92), 0xffffff, M(x, 1.75, z + 0.08, 0, 0.12)); cast.add(rbox(0.96, 0.82, 0.03, 0.01), 0xd8dcd4, M(x, 1.75, z + 0.05, 0, 0.12)); for (const y of [1.45, 2.05]) near.add(rbox(0.12, 0.03, 0.1, 0.005), 0x8a8e98, M(x, y, z + 0.02));
    for (let i = 0; i < 7; i++) { const a = (r() - 0.5) * 0.7 + (i % 2 ? Math.PI : 0); deadTree(cast, M(x + 0.6 + (r() - 0.5) * 2.2, 0.12 + (i % 3) * 0.2, z - 0.05 + (r() - 0.5) * 0.6, (r() - 0.5) * 0.3, a, Math.PI / 2 - 0.15), 1.4 + r() * 0.8); } shade.add(x + 0.6, z, 3.2, 1.4, 0.6); }
  function deadTree(b: Batch, m: THREE.Matrix4, h: number): void {
    b.add(post(h * 0.03, h * 0.045, h * 0.3, 6), 0x6a4a30, m.clone().multiply(M(0, -h * 0.08, 0)));
    for (let i = 0; i < 4; i++) { const t = i / 4, R = h * (0.26 - 0.18 * t); b.add(new THREE.ConeGeometry(R, h * 0.34, 7, 1, true), mixHex(0x8a6a3a, 0x4a6a3a, r() * 0.4), m.clone().multiply(M(0, h * (0.28 + 0.2 * t), 0, 0, r() * 3)), { shade: 0.6 }); }
    b.add(tube([[-h * 0.2, h * 0.3, h * 0.05], [0, h * 0.42, h * 0.2], [h * 0.15, h * 0.55, h * 0.05]], 0.012, 6, 3), 0xd8dce8, m); if (r() < 0.6) b.add(sph(0.05, 8, 6), pick(r, [0xd8323c, 0xffc93c, 0x3a8ad8]), m.clone().multiply(M(h * 0.12, h * 0.35, h * 0.16)));
  }

  // ---------------------------------------------------------------------------------------- right end: the neighbour and his leaf blower
  const nb = new Batch(), nbr = new THREE.Group(); nbr.position.set(8.2, ground(8.2, -1.3), -1.3); nbr.rotation.y = 0.4;
  snowFolk(nb, 0, 0, 0, 0.92, r, { hat: 'muffs', hatColor: 0xffb020, robe: 0xe8f040, trim: 0xd0d8e0, snow: 0xdfe5ee, mood: 'happy', hold: 'none' });
  nb.add(rbox(0.36, 0.26, 0.22, 0.05), 0xff7a1e, M(-0.05, 0.62, 0.32), { shade: 0.7 }); nb.add(cyl(0.06, 0.06, 0.24, 10).rotateZ(Math.PI / 2), 0x2a2c34, M(0.06, 0.62, 0.32)); nb.add(tube([[-0.2, 0.6, 0.35], [-0.5, 0.48, 0.42], [-0.9, 0.22, 0.5]], 0.05, 8, 8), 0xff7a1e); nb.add(cyl(0.06, 0.055, 0.08, 10).rotateZ(-Math.PI / 2 + 0.55), 0x2a2c34, M(-0.92, 0.21, 0.5));
  const blow = new Puffs(noise, false, 17); blow.add(-0.95, 0.2, 0.5, { n: 30, vel: [-2.4, -0.3, 0.2], size: [0.1, 1.1], life: 1.1, color: 0xc4c2b8, alpha: 0.62, spread: 0.06 }); blow.add(-0.95, 0.2, 0.5, { n: 14, vel: [-2.0, 0.25, 0.3], size: [0.04, 0.16], life: 1.3, color: 0x6a5a3a, alpha: 0.95, spread: 0.1 });
  shade.add(8.2, -1.3, 1, 0.8, 0.55);

  // ---------------------------------------------------------------------------------------- houses
  const D = -2.4, SIDING = [0xa8d4c0, 0xe8b4bc, 0xecd8a0, 0xa8c0e0];
  const snowRoof: [number, number][] = [[-0.6, 2.4], [-0.68, 2.55], [-0.52, 2.78], [0.5, 3.36], [2.2, 4.5], [2.5, 4.56], [4.6, 3.25], [5.5, 2.6], [5.4, 2.42], [2.4, 4.22], [-0.45, 2.44]], chevron: [number, number][] = [[-1.72, 1.92], [-1.78, 2.08], [-1.58, 2.34], [-0.12, 3.66], [0.12, 3.66], [1.58, 2.34], [1.78, 2.08], [1.72, 1.92], [1.6, 1.9], [0, 3.32], [-1.6, 1.9]];
  HOUSES.forEach((hx, i) => {
    const H = M(hx, 0.1, HZ, 0, 0, 0, S), A = (q: THREE.Matrix4) => H.clone().multiply(q), wall = SIDING[i], trim = 0xf2f0ea, side = M(0, 0, 0, 0, Math.PI / 2);
    far.add(extrude([[0, 0], [0, 2.5], [2.4, 4.15], [4.9, 2.5], [4.9, 0]], 5.5, 0), wall, A(side)); for (let k = 0; k < 9; k++) far.add(rbox(5.54, 0.25, 0.07, 0.02), mixHex(wall, k % 2 ? 0x606878 : 0xffffff, 0.12), A(M(0, 0.2 + k * 0.27, 0.03, 0.07)));
    for (const x of [-2.74, 2.74]) far.add(rbox(0.2, 2.5, 0.2, 0.03), trim, A(M(x, 1.25, 0.04))); far.add(rbox(5.7, 0.22, 0.2, 0.03), 0x6a6a70, A(M(0, 0.1, 0.05))); far.add(rbox(6.05, 0.16, 0.16, 0.04), trim, A(M(0, 2.42, 0.5))); far.add(extrude(snowRoof, 5.95, 0.07), 0x5a5c66, A(side), { shade: 0.6 });
    for (let k = 0; k < 6; k++) if (r() < 0.6) far.add(heap(0.4 + r() * 0.4, 0.12 + r() * 0.06, r, 0.25, 9, 3), 0xd8dde6, A(M(-2.6 + k * 0.95, 2.7 + r() * 0.6, -0.2 - r() * 0.6, 0.55)));
    far.add(extrude([[-1.4, 2.0], [0, 3.3], [1.4, 2.0]], 1.0, 0), mixHex(wall, 0xffffff, 0.2), A(M(-1.3, 0, 0.45))); far.add(extrude(chevron, 1.35, 0.05), 0x5a5c66, A(M(-1.3, 0, 0.5)), { shade: 0.85 }); far.add(rbox(2.95, 0.14, 0.14, 0.03), trim, A(M(-1.3, 2.0, 1.0)));
    for (const x of [-2.5, -0.1]) far.add(rbox(0.17, 1.95, 0.17, 0.03), trim, A(M(x, 1.0, 0.95))); far.add(rbox(2.9, 0.2, 1.2, 0.04), 0x8a8a90, A(M(-1.3, 0.1, 0.5))); farSign.add(at.quad(sDoor, 0.92, 1.7), 0xffffff, A(M(-1.3, 1.05, 0.1))); far.add(rbox(1.1, 1.86, 0.06, 0.02), trim, A(M(-1.3, 1.08, 0.06)));
    farSign.add(at.quad(wins[i], 1.78, 1.2), 0xffffff, A(M(1.35, 1.38, 0.13))); for (const [x, y, w, h] of [[1.35, 2.04, 2.06, 0.16], [1.35, 0.73, 2.06, 0.18], [0.4, 1.38, 0.15, 1.3], [2.3, 1.38, 0.15, 1.3]]) far.add(rbox(w, h, 0.16, 0.03), trim, A(M(x, y, 0.14))); for (const x of [0.12, 2.58]) far.add(rbox(0.32, 1.3, 0.06, 0.02), mixHex(wall, 0x303848, 0.5), A(M(x, 1.38, 0.1)));
    far.add(rbox(0.6, 1.5, 0.6, 0.05), 0x8a5a4a, A(M(1.6, 4.2, D))); far.add(rbox(0.72, 0.16, 0.72, 0.04), 0x9a6a5a, A(M(1.6, 4.95, D))); if (i !== 3) puffs.add(hx + 1.6 * S, 4.5, HZ + D * S, { n: 7, vel: [0.16, 0.36, 0], size: [0.3, 1.5], life: 6, color: 0xe8eaee, alpha: 0.35 });
    icicles(far, hx - 2.5 * S, hx + 2.5 * S, 0.1 + 2.36 * S, HZ + 0.55 * S, 0.12, r, 0xd8eef8, 0.3);
    // front lawns over there: grass, a few grey heaps
    for (let k = 0; k < 3; k++) far.add(heap(0.5 + r() * 0.5, 0.25 + r() * 0.2, r, 0.25, 10, 4), 0xc4c8d0, M(hx - 2 + r() * 4, 0, HZ + 2.2 + r() * 0.8));
  });
  const roofLine = (hx: number, y: number): P3[] => [[hx - 2.98 * S, y, HZ + 0.66 * S], [hx + 2.98 * S, y, HZ + 0.66 * S]], gable = (hx: number, e = 0): P3[] => [[hx - 3.02 * S, 0.1 + 1.98 * S, HZ + 1.3 * S], [hx - 1.3 * S, 0.1 + (3.56 + e) * S, HZ + 1.3 * S], [hx + 0.42 * S, 0.1 + 1.98 * S, HZ + 1.3 * S]];
  // A: warm white lights, an Easter garland in front of them
  { const hx = HOUSES[0]; bulbs.line(roofLine(hx, 2.22), 0.16, 0xffc878, { size: 0.2 }); bulbs.line(gable(hx), 0.16, 0xffc878, { size: 0.2 }); const gl = sagging([hx - 2.4, 2.0, HZ + 0.62], [hx + 2.4, 2.0, HZ + 0.62], 0.25, 16); for (let k = 1; k < 16; k++) far.add(egg(0.12), EGG[k % 6], M(gl[k][0], gl[k][1] - 0.16, gl[k][2] + 0.05));
    const s = M(hx + 1.5, 1.6, HZ + 2.2, 0, 0.05); farSign.add(at.quad(sEaster, 2.2), 0xffffff, s); far.add(rbox(2.3, 0.86, 0.07, 0.03), 0xffffff, M(hx + 1.5, 1.6, HZ + 2.15, 0, 0.05)); for (const q of [-0.8, 0.8]) far.add(rbox(0.08, 1.4, 0.08, 0.02), 0x5a4a3a, M(hx + 1.5 + q, 0.6, HZ + 2.12)); }
  // B: still far too much, now also for Easter
  { const hx = HOUSES[1], run = (i: number, n: number) => (i / n) * 5;
    show.line(roofLine(hx, 2.26), 0.15, PARTY, { size: 0.28, mode: BULB.chase, phase: run, power: 1.3 }); show.line(gable(hx), 0.15, PARTY, { size: 0.28, mode: BULB.chase, phase: run, power: 1.3 });
    for (const x of [-2.74, 2.74]) show.line([[hx + x * S, 0.5, HZ + 0.2], [hx + x * S, 2.1, HZ + 0.2]], 0.15, PARTY, { size: 0.25, mode: BULB.chase, phase: run });
    for (let a = 0; a <= 17; a++) for (let b = 0; b <= 4; b++) { const t = (b + 0.5 * (a % 2)) / 4.6, q = a / 17; show.add(hx + (q - 0.5) * 5.6 * S, 0.1 + (2.86 + t * 1.7) * S, HZ + (0.5 - t * 2.7) * S, (a + b) % 2 ? EGG[(a + b) % 6] : PARTY[(a + b) % 6], 0.3, BULB.chase, q * 2 + b * 0.16, 1.6); }
    far.add(rbox(3.7, 0.74, 0.07, 0.04), 0x15161c, M(hx + 1.1, 2.86, HZ + 1.22, -0.05)); const w = show.write('HO HO HO', hx + 0.85, 2.6, HZ + 1.32, 0.45, 0xff4a40, { size: 0.13, power: 1.6, px: 8 }); show.write('P', hx + 0.85 + w / 2 + 0.08, 2.6, HZ + 1.33, 0.45, 0x7af07a, { size: 0.13, power: 1.8, px: 8, mode: BULB.blink });
    const st = starPts(5, 0.62, 0.27); st.push(st[0]); show.line(st.map((p) => [hx - 1.1 + p[0], 4.2 + p[1], HZ + D * S * 0.8] as P3), 0.1, 0xffd23c, { size: 0.22, mode: BULB.blink, phase: () => 0.5 });
    // a bunny of lights hops over the porch in three pictures
    for (let f = 0; f < 3; f++) { const ox = hx - 2.55 + f * 0.62, oy = 3.0 + (f === 1 ? 0.3 : 0), k = 0.5, ring = (cx: number, cy: number, rx: number, ry: number, n: number) => Array.from({ length: n + 1 }, (_, i) => [ox + (cx + Math.cos((i / n) * 6.283) * rx) * k, oy + (cy + Math.sin((i / n) * 6.283) * ry) * k, HZ + 1.25] as P3);
      for (const l of [ring(0, 0, 0.55, 0.42, 14), ring(0.55, 0.35, 0.3, 0.27, 10), ring(0.5, 0.95, 0.07, 0.34, 6), ring(0.68, 0.92, 0.07, 0.32, 6)]) show.line(l, 0.08, 0xffd8ec, { size: 0.13, mode: BULB.frames, phase: () => f, power: 1.3 }); }
    for (const [x, c] of [[-2.4, 0xff46c0], [1.8, 0xffb03c]]) halo.add(hx + x, 2.6, HZ + 1.8, 4, 3, c, 0.12); }
  // C: one bulb, one sign, still the same
  { const hx = HOUSES[2]; farSign.add(at.quad(sSame, 2.5), 0xffffff, M(hx + 0.35, 2.95, HZ + 1.0, -0.1, 0, -0.035)); far.add(rbox(2.54, 1.08, 0.05, 0.01), 0x6a4a2a, M(hx + 0.35, 2.95, HZ + 0.95, -0.1, 0, -0.035)); for (const x of [-0.8, 0.9]) far.add(rbox(0.07, 1.2, 0.07, 0.02), 0x6a4a3a, M(hx + 0.35 + x, 2.5, HZ + 0.9, -0.2));
    cable(far, [[hx + 1.95, 3.1, HZ + 0.6], [hx + 1.75, 3.75, HZ + 1.0], [hx + 1.3, 3.72, HZ + 1.35]], 0.018); bulbs.add(hx + 1.3, 3.62, HZ + 1.4, 0xffdf9a, 0.36, BULB.broken, 0.3, 1.5); far.add(egg(0.3), 0xff8ec0, M(hx - 1.6, 0.1, HZ + 2.3)); }
  // D: still for sale
  { const hx = HOUSES[3]; farSign.add(at.quad(sSale, 1.12), 0xffffff, M(hx - 1.55, 1.55, HZ + 2.3, 0, -0.08)); far.add(rbox(1.18, 1.42, 0.06, 0.02), 0xf2f0ea, M(hx - 1.55, 1.55, HZ + 2.25, 0, -0.08)); far.add(rbox(0.1, 2.3, 0.1, 0.02), 0xf2f0ea, M(hx - 2.25, 1.15, HZ + 2.22)); }
  cable(far, sagging([HOUSES[0] + 2.6, 2.3, HZ], [HOUSES[1] - 2.6, 2.25, HZ], 0.35), 0.014); bulbs.line(sagging([HOUSES[0] + 2.6, 2.26, HZ + 0.1], [HOUSES[1] - 2.6, 2.2, HZ + 0.1], 0.35), 0.2, PARTY, { size: 0.14, mode: BULB.twinkle });
  // behind: bare trees, firs, a second row of roofs
  for (const [x, z, h] of [[-5.8, -11.9, 5.2], [0.6, -12.2, 4.6], [6.8, -11.8, 5.6], [-12.4, -11.4, 5], [13.3, -11.2, 5.4]]) bare(far, x, z, h, r, 0x4a4440);
  for (let i = 0; i < 18; i++) { const x = -19 + i * 2.2 + r() * 0.9, z = -15.5 - r() * 6; if (r() < 0.5) fir(far, x, z, 3.4 + r() * 2.6, 0x3a5a4a, r, 4); else bare(far, x, z, 4 + r() * 2, r, 0x5a5450); }
  for (let i = 0; i < 9; i++) { const x = -22 + i * 5.4 + r(), z = -27 - r() * 4; far.add(rbox(4.4, 3, 3, 0.02), pick(r, [0xb8c4c8, 0xd0c0b0, 0xc8ccb8]), M(x, 1.5, z)); far.add(extrude([[-2.6, 2.9], [0, 4.9], [2.6, 2.9], [2.5, 2.6], [-2.5, 2.6]], 3.2, 0.05), 0x6a6c74, M(x, 0, z)); }

  // ---------------------------------------------------------------------------------------- the big inflatable Easter bunny (gives up on a knock-out)
  const bb = new Batch(), BX = -5.0, BZ = -5.3; {
    const fur = 0xf2eef0, pink = 0xff9ac0; bb.add(lathe([[0.55, 0], [0.95, 0.3], [1.05, 0.8], [0.95, 1.3], [0.65, 1.7], [0.3, 1.86]], 20), fur, M(0, 0, 0), { shade: 0.75 }); bb.add(lathe([[0.4, 0.2], [0.62, 0.6], [0.62, 1.05], [0.42, 1.4]], 16), 0xffe8f2, M(0, 0, 0.38, 0, 0, 0, 1, 1, 0.75));
    bb.add(sph(0.62, 18, 12), fur, M(0, 2.25, 0.05)); for (const q of [-1, 1]) { bb.add(sph(0.2, 12, 10), fur, M(q * 0.24, 3.05, 0, 0, 0, -q * 0.15, 0.75, 2.6, 0.55)); bb.add(sph(0.12, 10, 8), pink, M(q * 0.24, 3.05, 0.08, 0, 0, -q * 0.15, 0.6, 2.2, 0.3)); bb.add(sph(0.1, 10, 8), 0x15161c, M(q * 0.2, 2.38, 0.55)); bb.add(sph(0.035, 6, 5), 0xffffff, M(q * 0.2 + 0.03, 2.42, 0.64), { glow: 1 }); bb.add(sph(0.26, 12, 9), fur, M(q * 0.9, 1.15, 0.25, 0, 0, q * 0.4, 0.7, 1.2, 0.7)); bb.add(sph(0.3, 12, 9), fur, M(q * 0.5, 0.18, 0.55, 0, 0, 0, 1, 0.55, 1.3)); }
    bb.add(sph(0.12, 10, 8), pink, M(0, 2.18, 0.64)); for (const q of [-1, 1]) for (const k of [-1, 1]) bb.add(cyl(0.008, 0.008, 0.45, 4).rotateZ(Math.PI / 2 + k * 0.15), 0x5a5a60, M(q * 0.28, 2.14 + k * 0.03, 0.6)); bb.add(rbox(0.16, 0.13, 0.04, 0.02), 0xffffff, M(0, 1.98, 0.6));
    bb.add(lathe([[0.1, 0], [0.4, 0.05], [0.45, 0.35], [0.42, 0.36]], 14), 0xc89a5a, M(0, 0.9, 0.85, 0.3)); for (let i = 0; i < 5; i++) bb.add(egg(0.16), EGG[i], M(-0.25 + i * 0.12, 1.1, 0.85 + (i % 2) * 0.1, 0.3)); bb.add(tube([[-0.4, 1.25, 0.8], [0, 1.65, 0.95], [0.4, 1.25, 0.8]], 0.03, 10, 5), 0xc89a5a);
    for (const q of [-1, 1]) bb.add(new THREE.ConeGeometry(0.16, 0.34, 8).rotateZ(q * Math.PI / 2), 0xff5a9a, M(q * 0.17, 1.8, 0.56, 0, 0, 0, 1, 1, 0.5)); bb.add(sph(0.08, 8, 6), 0xff5a9a, M(0, 1.8, 0.6));
  }
  const bunny = bb.lit(litMat({ noise, noiseScale: 0.8, noiseAmount: 0.12, rim: 0xffffff, rimPower: 0.25, rough: 0.45, env: 0.5 }), 'both'); bunny.position.set(BX, 0.05, BZ); bunny.rotation.y = 0.15; shade.add(BX, BZ, 2.6, 1.8, 0.6);
  near.add(cyl(0.9, 1.0, 0.1, 16), 0x2a2c34, M(BX, 0.05, BZ)); for (const q of [-1, 1]) cable(far, [[BX + q * 0.9, 1.6, BZ], [BX + q * 1.7, 0, BZ + 0.4]], 0.012, 0x8a8e98);

  // ---------------------------------------------------------------------------------------- neighbours at the fence
  const folk = (x: number, dz: number, s: number, o: FigOpts) => { const z = -3.2 + dz, y = ground(x, z) - 0.02; snowFolk(crowd, x, y, z, s, r, { snow: 0xdfe5ee, ...o }); shade.add(x, z, 0.9 * s, 0.7 * s, 0.5, 0, y + 0.1); if (o.hold === 'phone' || o.hold === 'phoneUp') spots.push([x, y + (o.hold === 'phone' ? 1.3 : 1.7) * s, z + 0.5]); };
  folk(-6.1, 0.12, 0.6, { hat: 'bobble', hatColor: 0xffb020, scarf: 0x2fa8d8, hold: 'cheer' }); folk(-4.45, -0.05, 0.92, { hat: 'cap', hatColor: 0x2f6ab0, robe: 0x5a7a9a, hold: 'sign', mood: 'angry', sign: (m, o) => { sign.add(at.quad(sWinter, 0.66), 0xffffff, m.clone().multiply(M(0, 0, 0.016)), o); sign.add(rbox(0.68, 0.46, 0.02, 0.006), 0x9a8a70, m, o); } });
  folk(-3.4, 0.06, 0.82, { hat: 'bucket', hatColor: 0xffd23a, robe: 0xffd23a, hold: 'phone' }); folk(-2.6, -0.1, 0.9, { hat: 'none', scarf: 0xc83a5a, hold: 'mug', mood: 'wow' }); folk(-1.5, 0.05, 0.64, { hat: 'beanie', hatColor: 0x8a4ad0, hold: 'phoneUp' });
  folk(2.35, 0.02, 0.84, { hat: 'muffs', hatColor: 0xff5a8a, scarf: 0x7a4ad0, hold: 'phone' }); folk(3.3, -0.08, 0.92, { hat: 'curlers', hatColor: 0x6ae0ff, robe: 0xe88ab8, hold: 'mug', trim: 0xffc93c }); folk(4.15, 0.1, 0.6, { hat: 'bobble', hatColor: 0x35c070, hold: 'cheer' }); folk(5.0, -0.02, 0.9, { hat: 'top', hatColor: 0x1c1c30, scarf: 0xd8323c, hold: 'phoneUp' }); folk(5.9, 0.05, 0.78, { hat: 'bucket', hatColor: 0xffd23a, robe: 0xffd23a, hold: 'none', mood: 'wow' });
  for (const p of [[-7.6, 1.7, 0], [0.4, 2.1, -6], [7.4, 1.9, 0]] as P3[]) spots.push([p[0], p[1], -3 + p[2]]);

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots, 0xfff8ee), thaw = new Thaw(noise), surf = { noise, noiseScale: 0.7, noiseAmount: 0.38 }, add = (...o: THREE.Object3D[]) => { group.add(...o); };
  far.bake([], [0xb4bccc, 0.6], [0xe8ecf4, 0.5], 0.35, [[-0.35, 0.8, 0.45, 0xfff2e0, 0.42]]); farSign.bake([], [0xffffff, 0.92]);
  const floorMat = litMat({ noise, noiseScale: 0.45, noiseAmount: 0.42, bump: [0.6, 1.6], rough: 0.92, env: 0.25 }), lit = litMat({ ...surf, rim: 0xe8f0ff, rimPower: 0.18, shake: life.shake, env: 0.3 }), snowMat = litMat({ noise, noiseScale: 1.2, noiseAmount: 0.15, rough: 0.8, env: 0.3, rim: 0xffffff, rimPower: 0.15 }), heapMat = litMat({ noise, noiseScale: 0.9, noiseAmount: 0.3, rough: 0.85, env: 0.25 });
  thaw.floor(floorMat, { mode: 'cover', snow: 0xc8ced8, slush: 0x9a9c9c, water: 0x3a4450, sky: 0xc8d0dc, box: [-7.2, 7.6, -1.9, 2.4], scale: 0.3 }); thaw.caps(snowMat, 0xa8acb2); thaw.heaps(heapMat);
  const nbMesh = nb.lit(litMat({ ...surf, noiseAmount: 0.2, rim: 0xffffff, rimPower: 0.2, env: 0.25 }), 'both'); nbr.add(nbMesh, blow.build());
  add(lawn.lit(floorMat), near.lit(lit, 'receive'), cast.lit(lit, 'both'), caps.lit(snowMat, 'both'), heaps.lit(heapMat, 'both'), sign.lit(litMat({ map: at.tex, rough: 0.75, shake: life.shake, env: 0.15, alphaTest: 0.4, noise, noiseAmount: 0.1, crowd: life.crowd })), bunny, nbr);
  add(far.unlit(unlitMat({ ...surf, noiseScale: 0.4, noiseAmount: 0.3 })), farSign.unlit(unlitMat({ map: at.tex })), crowd.lit(litMat({ ...surf, noiseAmount: 0.2, crowd: life.crowd, rim: 0xffffff, rimPower: 0.22, rimNarrow: 2.6, rough: 0.6, env: 0.3 }), 'none'));
  const wet = water.unlit(new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, n: { value: noise }, k: thaw.u }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    vertexShader: 'varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec3 w; uniform float t, k; uniform sampler2D n; void main() { float a = texture2D(n, vec2(w.x * 0.15 - t * 0.12, w.z * 0.9)).g, b = texture2D(n, vec2(w.x * 0.5 - t * 0.35, w.z * 2.0)).r; vec3 V = normalize(cameraPosition - w); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0); vec3 c = mix(vec3(0.16, 0.19, 0.22), vec3(0.78, 0.82, 0.88), fr * 0.8 + 0.25 * smoothstep(0.55, 0.8, b)); gl_FragColor = vec4(c, (0.72 + 0.2 * a) * (0.75 + 0.25 * k)); }' }));
  wet.renderOrder = 0.4; add(wet);
  add(shade.build(0x1a1e28), bulbs.build(), show.build(), halo.mesh, puffs.build(), life.flash);
  // drops from roofs and icicles, a little drizzle
  const drips = new Motes({ count: 140, min: [-14, 0.2, HZ + 0.4], max: [14, 2.2, HZ + 0.7], vel: [0, -2.6, 0], size: 0.03, color: 0xe8f0ff, additive: false, alpha: 0.7, seed: 5, stretch: 3 }), rain = new Weather('drizzle', { strength: 0.45 }); add(drips.mesh, rain.group);
  const sky = new Sky({ noise, top: 0x7c889c, mid: 0xa8b2c2, low: 0xd4d8de, span: 0.36, moon: { az: -0.35, el: 0.3, r: 0.07, color: 0xfff6e2, power: 1.05, halo: 0.35 }, clouds: { lit: 0xe4e8ee, dark: 0x8a94a6, cover: 0.3, scale: 1.25, speed: 0.003 } }); add(sky.mesh);
  const bill = (() => { const [c, g2] = canvas(256, 72), t = tex(c); return { c, g: g2, t }; })(); let euro = 41883.12, shown = 0;
  const paintBill = () => { const b = bill.g; b.fillStyle = '#0a0508'; b.fillRect(0, 0, 256, 72); text(b, 'ELECTRICITY BILL', 128, 14, 240, 20, { color: '#ffb84a', font: BODY }); text(b, euro.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 128, 48, 240, 44, { color: '#ff4a2a' }); bill.t.needsUpdate = true; }; paintBill();
  const billMesh = new Batch().add(new THREE.PlaneGeometry(2.0, 0.56), 0xffffff, M(), { glow: 1.5 }).unlit(unlitMat({ map: bill.t })); billMesh.position.set(HOUSES[1] + 1.15, 2.02, HZ + 0.75); add(billMesh);

  // ---------------------------------------------------------------------------------------- real lights: overcast noon
  const key = keyLight(group, 0xfff4e6, 2.3, -3.8, 8, 6.5), hemi = new THREE.HemisphereLight(0xd4def0, 0x6a6a58, 1.35); add(hemi);
  let flat = 0, turn = 0;
  return {
    group, key, fog: { color: 0xbfc6d0, near: 13, far: 64 }, background: new THREE.Color(0xbfc6d0), rim: 0xe6eeff,
    grade: { exposure: 1.02, saturation: 1.08, shadows: 0xeaeefa, highlights: 0xfffaf2, bloom: 0.85 },
    update(dt, time) {
      const fx = key.target.position.x; life.update(dt, time, fx); thaw.update(time);
      bulbs.update(time, life.boost); show.update(time, life.boost); show.u.uSpeed.value = 1 + life.cheer * 1.2; puffs.update(time); blow.update(time); drips.update(time); rain.update(time); sky.update(time); halo.update(time); (wet.material as THREE.ShaderMaterial).uniforms.t.value = time;
      // the bunny loses its air on a knock-out and gets it back slowly
      flat = life.ko > 0.3 ? Math.min(1, flat + dt * 1.6) : Math.max(0, flat - dt * 0.35); const f = flat * flat * (3 - 2 * flat), wob = Math.sin(time * 1.3) * 0.015 + life.cheer * 0.02 * Math.sin(time * 9);
      bunny.scale.set(1 + f * 0.35 + wob, Math.max(0.12, 1 - f * 0.86) * (1 + wob * 0.5), 1 + f * 0.3); bunny.rotation.z = f * 0.35 + wob; bunny.rotation.x = f * 0.5;
      // the neighbour sweeps, and turns to the fight when something happens
      turn += ((life.local > 0.3 || life.ko > 0 ? 1 : 0) - turn) * Math.min(1, dt * 2); nbr.rotation.y = (0.4 + Math.sin(time * 0.8) * 0.3) * (1 - turn) + turn * Math.atan2(1.3, 8.2 - fx);
      blow.u.uGain.value = 1 + turn * 0.8;
      euro += dt * (3.7 + life.boost * 160); if (time - shown > 0.12 || time < shown) { shown = time; paintBill(); }
    },
    react(e, x) { life.react(e, x); if (e === 'heavy' || e === 'ko' || e === 'super') euro += 100; },
    setThaw(v) { thaw.set(v); },
    dispose() { disposeAll(group, [noise, at.tex, bill.t, key.shadow.map ?? key]); },
  };
}
