// The player's own snowman as a picture, taken the way the pictures of the select screen are (src/dev/portraits.ts):
// the real model with the parts the player bought, in front of a green wall that goes transparent. The ending of the
// trip north shows it instead of the plain snowman of the select screen. Runs behind the screen wipe, on the game's
// own renderer; the canvas gets its size back afterwards.
import * as THREE from 'three';
import { FightScene } from '../render/fightScene.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import type { Loadout } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { app } from './app.ts';

const S = 320, GREEN = 0x00b140;

/** the green of the wall goes transparent, green fringes go grey (the same as src/dev/portraits.ts) */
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

/** a data URL of the snowman with this loadout, or null if anything goes wrong (the ending then shows the plain one) */
export async function ownPortrait(loadout: Loadout): Promise<string | null> {
  const p = app.pipeline, fx = p.fx, keep = { fade: fx.fade, desat: fx.desat };
  let scene: FightScene | null = null;
  try {
    const def = buildDef('you', 'You', loadout), other = buildDef('x', 'x', STARTER);
    scene = new FightScene(p); scene.flashes = 0;
    await scene.load([def, other], { stage: 'training' });
    const w = createWorld([def, other], { intro: 1e9, noPiles: true }, 7);
    w.f[0].x = 0; w.f[1].x = 40; w.f[0].facing = 1; w.f[0].state = 'idle'; w.f[1].state = 'idle';
    for (let k = 0; k < 12; k++) scene.update(w, 1 / 60, 1 / 60, k / 60);
    scene.stage.group.children.forEach((c) => { if (!(c as THREE.Light).isLight) c.visible = false; });
    scene.scene.background = new THREE.Color(GREEN); scene.scene.fog = null; fx.fade = 0; fx.desat = 0;
    const v = scene.views[0], big = v.body.dims.headR / 0.25, hp = v.headPos;
    p.resize(S, S); scene.camera.resize(1);
    scene.camera.hold({ x: hp.x + 0.06 * big, y: hp.y - 0.02 * big, dist: 2.75 * big, yaw: 24, pitch: 4, roll: 0, fov: 28 }); scene.camera.cut();
    scene.update(w, 0, 0, 0.2); scene.views[1].group.visible = false; scene.render(0.2);
    const c = document.createElement('canvas'); c.width = S; c.height = S; c.getContext('2d')!.drawImage(p.renderer.domElement, 0, 0, S, S);
    return keyOut(c).toDataURL('image/webp', 0.9);
  } catch {
    return null;
  } finally {
    scene?.dispose(); Object.assign(fx, keep); app.size();
  }
}
