// Front Yard, Suburbia: a front garden at night. Across the road four identical houses fight the light-decoration war, the
// neighbours film everything and the home owners' association is watching from the air.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import {
  Atlas, BODY, Batch, Glows, HAND, M, Motes, canvas, cyl, disposeAll, extrude, grime, keyLight, lathe, litMat, post, rbox, shaft, sph, tex, text, textBlock, tube, unlitMat,
  type BakeLight, type Slot,
} from './common-b.ts';
import { BULB, Bulbs, Contacts, Life, Puffs, Sky, cable, fir, floor, gift, heap, icicles, lamp, lump, mixHex, noiseTex, phoneLight, pick, pillow, rng, sagging, snowFolk, starPts, type FigOpts, type P3, type P4 } from './kit.ts';
import { Thaw } from './thaw.ts';

const PARTY = [0xff3848, 0xffc22e, 0x35f06a, 0x3f7bff, 0xff4fd2, 0x44e6ff], WARM = 0xffb25e;
const S = 0.86, HZ = -10.4, HOUSES = [-8.95, -2.65, 3.65, 9.95];

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(24), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.8): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const card = (w: number, h: number) => { g.fillStyle = 'rgba(70,40,15,0.16)'; for (let i = 0; i < w; i += 5) g.fillRect(i, 0, 2, h); g.fillStyle = 'rgba(60,35,15,0.35)'; g.fillRect(w * 0.48, 0, 3, h); g.strokeStyle = 'rgba(50,28,10,0.5)'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); };
  const sHoa = board(300, 226, '#c9d3cc', (w, h) => {
    g.fillStyle = '#0d5a3c'; g.fillRect(0, 0, w, 52); g.strokeStyle = '#0d5a3c'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    text(g, 'HOA NOTICE 114 b', w / 2, 29, w - 40, 32, { color: '#fff' }); text(g, 'FUN IS LIMITED', w / 2, 88, w - 34, 54, { color: '#16202c' }); text(g, 'TO 22:00', w / 2, 146, w - 60, 66, { color: '#d8202c' });
    text(g, 'Laughter: max. 35 dB. Violence: see appendix.', w / 2, 200, w - 34, 20, { color: '#2a3a44', font: BODY });
  });
  const sSame = board(400, 168, '#b98a52', (w, h) => { card(w, h); text(g, 'SAME', w * 0.63, h * 0.54, w * 0.62, 148, { color: '#1a130f', font: HAND }); g.strokeStyle = '#1a130f'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(96, 88); g.lineTo(22, 92); g.moveTo(52, 62); g.lineTo(20, 92); g.lineTo(54, 120); g.stroke(); });
  const sWin = board(330, 120, '#1c2a58', (w, h) => { g.strokeStyle = '#ffcf4a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'THIS IS NOT A COMPETITION', w / 2, 46, w - 30, 46, { color: '#fff3c8' }); text(g, 'WE ARE WINNING', w / 2, 91, w - 40, 30, { color: '#ffcf4a', font: BODY }); });
  const sSale = board(190, 200, '#d5d2c6', (w) => { g.fillStyle = '#d8202c'; g.fillRect(0, 0, w, 92); text(g, 'FOR SALE', w / 2, 48, w - 20, 62); text(g, 'Reason:', w / 2, 116, w - 20, 30, { color: '#222', font: BODY }); text(g, 'THEM', w / 2 + 18, 158, w - 70, 58, { color: '#d8202c' }); g.fillStyle = '#d8202c'; g.beginPath(); g.moveTo(14, 160); g.lineTo(44, 138); g.lineTo(44, 182); g.fill(); });
  const sLost = board(150, 196, '#efe9d4', (w) => {
    text(g, 'LOST', w / 2, 30, w - 16, 52, { color: '#1a1a22' }); g.save(); g.translate(w / 2, 96); g.rotate(-0.4); g.fillStyle = '#ff7a1a'; g.beginPath(); g.moveTo(-48, 8); g.quadraticCurveTo(-30, -20, 40, -16); g.quadraticCurveTo(52, 0, 40, 16); g.quadraticCurveTo(-10, 20, -48, 8); g.fill();
    g.strokeStyle = '#2f9c45'; g.lineWidth = 6; for (const q of [-12, 0, 12]) { g.beginPath(); g.moveTo(44, 0); g.lineTo(64, q * 1.3); g.stroke(); } g.restore(); text(g, 'answers to "nose"', w / 2, 146, w - 16, 25, { color: '#333', font: HAND }); text(g, 'REWARD: 3 COAL', w / 2, 176, w - 14, 24, { color: '#c0202c', font: BODY });
  });
  const sDead = at.slot(176, 176, (_, w, h) => { g.fillStyle = '#f2b21c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a160c'; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 4); text(g, 'DEAD', 0, -30, 140, 56, { color: '#1a160c' }); text(g, 'END', 0, 28, 140, 56, { color: '#1a160c' }); g.restore(); text(g, '', 0, 0, 1, 1); });
  const sBaby = board(128, 128, '#f6cf2a', (w) => { text(g, 'SNOWBABY', w / 2, 38, w - 14, 34, { color: '#1a160c' }); text(g, 'ON BOARD', w / 2, 70, w - 14, 34, { color: '#1a160c' }); text(g, '(asleep. shhh.)', w / 2, 102, w - 14, 20, { color: '#1a160c', font: BODY }); });
  const sPlate = board(150, 44, '#e9eef4', (w, h) => { g.fillStyle = '#1c55b8'; g.fillRect(0, 0, 20, h); text(g, 'BRRR 24', w / 2 + 8, h / 2 + 2, w - 40, 36, { color: '#141a2a' }); }, 0.5);
  const sWash = at.slot(260, 84, (_, w, h) => { text(g, 'SHOVEL ME', w / 2, h / 2, w - 12, 74, { color: '#18204a', font: HAND }); });
  const sBills = board(170, 60, '#c0283a', (w, h) => text(g, 'BILLS ONLY', w / 2, h / 2 + 2, w - 16, 46, { color: '#fff' }), 0.5);
  const sQuiet = board(220, 148, '#cfcab8', (w, h) => { g.strokeStyle = '#d8202c'; g.lineWidth = 9; g.strokeRect(5, 5, w - 10, h - 10); text(g, 'FIGHT', w / 2, 52, w - 30, 66, { color: '#1a1a22' }); text(g, 'QUIETLY', w / 2, 106, w - 30, 54, { color: '#d8202c' }); });
  const sBins = ['PAPER', 'PLASTIC', 'REGRETS'].map((s, i) => board(120, 44, ['#2f6bd0', '#e0b01c', '#3a3a46'][i], (w, h) => text(g, s, w / 2, h / 2 + 2, w - 12, 34, { color: '#fff' }), 0.5));
  // windows: warm rooms with somebody in them, seen from far away
  const win = (w: number, h: number, kind: number) => at.slot(w, h, () => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, kind === 3 ? '#31417c' : '#ffcf7a'); l.addColorStop(1, kind === 3 ? '#1b2550' : '#e8792c'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const man = (x: number, k: number, c = '#3a1a24') => { g.fillStyle = c; g.beginPath(); g.arc(x, h * 0.98, 34 * k, 0, 7); g.arc(x, h * 0.98 - 46 * k, 22 * k, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 14 * k, h * 0.98 - 48 * k); g.lineTo(x + 40 * k, h * 0.98 - 44 * k); g.lineTo(x + 14 * k, h * 0.98 - 40 * k); g.fill(); };
    if (kind === 0) { man(w * 0.32, 1.1); man(w * 0.72, 0.8); g.fillStyle = '#7ce4ff'; g.fillRect(w * 0.48, h * 0.42, 14, 24); g.fillRect(w * 0.86, h * 0.6, 11, 19); }
    if (kind === 1) { g.fillStyle = '#1f4a2c'; g.beginPath(); g.moveTo(w * 0.7, h * 0.16); g.lineTo(w * 0.95, h); g.lineTo(w * 0.45, h); g.fill(); for (let i = 0; i < 14; i++) { g.fillStyle = pick(r, ['#ff5048', '#ffe070', '#60e0ff']); g.fillRect(w * (0.56 + r() * 0.26), h * (0.45 + r() * 0.5), 5, 5); } man(w * 0.25, 0.9); }
    if (kind === 2) { man(w * 0.5, 1.35); g.fillStyle = '#3a1a24'; g.fillRect(w * 0.28, h * 0.2, w * 0.44, 10); g.fillRect(w * 0.36, h * 0.06, w * 0.28, 26); }
    if (kind === 3) { man(w * 0.5, 1.2, '#0e1430'); g.fillStyle = '#ffd24a'; g.fillRect(w * 0.4, h * 0.42, 9, 5); g.fillRect(w * 0.54, h * 0.42, 9, 5); }
    g.fillStyle = kind === 3 ? '#26326a' : '#b8382e'; for (const q of [0, 1]) { g.beginPath(); g.moveTo(q * w, 0); g.lineTo(q ? w * 0.74 : w * 0.26, 0); g.quadraticCurveTo(q ? w * 0.9 : w * 0.1, h * 0.5, q * w, h * 0.8); g.fill(); }
    g.fillStyle = '#39406e'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, h * 0.44, w, 7);
  });
  const wins = [win(190, 130, 0), win(190, 130, 1), win(190, 130, 2), win(190, 130, 3)];
  const sDoor = at.slot(96, 176, (_, w, h) => { g.fillStyle = '#8c2a34'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a1c28'; for (const [x, y, a, b] of [[12, 16, 30, 60], [54, 16, 30, 60], [12, 96, 30, 66], [54, 96, 30, 66]]) g.fillRect(x, y, a, b); g.strokeStyle = '#2c7a40'; g.lineWidth = 11; g.beginPath(); g.arc(w / 2, 56, 23, 0, 7); g.stroke(); g.fillStyle = '#ffcf4a'; g.fillRect(w - 16, 88, 8, 12); g.fillStyle = '#e23a3a'; g.fillRect(w / 2 - 12, 74, 24, 13); });

  // ---------------------------------------------------------------------------------------- batches
  const near = new Batch(), cast = new Batch(), far = new Batch(), sign = new Batch(), farSign = new Batch(), crowd = new Batch(), beams = new Batch();
  const bulbs = new Bulbs(), show = new Bulbs(), halo = new Glows(90), pools = new Glows(16, true, 1.6), shade = new Contacts(), puffs = new Puffs(noise), spots: P3[] = [];
  const lights: BakeLight[] = [
    lamp(-0.1, 1.45, -2.15, WARM, 1.35, 3.3), lamp(1.45, 1.45, -2.15, WARM, 1.35, 3.3), lamp(-7.3, 2.9, -2.6, 0xff9440, 2, 5.6), lamp(2.75, 0.2, -1.1, 0xfff0c0, 1.0, 1.5),
    lamp(-4.4, 2.6, -5.4, 0xff46c0, 1.9, 5), lamp(-1.6, 2.6, -5.6, 0x3fc8ff, 1.5, 5), lamp(-6.8, 1.8, -5.5, 0x8a6bff, 1.3, 4), lamp(4.4, 2, -5.8, 0xffa050, 0.8, 4), lamp(7.6, 1.3, -2.2, 0x44ff8a, 1.1, 2.6), lamp(8.2, 0.9, 1.2, 0xff5fae, 1.2, 2.4),
  ];

  // ---------------------------------------------------------------------------------------- ground
  const bank = (x: number, z: number) => { const gate = Math.min(1, Math.max(0, (Math.abs(x - 0.67) - 0.85) / 0.7)); return (0.38 + 0.08 * Math.sin(x * 1.7) + 0.05 * Math.sin(x * 4.1)) * Math.exp(-Math.pow((z + 3.25) / 0.62, 2)) * gate; };
  const ground = (x: number, z: number) => {
    const side = Math.max(0, Math.abs(x) - 7.4), back = Math.max(0, -z - 1.25), n = Math.sin(x * 2.3 + z) * Math.cos(z * 3.1 - x * 0.7);
    return bank(x, z) + Math.min(0.5, side * side * 0.16) + (z > -3 ? Math.min(0.09, back * 0.09) * (0.7 + 0.5 * n) : 0) + (z > 1.5 ? (z - 1.5) * 0.05 * (1 + n) : 0);
  };
  const rows = [5.2, 4.1, 3.4, 2.8, 2.3, 1.9, 1.5, 1.2, 0.9, 0.6, 0.3, 0, -0.3, -0.6, -0.9, -1.2, -1.45, -1.7, -1.95, -2.2, -2.45, -2.7, -2.95, -3.2, -3.45, -3.7, -3.95, -4.3, -4.7, -5.2, -5.8, -6.5, -7.3, -8.3, -9.5, -11, -13, -17, -24];
  const snowA = new THREE.Color(0x8fa6e4), road = new THREE.Color(0x2c3466), tmp = new THREE.Color(), track = (x: number, z: number, q: number) => Math.exp(-Math.pow((z - (0.12 + q * 0.62 + 0.25 * Math.sin(x * 0.9 + q * 2))) / 0.16, 2));
  const lawn = new Batch().add(floor(-17, 17, rows, 0.26, ground, (x, z, c) => {
    c.copy(snowA).multiplyScalar(0.74); const t = 0.2 * Math.max(track(x, z, 0), track(x, z, -0.7), 0.8 * track(x * 1.3 + 2, z, 0.6)); c.multiplyScalar(1 - t);
    const st = Math.min(1, Math.max(0, (-z - 4.0) * 2)) * Math.min(1, Math.max(0, (z + 7.1) * 1.6)); c.lerp(road, st * (0.72 + 0.2 * Math.sin(z * 7)));
    if (z < -7) c.lerp(tmp.setHex(0x7088d0), 0.4);
  }), 0xffffff);
  // path of slabs from the gate to the camera
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) { const z = -2.25 + i * 0.63; lawn.add(rbox(0.6 + r() * 0.06, 0.05, 0.56, 0.035), mixHex(0x6a76aa, 0x525d94, r()), M(0.38 + j * 0.64 + (r() - 0.5) * 0.04, -0.008 + r() * 0.006, z, 0, (r() - 0.5) * 0.08)); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = -2.2 + r() * 1.1, q = 0.06 + r() * 0.09; near.add(lump(q, r, 0.2, 7, 5), 0x95aae8, M(0.69 + s * (0.78 + r() * 0.16), q * 0.3, z, 0, r() * 6)); }

  // ---------------------------------------------------------------------------------------- fence, gate, lamps
  const wood = 0x46508c;
  for (let x = -7.35; x < 7.4; x += 0.27) {
    if (x > -0.2 && x < 1.5) continue; const h = 0.62 + (r() - 0.5) * 0.05, y = ground(x, -2.4) - 0.04, tilt = (r() - 0.5) * 0.07;
    near.add(rbox(0.155, h, 0.045, 0.02), mixHex(wood, 0x2c3468, r() * 0.7), M(x, y + h / 2, -2.4, 0, 0, tilt), { shade: 0.4 }); near.add(lump(0.092, r, 0.1, 7, 4), 0xa9bcf2, M(x - tilt * h / 2, y + h + 0.012, -2.4, 0, 0, 0, 1, 0.62, 0.75));
  }
  for (const [a, b] of [[-7.45, -0.1], [1.45, 7.45]]) for (const y of [0.24, 0.5]) near.add(rbox(b - a, 0.07, 0.04, 0.015), 0x343d74, M((a + b) / 2, y, -2.44));
  for (const x of [-0.12, 1.46]) {
    cast.add(rbox(0.26, 1.02, 0.26, 0.04), 0x3a4378, M(x, 0.51, -2.4), { shade: 0.5 }); cast.add(rbox(0.34, 0.07, 0.34, 0.025), 0x4b5692, M(x, 1.04, -2.4));
    near.add(rbox(0.2, 0.26, 0.2, 0.02), 0xffc777, M(x, 1.22, -2.4), { glow: 2.3 }); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) near.add(rbox(0.03, 0.28, 0.03, 0.008), 0x1b2148, M(x + p * 0.1, 1.22, -2.4 + q * 0.1));
    near.add(new THREE.ConeGeometry(0.2, 0.15, 4).rotateY(Math.PI / 4), 0x1b2148, M(x, 1.42, -2.4)); near.add(pillow(0.3, 0.3, 0.11, r, 0.02), 0xb4c6f6, M(x, 1.43, -2.4)); near.add(pillow(0.34, 0.34, 0.07, r, 0.02), 0xb4c6f6, M(x, 1.08, -2.4));
    halo.add(x, 1.24, -2.25, 1.9, 1.9, 0xffa34a, 0.42, 0.06); pools.add(x, 0.025, -1.7, 3, 2.2, 0xff9440, 0.1); shade.add(x, -2.38, 0.6, 0.6, 0.6);
  }
  // "lost" poster on the gate post, bell string over the gate
  sign.add(at.quad(sLost, 0.2), 0xd8dcf0, M(1.46, 0.72, -2.26, -0.03, 0, 0.06));
  const arch: P3[] = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [0.67 - Math.cos(a) * 0.79, 1.2 + Math.sin(a) * 0.92, -2.42]; }); near.add(tube(arch, 0.035, 20, 6), 0x29406a); bulbs.line(arch.map((p) => [p[0], p[1], p[2] + 0.05] as P3), 0.115, [0xffd27a, 0xff5a50], { size: 0.13, mode: BULB.chase, phase: (i, n) => (i / n) * 3 });

  // ---------------------------------------------------------------------------------------- things on the lawn
  const signpost = (s: Slot, x: number, y: number, z: number, w: number, o: { legs?: number; ry?: number; rz?: number; frame?: number } = {}) => {
    const h = w / s.aspect, m = M(x, y, z, -0.04, o.ry ?? 0, o.rz ?? 0); sign.add(at.quad(s, w, h), 0xb4bed2, m.clone().multiply(M(0, 0, 0.026))); cast.add(rbox(w + 0.06, h + 0.06, 0.045, 0.015), o.frame ?? 0x3a4272, m);
    for (const q of o.legs === 1 ? [0] : [-0.36, 0.36]) cast.add(rbox(0.055, y - h / 2 + 0.12, 0.05, 0.012), 0x4a3a3a, m.clone().multiply(M(q * w, -h / 2 - (y - h / 2) / 2 + 0.05, -0.02))); near.add(pillow(w + 0.06, 0.09, 0.09, r, 0.015), 0xb4c6f6, m.clone().multiply(M(0, h / 2 + 0.035, 0))); shade.add(x, z, w * 1.1, 0.4, 0.6);
  };
  signpost(sHoa, 2.75, 0.86, -1.75, 1.16, { ry: -0.12, rz: 0.015 });
  near.add(cyl(0.07, 0.05, 0.1, 8).rotateX(-0.9), 0x1b2148, M(2.75, 0.06, -1.32)); halo.add(2.75, 0.1, -1.3, 0.5, 0.35, 0xfff2c8, 0.7); halo.add(2.75, 0.8, -1.66, 1.6, 1.2, 0xfff2c8, 0.07);
  // mailbox that cannot take any more
  { const x = -1.9, z = -1.72; cast.add(rbox(0.1, 0.8, 0.1, 0.02), 0x4a3a3a, M(x, 0.4, z, 0, 0, 0.08), { shade: 0.5 }); const m = M(x - 0.03, 0.97, z, 0, 0.45, 0.08);
    cast.add(extrude([[-0.17, -0.15], [0.17, -0.15], [0.17, 0.05], [0.13, 0.15], [0.06, 0.2], [-0.06, 0.2], [-0.13, 0.15], [-0.17, 0.05]], 0.62, 0.02), 0xb02a3c, m); sign.add(at.quad(sBills, 0.5), 0xffffff, m.clone().multiply(M(0.197, -0.03, 0, 0, Math.PI / 2)));
    near.add(pillow(0.36, 0.66, 0.15, r, 0.02), 0xb4c6f6, m.clone().multiply(M(0, 0.18, 0))); near.add(rbox(0.34, 0.03, 0.28, 0.01), 0x8c1f30, m.clone().multiply(M(0, -0.2, 0.42, 0.5))); near.add(rbox(0.02, 0.24, 0.09, 0.008), 0xffc93c, m.clone().multiply(M(0.2, 0.2, -0.16)));
    for (let i = 0; i < 11; i++) near.add(rbox(0.2, 0.012, 0.13, 0.004), pick(r, [0xd9dcf0, 0xc8cff0, 0xf0d6a8, 0xe9b8b8]), m.clone().multiply(M((r() - 0.5) * 0.14, -0.1 + i * 0.022, 0.3 + r() * 0.14, (r() - 0.5) * 0.5, (r() - 0.5) * 0.8, (r() - 0.5) * 0.4)));
    for (let i = 0; i < 13; i++) near.add(rbox(0.2, 0.012, 0.13, 0.004), pick(r, [0xc9cfea, 0xb4bfe6, 0xe6cc9a, 0xe0a8a8]), M(x + (r() - 0.35) * 1.1, 0.03 + r() * 0.03, z + 0.25 + r() * 0.35, (r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3)); shade.add(x, z, 0.9, 0.7, 0.5); }
  // shovels in a heap, gnome, presents, sledge
  cast.add(heap(0.75, 0.42, r), 0x93a9e8, M(5.35, -0.02, -1.75)); shade.add(5.35, -1.7, 1.9, 1.3, 0.45);
  const shovel = (x: number, z: number, rz: number, c: number, ry = 0) => { const m = M(x, 0.25, z, -0.12, ry, rz); cast.add(cyl(0.022, 0.022, 1.1, 7), 0x9a6a3a, m.clone().multiply(M(0, 0.62, 0))); cast.add(rbox(0.2, 0.045, 0.045, 0.015), c, m.clone().multiply(M(0, 1.18, 0))); cast.add(rbox(0.36, 0.4, 0.035, 0.015), c, m.clone().multiply(M(0, 0.02, 0.01, 0.12))); };
  shovel(5.1, -1.7, 0.2, 0xff6a24, 0.2); shovel(5.6, -1.85, -0.26, 0x2fa8d8, -0.3);
  const gnome = (x: number, z: number, s: number, coat: number, hat: number) => { const m = M(x, 0.02, z, 0, (r() - 0.5) * 0.8, 0, s); cast.add(lathe([[0.2, 0], [0.22, 0.16], [0.17, 0.34], [0.08, 0.42]], 12), coat, m, { shade: 0.6 }); cast.add(sph(0.13, 10, 7), 0xc8876a, m.clone().multiply(M(0, 0.47, 0.02))); cast.add(new THREE.ConeGeometry(0.16, 0.42, 11), hat, m.clone().multiply(M(0, 0.72, 0, -0.12))); near.add(new THREE.ConeGeometry(0.13, 0.28, 9).rotateX(Math.PI), 0xb9c6ee, m.clone().multiply(M(0, 0.34, 0.11, 0.2))); near.add(sph(0.04, 7, 5), 0xd86a4a, m.clone().multiply(M(0, 0.47, 0.16))); shade.add(x, z, 0.7, 0.6, 0.5); };
  gnome(-3.35, -1.55, 1, 0x2f7ac0, 0xc8323c); gnome(-3.75, -1.8, 0.8, 0x3a8a4a, 0xe0a020); gnome(6.5, -1.6, 1.05, 0x7a3fb0, 0xd8323c);
  gift(cast, 4.25, 0, -1.85, 0.42, 0.34, 0.4, 0x2f8fe8, 0xffc93c, 0.4); gift(cast, 4.62, 0, -1.65, 0.28, 0.22, 0.28, 0xd8323c, 0xe8ecff, -0.3); shade.add(4.4, -1.75, 1, 0.8, 0.5);

  // ---------------------------------------------------------------------------------------- left end: minivan under snow
  { const m = M(-9.75, 0, -0.35, 0, 0.16, 0), car = 0x2c5f92, at2 = (q: THREE.Matrix4) => m.clone().multiply(q);
    cast.add(extrude([[-2.2, 0.35], [2.15, 0.35], [2.25, 0.75], [1.95, 1.02], [1.25, 1.14], [0.72, 1.78], [-1.95, 1.84], [-2.2, 1.2]], 1.75, 0.07), car, m); for (const x of [-1.4, 1.4]) { cast.add(cyl(0.36, 0.36, 0.26, 16).rotateX(Math.PI / 2), 0x14172c, at2(M(x, 0.36, 0.84))); near.add(cyl(0.19, 0.19, 0.04, 10).rotateX(Math.PI / 2), 0x8a97c4, at2(M(x, 0.36, 0.985))); }
    for (const [x, w] of [[-1.35, 0.86], [-0.35, 0.86]]) { near.add(rbox(w, 0.5, 0.03, 0.04), 0x1a2450, at2(M(x, 1.42, 0.945))); near.add(rbox(w * 0.9, 0.16, 0.02, 0.02), 0x8fa6e4, at2(M(x, 1.25, 0.965))); } near.add(extrude([[0.2, 1.2], [1.05, 1.2], [0.66, 1.66], [0.2, 1.67]], 0.03, 0.01), 0x1a2450, at2(M(0, 0, 0.945)));
    near.add(rbox(0.03, 0.2, 0.34, 0.02), 0xfff0c8, at2(M(2.24, 0.82, 0.58))); near.add(rbox(4.5, 0.12, 0.05, 0.03), 0x1b2a52, at2(M(0, 0.46, 0.95))); cast.add(pillow(2.95, 1.95, 0.4, r, 0.05), 0xa9bdf2, at2(M(-0.6, 1.84, 0))); cast.add(pillow(1.15, 1.8, 0.22, r, 0.03), 0xa9bdf2, at2(M(1.62, 1.04, 0, 0, 0, -0.1))); cast.add(pillow(0.85, 1.7, 0.16, r, 0.02), 0xa0b4ee, at2(M(0.98, 1.42, 0, 0, 0, -0.86)));
    near.add(rbox(1.7, 0.46, 0.06, 0.03), 0x92a8e6, at2(M(-0.95, 0.86, 0.93))); sign.add(at.quad(sWash, 1.5), 0xffffff, at2(M(-0.95, 0.87, 0.967, 0, 0, 0.03))); sign.add(at.quad(sBaby, 0.3), 0xffffff, at2(M(-1.62, 1.5, 0.975, 0, 0, Math.PI / 4))); sign.add(at.quad(sPlate, 0.46), 0xffffff, at2(M(2.29, 0.5, 0, 0, Math.PI / 2)));
    cast.add(heap(1.1, 0.75, r), 0x93a9e8, M(-8.15, -0.05, -1.15)); near.add(heap(0.9, 0.34, r), 0x93a9e8, M(-8.5, -0.04, 1.35)); shade.add(-9.6, -0.3, 5, 2.6, 0.75, 0.16); shovel(-8.0, -1.0, 0.16, 0xd8323c, 0.5); }
  // street lamp
  { const x = -7.45, z = -3.15; cast.add(post(0.045, 0.07, 2.9, 8), 0x27305f, M(x, 0, z)); near.add(tube([[x, 2.85, z], [x + 0.05, 3.1, z + 0.05], [x + 0.35, 3.2, z + 0.15]], 0.035, 8, 6), 0x27305f); near.add(cyl(0.1, 0.22, 0.14, 12), 0x27305f, M(x + 0.4, 3.14, z + 0.17)); near.add(sph(0.12, 10, 6), 0xffc27a, M(x + 0.4, 3.07, z + 0.17, 0, 0, 0, 1, 0.6, 1), { glow: 3 });
    near.add(pillow(0.4, 0.4, 0.14, r, 0.03), 0xb4c6f6, M(x + 0.4, 3.2, z + 0.17)); halo.add(x + 0.4, 3.02, z + 0.3, 2.4, 2.4, 0xff9a48, 0.4, 0.05); beams.add(shaft(0.16, 1.5, 3, 16), 0xff9a48, M(x + 0.4, 3.05, z + 0.17), { glow: 0.16 }); pools.add(x + 0.6, 0.03, -2.3, 4.2, 3, 0xff9440, 0.22); }
  // right end: everything that the snow plough did not want, dead end
  cast.add(heap(1.9, 1.45, r, 0.2, 20, 8), 0x93a9e8, M(9.75, -0.1, -1.15)); cast.add(heap(1.2, 0.85, r, 0.2), 0x8ba2e2, M(8.55, -0.06, -2.1)); cast.add(heap(1.1, 0.6, r, 0.2), 0x93a9e8, M(9.2, -0.05, 0.75)); for (let i = 0; i < 9; i++) cast.add(lump(0.14 + r() * 0.17, r, 0.26, 7, 5), 0x9db2ee, M(8.1 + r() * 1.5, 0.12 + r() * 0.5, -1.4 + r() * 1.8, r() * 3, r() * 3));
  cast.add(rbox(0.07, 2.1, 0.07, 0.015), 0x8a97c4, M(8.75, 1.05, -0.95, 0, 0, -0.1)); sign.add(at.quad(sDead, 0.72), 0xffffff, M(8.83, 1.72, -0.89, 0, -0.12, Math.PI / 4 - 0.1)); cast.add(rbox(0.74, 0.74, 0.025, 0.06), 0x2a2f52, M(8.83, 1.72, -0.91, 0, -0.12, Math.PI / 4 - 0.1)); near.add(heap(0.42, 0.28, r), 0xb4c6f6, M(8.85, 2.16, -0.92));
  for (let i = 0; i < 3; i++) { const x = 7.35 + i * 0.5, z = -1.95 + i * 0.12; cast.add(cyl(0.2, 0.16, 0.66, 12), [0x2a55a0, 0xb08a1c, 0x34343f][i], M(x, 0.36, z, 0, 0, [0, 0.04, -0.12][i]), { shade: 0.55 }); cast.add(cyl(0.225, 0.225, 0.05, 12), [0x3566bc, 0xc89c24, 0x44444f][i], M(x, 0.71, z, 0, 0, [0, 0.04, 0.25][i])); near.add(heap(0.21, 0.12, r, 0.1, 10, 4), 0xb4c6f6, M(x, 0.735, z)); sign.add(at.quad(sBins[i], 0.3), 0xffffff, M(x, 0.4, z + 0.2)); }
  shade.add(7.85, -1.85, 2, 0.9, 0.7);
  // bush with lights in the right foreground, hedge in the left one
  for (const [x, z, q] of [[8.3, 1.75, 0.42], [8.85, 1.6, 0.5], [-8.7, 2.0, 0.4]]) { cast.add(lump(q, r, 0.14, 12, 8), 0x1f4a4a, M(x, q * 0.62, z), { shade: 0.4 }); near.add(pillow(q * 1.5, q * 1.4, 0.18, r, 0.02), 0xa9bdf2, M(x, q * 1.28, z)); for (let i = 0; i < 16; i++) { const a = r() * 6.28, e = r() * 1.1; bulbs.add(x + Math.cos(a) * Math.cos(e) * q * 1.12, q * 0.62 + Math.sin(e) * q * 0.9, z + Math.abs(Math.sin(a)) * Math.cos(e) * q * 1.12, pick(r, PARTY), 0.12, BULB.twinkle, r(), 0.9); } }

  // ---------------------------------------------------------------------------------------- houses
  const D = -2.4;   // depth of the ridge
  const snowRoof: [number, number][] = [[-0.6, 2.4], [-0.68, 2.55], [-0.52, 2.78], [0.5, 3.36], [2.2, 4.5], [2.5, 4.56], [4.6, 3.25], [5.5, 2.6], [5.4, 2.42], [2.4, 4.22], [-0.45, 2.44]], chevron: [number, number][] = [[-1.72, 1.92], [-1.78, 2.08], [-1.58, 2.34], [-0.12, 3.66], [0.12, 3.66], [1.58, 2.34], [1.78, 2.08], [1.72, 1.92], [1.6, 1.9], [0, 3.32], [-1.6, 1.9]];
  HOUSES.forEach((hx, i) => {
    const H = M(hx, 0.1, HZ, 0, 0, 0, S), A = (q: THREE.Matrix4) => H.clone().multiply(q), wall = 0x53609f, trim = 0x8d9dd8, sn = 0xa3b8f2, side = M(0, 0, 0, 0, Math.PI / 2);
    far.add(extrude([[0, 0], [0, 2.5], [2.4, 4.15], [4.9, 2.5], [4.9, 0]], 5.5, 0), wall, A(side)); for (let k = 0; k < 9; k++) far.add(rbox(5.54, 0.25, 0.07, 0.02), mixHex(wall, k % 2 ? 0x46528e : 0x5f6db0, 0.7), A(M(0, 0.2 + k * 0.27, 0.03, 0.07)));
    for (const x of [-2.74, 2.74]) far.add(rbox(0.2, 2.5, 0.2, 0.03), trim, A(M(x, 1.25, 0.04))); far.add(rbox(5.7, 0.22, 0.2, 0.03), 0x333c70, A(M(0, 0.1, 0.05))); far.add(rbox(6.05, 0.16, 0.16, 0.04), trim, A(M(0, 2.42, 0.5))); far.add(extrude(snowRoof, 5.95, 0.07), sn, A(side), { shade: 0.5 }); for (let k = 0; k < 8; k++) far.add(heap(0.36 + r() * 0.3, 0.2 + r() * 0.1, r, 0.2, 9, 3), sn, A(M(-2.6 + k * 0.74, 2.52 + r() * 0.1, 0.36, 0.5)));
    // porch with gable
    far.add(extrude([[-1.4, 2.0], [0, 3.3], [1.4, 2.0]], 1.0, 0), 0x5f6db0, A(M(-1.3, 0, 0.45))); far.add(extrude(chevron, 1.35, 0.05), sn, A(M(-1.3, 0, 0.5)), { shade: 0.85 }); far.add(rbox(2.95, 0.14, 0.14, 0.03), trim, A(M(-1.3, 2.0, 1.0)));
    for (const x of [-2.5, -0.1]) far.add(rbox(0.17, 1.95, 0.17, 0.03), trim, A(M(x, 1.0, 0.95))); far.add(rbox(2.9, 0.2, 1.2, 0.04), 0x39437c, A(M(-1.3, 0.1, 0.5))); farSign.add(at.quad(sDoor, 0.92, 1.7), 0xffffff, A(M(-1.3, 1.05, 0.1)), { glow: i === 3 ? 0.3 : 0.75 }); far.add(rbox(1.1, 1.86, 0.06, 0.02), trim, A(M(-1.3, 1.08, 0.06)));
    far.add(cyl(0.3, 0.3, 0.06, 14).rotateX(Math.PI / 2), trim, A(M(-1.3, 2.62, 0.97))); far.add(cyl(0.22, 0.22, 0.06, 14).rotateX(Math.PI / 2), i === 3 ? 0x33427e : 0xffb85a, A(M(-1.3, 2.62, 0.99)), { glow: i === 3 ? 0.6 : 1.5 });
    // big window
    farSign.add(at.quad(wins[[1, 0, 2, 3][i]], 1.78, 1.2), 0xffffff, A(M(1.35, 1.38, 0.13)), { glow: i === 3 ? 1 : 1.25 }); for (const [x, y, w, h] of [[1.35, 2.04, 2.06, 0.16], [1.35, 0.73, 2.06, 0.18], [0.4, 1.38, 0.15, 1.3], [2.3, 1.38, 0.15, 1.3]]) far.add(rbox(w, h, 0.16, 0.03), trim, A(M(x, y, 0.14))); far.add(pillow(2.1, 0.26, 0.17, r, 0.02), sn, A(M(1.35, 0.82, 0.2))); for (const x of [0.12, 2.58]) far.add(rbox(0.32, 1.3, 0.06, 0.02), 0x37427e, A(M(x, 1.38, 0.1)));
    far.add(rbox(0.6, 1.5, 0.6, 0.05), 0x5a4a7c, A(M(1.6, 4.2, D))); far.add(rbox(0.72, 0.16, 0.72, 0.04), 0x6d5c94, A(M(1.6, 4.95, D))); far.add(pillow(0.74, 0.74, 0.2, r, 0.03), sn, A(M(1.6, 5.0, D))); if (i !== 3) puffs.add(hx + 1.6 * S, 4.5, HZ + D * S, { n: 7, vel: [0.16, 0.36, 0], size: [0.3, 1.5], life: 6, color: 0x7482c4, alpha: 0.3 });
    icicles(far, hx - 2.5 * S, hx + 2.5 * S, 0.1 + 2.36 * S, HZ + 0.55 * S, 0.22, r, 0x9cc0ff, 0.2); if (i !== 3) halo.add(hx + 1.35 * S, 0.1 + 1.35 * S, HZ + 0.4, 2.8, 2.2, 0xff9a48, 0.14); pools.add(hx + 1.1, 0.06, HZ + 1.5, 3.4, 2.4, 0xff9440, i === 3 ? 0.03 : 0.2);
  });
  const roofLine = (hx: number, y: number): P3[] => [[hx - 2.98 * S, y, HZ + 0.66 * S], [hx + 2.98 * S, y, HZ + 0.66 * S]], gable = (hx: number, e = 0): P3[] => [[hx - 3.02 * S, 0.1 + 1.98 * S, HZ + 1.3 * S], [hx - 1.3 * S, 0.1 + (3.56 + e) * S, HZ + 1.3 * S], [hx + 0.42 * S, 0.1 + 1.98 * S, HZ + 1.3 * S]];
  // A: warm white, tasteful, desperate
  { const hx = HOUSES[0]; bulbs.line(roofLine(hx, 2.22), 0.16, 0xffc878, { size: 0.24 }); bulbs.line(gable(hx), 0.16, 0xffc878, { size: 0.24 }); for (let i = 0; i < 34; i++) { const x = hx - 2.5 + i * 0.152; for (let k = 0; k < 1 + (i * 7) % 4; k++) bulbs.add(x, 2.1 - k * 0.13, HZ + 0.6, 0x7cc4ff, 0.17, BULB.twinkle, r()); }
    const s = M(hx + 1.5, 1.6, HZ + 2.2, 0, 0.05); farSign.add(at.quad(sWin, 2.3), 0xffffff, s, { glow: 0.95 }); far.add(rbox(2.4, 0.95, 0.07, 0.03), 0x2b3468, M(hx + 1.5, 1.6, HZ + 2.15, 0, 0.05)); for (const q of [-0.8, 0.8]) far.add(rbox(0.08, 1.4, 0.08, 0.02), 0x3a3048, M(hx + 1.5 + q, 0.6, HZ + 2.12)); halo.add(hx + 1.5, 1.6, HZ + 2.4, 3, 1.6, 0xffe0a0, 0.1); }
  // B: far too much
  { const hx = HOUSES[1], z = HZ + 0.72 * S; const run = (i: number, n: number) => (i / n) * 5;
    show.line(roofLine(hx, 2.26), 0.15, PARTY, { size: 0.3, mode: BULB.chase, phase: run, power: 1.15 }); show.line(gable(hx), 0.15, PARTY, { size: 0.3, mode: BULB.chase, phase: run, power: 1.15 }); show.line(gable(hx, -0.32).map((p) => [p[0], p[1] - 0.16, p[2]] as P3), 0.12, 0xffe27a, { size: 0.17 });
    for (const x of [-2.74, 2.74]) show.line([[hx + x * S, 0.5, HZ + 0.2], [hx + x * S, 2.1, HZ + 0.2]], 0.15, PARTY, { size: 0.27, mode: BULB.chase, phase: run }); for (const [a, b] of [[0.36, 0.7], [2.34, 0.7]]) show.line([[hx + a * S, 0.1 + b * S, HZ + 0.26], [hx + a * S, 0.1 + 2.1 * S, HZ + 0.26]], 0.1, 0x44e6ff, { size: 0.14 }); show.line([[hx + 0.36 * S, 0.1 + 2.1 * S, HZ + 0.26], [hx + 2.34 * S, 0.1 + 2.1 * S, HZ + 0.26]], 0.1, 0x44e6ff, { size: 0.14 });
    // net of lights on the roof
    for (let a = 0; a <= 17; a++) for (let b = 0; b <= 4; b++) { const t = (b + 0.5 * (a % 2)) / 4.6, q = a / 17; show.add(hx + (q - 0.5) * 5.6 * S, 0.1 + (2.86 + t * 1.7) * S, HZ + (0.5 - t * 2.7) * S, PARTY[(a + b) % 6], 0.36, BULB.chase, q * 2 + b * 0.16, 1.5); }
    far.add(rbox(3.2, 0.74, 0.07, 0.04), 0x0d1030, M(hx + 1.0, 2.86, HZ + 1.22, -0.05)); show.write('HO HO HO', hx + 1.02, 2.6, HZ + 1.32, 0.45, 0xff5548, { size: 0.13, power: 1.5, px: 8 }); show.line([[hx - 0.56, 2.52, HZ + 1.3], [hx + 2.56, 2.52, HZ + 1.3], [hx + 2.56, 3.2, HZ + 1.27], [hx - 0.56, 3.2, HZ + 1.27], [hx - 0.56, 2.52, HZ + 1.3]], 0.11, 0xffd23c, { size: 0.16, mode: BULB.chase, phase: (i, n) => (i / n) * 8 });
    // reindeer that jumps in three pictures over the porch
    const deer: [number, number][][] = [[[-0.5, 0.02], [-0.2, 0.08], [0.3, 0.06], [0.47, 0.12], [0.6, 0.42], [0.86, 0.36], [0.66, 0.28], [0.52, -0.02], [0.35, -0.1], [-0.42, -0.12], [-0.5, 0.02]], [[0.6, 0.42], [0.54, 0.62], [0.4, 0.72]], [[0.56, 0.56], [0.68, 0.74]], [[0.45, -0.02], [0.72, -0.1], [0.92, -0.3]], [[0.38, -0.06], [0.62, -0.22], [0.74, -0.42]], [[-0.46, -0.04], [-0.72, -0.2], [-0.98, -0.24]], [[-0.42, -0.1], [-0.62, -0.32], [-0.86, -0.42]], [[-0.5, 0.02], [-0.62, 0.12]]];
    for (let f = 0; f < 3; f++) { const a = 0.45 - f * 0.42, ox = hx - 2.55 + f * 0.62, oy = 3.08 + (f === 1 ? 0.28 : 0), k = 0.62; for (const l of deer) show.line(l.map((p) => [ox + (p[0] * Math.cos(a) - p[1] * Math.sin(a)) * k, oy + (p[0] * Math.sin(a) + p[1] * Math.cos(a)) * k, HZ + 1.25] as P3), 0.085, 0xffe9a8, { size: 0.15, mode: BULB.frames, phase: () => f, power: 1.2 }); show.add(ox + (0.86 * Math.cos(a) - 0.36 * Math.sin(a)) * k, oy + (0.86 * Math.sin(a) + 0.36 * Math.cos(a)) * k, HZ + 1.27, 0xff2a2a, 0.36, BULB.frames, f, 1.8); }
    // star on the ridge, candy canes, arcs in the garden
    const st = starPts(5, 0.62, 0.27); st.push(st[0]); for (const k of [1, 0.62]) show.line(st.map((p) => [hx - 1.1 + p[0] * k, 4.2 + p[1] * k, HZ + D * S * 0.8] as P3), 0.1, k === 1 ? 0xffd23c : 0xfff2c0, { size: 0.24, mode: BULB.blink, phase: () => k / 2 });
    for (const x of [-2.4, -1.7, 0.4, 1.1, 1.8, 2.5]) { const p = Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * Math.PI; return [hx + x + 0.14 - Math.cos(a) * 0.14, 1.25 + Math.sin(a) * 0.16, HZ + 2.4] as P3; }); far.add(tube([[hx + x, 0.1, HZ + 2.4], [hx + x, 1.25, HZ + 2.4], ...p.slice(1)], 0.05, 18, 6), 0xff5a66, undefined, { glow: 0.8 }); show.line([[hx + x, 0.3, HZ + 2.46], [hx + x, 1.25, HZ + 2.46]], 0.16, [0xffffff, 0xff4250], { size: 0.12, mode: BULB.blink, phase: () => x }); }
    show.line(gable(hx, 0.05).slice(0, 2), 0.3, 0xffffff, { size: 0.22, mode: BULB.broken }); halo.add(hx - 0.6, 3.3, HZ - 2.5, 10, 6, 0xff5ad0, 0.2); halo.add(hx - 1.6, 1.6, z, 5, 4, 0x4ab0ff, 0.16); halo.add(hx + 1.2, 2.9, z + 0.5, 4.6, 2.6, 0xff4a3a, 0.14); for (const [x, c] of [[-2.4, 0xff46c0], [-0.4, 0x3fc8ff], [1.8, 0xffb03c]]) pools.add(hx + x, 0.05, HZ + 1.7, 3.6, 3.4, c, 0.4); }
  // C: one bulb, one sign
  { const hx = HOUSES[2], q = M(hx + 0.35, 2.95, HZ + 1.0, -0.1, 0, -0.035); farSign.add(at.quad(sSame, 2.5), 0xffffff, q, { glow: 1.05 }); far.add(rbox(2.54, 1.08, 0.05, 0.01), 0x6a4a2a, M(hx + 0.35, 2.95, HZ + 0.95, -0.1, 0, -0.035)); for (const x of [-0.8, 0.9]) far.add(rbox(0.07, 1.2, 0.07, 0.02), 0x6a4a3a, M(hx + 0.35 + x, 2.5, HZ + 0.9, -0.2)); far.add(rbox(0.5, 0.14, 0.02, 0.004), 0x9aa0b0, M(hx - 0.7, 3.4, HZ + 1.04, -0.1, 0, 0.7), { glow: 0.6 });
    cable(far, [[hx + 1.95, 3.1, HZ + 0.6], [hx + 1.75, 3.75, HZ + 1.0], [hx + 1.3, 3.72, HZ + 1.35]], 0.018); bulbs.add(hx + 1.3, 3.62, HZ + 1.4, 0xffdf9a, 0.42, BULB.broken, 0.3, 1.6); halo.add(hx + 0.9, 3.3, HZ + 1.35, 3.2, 2.2, 0xffd890, 0.16, 0.2); }
  // D: gives up
  { const hx = HOUSES[3], q = M(hx - 1.55, 1.5, HZ + 2.3, 0, -0.08); farSign.add(at.quad(sSale, 1.15), 0xffffff, q, { glow: 0.8 }); far.add(rbox(1.22, 1.28, 0.06, 0.02), 0x8d9dd8, M(hx - 1.55, 1.5, HZ + 2.25, 0, -0.08)); far.add(rbox(0.1, 2.3, 0.1, 0.02), 0x8d9dd8, M(hx - 2.25, 1.15, HZ + 2.22)); }
  // cables between the houses, second row of roofs and trees behind
  cable(far, sagging([HOUSES[0] + 2.6, 2.3, HZ], [HOUSES[1] - 2.6, 2.25, HZ], 0.35), 0.014); bulbs.line(sagging([HOUSES[0] + 2.6, 2.26, HZ + 0.1], [HOUSES[1] - 2.6, 2.2, HZ + 0.1], 0.35), 0.2, PARTY, { size: 0.16, mode: BULB.twinkle });
  for (let i = 0; i < 22; i++) { const x = -19 + i * 1.75 + r() * 0.9, z = -15.5 - r() * 6; fir(far, x, z, 3.4 + r() * 2.6, 0x27447c, r, 4); } for (const [x, z, h] of [[-5.8, -11.6, 3.9], [0.5, -11.9, 3.5], [6.85, -11.5, 4.1], [-12.3, -11, 4.2], [13.4, -11, 4]]) fir(far, x, z, h, 0x2a5a72, r, 5);
  for (let i = 0; i < 9; i++) { const x = -22 + i * 5.4 + r(), z = -27 - r() * 4; far.add(rbox(4.4, 3, 3, 0.02), 0x33407f, M(x, 1.5, z)); far.add(extrude([[-2.6, 2.9], [0, 4.9], [2.6, 2.9], [2.5, 2.6], [-2.5, 2.6]], 3.2, 0.05), 0x7f93da, M(x, 0, z)); for (const q of [-1, 0.3, 1.2]) if (r() < 0.75) far.add(rbox(0.6, 0.7, 0.05, 0.01), 0xffb85a, M(x + q, 1.8, z + 1.54), { glow: 1.1 }); }

  // ---------------------------------------------------------------------------------------- inflatables and neighbours
  const blow = (x: number, z: number, ph: number, f: (put: (geo: THREE.BufferGeometry, c: number, q: THREE.Matrix4, k?: number) => void) => void, s = 1) => { const an: P4 = [x, 0.05, z, ph], m = M(x, 0.05, z, 0, 0, 0, s); f((geo, c, q, k = 0.42) => crowd.add(geo, c, m.clone().multiply(q), { anim: an, glow: k })); shade.add(x, z, 2 * s, 1.5 * s, 0.6); };
  blow(-5.25, -5.0, 2.31, (p) => {
    p(lathe([[0.5, 0], [0.86, 0.25], [1, 0.8], [0.92, 1.35], [0.62, 1.8], [0.3, 1.98]], 20), 0xd0243a, M()); p(new THREE.TorusGeometry(0.985, 0.11, 8, 24), 0x191326, M(0, 0.95, 0, Math.PI / 2)); p(rbox(0.42, 0.34, 0.16, 0.05), 0xffc93c, M(0, 0.95, 1.03), 0.7); p(sph(0.5, 16, 12), 0xe39a78, M(0, 2.1, 0.06)); p(lump(0.5, r, 0.12, 14, 10), 0xa9b8ea, M(0, 1.83, 0.22, 0, 0, 0, 1, 1.05, 0.8)); p(sph(0.12, 10, 8), 0xd8503c, M(0, 2.12, 0.56)); for (const q of [-1, 1]) { p(sph(0.06, 8, 6), 0x11131f, M(q * 0.17, 2.27, 0.49)); p(sph(0.36, 14, 10), 0xd0243a, M(q * 1.0, 1.45, 0.16, 0, 0, q * 0.55, 0.75, 1.5, 0.8)); p(sph(0.2, 10, 8), 0x191326, M(q * 1.32, 1.02, 0.28)); }
    p(new THREE.ConeGeometry(0.47, 0.95, 16), 0xd0243a, M(0.1, 2.83, 0, -0.1, 0, -0.22)); p(new THREE.TorusGeometry(0.44, 0.12, 8, 18), 0xa9b8ea, M(0, 2.42, 0.02, Math.PI / 2 - 0.1)); p(sph(0.17, 10, 8), 0xa9b8ea, M(0.3, 3.3, -0.04));
  }, 0.98);
  blow(6.35, -5.1, 2.77, (p) => {
    const sk = 0x2f9c4c; p(sph(0.85, 18, 12), sk, M(0, 1.05, 0, 0, 0, 0.2, 0.95, 1.15, 0.85)); p(sph(0.5, 14, 10), 0xd6c472, M(-0.22, 0.98, 0.42, 0, 0, 0.15, 0.9, 1.3, 0.75)); for (const q of [-1, 1]) { p(sph(0.36, 12, 8), sk, M(0.1 + q * 0.42, 0.36, 0.15, 0, 0, 0, 0.9, 1.05, 1.35)); p(sph(0.12, 8, 6), sk, M(-0.62, 1.42, 0.4 + q * 0.17, 0, 0, 0.8, 1.6, 0.7, 0.7)); }
    p(sph(0.52, 16, 12), sk, M(-0.32, 2.16, 0.05, 0, 0, 0.1, 1.15, 0.9, 0.85)); p(sph(0.36, 14, 10), sk, M(-0.86, 2.02, 0.07, 0, 0, 0.05, 1.3, 0.72, 0.95)); p(rbox(0.7, 0.07, 0.5, 0.03), 0xd8e0ff, M(-0.9, 1.86, 0.12), 0.6); p(sph(0.4, 12, 8), sk, M(0.75, 0.6, -0.1, 0, 0, -0.5, 1.7, 0.6, 0.6)); for (const q of [-1, 1]) { p(sph(0.12, 10, 8), 0xe8ecff, M(-0.5, 2.42, 0.05 + q * 0.3), 0.6); p(sph(0.06, 8, 6), 0x11131f, M(-0.58, 2.43, 0.08 + q * 0.39)); }
    for (let i = 0; i < 5; i++) p(new THREE.ConeGeometry(0.12, 0.24, 5), 0xff8a2c, M(0.5 + i * 0.14, 2.2 - i * 0.42, -0.02, 0, 0, -1.1 - i * 0.1)); p(new THREE.ConeGeometry(0.34, 0.7, 14), 0xd0243a, M(-0.15, 2.92, 0.02, 0, 0, -0.3)); p(new THREE.TorusGeometry(0.33, 0.09, 8, 16), 0xa9b8ea, M(-0.22, 2.62, 0.03, Math.PI / 2, 0.15)); p(sph(0.13, 8, 6), 0xa9b8ea, M(0.0, 3.26, 0.02));
  }, 0.98);
  for (const [x, z] of [[-5.25, -5], [6.35, -5.1]]) { crowd.add(cyl(0.9, 1.0, 0.12, 16), 0x191b34, M(x, 0.08, z)); for (const q of [-1, 1]) cable(far, [[x + q * 0.9, 1.6, z], [x + q * 1.7, 0, z + 0.4]], 0.012, 0x8a97c4); halo.add(x, 1.6, z - 0.2, 4.6, 4.6, x < 0 ? 0xff4a4a : 0x4aff8a, 0.1); }

  const folk = (x: number, dz: number, s: number, o: FigOpts) => { const z = -3.2 + dz, y = ground(x, z) - 0.05; snowFolk(crowd, x, y, z, s, r, o); shade.add(x, z, 0.9 * s, 0.7 * s, 0.5, 0, y + 0.1); if (o.hold === 'phone' || o.hold === 'phoneUp') { lights.push(phoneLight(x, y + (o.hold === 'phone' ? 1.18 : 1.4) * s, z + 0.42 * s)); spots.push([x, y + (o.hold === 'phone' ? 1.3 : 1.7) * s, z + 0.5]); } };
  folk(-6.75, 0.0, 0.86, { hat: 'curlers', hatColor: 0xff7ab8, robe: 0x3a5cae, hold: 'phone' }); folk(-5.95, 0.12, 0.6, { hat: 'bobble', hatColor: 0xffb020, scarf: 0x2fa8d8, hold: 'cheer' }); folk(-4.55, -0.05, 0.92, { hat: 'cap', hatColor: 0x0f7a50, robe: 0xc8cc2c, trim: 0xe8ecff, hold: 'sign', mood: 'angry', sign: (m, o) => { sign.add(at.quad(sQuiet, 0.66), 0xffffff, m.clone().multiply(M(0, 0, 0.016)), o); sign.add(rbox(0.68, 0.46, 0.02, 0.006), 0x9a8a70, m, o); } });
  folk(-3.5, 0.06, 0.8, { hat: 'santa', scarf: 0x35b060, hold: 'phone' }); folk(-2.75, -0.1, 0.9, { hat: 'none', scarf: 0xc83a5a, hold: 'mug', mood: 'wow' }); folk(-1.55, 0.05, 0.64, { hat: 'beanie', hatColor: 0x8a4ad0, hold: 'phoneUp' });
  folk(2.35, 0.02, 0.84, { hat: 'muffs', hatColor: 0xff5a8a, scarf: 0x7a4ad0, hold: 'phone' }); folk(3.35, -0.08, 0.92, { hat: 'curlers', hatColor: 0x6ae0ff, robe: 0xa83a78, hold: 'mug', trim: 0xffc93c }); folk(4.15, 0.1, 0.6, { hat: 'bobble', hatColor: 0x35c070, hold: 'cheer' }); folk(5.0, -0.02, 0.9, { hat: 'top', hatColor: 0x1c1c30, scarf: 0xd8323c, hold: 'phoneUp' }); folk(5.85, 0.05, 0.76, { hat: 'bucket', hatColor: 0x8a97c4, hold: 'phone' }); folk(6.9, -0.05, 0.88, { hat: 'beanie', hatColor: 0xff7a1e, robe: 0x4a4a8a, mood: 'wow', hold: 'none' });
  for (const p of [[-7.6, 1.7, 0], [0.4, 2.1, -6], [7.4, 1.9, 0]] as P3[]) spots.push([p[0], p[1], -3 + p[2]]);

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots), surf = { noise, noiseScale: 0.7, noiseAmount: 0.42 };
  const amb: [number, number] = [0x33448f, 0.3], sky: [number, number] = [0x6f8be0, 0.16];
  for (const b of [near, cast, sign]) b.bake(lights, amb, sky); lawn.bake(lights, undefined, undefined, 0.6); crowd.bake(lights, amb, sky);
  const hl: BakeLight[] = [lamp(HOUSES[1] - 2.2, 2.4, HZ + 3, 0xff46c0, 2.1, 5), lamp(HOUSES[1] + 0.4, 2.2, HZ + 3, 0x3fc8ff, 1.7, 5), lamp(HOUSES[1] + 2.6, 2.6, HZ + 3, 0xffa03c, 2, 5), lamp(HOUSES[2] + 0.9, 3.5, HZ + 2, 0xffd890, 1.5, 3), lamp(HOUSES[0] + 1.6, 1.7, HZ + 3, 0xffc070, 1.3, 4.5), lamp(HOUSES[0] - 1.6, 2, HZ + 2, 0xffc070, 1.2, 4), ...HOUSES.slice(0, 3).map((x) => lamp(x - 1.3 * S, 1.6, HZ + 0.9, 0xffa050, 1.6, 1.9))];
  far.bake(hl, [0x3a4a96, 0.55], [0x6a82d8, 0.5], 0.35, [[0.35, 0.75, 0.5, 0x8fb0ff, 0.42]]); farSign.bake(hl, [0xffffff, 0.8]);
  const add = (...o: THREE.Object3D[]) => { group.add(...o); };
  const lit = litMat({ ...surf, snow: 0.75, snowColor: 0x9db2ee, rim: 0x7fa4ff, rimPower: 0.34, shake: life.shake, env: 0.25 });
  const lawnMat = litMat({ noise, noiseScale: 0.35, noiseAmount: 0.3, bump: [0.55, 2.6], glitter: 2.4, rough: 0.94, env: 0.15 }), thaw = new Thaw(noise);
  thaw.floor(lawnMat, { ground: [0x3e5a2c, 0x4a3a2a], slush: 0x7a84a0, water: 0x0e1430, sky: 0x5a6ab0 }); thaw.props(lit);
  add(lawn.lit(lawnMat), near.lit(lit, 'receive'), cast.lit(lit, 'both'), sign.lit(litMat({ map: at.tex, rough: 0.75, shake: life.shake, env: 0.15, alphaTest: 0.4, noise, noiseAmount: 0.12, crowd: life.crowd })));
  add(far.unlit(unlitMat({ ...surf, noiseScale: 0.4, noiseAmount: 0.34, rim: 0x6c8cff, rimPower: 0.16 })), farSign.unlit(unlitMat({ map: at.tex })), crowd.lit(litMat({ ...surf, noiseAmount: 0.2, crowd: life.crowd, color: 0xb4b8d6, rim: 0xff86d8, rimPower: 0.4, rimNarrow: 2.6, rough: 0.6, env: 0.25 }), 'none'));
  const contact = shade.build(), beamMesh = beams.unlit(unlitMat({ additive: true, side: THREE.DoubleSide })); beamMesh.renderOrder = 3; add(contact, beamMesh, bulbs.build(), show.build(), halo.mesh, pools.mesh, puffs.build(), life.flash);

  // two searchlights on the roof of house B
  const search = [0, 1].map((i) => { const b = new Batch().add(shaft(0.12, 2.2, 17, 14).rotateX(Math.PI), i ? 0x6ad8ff : 0xff8ad8, undefined, { glow: 0.2 }), m = b.unlit(unlitMat({ additive: true, side: THREE.DoubleSide })); m.position.set(HOUSES[1] + (i ? 1.9 : -1.9), 3.5, HZ - 1.6); m.renderOrder = -1; add(m); return m; });
  // reindeer that has lost its air: tries to get up and gives up
  const flat = new Batch(); { const c = 0x8a5a34; flat.add(lump(0.5, r, 0.18, 14, 9), c, M(0, 0.2, 0, 0, 0, 0, 1.35, 0.42, 0.8)); flat.add(lump(0.3, r, 0.14, 12, 8), c, M(-0.72, 0.17, 0.18, 0, 0, 0.1, 1.15, 0.6, 0.9)); flat.add(sph(0.11, 10, 7), 0xff3a3a, M(-1.05, 0.2, 0.27), { glow: 0.9 }); for (const q of [-1, 1]) { flat.add(sph(0.07, 8, 6), 0xd9dcf0, M(-0.82, 0.32, 0.2 + q * 0.12)); flat.add(rbox(0.07, 0.02, 0.02, 0.005), 0x11131f, M(-0.88, 0.33, 0.24 + q * 0.12, 0, 0, 0.3)); flat.add(tube([[-0.6, 0.3, 0.1 + q * 0.14], [-0.5, 0.36, 0.1 + q * 0.4], [-0.62, 0.3, 0.1 + q * 0.6]], 0.035, 6, 5), 0xd6a04a); flat.add(sph(0.16, 9, 6), c, M(0.55 + q * 0.06, 0.1, q * 0.42, 0, q * 0.5, 0, 2, 0.5, 0.7)); } flat.bake(lights, amb, sky); }
  const deer = flat.lit(litMat({ ...surf, rim: 0x7fa4ff, rimPower: 0.4, rough: 0.5, env: 0.5 }), 'both'); deer.position.set(-5.4, 0, -1.65); deer.rotation.y = 0.25; add(deer);
  // the HOA is watching
  const dr = new Batch(); dr.add(rbox(0.26, 0.1, 0.2, 0.04), 0xd9dcea, M(), { glow: 0.28 }); dr.add(rbox(0.27, 0.035, 0.21, 0.01), 0x0f7a50, M(0, 0.0, 0), { glow: 0.5 }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { dr.add(rbox(0.26, 0.025, 0.03, 0.008), 0x2a3058, M(a * 0.16, 0.02, b * 0.1, 0, -a * b * 0.55)); dr.add(cyl(0.02, 0.02, 0.06, 6), 0x2a3058, M(a * 0.27, 0.05, b * 0.17)); dr.add(cyl(0.12, 0.12, 0.006, 12), 0x8fa6e4, M(a * 0.27, 0.085, b * 0.17), { glow: 0.5 }); } dr.add(sph(0.06, 10, 8), 0x0c0f20, M(0, -0.07, 0.07)); dr.add(sph(0.026, 8, 6), 0xff3030, M(0, -0.07, 0.125), { glow: 4 });
  const drone = dr.lit(litMat({ rim: 0x9fc0ff, rimPower: 0.5, env: 0.4, rough: 0.5 }), 'none'); add(drone); const dHalo = halo.add(0, 2.4, -2, 0.34, 0.34, 0xff3030, 0.8);
  // electricity bill of house B, counts upwards
  const [bc, bg] = canvas(256, 72), bill = tex(bc); let euro = 14302.77, shown = 0;
  const paintBill = () => { bg.fillStyle = '#0a0508'; bg.fillRect(0, 0, 256, 72); text(bg, 'ELECTRICITY BILL', 128, 14, 240, 20, { color: '#ffb84a', font: BODY }); text(bg, euro.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), 128, 48, 240, 44, { color: '#ff4a2a' }); bill.needsUpdate = true; }; paintBill();
  const billMesh = new Batch().add(new THREE.PlaneGeometry(2.0, 0.56), 0xffffff, M(), { glow: 1.6 }).unlit(unlitMat({ map: bill })); billMesh.position.set(HOUSES[1] + 1.15, 2.02, HZ + 0.75); add(billMesh);

  const snowNear = new Motes({ count: 190, min: [-12, 0, -3.4], max: [12, 4.6, 3.4], vel: [-0.22, -0.55, 0.05], size: 0.05, color: 0xdfeaff, additive: false, alpha: 0.85, wobble: 0.16 }), snowFar = new Motes({ count: 420, min: [-17, 0, -15], max: [17, 8, -4], vel: [-0.3, -0.7, 0], size: 0.075, color: 0x9fb6ff, additive: false, alpha: 0.6, wobble: 0.22, seed: 3 }); add(snowNear.mesh, snowFar.mesh);
  const night = new Sky({ noise, top: 0x060b2a, mid: 0x1a2668, low: 0x6a3f96, span: 0.3, stars: 1.5, moon: { az: 0.045, el: 0.168, r: 0.05, color: 0xdfe8ff, power: 1.25, halo: 0.42 }, clouds: { lit: 0x5a5fae, dark: 0x1d2560, cover: 0.5, scale: 1.3, speed: 0.0012 } }); add(night.mesh);

  // ---------------------------------------------------------------------------------------- real lights
  const key = keyLight(group, 0xd6e4ff, 2.75, -3.6, 7.5, 6.2), hemi = new THREE.HemisphereLight(0x6f8cf0, 0x2c2258, 0.8);
  const gate = new THREE.PointLight(0xffa050, 5.5, 5.5, 2); gate.position.set(0.67, 1.5, -2); const disco = new THREE.PointLight(0xff4fc0, 22, 11, 2); disco.position.set(-2.6, 3.2, -4.2); add(hemi, gate, disco);
  const hue = PARTY.map((c) => new THREE.Color(c));

  let power = 1;
  return {
    group, key, fog: { color: 0x1f2a6a, near: 11, far: 48 }, background: new THREE.Color(0x141b4c), rim: 0xffa6dc,
    grade: { exposure: 1.06, saturation: 1.06, shadows: 0xeef0ff, highlights: 0xfffaf2, bloom: 1.05 },
    update(dt, time) {
      const fx = key.target.position.x; life.update(dt, time, fx); thaw.update(time);
      // a knock-out is too much for the fuse of house B
      const ko = life.ko, want = ko > 1.45 ? 2.2 : ko > 0.85 ? 0.02 : 1; power += (want - power) * Math.min(1, dt * (want < 0.1 ? 60 : 9)); show.u.uPower.value = power; show.u.uSpeed.value = 1 + life.cheer * 1.2;
      bulbs.update(time, life.boost); show.update(time, life.boost); puffs.update(time); snowNear.update(time); snowFar.update(time); night.update(time); halo.update(time); pools.update(time);
      const q = (Math.max(0, time) * 0.35) % hue.length, /* the clock can start a little below 0 */ i = Math.floor(q); disco.color.copy(hue[i]).lerp(hue[(i + 1) % hue.length], Math.min(1, (q - i) * 2.2)); disco.intensity = 22 * power * (1 + life.boost * 0.5);
      search.forEach((m, k) => { m.rotation.z = Math.sin(time * (0.31 + k * 0.11) + k * 2) * 0.55; m.rotation.x = -0.12 + Math.sin(time * 0.23 + k) * 0.1; m.visible = power > 0.3; });
      const b = Math.max(0, Math.sin(time * 0.9)) ** 2 * (0.6 + 0.4 * Math.sin(time * 0.37)), up = b * (1 + 0.06 * Math.sin(time * 23)) + life.cheer * 0.35 * Math.abs(Math.sin(time * 9)); deer.scale.set(1 + 0.04 * up, 1 + up * 0.95, 1 + 0.06 * up);
      const dx = fx * 0.8 + 2.1 * Math.sin(time * 0.37), dy = 2.42 + 0.1 * Math.sin(time * 1.7) - life.local * 0.22; drone.position.x += (dx - drone.position.x) * Math.min(1, dt * 1.5); drone.position.y = dy; drone.position.z = -2.05; drone.rotation.set(0.12, (fx - drone.position.x) * 0.18, (drone.position.x - dx) * 0.16 + Math.sin(time * 2.3) * 0.03 + life.local * 0.25 * Math.sin(time * 30)); halo.move(dHalo, drone.position.x, dy - 0.07, drone.position.z + 0.15); halo.power(dHalo, time % 1 < 0.5 ? 1 : 0.15);
      euro += dt * power * (3.7 + life.boost * 160); if (time - shown > 0.12 || time < shown) { shown = time; paintBill(); }
    },
    react(e, x) { life.react(e, x); if (e === 'heavy' || e === 'ko' || e === 'super') euro += 100; },
    setThaw(v) { thaw.set(v); },
    dispose() { disposeAll(group, [noise, at.tex, bill, key.shadow.map ?? key]); },
  };
}
