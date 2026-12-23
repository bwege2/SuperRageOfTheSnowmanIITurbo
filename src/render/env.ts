// Image based light: a small night scene with coloured panels, so that metal and ice have something to reflect.
import * as THREE from 'three';

/** one map per renderer and tint: every fight, menu and cut of the cold open used to render (and keep) its own */
const made = new WeakMap<THREE.WebGLRenderer, Map<string, THREE.Texture>>();

export function makeEnvironment(renderer: THREE.WebGLRenderer, tint: { sky?: number; warm?: number; cool?: number } = {}): THREE.Texture {
  const key = `${tint.sky}|${tint.warm}|${tint.cool}`; let mine = made.get(renderer);
  if (!mine) made.set(renderer, (mine = new Map()));
  const had = mine.get(key); if (had) return had;
  const s = new THREE.Scene();
  s.background = new THREE.Color(tint.sky ?? 0x101a3c).multiplyScalar(0.8);
  const panel = (c: number, i: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(0xcfe8ff, 5, 8, 5, -4, 9, 5);
  panel(tint.warm ?? 0xffb066, 7, 4, 6, 9, 3, 4);
  panel(tint.cool ?? 0x58b8ff, 8, 3, 8, -9, 3, -4);
  panel(0xff4f8a, 3.5, 5, 2, 5, 1, -9);
  panel(0x6f7fb0, 1.2, 24, 24, 0, -6, 0);
  const g = new THREE.PMREMGenerator(renderer);
  const rt = g.fromScene(s, 0.04);
  g.dispose();
  s.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  mine.set(key, rt.texture);
  return rt.texture;
}
