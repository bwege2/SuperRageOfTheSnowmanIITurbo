// Impacts, blocks, parries and throws.
import {
  SR, sec, mix, mul, gain, env, decay, sweep, glide, wander, osc, white, pink, modal, lp, hp, bp, eq, svf, reverb, sat,
  reverse, fadeIn, fadeOut, normalize, pad, widen, peak, concat, silence,
} from '../lib/dsp.js';
import {
  masterHit, transient, thump, knock, grains, crunch, powder, room, panRing, wood, chime, shards, boing, rubberSqueak, zap,
  fire, engine, tick, whoosh, lumps,
} from '../lib/kit.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];

// ---- the three basic strengths ------------------------------------------------------------------------------

function hitLight(r, v) {
  const p = pick([
    { f0: 240, f1: 125, tickHz: 2500, cr: 0.7, size: 0.7, kf: 430 },   // pat
    { f0: 300, f1: 160, tickHz: 3200, cr: 1.0, size: 0.55, kf: 600 },  // crisp, more ice
    { f0: 190, f1: 100, tickHz: 1900, cr: 0.5, size: 0.9, kf: 330 },   // dull
    { f0: 260, f1: 140, tickHz: 2800, cr: 0.8, size: 0.65, kf: 500 },  // flam: two quick taps
  ], v);
  const tr = transient(r, { ms: 2.5, tick: 0.5, tickHz: p.tickHz });
  const th = thump(0.09, { f0: p.f0, f1: p.f1, tp: 0.012, ta: 0.02, drive: 2 });
  const kn = knock(0.06, r, { f: p.kf, tau: 0.009 });
  const cr = crunch(0.085, r, { size: p.size, density: 0.9, creak: 0.2, tau: 0.017, pack: 0.5 });
  let x = mix([tr, 0.8], [th, 1], [kn, 0.6], [cr, p.cr]);
  if (v === 3) x = mix(x, [transient(r, { ms: 2, tick: 0.3, tickHz: 3400 }), 0.55, 0.021], [crunch(0.05, r, { size: 0.5, tau: 0.01, creak: 0 }), 0.5, 0.021]);
  return masterHit(x, { rms150: -20, drive: 1.3, exc: 0.4, comp: 3 });
}

function hitMedium(r, v) {
  const p = pick([
    { f0: 175, f1: 78, ta: 0.05, size: 1, dens: 1, kf: 330, slap: 0 },      // standard
    { f0: 200, f1: 90, ta: 0.04, size: 0.8, dens: 1.5, kf: 420, slap: 0 },  // crunchy
    { f0: 150, f1: 62, ta: 0.065, size: 1.3, dens: 0.8, kf: 260, slap: 0 }, // deep
    { f0: 185, f1: 82, ta: 0.045, size: 0.9, dens: 1, kf: 380, slap: 1 },   // smack
  ], v);
  const tr = transient(r, { ms: 3.5, tick: 0.5, tickHz: 2300 + 250 * v });
  const th = thump(0.2, { f0: p.f0, f1: p.f1, tp: 0.022, ta: p.ta, drive: 3 });
  const kn = knock(0.1, r, { f: p.kf, tau: 0.018, q: 1.4 });
  const cr = crunch(0.19, r, { size: p.size, density: p.dens, creak: 0.45, tau: 0.045 });
  let x = mix([tr, 0.9], [th, 1], [kn, 0.75], [cr, 0.85]);
  if (p.slap) x = mix(x, [mul(svf(white(sec(0.05), r), sweep(sec(0.05), 7000, 1200, 0.008), 0.8, 'lp'), decay(sec(0.05), 0.009)), 0.7]);
  return masterHit(x, { rms150: -16, drive: 1.7, exc: 0.55, comp: 5 });
}

