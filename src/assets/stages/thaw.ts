// Thaw for stage floors and the snow on props (prepares milestone M3). One uniform, 0 = fresh snow, 1 = everything thawed:
// snow gets grey and wet, turns into slush, patches of grass or mud come out, puddles grow and reflect the sky.
// Works on top of the materials of common-b.ts (litMat / unlitMat), so that every stage can add it with a few lines:
//
//   const thaw = new Thaw(noise); thaw.floor(floorMat, { ground: [0x4f6a2c, 0x5a4434] }); thaw.caps(snowCapsMat); thaw.props(lit);
//   ... update(dt, time) { thaw.update(time) } ... setThaw: (v) => thaw.set(v)
//
// Weather: falling sleet, drizzle or a warm wind (Föhn) that blows things sideways, one draw call each (see Weather).
import * as THREE from 'three';
import { Motes } from './common-b.ts';

export interface FloorLook {
  /** 'snow': the floor material is snow and the ground comes out; 'cover': the floor material is the ground and snow lies on it
   *  (outside the box there is no snow); 'wet': no snow at all, the floor only gets wet and puddles grow (stone, concrete, ice) */
  mode?: 'snow' | 'cover' | 'wet';
  /** colour of the snow in 'cover' mode (already as bright as the light of the stage needs it) */
  snow?: number;
  /** what comes out in 'snow' mode: two colours mixed by noise (grass, mud) */
  ground?: [number, number];
  slush?: number;
  /** colour in the depth of a puddle and the colour that it reflects (sky) */
  water?: number; sky?: number;
  /** the snow melts only inside this box [x0, x1, z0, z1]; outside it the floor only gets wet */
  box?: [number, number, number, number];
  /** size of the patches: repeats of the noise per metre */
  scale?: number;
  /** how many puddles 0..1 */
  puddles?: number;
  /** groomed lines of a piste basher in the snow ('cover' mode), strength 0..1 */
  groomed?: number;
}

