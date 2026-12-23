// The airfield of the bonus stage: a small apron in March, a hangar for the rich, a tower, a windsock that always
// points the wrong way, a red carpet to a door that will not be there for long. The jet itself is not part of the
// stage (src/assets/jet.ts), it comes with the bonus stage.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { t, tr } from '../../game/lang.ts';
import type { StageModel } from '../contracts.ts';
import { BODY, FONT, keyLight, text } from './common-b.ts';
import { heap, noiseTex, rng, Sky } from './kit.ts';

export function build(_renderer: THREE.WebGLRenderer): StageModel {
  const group = new THREE.Group(), r = rng(31), noise = noiseTex();
  const mats: THREE.Material[] = [], geos: THREE.BufferGeometry[] = [], texs: THREE.Texture[] = [noise];
  const M = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }); mats.push(m); return m; };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group, shadow = true) => { geos.push(geo); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; parent.add(o); return o; };
  const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, repeat = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; if (repeat) tx.wrapS = tx.wrapT = THREE.RepeatWrapping; texs.push(tx); return tx; };

  // ---------------------------------------------------------------------------------------- the apron
  const tarmac = canvas(2048, 1024, (g) => {
    g.fillStyle = '#5b5f68'; g.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 9000; i++) { const v = 70 + r() * 50; g.fillStyle = `rgba(${v},${v + 3},${v + 10},${0.25 + r() * 0.3})`; g.fillRect(r() * 2048, r() * 1024, 2 + r() * 3, 2 + r() * 3); }
    // concrete slabs, a yellow lead-in line to the stand, the stand mark, tyre marks
    g.strokeStyle = 'rgba(30,32,38,.55)'; g.lineWidth = 4; for (let x = 0; x <= 2048; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); } for (let y = 0; y <= 1024; y += 256) { g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); }
    g.strokeStyle = '#f2c230'; g.lineWidth = 20; g.beginPath(); g.moveTo(0, 470); g.bezierCurveTo(700, 470, 900, 520, 2048, 520); g.stroke();
    g.strokeStyle = '#f2c230'; g.lineWidth = 12; g.setLineDash([60, 40]); g.beginPath(); g.moveTo(0, 650); g.lineTo(2048, 650); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#f4f4f0'; g.fillRect(1180, 420, 18, 200); text(g, 'P7', 1300, 600, 200, 120, { color: '#f4f4f0', font: FONT });
    g.strokeStyle = 'rgba(16,16,20,.35)'; g.lineWidth = 16; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(200 + i * 220, 380 + i * 7); g.bezierCurveTo(700 + i * 100, 420, 1100, 460 + i * 6, 1700, 470 + i * 9); g.stroke(); }
  });
  add(new THREE.PlaneGeometry(40, 20).rotateX(-Math.PI / 2), M(0xffffff, { map: tarmac, roughness: 0.62, metalness: 0.05 }), 0, 0, -4, group, false);
  // grass and old snow behind the apron, a strip of runway further back
  add(new THREE.PlaneGeometry(90, 40).rotateX(-Math.PI / 2), M(0x6f8a4a, { roughness: 1 }), 0, -0.02, -34, group, false);
  add(new THREE.PlaneGeometry(90, 3.2).rotateX(-Math.PI / 2), M(0x45484f, { roughness: 0.9 }), 0, -0.01, -19, group, false);
  for (let i = 0; i < 22; i++) add(new THREE.PlaneGeometry(2.2, 0.25).rotateX(-Math.PI / 2), M(0xf0f0ea), -42 + i * 4, 0, -19, group, false);
  for (let i = 0; i < 16; i++) add(heap(0.6 + r() * 1.3, 0.22 + r() * 0.2, r, 0.2), M(0xdfe6ee, { roughness: 0.95 }), -18 + i * 2.4 + r(), -0.05, -14.5 - r() * 2);
  for (const [x, z] of [[-7.5, 2.5], [8.2, 2.2], [-6.2, -5.2]] as [number, number][]) add(heap(0.9, 0.3, r, 0.25), M(0xc9d0d8, { roughness: 0.95 }), x, -0.05, z);
  // edge lights along the far edge of the apron
  const blue = M(0x2a6aff, { emissive: 0x2a6aff, emissiveIntensity: 2.2 });
  for (let i = 0; i < 12; i++) { add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), M(0xd8dde4), -15 + i * 2.7, 0.15, -9.6); add(new THREE.SphereGeometry(0.06, 8, 6), blue, -15 + i * 2.7, 0.32, -9.6, group, false); }

  // ---------------------------------------------------------------------------------------- the hangar
  const hangarSign = canvas(1024, 160, (g) => { g.fillStyle = '#1c2a4a'; g.fillRect(0, 0, 1024, 160); text(g, t(tr('EXECUTIVE HANGAR · NO ENTRY FOR THE CLIMATE', 'EXECUTIVE HANGAR · KLIMA MUSS DRAUSSEN BLEIBEN')), 512, 82, 980, 70, { color: '#f2c230', font: FONT }); });
  const shell = M(0xb8c2cf, { roughness: 0.55, metalness: 0.35 }), dark = M(0x15171e, { roughness: 1 });
  const hx = -2.5, hz = -12.5;
  { const roof = new THREE.CylinderGeometry(6.5, 6.5, 9, 28, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2); roof.scale(1, 0.45, 1); add(roof, M(0x9aa6b4, { roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), hx, 4.2, hz);
    add(new THREE.BoxGeometry(13, 4.2, 9), shell, hx, 2.1, hz); add(new THREE.PlaneGeometry(10.4, 3.9), dark, hx, 1.95, hz + 4.51, group, false);
    for (let i = 0; i < 8; i++) add(new THREE.BoxGeometry(0.12, 3.9, 0.12), M(0x7d8794, { metalness: 0.5 }), hx - 5.2 + i * 1.5, 1.95, hz + 4.56);
    // a banner across the doors, low enough to stay below the bars of the HUD
    add(new THREE.PlaneGeometry(8.4, 1.3), M(0xffffff, { map: hangarSign, emissive: 0xffffff, emissiveMap: hangarSign, emissiveIntensity: 0.35 }), hx, 3.0, hz + 4.62, group, false); }
  // ---------------------------------------------------------------------------------------- the tower
  { const tx = 9.5, tz = -14; add(new THREE.CylinderGeometry(0.9, 1.15, 7, 16), M(0xe8e4dc), tx, 3.5, tz); add(new THREE.CylinderGeometry(1.9, 1.5, 1.6, 12), M(0x3a5a7a, { roughness: 0.15, metalness: 0.6, emissive: 0x2a4a6a, emissiveIntensity: 0.3 }), tx, 7.8, tz); add(new THREE.CylinderGeometry(2.1, 2.1, 0.25, 12), M(0xe8e4dc), tx, 8.7, tz); add(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), M(0x888888), tx, 9.5, tz); add(new THREE.SphereGeometry(0.12, 8, 6), M(0xff2020, { emissive: 0xff2020, emissiveIntensity: 3 }), tx, 10.2, tz, group, false); }
  // ---------------------------------------------------------------------------------------- the windsock: orange and white, pointing at the hangar
  const sock = new THREE.Group(); group.add(sock); sock.position.set(-9.2, 0, -6.5);
  add(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), M(0xd8dde4, { metalness: 0.4 }), 0, 2.3, 0, sock);
  const cone = new THREE.Group(); cone.position.set(0, 4.5, 0); sock.add(cone);
  const stripes = canvas(256, 64, (g) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#f4f4f0' : '#ff6a1a'; g.fillRect(i * 51.2, 0, 51.2, 64); } });
  const sockGeo = new THREE.CylinderGeometry(0.16, 0.34, 1.8, 16, 6, true).rotateZ(Math.PI / 2).translate(0.9, 0, 0); { const uv = sockGeo.attributes.uv, p = sockGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 1.8, uv.getX(i)); }
  const sockMesh = add(sockGeo, M(0xffffff, { map: stripes, side: THREE.DoubleSide, roughness: 0.9 }), 0, 0, 0, cone); void sockMesh;
  // ---------------------------------------------------------------------------------------- red carpet and the VIP sign, for the door of the jet
  add(new THREE.BoxGeometry(1.0, 0.02, 2.6), M(0xb0182a, { roughness: 0.95 }), 1.9, 0.01, 1.75, group, false);
  for (const x of [1.25, 2.55]) for (const z of [0.8, 2.8]) { add(new THREE.CylinderGeometry(0.035, 0.12, 0.95, 10).translate(0, 0.47, 0), M(0xd6a72c, { metalness: 0.8, roughness: 0.25 }), x, 0, z); }
  for (const x of [1.25, 2.55]) { const rope = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.88, 0.8), new THREE.Vector3(x, 0.65, 1.8), new THREE.Vector3(x, 0.88, 2.8)), 12, 0.025, 6); add(rope, M(0x8a1020)); }
  const vip = canvas(256, 160, (g) => { g.fillStyle = '#15161c'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#d6a72c'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 144); text(g, 'VIP', 128, 62, 200, 76, { color: '#d6a72c', font: FONT }); text(g, t(tr('Very Important Polluter', 'Sehr wichtiger Verschmutzer')), 128, 124, 220, 26, { color: '#f4f4f0', font: BODY }); });
  add(new THREE.BoxGeometry(0.06, 1.2, 0.06), M(0x333333), -3.4, 0.6, -2.6); add(new THREE.PlaneGeometry(0.9, 0.56), M(0xffffff, { map: vip }), -3.4, 1.35, -2.56);
  // ---------------------------------------------------------------------------------------- a fuel truck that nobody needs to see twice, and cones
  for (const [x, z] of [[-4.9, 1.6], [-4.3, -6.2], [5.1, 2.4]] as [number, number][]) { add(new THREE.ConeGeometry(0.17, 0.5, 12).translate(0, 0.25, 0), M(0xff6a1a), x, 0, z); add(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12).translate(0, 0.2, 0), M(0xffffff), x, 0, z); }
  { const tk = new THREE.Group(); tk.position.set(-8.5, 0, -10.5); tk.rotation.y = 0.5; group.add(tk); add(new THREE.BoxGeometry(1.6, 1.4, 1.7), M(0xf2c230), -2, 1.0, 0, tk); add(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 18).rotateZ(Math.PI / 2), M(0xe8e8e8, { metalness: 0.5, roughness: 0.3 }), 0.6, 1.25, 0, tk); for (const x of [-2, 0, 1.6]) for (const z of [-0.8, 0.8]) add(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14).rotateX(Math.PI / 2), M(0x16171c), x, 0.36, z, tk); }
  // ---------------------------------------------------------------------------------------- a fence, hills, the sky
  for (let i = 0; i < 40; i++) add(new THREE.CylinderGeometry(0.04, 0.04, 2, 6), M(0x8a9098, { metalness: 0.4 }), -40 + i * 2, 1, -17.2);
  add(new THREE.PlaneGeometry(80, 1.8), M(0x9aa2aa, { transparent: true, opacity: 0.25, side: THREE.DoubleSide }), 0, 1.1, -17.2, group, false);
  for (let i = 0; i < 9; i++) { const w = 14 + r() * 14; add(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(w, 3 + r() * 4, 5), M(i % 2 ? 0x5e7a52 : 0x6a8a5c, { roughness: 1 }), -60 + i * 15, 0, -48 - r() * 10, group, false); }
  const sky = new Sky({ noise, top: 0x5f9ae0, mid: 0x9fc8f0, low: 0xe8eef2, span: 0.42, clouds: { lit: 0xffffff, dark: 0xb8c4d4, cover: 0.48, scale: 0.9, speed: 0.002 } }); group.add(sky.mesh);

  merge(group, sock, geos);
  const key = keyLight(group, 0xfff2dc, 2.7, -4, 9, 6), hemi = new THREE.HemisphereLight(0xcfe4ff, 0x5a5a50, 1.0); group.add(hemi);
  let gust = 0;
  return {
    group, key, fog: { color: 0xcad8e6, near: 22, far: 80 }, background: new THREE.Color(0x9fc8f0), rim: 0xfff4e0, grade: { exposure: 1.02, saturation: 1.05, shadows: 0xf2f4ff, highlights: 0xfffaf0, bloom: 0.7 },
    update(dt, time) {
      sky.update(time); gust = Math.max(0, gust - dt * 0.8);
      // the windsock flaps, and turns a little towards whatever just exploded
      cone.rotation.y = -0.6 + Math.sin(time * 0.37) * 0.25 + gust * 0.9; cone.rotation.z = -0.25 + Math.sin(time * 2.1) * 0.06 - gust * 0.2; sockMesh.rotation.x = Math.sin(time * 5.3) * 0.08;
    },
    react(e) { if (e === 'heavy' || e === 'ko' || e === 'super') gust = Math.min(1, gust + (e === 'ko' ? 1 : 0.4)); },
    dispose() { group.removeFromParent(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const x of texs) x.dispose(); (sky.mesh.material as THREE.Material).dispose(); sky.mesh.geometry.dispose(); (key.shadow.map ?? key).dispose(); },
  };
}