function hitHeavy(r, v) {
  const p = pick([
    { f0: 150, f1: 48, ta: 0.11, size: 1.5, dens: 1.2, late: 0, tail: 0.3 },      // boom and crunch
    { f0: 165, f1: 52, ta: 0.1, size: 1.3, dens: 1.0, late: 0.022, tail: 0.3 },   // crack, then boom
    { f0: 130, f1: 38, ta: 0.15, size: 1.8, dens: 0.8, late: 0, tail: 0.35 },     // sub drop
    { f0: 155, f1: 50, ta: 0.1, size: 1.2, dens: 1.8, late: 0, tail: 0.42 },      // avalanche
  ], v);
  const D = 0.2 + p.tail;
  const tr = transient(r, { ms: 4, tick: 0.6, tickHz: 2100, hpHz: 1800 });
  const crack = mul(hp(white(sec(0.03), r), 1500), decay(sec(0.03), 0.004));
  const th = thump(D, { f0: p.f0, f1: p.f1, tp: 0.035, ta: p.ta, drive: 4, sub: 0.6 });
  const kn = knock(0.16, r, { f: 250, tau: 0.03, q: 1.2 });
  const cr = crunch(D, r, { size: p.size, density: p.dens, creak: 0.6, tau: v === 3 ? 0.12 : 0.075, pack: 0.9 });
  const chunks = grains(D, r, { rate0: 90, rate1: 12, tauRate: 0.12, fLo: 280, fHi: 1400, tauLo: 0.002, tauHi: 0.006, pow: 1.2, noisy: 0.8, delay: 0.03 });
  let x = mix([tr, 1], [crack, 0.5], [th, 1.05, p.late], [kn, 0.8, p.late], [cr, 0.9, p.late * 0.5], [chunks, 0.5]);
  x = room(x, { delay: 0.062, g: 0.2, verb: 0.11, tail: 0.22, size: 0.35 });
  return masterHit(x, { rms150: -12, drive: 2.2, exc: 0.8, comp: 6 });
}

// ---- weapon materials ---------------------------------------------------------------------------------------

function hitSlice(r, v) {
  const n = sec(0.28), f = pick([[2600, 7200], [3200, 8600], [2200, 6200]], v);
  const shing = mul(svf(white(n, r), glide(n, f[0], f[1], 0.35), 7, 'bp'), decay(n, 0.035, 0.0005));
  const ring = modal(n, [{ f: f[1] * 0.71, tau: 0.05, a: 0.5 }, { f: f[1] * 1.02, tau: 0.035, a: 0.35 }]);
  const ice = grains(0.2, r, { rate0: 1700, rate1: 80, tauRate: 0.03, fLo: 2400, fHi: 10500, tauLo: 0.0003, tauHi: 0.0012, noisy: 0.3 });
  const th = thump(0.1, { f0: 200, f1: 95, tp: 0.014, ta: 0.028, drive: 2 });
  const cut = powder(0.2, r, { f: 4200, tau: 0.05 });
  const x = mix([transient(r, { ms: 2, hpHz: 4000, tick: 0.3, tickHz: 5200 }), 0.8], [shing, 0.9], [ring, 0.25], [ice, 0.4], [th, 0.9], [cut, 0.45], [crunch(0.1, r, { size: 0.6, tau: 0.02, creak: 0 }), 0.4]);
  return masterHit(eq(x, [['peak', 3400, -3, 1]]), { rms150: -17.5, drive: 1.3, exc: 0.4, comp: 3 });
}

function hitSaw(r, v) {
  const D = 0.3, n = sec(D);
  const f = env(n, [[0, pick([150, 135, 165], v)], [0.05, 105], [D, 88]]);
  const eg = engine(D, r, { freq: f, rough: 0.15, chain: 1, load: env(n, [[0, 0], [0.04, 0.6], [D, 0.3]]) });
  const rip = mul(grains(D, r, { rate0: 1500, rate1: 900, tauRate: 0.2, fLo: 500, fHi: 4200, pow: 1.4, noisy: 0.8 }), osc(n, f.map((q) => q * 0.5), 'pulse', 0, 0.4).map((q) => 0.6 + 0.4 * q));
  const amp = env(n, [[0, 1], [0.05, 0.85], [D * 0.75, 0.6], [D, 0, 1.5]]);
  const x = mix([transient(r, { ms: 3 }), 0.8], [thump(0.14, { f0: 170, f1: 75, ta: 0.04 }), 0.8], [mul(eg, amp), 0.85], [mul(rip, amp), 0.55], [crunch(0.2, r, { size: 0.9, tau: 0.06, density: 1.4 }), 0.5]);
  return masterHit(eq(x, [['peak', 3000, -4, 0.8], ['hs', 8000, -3]]), { rms150: -15.5, drive: 1.8, exc: 0.5, comp: 4 });
}

