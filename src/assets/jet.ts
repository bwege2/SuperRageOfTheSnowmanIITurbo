// The private jet of the bonus stage: a chubby business jet with a made-up livery ("Carbon Neutral*", a leaf on the
// tail), built from primitives. It breaks in steps (src/game/bonus.ts STEPS): dents, cracked glass, the door, no
// windows, the near wing, a smoking engine, the tail fin, and at last it lies on its belly. Parts that come off fly
// and slide over the apron. Reads nothing from the simulation; the bonus stage tells it what happened.
import * as THREE from 'three';
import { t, tr } from '../game/lang.ts';
import { BODY, FONT, HAND, extrude, text } from './stages/common-b.ts';

/** metres: length of the fuselage, its radius and the height of its axis above the apron */
const L = 5.2, R = 0.72, AXIS = 1.5;
/** the livery: drawn on one canvas, X along the fuselage (nose = 0), Y around it (top = AH/4, the side to the camera = AH/2) */
const LW = 1024, AH = 512;
const INK = '#15161c';

/** radius of the fuselage at x metres behind the nose */
const radius = (x: number): number => {
  if (x <= 1.15) { const k = 1 - (1.15 - x) / 1.15; return R * Math.pow(Math.max(0, 1 - (1 - k) * (1 - k)), 0.5) * (0.35 + 0.65 * Math.pow(k, 0.35)); }
  if (x <= 3.5) return R;
  const k = (x - 3.5) / (L - 3.5); return R - (R - 0.2) * Math.pow(k, 1.25);
};

interface Loose { o: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3; floor: number; rest: boolean }
interface Puff { s: THREE.Sprite; v: THREE.Vector3; age: number; life: number; grow: number; fire: boolean }

export interface JetModel {
  readonly group: THREE.Group;
  /** steps done (0..8): everything up to there is shown, new ones break now */
  setSteps(n: number): void;
  /** a blow at a point of the world: the jet shakes, a dent appears where it was hit */
  hit(x: number, y: number, str: number, dir: number): void;
  update(dt: number, time: number): void;
  /** the smoke stays hidden until the jet breaks, and its shader was built when the engine first burnt (50 ms without a
   *  picture): call once it stands in the scene, the puffs are drawn invisibly behind the curtain until the first update */
  warm(): void;
  /** world positions for effects: the engine on our side, the door, the wing, the tail fin, the nose, the middle */
  at(what: 'engine' | 'door' | 'wing' | 'tail' | 'nose' | 'mid'): THREE.Vector3;
  dispose(): void;
}

