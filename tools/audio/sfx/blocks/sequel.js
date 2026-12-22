// Part 2: the cold open and the Easter market. Spring birds that are a little too happy about it, a VHS tape that
// rewinds and starts to play, a coin of 1991 that falls through the arcade cabinet. Short and quiet, like the menu.
import { SR, sec, mix, mul, env, decay, glide, osc, white, pink, bp, hp, lp, eq, sat, reverb, loopify, dcBlock } from '../lib/dsp.js';
import { thump, knock, tick, lumps } from '../lib/kit.js';
import { unit, levelK, coin, plate } from '../lib/kit2.js';

export const kind = 'sfx';
const pick = (a, v) => a[v % a.length];
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- birds

/** one syllable: a whistle that glides from f0 to f1, with a quick vibrato and a soft second harmonic */
function syl(r, dur, f0, f1, { curve = 1, vib = 0.02, rate = 38, h2 = 0.12, att = 0.004 } = {}) {
  const n = sec(dur), g = glide(n, f0, f1, curve), ph = r() * TAU, f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = g[i] * (1 + vib * Math.sin(TAU * rate * (i / SR) + ph));
  const a = env(n, [[0, 0], [att, 1], [dur * 0.55, 0.8], [dur, 0, 1.6]]);
  return mul(mix([osc(n, f), 1], [osc(n, f.map((x) => x * 2)), h2]), a);
}
/** a song from syllables: [start, duration, from, to, options] */
const song = (r, parts) => mix(...parts.map(([at, d, f0, f1, o, g = 1]) => [syl(r, d, f0, f1, o), g, at]));
/** three spring birds, each a bit too pleased with itself */
function bird(r, v) {
  const k = r.range(0.97, 1.03);
  const parts = [
    // tweet tweet tweet, and a trill on top
    [[0, 0.05, 3100, 4900, { curve: 0.7 }], [0.085, 0.05, 3200, 5100, { curve: 0.7 }], [0.17, 0.055, 3300, 5300, { curve: 0.7 }],
      ...Array.from({ length: 6 }, (_, i) => [0.26 + i * 0.03, 0.026, i % 2 ? 5600 : 4700, i % 2 ? 4900 : 5800, { vib: 0 }, 0.7])],
    // a fast warble that goes up at the end, like a question
    [...Array.from({ length: 9 }, (_, i) => [i * 0.034, 0.03, 4200 + (i % 2) * 650 + i * 40, 4700 + (i % 2) * 500 + i * 60, { vib: 0.04, rate: 60 }, 0.8]),
      [0.33, 0.09, 3600, 6200, { curve: 1.8, vib: 0.01 }]],
    // the long one: pee-oo, pee-oo, and a chirp of joy
    [[0, 0.12, 5400, 3500, { curve: 0.6, vib: 0.015 }], [0.15, 0.12, 5600, 3600, { curve: 0.6, vib: 0.015 }], [0.31, 0.04, 3800, 6400, { curve: 0.8 }], [0.36, 0.035, 4200, 6800, { curve: 0.8 }, 0.8]],
  ];
  const x = song(r, pick(parts, v).map(([at, d, f0, f1, o, g]) => [at, d, f0 * k, f1 * k, o, g]));
  // a garden, not a hall: a short bright room
  return reverb(eq(x, [['hp', 1800], ['hs', 7000, 2]]), { wet: 0.12, size: 0.25, tail: 0.18, hpHz: 2000 });
}

// ---------------------------------------------------------------- the VHS tape

/** Rewinding: motor whine, tape hiss and the flutter of the reels. One second that repeats seamlessly: every partial
 *  and every modulation has whole periods in it, only the hiss is crossfaded */
