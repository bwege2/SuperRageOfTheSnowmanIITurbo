// Ski Resort, Snow Not Included: a sunny day in March at the valley station. The mountain is brown and green, the cows are
// back, the lift runs empty, and the snow cannons keep one white strip alive: just long enough for a fight and for the webcam.
// setThaw() lets the strip go the way of the rest of the mountain.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import { Atlas, BODY, Batch, Glows, HAND, M, Motes, canvas, cyl, disposeAll, extrude, grime, keyLight, lathe, litMat, post, rbox, sph, tex, text, textBlock, tube, unlitMat, type Slot } from './common-b.ts';
import { BULB, Bulbs, Contacts, Life, Puffs, Sky, cable, fir, floor, heap, lump, mixHex, noiseTex, pick, rng, sagging, snowFolk, type FigOpts, type P3, type P4 } from './kit.ts';
import { Thaw } from './thaw.ts';

const PARTY = [0xff3848, 0xffc22e, 0x35f06a, 0x3f7bff, 0xff4fd2, 0x44e6ff], SUITS = [0xe8323c, 0x2f7ad8, 0xffc21e, 0x22b07a, 0xff5aa8, 0x7a4ad8, 0xff8a1e];
/** where the white ribbon of artificial snow runs up the mountain */
const ribbon = (d: number) => 1.2 + 3.6 * Math.sin(d * 0.11) + 1.4 * Math.sin(d * 0.27 + 1);

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(53), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.7): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const sPrice = board(420, 330, '#14306a', (w, h) => {
    g.fillStyle = '#ffd21e'; g.fillRect(0, 0, w, 60); text(g, 'DAY PASS', w / 2, 32, w - 40, 46, { color: '#14306a' });
    const rows: [string, string, string?][] = [['ADULT', '89.00'], ['CHILD', '79.00'], ['SNOW', '+ 40.00', '#7ad8ff'], ['LIFT UP', '12.00'], ['LIFT DOWN', '49.00', '#ff8a5a'], ['LOOK AT SNOW', '4.00 / min']];
    rows.forEach(([a, b, c], i) => { const y = 88 + i * 37; text(g, a, 26, y, 210, 27, { color: c ?? '#ffffff', align: 'left' }); text(g, b, w - 26, y, 170, 27, { color: c ?? '#ffd21e', align: 'right' }); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(20, y + 17, w - 40, 2); });
    text(g, 'No refunds for lack of winter.', w / 2, h - 18, w - 40, 20, { color: '#9ab8f0', font: BODY });
  });
  const sGuarantee = board(620, 110, '#ffffff', (w, h) => { g.fillStyle = '#d8202c'; g.fillRect(0, 0, 150, h); text(g, '100 %', 75, h / 2, 136, 56, { color: '#fff' }); text(g, 'SNOW GUARANTEE*', w / 2 + 75, h * 0.42, w - 190, 60, { color: '#14306a' }); text(g, '*snow not included. the guarantee is.', w / 2 + 75, h * 0.82, w - 200, 22, { color: '#5a6a8a', font: BODY }); }, 0.5);
  const sWebcam = board(260, 150, '#f2f2ee', (w, h) => { g.fillStyle = '#14306a'; g.fillRect(0, 0, w, 40); text(g, 'LIVE WEBCAM', w / 2, 22, w - 30, 30, { color: '#fff' }); text(g, 'PLEASE STAY', w / 2, 70, w - 40, 32, { color: '#1a1a22' }); text(g, 'ON THE WHITE BIT', w / 2, 108, w - 30, 32, { color: '#d8202c' }); text(g, 'thank you for your understanding', w / 2, 136, w - 40, 16, { color: '#5a5a66', font: BODY }); });
  const sGrass = board(240, 128, '#2a8a3a', (w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'GRASS SKIING', w / 2, 44, w - 30, 40, { color: '#fff' }); text(g, 'from 14:00', w / 2, 84, w - 60, 30, { color: '#ffe14a' }); text(g, 'bring a lawn mower', w / 2, 110, w - 50, 18, { color: '#d8ffd0', font: BODY }); });
  const sClosed = board(220, 140, '#ffd21e', (w, h) => { g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'PISTE 4', w / 2, 36, w - 40, 32, { color: '#1a1a1a' }); text(g, 'CLOSED', w / 2, 76, w - 40, 44, { color: '#d8202c' }); text(g, 'reason: piste', w / 2, 114, w - 40, 24, { color: '#1a1a1a', font: HAND }); });
  const sCows = board(170, 170, '#f2b21c', (w, h) => {
    g.strokeStyle = '#1a160c'; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 4); text(g, 'COWS', 0, -26, 130, 40, { color: '#1a160c' }); text(g, 'ON PISTE', 0, 22, 130, 30, { color: '#1a160c' }); g.restore();
  });
  const sMow = board(230, 92, '#f2f2ee', (w, h) => { text(g, 'FOR RENT:', w / 2, 28, w - 30, 26, { color: '#1a1a22', font: BODY }); text(g, 'LAWN MOWING', w / 2, 62, w - 20, 40, { color: '#d8202c' }); });
  const sWater = board(300, 120, '#1c4a7a', (w, h) => { text(g, 'SNOWMAKING', w / 2, 30, w - 30, 32, { color: '#fff' }); text(g, '4,000,000 L / DAY', w / 2, 68, w - 40, 36, { color: '#7ad8ff' }); text(g, 'water kindly lent by the glacier', w / 2, 102, w - 30, 19, { color: '#c8e0ff', font: BODY }); });
  const sHeight = board(200, 120, '#6a3a1c', (w, h) => { g.strokeStyle = '#f2e2c8'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'VALLEY 1,240 m', w / 2, 34, w - 30, 28, { color: '#f2e2c8' }); text(g, 'SNOW LINE', w / 2, 66, w - 30, 24, { color: '#fff' }); text(g, '2,950 m  ↑', w / 2, 96, w - 30, 28, { color: '#7ad8ff' }); });
  const sHappy = board(300, 80, '#3a1a0c', (w, h) => { text(g, 'HAPPY HOUR', w / 2, 30, w - 30, 34, { color: '#ffd21e' }); text(g, '10:00 - 09:59', w / 2, 62, w - 60, 26, { color: '#ff8a5a' }); });
  const sBib = at.slot(120, 120, (_, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8202c'; g.fillRect(0, 0, w, 26); text(g, 'START', w / 2, 14, w - 10, 20, { color: '#fff' }); text(g, '0', w / 2, 74, w - 20, 80, { color: '#1a1a22' }); });
  const winW = at.slot(160, 120, (_, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffd890'); l.addColorStop(1, '#e8803a'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#3a1a10'; for (let i = 0; i < 4; i++) { const x = 20 + i * 38; g.beginPath(); g.arc(x, h, 22, 0, 7); g.arc(x, h - 36, 14, 0, 7); g.fill(); g.fillRect(x - 3, h - 80 - (i % 2) * 8, 6, 34); } g.fillStyle = '#5a2a14'; g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(0, h * 0.45, w, 6); });

  // ---------------------------------------------------------------------------------------- batches
  const near = new Batch(), cast = new Batch(), far = new Batch(), sign = new Batch(), farSign = new Batch(), crowd = new Batch(), mtn = new Batch(), stack = new Batch();
  const bulbs = new Bulbs(), halo = new Glows(60), shade = new Contacts(), spray = new Puffs(noise, false, 7), smoke = new Puffs(noise, false, 9), spots: P3[] = [];

  // ---------------------------------------------------------------------------------------- floor: mud and grass, the strip is painted by the thaw
  const edge = (x: number) => 1.85 + 0.22 * Math.sin(x * 0.9) + 0.12 * Math.sin(x * 2.3 + 1);
  const ground = (x: number, z: number) => { const d = Math.abs(z - 0.12) - edge(x); return -Math.min(0.14, Math.max(0, d) * 0.4) + Math.max(0, Math.abs(x) - 9) * 0.08 + (z < -4.5 ? (-4.5 - z) * 0.12 : 0); };
  const grass = new THREE.Color(0x6e8c3a), dry = new THREE.Color(0xa49a5e), mud = new THREE.Color(0x6a5034), wetMud = new THREE.Color(0x4a3a2a), tmp = new THREE.Color();
  const rows = [5.2, 4.1, 3.4, 2.8, 2.4, 2.1, 1.8, 1.5, 1.2, 0.9, 0.6, 0.3, 0, -0.3, -0.6, -0.9, -1.2, -1.45, -1.7, -1.95, -2.2, -2.45, -2.7, -3, -3.4, -3.9, -4.5, -5.2, -6.2];
  const lawn = new Batch().add(floor(-17, 17, rows, 0.25, ground, (x, z, c) => {
    const n = 0.5 + 0.3 * Math.sin(x * 1.1 + z * 1.9) * Math.cos(z * 1.4 - x * 0.5) + 0.2 * Math.sin(x * 3.3 - z * 2.7), d = Math.abs(z - 0.12) - edge(x);
    c.copy(grass).lerp(dry, Math.min(1, Math.max(0, n * 1.4 - 0.35))); c.lerp(mud, Math.min(1, Math.max(0, 1.2 - d * 0.9)) * (0.75 + 0.25 * n)); if (d < 0.5) c.lerp(wetMud, Math.min(1, (0.5 - d) * 1.6));
    const track = Math.exp(-Math.pow((x + 5.5 - (z + 4) * 0.4) / 0.25, 2)) + Math.exp(-Math.pow((x + 4.2 - (z + 4) * 0.4) / 0.25, 2)); if (z < -2 && z > -6) c.lerp(wetMud, Math.min(0.7, track * 0.7));
  }), 0xffffff);

  // ---------------------------------------------------------------------------------------- the mountain
  const hill = (x: number, z: number) => {
    const d = Math.max(0, -6 - z), v = Math.max(0, Math.abs(x - 2) - 13), far2 = Math.min(1, Math.max(0, (d - 28) / 30));
    return Math.min(d, 20) * 0.14 + Math.max(0, Math.min(d, 50) - 20) * 0.25 + Math.max(0, d - 50) * 0.12 + v * v * 0.03 + v * 0.22 + (Math.sin(x * 0.09 + 1) * 3 + Math.sin(x * 0.23) * 1.5 + 1.5) * far2 + Math.sin(x * 0.21 + d * 0.13) * Math.min(0.8, d * 0.05) - 0.15;
  };
  const mrows: number[] = []; for (let z = -5.9; z > -80; z -= z > -14 ? 0.7 : z > -40 ? 1.6 : 3) mrows.push(z);
  mtn.add(floor(-70, 70, mrows, 1.0, hill, (x, z, c) => {
    const h = hill(x, z), d = -6 - z, n = 0.5 + 0.5 * Math.sin(x * 0.5 + z * 0.37) * Math.cos(x * 0.23 - z * 0.6);
    c.copy(grass).lerp(dry, n * 0.6); if (h > 6) c.lerp(tmp.setHex(0x8a7a52), Math.min(1, (h - 6) / 4)); if (h > 9.5) c.lerp(tmp.setHex(0x7a7470), Math.min(1, (h - 9.5) / 3) * (0.6 + 0.4 * n));
    if (h > 13.2 + 1.2 * n) c.setHex(0xeef2f8).multiplyScalar(0.92 + 0.08 * n);
    const rb = Math.abs(x - ribbon(d)); if (d < 44 && rb < 1.5 - d * 0.012) c.setHex(0xf0f4f8).multiplyScalar(0.94 + 0.06 * n); else if (d < 44 && rb < 2.2) c.lerp(mud, 0.55);
    if (z < -50) c.lerp(tmp.setHex(0x9ab0c8), Math.min(0.55, (-50 - z) * 0.02));
  }), 0xffffff);
  // the water for the snow: a pond on the mountain, and the firs that are left
  { const px = -12, pz = -15, py = hill(px, pz) + 0.3; far.add(new THREE.CircleGeometry(2.6, 24).rotateX(-Math.PI / 2), 0x3a7ab8, M(px, py, pz, 0, 0, 0, 1.5, 1, 1), { glow: 0.9 }); far.add(rbox(7.6, 1.6, 0.8, 0.2), 0x8a8470, M(px, py - 0.75, pz + 2.5)); }
  for (let i = 0; i < 46; i++) { const x = -34 + r() * 68, z = -9 - r() * 34, d = -6 - z; if (Math.abs(x - ribbon(d)) < 3.5 || Math.abs(x - 13 - d * 0.22) < 3) continue; fir(far, x, z, 2.4 + r() * 2.6, mixHex(0x2a5a3a, 0x3a6a3a, r()), r, 4, hill(x, z) - 0.2); }
  // cows, who are happy about the spring and look at the fight
  const cow = (x: number, z: number, s: number, ry: number) => {
    const y = hill(x, z), m = M(x, y, z, 0, ry, 0, s), an: P4 = [x, y, z, r() + 1], put = (geo: THREE.BufferGeometry, c: number, q: THREE.Matrix4, head = 0) => crowd.add(geo, c, m.clone().multiply(q), { anim: an, head });
    put(rbox(0.62, 0.62, 1.35, 0.2), 0xf4f2ec, M(0, 0.95, 0)); for (const [a, b, c2] of [[0.32, 1.0, 0.2], [-0.32, 0.9, -0.3], [0.3, 0.85, -0.45], [-0.31, 1.05, 0.35]]) put(sph(0.2, 8, 6), 0x1c1c22, M(a, b, c2, 0, 0, 0, 0.3, 1, 1.3));
    for (const [a, b] of [[-0.2, -0.5], [0.2, -0.5], [-0.2, 0.5], [0.2, 0.5]]) put(cyl(0.08, 0.07, 0.65, 6), 0xf4f2ec, M(a, 0.33, b)); put(rbox(0.36, 0.4, 0.46, 0.12), 0xf4f2ec, M(0, 1.2, 0.82), 1); put(rbox(0.38, 0.22, 0.2, 0.08), 0xf2a8a8, M(0, 1.06, 1.07), 1);
    for (const q of [-1, 1]) { put(sph(0.05, 6, 5), 0x15161c, M(q * 0.14, 1.32, 1.04), 1); put(new THREE.ConeGeometry(0.04, 0.16, 6), 0xf2e8c8, M(q * 0.15, 1.46, 0.78, 0, 0, -q * 0.6), 1); put(rbox(0.16, 0.08, 0.04, 0.02), 0xf4f2ec, M(q * 0.26, 1.34, 0.72, 0, 0, q * 0.4), 1); }
    put(cyl(0.08, 0.11, 0.14, 8), 0xd8a82a, M(0, 0.82, 0.92), 1); put(tube([[0, 1.1, -0.68], [0, 0.8, -0.8], [0, 0.5, -0.75]], 0.025, 5, 4), 0xf4f2ec, M());
  };
  cow(-3.2, -10.5, 1.3, 0.5); cow(0.9, -12.5, 1.25, -0.3); cow(-7.5, -9.2, 1.3, 0.9); cow(6.8, -10.5, 1.3, -0.8); cow(3.4, -16, 1.2, 0.2);

  // ---------------------------------------------------------------------------------------- chairlift: valley station on the right, a line up the mountain
  const L0: P3 = [8.9, 3.3, -5.4], L1: P3 = [-14, hill(-14, -62) + 7, -62], across: P3 = [1.2, 0, -0.49];
  { const [x, y, z] = L0; cast.add(rbox(4.6, 0.35, 3.6, 0.06), 0x4a5260, M(x + 0.3, y + 1.4, z)); for (const [a, b] of [[-1.6, -1.2], [2.2, -1.2], [-1.6, 1.2], [2.2, 1.2]]) cast.add(rbox(0.3, y + 1.3, 0.3, 0.04), 0x5a626e, M(x + a, (y + 1.3) / 2, z + b), { shade: 0.6 });
    cast.add(cyl(1.15, 1.15, 0.3, 24), 0xd8202c, M(x + 0.6, y, z)); cast.add(cyl(0.4, 0.4, 0.7, 12), 0x3a3e48, M(x + 0.6, y + 0.5, z)); cast.add(extrude([[-2.6, 0], [2.6, 0], [2.0, 0.9], [-2.0, 0.9]], 4.0, 0.05), 0xd8202c, M(x + 0.3, y + 1.55, z));
    cast.add(rbox(2.2, 2.6, 2.2, 0.05), 0xe8e4da, M(x - 1.3, 1.3, z + 0.5), { shade: 0.6 }); cast.add(rbox(1.6, 0.8, 0.05, 0.02), 0x3a4656, M(x - 1.3, 1.7, z + 1.62)); far.add(rbox(4, 0.3, 0.05, 0.02), 0xd8202c, M(x - 1, 2.4, z + 1.65)); }
  const span = new THREE.Vector3(...L1).sub(new THREE.Vector3(...L0)), LEN = span.length();
  const lineAt = (s: number, side: number, out: THREE.Vector3) => { const t = s / LEN; out.set(L0[0] + span.x * t + across[0] * side, L0[1] + span.y * t - Math.sin(t * 9 * Math.PI) ** 2 * 0.35 + across[1] * side, L0[2] + span.z * t + across[2] * side); return out; };
  const tv = new THREE.Vector3();
  for (const side of [-1, 1]) { const pts: P3[] = []; for (let i = 0; i <= 60; i++) { lineAt((i / 60) * LEN, side, tv); pts.push([tv.x, tv.y, tv.z]); } cable(far, pts, 0.03, 0x2a2c34); }
  for (let i = 1; i < 9; i++) { const t = i / 9; lineAt(t * LEN, 0, tv); const gy = hill(tv.x, tv.z), h = tv.y - gy + 0.4; far.add(post(0.22, 0.32, h, 8), 0x8a92a0, M(tv.x, gy, tv.z)); far.add(rbox(3.2, 0.2, 0.3, 0.04), 0x8a92a0, M(tv.x, tv.y + 0.3, tv.z, 0, -Math.atan2(span.x, -span.z))); }
  const NCH = 26, chB = new Batch(); { chB.add(cyl(0.025, 0.025, 1.6, 5), 0x3a3e48, M(0, -0.8, 0)); chB.add(rbox(1.1, 0.08, 0.5, 0.03), 0x2f7ad8, M(0, -1.6, 0.15)); chB.add(rbox(1.1, 0.5, 0.07, 0.03), 0x2f7ad8, M(0, -1.35, -0.08)); chB.add(tube([[-0.55, -1.2, -0.05], [-0.55, -1.05, 0.5], [0.55, -1.05, 0.5], [0.55, -1.2, -0.05]], 0.02, 10, 4), 0x3a3e48); chB.add(rbox(0.5, 0.02, 0.4, 0.01), 0xd8dce4, M(0, -1.53, 0.18)); }
  const chairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2 }), chairs = new THREE.InstancedMesh(chB.lit(chairMat).geometry, chairMat, NCH); chairs.frustumCulled = false; chairs.castShadow = true;
  // a lift chair of the line comes down with a sign: the queue
  // ---------------------------------------------------------------------------------------- après-ski hut on the left
  { const x = -9.2, z = -5.4, H = M(x, 0, z), A = (q: THREE.Matrix4) => H.clone().multiply(q), wood = 0x8a5a32, dark = 0x5a3a22;
    cast.add(extrude([[-3.2, 0], [3.2, 0], [3.2, 2.9], [0, 5.0], [-3.2, 2.9]], 4.2, 0.03), wood, A(M(0, 0, 0)), { shade: 0.55 }); for (let k = 0; k < 10; k++) near.add(rbox(6.42, 0.05, 0.04, 0.01), dark, A(M(0, 0.3 + k * 0.28, 2.12)));
    cast.add(extrude([[-3.7, 2.7], [0, 5.35], [3.7, 2.7], [3.7, 2.45], [0, 5.05], [-3.7, 2.45]], 5.0, 0.04), 0x5a2a22, A(M(0, 0, 0.1))); for (const [wx, wy] of [[-1.9, 1.3], [1.9, 1.3]]) { sign.add(at.quad(winW, 1.5, 1.1), 0xffffff, A(M(wx, wy, 2.13)), { glow: 1.4 }); near.add(rbox(1.66, 1.26, 0.06, 0.02), dark, A(M(wx, wy, 2.11))); }
    near.add(rbox(1.2, 2.1, 0.06, 0.02), 0x4a2a1a, A(M(0, 1.05, 2.13))); sign.add(at.quad(sHappy, 1.6), 0xffffff, A(M(0, 2.55, 2.16)), { glow: 0.9 });
    // terrace: railing, tables, a parasol, the speakers
    for (let k = 0; k < 13; k++) near.add(rbox(0.06, 0.9, 0.06, 0.02), dark, A(M(-3 + k * 0.5, 0.45, 3.6))); near.add(rbox(6.2, 0.08, 0.1, 0.02), dark, A(M(0, 0.92, 3.6))); near.add(rbox(6.6, 0.12, 1.8, 0.02), 0x6a4a2a, A(M(0, 0.04, 2.95)));
    for (const tx of [-2.2, 1.6]) { cast.add(rbox(1.5, 0.08, 0.7, 0.02), wood, A(M(tx, 0.78, 2.9))); for (const q of [-0.6, 0.6]) cast.add(rbox(0.08, 0.76, 0.5, 0.02), dark, A(M(tx + q, 0.38, 2.9))); for (let k = 0; k < 4; k++) near.add(cyl(0.04, 0.035, 0.16, 8), 0xffc93c, A(M(tx - 0.5 + k * 0.33, 0.9, 2.85 + (k % 2) * 0.15)), { glow: 0.5 }); }
    cast.add(cyl(0.03, 0.03, 2.6, 6), 0xe8e4da, A(M(-0.3, 1.3, 2.9))); cast.add(new THREE.ConeGeometry(1.5, 0.6, 12, 1, true), 0xd8202c, A(M(-0.3, 2.65, 2.9))); for (let k = 0; k < 6; k++) near.add(new THREE.ConeGeometry(1.505, 0.6, 12, 1, true, (k / 6) * 6.283, 0.25), 0xf2f2ee, A(M(-0.3, 2.65, 2.9)));
    for (const sx of [-3.0, 2.9]) { stack.add(rbox(0.7, 1.2, 0.6, 0.04), 0x1c1c22, A(M(sx, 0.6, 3.1))); for (const [cy, cr] of [[0.88, 0.2], [0.42, 0.13]]) { stack.add(cyl(cr, cr, 0.03, 14).rotateX(Math.PI / 2), 0x3a3a44, A(M(sx, cy, 3.41))); stack.add(cyl(cr * 0.35, cr * 0.35, 0.04, 10).rotateX(Math.PI / 2), 0x6a6a74, A(M(sx, cy, 3.42))); } }
    bulbs.line(sagging([x - 3.6, 2.6, z + 2.2], [x, 4.9, z + 2.2], 0.1, 10), 0.22, PARTY, { size: 0.14, mode: BULB.chase }); bulbs.line(sagging([x, 4.9, z + 2.2], [x + 3.6, 2.6, z + 2.2], 0.1, 10), 0.22, PARTY, { size: 0.14, mode: BULB.chase });
    bulbs.line(sagging([x - 3, 2.4, z + 3.6], [x + 3, 2.4, z + 3.6], 0.5, 14), 0.25, [0xffd27a, 0xff7a3a], { size: 0.15, mode: BULB.twinkle }); for (const q of [-3, 3]) near.add(cyl(0.04, 0.04, 2.45, 6), dark, A(M(q, 1.22, 3.6)));
    bulbs.write('APRÈS-SKI', x + 1.2, 1.98, z + 3.7, 0.42, [0xff4fd2, 0xffc22e], { size: 0.075, power: 2.4, px: 10, mode: BULB.blink, phase: () => 0 }); cast.add(rbox(3.3, 0.62, 0.06, 0.02), 0x2a1a12, A(M(1.2, 2.2, 3.64))); for (const q of [-0.4, 2.8]) near.add(cyl(0.025, 0.025, 1.4, 5), 0x2a1a12, A(M(q, 1.6, 3.62)));
    smoke.add(x + 2.2, 5.4, z - 0.6, { n: 6, vel: [0.25, 0.5, 0], size: [0.3, 1.4], life: 5, color: 0xe8e4e0, alpha: 0.3 }); cast.add(rbox(0.5, 1.2, 0.5, 0.03), 0x6a5a5a, A(M(2.2, 4.6, -0.6)));
    halo.add(x, 1.6, z + 2.6, 6, 3, 0xffa04a, 0.14); shade.add(x, z + 2.9, 7, 2.6, 0.5); }
  // deckchairs: snowmen who came for the sun
  for (const [x, z, ry] of [[-5.3, -3.6, 0.3], [-4.35, -3.75, 0.05]]) { const m = M(x, 0, z, 0, ry); cast.add(rbox(0.62, 0.05, 1.5, 0.02), pick(r, [0x2f7ad8, 0xff8a1e]), m.clone().multiply(M(0, 0.32, 0, 0.35)), { shade: 0.7 }); for (const q of [-0.3, 0.3]) near.add(rbox(0.04, 0.4, 1.3, 0.01), 0xd8dce4, m.clone().multiply(M(q, 0.2, 0, 0.4)));
    snowFolk(crowd, x, 0.5, z + 0.05, 0.62, r, { lie: 1, hat: 'cap', hatColor: 0xff5aa8, mood: 'happy', snow: 0xe6eaf0 }); near.add(new THREE.CircleGeometry(0.6, 16).rotateX(-Math.PI / 2), 0x6a8ab0, M(x, 0.015, z + 0.2), { glow: 0 }); shade.add(x, z, 0.9, 1.6, 0.5); }

  // ---------------------------------------------------------------------------------------- the edge of the strip: safety net, snow cannons, the webcam, the price board
  { const nb = new Batch(); for (const [x0, x1] of [[-5.6, -0.6], [1.6, 7.6]]) { nb.add(new THREE.PlaneGeometry(x1 - x0, 0.06), 0xff6a1e, M((x0 + x1) / 2, 0.86, -2.749)); nb.add(new THREE.PlaneGeometry(x1 - x0, 0.06), 0xff6a1e, M((x0 + x1) / 2, 0.14, -2.749)); for (let x = x0; x <= x1 + 0.01; x += 1.7) cast.add(cyl(0.03, 0.03, 0.95, 6), 0xd8dce4, M(x, 0.47, -2.75)); nb.add(new THREE.PlaneGeometry(x1 - x0, 0.74, 1, 1), 0xffffff, M((x0 + x1) / 2, 0.5, -2.75)); }
    const nm = nb.lit(litMat({ side: THREE.DoubleSide, rough: 0.8, alphaTest: 0.5, map: (() => { const [c, q] = canvas(32, 32); q.fillStyle = '#ff6a1e'; q.fillRect(0, 0, 32, 32); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.ellipse(16, 16, 13.5, 9, 0, 0, 7); q.fill(); const t = tex(c, true); t.repeat.set(16, 4); return t; })() }), 'none'); group.add(nm); }
  const cannon = (x: number, z: number, ry: number, tower = 0, k = 1) => {
    const m = M(x, 0, z, 0, ry, 0, k), A = (q: THREE.Matrix4) => m.clone().multiply(q), y = 1.15 + tower;
    if (tower) { cast.add(post(0.08, 0.12, y, 8), 0x8a92a0, A(M())); } else for (const a of [0, 2.1, 4.2]) cast.add(cyl(0.035, 0.035, 1.35, 5), 0x3a3e48, A(M(Math.cos(a) * 0.35, 0.6, Math.sin(a) * 0.35, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3)));
    cast.add(cyl(0.42, 0.48, 0.95, 18).rotateZ(Math.PI / 2 - 0.35), 0xffc21e, A(M(0, y, 0)), { shade: 0.7 }); cast.add(cyl(0.5, 0.5, 0.1, 18).rotateZ(Math.PI / 2 - 0.35), 0x2a2c34, A(M(0.44, y + 0.16, 0))); cast.add(cyl(0.44, 0.44, 0.06, 18).rotateZ(Math.PI / 2 - 0.35), 0x3a3e48, A(M(-0.45, y - 0.16, 0)));
    for (let k = 0; k < 4; k++) near.add(rbox(0.04, 0.82, 0.04, 0.01), 0x2a2c34, A(M(0.46, y + 0.16, 0, k * 0.785, 0, -0.35)));
    cast.add(rbox(0.5, 0.5, 0.4, 0.04), 0x3a3e48, A(M(-0.3, 0.3, 0.3))); cable(near, [[x - 0.2, 0.05, z + 0.3], [x - 1.2, 0.02, z + 0.7], [x - 2.5, 0.02, z + 0.4]], 0.02, 0x15161c);
    const dir = new THREE.Vector3(Math.cos(0.35), Math.sin(0.35), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry), o = new THREE.Vector3(0.5 * k, (y + 0.18) * k, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(new THREE.Vector3(x, 0, z));
    spray.add(o.x, o.y, o.z, { n: 22, vel: [dir.x * 3.2, dir.y * 3.2 - 0.6, dir.z * 3.2], size: [0.15, 1.7], life: 1.9, color: 0xf4f8ff, alpha: 0.42, spread: 0.2 }); shade.add(x, z, 1.4, 1.2, 0.5);
  };
  cannon(-4.9, -2.15, Math.PI - 0.25, 0, 0.8); cannon(6.0, -2.2, 0.25, 0, 0.8); cannon(-11.8, 0.6, 1.0, 2.2); cannon(11.4, 1.1, 2.15, 2.0);
  // the webcam that sells this place
  { const x = -2.4, z = -2.35; cast.add(post(0.04, 0.05, 2.2, 8), 0x8a92a0, M(x, 0, z)); cast.add(rbox(0.3, 0.2, 0.4, 0.04), 0xe8eaee, M(x, 2.3, z + 0.1, 0.25)); near.add(cyl(0.07, 0.07, 0.06, 10).rotateX(Math.PI / 2), 0x15161c, M(x, 2.27, z + 0.32, 0.25)); near.add(sph(0.025, 6, 5), 0xff2a2a, M(x + 0.1, 2.36, z + 0.3), { glow: 4 });
    sign.add(at.quad(sWebcam, 0.78), 0xffffff, M(x, 1.3, z + 0.06)); cast.add(rbox(0.82, 0.48, 0.03, 0.01), 0x8a92a0, M(x, 1.3, z + 0.03)); shade.add(x, z, 0.5, 0.5, 0.5); }
  // ticket office with the price board
  { const x = 4.6, z = -4.3; cast.add(rbox(2.6, 2.4, 1.8, 0.05), 0x8a5a32, M(x, 1.2, z), { shade: 0.55 }); cast.add(extrude([[-1.6, 0], [1.6, 0], [0, 0.8]], 2.3, 0.03), 0x5a2a22, M(x, 2.4, z)); near.add(rbox(1.2, 0.7, 0.05, 0.02), 0x3a4656, M(x - 0.4, 1.4, z + 0.92)); near.add(rbox(1.4, 0.06, 0.3, 0.02), 0x6a4a2a, M(x - 0.4, 1.02, z + 1.05));
    for (const q of [-1.6, 1.6]) cast.add(rbox(0.12, 3.9, 0.12, 0.02), 0x5a3a22, M(x + 0.3 + q, 1.95, z + 1.45)); sign.add(at.quad(sPrice, 2.9), 0xffffff, M(x + 0.3, 2.85, z + 1.5)); cast.add(rbox(3.0, 2.38, 0.06, 0.02), 0x0c1c40, M(x + 0.3, 2.85, z + 1.46)); shade.add(x, z, 3, 2.4, 0.6); }
  // banner of the snow guarantee between the hut and the office, signs on the mud
  { const y = 3.3, z = -6.6; sign.add(at.quad(sGuarantee, 4.4), 0xffffff, M(-1.0, y, z)); for (const q of [-3.4, 1.4]) cast.add(post(0.06, 0.08, y + 0.5, 8), 0x8a92a0, M(q, 0, z - 0.05)); }
  const signpost = (s: Slot, x: number, y: number, z: number, w: number, o: { ry?: number; rz?: number; frame?: number } = {}) => { const h = w / s.aspect, m = M(x, y, z, -0.03, o.ry ?? 0, o.rz ?? 0); sign.add(at.quad(s, w, h), 0xffffff, m.clone().multiply(M(0, 0, 0.026))); cast.add(rbox(w + 0.06, h + 0.06, 0.045, 0.015), o.frame ?? 0x4a4c58, m); cast.add(rbox(0.06, y - h / 2 + 0.3, 0.05, 0.012), 0x5a4a3a, m.clone().multiply(M(0, -h / 2 - (y - h / 2) / 2 + 0.12, -0.02))); shade.add(x, z, w, 0.4, 0.5); };
  signpost(sGrass, 1.25, 1.15, -2.45, 0.72, { ry: -0.1, rz: 0.04 }); signpost(sClosed, -6.4, 1.05, -2.35, 0.62, { ry: 0.25, rz: -0.08 }); signpost(sCows, 7.0, 1.4, -2.0, 0.5, { rz: Math.PI / 4 - 0.1, frame: 0x1a160c }); signpost(sWater, -2.6, 1.6, -5.3, 1.1, { ry: 0.1 }); signpost(sHeight, 6.9, 1.05, -4.9, 0.7, { ry: -0.3 });
  // the piste basher, parked on the grass with nothing to do
  { const m = M(-3.2, 0, -6.4, 0, 0.35), A = (q: THREE.Matrix4) => m.clone().multiply(q); for (const q of [-0.95, 0.95]) { cast.add(rbox(3.4, 0.7, 0.62, 0.2), 0x2a2c34, A(M(0, 0.36, q))); for (let k = 0; k < 9; k++) near.add(rbox(0.06, 0.08, 0.64, 0.01), 0x4a4c58, A(M(-1.55 + k * 0.38, 0.72, q))); }
    cast.add(rbox(2.4, 0.9, 1.9, 0.1), 0xd8202c, A(M(-0.3, 1.1, 0)), { shade: 0.6 }); cast.add(rbox(1.5, 1.0, 1.7, 0.12), 0xd8202c, A(M(-0.4, 2.0, 0))); near.add(rbox(1.2, 0.6, 1.72, 0.05), 0x3a4656, A(M(-0.25, 2.05, 0))); cast.add(rbox(0.5, 1.0, 2.5, 0.06), 0xe8e8e4, A(M(1.7, 0.75, 0, 0, 0, 0.2))); sign.add(at.quad(sMow, 1.1), 0xffffff, A(M(-0.3, 1.1, 0.96)));
    near.add(rbox(0.16, 0.12, 0.16, 0.03), 0xffa01e, A(M(-0.4, 2.56, 0)), { glow: 1.5 }); shade.add(-3.2, -6.3, 4, 3, 0.55); }

  // ---------------------------------------------------------------------------------------- spectators behind the net, party on the terrace
  const fan = (x: number, z: number, s: number, o: FigOpts, y = ground(x, z)) => { snowFolk(crowd, x, y, z, s, r, { snow: 0xe6eaf0, ...o }); shade.add(x, z, 0.9 * s, 0.7 * s, 0.5, 0, y + 0.02); if (o.hold === 'phone' || o.hold === 'phoneUp') spots.push([x, y + (o.hold === 'phone' ? 1.3 : 1.7) * s, z + 0.5]); };
  const suit = () => ({ robe: pick(r, SUITS), trim: 0xf2f2ee });
  fan(5.3, -3.25, 0.9, { hat: 'helmet', hatColor: 0xe8323c, ...suit(), hold: 'cheer' }); fan(-3.6, -3.25, 0.84, { hat: 'helmet', hatColor: 0x2f7ad8, ...suit(), hold: 'phoneUp' }); fan(-2.7, -3.35, 0.62, { hat: 'bobble', hatColor: 0xffc21e, ...suit(), hold: 'cheer' }); fan(-1.6, -3.2, 0.92, { hat: 'helmet', hatColor: 0x22b07a, ...suit(), hold: 'flag', mood: 'wow' });
  fan(2.1, -3.25, 0.88, { hat: 'helmet', hatColor: 0xff5aa8, ...suit(), hold: 'phone' }); fan(2.95, -3.3, 0.9, { hat: 'none', ...suit(), hold: 'glass', mood: 'drunk', sway: 3 }); fan(6.3, -3.2, 0.86, { hat: 'helmet', hatColor: 0xffffff, ...suit(), hold: 'cheer' }); fan(7.2, -3.35, 0.7, { hat: 'beanie', hatColor: 0x7a4ad8, ...suit(), hold: 'phone' });
  for (const [x, z, k] of [[-12.2, -2.2, 'glass'], [-10.4, -2.15, 'cheer'], [-9.3, -2.35, 'glass'], [-8.0, -2.1, 'glass'], [-6.9, -2.3, 'cheer']] as [number, number, FigOpts['hold']][]) fan(x, z, 0.82 + r() * 0.1, { hat: pick(r, ['helmet', 'beanie', 'none', 'party'] as const), hatColor: pick(r, SUITS), ...suit(), hold: k, mood: 'drunk', sway: 3 + Math.floor(r() * 3) }, 0.1);
  fan(-11.4, -2.5, 0.8, { hat: 'party', hatColor: 0xff4fd2, robe: 0x7a4ad8, hold: 'cheer', mood: 'drunk', sway: 5 }, 0.82); // dancing on the table, of course
  for (const p of [[-9, 2.2, -2.5], [4.6, 3.6, -2.9], [-1, 2.4, -2.2]] as P3[]) spots.push(p);

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots, 0xffffff), thaw = new Thaw(noise), surf = { noise, noiseScale: 0.7, noiseAmount: 0.35 }, add = (...o: THREE.Object3D[]) => { group.add(...o); };
  const SUN: [number, number, number, number, number] = [0.55, 0.7, 0.45, 0xfff2d8, 0.75];
  mtn.bake([], [0x8aa0c8, 0.45], [0xc8d8f0, 0.35], 0.3, [SUN]); far.bake([], [0x9ab0d8, 0.55], [0xd8e4f4, 0.4], 0.35, [SUN]); farSign.bake([], [0xffffff, 1]);
  const floorMat = litMat({ noise, noiseScale: 0.5, noiseAmount: 0.45, bump: [0.7, 1.4], rough: 0.9, env: 0.2 }), lit = litMat({ ...surf, rim: 0xfff0d8, rimPower: 0.2, shake: life.shake, env: 0.3 });
  thaw.floor(floorMat, { mode: 'cover', snow: 0xd6dee8, slush: 0xa8aaa8, water: 0x2a4058, sky: 0xa8c8f0, box: [-10.5, 10.5, -1.55, 1.85], scale: 0.34, groomed: 0.12 });
  add(lawn.lit(floorMat), mtn.unlit(unlitMat({ noise, noiseScale: 0.25, noiseAmount: 0.35 })), far.unlit(unlitMat({ ...surf, noiseAmount: 0.25 })), farSign.unlit(unlitMat({ map: at.tex })), near.lit(lit, 'receive'), cast.lit(lit, 'both'));
  add(sign.lit(litMat({ map: at.tex, rough: 0.7, shake: life.shake, env: 0.2, alphaTest: 0.4, crowd: life.crowd })), crowd.lit(litMat({ ...surf, noiseAmount: 0.2, crowd: life.crowd, rim: 0xfff0d8, rimPower: 0.3, rimNarrow: 2.6, rough: 0.55, env: 0.3 }), 'none'), chairs);
  const speakers = stack.lit(litMat({ rough: 0.5, env: 0.3 }), 'both'); add(speakers, shade.build(0x2a2018), bulbs.build(), halo.mesh, spray.build(), smoke.build(), life.flash);
  const grains = new Motes({ count: 220, min: [-7, 0.05, -2.4], max: [7, 3.2, 1.6], vel: [0.25, -0.5, 0.3], size: 0.035, color: 0xffffff, additive: false, alpha: 0.85, wobble: 0.25, seed: 13 }); add(grains.mesh);
  const sky = new Sky({ noise, top: 0x2a68c8, mid: 0x6aa4e4, low: 0xc4dcf0, span: 0.42, moon: { az: 0.75, el: 0.62, r: 0.035, color: 0xfffae6, power: 3, halo: 0.9 }, clouds: { lit: 0xffffff, dark: 0xb8c8e0, cover: 0.62, scale: 1.1, speed: 0.004 } }); add(sky.mesh);

  // ---------------------------------------------------------------------------------------- real lights: sun in March, too warm
  const key = keyLight(group, 0xfff0d8, 2.7, 4.2, 8.5, 6.0), hemi = new THREE.HemisphereLight(0xa8c8f8, 0x6a5a3a, 1.15); add(hemi);
  const q = new THREE.Matrix4(), e = new THREE.Euler(), quat = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), yaw = -Math.atan2(span.x, -span.z) + Math.PI;
  let s0 = 0, speed = 1, swing = 0, stop = 0;
  return {
    group, key, fog: { color: 0xb8cce4, near: 22, far: 140 }, background: new THREE.Color(0xb8cce4), rim: 0xfff0d8,
    grade: { exposure: 1.02, saturation: 1.1, shadows: 0xeef2ff, highlights: 0xfff6ea, bloom: 0.75 },
    update(dt, time) {
      const fx = key.target.position.x; life.update(dt, time, fx); thaw.update(time); bulbs.update(time, life.boost); bulbs.u.uSpeed.value = 1 + life.cheer; halo.update(time); spray.update(time); smoke.update(time); grains.update(time); sky.update(time);
      spray.u.uGain.value = 1 + life.boost * 0.8 + (life.ko > 0 ? 1.2 : 0);
      // the lift stops on a knock-out, the chairs swing; it runs empty anyway
      stop = Math.max(0, stop - dt); speed += ((stop > 0 ? 0 : 1) - speed) * Math.min(1, dt * (stop > 0 ? 4 : 0.8)); s0 += dt * 2.2 * speed; swing = Math.max(0, swing - dt * 0.4);
      for (let i = 0; i < NCH; i++) { const u = (s0 + (i / NCH) * 2 * LEN) % (2 * LEN), up = u < LEN, s = up ? u : 2 * LEN - u; lineAt(s, up ? -1 : 1, tv); e.set(Math.sin(time * 2.1 + i) * swing * 0.4, yaw + (up ? 0 : Math.PI), 0, 'YXZ'); quat.setFromEuler(e); chairs.setMatrixAt(i, q.compose(tv, quat, one)); } chairs.instanceMatrix.needsUpdate = true;
      const beat = Math.pow(Math.max(0, Math.sin(time * Math.PI * 2.1)), 6); speakers.scale.y = 1 + beat * 0.02;
    },
    react(ev, x) { life.react(ev, x); if (ev === 'heavy' || ev === 'super') swing = Math.min(1, swing + 0.4); if (ev === 'ko') { stop = 3.2; swing = 1; } },
    setThaw(v) { thaw.set(v); grains.mesh.visible = v < 0.85; },
    dispose() { disposeAll(group, [noise, at.tex, key.shadow.map ?? key]); },
  };
}