export function buildJet(): JetModel {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const mats: THREE.Material[] = [], geos: THREE.BufferGeometry[] = [], texs: THREE.Texture[] = [];
  const M = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1, ...o }); mats.push(m); return m; };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { geos.push(geo); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };

  // ---------------------------------------------------------------------------------------- livery
  const cv = document.createElement('canvas'); cv.width = AH; cv.height = LW; const g = cv.getContext('2d')!;
  const livery = new THREE.CanvasTexture(cv); livery.colorSpace = THREE.SRGBColorSpace; livery.anisotropy = 4; texs.push(livery);
  /** fuselage metres -> canvas X; height of the axis +- -> canvas Y on our side */
  const LX = (x: number) => (x / L) * LW, AY = (dy: number, r = R) => AH / 2 - (Math.asin(Math.max(-1, Math.min(1, dy / r))) / (Math.PI * 2)) * AH;
  const WIN = [1.62, 2.02, 2.42, 2.82, 3.22], DOOR = { x0: 1.0, x1: 1.42 };
  let dents: [number, number, number][] = [], cracked = false, holes = false, doorOff = false, scorch = 0;
  const paint = () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f6f7fb'; g.fillRect(0, 0, AH, LW);
    g.setTransform(0, -1, 1, 0, 0, LW);
    // belly a bit grey, a gold and a green line along our side, the same on the other side
    const belly = g.createLinearGradient(0, AH * 0.55, 0, AH * 0.8); belly.addColorStop(0, '#f6f7fb'); belly.addColorStop(1, '#c9ced8'); g.fillStyle = belly; g.fillRect(0, AH * 0.55, LW, AH * 0.45);
    for (const c of [AH / 2, 0]) { g.fillStyle = '#d6a72c'; g.fillRect(LX(0.55), c + AY(-0.12) - AH / 2, LW, 9); g.fillStyle = '#1f8a45'; g.fillRect(LX(0.75), c + AY(-0.2) - AH / 2, LW, 14); }
    // windscreen
    g.fillStyle = '#1c2c4a'; g.beginPath(); g.moveTo(LX(0.55), AY(0.34)); g.lineTo(LX(0.98), AY(0.5)); g.lineTo(LX(1.02), AY(0.26)); g.lineTo(LX(0.62), AY(0.2)); g.closePath(); g.fill();
    g.fillStyle = 'rgba(160,210,255,.6)'; g.fillRect(LX(0.7), AY(0.4), 12, 18);
    // name, with the small print
    text(g, 'Carbon Neutral*', LX(2.45), AY(0.34), LX(2.2), 60, { color: '#1f8a45', font: HAND });
    text(g, t(tr('*on paper', '*auf dem Papier')), LX(3.55), AY(-0.32), LX(0.8), 22, { color: '#5a6070', font: BODY });
    text(g, 'OFF-SET 1', LX(4.4), AY(0.02), LX(0.9), 40, { color: INK, font: FONT });
    // cabin windows: clear, cracked, gone
    for (const x of WIN) {
      const cx = LX(x), cy = AY(0.12), w = 34, h = 44;
      g.fillStyle = INK; g.beginPath(); g.ellipse(cx, cy, w / 2 + 4, h / 2 + 4, 0, 0, 7); g.fill();
      if (holes) { g.fillStyle = '#05060a'; g.beginPath(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2, j = 1 + 0.25 * Math.sin(i * 2.7 + x * 9); g.lineTo(cx + Math.cos(a) * (w / 2 + 6) * j, cy + Math.sin(a) * (h / 2 + 6) * j); } g.fill(); g.fillStyle = '#e8d2a0'; g.fillRect(cx - 8, cy + 4, 16, 14); continue; }
      const sky = g.createLinearGradient(cx, cy - h / 2, cx, cy + h / 2); sky.addColorStop(0, '#9fd8ff'); sky.addColorStop(1, '#3a6aa8'); g.fillStyle = sky; g.beginPath(); g.ellipse(cx, cy, w / 2, h / 2, 0, 0, 7); g.fill();
      if (cracked) crack(cx, cy, 26);
    }
    if (cracked && !holes) crack(LX(0.82), AY(0.36), 40);
    if (holes) { g.fillStyle = '#05060a'; g.beginPath(); g.moveTo(LX(0.55), AY(0.34)); g.lineTo(LX(0.98), AY(0.5)); g.lineTo(LX(1.02), AY(0.26)); g.lineTo(LX(0.62), AY(0.2)); g.closePath(); g.fill(); }
    // where the door was: a dark hole and a seat with a cushion that has seen things
    if (doorOff) { g.fillStyle = '#06070c'; rr(LX(DOOR.x0), AY(0.42), LX(DOOR.x1) - LX(DOOR.x0), AY(-0.6) - AY(0.42), 16); g.fill(); g.fillStyle = '#e8d2a0'; rr(LX(1.1), AY(-0.1), 30, 36, 6); g.fill(); g.fillStyle = '#c03a3a'; g.fillRect(LX(1.12), AY(-0.12), 26, 6); }
    else { g.strokeStyle = '#9aa0ac'; g.lineWidth = 3; rr(LX(DOOR.x0), AY(0.42), LX(DOOR.x1) - LX(DOOR.x0), AY(-0.6) - AY(0.42), 16); g.stroke(); }
    // dents: a dark crescent and a light rim, a few scratches
    for (const [x, y, s] of dents) {
      const r0 = 10 + s * 9, gr = g.createRadialGradient(x - r0 * 0.25, y - r0 * 0.25, 1, x, y, r0); gr.addColorStop(0, 'rgba(60,64,80,.55)'); gr.addColorStop(0.7, 'rgba(120,124,140,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r0, r0 * 0.8, 0.4, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, r0, r0 * 0.8, 0.4, 0.4, 2.2); g.stroke();
      g.strokeStyle = 'rgba(40,40,56,.6)'; g.lineWidth = 1.5; for (let i = 0; i < s + 1; i++) { g.beginPath(); g.moveTo(x - r0 * 1.4 + i * 6, y - r0 + i * 9); g.lineTo(x + r0 * 1.2 + i * 4, y - r0 * 0.4 + i * 11); g.stroke(); }
    }
    // soot behind the engine on our side
    if (scorch) { const gr = g.createRadialGradient(LX(4.7), AY(0.45), 4, LX(4.7), AY(0.45), 150 * scorch); gr.addColorStop(0, 'rgba(20,18,16,.85)'); gr.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = gr; g.fillRect(LX(3.6), 0, LX(1.6), AH * 0.7); }
    livery.needsUpdate = true;
  };
  function rr(x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(Math.min(x, x + w), Math.min(y, y + h), Math.abs(w), Math.abs(h), r); }
  function crack(cx: number, cy: number, s: number) {
    g.strokeStyle = 'rgba(245,250,255,.95)'; g.lineWidth = 2;
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + cx * 0.01; g.beginPath(); g.moveTo(cx, cy); let px = cx, py = cy; for (let k = 1; k <= 3; k++) { px += Math.cos(a + Math.sin(k * i) * 0.4) * s * 0.35; py += Math.sin(a + Math.sin(k * i) * 0.4) * s * 0.35; g.lineTo(px, py); } g.stroke(); }
    g.beginPath(); g.arc(cx, cy, s * 0.3, 0, 7); g.stroke();
  }
  paint();

  // ---------------------------------------------------------------------------------------- fuselage
  const white = M(0xffffff, { map: livery, roughness: 0.32, metalness: 0.18 }), steel = M(0xb9c4d2, { metalness: 0.6, roughness: 0.35 }), dark = M(0x23262e, { roughness: 0.8 }), rubber = M(0x16171c, { roughness: 0.9 });
  const pts: THREE.Vector2[] = []; for (let i = 0; i <= 56; i++) { const x = (i / 56) * L; pts.push(new THREE.Vector2(Math.max(0.001, radius(x)), x)); }
  const fus = new THREE.LatheGeometry(pts, 32, Math.PI, Math.PI * 2).rotateZ(-Math.PI / 2);
  const hull = add(fus, white, body, 0, AXIS, 0);
  void hull;
  // the door: a curved panel on our side, a small window, a handle
  const dc = document.createElement('canvas'); dc.width = 128; dc.height = 256; const dg = dc.getContext('2d')!;
  dg.fillStyle = '#f6f7fb'; dg.fillRect(0, 0, 128, 256); dg.strokeStyle = '#9aa0ac'; dg.lineWidth = 6; dg.strokeRect(4, 4, 120, 248); dg.fillStyle = '#1f8a45'; dg.fillRect(0, 150, 128, 14); dg.fillStyle = '#d6a72c'; dg.fillRect(0, 140, 128, 6);
  dg.fillStyle = INK; dg.beginPath(); dg.ellipse(64, 70, 24, 30, 0, 0, 7); dg.fill(); dg.fillStyle = '#7fb8f0'; dg.beginPath(); dg.ellipse(64, 70, 18, 24, 0, 0, 7); dg.fill(); dg.fillStyle = '#5a6070'; dg.fillRect(86, 120, 26, 10);
  const dtex = new THREE.CanvasTexture(dc); dtex.colorSpace = THREE.SRGBColorSpace; texs.push(dtex);
  const door = new THREE.Group(); body.add(door); door.position.set((DOOR.x0 + DOOR.x1) / 2, AXIS, 0);
  { // a plane bent onto the fuselage, a hair outside it
    const geo = new THREE.PlaneGeometry(DOOR.x1 - DOOR.x0, 1.02, 1, 8), p = geo.attributes.position, rr0 = R + 0.014;
    for (let i = 0; i < p.count; i++) { const a = (p.getY(i) - 0.09) / rr0; p.setXYZ(i, p.getX(i), Math.sin(a) * rr0, Math.cos(a) * rr0); }
    geo.computeVertexNormals(); add(geo, M(0xffffff, { map: dtex, roughness: 0.35, side: THREE.DoubleSide }), door); }
  // ---------------------------------------------------------------------------------------- wings
  const planform: [number, number][] = [[0, 0], [1.45, 0], [1.45 + 0.35, 2.55], [0.95 + 0.35, 2.55]];
  const wingGeo = (s: 1 | -1) => { const geo = extrude(planform.map(([x, z]) => [x, z * s] as [number, number]), 0.1, 0.03).rotateX(Math.PI / 2); return geo; };
  const wingN = new THREE.Group(), wingF = new THREE.Group(); body.add(wingN, wingF);
  for (const [grp, s] of [[wingN, 1], [wingF, -1]] as [THREE.Group, 1 | -1][]) {
    grp.position.set(2.0, 0.98, 0);
    add(wingGeo(s), white, grp, 0, 0.05, s * 0.55);
    // winglet with the green tip
    add(extrude([[0, 0], [0.5, 0], [0.62, 0.55], [0.38, 0.55]], 0.06, 0.01), M(0x1f8a45), grp, 1.3, 0.05, s * 3.08).rotation.y = 0;
  }
  // ---------------------------------------------------------------------------------------- engines at the back
  const engN = new THREE.Group(), engF = new THREE.Group(); body.add(engN, engF);
  for (const [grp, s] of [[engN, 1], [engF, -1]] as [THREE.Group, 1 | -1][]) {
    grp.position.set(4.05, AXIS + 0.38, s * 0.98);
    add(new THREE.CapsuleGeometry(0.28, 0.75, 6, 16).rotateZ(Math.PI / 2), white, grp);
    add(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 18).rotateZ(Math.PI / 2), steel, grp, -0.55, 0, 0);
    add(new THREE.CircleGeometry(0.22, 18).rotateY(-Math.PI / 2), dark, grp, -0.61, 0, 0);
    add(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 16).rotateZ(Math.PI / 2), dark, grp, 0.66, 0, 0);
    add(new THREE.BoxGeometry(0.5, 0.1, 0.4), white, grp, 0.05, -0.08, -s * 0.28);
  }
  // ---------------------------------------------------------------------------------------- the tail, with the leaf
  const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512; const fg = fc.getContext('2d')!;
  fg.fillStyle = '#f6f7fb'; fg.fillRect(0, 0, 512, 512);
  fg.save(); fg.translate(250, 210); fg.rotate(-0.5); fg.fillStyle = '#2f9e4f'; fg.beginPath(); fg.moveTo(0, -120); fg.quadraticCurveTo(100, -10, 0, 120); fg.quadraticCurveTo(-100, -10, 0, -120); fg.fill(); fg.strokeStyle = '#1b6a34'; fg.lineWidth = 8; fg.beginPath(); fg.moveTo(0, -100); fg.lineTo(0, 150); fg.stroke(); fg.restore();
  text(fg, t(tr('100 % OFFSET', '100 % KOMPENSIERT')), 256, 420, 440, 64, { color: '#1f8a45', font: FONT });
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; texs.push(ftex);
  const tail = new THREE.Group(); body.add(tail); tail.position.set(4.2, AXIS + 0.35, 0);
  { const fin: [number, number][] = [[0, 0], [1.1, 0], [1.35, 1.45], [0.85, 1.45]], geo = extrude(fin, 0.12, 0.03);
    const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.4, p.getY(i) / 1.5);
    add(geo, M(0xffffff, { map: ftex, roughness: 0.35 }), tail, 0, 0, -0.06);
    const stab = extrude([[0, -1.25], [0.55, -1.25], [0.7, 1.25], [0.15, 1.25]].map(([x, z]) => [x, z] as [number, number]), 0.08, 0.02).rotateX(Math.PI / 2);
    add(stab, white, tail, 0.85, 1.48, 0); }
  // ---------------------------------------------------------------------------------------- landing gear
  const gear = new THREE.Group(); body.add(gear);
  const leg = (x: number, z: number, top: number) => { const g0 = new THREE.Group(); g0.position.set(x, 0, z); gear.add(g0); add(new THREE.CylinderGeometry(0.045, 0.045, top - 0.2, 8).translate(0, 0.2 + (top - 0.2) / 2, 0), steel, g0); for (const dz of [-0.09, 0.09]) add(new THREE.CylinderGeometry(0.2, 0.2, 0.13, 18).rotateX(Math.PI / 2), rubber, g0, 0, 0.2, dz); return g0; };
  const legs = [leg(0.95, 0, AXIS - radius(0.95) + 0.05), leg(2.75, 0.62, 1.0), leg(2.75, -0.62, 1.0)];

  // orientation on the apron: nose to the left and a little towards the camera; the nose tip stands just right of the
  // middle, where the jet's body begins in the simulation
  group.rotation.y = 0.33; group.position.set(1.02, 0, 0.32);

  // ---------------------------------------------------------------------------------------- smoke, shards, loose parts
  const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d')!; const rg = sg.createRadialGradient(32, 32, 2, 32, 32, 31); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.5, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64);
  const puffTex = new THREE.CanvasTexture(sc); texs.push(puffTex);
  // the smoke, the shards and whatever came off live in the world, next to the jet
  const puffs: Puff[] = [], fx = new THREE.Group();
  const world = new THREE.Group(); world.add(fx);
  const smokeMat = (fire: boolean) => { const m = new THREE.SpriteMaterial({ map: puffTex, color: fire ? 0xff8a2a : 0x2a2a30, transparent: true, depthWrite: false, opacity: 0, blending: fire ? THREE.AdditiveBlending : THREE.NormalBlending }); mats.push(m); return m; };
  for (let i = 0; i < 46; i++) { const fire = i % 3 === 0, s = new THREE.Sprite(smokeMat(fire)); s.visible = false; fx.add(s); puffs.push({ s, v: new THREE.Vector3(), age: 1, life: 1, grow: 1, fire }); }
  const shardGeo = [new THREE.BoxGeometry(0.16, 0.03, 0.11), new THREE.TetrahedronGeometry(0.09), new THREE.BoxGeometry(0.07, 0.07, 0.07)]; geos.push(...shardGeo);
  const shardMat = [white, steel, M(0x1f8a45), M(0xd6a72c, { metalness: 0.6 })];
  const loose: Loose[] = [];
  const shards: Loose[] = []; for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(shardGeo[i % 3], shardMat[i % 4]); m.castShadow = true; m.visible = false; fx.add(m); shards.push({ o: m, v: new THREE.Vector3(), w: new THREE.Vector3(), floor: 0.03, rest: true }); }
  let shardAt = 0, puffAt = 0, smoke = 0, fire = 0, emit = 0;
  const v3 = new THREE.Vector3(), off = new THREE.Vector3();
  /** a part leaves the jet: it keeps its place in the world and flies from there */
  const free = (o: THREE.Object3D, v: [number, number, number], w: [number, number, number], floor: number) => {
    o.updateWorldMatrix(true, false); const m = o.matrixWorld.clone(); o.removeFromParent(); world.add(o);
    m.decompose(o.position, o.quaternion, o.scale); loose.push({ o, v: new THREE.Vector3(...v), w: new THREE.Vector3(...w), floor, rest: false });
  };
  const spray = (p: THREE.Vector3, n: number, dir: number, power = 1) => {
    for (let i = 0; i < n; i++) {
      const s = shards[shardAt++ % shards.length], k = Math.sin(shardAt * 12.9898) * 43758.5453, r = k - Math.floor(k), q = Math.sin(shardAt * 78.233) * 43758.5453, r2 = q - Math.floor(q);
      s.o.visible = true; s.o.position.copy(p); s.rest = false;
      s.v.set(dir * (0.8 + r * 2.4) * power, (1.6 + r2 * 2.6) * power, (r - 0.5) * 2.6); s.w.set(r * 14, r2 * 12, (r - r2) * 10);
    }
  };
  const puff = (p: THREE.Vector3, isFire: boolean, size: number) => {
    for (let i = 0; i < puffs.length; i++) {
      const q = puffs[(puffAt + i) % puffs.length]; if (q.fire !== isFire || q.age < q.life) continue;
      puffAt = (puffAt + i + 1) % puffs.length;
      q.s.position.copy(p); q.age = 0; q.life = isFire ? 0.5 : 1.8; q.grow = size; q.s.visible = true; q.s.scale.setScalar(size * 0.4);
      const k = Math.sin((puffAt + 1) * 91.7) * 1000; q.v.set(0.25 + (k - Math.floor(k)) * 0.3, isFire ? 1.4 : 0.9, -0.1);
      return;
    }
  };

  let steps = 0, shake = 0, squash = 0, fall = 0, fallen = false;
  const pos = new THREE.Vector3();
  const at = (what: 'engine' | 'door' | 'wing' | 'tail' | 'nose' | 'mid'): THREE.Vector3 => {
    const local = { engine: [4.05, AXIS + 0.38, 1.0], door: [1.2, AXIS, R], wing: [2.9, 1.0, 1.8], tail: [4.9, AXIS + 1.3, 0], nose: [0.1, AXIS, 0.3], mid: [2.2, AXIS, R] }[what];
    group.updateWorldMatrix(true, true); return pos.set(local[0], local[1], local[2]).applyMatrix4(body.matrixWorld).clone();
  };
  const model: JetModel = {
    group,
    setSteps(n: number) {
      for (let s = steps + 1; s <= n; s++) {
        switch (s) {
          case 1: for (let i = 0; i < 5; i++) dents.push([LX(0.4 + i * 0.35), AY(0.3 - i * 0.12), 2]); break;
          case 2: cracked = true; break;
          case 3: doorOff = true; free(door, [-2.6, 2.4, 2.2], [3, 6, 5], 0.02); break;
          case 4: holes = true; spray(at('mid'), 10, -1, 0.8); break;
          case 5: free(wingN, [0.6, 1.6, 2.6], [1.2, 0.4, 2.4], 0.05); break;
          case 6: smoke = 1; scorch = 0.6; break;
          case 7: free(tail, [1.8, 2.6, -0.6], [0.6, 1.4, -3.4], 0.1); fire = 1; scorch = 1; break;
          case 8: fallen = true; fire = 1; smoke = 1.6; for (const l of legs) l.visible = false; free(engN, [0.5, 1.8, 2.2], [2, 3, 1], 0.28); break;
        }
      }
      if (n !== steps) { steps = n; paint(); }
    },
    hit(x, y, str, dir) {
      shake = Math.min(1, shake + 0.25 + str * 0.12); squash = Math.min(0.08, squash + str * 0.012);
      // a dent where it landed, if it landed on the fuselage
      if (str >= 2 && dents.length < 40) {
        body.updateWorldMatrix(true, false); const lp = v3.set(x, y, 0.35).applyMatrix4(new THREE.Matrix4().copy(body.matrixWorld).invert());
        const lx = Math.max(0.15, Math.min(L - 0.4, lp.x + (dents.length % 3) * 0.12)), dy = Math.max(-R * 0.9, Math.min(R * 0.9, lp.y - AXIS));
        dents.push([LX(lx), AY(dy) + ((dents.length * 37) % 40) - 20, Math.min(4, str)]); emit++;
      }
      if (str >= 3) spray(v3.set(x, y, 0.4), 3 + str, dir, 0.6 + str * 0.15);
    },
    update(dt, time) {
      if (!world.parent && group.parent) group.parent.add(world);
      if (emit) { emit = 0; paint(); }
      // shaking and squashing after a blow, the fall at the end
      shake *= Math.exp(-dt * 9); squash *= Math.exp(-dt * 6);
      const j = Math.sin(time * 70) * shake;
      if (fallen) fall = Math.min(1, fall + dt * 2.6);
      const drop = fall * fall;
      body.position.set(j * 0.05, -drop * 0.62 + Math.abs(j) * 0.02, 0); body.rotation.z = j * 0.012 + drop * 0.07; body.rotation.x = drop * -0.05;
      body.scale.set(1 + squash * 0.5, 1 - squash, 1);
      // loose parts and shards: gravity, the apron, friction
      for (const l of [...loose, ...shards]) {
        if (l.rest || !l.o.visible) continue;
        l.v.y -= 9.8 * dt; l.o.position.addScaledVector(l.v, dt); l.o.rotation.x += l.w.x * dt; l.o.rotation.y += l.w.y * dt; l.o.rotation.z += l.w.z * dt;
        if (l.o.position.y < l.floor) { l.o.position.y = l.floor; if (Math.abs(l.v.y) > 1.2) { l.v.y *= -0.32; l.v.x *= 0.6; l.v.z *= 0.6; l.w.multiplyScalar(0.5); } else { l.v.set(0, 0, 0); l.w.set(0, 0, 0); l.rest = true; } }
      }
      // smoke from the engine on our side, fire later
      if (dt > 0 && (smoke || fire)) {
        const e = fallen ? at('engine').setY(0.7) : at('engine');
        if (smoke && Math.random() < dt * 14 * smoke) puff(v3.copy(e).add(off.set(0.3, 0.1, 0)), false, 1.2 + Math.random() * 0.8);
        if (fire && Math.random() < dt * 18 * fire) puff(v3.copy(e).add(off.set(0.1 + Math.random() * 0.3, 0, 0.2)), true, 0.7 + Math.random() * 0.4);
        if (fallen && Math.random() < dt * 8) puff(at('mid').add(off.set(Math.random() * 1.5 - 0.5, -0.4, 0)), false, 1.6);
      }
      for (const q of puffs) {
        if (q.age >= q.life) { q.s.visible = false; continue; }
        q.age += dt; const k = q.age / q.life; q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(q.grow * (0.4 + k * 1.3));
        (q.s.material as THREE.SpriteMaterial).opacity = (q.fire ? 0.9 : 0.75) * Math.min(1, k * 6) * (1 - k);
      }
    },
    at,
    warm() { group.parent?.add(world); for (const q of puffs) q.s.visible = true; },
    dispose() { world.removeFromParent(); group.removeFromParent(); for (const x of geos) x.dispose(); for (const m of mats) m.dispose(); for (const x of texs) x.dispose(); },
  };
  return model;
}
