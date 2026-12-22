// Preview of the stages with the game's renderer.
// URL: stage=yard|market|shop|training|factory|summit|basement, camera as in viewer.ts (tx ty tz dist yaw pitch fov, t = freeze time),
// ev=heavy (StageEvent fired `evt` seconds before the freeze time, default 0.25) evx=0, heat=0..1, thaw=0..1, fighters=0,
// focus=x (where the key light looks), env=0.55 (environment intensity)
// views=tx:dist:yaw:ty:pitch:fov;... draws several cameras into one picture (cols=2, cell=960), everything after tx is optional
import * as THREE from 'three';
import { createViewer, params, num } from './viewer.ts';
import { placeholderBody } from './placeholder.ts';
import { applyPose } from '../render/rig.ts';
import { BASES } from '../render/pose.ts';
import type { StageEvent, StageModel } from '../assets/contracts.ts';

const mods = import.meta.glob('../assets/stages/{yard,market,training,factory,summit,basement,shop,suburb,ski,glacier,easter,skihall,depot}.ts') as Record<string, () => Promise<{ build(r: THREE.WebGLRenderer): StageModel }>>;
const name = params.get('stage') ?? 'yard';
const isShop = name === 'shop';
const v = createViewer({ lights: false, floor: false, dist: isShop ? 4.61 : 6.5, ty: isShop ? 1.0 : 1.1 });
if (isShop && !params.has('tx')) { // the game's camera in the shop: x 0.75, y 1.12, dist 5.6, yaw -6, pitch 3, fov 34
  const y = -6 * Math.PI / 180, p = 3 * Math.PI / 180; v.camera.fov = 34; v.camera.updateProjectionMatrix(); v.camera.position.set(0.75 + Math.sin(y) * Math.cos(p) * 5.6, 1.12 + Math.sin(p) * 5.6, Math.cos(y) * Math.cos(p) * 5.6); v.camera.lookAt(0.75, 1.12, 0);
}

const mod = await mods[`../assets/stages/${name}.ts`]();
await (await import('../assets/stages/common-b.ts')).fonts;
const t0 = performance.now();
const stage = mod.build(v.pipeline.renderer);
const buildMs = Math.round(performance.now() - t0);
console.log(`build ${name}: ${buildMs} ms`);

v.scene.add(stage.group);
v.scene.background = stage.background;
if (stage.fog) v.scene.fog = new THREE.Fog(stage.fog.color, stage.fog.near, stage.fog.far);
v.scene.environmentIntensity = num('env', 0.55);
const g = stage.grade ?? {};
if (g.exposure !== undefined) v.pipeline.grade.exposure = g.exposure;
v.pipeline.grade.saturation = (g.saturation ?? 1) * 1.08; // the same factors as in render/fightScene.ts
v.pipeline.grade.bloom = 0.55 * (g.bloom ?? 1);
if (g.shadows !== undefined) v.pipeline.grade.shadows.setHex(g.shadows);
if (g.highlights !== undefined) v.pipeline.grade.highlights.setHex(g.highlights);
v.ctx.fx.rimColor.value.setHex(stage.rim);

// the game moves the key light along with the fighters
const focus = num('focus', num('tx', 0));
const keyBase = stage.key.position.clone();
stage.key.position.x = keyBase.x + focus; stage.key.target.position.x = focus;

if (params.get('fighters') !== '0') {
  if (isShop) {
    const b = placeholderBody(v.ctx, 0); v.scene.add(b.root);
    applyPose(b, BASES.stand, { x: -1.35, y: 0, facing: 1, lift: 0, rolling: 0 }); b.root.position.z = 0.55;
    const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.5, 6, 14), new THREE.MeshStandardMaterial({ color: 0x1a1820, roughness: 0.8 }));
    r.position.set(0.15, 1.1, -1.25); r.castShadow = true; v.scene.add(r);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 10), new THREE.MeshStandardMaterial({ color: 0x9a9aa0 }));
    beard.position.set(0.15, 1.62, -1.0); beard.rotation.x = Math.PI; v.scene.add(beard);
  } else {
    const a = placeholderBody(v.ctx), b = placeholderBody(v.ctx);
    v.scene.add(a.root, b.root);
    applyPose(a, BASES.stand, { x: focus - 1.1, y: 0, facing: 1, lift: 0, rolling: 0 });
    applyPose(b, BASES.stand, { x: focus + 1.1, y: 0, facing: -1, lift: 0, rolling: 0 });
  }
}