const FLOOR = /* glsl */ `
#ifdef SB_THAW_FLOOR
{
  vec2 p = sbP.xz; vec4 B = uThawBox; float v = uThaw, k = uThawK.x;
  float n1 = texture2D(tNoise, p * k).r * 0.78 + texture2D(tNoise, p * k * 3.1 + 0.3).r * 0.22, fine = texture2D(tNoise, p * 2.1).a;
  float n2 = texture2D(tNoise, p * k * 0.83 + vec2(0.41, 0.17)).r, mid = texture2D(tNoise, p * k * 0.5 + 0.63).r;
  // the simulation (M3): a stripe of sunshine thaws faster, and on its grass patches no snow can lie
  float hole = uThawHole.w > 0.5 ? (1.0 - smoothstep(uThawHole.y - 0.45, uThawHole.y + 0.35, abs(p.x - uThawHole.x))) * (1.0 - smoothstep(2.6, 4.0, abs(p.y))) : 0.0;
  v = min(1.0, v + uThawHole.z * hole);
  float bare = 0.0, bd = 9.0;
  for (int i = 0; i < 4; i++) { vec4 b = uThawBare[i]; if (b.y > 0.01) { vec2 q = vec2((p.x - b.x) / b.y, p.y / (1.05 + b.y * 0.5)); float d = length(q) + (n1 - 0.5) * 0.5 + (fine - 0.5) * 0.1; bd = min(bd, d); bare = max(bare, (1.0 - smoothstep(0.86, 0.96, d)) * b.z); } }
  float inBox = smoothstep(B.x - 0.6, B.x + 0.6, p.x) * smoothstep(B.y + 0.6, B.y - 0.6, p.x) * smoothstep(B.z - 0.35, B.z + 0.35, p.y) * smoothstep(B.w + 0.35, B.w - 0.35, p.y);
  // the fighters trample the line z = 0 first; th = when this point thaws
  float lane = exp(-p.y * p.y * 0.3), th = 0.12 + 0.75 * clamp((n1 - 0.22) / 0.56, 0.0, 1.0) - lane * 0.08;
  float wet = smoothstep(0.0, 0.45, v), sl = smoothstep(-0.03, 0.03, v * 1.32 - th) * inBox, gr = smoothstep(-0.025, 0.025, v * 1.32 - 0.36 - th) * inBox;
  float pv = uThawK.y * (v * 0.42 - 0.05), pud = smoothstep(pv - 0.02, pv + 0.015, n2), ring = 1.0 - smoothstep(pv - 0.07, pv - 0.005, n2);
  pud = (1.0 - pud) * smoothstep(0.1, 0.6, sl + gr * 0.5) * (1.0 - bare); ring *= sl * (1.0 - pud) * (1.0 - bare);
  vec3 base = diffuseColor.rgb, snow = base, ground, slush = uThawSlush * (0.82 + 0.36 * fine);
  if (uThawK.z < 0.5) ground = mix(uThawGA, uThawGB, smoothstep(0.38, 0.62, mid + (fine - 0.5) * 0.3)) * (0.78 + 0.44 * fine);
  else if (uThawK.z < 1.5) { snow = uThawSnow * (0.84 + 0.12 * mid + 0.16 * fine) * (1.0 - uThawK.w * smoothstep(0.2, 1.0, sin(p.y * 28.0 + sin(p.x * 0.7) * 0.6))); ground = base; float cover = smoothstep(0.35, 0.65, inBox + (n1 - 0.5) * 0.9); sl = max(sl, 1.0 - cover); gr = max(gr, 1.0 - cover); }
  else { slush = base * 0.8; ground = base * 0.72; }
  vec3 old = mix(snow, snow * uThawSlush / max(max(uThawSlush.r, uThawSlush.g), max(uThawSlush.b, 0.01)), wet * 0.35) * (1.0 - wet * 0.12);
  // in a fight with thaw, the lane of the fighters stays slush: only the grass patches of the simulation are lawn there
  float lane2 = (1.0 - smoothstep(1.2, 2.3, abs(p.y))) * uThawBare[0].w * inBox; gr *= 1.0 - 0.85 * lane2; sl = max(sl, lane2 * smoothstep(0.45, 0.6, v));
  vec3 c = mix(mix(old, slush, sl), ground, gr);
  if (bare > 0.0 || bd < 1.2) {
    // fresh lawn with crocuses (it is March), a muddy rim where the snow just went
    vec3 lawn = mix(vec3(0.17, 0.36, 0.08), vec3(0.32, 0.55, 0.13), smoothstep(0.3, 0.7, mid + (fine - 0.5) * 0.7)) * (0.78 + 0.44 * fine);
    float fl = texture2D(tNoise, p * 5.7 + 0.37).a, fk = fract(fl * 53.0);
    lawn = mix(lawn, fk < 0.4 ? vec3(0.58, 0.34, 0.86) : fk < 0.75 ? vec3(1.0, 0.84, 0.18) : vec3(0.96, 0.95, 0.9), smoothstep(0.885, 0.9, fl) * step(bd, 0.75));
    float rim = smoothstep(0.62, 0.86, bd) * (1.0 - smoothstep(0.92, 1.12, bd));
    c = mix(c, lawn, bare); c *= 1.0 - 0.38 * rim;
    gr = max(gr, bare); sl = max(sl, rim * 0.6);
  }
  // snow hides the bumps of the ground (cobbles) until it has gone
  if (uThawK.z > 0.5 && uThawK.z < 1.5) normal = normalize(mix(normal, nonPerturbedNormal, (1.0 - gr) * (1.0 - sl * 0.6) * 0.9));
  float edge = smoothstep(0.0, 0.03, v * 1.32 - 0.36 - th) * (1.0 - smoothstep(0.03, 0.09, v * 1.32 - 0.36 - th)) * inBox;
  c *= 1.0 - 0.28 * edge - 0.3 * ring;
  // outside the box: everything only gets wet and darker
  float damp = (1.0 - inBox) * wet; c *= 1.0 - damp * 0.22;
  vec3 water = mix(ground * 0.35, uThawWater, 0.6);
  diffuseColor.rgb = mix(c, water, pud);
  roughnessFactor = mix(roughnessFactor, mix(mix(0.42, 0.75, gr), 0.3, ring), max(sl, damp * 0.8));
  roughnessFactor = mix(roughnessFactor, 0.32, pud);
  roughnessFactor = mix(roughnessFactor, 0.82, bare); normal = normalize(mix(normal, nonPerturbedNormal, bare * 0.8));
  if (pud > 0.01) {
    vec2 rp = p * 3.0 + vec2(uThawT * 0.13, uThawT * -0.09);
    vec3 rip = vec3(texture2D(tNoise, rp).r - texture2D(tNoise, rp + vec2(0.03, 0.0)).r, 0.0, texture2D(tNoise, rp).r - texture2D(tNoise, rp + vec2(0.0, 0.03)).r) * 0.9;
    normal = normalize(mix(normal, normalize((viewMatrix * vec4(rip.x, 1.0, rip.z, 0.0)).xyz), pud));
    vec3 V = normalize(cameraPosition - sbP); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
    totalEmissiveRadiance += uThawSky * pud * (0.1 + 0.85 * fr) * (0.85 + 0.3 * texture2D(tNoise, rp * 0.3).g);
    diffuseColor.rgb *= 1.0 - pud * 0.45;
  }
}
#endif
`;
const CAPS = /* glsl */ `
#ifdef SB_THAW_CAPS
{
  float n = texture2D(tNoise, sbP.xz * 1.1 + sbP.y * 0.37).r * 0.7 + texture2D(tNoise, sbP.xz * 3.7 + sbP.y).a * 0.3, cut = uThaw * 1.25 - 0.22 + uThawK.w;
  if (n < cut) discard;
  diffuseColor.rgb = mix(diffuseColor.rgb, uThawSlush * (0.85 + 0.3 * n), smoothstep(0.1, 0.9, uThaw) * 0.55) * (1.0 - 0.3 * (1.0 - smoothstep(cut, cut + 0.06, n)) * step(0.02, uThaw));
}
#endif
`;
const SINK = /* glsl */ `
#ifdef SB_THAW_HEAPS
transformed.y *= 1.0 - uThaw * 0.62;
#endif
`;