/** The apron is built from some 160 small meshes. Everything that stands still and looks the same (same material values,
 *  same shadows) becomes one mesh: about 30 draw calls instead of 160, twice that with the shadow pass. */
function merge(group: THREE.Group, keep: THREE.Object3D, geos: THREE.BufferGeometry[]): void {
  group.updateMatrixWorld(true);
  const sets = new Map<string, THREE.Mesh[]>(), hex = (c?: THREE.Color) => c?.getHexString() ?? '-';
  group.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).type !== 'MeshStandardMaterial') return;
    for (let p = m.parent; p; p = p.parent) if (p === keep) return;
    const x = m.material as THREE.MeshStandardMaterial, g = m.geometry;
    const k = [hex(x.color), x.roughness, x.metalness, hex(x.emissive), x.emissiveIntensity, x.map?.uuid, x.emissiveMap?.uuid, x.transparent, x.opacity, x.side, x.flatShading, m.castShadow, m.receiveShadow, !!g.index, Object.keys(g.attributes).sort().join()].join('|');
    let l = sets.get(k); if (!l) sets.set(k, (l = [])); l.push(m);
  });
  for (const l of sets.values()) {
    if (l.length < 2) continue;
    const parts = l.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld)), one = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    if (!one) continue;
    const m = new THREE.Mesh(one, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; group.add(m); geos.push(one);
    for (const o of l) { o.removeFromParent(); o.geometry.dispose(); }
  }
}
