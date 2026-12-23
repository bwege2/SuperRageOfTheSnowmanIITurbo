// What Matsch throws: the snowball of the snowman (projectiles.ts), only made of grey road slush, with grit, a few
// grains of road salt and a wet tail of drops. Same rules as projectiles.ts: centred on the origin, flying towards +X.
import * as THREE from 'three';
import { Kit, at, blob, mixCol, noise3, rng } from './parts/kit.ts';

type Anim = (dt: number, time: number) => void;
const clamp = THREE.MathUtils.clamp;

export const MATSCH_PROPS = {
  /** a slush ball: lumpier than snow, grey-brown, wet, with gravel and salt in it */
  slush(k: Kit, s: Kit): Anim {
    const r = rng(11);
    s.add('gloss', blob(0.12, (d) => 1 + 0.12 * noise3(d.x * 2.6, d.y * 2.6, d.z * 2.6) + 0.04 * noise3(d.x * 7, d.y * 7, d.z * 7), 18, 14), (p, n) => mixCol(0x5e564c, 0xa49d92, clamp(0.55 + 0.35 * n.y + 0.45 * noise3(p.x * 26, p.y * 26, p.z * 26), 0, 1)));
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.12), salt = i < 6;
      s.add(salt ? 'gloss' : 'matte', new THREE.OctahedronGeometry(salt ? 0.014 : 0.016, 0), salt ? 0xf2f7ff : 0x2a231d, at(d.x, d.y, d.z, r() * 6, r() * 6, 0));
    }
    // drops trailing behind it
    const tail = k.sub();
    for (let i = 0; i < 4; i++) tail.add('gloss', blob(0.022 - i * 0.004, () => 1, 8, 6), 0x7d776d, at(-0.15 - i * 0.06, (i % 2 ? 1 : -1) * 0.025, (i - 1.5) * 0.012));
    return (dt, t) => { s.group.rotation.z -= dt * 6; s.group.rotation.x += dt * 1.1; tail.group.scale.set(1, 1 + 0.2 * Math.sin(t * 31), 1); };
  },
};
