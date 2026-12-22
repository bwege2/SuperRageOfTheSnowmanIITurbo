// Indoor Ski Hall, Desert Edition: artificial snow at -4 °C, a sloped ceiling full of lamps and air conditioning, and
// behind the fighters a wall of glass with the desert at +49 °C: dunes, a blazing sun, a car park of very large cars whose
// engines keep running for the AC. A ski school with plastic penguins on the magic carpet, the bottom of the slope on the
// left, the door that lets the desert in on the right. The AC units roar and puff on every hit; the LED board counts the
// electricity bill. setThaw() is the air conditioning losing: slush, then sand and concrete come out, inside gets warm.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import { Atlas, BODY, Batch, FONT, Glows, HAND, M, Motes, canvas, cyl, disposeAll, extrude, grime, keyLight, lathe, litMat, post, rbox, sph, tex, text, tube, unlitMat, type BakeLight, type Slot } from './common-b.ts';
import { Contacts, Life, Puffs, Sky, floor, heap, lamp, lump, mixHex, noiseTex, pick, rng, snowFolk, type FigOpts, type P3, type P4 } from './kit.ts';
import { Thaw } from './thaw.ts';

/** window plane, top of the glass, ceiling height at the window (it rises towards the camera) */
const WZ = -13.75, WT = 4.0, CB = 5.0;
const ceil = (z: number) => CB + (z - WZ) * 0.2;
/** the bottom of the main slope comes in from the left */
const slope = (x: number) => (x < -9.2 ? Math.pow(-x - 9.2, 1.25) * 0.3 : 0);
const SUITS = [0xe8323c, 0x2f7ad8, 0xffc21e, 0x22b07a, 0xff5aa8, 0x7a4ad8, 0xff8a1e, 0xf2f2ee], CARS = [0xf8f8f8, 0x15151a, 0xe0b040, 0xc0c4cc, 0xd02020, 0x2050a0, 0xf8f8f8, 0x15151a, 0xff8a1e, 0xf8f8f8];
const COLD = 0xdcecff, SUNC = 0xffc070;

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(83), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.45): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const sDiesel = board(1000, 76, '#1e7a3a', (w, h) => {
    g.fillStyle = '#7ad85a'; g.beginPath(); g.ellipse(46, h / 2, 26, 15, -0.6, 0, 7); g.fill(); g.fillStyle = '#14141a'; g.beginPath(); g.arc(46, h / 2 + 22, 7, 0, 7); g.fill(); g.fillRect(43, h / 2 + 6, 6, 12);
    text(g, 'SNOW MADE WITH 100 % RENEWABLE DIESEL', w / 2 + 30, h / 2 + 2, w - 130, 50, { color: '#ffffff' }); g.fillStyle = '#7ad85a'; g.fillRect(0, h - 6, w, 6);
  }, 0.3);
  const sSchool = board(520, 120, '#ffffff', (w, h) => { g.fillStyle = '#1c4aa8'; g.fillRect(0, 0, w, 80); text(g, 'WADDLE ACADEMY', w / 2, 42, w - 40, 60, { color: '#ffd21e' }); text(g, 'ski school · kids ski free* · *parents pay twice', w / 2, 100, w - 30, 24, { color: '#1c2a4a', font: BODY }); }, 0.2);
  const sPrice = board(380, 330, '#0e2a5a', (w, h) => {
    g.fillStyle = '#7ad8ff'; g.fillRect(0, 0, w, 58); text(g, 'SKI PASS', w / 2, 31, w - 40, 46, { color: '#0e2a5a' });
    const rows: [string, string, string?][] = [['DAY PASS', '1 BARREL'], ['KIDS', '½ BARREL'], ['PENGUIN SELFIE', '25.00'], ['REAL SNOWBALL', '9.99', '#7ad8ff'], ['HOT CHOCOLATE (iced)', '14.00'], ['WARM WIND', 'FREE', '#ff9a5a']];
    rows.forEach(([a, b, c], i) => { const y = 84 + i * 37; text(g, a, 22, y, 220, 25, { color: c ?? '#ffffff', align: 'left' }); text(g, b, w - 22, y, 130, 25, { color: c ?? '#ffd21e', align: 'right' }); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(18, y + 17, w - 36, 2); });
    text(g, 'all prices plus air-conditioning surcharge', w / 2, h - 17, w - 30, 19, { color: '#9ac8f0', font: BODY });
  });
  const sDoor = board(360, 120, '#d8202c', (w, h) => { text(g, 'PLEASE CLOSE THE DOOR', w / 2, 44, w - 30, 42, { color: '#ffffff' }); text(g, 'the desert gets in', w / 2, 90, w - 60, 34, { color: '#ffe0a0', font: HAND }); });
  const sValet = board(330, 130, '#1a1a1e', (w, h) => { g.strokeStyle = '#d8b048'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'VALET PARKING', w / 2, 44, w - 40, 42, { color: '#d8b048' }); text(g, 'engines stay on for the AC', w / 2, 92, w - 40, 26, { color: '#f2e8d0', font: BODY }); });
  const sChill = board(240, 150, '#ffd21e', (w, h) => { for (let i = -2; i < 12; i++) { g.fillStyle = '#14141a'; g.beginPath(); g.moveTo(i * 28, 0); g.lineTo(i * 28 + 14, 0); g.lineTo(i * 28 - 6, 26); g.lineTo(i * 28 - 20, 26); g.fill(); } text(g, 'CHILLER 4', w / 2, 62, w - 30, 38, { color: '#14141a' }); text(g, 'DO NOT SWITCH OFF', w / 2, 100, w - 30, 26, { color: '#d8202c' }); text(g, '(ever)', w / 2, 130, w - 60, 24, { color: '#14141a', font: HAND }); });
  const sEat = board(240, 140, '#f2f6fa', (w, h) => { g.fillStyle = '#1c4aa8'; g.fillRect(0, 0, w, 38); text(g, 'PLEASE', w / 2, 20, w - 30, 26, { color: '#fff' }); text(g, 'DO NOT EAT', w / 2, 64, w - 30, 34, { color: '#d8202c' }); text(g, 'THE SNOW', w / 2, 96, w - 30, 28, { color: '#1c4aa8' }); text(g, 'it tastes of diesel', w / 2, 124, w - 40, 20, { color: '#5a6a7a', font: BODY }); });
  const sFridge = board(330, 110, '#e8eef4', (w, h) => { text(g, "WORLD'S BIGGEST FRIDGE", w / 2, 40, w - 30, 36, { color: '#0e2a5a' }); text(g, 'certified by ourselves', w / 2, 82, w - 40, 28, { color: '#d8202c', font: HAND }); });
  const sPlant = board(360, 100, '#3a3a40', (w, h) => { text(g, 'DIESEL POWER STATION', w / 2, 36, w - 30, 38, { color: '#ffd21e' }); text(g, 'proudly powering your snow day', w / 2, 76, w - 30, 24, { color: '#e8e8e8', font: BODY }); });
  const sBear = board(250, 150, '#ffffff', (w, h) => { g.fillStyle = '#2a8ad8'; g.fillRect(0, 0, w, 44); text(g, 'POLAR BEAR', w / 2, 23, w - 30, 32, { color: '#fff' }); text(g, 'PHOTO POINT', w / 2, 72, w - 30, 30, { color: '#1a2a4a' }); text(g, 'bear on sick leave (heat)', w / 2, 116, w - 30, 22, { color: '#d8202c', font: HAND }); });

  // the LED boards are drawn again while the round runs: inside / outside temperature and the electricity bill
  const [ledC, lg] = canvas(256, 256), ledTex = tex(ledC), led = { inT: '', outT: '', bill: '' };
  const drawLed = (inside: number, outside: number, bill: number) => {
    const a = `${inside < 0 ? '−' : '+'}${Math.abs(inside).toFixed(1)} °C`, b = `+${outside.toFixed(1)} °C`, c = Math.floor(bill).toLocaleString('en-US') + '.' + String(Math.floor((bill % 1) * 100)).padStart(2, '0');
    if (a === led.inT && b === led.outT && c === led.bill) return; led.inT = a; led.outT = b; led.bill = c;
    lg.setTransform(0.5, 0, 0, 0.5, 0, 0); lg.fillStyle = '#07080c'; lg.fillRect(0, 0, 512, 512);
    text(lg, 'INSIDE', 20, 34, 300, 34, { color: '#5ad0ff', align: 'left' }); text(lg, a, 256, 98, 490, 92, { color: inside > 8 ? '#ff6a3a' : '#7ae4ff' });
    text(lg, 'OUTSIDE', 20, 164, 300, 34, { color: '#ffa040', align: 'left' }); text(lg, b, 256, 228, 490, 92, { color: '#ff8a2a' });
    text(lg, 'ELECTRICITY BILL TODAY', 256, 330, 480, 40, { color: '#ffd21e', font: BODY }); text(lg, c, 256, 430, 496, 96, { color: '#ffd21e', font: FONT });
    lg.fillStyle = 'rgba(0,0,0,0.55)'; for (let y = 0; y < 512; y += 6) lg.fillRect(0, y, 512, 2); for (let x = 0; x < 512; x += 6) lg.fillRect(x, 0, 2, 512); lg.fillStyle = '#2a2c34'; lg.fillRect(0, 282, 512, 10);
    ledTex.needsUpdate = true;
  };
  drawLed(-4, 49, 1284559);
  const ledQuad = (w: number, v0: number, v1: number) => { const q = new THREE.PlaneGeometry(w, w * (v1 - v0)), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - v1 + uv.getY(i) * (v1 - v0)); return q; };

  // ---------------------------------------------------------------------------------------- batches
  const near = new Batch(), cast = new Batch(), hall = new Batch(), far = new Batch(), farSign = new Batch(), sign = new Batch(), crowd = new Batch(), glass = new Batch(), frost = new Batch(), ac = new Batch(), ride = new Batch(), sunB = new Batch(), ledB = new Batch(), beam = new Batch();
  const halo = new Glows(48), shade = new Contacts(), mist = new Puffs(noise, false, 13), exhaust = new Puffs(noise, false, 17), smoke = new Puffs(noise, false, 19), gun = new Puffs(noise, false, 23), spots: P3[] = [], lights: BakeLight[] = [], fans: THREE.Matrix4[] = [];

  // ---------------------------------------------------------------------------------------- the floor: groomed artificial snow, the slope comes in from the left
  const rows = [6, 5, 4.2, 3.5, 2.9, 2.4, 2, 1.6, 1.2, 0.8, 0.4, 0, -0.4, -0.8, -1.2, -1.6, -2, -2.5, -3, -3.6, -4.3, -5, -6, -7, -8, -9, -10, -11, -12, -13, WZ + 0.05];
  const snowC = new THREE.Color(0xeef4fb), lineC = new THREE.Color(0xd6e4f4), warmC = new THREE.Color(0xfff0dc);
  const snowFloor = new Batch().add(floor(-26, 26, rows, 0.3, (x) => slope(x), (x, z, c) => {
    const n = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.4) * Math.cos(z * 1.3 - x * 0.2), lines = Math.pow(0.5 + 0.5 * Math.sin(z * 7.5 + Math.sin(x * 0.15) * 2), 8);
    c.copy(snowC).lerp(lineC, lines * 0.6 + n * 0.15).lerp(warmC, smooth01((z + 8) / (WZ + 8)) * 0.45); if (x < -9.5) c.lerp(lineC, Math.min(0.4, (-x - 9.5) * 0.06));
  }), 0xffffff);

  // ---------------------------------------------------------------------------------------- the window wall, the AC band above it, the ceiling with its lamps
  for (let k = 0; k <= 20; k++) {
    const x = -24 + k * 2.4, b = slope(x + 1.2) + 0.22; if (b < WT - 0.3) near.add(rbox(0.14, WT - b + 0.1, 0.24, 0.02), 0x3a4250, M(x, (WT + b) / 2, WZ + 0.05));
    if (k < 20) { const cx = x + 1.2, by = Math.max(slope(x), slope(x + 2.4)) + 0.2; if (by < WT - 0.4) { glass.add(new THREE.PlaneGeometry(2.3, WT - by), 0xbfe0f4, M(cx, (WT + by) / 2, WZ)); frost.add(new THREE.PlaneGeometry(2.3, 1.15, 1, 1), 0xffffff, M(cx, by + 0.575, WZ + 0.02)); near.add(rbox(2.4, 0.08, 0.22, 0.02), 0x3a4250, M(cx, by, WZ + 0.05)); near.add(rbox(2.4, 0.06, 0.18, 0.02), 0x3a4250, M(cx, 3.1, WZ + 0.05)); } }
  }
  near.add(rbox(52, 0.12, 0.3, 0.02), 0x3a4250, M(0, WT, WZ + 0.05));
  // the band above the glass, the sloped ceiling, its trusses
  hall.add(new THREE.PlaneGeometry(56, CB - WT + 0.1), 0x4a5868, M(0, (CB + WT) / 2, WZ - 0.02));
  { const d = 20, len = Math.hypot(d, d * 0.2), mid = WZ + d / 2; hall.add(new THREE.PlaneGeometry(56, len, 28, 10).rotateX(Math.PI / 2), 0x5a6878, M(0, ceil(mid), mid, -Math.atan(0.2))); }
  for (let z = WZ + 1.6; z < 6; z += 3.2) { hall.add(rbox(56, 0.34, 0.18, 0.02), 0x8a96a6, M(0, ceil(z) - 0.2, z)); for (let x = -24; x <= 24; x += 1.6) hall.add(rbox(0.05, 0.3, 0.05, 0.01), 0x8a96a6, M(x, ceil(z) - 0.2, z, 0, 0, 0.6 * ((Math.round(x / 1.6) % 2) * 2 - 1))); }
  for (let x = -24; x <= 24; x += 2) hall.add(rbox(0.04, 0.02, 20, 0.01), 0x46525e, M(x, ceil(-3.75) - 0.01, -3.75, -Math.atan(0.2)));
  // high-bay lamps on long cables: cold light, halos for the rows one can see
  for (const z of [WZ + 0.9, -10.4, -7, -3.6]) for (let x = -16.8; x <= 16.8; x += 4.8) {
    const y = Math.min(ceil(z) - 0.6, z < -9 ? 4.25 + (z - WZ) * 0.12 : ceil(z) - 0.7); near.add(cyl(0.008, 0.008, ceil(z) - y, 4), 0x22262e, M(x, (ceil(z) + y) / 2, z));
    near.add(lathe([[0.4, -0.02], [0.42, 0], [0.32, 0.08], [0.12, 0.28], [0.05, 0.3]], 12), 0xc8d0da, M(x, y, z)); near.add(new THREE.CircleGeometry(0.38, 14).rotateX(Math.PI / 2), 0xf4faff, M(x, y - 0.005, z), { glow: 3.2 });
    if (z < -9) halo.add(x, y - 0.1, z + 0.1, 1.6, 1.0, COLD, 0.32, 0.02); lights.push(lamp(x, y - 0.3, z, COLD, 0.42, 6.5));
  }
  // AC units over the glass: they roar and puff on every hit
  const acX = [-19.2, -9.6, 0, 9.6, 19.2];
  for (const x of acX) {
    const y = WT + 0.55, z = WZ + 0.45; ac.add(rbox(2.3, 0.86, 0.8, 0.08), 0xe8ecf0, M(x, y, z), { shade: 0.75 }); ac.add(rbox(2.0, 0.12, 0.06, 0.02), 0x5a6470, M(x, y - 0.38, z + 0.4));
    for (let k = 0; k < 6; k++) ac.add(rbox(1.9, 0.025, 0.08, 0.008), 0x8a96a4, M(x, y - 0.36, z + 0.38 + k * 0.004, -0.5));
    for (const q of [-0.55, 0.55]) { ac.add(new THREE.TorusGeometry(0.28, 0.03, 5, 18), 0x6a7480, M(x + q, y + 0.06, z + 0.41)); ac.add(new THREE.CircleGeometry(0.27, 16), 0x1a1e26, M(x + q, y + 0.06, z + 0.395)); for (let k = -2; k <= 2; k++) ac.add(rbox(0.54, 0.012, 0.01, 0.003), 0x8a96a4, M(x + q, y + 0.06 + k * 0.1, z + 0.43)); fans.push(M(x + q, y + 0.06, z + 0.41)); }
    ac.add(rbox(0.36, 0.1, 0.02, 0.01), 0x2a3038, M(x + 0.85, y + 0.3, z + 0.41)); ac.add(sph(0.025, 6, 4), 0x5aff7a, M(x + 0.95, y + 0.3, z + 0.43), { glow: 3 });
    mist.add(x, y - 0.45, z + 0.5, { n: 7, vel: [0, -0.55, 0.55], size: [0.25, 1.5], life: 2.2, color: 0xeef8ff, alpha: 0.26, spread: 1.6 });
  }
  sign.add(at.quad(sDiesel, 8.0), 0xffffff, M(-1.6, WT - 0.4, WZ + 0.2)); near.add(rbox(8.1, 0.68, 0.04, 0.01), 0x1a3a22, M(-1.6, WT - 0.4, WZ + 0.17));
  // fabric ducts under the ceiling: they swell when the AC roars
  const duct = (z: number, y: number, R: number, col: number) => { const b = new Batch(); b.add(cyl(R, R, 50, 14, true).rotateZ(Math.PI / 2), col); for (let x = -24; x < 24; x += 0.5) b.add(sph(0.035, 5, 4), mixHex(col, 0x000000, 0.5), M(x, -R * 0.55, R * 0.84)); for (let x = -22; x <= 22; x += 4) near.add(cyl(0.006, 0.006, ceil(z) - y - R, 3), 0x22262e, M(x, (ceil(z) + y + R) / 2, z)); const m = b.lit(litMat({ noise, noiseScale: 3, noiseAmount: 0.18, rough: 0.9, env: 0.15, side: THREE.DoubleSide }), 'none'); m.position.set(0, y, z); return m; };
  const ducts = [duct(-9.4, ceil(-9.4) - 0.62, 0.36, 0xe8eef4), duct(-6.0, ceil(-6.0) - 0.75, 0.42, 0x2f6ad0)];
  // the columns: the temperature board on the left, the bill on the right
  for (const x of [-16.8, -7.2, 7.2, 16.8]) { const b = slope(x); cast.add(rbox(0.72, CB - b + 0.2, 0.72, 0.03), 0xd8dde4, M(x, (CB + b) / 2, WZ + 0.42), { shade: 0.7 }); cast.add(heap(0.75, 0.32, r, 0.2, 12, 4), 0xf4f8fc, M(x, b, WZ + 0.55)); }
  { const x = -7.2, z = WZ + 0.8; cast.add(rbox(1.9, 1.08, 0.14, 0.03), 0x22252c, M(x, 2.45, z - 0.04)); ledB.add(ledQuad(1.78, 0, 0.547), 0xffffff, M(x, 2.45, z + 0.04), { glow: 1.6 }); cast.add(rbox(0.06, 0.4, 0.06, 0.01), 0x8a96a4, M(x, 3.15, z - 0.2));
    lights.push(lamp(x, 2.4, z + 0.6, 0x5ad0ff, 0.5, 2.6)); }
  { const x = 7.2, z = WZ + 0.8; cast.add(rbox(1.9, 0.86, 0.14, 0.03), 0x22252c, M(x, 2.25, z - 0.04)); ledB.add(ledQuad(1.78, 0.57, 1), 0xffffff, M(x, 2.25, z + 0.04), { glow: 1.6 }); lights.push(lamp(x, 2.2, z + 0.6, 0xffc030, 0.55, 2.6)); }
  // sunlight that comes through the panes and lies on the snow
  { const L = 7.5, sk = -0.31; for (let k = 0; k < 20; k++) { const x0 = -24 + k * 2.4 + 0.12, x1 = x0 + 2.16; if (x1 < -9) continue; const pos = [x0, 0, WZ, x1, 0, WZ, x0 + sk * L, 0, WZ + L, x1 + sk * L, 0, WZ + L], q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 0.02 : v)), 3)); q.setAttribute('color', new THREE.Float32BufferAttribute([1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0], 3)); q.setIndex([0, 2, 1, 1, 2, 3]); sunB.add(q, 0xffffff, undefined, { glow: 1 }); } }

  // ---------------------------------------------------------------------------------------- outside: car park, very large cars, palms, dunes, a power station
  const sandD = new THREE.Color(0xd08440), outY = -0.3, dune = (x: number, z: number) => { const d = Math.max(0, -38 - z); return outY + Math.min(1, d / 12) * (1.6 + Math.sin(x * 0.07 + z * 0.05) * 1.6 + Math.sin(x * 0.17 - z * 0.11 + 1) * 0.9) + smoothN(d, 40, 130) * (3.5 + 2.5 * Math.sin(x * 0.03 + 2) + 1.5 * Math.sin(x * 0.09)); };
  const drows: number[] = []; for (let z = -36; z > -230; z -= z > -60 ? 1.5 : z > -120 ? 3 : 6) drows.push(z);
  far.add(floor(-160, 160, drows, 2.5, dune, (x, z, c) => { const n = 0.5 + 0.5 * Math.sin(x * 0.4 + z * 0.3) * Math.cos(x * 0.13 - z * 0.27); c.setHex(0xf2b468).lerp(sandD, n * 0.55); }), 0xffffff);
  far.add(rbox(76, 0.1, 30, 0.02), 0x55555c, M(0, outY - 0.05, -30.5)); far.add(rbox(70, 0.14, 1.6, 0.02), 0xd8c8a8, M(0, outY, WZ - 0.85));
  for (const z of [-23.5, -29, -36, -41.5]) { far.add(rbox(76, 0.02, 0.1, 0.005), 0xe8e8e0, M(0, outY + 0.01, z + (z === -23.5 || z === -36 ? -2.6 : 2.6))); for (let x = -33; x <= 33; x += 3.3) if (Math.abs(x + 1.65) > 4) far.add(rbox(0.1, 0.02, 4.6, 0.005), 0xe8e8e0, M(x + 1.65, outY + 0.01, z)); }
  const car = (x: number, z: number, nose: number, col: number, kind: number) => {
    const m = M(x, outY, z, 0, nose > 0 ? 0 : Math.PI), A = (q: THREE.Matrix4) => m.clone().multiply(q), lift = kind === 2 ? 0.55 : 0, R = kind === 2 ? 0.85 : 0.62, glassC = 0x18222e, chrome = 0xd8dce4;
    far.add(rbox(2.4, 1.15, 5.3, 0.25), col, A(M(0, R + 0.62 + lift, 0)), { shade: 0.6 });
    if (kind === 1) { far.add(rbox(2.25, 1.0, 2.2, 0.2), col, A(M(0, R + 1.65 + lift, 0.55))); far.add(rbox(2.3, 0.62, 2.0, 0.12), glassC, A(M(0, R + 1.72 + lift, 0.62))); far.add(rbox(2.4, 0.35, 2.4, 0.05), mixHex(col, 0x000000, 0.4), A(M(0, R + 1.25 + lift, -1.4))); }
    else { far.add(rbox(2.25, 1.05, 3.4, 0.22), col, A(M(0, R + 1.7 + lift, -0.2))); far.add(rbox(2.3, 0.66, 3.2, 0.14), glassC, A(M(0, R + 1.76 + lift, -0.15))); far.add(rbox(2.0, 0.08, 2.4, 0.03), 0x2a2a2e, A(M(0, R + 2.27 + lift, -0.3))); }
    far.add(rbox(1.9, 0.62, 0.1, 0.04), chrome, A(M(0, R + 0.72 + lift, 2.66))); far.add(new THREE.PlaneGeometry(1.7, 0.46), 0x3a3e46, A(M(0, R + 0.72 + lift, 2.72)));
    for (const s of [-1, 1]) { far.add(rbox(0.5, 0.18, 0.06, 0.03), 0xfff6e0, A(M(s * 0.82, R + 1.02 + lift, 2.66)), { glow: 1.6 }); far.add(rbox(0.4, 0.2, 0.06, 0.03), 0xd82020, A(M(s * 0.88, R + 0.98 + lift, -2.66)), { glow: 1.1 });
      for (const q of [-1.7, 1.75]) { far.add(cyl(R, R, 0.52, 8).rotateZ(Math.PI / 2), 0x1a1a1e, A(M(s * 1.12, R, q))); if (z > -25) far.add(cyl(R * 0.55, R * 0.55, 0.54, 6).rotateZ(Math.PI / 2), chrome, A(M(s * 1.12, R, q))); } }
    if (kind === 2) far.add(rbox(2.2, 0.35, 0.3, 0.06), chrome, A(M(0, R + 0.4, 2.85)));
    if (r() < 0.45) { const p = new THREE.Vector3(0.7, R * 0.5, -2.75).applyMatrix4(m); exhaust.add(p.x, p.y, p.z, { n: 3, vel: [0.1, 0.5, nose > 0 ? -0.5 : 0.5], size: [0.15, 0.9], life: 2.4, color: 0xd8d0c8, alpha: 0.22 }); }
  };
  for (const [z, nose] of [[-23.5, 1], [-29, -1], [-36, 1]] as [number, number][]) for (let x = -31.35; x <= 31.4; x += 3.3) { if (r() < (z < -30 ? 0.35 : 0.12) || Math.abs(x) < 3) continue; car(x + (r() - 0.5) * 0.2, z + (r() - 0.5) * 0.3, nose, pick(r, CARS), r() < 0.3 ? 1 : r() < 0.2 ? 2 : 0); }
  // what is left of a snowman who went out for a minute
  { const x = 2.6, z = -16.2; far.add(new THREE.CircleGeometry(0.9, 18).rotateX(-Math.PI / 2), 0x8ab8d8, M(x, outY + 0.02, z, 0, 0, 0, 1.4, 1, 0.8), { glow: 0.9 }); far.add(new THREE.ConeGeometry(0.05, 0.26, 7).rotateZ(Math.PI / 2), 0xff7a1e, M(x + 0.3, outY + 0.06, z)); for (const q of [-0.3, 0.1, -0.1]) far.add(sph(0.05, 6, 4), 0x14141a, M(x + q, outY + 0.05, z + 0.2)); far.add(cyl(0.2, 0.2, 0.3, 12), 0x14141a, M(x - 0.6, outY + 0.15, z - 0.1, 0.3, 0, 1.2)); }
  // palms along the pavement, lamp posts in the car park
  const palm = (x: number, z: number, h: number) => { const lean = (r() - 0.5) * 0.8, top: P3 = [x + lean, outY + h, z]; far.add(tube([[x, outY, z], [x + lean * 0.3, outY + h * 0.5, z], top], 0.14, 6, 6), 0x8a6a4a); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + r(); far.add(new THREE.ConeGeometry(0.32, 2.6, 4).translate(0, 1.3, 0), mixHex(0x4a8a3a, 0x6a9a3a, r()), M(top[0], top[1], top[2], 0, -a, 1.9 + r() * 0.3, 0.18, 1, 1)); } };
  for (const x of [-25, -19, -13, -7, 1.0, 7.2, 13.5, 19, 25]) palm(x + (r() - 0.5) * 0.6, WZ - 1.3, 4.6 + r() * 1.4);
  for (let x = -26; x <= 26; x += 13) for (const z of [-26.3, -38.8]) { far.add(post(0.08, 0.12, 7, 6), 0x8a8a90, M(x, outY, z)); far.add(rbox(1.2, 0.18, 0.4, 0.04), 0x6a6a70, M(x + 0.5, outY + 7, z)); }
  farSign.add(at.quad(sValet, 3.2), 0xffffff, M(-9.5, outY + 3.0, WZ - 3.4)); far.add(post(0.06, 0.06, 2.4, 6), 0x2a2a2e, M(-10.9, outY, WZ - 3.45)); far.add(post(0.06, 0.06, 2.4, 6), 0x2a2a2e, M(-8.1, outY, WZ - 3.45));
  // the power station for the snow, and oil pumps that nod on the dunes
  { const x = -58, z = -105, y = dune(x, z) - 1; far.add(rbox(26, 10, 14, 0.2), 0x9a948a, M(x, y + 5, z)); far.add(rbox(12, 14, 10, 0.2), 0x8a847a, M(x - 9, y + 7, z + 1)); for (const q of [-4, 2, 8]) { far.add(cyl(1.1, 1.5, 26, 10), 0xc8c0b4, M(x + q, y + 13, z - 3)); far.add(cyl(1.15, 1.15, 1.4, 10), 0xd8202c, M(x + q, y + 24, z - 3)); smoke.add(x + q, y + 26.5, z - 3, { n: 7, vel: [-1.2, 2.2, 0.2], size: [2, 9], life: 7, color: 0x4a4644, alpha: 0.5, spread: 1 }); }
    farSign.add(at.quad(sPlant, 14), 0xffffff, M(x - 2, y + 11.5, z + 7.1)); }
  const pumps: THREE.Matrix4[] = []; for (const [x, z] of [[-30, -62], [-12, -92], [26, -66], [70, -130], [44, -100]]) { const y = dune(x, z) - 0.2, s = 1.4; far.add(rbox(5 * s, 0.4, 1.6 * s, 0.05), 0x5a5a60, M(x, y + 0.2, z)); for (const q of [-0.5, 0.5]) far.add(rbox(0.25, 3.6 * s, 0.25, 0.03), 0x3a3a40, M(x, y + 1.8 * s, z + q * s, q * 0.25)); far.add(cyl(0.9 * s, 0.9 * s, 0.3, 12).rotateX(Math.PI / 2), 0xd8202c, M(x - 1.6 * s, y + 1.2 * s, z)); pumps.push(M(x, y + 3.6 * s, z, 0, 0, 0, s)); }
  beam.add(rbox(5.2, 0.4, 0.4, 0.05), 0x2a2a30, M(0.4, 0, 0)); beam.add(extrude([[0, 0.6], [0.5, 0.2], [0.5, -1.0], [0, -1.4]], 0.6, 0.03), 0xd8b048, M(3.0, 0, 0)); beam.add(cyl(0.03, 0.03, 3.2, 4), 0x2a2a30, M(3.5, -1.6, 0));

  // ---------------------------------------------------------------------------------------- the ski school: magic carpet with penguins, the arch, kids and their teacher
  const penguin = (put: (geo: THREE.BufferGeometry, c: number, m: THREE.Matrix4, head?: number) => void, s: number, bib = false) => {
    put(lump(0.3, r, 0.03, 12, 9), 0x16181e, M(0, 0.4, 0, 0, 0, 0, 1, 1.45, 0.92)); put(sph(0.27, 12, 9), 0xf4f6f8, M(0, 0.38, 0.06, 0, 0, 0, 0.92, 1.3, 0.82));
    put(sph(0.2, 12, 9), 0x16181e, M(0, 0.9, 0, 0, 0, 0), 1); put(new THREE.ConeGeometry(0.06, 0.2, 7).rotateX(Math.PI / 2), 0xffa01e, M(0, 0.87, 0.24), 1);
    for (const q of [-1, 1]) { put(sph(0.045, 7, 5), 0xffffff, M(q * 0.08, 0.95, 0.16), 1); put(sph(0.022, 6, 4), 0x0a0a0e, M(q * 0.08, 0.95, 0.2), 1); put(rbox(0.06, 0.34, 0.14, 0.03), 0x16181e, M(q * 0.29, 0.5, 0, 0, 0, q * 0.35)); put(rbox(0.13, 0.04, 0.2, 0.02), 0xffa01e, M(q * 0.11, 0.02, 0.12)); }
    if (bib) put(rbox(0.3, 0.26, 0.02, 0.01), 0xffd21e, M(0, 0.45, 0.28, -0.12)); void s;
  };
  const statue = (x: number, z: number, s: number, ry: number, bib = false) => { const an: P4 = [x, 0, z, 0.02 + r() * 0.96], m = M(x, 0, z, 0, ry, 0, s); penguin((geo, c, q, head = 0) => crowd.add(geo, c, m.clone().multiply(q), { anim: an, head: head * 0.6 }), s, bib); shade.add(x, z, 0.6 * s, 0.5 * s, 0.55); };
  const CX0 = -0.4, CX1 = 5.8, CZ = -10.9;
  { cast.add(rbox(CX1 - CX0 + 0.3, 0.16, 0.95, 0.03), 0x5a6470, M((CX0 + CX1) / 2, 0.08, CZ)); near.add(rbox(CX1 - CX0, 0.03, 0.72, 0.01), 0x1a1c22, M((CX0 + CX1) / 2, 0.17, CZ));
    for (const q of [-0.46, 0.46]) near.add(rbox(CX1 - CX0, 0.08, 0.06, 0.02), 0xffd21e, M((CX0 + CX1) / 2, 0.2, CZ + q));
    for (const [x, c] of [[CX0 - 0.35, 0x2f7ad8], [CX1 + 0.35, 0x2f7ad8]] as [number, number][]) { cast.add(rbox(0.7, 0.5, 1.0, 0.08), c, M(x, 0.25, CZ), { shade: 0.6 }); near.add(sph(0.05, 6, 4), 0x5aff7a, M(x, 0.52, CZ + 0.4), { glow: 3 }); }
    for (let k = 0; k <= 6; k++) cast.add(tube([[CX0 + k * 1.13, 0.16, CZ - 0.5], [CX0 + k * 1.13, 1.35, CZ - 0.5], [CX0 + k * 1.13, 1.35, CZ + 0.5], [CX0 + k * 1.13, 0.16, CZ + 0.5]], 0.025, 8, 4), 0xc8d0da);
    near.add(rbox(CX1 - CX0, 0.02, 1.02, 0.005), 0x9ad8f8, M((CX0 + CX1) / 2, 1.37, CZ)); shade.add((CX0 + CX1) / 2, CZ, CX1 - CX0 + 1, 1.4, 0.45);
    const len = CX1 - CX0; for (let i = 0; i < 4; i++) { const x = CX0 + 0.3 + i * (len / 4); penguin((geo, c, q) => ride.add(geo, c, M(x, 0.19, CZ, 0, Math.PI / 2 - 0.25, 0, 0.62).multiply(q), { anim: [x, 0, 0, 0.5] }), 0.62, true); }
    for (let i = 0; i < 18; i++) { const x = CX0 + i * (len / 18); ride.add(rbox(0.04, 0.012, 0.7, 0.004), 0x3a3e48, M(x, 0.19, CZ), { anim: [x, 0, 0, 0.5] }); } }
  // the arch of the ski school
  { const x = -3.3, z = -10.2, w = 3.0, h = 2.3; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) cast.add(cyl(0.3, 0.3, h / 5, 12), k % 2 ? 0xffffff : 0xd8202c, M(x + (s * w) / 2, (k + 0.5) * (h / 5), z));
    cast.add(tube([[x - w / 2, h, z], [x - w / 4, h + 0.42, z], [x + w / 4, h + 0.42, z], [x + w / 2, h, z]], 0.3, 16, 10), 0x1c4aa8); sign.add(at.quad(sSchool, 2.4), 0xffffff, M(x, h + 0.22, z + 0.31)); shade.add(x, z, w + 0.8, 0.9, 0.5); }
  statue(-5.4, -9.2, 1.05, 0.4); statue(-1.0, -9.0, 0.9, -0.2, true); statue(6.6, -9.4, 1.0, -0.4); statue(2.2, -12.7, 1.1, 0.1); statue(-6.4, -11.8, 0.9, 0.3, true); statue(4.6, -12.9, 0.85, -0.2); statue(1.4, -8.4, 0.8, 0.2, true);
  for (let k = 0; k < 6; k++) { const x = -1.2 + k * 1.4, z = -8.2 - (k % 2) * 0.5; cast.add(cyl(0.022, 0.022, 1.2, 5), k % 2 ? 0x2f7ad8 : 0xd8202c, M(x, 0.6, z, 0, 0, (k % 2 ? 1 : -1) * 0.08)); }
  const kid = (x: number, z: number, ry: number, col: number) => { snowFolk(crowd, x, 0.06, z, 0.5, r, { snow: 0xeef2f8, hat: 'helmet', hatColor: col, robe: col, trim: 0xf2f2ee, hold: 'cheer', ry }); for (const q of [-0.09, 0.09]) near.add(rbox(0.07, 0.03, 0.9, 0.01), pick(r, [0xff5aa8, 0x2f7ad8, 0xffd21e]), M(x + q, 0.03, z + 0.1, 0, ry)); shade.add(x, z, 0.5, 0.6, 0.55); };
  kid(0.2, -12.2, 0.3, 0xff5aa8); kid(1.1, -12.3, 0.1, 0x2f7ad8); kid(3.2, -12.25, -0.1, 0x22b07a); kid(4.0, -12.4, -0.2, 0xffc21e); kid(-3.4, -9.6, 0.4, 0xff8a1e);
  snowFolk(crowd, -1.5, 0, -12.0, 0.95, r, { snow: 0xeef2f8, hat: 'beanie', hatColor: 0xd8202c, robe: 0xd8202c, trim: 0xf2f2ee, hold: 'cheer', mood: 'happy', ry: 0.5 }); shade.add(-1.5, -12.0, 0.9, 0.7, 0.5);

  // ---------------------------------------------------------------------------------------- the barrier, the spectators in rental suits, signs inside
  for (const [x0, x1] of [[-9.6, -3.4], [3.4, 10.4]]) { const n = Math.round((x1 - x0) / 1.25); for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n; cast.add(post(0.03, 0.04, 0.95, 6), 0xc8d0da, M(x, 0, -4.7)); cast.add(cyl(0.12, 0.14, 0.05, 10), 0x3a3e48, M(x, 0.025, -4.7)); if (k) near.add(tube([[x - (x1 - x0) / n, 0.86, -4.7], [x - (x1 - x0) / n / 2, 0.74, -4.7], [x, 0.86, -4.7]], 0.02, 6, 4), 0x1c4aa8); } }
  const fan = (x: number, z: number, s: number, o: FigOpts) => { snowFolk(crowd, x, 0, z, s, r, { snow: 0xeef2f8, ...o }); shade.add(x, z, 0.85 * s, 0.7 * s, 0.5); if (o.hold === 'phone' || o.hold === 'phoneUp') spots.push([x, (o.hold === 'phone' ? 1.3 : 1.7) * s, z + 0.5]); };
  const suit = () => ({ robe: pick(r, SUITS), trim: 0x2a2c34 });
  for (const [x, hold, hat, mood] of [[-8.4, 'mug', 'bobble', 'happy'], [-7.3, 'phoneUp', 'helmet', 'wow'], [-5.4, 'phone', 'muffs', 'wow'], [-3.6, 'mug', 'helmet', 'happy'], [3.3, 'cheer', 'helmet', 'happy'], [4.5, 'phoneUp', 'bobble', 'wow'], [6.2, 'cheer', 'cap', 'angry'], [8.1, 'phone', 'helmet', 'wow'], [9.3, 'mug', 'bobble', 'happy']] as [number, FigOpts['hold'], FigOpts['hat'], FigOpts['mood']][])
    fan(x + (x < 0 ? -0.4 : 0.4), -5.2 - r() * 0.45, 0.82 + r() * 0.12, { hat, hatColor: pick(r, SUITS), ...suit(), hold, mood, ry: Math.atan2(-x, 6) * 0.4});
  const signpost = (s: Slot, x: number, y: number, z: number, w: number, ry = 0, rz = 0) => { const h = w / s.aspect, m = M(x, y, z, -0.03, ry, rz); sign.add(at.quad(s, w, h), 0xffffff, m.clone().multiply(M(0, 0, 0.026))); cast.add(rbox(w + 0.06, h + 0.06, 0.045, 0.015), 0x4a4c58, m); cast.add(rbox(0.06, y - h / 2 + 0.2, 0.05, 0.012), 0x8a96a4, m.clone().multiply(M(0, -h / 2 - (y - h / 2) / 2 + 0.08, -0.02))); shade.add(x, z, w, 0.4, 0.5); };
  signpost(sPrice, -8.0, 1.75, -7.2, 1.5, 0.3); signpost(sEat, -2.9, 1.1, -5.0, 0.62, 0.1, 0.03); signpost(sFridge, -10.6, 2.4 + slope(-10.6), -8.4, 1.6, 0.45); signpost(sBear, 7.4, 1.5, -8.2, 0.9, -0.3);
  { const x = 8.3, z = -8.7; cast.add(rbox(1.4, 0.3, 1.0, 0.05), 0xe8f0f8, M(x, 0.15, z)); cast.add(heap(0.6, 0.55, r, 0.2), 0xf4f8fc, M(x, 0.3, z)); }

  // ---------------------------------------------------------------------------------------- left: the slope with a T-bar lift; right: the door that lets the desert in, a snow gun, the chiller
  { const z = -8.6, tower = (x: number) => { const b = slope(x); cast.add(post(0.12, 0.16, 3.6, 8), 0xc8d0da, M(x, b, z)); cast.add(rbox(1.2, 0.16, 0.2, 0.03), 0xc8d0da, M(x, b + 3.6, z)); return [x, b + 3.45, z] as P3; };
    const t = [tower(-9.8), tower(-14.4), tower(-19), tower(-23.6)]; for (let i = 0; i < 3; i++) near.add(tube([t[i], [(t[i][0] + t[i + 1][0]) / 2, (t[i][1] + t[i + 1][1]) / 2 - 0.12, z], t[i + 1]], 0.015, 6, 3), 0x22262e);
    for (const x of [-12.2, -14.0, -17.4, -21.8]) { const y = slope(x) + 3.4 - 0.05; near.add(cyl(0.012, 0.012, 1.6, 4), 0x22262e, M(x, y - 0.8, z)); near.add(rbox(0.6, 0.06, 0.06, 0.02), 0x3a3e48, M(x, y - 1.6, z)); }
    for (const [x, col] of [[-14.0, 0x2f7ad8], [-21.8, 0xff5aa8]] as [number, number][]) { const y = slope(x); snowFolk(crowd, x - 0.1, y, z + 0.3, 0.8, r, { snow: 0xeef2f8, hat: 'helmet', hatColor: col, robe: col, trim: 0xf2f2ee, hold: 'none', ry: -1.2 }); for (const q of [-0.1, 0.1]) near.add(rbox(1.5, 0.03, 0.08, 0.01), 0xd8202c, M(x - 0.2, y + 0.03 + (0.4 - 0.2) * 0.28, z + 0.3 + q, 0, 0, 0.3)); }
    for (const [x, zz, c] of [[-10.2, -3.2, 0xd8202c], [-11.4, -5.0, 0x2f7ad8], [-12.6, -2.4, 0xd8202c], [-13.8, -4.6, 0x2f7ad8], [-10.8, 0.6, 0x2f7ad8], [-11.6, 2.4, 0xd8202c]] as [number, number, number][]) { const y = slope(x); cast.add(cyl(0.025, 0.025, 1.6, 5), c, M(x, y + 0.8, zz)); near.add(rbox(0.6, 0.4, 0.01, 0.005), c, M(x + 0.3, y + 1.3, zz)); }
    for (let x = -10.2; x > -19; x -= 3.0) { const y = slope(x); snowFolk(crowd, x, y, -11.8 + Math.sin(x) * 0.8, 0.7, r, { snow: 0xeef2f8, hat: 'helmet', hatColor: pick(r, SUITS), robe: pick(r, SUITS), trim: 0xf2f2ee, hold: r() < 0.5 ? 'cheer' : 'phone', ry: 0.3 }); } }
  // the door: sand gets in
  { const x = 10.0, w = 2.3; near.add(rbox(w + 0.3, 0.2, 0.3, 0.03), 0xd8202c, M(x, 3.0, WZ + 0.1)); for (const q of [-1, 0, 1]) near.add(rbox(0.12, 3.0, 0.26, 0.02), 0xd8202c, M(x + (q * w) / 2, 1.5, WZ + 0.1)); glass.add(new THREE.PlaneGeometry(w / 2 - 0.16, 2.8), 0xffe8c8, M(x - w / 4 - 0.25, 1.45, WZ + 0.12)); glass.add(new THREE.PlaneGeometry(w / 2 - 0.16, 2.8), 0xffe8c8, M(x + w / 4, 1.45, WZ + 0.12));
    sign.add(at.quad(sDoor, 1.6), 0xffffff, M(x, 3.55, WZ + 0.3)); near.add(rbox(1.66, 0.6, 0.04, 0.01), 0x6a1010, M(x, 3.55, WZ + 0.27));
    near.add(heap(1.9, 0.22, r, 0.3, 16, 5), 0xe0b070, M(x - 0.6, 0, WZ + 1.3, 0, 0, 0, 1.3, 1, 1)); near.add(heap(0.9, 0.12, r, 0.3, 12, 4), 0xd8a868, M(x - 2.4, 0, WZ + 2.4)); lights.push(lamp(x - 0.2, 1.2, WZ + 1.0, SUNC, 0.6, 4)); }
  // a snow gun on a stand, blowing over the ski school
  { const x = 9.2, z = -6.2, m = M(x, 0, z, 0, 2.5), A = (q: THREE.Matrix4) => m.clone().multiply(q); for (const a of [0, 2.1, 4.2]) cast.add(cyl(0.035, 0.035, 1.6, 5), 0x3a3e48, A(M(Math.cos(a) * 0.4, 0.72, Math.sin(a) * 0.4, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3)));
    cast.add(cyl(0.48, 0.55, 1.0, 18).rotateZ(Math.PI / 2 - 0.25), 0x2f7ad8, A(M(0, 1.45, 0)), { shade: 0.7 }); cast.add(cyl(0.56, 0.56, 0.1, 18).rotateZ(Math.PI / 2 - 0.25), 0x2a2c34, A(M(0.48, 1.58, 0))); fans.push(A(M(-0.45, 1.33, 0, 0, Math.PI / 2, 0)));
    const dir = new THREE.Vector3(Math.cos(0.25), Math.sin(0.25), 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), 2.5), o = new THREE.Vector3(0.55, 1.6, 0).applyMatrix4(m); gun.add(o.x, o.y, o.z, { n: 20, vel: [dir.x * 2.8, dir.y * 2.8 - 0.4, dir.z * 2.8], size: [0.15, 1.6], life: 2.2, color: 0xf4f8ff, alpha: 0.36, spread: 0.2 }); shade.add(x, z, 1.4, 1.2, 0.5); }
  // the chiller: fans on top, frozen pipes to the ceiling
  { const x = 13.6, z = -11.0; cast.add(rbox(3.4, 2.3, 2.2, 0.06), 0xe0e4e8, M(x, 1.15, z), { shade: 0.6 }); for (const q of [-0.8, 0.8]) { cast.add(cyl(0.7, 0.7, 0.3, 16), 0x5a6470, M(x + q, 2.4, z)); fans.push(M(x + q, 2.52, z, -Math.PI / 2)); }
    sign.add(at.quad(sChill, 1.0), 0xffffff, M(x - 0.6, 1.3, z + 1.12)); for (const q of [-0.3, 0.3]) { cast.add(cyl(0.16, 0.16, ceil(z) - 2.3, 10), 0xc8d0da, M(x + 1.2 + q, (ceil(z) + 2.3) / 2, z - 0.6)); near.add(cyl(0.19, 0.19, ceil(z) - 2.9, 10, true), 0xf4f8fc, M(x + 1.2 + q, (ceil(z) + 2.9) / 2 + 0.1, z - 0.6)); } shade.add(x, z, 4, 2.8, 0.6); }

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots, 0xffffff), thaw = new Thaw(noise), surf = { noise, noiseScale: 0.7, noiseAmount: 0.25 }, add = (...o: THREE.Object3D[]) => { group.add(...o); };
  lights.push(lamp(0, 1.4, WZ + 1.5, SUNC, 0.55, 9), lamp(-9.6, 1.4, WZ + 1.5, SUNC, 0.4, 7), lamp(9.6, 1.4, WZ + 1.5, SUNC, 0.4, 7));
  const amb: [number, number] = [0x6a7a9a, 0.18], skyL: [number, number] = [0x9ab0d8, 0.14];
  for (const b of [near, cast, sign, crowd, ride, ac]) b.bake(lights, amb, skyL); hall.bake(lights, [0x5a6a88, 0.55], [0x8a9ac0, 0.2], 0.5);
  const SUN: [number, number, number, number, number] = [0.5, 0.7, 0.5, 0xfff0d0, 0.62]; far.bake([], [0xffe8d0, 0.38], [0xd8ecff, 0.26], 0.3, [SUN]); farSign.bake([], [0xffffff, 1.05]); beam.bake([], [0xffe0b8, 0.72], [0xfff4e0, 0.3], 0.4, [SUN]);
  const floorMat = litMat({ noise, noiseScale: 0.4, noiseAmount: 0.12, bump: [0.8, 0.6], rough: 0.6, env: 0.25, glitter: 0.9 }), lit = litMat({ ...surf, rim: 0xffc890, rimPower: 0.22, shake: life.shake, env: 0.35, snow: 0.35, snowFrom: 0.7, snowColor: 0xf4f8fc });
  thaw.floor(floorMat, { mode: 'snow', ground: [0xd8b070, 0x9a9a9e], slush: 0xb4c0cc, water: 0x3a6a9a, sky: 0xd4e4f0, scale: 0.36 }); thaw.props(lit);
  const glassMat = litMat({ rough: 0.05, env: 1.2, transparent: true, opacity: 0.1, side: THREE.DoubleSide }); glassMat.depthWrite = false;
  const frostTex = (() => { const [c, q] = canvas(256, 128); const l = q.createLinearGradient(0, 0, 0, 128); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.55, 'rgba(235,246,255,0.25)'); l.addColorStop(1, 'rgba(240,250,255,0.85)'); q.fillStyle = l; q.fillRect(0, 0, 256, 128); q.strokeStyle = 'rgba(255,255,255,0.32)'; q.lineWidth = 1; for (let i = 0; i < 70; i++) { const x = r() * 256, y = 128 - r() * r() * 100, l = 3 + r() * 8; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; q.beginPath(); q.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } } for (let i = 0; i < 400; i++) { q.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.3})`; const y = 128 - r() * r() * 90; q.fillRect(r() * 256, y, 1.5, 1.5); } for (let i = 0; i < 40; i++) { q.fillStyle = 'rgba(255,255,255,0.18)'; q.fillRect(r() * 256, r() * 70, 1.2, 20 + r() * 40); } const t = tex(c); return t; })();
  const frostMat = unlitMat({ map: frostTex, transparent: true, fog: false }); frostMat.depthWrite = false;
  add(snowFloor.lit(floorMat), hall.unlit(unlitMat({ noise, noiseScale: 0.5, noiseAmount: 0.2 })), near.lit(lit, 'receive'), cast.lit(lit, 'both'), sign.lit(litMat({ map: at.tex, rough: 0.6, env: 0.2, alphaTest: 0.4, shake: life.shake })));
  add(far.unlit(unlitMat({ noise, noiseScale: 0.3, noiseAmount: 0.22 })), farSign.unlit(unlitMat({ map: at.tex })), crowd.lit(litMat({ ...surf, noiseAmount: 0.15, crowd: life.crowd, rim: 0xffc890, rimPower: 0.4, rimNarrow: 2.4, rough: 0.35, env: 0.5 }), 'none'));
  const beltU = { value: new THREE.Vector3(CX0, CX1 - CX0, 0) }, rideM = ride.lit(litMat({ belt: beltU, rough: 0.3, env: 0.6, rim: 0xffc890, rimPower: 0.3 }), 'none');
  const acM = ac.lit(litMat({ ...surf, rough: 0.45, env: 0.4 }), 'none'), ledM = ledB.unlit(unlitMat({ map: ledTex }));
  const glassM = glass.lit(glassMat, 'none'), frostM = frost.unlit(frostMat), sunM = sunB.unlit(unlitMat({ additive: true, color: SUNC, opacity: 1 })); glassM.renderOrder = 2; frostM.renderOrder = 2.5; sunM.renderOrder = 0.6; (sunM.material as THREE.MeshBasicMaterial).color.setHex(SUNC).multiplyScalar(0.22);
  add(rideM, acM, ledM, glassM, frostM, sunM, ...ducts, shade.build(0x1a2a4a), halo.mesh, mist.build(), exhaust.build(), smoke.build(), gun.build(), life.flash);
  // fans of the AC, the snow gun and the chiller: one instanced rotor
  const rotorB = new Batch(); for (let k = 0; k < 5; k++) rotorB.add(rbox(0.5, 0.11, 0.015, 0.01), 0x8a96a4, M(0, 0, 0, 0, 0, (k / 5) * Math.PI * 2).multiply(M(0.24, 0, 0, 0.35))); rotorB.add(cyl(0.07, 0.07, 0.06, 10).rotateX(Math.PI / 2), 0x3a3e48); rotorB.bake([], [0xb0c0d8, 0.5]);
  const rotorMat = unlitMat({}), rotors = new THREE.InstancedMesh(rotorB.unlit(rotorMat).geometry, rotorMat, fans.length); rotors.frustumCulled = false; add(rotors);
  const beamMat = unlitMat({}), beams = new THREE.InstancedMesh(beam.unlit(beamMat).geometry, beamMat, pumps.length); beams.frustumCulled = false; add(beams);
  // heat shimmer over the car park
  const T = { value: 0 }, haze = new THREE.Mesh(new THREE.PlaneGeometry(90, 6), new THREE.ShaderMaterial({ uniforms: { t: T, n: { value: noise } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v; varying vec3 w; void main() { v = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'varying vec2 v; varying vec3 w; uniform float t; uniform sampler2D n; void main() { float a = texture2D(n, vec2(w.x * 0.05, w.y * 0.09 - t * 0.12)).g, b = texture2D(n, vec2(w.x * 0.21 + a * 0.3, w.y * 0.5 - t * 0.4)).r; float k = smoothstep(0.0, 0.25, v.y) * smoothstep(1.0, 0.3, v.y) * smoothstep(0.45, 0.8, b); gl_FragColor = vec4(vec3(1.0, 0.72, 0.4) * k * 0.07, 1.0); }' }));
  haze.position.set(0, outY + 2.7, -17.5); haze.renderOrder = 1; add(haze);
  const flakes = new Motes({ count: 170, min: [-11, 0, -12], max: [11, 4.6, 3.5], vel: [0.04, -0.45, 0.02], size: 0.032, color: 0xffffff, additive: false, alpha: 0.85, wobble: 0.25, seed: 31 });
  const sand = new Motes({ count: 70, min: [5.5, 0.02, WZ + 0.3], max: [10.5, 0.6, WZ + 4], vel: [-0.9, 0.05, 0.25], size: 0.022, color: 0xd8a868, additive: false, alpha: 0.9, wobble: 0.12, seed: 33 }); add(flakes.mesh, sand.mesh);
  const sky = new Sky({ noise, top: 0x2a6ac8, mid: 0x7ab0e0, low: 0xfff0d0, span: 0.22, moon: { az: 0.2, el: 0.07, r: 0.05, color: 0xfffae0, power: 8, halo: 2.2 }, clouds: { lit: 0xfff8ec, dark: 0xf0e0c8, cover: 0.86, scale: 0.9, speed: 0.002 } }); add(sky.mesh);

  // ---------------------------------------------------------------------------------------- real lights: the hall lamps from above, the desert from behind
  const key = keyLight(group, 0xeef6ff, 2.5, -2.8, 9, 6.2), hemi = new THREE.HemisphereLight(0xcfe4ff, 0xe8f0f8, 1.05), back = new THREE.DirectionalLight(SUNC, 0.9); back.position.set(3, 3.5, -10); add(hemi, back, back.target);
  const q = new THREE.Matrix4(), spin = new THREE.Matrix4();
  let roar = 0, thawV = 0, bill = 1284559.12, rate = 21.7, stop = 0, way = 0, speed = 1, lastLed = 0, flick = 0, angle = 0;
  pumps.forEach((m, i) => beams.setMatrixAt(i, m)); beams.instanceMatrix.needsUpdate = true;
  return {
    group, key, fog: { color: 0xf4e2c0, near: 45, far: 320 }, background: new THREE.Color(0xf4e2c0), rim: 0xffc890,
    grade: { exposure: 0.96, saturation: 1.1, shadows: 0xdde8ff, highlights: 0xfff2e2, bloom: 0.85 },
    update(dt, time) {
      life.update(dt, time, key.target.position.x); thaw.update(time); T.value = time; halo.update(time); mist.update(time); exhaust.update(time); smoke.update(time); gun.update(time); flakes.update(time); sand.update(time); sky.update(time);
      roar = Math.max(0, roar - dt * (0.5 + roar)); const hot = 0.4 + thawV * 1.3;
      // the AC: louder with every hit and the warmer it gets; the ducts swell, the units shake
      mist.u.uGain.value = 0.5 + hot * 0.6 + roar * 2.6; gun.u.uGain.value = 1 + roar * 1.2 + (life.ko > 0 ? 1 : 0);
      acM.position.set(Math.sin(time * 71) * 0.012 * roar, Math.sin(time * 53) * 0.018 * roar, 0); ducts.forEach((d, i) => { const k = 1 + roar * 0.22 + Math.sin(time * (1.7 + i * 0.4)) * 0.02 * hot; d.scale.set(1, k, k); });
      angle += dt * (9 + hot * 6 + roar * 30); fans.forEach((m, i) => { rotors.setMatrixAt(i, q.copy(m).multiply(spin.makeRotationZ(angle * (i % 2 ? 1 : -1.13) + i))); }); rotors.instanceMatrix.needsUpdate = true;
      pumps.forEach((m, i) => { const a = Math.sin(time * 1.3 + i * 1.7) * 0.22; beams.setMatrixAt(i, q.copy(m).multiply(spin.makeRotationZ(a))); }); beams.instanceMatrix.needsUpdate = true;
      // the magic carpet stops on a knock-out; the lamps flicker when the power runs short
      stop = Math.max(0, stop - dt); speed += ((stop > 0 ? 0 : 1) - speed) * Math.min(1, dt * (stop > 0 ? 5 : 0.8)); way += dt * 0.42 * speed; beltU.value.z = way;
      flick = Math.max(0, flick - dt); halo.mesh.visible = !(flick > 0 && Math.sin(time * 47) * Math.sin(time * 13) > 0.2);
      // the boards: the bill runs, every hit costs extra, the inside warms with the thaw
      bill += dt * (rate + roar * 900 + thawV * 120); if (time - lastLed > 0.2) { lastLed = time; drawLed(-4 + thawV * 26 + roar * 0.6 + Math.sin(time * 0.7) * 0.15, 49.2 + thawV * 2.5 + Math.sin(time * 0.31) * 0.4, bill); }
    },
    react(e, x) { life.react(e, x); if (e === 'light') roar = Math.max(roar, 0.25); else if (e === 'heavy') roar = Math.max(roar, 0.8); else if (e === 'super') { roar = 1.3; flick = 0.5; } else if (e === 'ko') { roar = 1.8; flick = 1.2; stop = 3.5; } else if (e === 'round' || e === 'intro') roar = Math.max(roar, 0.5); },
    setThaw(v) { thaw.set(v); thawV = v; flakes.mesh.visible = v < 0.6; frostMat.opacity = Math.max(0, 1 - v * 1.4); frostM.visible = v < 0.7; },
    dispose() { disposeAll(group, [noise, at.tex, ledTex, frostTex, key.shadow.map ?? key]); },
  };
}

const smooth01 = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const smoothN = (x: number, a: number, b: number) => smooth01((x - a) / (b - a));