function hitBonk(r, v) {
  const f = pick([415, 350, 470], v), D = pick([0.85, 0.95, 0.75], v);
  const ring = panRing(D, r, { f, wob: pick([7.5, 6, 9], v), wobDepth: 0.04, ring: D / 0.85 });
  const clank = mul(bp(white(sec(0.02), r), f * 5.2, 2), decay(sec(0.02), 0.003));
  const x = mix([transient(r, { ms: 2.5, tickHz: f * 6 }), 0.7], [clank, 0.6], [thump(0.14, { f0: 190, f1: 85, ta: 0.035, drive: 3 }), 0.8], [ring, 1], [crunch(0.09, r, { size: 0.8, tau: 0.02, creak: 0 }), 0.3]);
  return masterHit(eq(x, [['peak', 3600, -3, 1]]), { rms150: -14, drive: 1.2, exc: 0.5, comp: 2 });
}

function hitSlap(r, v) {
  const n = sec(0.24);
  const slapN = (d, f0, t0) => mul(svf(white(sec(d), r), sweep(sec(d), f0, 1100, t0), 0.9, 'lp'), decay(sec(d), d * 0.22, 0.0003));
  const s1 = slapN(0.05, 9000, 0.007), s2 = slapN(0.04, 5000, 0.006);
  // wet: little rising blips, like water being squeezed out
  const wet = new Float32Array(n);
  for (let k = 0; k < 7; k++) {
    const t0 = r.range(0.004, 0.11), d = r.range(0.012, 0.03), m = sec(d), f0 = r.range(350, 900);
    const b = mul(osc(m, glide(m, f0, f0 * r.range(1.6, 2.6)), 'sine'), env(m, [[0, 0], [d * 0.2, 1], [d, 0]]));
    const s = Math.round(t0 * SR); for (let i = 0; i < m && s + i < n; i++) wet[s + i] += b[i] * r.range(0.4, 1);
  }
  const squelch = mul(svf(pink(n, r), wander(n, 30, r).map((q) => 900 + 500 * q), 4, 'bp'), decay(n, 0.04, 0.003));
  const body = thump(0.1, { f0: pick([150, 170, 135], v), f1: 85, tp: 0.02, ta: 0.03, drive: 2 });
  const x = mix([s1, 1], [s2, 0.5, pick([0.042, 0.05, 0.036], v)], [wet, 0.5], [squelch, 1.2], [body, 0.9], [transient(r, { ms: 2, tick: 0 }), 0.5]);
  return masterHit(eq(x, [['peak', 3200, -3, 1], ['hs', 9000, -2]]), { rms150: -17, drive: 1.4, exc: 0.4, comp: 4 });
}

function hitBat(r, v) {
  const f = pick([470, 540, 410], v);
  const w = wood(0.2, r, { f, tau: 0.03, crack: 0.9 });
  const hollow = modal(sec(0.2), [{ f: f * 0.42, tau: 0.045, a: 0.7 }]);
  const x = mix([transient(r, { ms: 2.5, tickHz: f * 5 }), 0.9], [w, 1], [hollow, 0.6], [thump(0.16, { f0: 170, f1: 72, ta: 0.045, drive: 3 }), 0.9], [crunch(0.12, r, { size: 0.9, tau: 0.03, creak: 0.2 }), 0.5]);
  return masterHit(room(x, { delay: 0.05, g: 0.14, verb: 0.06, tail: 0.12 }), { rms150: -15, drive: 1.6, exc: 0.5, comp: 4 });
}