/** Set by the fight renderer from the simulation (shared by all stages): grass patches (x, half width, strength) and the sun
 *  hole (x, half width, extra thaw, on). Zero when the fight has no thaw. */
export const THAW_SIM = { bare: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, hole: { value: new THREE.Vector4() } };

type Kind = 'floor' | 'caps' | 'heaps';
/** One thaw for a whole stage. */
export class Thaw {
  /** 0..1, shared by all patched materials */
  readonly u = { value: 0 };
  private t = { value: 0 };
  private soft: { u: { value: THREE.Vector4 }; w: number }[] = [];
  private glitter: { u: { value: number }; v: number }[] = [];
  private noise: THREE.Texture;
  constructor(noise: THREE.Texture) { this.noise = noise; }

  private patch(m: THREE.Material, kind: Kind, extra: Record<string, THREE.IUniform>, after?: (s: { uniforms: Record<string, THREE.IUniform> }) => void): void {
    const prev = m.onBeforeCompile.bind(m), key = m.customProgramCacheKey.bind(m), d = ((m as THREE.MeshStandardMaterial).defines ??= {}) as Record<string, string>;
    d[`SB_THAW_${kind.toUpperCase()}`] = '';
    m.onBeforeCompile = (s, r) => {
      prev(s, r);
      Object.assign(s.uniforms, { uThaw: this.u, uThawT: this.t, uThawBare: THAW_SIM.bare, uThawHole: THAW_SIM.hole, ...extra }); if (!s.uniforms.tNoise?.value) s.uniforms.tNoise = { value: this.noise };
      const decl = 'uniform float uThaw, uThawT; uniform vec4 uThawK, uThawBox; uniform vec3 uThawSnow, uThawSlush, uThawGA, uThawGB, uThawWater, uThawSky; uniform vec4 uThawBare[4]; uniform vec4 uThawHole;\n';
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uThaw;`).replace('#include <begin_vertex>', `#include <begin_vertex>${SINK}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${decl}`).replace(kind === 'floor' ? '#include <emissivemap_fragment>' : '#include <alphatest_fragment>', `${kind === 'floor' ? FLOOR : CAPS}\n#include <${kind === 'floor' ? 'emissivemap' : 'alphatest'}_fragment>`);
      after?.(s);
    };
    m.customProgramCacheKey = () => `${key()}-thaw-${kind}`;
    m.needsUpdate = true;
  }
  private col(c: number): { value: THREE.Color } { return { value: new THREE.Color(c) }; }

