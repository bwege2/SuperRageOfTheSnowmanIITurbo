// The pictures of the select screen, taken with the real models in front of a green wall: /dev/portraits.html
// tools/portraits.mjs saves them to public/portraits/<id>.webp. ?only=karen,gag3 takes just these.
import * as THREE from 'three';
import '../ui/style.ts';
import '../assets/anim/index.ts';
import { loadCore } from '../assets/registry.ts';
import { BOSSES, bossDef, foeDef, FOES } from '../game/opponents.ts';
import { GAG } from '../game/roster.ts';
import type { BossId } from '../assets/contracts.ts';
import { FightScene } from '../render/fightScene.ts';
import { Pipeline } from '../render/pipeline.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import type { FighterDef } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { params } from './viewer.ts';

const S = 320, GREEN = 0x00b140;
document.body.style.cssText = 'margin:0;background:#222';
const canvas = document.createElement('canvas'); canvas.style.cssText = `width:${S}px;height:${S}px`; document.body.append(canvas);
await loadCore();
const pipeline = new Pipeline(canvas, 'high'); pipeline.resize(S, S);

const list: [string, FighterDef][] = [
  ['own', buildDef('you', 'You', STARTER)],
  ...Object.values(FOES).map((o): [string, FighterDef] => [o.id, foeDef(o, 1, () => 0.37)]),
  ...(Object.keys(BOSSES) as BossId[]).map((id): [string, FighterDef] => [id, bossDef(id)]),
  ...GAG.map((l, i): [string, FighterDef] => [`gag${i}`, buildDef('you', 'You', { ...STARTER, ...l })]),
];
const only = params.get('only')?.split(',');

/** the green of the wall goes transparent, green fringes go grey. The wall is the greenest of a few points on the edge
 *  (a weapon may cover a corner) */
function keyOut(c: HTMLCanvasElement): HTMLCanvasElement {
  const g = c.getContext('2d')!, img = g.getImageData(0, 0, c.width, c.height), d = img.data, W = c.width, H = c.height;
  const at = (x: number, y: number) => (y * W + x) * 4, green = (i: number) => d[i + 1] - Math.max(d[i], d[i + 2]);
  const k = [at(0, 0), at(W - 1, 0), at(0, H - 1), at(W - 1, H - 1), at(W >> 1, 0), at(0, H >> 1), at(W - 1, H >> 1)].reduce((a, b) => (green(b) > green(a) ? b : a));
  const kr = d[k], kg = d[k + 1], kb = d[k + 2];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], a = Math.min(1, Math.max(0, (Math.hypot(r - kr, gg - kg, b - kb) - 60) / 110));
    const spill = gg - Math.max(r, b); if (spill > 0) d[i + 1] = gg - spill * (1 - a * 0.6);
    d[i + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0); return c;
}

const out: { id: string; url: string }[] = [];
for (const [id, def] of list) {
  if (only && !only.includes(id)) continue;
  const other = buildDef('x', 'x', STARTER), scene = new FightScene(pipeline);
  await scene.load([def, other], { stage: 'training' });
  const w = createWorld([def, other], { intro: 1e9, noPiles: true }, 7);
  w.f[0].x = 0; w.f[1].x = 40; w.f[0].facing = 1; w.f[0].state = 'idle'; w.f[1].state = 'idle';
  for (let k = 0; k < 12; k++) scene.update(w, 1 / 60, 1 / 60, k / 60);
  scene.stage.group.children.forEach((c) => { if (!(c as THREE.Light).isLight) c.visible = false; });
  scene.scene.background = new THREE.Color(GREEN); scene.scene.fog = null;
  const v = scene.views[0], big = v.body.dims.headR / 0.25, hp = v.headPos;
  scene.camera.resize(1); scene.camera.hold({ x: hp.x + 0.06 * big, y: hp.y - 0.02 * big, dist: 2.75 * big, yaw: 24, pitch: 4, roll: 0, fov: 28 }); scene.camera.cut();
  scene.update(w, 0, 0, 0.2); scene.views[1].group.visible = false; scene.render(0.2);
  const c = document.createElement('canvas'); c.width = S; c.height = S; c.getContext('2d')!.drawImage(canvas, 0, 0, S, S);
  out.push({ id, url: keyOut(c).toDataURL('image/webp', 0.9) });
  scene.dispose(); console.log(`portrait ${id}`);
}
Object.assign(globalThis, { __portraits: out, __done: true });