function hitSqueak(r, v) {
  const sq = rubberSqueak(pick([0.36, 0.3, 0.42], v), r, { f: pick([930, 1120, 800], v), inhale: pick([0.3, 0.25, 0.34], v), pain: pick([1, 0.7, 1.3], v) });
  const x = mix([sq, 1], [thump(0.08, { f0: 210, f1: 120, ta: 0.02, drive: 1.5 }), 0.5], [tick(0.03, r, { f: 1800, tau: 0.004 }), 0.5]);
  return masterHit(eq(x, [['peak', 2900, -3, 1.2], ['hs', 7000, -3]]), { rms150: -17, drive: 1, exc: 0.2, comp: 2 });
}

function hitTree(r, v) {
  const D = 0.5, n = sec(D);
  const trunk = mix(wood(0.25, r, { f: pick([210, 180, 240], v), tau: 0.05, crack: 0.5, dull: 1 }), [thump(0.22, { f0: 150, f1: 62, ta: 0.07, drive: 3 }), 1]);
  const needles = mul(hp(white(n, r), 4500), mul(lumps(n, r, 90, 2), env(n, [[0, 1], [0.05, 0.5], [0.12, 0.8], [D, 0, 2]])));
  const branches = grains(0.3, r, { rate0: 350, rate1: 30, tauRate: 0.08, fLo: 900, fHi: 3800, pow: 1.6, noisy: 0.5 });
  let baubles = shards(D, r, { count: pick([7, 10, 5], v), fLo: 2300, fHi: 6500, tauRate: 0.07, ping: 0.09, delay: 0.015 });
  if (v === 1) baubles = mix(baubles, [shards(0.3, r, { count: 30, fLo: 3000, fHi: 9000, tauRate: 0.05, ping: 0.012 }), 0.6, 0.16]); // one breaks
  const x = mix([transient(r, { ms: 3 }), 0.7], [trunk, 1], [needles, 0.25], [branches, 0.45], [baubles, 0.3], [crunch(0.15, r, { size: 1.2, tau: 0.04 }), 0.4]);
  return masterHit(room(eq(x, [['peak', 3500, -3, 1]]), { verb: 0.06, tail: 0.15 }), { rms150: -14, drive: 1.6, exc: 0.6, comp: 4 });
}

function hitBoing(r, v) {
  const leather = mix(thump(0.12, { f0: pick([200, 180, 230], v), f1: 90, ta: 0.035, drive: 2.5 }), [mul(lp(white(sec(0.06), r), 1800), decay(sec(0.06), 0.012)), 0.8]);
  const b = boing(pick([0.42, 0.5, 0.36], v), r, { f: pick([115, 95, 140], v), rate: pick([11, 9, 13.5], v), depth: 0.5 });
  return masterHit(mix([transient(r, { ms: 2, tick: 0.2 }), 0.5], [leather, 1], [b, 0.8, 0.012]), { rms150: -16, drive: 1.3, exc: 0.4, comp: 3 });
}

function hitElectric(r, v) {
  const z = zap(pick([0.28, 0.22, 0.34], v), r, { hum: pick([100, 120, 86], v), f: pick([2300, 2900, 1900], v), crack: 1.2 });
  const snap = mul(hp(white(sec(0.01), r), 3000), decay(sec(0.01), 0.0012));
  const x = mix([snap, 1], [z, 0.9], [thump(0.1, { f0: 180, f1: 80, ta: 0.03, drive: 3 }), 0.8], [crunch(0.08, r, { size: 0.7, tau: 0.018, creak: 0 }), 0.3]);
  return masterHit(x, { rms150: -16, drive: 1.5, exc: 0.4, comp: 4 });
}

