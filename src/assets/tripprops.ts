// Things the opponents of the trip north throw. Same rules as projectiles.ts: centred on the origin, flying towards +X,
// seen small and fast, one joke each.
import * as THREE from 'three';
import { Kit, at, blob, cone, extrude, lathe, mixCol, noise3, sph, torus, tube, PAL } from './parts/kit.ts';

type Anim = (dt: number, time: number) => void;
const PI = Math.PI;
const clamp = THREE.MathUtils.clamp;

export const TRIP_PROPS = {
  /** the après-ski entertainer: a party hit as a fat eighth note with a flag, glowing like a disco */
  note(k: Kit, s: Kit): Anim {
    const n = s.sub();
    // the head of the note, tilted, the stem and the flag
    n.add('gloss', blob(0.085, (d) => 1 + 0.03 * noise3(d.x * 4, d.y * 4, d.z * 4), 14, 10), 0x15161c, at(0, -0.1, 0, 0, 0, 0.45, [1.25, 0.82, 0.7]));
    n.add('gloss', tube([[0.085, -0.08, 0], [0.085, 0.08, 0], [0.085, 0.2, 0]], 0.016, { sides: 6, seg: 3 }), 0x15161c);
    const flag: [number, number][] = [[0, 0], [0.11, -0.05], [0.13, -0.12], [0.09, -0.19], [0.1, -0.12], [0.07, -0.08], [0, -0.06]];
    n.add('gloss', extrude(flag, 0.025, 0.006, 1), 0x15161c, at(0.075, 0.21, -0.012));
    // a glowing rim so it reads on a dark stage
    const g = n.sub();
    g.add('glow', torus(0.1, 0.012, 5, 18), 0xff3d9a, at(0, -0.1, 0, PI / 2, 0, 0.45, [1.25, 0.82, 1]));
    for (let i = 0; i < 4; i++) g.add('glow', new THREE.OctahedronGeometry(0.022), [0xffe100, 0x19c8ff, 0xff3d9a, 0x9dff8a][i], at(-0.14 - i * 0.05, Math.sin(i * 1.7) * 0.08, 0));
    k.glow('glow').value = 3;
    return (dt, t) => { n.group.rotation.z = Math.sin(t * 9) * 0.35; n.group.position.y = Math.sin(t * 7) * 0.05; g.group.scale.setScalar(0.9 + 0.15 * Math.sin(t * 23)); };
  },
  /** the ice-cream man: two scoops on a waffle cone, a wafer and sprinkles, flying cone first */
  scoop(k: Kit, s: Kit): Anim {
    const c = s.sub();
    c.add('matte', lathe([0.001, -0.2, 0.012, -0.18, 0.055, -0.02, 0.062, 0.0, 0.055, 0.006, 0.001, 0.006], 12), (p) => {
      // waffle pattern: two crossing spirals
      const a = Math.atan2(p.z, p.x), u = Math.sin(a * 6 + p.y * 60), v = Math.sin(a * 6 - p.y * 60);
      return mixCol(0xd99a4a, 0xa8682a, clamp(Math.max(u, v) * 2 - 1.2, 0, 1));
    });
    const scoop = (y: number, r: number, col: number, dark: number) => c.add('matte', blob(r, (d) => 1 + 0.08 * noise3(d.x * 5, d.y * 5, d.z * 5) - (d.y < -0.4 ? 0.1 : 0), 14, 10), (p, nn) => mixCol(dark, col, clamp(0.6 + 0.5 * nn.y + 0.2 * noise3(p.x * 30, p.y * 30, p.z * 30), 0, 1)), at(0, y, 0));
    scoop(0.05, 0.075, 0xff9ec4, 0xd8577f); scoop(0.15, 0.065, 0xfff3d6, 0xe0c99a);
    c.add('gloss', cone(0.01, 0.12, 4), 0x6a3a1c, at(0.03, 0.22, 0.02, 0.3, 0, -0.4));
    const sprinkle = [0xff2a3d, 0x19c8ff, 0xffe100, 0x2fbf4a, 0xffffff];
    for (let i = 0; i < 12; i++) { const a = i * 2.4, e = 0.3 + (i % 4) * 0.25; c.add('gloss', tube([[0, 0, 0], [0.018, 0, 0]], 0.004, { sides: 4, seg: 1 }), sprinkle[i % 5], at(Math.cos(a) * Math.cos(e) * 0.066, 0.15 + Math.sin(e) * 0.06, Math.sin(a) * Math.cos(e) * 0.066, 0, a, i)); }
    c.add('gloss', sph(0.018, 8, 6), PAL.red, at(0, 0.215, 0));
    // cone first: the whole thing lies along X
    c.group.rotation.z = -PI / 2;
    return (dt) => { c.group.rotation.x += dt * 6; };
  },
};