const ev = params.get('ev') as StageEvent | null, evx = num('evx', focus), evAt = num('t', 0) - num('evt', 0.25);
let fired = false;
if (params.has('heat')) stage.setHeat?.(num('heat', 0));
if (params.has('thaw')) stage.setThaw?.(num('thaw', 0));
/** draw calls and triangles of the stage alone */
const stats = () => {
  let calls = 0, shadow = 0, tris = 0;
  stage.group.traverseVisible((o) => {
    const m = o as THREE.Mesh, g = m.geometry as THREE.InstancedBufferGeometry | undefined; if (!g) return;
    const n = ((g.index ? g.index.count : g.attributes.position.count) / 3) * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : g.isInstancedBufferGeometry ? g.instanceCount : 1);
    calls++; tris += (o as THREE.LineSegments).isLineSegments ? 0 : n; if (m.castShadow) shadow++;
  });
  return { stageCalls: calls, shadowCalls: shadow, stageTris: Math.round(tris) };
};
const step = (dt: number, time: number) => {
  if (ev && !fired && time >= evAt) { fired = true; stage.react(ev, evx); }
  if (stage.fog && v.scene.fog) { const f = v.scene.fog as THREE.Fog; f.color.setHex(stage.fog.color); f.near = stage.fog.near; f.far = stage.fog.far; }
  stage.update(dt, time);
};
if (params.has('views')) {
  const list = params.get('views')!.split(';').map((s) => s.split(':').map(Number)), cols = num('cols', 2), cw = num('cell', 960), ch = Math.round((cw * 9) / 16);
  const sheet = document.createElement('canvas'); sheet.width = cols * cw; sheet.height = Math.ceil(list.length / cols) * ch; sheet.style.cssText = 'position:fixed;left:0;top:0;z-index:9'; document.body.append(sheet);
  const c = sheet.getContext('2d')!, freeze = num('t', 2); v.pipeline.resize(cw, ch);
  for (let time = 0; time < freeze;) { const dt = Math.min(1 / 60, freeze - time); time += dt; v.ctx.fx.time.value = time; step(dt, time); if (dt < 1e-4) break; }
  for (const [i, [tx, dist = 6.5, yaw = 0, ty = 1.15, pitch = 2.4, fov = 32]] of list.entries()) {
    const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180, cam = v.camera; cam.fov = fov; cam.aspect = 16 / 9; cam.updateProjectionMatrix();
    cam.position.set(tx + Math.sin(y) * Math.cos(p) * dist, ty + Math.sin(p) * dist, Math.cos(y) * Math.cos(p) * dist); cam.lookAt(tx, ty, 0);
    stage.key.target.position.x = tx; stage.key.position.x = keyBase.x + tx; v.pipeline.render(v.scene, cam, freeze); v.pipeline.render(v.scene, cam, freeze);
    c.drawImage(v.pipeline.renderer.domElement, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch);
  }
  (window as unknown as { __ready: boolean }).__ready = true;
} else v.run(step);
const info = (window as unknown as { __info?: () => Record<string, unknown> }).__info ?? (() => ({}));
(window as unknown as { __info: () => unknown }).__info = () => ({ ...info(), ...stats(), buildMs, textures: v.pipeline.renderer.info.memory.textures, geometries: v.pipeline.renderer.info.memory.geometries });
(window as unknown as { __stage: StageModel }).__stage = stage;
console.log('stats', JSON.stringify({ buildMs, ...stats() }));