function hitFire(r, v) {
  const D = pick([0.4, 0.34, 0.46], v), n = sec(D);
  const woomp = mul(svf(mix(pink(n, r), white(n, r)), env(n, [[0, 250], [0.035, pick([1500, 1900, 1200], v), 0.5], [D, 180, 0.6]]), 0.9, 'lp'), env(n, [[0, 0.4], [0.02, 1], [D, 0, 1.6]]));
  const f = mul(fire(D, r, { body: 500, crackle: 1 }), decay(n, D * 0.4, 0.003));
  const sizzle = mul(hp(white(n, r), 5200), mul(lumps(n, r, 120, 2), decay(n, D * 0.3, 0.01)));
  const x = mix([transient(r, { ms: 3, tick: 0 }), 0.5], [gain(woomp, 1 / (peak(woomp) || 1)), 1], [gain(f, 1 / (peak(f) || 1)), 0.5], [sizzle, 0.25], [thump(0.16, { f0: 140, f1: 60, ta: 0.05, drive: 3 }), 0.9]);
  return masterHit(x, { rms150: -16, drive: 1.6, exc: 0.5, comp: 4 });
}

function hitStab(r, v) {
  const f = pick([1750, 2100, 1500], v);
  const snap = modal(sec(0.05), [{ f, tau: 0.006, a: 1, ph: 1.5 }, { f: f * 1.63, tau: 0.004, a: 0.6, ph: 1.5 }, { f: f * 0.5, tau: 0.01, a: 0.5 }]);
  const fibre = grains(0.12, r, { rate0: 900, rate1: 40, tauRate: 0.025, fLo: 1100, fHi: 5200, pow: 1.8, noisy: 0.4 });
  const x = mix([transient(r, { ms: 1.5, hpHz: 3500, tickHz: 4200 }), 0.9], [snap, 0.8], [fibre, 0.5], [thump(0.1, { f0: 215, f1: 125, tp: 0.01, ta: 0.022, drive: 2.5 }), 1], [crunch(0.1, r, { size: 0.7, tau: 0.022, creak: 0.3 }), 0.5]);
  return masterHit(x, { rms150: -17.5, drive: 1.5, exc: 0.4, comp: 4 });
}

// ---- markers on top of a hit ---------------------------------------------------------------------------------

/** Counter: a short metallic ping, always the same pitch so that it is learned. */
function counter(r, v) {
  const f = 1568;
  const png = modal(sec(0.34), [
    { f, tau: 0.11, a: 1, ph: 1.5 }, { f: f + 9, tau: 0.1, a: 0.5 }, { f: f * 2.76, tau: 0.05, a: 0.28 }, { f: f * 1.5, tau: 0.08, a: 0.3 }, { f: f * 5.4, tau: 0.02, a: 0.1 },
  ]);
  const x = mix([transient(r, { ms: 1.5, hpHz: 3000, tickHz: f * 2 }), 0.8], [png, 1], [thump(0.07, { f0: 260, f1: 150, ta: 0.015, drive: 2 }), v ? 0.7 : 0.5], [grains(0.06, r, { rate0: 1500, tauRate: 0.012, fLo: 3000, fHi: 9000, noisy: 0.2 }), 0.25]);
  return masterHit(room(x, { delay: 0.07, g: 0.16, verb: 0.08, tail: 0.15 }), { rms150: -17, drive: 0.8, exc: 0.2, comp: 2 });
}

/** Punish: a deep glassy crack, like a frozen lake giving way. */
function punish(r, v) {
  const D = 0.46, n = sec(D);
  // dispersive crack: steep chirp downwards
  const chirp = mul(osc(n, sweep(n, 5200, 240, 0.011), 'sine', 0.25), decay(n, 0.03, 0.0002));
  const plate = modal(n, [{ f: 196, tau: 0.16, a: 1 }, { f: 311, tau: 0.12, a: 0.7 }, { f: 523, tau: 0.09, a: 0.5 }, { f: 880, tau: 0.06, a: 0.35 }, { f: 1397, tau: 0.045, a: 0.2 }]);
  const sh = shards(D, r, { count: v ? 26 : 18, fLo: 1100, fHi: 4200, tauRate: 0.07, ping: 0.03, delay: 0.008 });
  const x = mix([transient(r, { ms: 3, hpHz: 1500, tickHz: 1800 }), 1], [chirp, 0.9], [plate, 0.6], [sh, 0.3], [thump(0.3, { f0: 120, f1: 44, tp: 0.04, ta: 0.1, drive: 4, sub: 0.5 }), 1], [grains(0.2, r, { rate0: 500, rate1: 30, tauRate: 0.04, fLo: 400, fHi: 2500, pow: 1.5 }), 0.4]);
  return masterHit(room(x, { delay: 0.075, g: 0.2, verb: 0.12, tail: 0.25, size: 0.4 }), { rms150: -14, drive: 1.8, exc: 0.7, comp: 4 });
}