function tapeRewind(r) {
  const L = 1, X = 0.25, n = sec(L + X), x = new Float32Array(n);
  // the motor at 176 Hz with its harmonics (the whine sits around one and two kilohertz), the reels flutter at 7 Hz, the capstan at 23 Hz
  for (const [f, a] of [[176, 0.25], [352, 0.3], [528, 0.22], [1056, 0.35], [1584, 0.28], [2112, 0.24], [3168, 0.12]]) for (let i = 0; i < n; i++) x[i] += a * Math.sin(TAU * f * (i / SR) + f * 0.37);
  const flutter = (i) => 0.75 + 0.18 * Math.sin(TAU * 7 * (i / SR)) + 0.07 * Math.sin(TAU * 23 * (i / SR) + 1);
  const motor = mul(sat(unit(x), 1.6), (i) => flutter(Math.round(i * SR)));
  const hiss = mul(bp(white(n, r), 4200, 0.7), (i) => flutter(Math.round(i * SR)) * 0.9);
  const rub = mul(bp(pink(n, r), 1300, 1.4), (i) => 0.6 + 0.4 * Math.sin(TAU * 7 * i + 2));
  const tone = (c) => eq(c, [['hp', 140], ['peak', 1800, 3, 1], ['hs', 8000, -6]]);
  return mix([loopify(tone(unit(motor)), X, false), 0.55], [loopify(tone(unit(hiss)), X), 0.35], [loopify(tone(unit(rub)), X), 0.25]);
}
/** The tape hits its start: a clack. The play button goes down: clunk. The head drum spins up and the picture comes */
function tapePlay(r) {
  const D = 1.1, n = sec(D);
  const stop = mix([knock(0.08, r, { f: 520, tau: 0.012 }), 0.8], [unit(tick(0.02, r, { f: 2400, q: 2, tau: 0.003 })), 0.6], [thump(0.1, { f0: 180, f1: 110, ta: 0.02, drive: 1.5 }), 0.5]);
  const clunk = mix([unit(tick(0.03, r, { f: 1700, q: 1.5, tau: 0.004 })), 0.7], [plate(0.12, r, { fLo: 600, fHi: 4200, count: 10, tau: 0.03 }), 0.5, 0.012], [thump(0.16, { f0: 150, f1: 70, ta: 0.04, drive: 2 }), 1, 0.01], [knock(0.12, r, { f: 300, tau: 0.02 }), 0.6, 0.01]);
  // the drum: it spins up to 30 rounds a second and whines at 32 times that, with a little hiss
  const spin = new Float32Array(n), f = glide(n, 9, 30, 0.45);
  let ph = 0; for (let i = 0; i < n; i++) { ph += f[i] / SR; spin[i] = Math.sin(TAU * ph * 8) * 0.2 + Math.sin(TAU * ph * 32) * 0.6 + Math.sin(TAU * ph * 64) * 0.3; }
  const drum = mul(mix([unit(spin), 1], [unit(bp(white(n, r), 3000, 0.8)), 0.12]), env(n, [[0, 0], [0.45, 0], [0.75, 1, 0.7], [D, 0, 1.5]]));
  return dcBlock(eq(mix([stop, 0.75], [clunk, 1, 0.3], [drum, 0.3, 0]), [['hp', 60], ['hs', 7500, -4]]), 30);
}

// ---------------------------------------------------------------- the coin of 1991

/** in through the slot, down the chute with three hops on sheet metal, clunk into the box */
function coinDrop(r, v) {
  const f = pick([2210, 2390], v) * r.range(0.99, 1.01), x = [];
  x.push([unit(tick(0.02, r, { f: 3600, q: 2, tau: 0.002 })), 0.4], [mul(bp(white(sec(0.06), r), 5200, 2), decay(sec(0.06), 0.015)), 0.25]);
  // the scrape of the slot, then the bounces: louder first, quicker and quieter at the end
  [[0.06, 1, 0.07], [0.19, 0.7, 0.05], [0.27, 0.45, 0.035], [0.32, 0.3, 0.025]].forEach(([at, g, tau], k) => {
    x.push([coin(0.25, f * (1 - k * 0.015), { tau, bright: 0.8 }), 0.5 * g, at], [unit(tick(0.015, r, { f: 2900, q: 1.5, tau: 0.002 })), 0.45 * g, at]);
    x.push([mul(bp(white(sec(0.05), r), 650, 3), decay(sec(0.05), 0.012)), 0.4 * g, at]);
  });
  // a little roll along the chute, hollow in the cabinet
  const roll = sec(0.12); x.push([mul(bp(mul(white(roll, r), lumps(roll, r, 90, 2)), 1800, 1.2), env(roll, [[0, 0], [0.02, 1], [0.12, 0]])), 0.25, 0.36]);
  // the box: wood and a tired coin
  x.push([thump(0.14, { f0: 210, f1: 120, ta: 0.03, drive: 1.5 }), 0.7, 0.5], [knock(0.1, r, { f: 380, tau: 0.018 }), 0.6, 0.5], [coin(0.2, f * 0.93, { tau: 0.03, bright: 0.5 }), 0.25, 0.5]);
  const y = mix(...x);
  // the inside of the cabinet: a short, boxy room
  return reverb(eq(y, [['hp', 120], ['peak', 420, 3, 1.4], ['hs', 8000, -4]]), { wet: 0.1, size: 0.15, tail: 0.12, hpHz: 300 });
}

void [hp, lp];

/** K-weighted loudness, the same scale as the menu (ui.js) */
const LOUD = { bird: -25, tape_play: -21, coin_drop: -21 };
const raw = {
  bird: { n: 3, gain: 1, pitch: 0.04, make: bird },
  tape_play: { n: 1, gain: 1, pitch: 0.01, make: tapePlay },
  coin_drop: { n: 2, gain: 1, pitch: 0.03, make: coinDrop },
};
export const sounds = {
  ...Object.fromEntries(Object.entries(raw).map(([k, o]) => [k, { ...o, make: (r, v) => levelK(o.make(r, v), LOUD[k], -2) }])),
  tape_rewind: { n: 1, gain: 0.55, pitch: 0, loop: true, peak: -14, make: tapeRewind },
};