  /** The fighting floor (a litMat): snow -> slush -> grass / mud, puddles. */
  floor(m: THREE.Material, o: FloorLook = {}): this {
    const b = o.box ?? [-40, 40, -40, 40], G = o.ground ?? [0x56702e, 0x5c4632];
    this.patch(m, 'floor', {
      uThawK: { value: new THREE.Vector4(o.scale ?? 0.32, o.puddles ?? 1, o.mode === 'cover' ? 1 : o.mode === 'wet' ? 2 : 0, o.groomed ?? 0) }, uThawBox: { value: new THREE.Vector4(...b) },
      uThawSnow: this.col(o.snow ?? 0xdfe6f2), uThawSlush: this.col(o.slush ?? 0x8e96a4), uThawGA: this.col(G[0]), uThawGB: this.col(G[1]),
      uThawWater: this.col(o.water ?? 0x1c2838), uThawSky: this.col(o.sky ?? 0x9aa8c0),
    }, (s) => { const g = s.uniforms.uGlitter as { value: number } | undefined; if (g && !this.glitter.some((x) => x.u === g)) this.glitter.push({ u: g, v: g.value }); });
    return this;
  }
  /** Snow made of geometry on top of things (pillows, caps): breaks into patches and disappears. late: 0 = with the floor, 0.2 = later */
  caps(m: THREE.Material, slush = 0x9aa2b0, late = 0): this {
    this.patch(m, 'caps', { uThawK: { value: new THREE.Vector4(0, 0, 0, -late) }, uThawSlush: this.col(slush) });
    return this;
  }
  /** Heaps of snow standing on the floor: sink, get grey and break up (from the floor upwards). */
  heaps(m: THREE.Material, slush = 0x8e939e, late = 0.1): this {
    this.patch(m, 'heaps', { uThawK: { value: new THREE.Vector4(0, 0, 0, -late) }, uThawSlush: this.col(slush) });
    (m as THREE.MeshStandardMaterial).defines!.SB_THAW_CAPS = '';
    return this;
  }
  /** Props with the shader snow of common-b (SurfaceOpts.snow): the white on everything that looks up fades away. */
  props(m: THREE.Material): this {
    const prev = m.onBeforeCompile.bind(m);
    m.onBeforeCompile = (s, r) => { prev(s, r); const u = s.uniforms.uSnow as { value: THREE.Vector4 } | undefined; if (u && !this.soft.some((x) => x.u === u)) { this.soft.push({ u, w: u.value.w }); this.set(this.u.value); } };
    return this;
  }
  set(v: number): void {
    v = Math.min(1, Math.max(0, v)); this.u.value = v;
    for (const s of this.soft) s.u.value.w = s.w * (1 - Math.min(1, Math.max(0, (v - 0.08) / 0.6)));
    for (const g of this.glitter) g.u.value = g.v * Math.max(0, 1 - v * 1.6);
  }
  update(time: number): void { this.t.value = time; }
}