// ---- defence -----------------------------------------------------------------------------------------------

function blockLight(r, v) {
  const f = pick([225, 265, 195], v);
  const w = wood(0.08, r, { f, tau: 0.016, crack: 0.5, dull: 1 });
  const x = mix([w, 1], [thump(0.07, { f0: 170, f1: 110, tp: 0.01, ta: 0.016, drive: 2 }), 0.9], [mul(lp(white(sec(0.03), r), 2200), decay(sec(0.03), 0.004)), 0.7], [crunch(0.05, r, { size: 1.2, bright: 0.5, tau: 0.01, creak: 0 }), 0.25]);
  return masterHit(x, { rms150: -21.5, drive: 1.2, exc: 0.5, comp: 3, lpHz: 4200 });
}

function blockHeavy(r, v) {
  const f = pick([170, 200, 150], v);
  const w = wood(0.2, r, { f, tau: 0.035, crack: 0.5, dull: 1 });
  const x = mix([w, 1], [thump(0.2, { f0: 150, f1: 66, tp: 0.02, ta: 0.05, drive: 3 }), 1], [knock(0.1, r, { f: 300, tau: 0.02 }), 0.7], [mul(lp(white(sec(0.04), r), 2600), decay(sec(0.04), 0.006)), 0.8], [crunch(0.14, r, { size: 1.4, bright: 0.5, tau: 0.03, creak: 0.3 }), 0.4]);
  return masterHit(room(x, { delay: 0.045, g: 0.14, verb: 0.05, tail: 0.1, lpHz: 1500 }), { rms150: -16.5, drive: 1.6, exc: 0.7, comp: 5, lpHz: 4800 });
}

const ICE = [[1319, 1, 0.16], [1976, 0.6, 0.12], [2637, 0.35, 0.09], [3520, 0.15, 0.05]];

function parry(r, v) {
  const k = v ? 1.122 : 1;
  const ch = chime(0.4, r, ICE.map(([f, a, t]) => [f * k, a, t]), { beat: 3 });
  const x = mix([transient(r, { ms: 2, hpHz: 3500, tickHz: 4400 }), 0.8], [ch, 0.9], [grains(0.09, r, { rate0: 1200, tauRate: 0.02, fLo: 2500, fHi: 9000, noisy: 0.2 }), 0.3], [thump(0.06, { f0: 240, f1: 150, ta: 0.014, drive: 1.5 }), 0.6], [powder(0.12, r, { f: 5000, tau: 0.03 }), 0.3]);
  return masterHit(x, { rms150: -18, drive: 0.6, exc: 0.2, comp: 2 });
}

