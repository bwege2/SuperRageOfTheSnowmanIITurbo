// Frozen Goods Distribution Centre: -25 °C, cold blue light and frosted air. Right behind the fighters a conveyor carries
// frozen goods through scanner arches that beep on every hit; behind it a wall of high racks full of pallets of invented
// brands, and down the aisle in the middle a forklift goes back and forth to the loading dock, whose door lets in a sliver
// of warm light. The board counts the days without an accident until somebody is knocked out; then a pallet tips over.
// setThaw() is the freezer failing: the frost on the floor turns to puddles, the frosted air clears.
import * as THREE from 'three';
import type { StageModel } from '../contracts.ts';
import { Atlas, BODY, Batch, FONT, Glows, HAND, M, Motes, canvas, cyl, disposeAll, grime, keyLight, litMat, post, rbox, sph, tex, text, tube, unlitMat, type BakeLight, type Slot } from './common-b.ts';
import { Contacts, Life, Puffs, floor, lamp, lump, mixHex, noiseTex, pick, rng, snowFolk, type FigOpts, type P3 } from './kit.ts';
import { Thaw } from './thaw.ts';

/** conveyor line, rack wall, the dock door at the end of the aisle, half width of the aisle */
const CZ = -4.3, CY = 0.85, RZ = -6.6, DZ = -30, AW = 2.3, LV = [0.15, 1.95, 3.75];
const COLD = 0xbfe0ff, WARM = 0xffa848, VEST = 0xc8f02a;

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const r = rng(97), noise = noiseTex(), group = new THREE.Group(), at = new Atlas(1024), g = at.g;

  // ---------------------------------------------------------------------------------------- brands and signs
  const board = (w: number, h: number, col: string, f: (w: number, h: number) => void, dirt = 0.5): Slot => at.slot(w, h, () => { g.fillStyle = col; g.fillRect(0, 0, w, h); f(w, h); grime(g, w, h, r, dirt); });
  const brand = (bg: string, fg: string, name: string, sub: string, logo: (w: number, h: number) => void) => board(220, 132, bg, (w, h) => { logo(w, h); text(g, name, w / 2, 70, w - 20, 40, { color: fg, stroke: 'rgba(0,0,0,0.35)', strokeW: 5 }); text(g, sub, w / 2, 112, w - 18, 19, { color: fg, font: BODY }); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(w - 46, 8, 38, 20); text(g, '−18°', w - 27, 18, 34, 16, { color: '#1a2a4a', font: BODY }); }, 0.35);
  const circle = (x: number, y: number, rr: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); };
  const BRANDS: [Slot, number][] = [
    [brand('#2f8a3a', '#ffffff', 'PEAS OF MIND', 'frozen peas for inner peace', () => { for (let i = 0; i < 5; i++) circle(30 + i * 20, 26, 9, '#8ad85a'); }), 0x2f8a3a],
    [brand('#1c4aa8', '#ffd21e', 'FISHY FINGERS', 'now with 12 % fish', () => { g.fillStyle = '#ff8a1e'; for (let i = 0; i < 4; i++) g.fillRect(20 + i * 26, 16, 18, 22); }), 0x1c4aa8],
    [brand('#d8202c', '#ffffff', 'PIZZA PERHAPS', 'toppings may vary', () => { circle(40, 28, 20, '#ffc93c'); circle(34, 24, 4, '#a01010'); circle(46, 32, 4, '#a01010'); }), 0xd8202c],
    [brand('#6a3a1a', '#ffd21e', 'BRRRGERS', 'patties, probably', () => { g.fillStyle = '#e8a840'; g.beginPath(); g.ellipse(40, 26, 24, 12, 0, Math.PI, 0); g.fill(); g.fillStyle = '#3a1a0a'; g.fillRect(16, 27, 48, 7); }), 0x6a3a1a],
    [brand('#6a3ab8', '#ffffff', 'COLD SHOULDER', 'ready meals for one', () => { circle(40, 26, 14, '#c8a8ff'); }), 0x6a3ab8],
    [brand('#ff5aa8', '#ffffff', 'MELTDOWN', 'ice cream · best before summer', () => { g.fillStyle = '#e8b878'; g.beginPath(); g.moveTo(30, 18); g.lineTo(50, 18); g.lineTo(40, 44); g.fill(); circle(40, 16, 11, '#fff0f6'); }), 0xff5aa8],
    [brand('#2ab8d8', '#0e2a4a', 'CHILL PILLS', 'ice cubes from the last glacier', () => { g.fillStyle = '#e8faff'; for (let i = 0; i < 3; i++) g.fillRect(18 + i * 22, 14, 16, 16); }), 0x2ab8d8],
    [brand('#ffc21e', '#3a1a0a', 'NUGGETS OF WISDOM', 'breaded thoughts', () => { for (let i = 0; i < 3; i++) circle(28 + i * 22, 26, 10, '#c8782a'); }), 0xffc21e],
    [brand('#1a5a2a', '#c8ff8a', 'SPINACH SURPRISE', 'the surprise is spinach', () => { circle(40, 26, 14, '#3aa83a'); }), 0x1a5a2a],
  ];
  const sAisle = board(520, 90, '#1c4aa8', (w, h) => { g.fillStyle = '#ffd21e'; g.fillRect(0, 0, 90, h); text(g, '0', 45, h / 2 + 2, 70, 70, { color: '#1c4aa8' }); text(g, 'FISH FINGERS & REGRETS', w / 2 + 45, h / 2, w - 120, 44, { color: '#ffffff' }); });
  const sCold = board(300, 150, '#e8f4ff', (w, h) => { g.fillStyle = '#1c4aa8'; g.fillRect(0, 0, w, 46); text(g, 'COLD ZONE', w / 2, 24, w - 30, 34, { color: '#fff' }); text(g, '−25 °C', w / 2, 84, w - 40, 52, { color: '#1c4aa8' }); text(g, 'cold is a feature, not a bug', w / 2, 130, w - 30, 20, { color: '#5a6a7a', font: BODY }); });
  const sDock = board(260, 110, '#ffd21e', (w, h) => { for (let i = -2; i < 14; i++) { g.fillStyle = '#14141a'; g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + 12, 0); g.lineTo(i * 24 - 8, 22); g.lineTo(i * 24 - 20, 22); g.fill(); } text(g, 'DOCK 7', w / 2, 66, w - 30, 54, { color: '#14141a' }); });
  const sPPE = board(240, 170, '#ffffff', (w, h) => { g.fillStyle = '#2a8a3a'; g.fillRect(0, 0, w, 40); text(g, 'ALWAYS WEAR', w / 2, 21, w - 30, 28, { color: '#fff' }); text(g, 'GLOVES', w / 2, 66, w - 40, 30, { color: '#1a2a3a' }); text(g, 'HAT', w / 2, 100, w - 40, 30, { color: '#1a2a3a' }); text(g, 'A SMILE (optional)', w / 2, 140, w - 30, 22, { color: '#d8202c', font: HAND }); });
  const sFork = board(300, 120, '#ff8a1e', (w, h) => { text(g, 'FORKLIFTS HAVE', w / 2, 34, w - 30, 32, { color: '#14141a' }); text(g, 'RIGHT OF WAY', w / 2, 72, w - 30, 36, { color: '#14141a' }); text(g, 'and opinions', w / 2, 104, w - 60, 22, { color: '#ffffff', font: HAND }); });
  const sBlast = board(300, 110, '#0c1a3a', (w, h) => { g.strokeStyle = '#7ad8ff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); text(g, 'BLAST FREEZER', w / 2, 40, w - 30, 38, { color: '#bff0ff' }); text(g, '−40 °C · knock first', w / 2, 80, w - 40, 26, { color: '#7ad8ff', font: BODY }); });
  const sTunnel = board(300, 230, '#2a5ab8', (w, h) => { g.fillStyle = '#0a1838'; g.fillRect(20, 20, w - 40, 110); const gr = g.createRadialGradient(w / 2, 75, 5, w / 2, 75, 120); gr.addColorStop(0, 'rgba(140,220,255,0.9)'); gr.addColorStop(1, 'rgba(140,220,255,0)'); g.fillStyle = gr; g.fillRect(20, 20, w - 40, 110); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(20 + r() * (w - 44), 20 + r() * 106, 3, 3); } text(g, 'SHOCK FROSTER', w / 2, 160, w - 30, 34, { color: '#ffffff' }); text(g, '−40 °C · no riding', w / 2, 200, w - 40, 24, { color: '#bfe8ff', font: BODY }); }, 0.3);
  const sScan = board(260, 90, '#14141a', (w, h) => { text(g, 'SCAN EVERYTHING', w / 2, 34, w - 30, 34, { color: '#ff3a3a' }); text(g, 'including yourself', w / 2, 70, w - 40, 22, { color: '#e8e8e8', font: BODY }); });

  // the board with the days without an accident: the number is drawn again when it changes
  const [dayC, dg] = canvas(512, 256), dayTex = tex(dayC);
  const drawDays = (days: number, record: number) => {
    dg.fillStyle = '#f4f4ee'; dg.fillRect(0, 0, 512, 256); dg.fillStyle = '#2a8a3a'; dg.fillRect(0, 0, 512, 54); text(dg, 'THIS DEPOT HAS WORKED', 256, 28, 480, 36, { color: '#ffffff' });
    dg.fillStyle = '#14141a'; dg.fillRect(170, 66, 172, 112); text(dg, String(days), 256, 124, 150, 100, { color: days ? '#ffffff' : '#ff3a3a', font: FONT });
    text(dg, 'DAYS', 92, 122, 140, 48, { color: '#14141a' }); text(dg, 'WITHOUT', 428, 104, 150, 34, { color: '#14141a' }); text(dg, 'AN ACCIDENT', 428, 140, 150, 26, { color: '#14141a' });
    text(dg, `previous record: ${record}`, 256, 218, 440, 34, { color: '#d8202c', font: HAND }); dayTex.needsUpdate = true;
  };

  // ---------------------------------------------------------------------------------------- batches
  const near = new Batch(), cast = new Batch(), hall = new Batch(), sign = new Batch(), crowd = new Batch(), goods = new Batch(), beltB = new Batch(), beltC = new Batch(), deco = new Batch(), liftL = new Batch(), tipL = new Batch(), lift = new Batch(), tip = new Batch(), scanB = new Batch(), dayB = new Batch(), spill = new Batch();
  const halo = new Glows(40), shade = new Contacts(), fog = new Puffs(noise, false, 41), steam = new Puffs(noise, false, 43), burst = new Puffs(noise, false, 47), spots: P3[] = [], lights: BakeLight[] = [];

  // ---------------------------------------------------------------------------------------- floor: frosted concrete, yellow lanes, the aisle to the dock
  const rows = [6, 5, 4.2, 3.5, 2.9, 2.4, 2, 1.6, 1.2, 0.8, 0.4, 0, -0.4, -0.8, -1.2, -1.6, -2, -2.5, -3, -3.6, -4.3, -5, -5.8, -6.6, -8, -10, -12.5, -15, -18, -22, -26, DZ];
  const conc = new THREE.Color(0x8a96a6), dark = new THREE.Color(0x6a7686), yel = new THREE.Color(0xffc81e), frostC = new THREE.Color(0xd8e6f4);
  const ground = new Batch().add(floor(-24, 24, rows, 0.3, () => 0, (x, z, c) => {
    const n = 0.5 + 0.5 * Math.sin(x * 0.8 + z * 0.5) * Math.cos(z * 1.1 - x * 0.3), tile = Math.abs(((x + 100) % 4) - 2) > 1.97 || Math.abs(((z + 100) % 4) - 2) > 1.97;
    c.copy(conc).lerp(dark, n * 0.5); if (tile) c.lerp(dark, 0.6);
    const lane = Math.abs(Math.abs(z + 2.7) - 0.0) < 0.07 || (z < RZ && Math.abs(Math.abs(x) - AW + 0.25) < 0.07); if (lane) c.copy(yel);
    if (z > -3.2) c.lerp(frostC, 0.1 + 0.14 * n);
  }), 0xffffff);
  // painted lines and the seams of the slabs
  const flat = (w: number, d: number, col: number, x: number, z: number, ry = 0) => deco.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), col, M(x, 0.008, z, 0, ry));
  flat(48, 0.12, 0xffc81e, 0, -3.05); flat(48, 0.05, 0xffc81e, 0, -3.25); for (const s of [-1, 1]) flat(0.12, RZ - DZ, 0xffc81e, s * (AW - 0.25), (RZ + DZ) / 2);
  for (let x = -22; x <= 22; x += 4) flat(0.025, 9.5, 0x56606e, x, 1.25);
  // tyre marks of the forklift, frost in front of the blast freezer
  for (let k = 0; k < 5; k++) { const x0 = (r() - 0.5) * 12, z0 = -0.5 - r() * 2.2, a = (r() - 0.5) * 0.9, len = 1.2 + r() * 1.6; for (const q of [-0.45, 0.45]) flat(0.1, len, 0x3e4654, x0 + q * Math.cos(a), z0 + q * Math.sin(a), Math.PI / 2 + a); } for (let z = 5; z > -3; z -= 4) flat(48, 0.025, 0x56606e, 0, z);
  for (let z = -9; z > DZ + 2; z -= 6) for (let k = -3; k <= 3; k++) flat(0.36, 0.9, 0xe8ecf0, k * 0.62, z);
  // walls, ceiling, the dock wall
  hall.add(new THREE.PlaneGeometry(60, 14), 0x3a4a62, M(0, 7, DZ - 0.05)); hall.add(new THREE.PlaneGeometry(60, 40).rotateX(Math.PI / 2), 0x2a3448, M(0, 9.5, -12));
  for (let z = -2; z > DZ; z -= 4) hall.add(rbox(60, 0.5, 0.25, 0.02), 0x4a5a72, M(0, 9.2, z));
  for (let x = -22; x <= 22; x += 4.4) for (let z = -3; z > DZ + 2; z -= 5.2) { if (Math.abs(x) < 1 && z < RZ) continue; const y = 8.6; hall.add(cyl(0.006, 0.006, 0.9, 3), 0x1a1e26, M(x, y + 0.45, z)); hall.add(rbox(1.5, 0.12, 0.35, 0.04), 0x8a96a6, M(x, y, z)); hall.add(rbox(1.4, 0.02, 0.26, 0.01), 0xeaf6ff, M(x, y - 0.065, z), { glow: 2.6 }); lights.push(lamp(x, y - 0.6, z, COLD, 0.5, 9)); }
  for (let z = -8; z > DZ; z -= 5) { hall.add(rbox(1.5, 0.12, 0.35, 0.04), 0x8a96a6, M(0, 7.2, z)); hall.add(rbox(1.4, 0.02, 0.26, 0.01), 0xeaf6ff, M(0, 7.135, z), { glow: 3 }); halo.add(0, 7.0, z + 0.2, 2.2, 1.2, COLD, 0.35); lights.push(lamp(0, 6.6, z, COLD, 0.6, 8)); hall.add(cyl(0.006, 0.006, 2.3, 3), 0x1a1e26, M(0, 8.35, z)); }

  // ---------------------------------------------------------------------------------------- racks: a wall behind the conveyor, two rows along the aisle
  const ORANGE = 0xf2761e, BLUE = 0x2a5ab8, PALLET = 0xb88a52;
  /** a pallet with goods: wooden pallet, boxes in the colour of the brand, shrink wrap, a label towards `face` */
  const pallet = (b: Batch, m: THREE.Matrix4, w: number, d: number, h: number, br: [Slot, number], label = true, lb = sign) => {
    const A = (q: THREE.Matrix4) => m.clone().multiply(q); b.add(rbox(w, 0.14, d, 0.01), PALLET, A(M(0, 0.07, 0))); for (const q of [-0.4, 0, 0.4]) b.add(rbox(w, 0.04, 0.12, 0.005), mixHex(PALLET, 0x000000, 0.25), A(M(0, 0.02, q * d)));
    const plain = b === goods && r() < 0.55, base = plain ? pick(r, [0xc8a070, 0xb89060, 0xe4e6ea, 0xd8dce2]) : mixHex(br[1], 0xc8dcf0, 0.2);
    const tiers = Math.max(1, Math.round(h / 0.42)), th = h / tiers; for (let k = 0; k < tiers; k++) b.add(rbox(w * 0.96, th - 0.02, d * 0.94, 0.03), mixHex(base, 0xffffff, (k % 2) * 0.1 + r() * 0.08), A(M((r() - 0.5) * 0.04, 0.14 + th * (k + 0.5), (r() - 0.5) * 0.04)));
    for (const [sx, sz] of [[-1, 1], [1, 1]]) b.add(rbox(0.06, h, 0.06, 0.01), 0xeef4fa, A(M(sx * w * 0.47, 0.14 + h / 2, sz * d * 0.47)));
    if (label) lb.add(at.quad(br[0], Math.min(0.72, w * 0.62)), 0xffffff, A(M(0, 0.14 + h * 0.55, d * 0.485 + 0.01)));
    b.add(rbox(w * 0.98, 0.05, d * 0.95, 0.02), 0xf2f8ff, A(M(0, 0.14 + h + 0.02, 0)));
  };
  // the wall of racks behind the conveyor, with the aisle in the middle
  const bay = 2.8;
  for (let x0 = -22.4; x0 < 22.3; x0 += bay) {
    const x1 = x0 + bay; if (x1 > -AW + 0.01 && x0 < AW - 0.01) continue;
    for (const x of [x0, x1]) if (Math.abs(x) >= AW - 0.01 || true) { for (const dz of [-0.55, 0.55]) cast.add(rbox(0.1, LV[2] + 2.2, 0.1, 0.01), BLUE, M(x, (LV[2] + 2.2) / 2, RZ + dz)); }
    for (const y of LV.slice(1).concat([LV[2] + 1.8])) for (const dz of [-0.55, 0.55]) near.add(rbox(bay, 0.14, 0.07, 0.01), ORANGE, M((x0 + x1) / 2, y - 0.07, RZ + dz));
    for (const y of LV) for (const s of [-1, 1]) if (r() > 0.12) pallet(goods, M((x0 + x1) / 2 + s * 0.68, y, RZ, 0, (r() - 0.5) * 0.06), 1.2, 1.0, 1.0 + r() * 0.5, pick(r, BRANDS));
  }
  // the bridge over the aisle with its sign
  for (const dz of [-0.55, 0.55]) near.add(rbox(AW * 2 + 0.6, 0.16, 0.08, 0.01), ORANGE, M(0, LV[2] + 1.8, RZ + dz)); sign.add(at.quad(sAisle, 2.9), 0xffffff, M(0, LV[2] + 1.35, RZ + 0.62)); near.add(rbox(2.96, 0.56, 0.04, 0.01), 0x0c1a3a, M(0, LV[2] + 1.35, RZ + 0.6));
  // the racks along the aisle: labels look into the aisle
  for (const s of [-1, 1]) for (let z0 = RZ - 1.2; z0 > DZ + 3.5; z0 -= bay) {
    const x = s * (AW + 0.55), z1 = z0 - bay; for (const z of [z0, z1]) for (const dx of [-0.55, 0.55]) cast.add(rbox(0.1, LV[2] + 2.2, 0.1, 0.01), BLUE, M(x + dx, (LV[2] + 2.2) / 2, z));
    for (const y of LV.slice(1).concat([LV[2] + 1.8])) for (const dx of [-0.55, 0.55]) near.add(rbox(0.07, 0.14, bay, 0.01), ORANGE, M(x + dx, y - 0.07, (z0 + z1) / 2));
    for (const y of LV) for (const q of [-1, 1]) if (r() > 0.15) pallet(goods, M(x, y, (z0 + z1) / 2 + q * 0.68, 0, -s * Math.PI / 2 + (r() - 0.5) * 0.06), 1.2, 1.0, 1.0 + r() * 0.5, pick(r, BRANDS));
    for (let k = 0; k < 2; k++) { const xx = s * (AW + 2.6 + k * 2.4); for (const y of LV) if (r() > 0.3) pallet(goods, M(xx, y, (z0 + z1) / 2, 0, -s * Math.PI / 2), 2.2, 1.0, 1.2, pick(r, BRANDS), false); }
  }

  // ---------------------------------------------------------------------------------------- the loading dock: a roller door with a sliver of warm light
  { const w = 4.2, h = 4.4, gap = 0.62, z = DZ + 0.06; cast.add(rbox(w + 0.8, 0.5, 0.4, 0.04), 0x3a4252, M(0, h + 0.25, z)); for (const s of [-1, 1]) { cast.add(rbox(0.4, h + 0.5, 0.4, 0.04), 0x3a4252, M(s * (w / 2 + 0.2), (h + 0.5) / 2, z)); for (let k = 0; k < 8; k++) near.add(rbox(0.42, 0.25, 0.02, 0.005), k % 2 ? 0xffd21e : 0x14141a, M(s * (w / 2 + 0.2), 0.3 + k * 0.5, z + 0.21, 0, 0, 0.5)); cast.add(rbox(0.25, 0.45, 0.3, 0.05), 0x14141a, M(s * (w / 2 - 0.3), 1.0, z + 0.2)); }
    for (let k = 0; k < Math.round((h - gap) / 0.22); k++) near.add(rbox(w, 0.2, 0.06, 0.02), mixHex(0x9aa4b4, 0x7a8494, k % 2), M(0, gap + 0.11 + k * 0.22, z));
    near.add(rbox(w, 0.06, 0.08, 0.01), 0x2a2e36, M(0, gap + 0.02, z + 0.02)); spill.add(new THREE.PlaneGeometry(w + 0.2, gap), 0xffb050, M(0, gap / 2, z - 0.02), { glow: 6 });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0.012, z, w / 2, 0.012, z, -w / 2 - 1.4, 0.012, z + 7, w / 2 + 1.4, 0.012, z + 7], 3)); q.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.7, 0.35, 1, 0.7, 0.35, 0, 0, 0, 0, 0, 0], 3)); q.setIndex([0, 2, 1, 1, 2, 3]); spill.add(q, 0xffffff, undefined, { glow: 1.0 });
    halo.add(0, gap * 0.5, z + 0.25, w * 1.5, 1.2, WARM, 1.0, 0.05); halo.add(0, gap * 0.3, z + 0.3, w * 2.6, 0.6, WARM, 0.5, 0.05); sign.add(at.quad(sDock, 1.4), 0xffffff, M(0, h + 0.75, z + 0.25)); near.add(rbox(1.46, 0.65, 0.04, 0.01), 0x14141a, M(0, h + 0.75, z + 0.22));
    near.add(sph(0.12, 8, 6), 0xff3a2a, M(-1.4, h + 0.75, z + 0.3), { glow: 3 }); near.add(sph(0.12, 8, 6), 0x3aff5a, M(1.4, h + 0.75, z + 0.3), { glow: 0.4 });
    steam.add(0, 0.25, z + 0.4, { n: 10, vel: [0, 0.35, 0.6], size: [0.4, 1.8], life: 3.4, color: 0xe8f0ff, alpha: 0.28, spread: 3.4 }); lights.push(lamp(0, 0.3, z + 1.2, WARM, 0.9, 5)); }

  // ---------------------------------------------------------------------------------------- the conveyor with its scanners
  // two lines with the aisle between them: the goods come out of a strip-curtain tunnel on the right and go into one on the left
  const IN = 1.55, OUT = 22, L = OUT - IN, beltL = { value: new THREE.Vector3(-OUT, L - 0.4, 0) }, beltR = { value: new THREE.Vector3(IN + 0.4, L - 0.4, 0) };
  for (const s of [-1, 1]) {
    const cx = s * (IN + OUT) / 2, bb = s < 0 ? beltB : beltC; cast.add(rbox(L, 0.12, 1.0, 0.02), 0x3a4252, M(cx, CY - 0.1, CZ)); near.add(rbox(L, 0.03, 0.86, 0.01), 0x1a1c22, M(cx, CY - 0.025, CZ)); for (const q of [-1, 1]) near.add(rbox(L, 0.16, 0.06, 0.02), 0xffc81e, M(cx, CY - 0.02, CZ + q * 0.5));
    for (let x = IN + 0.6; x < OUT; x += 2.2) for (const q of [-1, 1]) cast.add(rbox(0.08, CY - 0.1, 0.08, 0.01), 0x5a6474, M(s * x, (CY - 0.1) / 2, CZ + q * 0.42)); shade.add(cx, CZ, L, 1.4, 0.45);
    for (let i = 0; i < 16; i++) { const x = s * (IN + 0.4 + i * (L / 16) + r() * 0.3), br = pick(r, BRANDS), w = 0.42 + r() * 0.3, h = 0.26 + r() * 0.24, d = 0.36 + r() * 0.24, m = M(x, CY + h / 2, CZ + (r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.3), o = { anim: [x, 0, 0, 0.5] as [number, number, number, number] }; bb.add(rbox(w, h, d, 0.02), mixHex(br[1], 0xffffff, 0.1), m, o); bb.add(rbox(w * 0.7, h * 0.4, 0.005, 0.002), 0xf4f8ff, m.clone().multiply(M(0, 0, d / 2 + 0.003)), o); bb.add(rbox(w * 1.01, h * 0.08, d * 1.01, 0.005), 0xe8d8a8, m.clone().multiply(M(0, h * 0.2, 0)), o); }
    for (let i = 0; i < 34; i++) { const x = s * (IN + i * (L / 34)); bb.add(rbox(0.04, 0.01, 0.8, 0.003), 0x2e323c, M(x, CY - 0.005, CZ), { anim: [x, 0, 0, 0.5] }); }
    // the tunnel with its strip curtain
    const tx = s * (IN + 0.55); cast.add(rbox(1.1, 0.12, 1.2, 0.03), 0x2a5ab8, M(tx, CY + 1.0, CZ)); for (const q of [-1, 1]) cast.add(rbox(1.1, 1.0, 0.08, 0.02), 0x2a5ab8, M(tx, CY + 0.5, CZ + q * 0.58)); sign.add(at.quad(sTunnel, 1.0), 0xffffff, M(tx, CY + 0.52, CZ + 0.625)); for (let k = 0; k < 6; k++) near.add(rbox(0.1, 0.1, 0.01, 0.003), k % 2 ? 0x14141a : 0xffc81e, M(tx - 0.45 + k * 0.18, CY + 0.06, CZ + 0.63, 0, 0, 0.6)); cast.add(rbox(0.1, 1.1, 1.24, 0.02), 0x1a3a88, M(s * (IN + 0.02), CY + 0.5, CZ));
    near.add(rbox(1.12, 0.05, 1.22, 0.01), 0xffc81e, M(tx, CY + 1.07, CZ)); for (let k = 0; k < 6; k++) near.add(rbox(0.012, 0.9, 0.17, 0.004), 0xbfe8ff, M(s * (IN + 1.1), CY + 0.5, CZ - 0.42 + k * 0.17, (r() - 0.5) * 0.05));
    near.add(sph(0.07, 8, 6), 0xff8a1e, M(tx, CY + 1.14, CZ), { glow: 2.4 });
  }
  // scanner arches over the belt and a kiosk: the lasers flash and beep on hits
  const scanners: { x: number; i: number }[] = [];
  for (const x of [-4.4, 4.9, -12.5, 13.5]) {
    for (const s of [-1, 1]) cast.add(rbox(0.14, 1.45, 0.14, 0.02), 0x2a2e36, M(x + s * 0.0, CY + 0.7, CZ + s * 0.58)); cast.add(rbox(0.3, 0.22, 1.36, 0.04), 0x2a2e36, M(x, CY + 1.45, CZ)); near.add(rbox(0.06, 0.06, 1.1, 0.01), 0xff2a2a, M(x, CY + 1.33, CZ), { glow: 2.4 });
    scanB.add(new THREE.PlaneGeometry(1.0, 1.3).rotateY(Math.PI / 2), 0xff2a2a, M(x, CY + 0.7, CZ));
    near.add(rbox(0.32, 0.2, 0.04, 0.01), 0x14141a, M(x, CY + 1.45, CZ + 0.69)); scanners.push({ x, i: halo.add(x, CY + 1.45, CZ + 0.75, 0.9, 0.6, 0x5aff7a, 0.0) });
  }
  sign.add(at.quad(sScan, 1.0), 0xffffff, M(-4.4, CY + 1.85, CZ + 0.05)); near.add(rbox(1.04, 0.38, 0.04, 0.01), 0x2a2e36, M(-4.4, CY + 1.85, CZ + 0.02));

  // ---------------------------------------------------------------------------------------- the forklift (moves), the pallet that tips over (on a knock-out)
  { const A = (q: THREE.Matrix4) => q, OR = 0xf2a81e, BK = 0x1a1c22;
    lift.add(rbox(1.15, 0.7, 1.9, 0.1), OR, A(M(0, 0.6, -0.2)), { shade: 0.6 }); lift.add(rbox(1.1, 0.5, 0.6, 0.12), 0x3a3e48, A(M(0, 1.05, -1.0))); for (const [x, z] of [[-0.55, 0.45], [0.55, 0.45], [-0.55, -0.9], [0.55, -0.9]]) lift.add(cyl(0.3, 0.3, 0.24, 12).rotateZ(Math.PI / 2), BK, A(M(x, 0.3, z)));
    for (const [x, z] of [[-0.5, 0.35], [0.5, 0.35], [-0.5, -0.75], [0.5, -0.75]]) lift.add(rbox(0.07, 1.4, 0.07, 0.01), BK, A(M(x, 1.65, z))); lift.add(rbox(1.1, 0.06, 1.2, 0.02), BK, A(M(0, 2.35, -0.2)));
    for (const s of [-1, 1]) lift.add(rbox(0.1, 2.6, 0.12, 0.02), 0x3a3e48, A(M(s * 0.4, 1.3, 0.85))); lift.add(rbox(0.9, 0.5, 0.06, 0.02), 0x3a3e48, A(M(0, 0.55, 0.92))); for (const s of [-1, 1]) lift.add(rbox(0.12, 0.05, 1.1, 0.01), 0x5a6070, A(M(s * 0.3, 0.38, 1.45)));
    lift.add(cyl(0.08, 0.08, 0.1, 10), 0xffa01e, A(M(0.4, 2.43, -0.6)), { glow: 3 }); pallet(lift, M(0, 0.4, 1.5), 1.1, 1.0, 0.9, BRANDS[1], true, liftL);
    snowFolk(lift, 0, 0.55, -0.35, 0.78, r, { snow: 0xe8eef6, hat: 'beanie', hatColor: 0xd8202c, robe: VEST, trim: 0xd8dce4, hold: 'none', mood: 'happy' });
    lift.add(rbox(0.5, 0.36, 0.04, 0.01), 0xffffff, A(M(0, 0.62, -1.16))); }
  const tipX = 3.2, tipZ = -5.55; pallet(tip, M(0.6, 0, 0, 0, 0.08), 1.2, 1.0, 2.1, BRANDS[2], true, tipL); pallet(tip, M(0.6, 2.25, 0, 0, -0.05), 1.1, 0.95, 0.55, BRANDS[5], true, tipL);

  // ---------------------------------------------------------------------------------------- workers on their break, the board, signs, the side of the hall
  const worker = (x: number, z: number, s: number, o: FigOpts, y = 0) => { snowFolk(crowd, x, y, z, s, r, { snow: 0xe8eef6, robe: VEST, trim: 0xd8dce4, hat: 'beanie', hatColor: pick(r, [0xd8202c, 0x2a5ab8, 0x1a1c22, 0xff8a1e]), ...o }); if (!y) shade.add(x, z, 0.8 * s, 0.6 * s, 0.5); if (o.hold === 'phone' || o.hold === 'phoneUp') spots.push([x, y + (o.hold === 'phone' ? 1.3 : 1.7) * s, z + 0.5]); };
  for (const [x, z, hold, mood] of [[-9.6, -5.2, 'mug', 'happy'], [-8.5, -5.4, 'phoneUp', 'wow'], [-7.3, -5.1, 'cheer', 'happy'], [-3.0, -5.3, 'phone', 'wow'], [6.4, -5.3, 'cheer', 'angry'], [7.6, -5.1, 'mug', 'happy'], [8.8, -5.4, 'phoneUp', 'wow'], [10.4, -5.2, 'cheer', 'happy']] as [number, number, FigOpts['hold'], FigOpts['mood']][])
    worker(x, z, 0.86 + r() * 0.1, { hold, mood, ry: Math.atan2(-x, 6) * 0.4 });
  worker(-1.4, -12, 0.9, { hold: 'phone', mood: 'wow', ry: 0.3 }); worker(1.5, -17.5, 0.85, { hold: 'cheer', ry: -0.2 });
  // the board of the days without an accident
  { const x = -6.2, z = -5.95; cast.add(rbox(2.2, 1.2, 0.1, 0.03), 0x2a3448, M(x, 2.25, z)); dayB.add(new THREE.PlaneGeometry(2.06, 1.03), 0xffffff, M(x, 2.25, z + 0.056), { glow: 1.05 }); for (const s of [-1, 1]) cast.add(rbox(0.08, 1.7, 0.08, 0.01), 0x5a6474, M(x + s * 0.9, 0.85, z - 0.02)); lights.push(lamp(x, 2.4, z + 1.2, 0xfff4e0, 0.5, 3)); }
  const signpost = (s: Slot, x: number, y: number, z: number, w: number, ry = 0, rz = 0) => { const h = w / s.aspect, m = M(x, y, z, -0.03, ry, rz); sign.add(at.quad(s, w, h), 0xffffff, m.clone().multiply(M(0, 0, 0.026))); cast.add(rbox(w + 0.06, h + 0.06, 0.045, 0.015), 0x4a4c58, m); cast.add(rbox(0.06, y - h / 2 + 0.2, 0.05, 0.012), 0x8a96a4, m.clone().multiply(M(0, -h / 2 - (y - h / 2) / 2 + 0.08, -0.02))); shade.add(x, z, w, 0.4, 0.5); };
  signpost(sCold, 6.0, 2.3, -5.95, 1.2, -0.05); signpost(sFork, -2.0, 3.2, RZ + 0.75, 1.0, 0.25); signpost(sPPE, 11.6, 1.5, -5.6, 0.8, -0.3);
  // left: the blast freezer behind a strip curtain; right: empty pallets, a pallet jack
  { const x = -11.8, z = -3.2; cast.add(rbox(3.2, 3.4, 0.3, 0.03), 0x3a4a62, M(x, 1.7, z - 0.15)); near.add(rbox(2.2, 2.7, 0.02, 0.01), 0x0a1838, M(x, 1.35, z + 0.01), { glow: 0.5 });
    for (let k = 0; k < 9; k++) near.add(rbox(0.22, 2.6, 0.01, 0.004), 0xbfe8ff, M(x - 1.0 + k * 0.25, 1.35, z + 0.05 + (k % 2) * 0.01, 0, 0, (r() - 0.5) * 0.04)); sign.add(at.quad(sBlast, 1.6), 0xffffff, M(x, 3.0, z + 0.05));
    halo.add(x, 1.2, z + 0.3, 2.6, 2.6, 0x5ab8ff, 0.3); fog.add(x, 0.2, z + 0.4, { n: 8, vel: [0.25, 0.05, 0.55], size: [0.5, 2.2], life: 4, color: 0xdceaff, alpha: 0.3, spread: 1.8 }); lights.push(lamp(x, 1.4, z + 1.4, 0x5ab8ff, 0.8, 4)); }
  for (let k = 0; k < 7; k++) cast.add(rbox(1.2, 0.14, 1.0, 0.01), mixHex(PALLET, 0x000000, r() * 0.25), M(10.6 + (r() - 0.5) * 0.1, 0.07 + k * 0.15, -3.0, 0, (r() - 0.5) * 0.2)); shade.add(10.6, -3.0, 1.6, 1.3, 0.6);
  { const x = 8.6, z = -2.6, m = M(x, 0, z, 0, 0.6); cast.add(rbox(0.6, 0.1, 1.3, 0.02), 0xd8202c, m.clone().multiply(M(0, 0.12, 0))); cast.add(tube([[0, 0.15, -0.6], [0, 0.9, -0.75], [0, 1.15, -0.72]], 0.03, 6, 5), 0x1a1c22, m); cast.add(rbox(0.36, 0.05, 0.05, 0.01), 0x1a1c22, m.clone().multiply(M(0, 1.15, -0.72))); shade.add(x, z, 0.8, 1.4, 0.5, 0.6); }
  for (const [x, z] of [[-6.8, -3.3], [5.6, -3.2]]) { cast.add(cyl(0.2, 0.22, 0.12, 12), 0x14141a, M(x, 0.06, z)); cast.add(new THREE.ConeGeometry(0.17, 0.7, 12), 0xff6a1e, M(x, 0.45, z)); near.add(cyl(0.13, 0.11, 0.1, 12, true), 0xf2f2ee, M(x, 0.45, z)); }

  // ---------------------------------------------------------------------------------------- assemble
  const life = new Life(spots, 0xe8f4ff), thaw = new Thaw(noise), surf = { noise, noiseScale: 0.8, noiseAmount: 0.25 }, add = (...o: THREE.Object3D[]) => { group.add(...o); };
  const amb: [number, number] = [0x3a5a8a, 0.22], skyL: [number, number] = [0x6a8ac8, 0.12];
  for (const b of [near, cast, sign, crowd, goods, beltB, beltC, tip, tipL, deco]) b.bake(lights, amb, skyL); for (const b of [lift, liftL]) b.bake(lights.filter((l) => Math.abs(l.x) < 3), amb, skyL); hall.bake(lights, [0x2a3a5a, 0.5], [0x4a5a8a, 0.2], 0.5);
  const floorMat = litMat({ noise, noiseScale: 0.5, noiseAmount: 0.3, bump: [0.9, 0.5], rough: 0.35, env: 0.4, glitter: 0.6 }), frost = { snow: 0.55, snowFrom: 0.6, snowColor: 0xe8f2fc };
  const lit = litMat({ ...surf, ...frost, rim: 0x9ad8ff, rimPower: 0.25, shake: life.shake, env: 0.35 });
  thaw.floor(floorMat, { mode: 'wet', slush: 0x6a7686, water: 0x1a2a40, sky: 0x8ab0e0, scale: 0.45, puddles: 1 }); thaw.props(lit);
  const goodsMat = litMat({ ...surf, ...frost, noiseAmount: 0.15, rough: 0.4, env: 0.5, rim: 0x9ad8ff, rimPower: 0.2 }); thaw.props(goodsMat);
  const signMat = litMat({ map: at.tex, rough: 0.6, env: 0.25, alphaTest: 0.4, shake: life.shake });
  const decoMat = litMat({ noise, noiseScale: 0.5, noiseAmount: 0.4, rough: 0.5, env: 0.3 }); const decoM = deco.lit(decoMat, 'receive');
  add(decoM, ground.lit(floorMat), hall.unlit(unlitMat({ noise, noiseScale: 0.4, noiseAmount: 0.25 })), near.lit(lit, 'receive'), cast.lit(lit, 'both'), goods.lit(goodsMat, 'receive'), sign.lit(signMat));
  add(crowd.lit(litMat({ ...surf, noiseAmount: 0.15, crowd: life.crowd, rim: 0x9ad8ff, rimPower: 0.45, rimNarrow: 2.4, rough: 0.45, env: 0.4 }), 'none'));
  for (const [b, u] of [[beltB, beltL], [beltC, beltR]] as const) add(b.lit(litMat({ ...surf, belt: u, rough: 0.45, env: 0.4, rim: 0x9ad8ff, rimPower: 0.2 }), 'none'));
  const fork = lift.lit(litMat({ ...surf, rough: 0.4, env: 0.5, rim: 0x9ad8ff, rimPower: 0.3 }), 'both'); fork.add(liftL.lit(signMat, 'none')); add(fork);
  const tipM = tip.lit(goodsMat, 'both'); tipM.add(tipL.lit(signMat, 'none')); tipM.position.set(tipX - 0.6, 0, tipZ); add(tipM); shade.add(tipX, tipZ, 1.6, 1.4, 0.55);
  const scanMat = unlitMat({ additive: true, side: THREE.DoubleSide }), scans = scanB.unlit(scanMat); scans.renderOrder = 3; add(scans);
  const dayM = dayB.unlit(unlitMat({ map: dayTex })), spillM = spill.unlit(unlitMat({ additive: true })); spillM.renderOrder = 0.7; add(dayM, spillM, shade.build(0x0a1430), halo.mesh, fog.build(), steam.build(), burst.build(), life.flash);
  for (const x of [-10, -5.5, 5.5, 10]) fog.add(x, 0.05, -3.4, { n: 6, vel: [0.16, 0.02, 0.18], size: [0.8, 2.8], life: 7, color: 0xd8e8ff, alpha: 0.22, spread: 3.2 }); for (const z of [-9, -14, -20]) fog.add(0, 0.05, z, { n: 5, vel: [0.05, 0.03, 0.2], size: [1, 3], life: 7, color: 0xc8dcff, alpha: 0.2, spread: 2 });
  burst.add(tipX - 1.8, 0.1, tipZ, { n: 14, vel: [0, 0.7, 0.4], size: [0.3, 1.6], life: 1.6, color: 0xeef6ff, alpha: 0.6, spread: 2.4 }); burst.u.uGain.value = 0;
  const crystals = new Motes({ count: 320, min: [-11, 0.2, -7], max: [11, 5.5, 3.5], vel: [0.05, -0.08, 0.02], size: 0.04, color: 0xe8f6ff, power: 1.4, wobble: 0.35, seed: 37 }); add(crystals.mesh);

  // ---------------------------------------------------------------------------------------- real lights: cold high bays, the warm dock far behind
  const key = keyLight(group, 0xdcecff, 2.4, -3.2, 8.5, 6.4), hemi = new THREE.HemisphereLight(0x8ab4f0, 0x2a3a58, 0.85), dock = new THREE.PointLight(WARM, 18, 12, 1.8); dock.position.set(0, 0.6, DZ + 1.5); add(hemi, dock);
  let days = 41, record = 41, tipT = -1, flash = 0, err = 0, fz = -16, dir = 1, wait = 0, beep = 0; drawDays(days, record);
  return {
    group, key, fog: { color: 0x8aa8cc, near: 16, far: 70 }, background: new THREE.Color(0x2a3a58), rim: 0x9ad8ff,
    grade: { exposure: 0.98, saturation: 0.9, shadows: 0xc4d8ff, highlights: 0xeef6ff, bloom: 0.95 },
    update(dt, time) {
      life.update(dt, time, key.target.position.x); thaw.update(time); halo.update(time); fog.update(time); steam.update(time); crystals.update(time);
      const run = dt * 0.55 * (err > 0 ? 0 : 1); beltL.value.z += run; beltR.value.z += run;
      // the forklift: drives up and down the aisle, stops, lifts its forks a little
      if (wait > 0) wait -= dt; else { fz += dir * dt * 1.6; if (fz > -11 || fz < -24) { dir = -dir; wait = 1.4; fz = Math.max(-24, Math.min(-11, fz)); } } fork.position.set(0.2, 0, fz); fork.rotation.y = Math.PI;
      // scanners: a short red sweep and a green beep on hits, all red on a knock-out
      flash = Math.max(0, flash - dt * 4); err = Math.max(0, err - dt); beep = Math.max(0, beep - dt * 3);
      (scanMat.color as THREE.Color).setRGB(1, 0.16, 0.16).multiplyScalar(0.05 + flash * 0.5 + (err > 0 ? 0.35 * (Math.sin(time * 20) > 0 ? 1 : 0.2) : 0) + 0.03 * Math.sin(time * 9));
      for (const s of scanners) halo.tint(s.i, err > 0 ? 1.4 * (Math.sin(time * 20) > 0 ? 1 : 0.1) : 0.2 * beep, err > 0 ? 0.1 : 1.3 * beep, err > 0 ? 0.1 : 0.4 * beep);
      // the pallet tips over and lies in the aisle for a while
      if (tipT >= 0) { tipT += dt; const a = Math.min(1, Math.pow(tipT / 0.75, 2)), bounce = tipT > 0.75 ? Math.exp(-(tipT - 0.75) * 7) * Math.sin((tipT - 0.75) * 30) * 0.06 : 0; tipM.rotation.z = a * (Math.PI / 2 - 0.04) - bounce; burst.u.uGain.value = tipT > 0.7 && tipT < 2.4 ? 1 : 0; burst.update(Math.max(0, tipT - 0.7)); if (tipT > 8) { tipT = -1; tipM.rotation.z = 0; burst.u.uGain.value = 0; } }
    },
    react(e, x) {
      life.react(e, x); if (e === 'light') { flash = Math.max(flash, 0.5); beep = 1; } else if (e === 'heavy' || e === 'super') { flash = 1; beep = 1; }
      if (e === 'ko') { err = 2.4; record = Math.max(record, days); days = 0; drawDays(days, record); if (tipT < 0) tipT = 0; }
      if (e === 'round') { days += 1; drawDays(days, record); }
    },
    setThaw(v) { thaw.set(v); crystals.mesh.visible = v < 0.75; fog.u.uGain.value = Math.max(0.2, 1 - v); },
    dispose() { disposeAll(group, [noise, at.tex, dayTex, key.shadow.map ?? key]); },
  };
}