// ------------------------------------------------------------------------------------------------ weather
export type WeatherKind = 'sleet' | 'drizzle' | 'foehn';
/** Cheap weather in front of a stage: sleet (wet flakes), drizzle (thin streaks) or Föhn (warm wind, dust and leaves blown sideways). */
// ------------------------------------------------------------------------------------------------ weather particles Motes cannot do
/** what Weather needs of a particle system */
interface Part { readonly mesh: THREE.Mesh; readonly uniforms: Record<string, THREE.IUniform>; update(time: number): void; dispose(): void }
const seeds = (count: number, seed: number): [Float32Array, Float32Array] => {
  const a = new Float32Array(count * 3), b = new Float32Array(count * 2); let s = (seed * 2654435761) >>> 0 || 1;
  const r = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = 0; i < a.length; i++) a[i] = r(); for (let i = 0; i < b.length; i++) b[i] = r(); return [a, b];
};
const quadParts = (count: number, seed: number, vert: string, frag: string, uniforms: Record<string, THREE.IUniform>, additive: boolean, order = 6): Part => {
  const [a, b] = seeds(count, seed), p = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', p.attributes.position); geo.setIndex(p.index); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(a, 3)); geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(b, 2)); geo.instanceCount = count;
  const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, defines: additive ? { ADD: 1 } : {} });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = order;
  return { mesh, uniforms, update: (t) => { uniforms.uTime.value = t; }, dispose: () => { geo.dispose(); mat.dispose(); } };
};
const STREAK_VERT = /* glsl */ `
attribute vec3 aSeed; attribute vec2 aRnd;
uniform vec3 uMin, uBox, uVel; uniform float uTime, uLen, uWidth, uWave;
varying vec2 vUv; varying float vA;
void main() {
  vec3 p = fract(aSeed + uVel * uTime * (0.75 + 0.5 * aRnd.x) / uBox), w = uMin + p * uBox;
  w.y += sin(uTime * 2.3 + aRnd.y * 40.0 + w.x * 0.7) * uWave;
  vec3 e = smoothstep(vec3(0.0), vec3(0.08), p) * (1.0 - smoothstep(vec3(0.92), vec3(1.0), p)); e = mix(vec3(1.0), e, step(vec3(0.001), abs(uVel)));
  vA = e.x * e.y * e.z * (0.55 + 0.45 * aRnd.y);
  vec3 d = normalize(uVel) * uLen * (0.6 + 0.8 * aRnd.y);
  vec4 h = modelViewMatrix * vec4(w, 1.0), t = modelViewMatrix * vec4(w - d, 1.0);
  vec2 dir = h.xy - t.xy; float l = length(dir); dir = l > 1e-5 ? dir / l : vec2(0.0, 1.0);
  vec4 mv = mix(t, h, position.y + 0.5); mv.xy += vec2(dir.y, -dir.x) * position.x * uWidth;
  vUv = vec2(position.x * 2.0, position.y + 0.5); gl_Position = projectionMatrix * mv;
}`;
const STREAK_FRAG = /* glsl */ `
varying vec2 vUv; varying float vA; uniform vec3 uColor; uniform float uAlpha;
void main() {
  float a = (1.0 - abs(vUv.x)) * smoothstep(0.0, 0.55, vUv.y) * vA;
#ifdef ADD
  gl_FragColor = vec4(uColor * a * uAlpha, 1.0);
#else
  gl_FragColor = vec4(uColor * mix(0.6, 1.0, smoothstep(0.6, 0.2, abs(vUv.x))), a * uAlpha); // a darker rim, so that they show on snow too
#endif
}`;
/** fast straight lines along their velocity (sleet, gusts of wind); wave: how much they sway up and down */
const streaks = (o: { count: number; min: [number, number, number]; max: [number, number, number]; vel: [number, number, number]; len: number; width: number; color: number; alpha: number; additive?: boolean; wave?: number; seed: number }): Part =>
  quadParts(o.count, o.seed, STREAK_VERT, STREAK_FRAG, {
    uMin: { value: new THREE.Vector3(...o.min) }, uBox: { value: new THREE.Vector3(o.max[0] - o.min[0], o.max[1] - o.min[1], o.max[2] - o.min[2]) }, uVel: { value: new THREE.Vector3(...o.vel) },
    uTime: { value: 0 }, uLen: { value: o.len }, uWidth: { value: o.width }, uWave: { value: o.wave ?? 0 }, uColor: { value: new THREE.Color(o.color) }, uAlpha: { value: o.alpha },
  }, o.additive ?? false);