/** Perfect parry: reversed swell, then everything freezes into one pure ice chime. Stereo. */
function perfectParry(r, v) {
  const sw = 0.13, k = v ? 1.189 : 1;
  const notes = [[1047, 1, 0.5], [1568, 0.7, 0.42], [2093, 0.5, 0.34], [3136, 0.25, 0.22], [523.5, 0.5, 0.5]].map(([f, a, t]) => [f * k, a, t]);
  const side = (rr) => {
    const ch = chime(1.0, rr, notes, { beat: 2.2 });
    const swell = fadeIn(reverse(mix([chime(sw, rr, notes.map(([f, a]) => [f, a, 0.05])), 1], [powder(sw, rr, { f: 6000, tau: 0.05 }), 0.5])), sw, 1.5);
    const frost = grains(0.5, rr, { rate0: 500, rate1: 8, tauRate: 0.09, fLo: 4000, fHi: 11000, tauLo: 0.0003, tauHi: 0.001, noisy: 0.1 });
    return mix([tick(0.01, rr, { f: 5000, tau: 0.0015 }), 0.25], [swell, 0.55], [transient(rr, { ms: 2, hpHz: 4000, tickHz: 4186 * k }), 0.6, sw], [ch, 1, sw], [frost, 0.18, sw]);
  };
  const sub = mul(osc(sec(0.5), sweep(sec(0.5), 110, 55, 0.1), 'sine'), decay(sec(0.5), 0.12, 0.002));
  const l = mix(side(r.fork('l')), [sub, 0.6, sw]), rr = mix(side(r.fork('r')), [sub, 0.6, sw]);
  const g = 1 / Math.max(peak(l), peak(rr));
  const wet = (a) => reverb(gain(a, g), { size: 0.75, damp: 0.25, wet: 0.2, tail: 0.5, hpHz: 600 });
  return { l: wet(l), r: wet(rr) };
}

function armor(r, v) {
  const f = pick([300, 260], v);
  const clank = modal(sec(0.25), [{ f, tau: 0.06, a: 1 }, { f: f * 2.37, tau: 0.045, a: 0.6 }, { f: f * 3.71, tau: 0.03, a: 0.35 }, { f: f * 5.3, tau: 0.02, a: 0.2 }]);
  const x = mix([transient(r, { ms: 3, hpHz: 1500, lpHz: 6000, tickHz: 1500 }), 0.8], [clank, 0.8], [thump(0.22, { f0: 135, f1: 58, ta: 0.06, drive: 4 }), 1], [mul(lp(white(sec(0.08), r), 1500), decay(sec(0.08), 0.02)), 0.8], [crunch(0.12, r, { size: 1.5, bright: 0.6, tau: 0.03 }), 0.35]);
  return masterHit(x, { rms150: -15, drive: 2, exc: 0.7, comp: 5, lpHz: 6500 });
}

function guardBreak(r) {
  const D = 0.85;
  const sh = shards(D, r, { count: 90, fLo: 1300, fHi: 8500, tauRate: 0.14, ping: 0.03 });
  const fall = mul(osc(sec(0.4), sweep(sec(0.4), 900, 90, 0.09), 'saw'), decay(sec(0.4), 0.1));
  const x = mix([transient(r, { ms: 4, tickHz: 2000 }), 1], [mul(hp(white(sec(0.06), r), 1200), decay(sec(0.06), 0.012)), 0.8], [sh, 0.45], [lp(fall, 1800), 0.4], [thump(0.4, { f0: 140, f1: 40, tp: 0.05, ta: 0.13, drive: 4, sub: 0.6 }), 1], [crunch(0.4, r, { size: 1.4, density: 1.5, tau: 0.12 }), 0.6]);
  return masterHit(room(eq(x, [['peak', 3500, -3, 1]]), { delay: 0.08, g: 0.2, verb: 0.14, tail: 0.3, size: 0.45 }), { rms150: -12.5, drive: 2, exc: 0.7, comp: 5 });
}

function throwGrab(r, v) {
  const sw = whoosh(0.1, r, { fEdge: 500, fPeak: pick([1800, 2300], v), at: 0.3, width: 0.35, air: 0.2 });
  const squeeze = crunch(0.16, r, { size: 1.1, att: 0.035, creak: 1.2, density: 0.8 });
  const x = mix([sw, 0.7], [squeeze, 1, 0.02], [thump(0.07, { f0: 190, f1: 110, ta: 0.018, drive: 2 }), 0.7, 0.03], [tick(0.02, r, { f: 1500, tau: 0.004 }), 0.6]);
  return masterHit(x, { rms150: -19, drive: 1.2, exc: 0.4, comp: 3 });
}

function throwTech(r) {
  const pat = (f) => mix(wood(0.06, r, { f, tau: 0.012, crack: 0.8, dull: 1 }), [thump(0.06, { f0: 220, f1: 130, ta: 0.014, drive: 2 }), 0.8], [transient(r, { ms: 2 }), 0.6]);
  const x = mix([pat(330), 1], [pat(420), 0.9, 0.07], [whoosh(0.16, r, { fEdge: 900, fPeak: 3200, at: 0.5, air: 0.3 }), 0.35, 0.05]);
  return masterHit(x, { rms150: -18, drive: 1.3, exc: 0.4, comp: 3 });
}

function throwSlam(r, v) {
  const D = 0.5;
  const spray = mul(powder(D, r, { f: 3000, tau: 0.12 }), env(sec(D), [[0, 0.3], [0.05, 1], [D, 0, 1.5]]));
  const x = mix([transient(r, { ms: 4, hpHz: 1500 }), 0.9], [thump(D, { f0: pick([125, 110], v), f1: 40, tp: 0.04, ta: 0.13, drive: 4, sub: 0.6 }), 1.1], [knock(0.15, r, { f: 220, tau: 0.035 }), 0.8], [crunch(0.4, r, { size: 1.7, density: 1.5, tau: 0.1, pack: 1 }), 0.9], [spray, 0.35]);
  return masterHit(room(x, { delay: 0.07, g: 0.2, verb: 0.12, tail: 0.25 }), { rms150: -12.5, drive: 2.2, exc: 0.8, comp: 6 });
}

void [concat, silence, pad, normalize, widen, fadeOut, sat];

export const sounds = {
  hit_light: { n: 4, gain: 0.8, pitch: 0.07, trim: true, make: hitLight },
  hit_medium: { n: 4, gain: 0.9, pitch: 0.06, make: hitMedium },
  hit_heavy: { n: 4, gain: 1.0, pitch: 0.05, make: hitHeavy },
  hit_slice: { n: 3, gain: 0.85, pitch: 0.06, make: hitSlice },
  hit_saw: { n: 3, gain: 0.85, pitch: 0.06, make: hitSaw },
  hit_bonk: { n: 3, gain: 0.95, pitch: 0.05, make: hitBonk },
  hit_slap: { n: 3, gain: 0.9, pitch: 0.08, make: hitSlap },
  hit_bat: { n: 3, gain: 0.95, pitch: 0.06, make: hitBat },
  hit_squeak: { n: 3, gain: 0.85, pitch: 0.08, make: hitSqueak },
  hit_tree: { n: 3, gain: 0.95, pitch: 0.05, make: hitTree },
  hit_boing: { n: 3, gain: 0.9, pitch: 0.07, make: hitBoing },
  hit_electric: { n: 3, gain: 0.85, pitch: 0.07, make: hitElectric },
  hit_fire: { n: 3, gain: 0.9, pitch: 0.07, make: hitFire },
  hit_stab: { n: 3, gain: 0.9, pitch: 0.06, make: hitStab },
  counter: { n: 2, gain: 0.8, pitch: 0.01, make: counter },
  punish: { n: 2, gain: 0.9, pitch: 0.02, make: punish },
  block_light: { n: 3, gain: 0.75, pitch: 0.06, make: blockLight },
  block_heavy: { n: 3, gain: 0.85, pitch: 0.05, make: blockHeavy },
  parry: { n: 2, gain: 0.8, pitch: 0.03, make: parry },
  perfect_parry: { n: 2, gain: 0.95, pitch: 0, rms150: -17, make: perfectParry },
  armor: { n: 2, gain: 0.9, pitch: 0.05, make: armor },
  guard_break: { n: 1, gain: 1, pitch: 0.03, make: guardBreak },
  throw_grab: { n: 2, gain: 0.8, pitch: 0.06, make: throwGrab },
  throw_tech: { n: 1, gain: 0.85, pitch: 0.05, make: throwTech },
  throw_slam: { n: 2, gain: 1, pitch: 0.05, make: throwSlam },
};