const PELLET_VERT = /* glsl */ `
attribute vec3 aSeed; attribute vec2 aRnd;
uniform vec3 uMin, uBox; uniform float uTime, uSize, uRate, uDrift;
varying vec2 vUv; varying float vA;
void main() {
  float ph = uTime * uRate * (0.8 + 0.4 * aRnd.x) + aSeed.y, k = fract(ph), c = floor(ph);
  vec2 q = fract(aSeed.xz + c * vec2(0.618034, 0.381966)); vec3 w = vec3(uMin.x + q.x * uBox.x, uMin.y, uMin.z + q.y * uBox.z);
  float b = k < 0.5 ? sin(k / 0.5 * 3.14159) * 0.17 : k < 0.8 ? sin((k - 0.5) / 0.3 * 3.14159) * 0.06 : sin((k - 0.8) / 0.2 * 3.14159) * 0.015;
  float s = uSize * (0.6 + 0.8 * aRnd.y); w.y += b * (0.6 + 0.8 * aRnd.y) + s * 0.5; w.x += uDrift * k;
  vA = smoothstep(0.0, 0.04, k) * (1.0 - smoothstep(0.8, 1.0, k));
  vec4 mv = modelViewMatrix * vec4(w, 1.0); mv.xy += position.xy * s; vUv = position.xy * 2.0; gl_Position = projectionMatrix * mv;
}`;
const PELLET_FRAG = /* glsl */ `
varying vec2 vUv; varying float vA; uniform vec3 uColor; uniform float uAlpha;
void main() { float r = length(vUv), a = smoothstep(1.0, 0.75, r) * vA; gl_FragColor = vec4(uColor * (0.8 + 0.35 * smoothstep(0.2, -0.6, vUv.y - vUv.x * 0.3)), a * uAlpha); }`;
/** ice pellets that land on the floor and bounce twice before they lie still and go */
const pellets = (o: { count: number; x: [number, number]; z: [number, number]; size: number; rate: number; drift: number; color: number; alpha: number; seed: number }): Part =>
  quadParts(o.count, o.seed, PELLET_VERT, PELLET_FRAG, {
    uMin: { value: new THREE.Vector3(o.x[0], 0.01, o.z[0]) }, uBox: { value: new THREE.Vector3(o.x[1] - o.x[0], 0, o.z[1] - o.z[0]) }, uTime: { value: 0 }, uSize: { value: o.size },
    uRate: { value: o.rate }, uDrift: { value: o.drift }, uColor: { value: new THREE.Color(o.color) }, uAlpha: { value: o.alpha },
  }, false, 5);
const TUFT_VERT = /* glsl */ `
attribute float aH; attribute float aPh; uniform float uTime, uBend; varying vec3 vC;
void main() {
  vec3 p = position; float g = uBend * (0.75 + 0.25 * sin(uTime * 3.1 + aPh) + 0.15 * sin(uTime * 7.3 + aPh * 2.0)), h = aH * aH;
  p.x += g * h * 0.32; p.y -= g * g * h * 0.06; vC = color * (0.7 + 0.45 * aH);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
/** tufts of dry grass along the back of the floor that bend in the warm wind */
const tufts = (n: number, seed: number): Part => {
  const [a] = seeds(n * 24, seed); let i = 0; const r = () => a[i++ % a.length];
  const pos: number[] = [], col: number[] = [], hs: number[] = [], ph: number[] = [], C = [new THREE.Color(0x8a8a3a), new THREE.Color(0xb0a050), new THREE.Color(0x6a7a30)];
  for (let t = 0; t < n; t++) {
    const x = -9 + (t + 0.2 + r() * 0.6) * (18 / n), z = -2.2 + r() * 0.6, p0 = r() * 6.3;
    for (let k = 0; k < 11; k++) { const bx = x + (r() - 0.5) * 0.22, bz = z + (r() - 0.5) * 0.12, h = 0.2 + r() * 0.24, w = 0.016 + r() * 0.012, lean = (r() - 0.5) * 0.12, c = C[Math.floor(r() * 3)];
      pos.push(bx - w, 0, bz, bx + w, 0, bz, bx + lean, h, bz); for (let q = 0; q < 3; q++) col.push(c.r, c.g, c.b); hs.push(0, 0, 1); ph.push(p0, p0, p0 + (r() - 0.5)); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aH', new THREE.Float32BufferAttribute(hs, 1)); geo.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1));
  const uniforms = { uTime: { value: 0 }, uBend: { value: 0 }, uAlpha: { value: 1 } }, mat = new THREE.ShaderMaterial({ vertexShader: TUFT_VERT, fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }', uniforms, vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
  return { mesh, uniforms, update: (t) => { uniforms.uTime.value = t; }, dispose: () => { geo.dispose(); mat.dispose(); } };
};

export class Weather {
  readonly group = new THREE.Group(); private flip = new THREE.Group(); private m: Part[] = []; private grass: Part | null = null;
  /** size: how big the flakes are (1 = stage dressing far away, about 2 = weather the fighters stand in) */
  constructor(kind: WeatherKind, o: { strength?: number; color?: number; wind?: number; size?: number } = {}) {
    const k = o.strength ?? 1, w = o.wind ?? (kind === 'foehn' ? 3.2 : -0.6), z = o.size ?? 1;
    if (kind === 'sleet') {
      // fast diagonal streaks, round pellets between them, and pellets that bounce on the floor
      const sx = Math.sign(w || -1) * 2.6;
      this.m.push(streaks({ count: Math.round(300 * k), min: [-12, 0, -4], max: [12, 7, 3.4], vel: [sx, -8, 0.3], len: 0.26 * z, width: 0.012 * z, color: o.color ?? 0xeef4fc, alpha: 1, seed: 21 }));
      this.m.push(new Motes({ count: Math.round(110 * k), min: [-12, 0, -4], max: [12, 7, 3.4], vel: [sx * 0.9, -6.5, 0.2], size: 0.022 * z, color: 0xf2f6fc, additive: false, alpha: 0.85, seed: 22, stretch: 1 }));
      if (z > 1) this.m.push(pellets({ count: Math.round(70 * k), x: [-9, 9], z: [-1.6, 2.4], size: 0.026 * z, rate: 0.9, drift: sx * 0.08, color: 0xeef4fc, alpha: 0.95, seed: 24 }));
    }
    if (kind === 'drizzle') this.m.push(new Motes({ count: Math.round(420 * k), min: [-12, 0, -5], max: [12, 6, 3.4], vel: [w, -6.5, 0], size: 0.022, color: o.color ?? 0xc8d4e6, additive: false, alpha: 0.5, seed: 23, stretch: 9 }));
    if (kind === 'foehn') {
      this.m.push(new Motes({ count: Math.round(180 * k), min: [-13, 0.05, -5], max: [13, 3.6, 3.2], vel: [w, 0.25, 0], size: 0.035 * z, color: o.color ?? 0xe8d8b8, additive: false, alpha: 0.55, wobble: 0.35, seed: 25, stretch: 0.35 }));
      this.m.push(new Motes({ count: Math.round(40 * k), min: [-13, 0.1, -4], max: [13, 2.6, 2.6], vel: [w * 1.3, 0.4, 0], size: 0.09 * z, color: 0x9a7a3a, additive: false, alpha: 0.9, wobble: 0.5, seed: 27, stretch: 0.6 }));
      // gusts: long swaying lines that race across, so that one sees which way it blows; dry grass at the front bends with them
      if (z > 1) {
        this.m.push(streaks({ count: Math.round(90 * k), min: [-14, 0.2, -3], max: [14, 3.6, 2.4], vel: [w * 2.6, 0.1, 0], len: 1.0 * z, width: 0.026 * z, color: 0xfff6e8, alpha: 0.75, wave: 0.14, seed: 29 }));
        this.m.push(streaks({ count: Math.round(26 * k), min: [-14, 0.05, -2], max: [14, 0.9, 2.2], vel: [w * 2.2, 0.05, 0], len: 1.4 * z, width: 0.03 * z, color: 0xf4e4c4, alpha: 0.22, wave: 0.05, seed: 31 }));
        this.grass = tufts(9, 33); this.group.add(this.grass.mesh);
      }
    }
    for (const m of this.m) this.flip.add(m.mesh); this.group.add(this.flip);
  }
  private alpha: number[] | null = null; private wt = 0; private last = -1;
  update(time: number): void { for (const m of this.m) m.update(this.last >= 0 ? this.wt : time); this.grass?.update(time); }
  /** Föhn of the simulation: -1..1. The particles fade out while the wind turns, mirror, and come back the other way */
  setWind(v: number, time: number): void {
    this.alpha ??= this.m.map((m) => m.uniforms.uAlpha.value as number);
    const k = Math.min(1, Math.abs(v) * 1.6); this.m.forEach((m, i) => { m.uniforms.uAlpha.value = this.alpha![i] * k; });
    if (Math.abs(v) > 0.02) this.flip.scale.x = v < 0 ? -1 : 1; if (this.grass) this.grass.uniforms.uBend.value = Math.max(-1, Math.min(1, v * 1.4));
    this.wt += Math.max(0, time - (this.last < 0 ? time : this.last)) * (0.35 + Math.abs(v) * 0.9); this.last = time;
  }
  /** how strong it falls (sleet showers) */
  setStrength(k: number): void { this.alpha ??= this.m.map((m) => m.uniforms.uAlpha.value as number); this.m.forEach((m, i) => { m.uniforms.uAlpha.value = this.alpha![i] * k; }); }
  dispose(): void { for (const m of this.m) m.dispose(); this.grass?.dispose(); }
}
