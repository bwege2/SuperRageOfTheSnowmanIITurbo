// Universal moves, throws, rage, taunt, win poses, intros.
import type { Clip, Key } from '../../render/anim.ts';
import type { PartialPose } from '../../render/pose.ts';
import { lback } from './arms_r1.clips.ts';
import { DOWN } from './states.clips.ts';
type P = PartialPose;

const hip: P = { lx: 0.12, ly: 0.94, lz: -0.42, lp: -40 };
const both = (x: number, y: number, o: P = {}): P => ({ lx: x, ly: y, lz: -0.24, rx: x - 0.04, ry: y - 0.05, rz: 0.28, ...o });     // both hands at one place

// ================= snowball =================
const pitch: P = { twist: -88, lean: -15, crouch: 0.35, bx: 0.09, hx: -0.08, hnod: -4, lx: 0.62, ly: 1.34, lz: -0.1, lp: 10, rx: -0.52, ry: 1.52, rz: 0.4, rp: 120 };
const snowball: Clip = { id: 'u.snowball', face: [[0, 'neutral'], [0.6, 'effort']], keys: [
  { t: 0, p: {} },
  { t: 0.3, p: { ...both(0.3, 0.98), lean: 12, crouch: 0.3, hnod: 22, msq: -0.1, mx: -0.03, lp: -30, rp: -30 } },       // helps himself to a handful of his own belly
  { t: 0.45, p: { ...both(0.36, 1.06), lean: 6, crouch: 0.25, hnod: 16, msq: 0.04, lp: 20, rp: 60 } },
  { t: 0.7, p: pitch },                                                       // pitcher's wind-up: held while charging
  { t: 0.9, p: { ...pitch, lean: -19, rx: -0.6, bx: 0.12, crouch: 0.42 } },
  { t: 1, p: { ...lback, twist: 62, lean: 25, crouch: 0.25, x: 0.1, bx: -0.05, hx: 0.08, rx: 1.02, ry: 1.42, rz: 0.04, rp: 10 }, e: 'in' },
  { t: 1.5, p: { ...lback, twist: 96, lean: 31, crouch: 0.35, hx: 0.1, rx: 0.5, ry: 0.72, rz: -0.34, rp: -50 }, e: 'out' },
  { t: 2.4, p: { twist: 20, lean: 8, rx: 0.3, ry: 0.9, rz: 0.3, rp: 30 } },
  { t: 3, p: {} } ] };

// ================= snow impact: the belly is the projectile =================
const drawn: P = { twist: -50, lean: 0, crouch: 0.3, bx: 0.06, mx: -0.38, msq: -0.12, hx: 0.36, hnod: 10, lx: -0.5, ly: 1.04, lz: -0.3, lp: 0, rx: -0.56, ry: 0.98, rz: 0.36, rp: 20 };
const fired: P = { twist: -50, lean: -5, crouch: 0.1, x: 0.1, bx: 0.08, mx: 0.52, msq: 0.2, hx: -0.56, hy: 0.04, hnod: -14, lx: 0.2, ly: 1.5, lz: -0.6, lp: 120, rx: 0.1, ry: 1.44, rz: 0.7, rp: 130 };
const impact: Clip = { id: 'u.impact', face: [[0, 'effort'], [1, 'angry'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { t: 0.22, p: { ...both(0.3, 1.02), lean: 8, crouch: 0.3, hnod: 18, lp: -20, rp: -20 } },                // takes hold of his own middle
  { t: 0.62, p: drawn, e: 'out' },                                                                        // and pulls it back like a slingshot; the head hangs in mid-air
  { t: 0.74, p: { ...drawn, mx: -0.41, y: 0.01, roll: 1.5, hy: 0.02 }, e: 'lin' }, { t: 0.84, p: { ...drawn, mx: -0.43, roll: -1.5, hy: -0.01 }, e: 'lin' },
  { t: 0.94, p: { ...drawn, mx: -0.46, hx: 0.42, roll: 1.5, bx: 0.1, lx: -0.6, rx: -0.66 }, e: 'lin' },
  { t: 1, p: fired, e: 'in' },
  { t: 2, p: { ...fired, mx: 0.58, hx: -0.5 }, e: 'lin' },
  { t: 2.2, p: { twist: -40, lean: 6, crouch: 0.3, mx: -0.12, msq: -0.1, hx: 0.2, hy: 0.08, hnod: 14, lx: 0.6, ly: 1.2, rx: 0.4, ry: 1.1 }, e: 'in' },     // snaps back
  { t: 2.45, p: { lean: 2, mx: 0.07, msq: 0.06, hx: -0.1, htilt: 8 } },
  { t: 2.7, p: { lean: 6, mx: -0.03, hx: 0.04, htilt: -5 } },
  { t: 3, p: {} } ] };

const reversal: Clip = { id: 'u.reversal', face: [[0, 'effort'], [1, 'angry']], keys: [
  { t: 0, p: { lean: -3, twist: -50, crouch: 0.2, lx: 0.47, ly: 1.3, lp: 102, rx: 0.36, ry: 1.1, rz: 0.3, rp: 108 } },
  { t: 0.7, p: { crouch: 1, y: -0.12, bsq: 0.5, msq: 0.42, hsq: 0.3, hy: -0.14, my: -0.06, lean: 6, lx: 0.5, ly: 0.36, lz: -0.5, lp: 0, rx: 0.3, ry: 0.3, rz: 0.7, rp: 10 }, e: 'out' },    // melts into a puddle
  { t: 0.92, p: { crouch: 1, y: -0.14, bsq: 0.56, msq: 0.48, hsq: 0.34, hy: -0.16, my: -0.08, lean: 6, lx: 0.56, ly: 0.3, lz: -0.5, lp: 0, rx: 0.34, ry: 0.26, rz: 0.7, rp: 10 } },
  { t: 1, p: { crouch: 0, y: 0.1, x: 0.08, bsq: -0.32, msq: -0.22, hsq: -0.1, hy: 0.1, lean: 10, hnod: -16, lx: 0.74, ly: 1.74, lz: -0.2, lp: 70, rx: 0.66, ry: 1.84, rz: 0.24, rp: 70 }, e: 'in' },    // and comes back all at once
  { t: 2, p: { crouch: 0, y: 0.2, x: 0.08, bsq: -0.2, msq: -0.12, hy: 0.06, lean: 4, hnod: -20, lx: 0.6, ly: 1.96, lz: -0.3, lp: 90, rx: 0.5, ry: 2.02, rz: 0.34, rp: 90 }, e: 'out' },
  { t: 2.5, p: { crouch: 0.8, bsq: 0.24, lean: 14, hnod: 10, lx: 0.5, ly: 0.9, rx: 0.2, ry: 0.8 }, e: 'in' },
  { t: 3, p: {} } ] };

// ================= throws =================
const clamp: P = { lean: 23, crouch: 0.3, x: 0.1, hx: 0.06, twist: -10, lx: 0.96, ly: 1.2, lz: -0.14, lp: 0, lw: 40, rx: 0.96, ry: 1.1, rz: 0.2, rp: 0, rw: -40 };
const uthrow: Clip = { id: 'u.throw', face: [[0, 'effort'], [2, 'shock']], keys: [
  { t: 0, p: { lean: -5, crouch: 0.3, twist: -20, lx: 0.34, ly: 1.34, lz: -0.74, lp: 30, rx: 0.24, ry: 1.28, rz: 0.84, rp: 30 } },      // arms wide
  { t: 1, p: clamp, e: 'in' },
  { t: 2, p: { ...clamp, lean: 26, lz: -0.04, rz: 0.1 } },
  { t: 2.3, p: { lean: 35, crouch: 0.4, hx: 0.12, hnod: 20, twist: -10, lx: 0.5, ly: 1.0, lz: 0.14, lp: 60, rx: 0.5, ry: 0.94, rz: -0.06, rp: 60 }, e: 'out' },    // hugs nothing, nearly falls over it
  { t: 2.7, p: { lean: 12, hnod: 24, lx: 0.5, ly: 0.9, lz: -0.2, lp: 30, rx: 0.4, ry: 0.84, rz: 0.3, rp: 30 } },                     // looks at his empty hands
  { t: 3, p: {} } ] };
const hold0: P = { lean: 16, crouch: 0.3, twist: -10, lx: 0.9, ly: 1.2, lz: -0.14, lp: 0, rx: 0.9, ry: 1.1, rz: 0.2, rp: 0 };
const slam: P = { lean: 42, crouch: 0.65, hx: 0.1, hnod: 22, twist: -10, bsq: 0.14, lx: 0.92, ly: 0.5, lz: -0.14, lp: -30, rx: 0.92, ry: 0.44, rz: 0.2, rp: -30 };
const throwingFwd: Clip = { id: 'throwing.fwd', blend: 2, face: [[0, 'effort'], [0.85, 'angry']], keys: [
  { t: 0, p: hold0 },
  { t: 0.3, p: { lean: -12, crouch: 0.1, bsq: 0.14, twist: -10, lx: 0.52, ly: 1.9, lz: -0.14, lp: 60, rx: 0.48, ry: 1.84, rz: 0.2, rp: 60 }, e: 'io' },          // heaves him up
  { t: 0.7, p: { lean: -25, crouch: 0.2, bsq: 0.18, bx: 0.08, hx: -0.08, roll: 3, twist: -10, lx: -0.1, ly: 2.06, lz: -0.14, lp: 110, rx: -0.14, ry: 2.0, rz: 0.2, rp: 110 } },    // too heavy: wobbles
  { t: 0.84, p: { lean: -28, crouch: 0.3, bsq: 0.2, bx: 0.1, hx: -0.1, roll: -3, twist: -10, lx: -0.2, ly: 2.02, lz: -0.14, lp: 120, rx: -0.24, ry: 1.96, rz: 0.2, rp: 120 } },
  { t: 1, p: slam, e: 'in' } ] };
const thrownFwd: Clip = { id: 'thrown.fwd', blend: 1, face: [[0, 'shock'], [0.9, 'pain']], keys: [
  { t: 0, p: { lean: -8, crouch: 0, hnod: -16, hx: -0.06, lx: 0.5, ly: 1.5, lz: -0.6, lp: 100, rx: 0.2, ry: 1.44, rz: 0.7, rp: 110 } },
  { t: 0.3, p: { flip: -70, lean: 10, crouch: 0.3, hnod: 20, lx: 0.7, ly: 1.2, lz: -0.6, rx: 0.6, ry: 1.1, rz: 0.7 }, e: 'io' },
  { t: 0.7, p: { flip: -92, lean: -8, crouch: 0, hnod: -20, roll: 3, lx: 0.7, ly: 0.7, lz: -0.6, lp: -40, rx: 0.6, ry: 0.6, rz: 0.7, rp: -40 } },       // on his back above the other one's head, limbs hanging
  { t: 0.84, p: { flip: -96, lean: -10, crouch: 0, hnod: -24, roll: -3, lx: 0.74, ly: 0.8, lz: -0.6, lp: -40, rx: 0.64, ry: 0.7, rz: 0.7, rp: -40 } },
  { t: 1, p: { ...DOWN, bsq: 0.24, msq: 0.24, hsq: 0.16, y: -0.6, lx: 0.7, ly: 1.3, rx: 0.3, ry: 1.7 }, e: 'in' } ] };
const throwingBack: Clip = { id: 'throwing.back', blend: 2, face: [[0, 'effort'], [0.8, 'grin']], keys: [
  { t: 0, p: hold0 },
  { t: 0.3, p: { lean: 6, crouch: 0.7, bsq: 0.14, twist: -10, lx: 0.8, ly: 0.9, lz: -0.14, rx: 0.8, ry: 0.84, rz: 0.2 }, e: 'io' },          // gets under him
  { t: 0.7, p: { lean: -40, crouch: 0.2, bx: 0.14, hx: -0.1, hnod: -30, twist: -10, lx: -0.1, ly: 2.0, lz: -0.14, lp: 120, rx: -0.14, ry: 1.94, rz: 0.2, rp: 120 }, e: 'in' },
  { t: 1, p: { lean: -62, crouch: 0.3, bx: 0.2, hx: -0.12, hnod: -40, twist: -10, lx: -0.9, ly: 1.2, lz: -0.14, lp: 190, rx: -0.94, ry: 1.14, rz: 0.2, rp: 190 }, e: 'out' } ] };   // bends over backwards like a bridge
const thrownBack: Clip = { id: 'thrown.back', blend: 1, face: [[0, 'shock'], [0.9, 'pain']], keys: [
  { t: 0, p: { lean: -8, crouch: 0, hnod: -16, lx: 0.5, ly: 1.5, lz: -0.6, lp: 100, rx: 0.2, ry: 1.44, rz: 0.7, rp: 110 } },
  { t: 0.3, p: { flip: 20, lean: 14, crouch: 0.3, hnod: 20, lx: 0.7, ly: 1.0, lz: -0.6, rx: 0.6, ry: 0.9, rz: 0.7 }, e: 'io' },
  { t: 0.7, p: { flip: 170, lean: -6, crouch: 0, hnod: -20, lx: 0.4, ly: 1.9, lz: -0.6, lp: 90, rx: 0.3, ry: 1.84, rz: 0.7, rp: 90 }, e: 'in' },           // upside down over the top
  { t: 0.999, p: { ...DOWN, flip: 272, bsq: 0.24, msq: 0.24, hsq: 0.16, y: -0.6, lx: 0.7, ly: 1.3, rx: 0.3, ry: 1.7 }, e: 'lin' },
  { t: 1, p: { ...DOWN, bsq: 0.24, msq: 0.24, hsq: 0.16, y: -0.6, lx: 0.7, ly: 1.3, rx: 0.3, ry: 1.7 }, e: 'hold' } ] };
const throwingCane: Clip = { id: 'throwing.cane', blend: 2, face: [[0, 'grin'], [0.8, 'angry']], keys: [
  { t: 0, p: { ...lback, twist: 60, lean: 24, crouch: 0.3, rx: 1.1, ry: 1.3, rz: 0, rp: 0 } },
  { t: 0.35, p: { twist: -30, lean: -14, crouch: 0.4, bx: 0.08, rx: 0.3, ry: 1.2, rz: 0.3, rp: 10, lx: 0.4, ly: 1.2, lz: 0.2 }, e: 'in' },      // yanks him in by the neck
  { t: 0.7, p: { twist: -50, lean: -22, crouch: 0.1, hx: -0.06, rx: -0.1, ry: 2.0, rz: 0.3, rp: 100, lx: -0.14, ly: 1.9, lz: 0.2, lp: 100 }, e: 'io' },
  { t: 1, p: { twist: 20, lean: 40, crouch: 0.6, hx: 0.1, hnod: 20, rx: 0.92, ry: 0.44, rz: 0.1, rp: -24, lx: 0.7, ly: 0.5, lz: 0.1, lp: -20 }, e: 'in' } ] };
const throwingNose: Clip = { id: 'throwing.nose', blend: 2, face: [[0, 'angry']], keys: [
  { t: 0, p: hold0 },
  { t: 0.45, p: { ...hold0, lean: -18, hx: -0.3, hnod: -30, bx: 0.08, lx: 0.8, rx: 0.8 }, e: 'io' },                 // rears his head back
  { t: 0.6, p: { ...hold0, lean: 30, hx: 0.3, hnod: 16, hsq: 0.1 }, e: 'in' },                                       // nose first
  { t: 0.75, p: { ...hold0, lean: -8, hx: -0.16, hnod: -14 }, e: 'out' },
  { t: 0.9, p: { ...hold0, lean: 34, hx: 0.34, hnod: 20, hsq: 0.12 }, e: 'in' },                                     // and once more
  { t: 1, p: { ...hold0, lean: 20, x: 0.06, lx: 1.1, rx: 1.1, ly: 1.3, ry: 1.2, hx: 0.1 }, e: 'out' } ] };
const throwingSack: Clip = { id: 'throwing.sack', blend: 2, face: [[0, 'grin'], [0.8, 'angry']], keys: [
  { t: 0, p: hold0 },
  { t: 0.3, p: { twist: 70, lean: -8, crouch: 0.3, hturn: -60, lx: 0.6, ly: 1.1, rx: -0.5, ry: 1.3, rz: 0.1, rp: 200 }, e: 'io' },       // one hand keeps him, the other gets the sack
  { t: 0.7, p: { twist: -60, lean: -22, crouch: 0.1, bx: 0.08, hx: -0.08, lx: 0.6, ly: 1.2, rx: -0.2, ry: 2.04, rz: 0.3, rp: 110 }, e: 'io' },
  { t: 1, p: { ...slam, lx: 0.6, ly: 0.9 }, e: 'in' } ] };

// ================= rage =================
const ballP = (flip: number): P => ({ flip, y: -0.26, crouch: 1, lean: 46, by: 0.3, bsq: 0.06, msq: 0.1, hnod: 50, hx: 0.06, hy: -0.1, lx: 0.42, ly: 0.74, lz: -0.2, lp: 0, rx: 0.38, ry: 0.68, rz: 0.3, rp: 10 });
const rage1: Clip = { id: 'u.rage1', face: [[0, 'angry'], [2.2, 'dizzy']], keys: [
  { t: 0, p: {} },
  { f: 5, p: { crouch: 1, lean: 30, bsq: 0.2, hnod: 30, lx: 0.4, ly: 0.6, rx: 0.3, ry: 0.56 } },
  { f: 9, p: ballP(0), e: 'in' },                                            // one snowball, one turn per hit
  { f: 14, p: ballP(360), e: 'lin' }, { f: 19, p: ballP(720), e: 'lin' }, { f: 24, p: ballP(1080), e: 'lin' }, { f: 29, p: ballP(1440), e: 'lin' },
  { f: 34, p: ballP(1800), e: 'lin' }, { f: 40, p: ballP(2160), e: 'lin' }, { f: 44, p: ballP(2440), e: 'lin' },
  { t: 2.3, p: { ...ballP(2520), y: -0.1, by: 0.1, crouch: 0.9, lean: 30 }, e: 'out' },
  { t: 2.301, p: { ...ballP(0), y: -0.1, by: 0.1, crouch: 0.9, lean: 30 }, e: 'hold' },
  { t: 2.6, p: { crouch: 0, bsq: -0.1, hy: 0.14, hnod: -10, roll: 6, lean: -8, lx: 0.5, ly: 1.4, lz: -0.6, rx: 0.1, ry: 1.3, rz: 0.75 } },      // unrolls, the head arrives last
  { t: 2.82, p: { lean: 8, roll: -5, htilt: 12, hx: 0.06, crouch: 0.3 } },
  { t: 3, p: {} } ] };
// Critical Mass: bowls a snowball along the floor, then a fist in the air
const bowlBack: P = { twist: -38, lean: 18, crouch: 0.62, bx: 0.06, hx: -0.04, hnod: 12, lx: 0.55, ly: 1.15, lz: -0.2, lp: 30, rx: -0.62, ry: 0.72, rz: 0.36, rp: -70 };
const rage2: Clip = { id: 'u.rage2', face: [[0, 'angry'], [1, 'effort'], [2.2, 'grin']], keys: [
  { t: 0, p: {} },
  { t: 0.35, p: { ...both(0.34, 0.92), lean: 22, crouch: 0.45, hnod: 24, msq: -0.08, lp: -30, rp: -30 } },     // grabs a big handful of himself
  { t: 0.75, p: bowlBack, e: 'out' },                                                                          // the backswing of a bowler
  { t: 1, p: { twist: 34, lean: 40, crouch: 0.8, x: 0.12, bx: -0.08, hx: 0.1, hnod: 4, lx: -0.35, ly: 1.25, lz: -0.3, lp: 40, rx: 0.95, ry: 0.32, rz: 0.12, rp: 30 }, e: 'in' },
  { t: 1.6, p: { twist: 40, lean: 30, crouch: 0.6, x: 0.12, hx: 0.08, hnod: -4, lx: -0.4, ly: 1.3, lz: -0.3, lp: 40, rx: 1.0, ry: 0.95, rz: 0.1, rp: 60 }, e: 'out' },
  { t: 2.3, p: { twist: 10, lean: -6, crouch: 0.15, hnod: -14, lx: 0.2, ly: 1.0, lz: -0.3, rx: 0.25, ry: 1.95, rz: 0.2, rp: 170 }, e: 'back' },     // yes!
  { t: 2.7, p: { twist: 10, lean: -4, crouch: 0.1, hnod: -10, lx: 0.2, ly: 1.0, lz: -0.3, rx: 0.22, ry: 1.85, rz: 0.2, rp: 170 } },
  { t: 3, p: {} } ] };
const rageHit: P = { ...lback, twist: 84, lean: 35, crouch: 0.25, x: 0.2, bx: -0.12, mx: 0.06, hx: 0.14, hnod: -6, rx: 1.16, ry: 1.3, rz: 0.02, rp: 0, lx: -0.5, ly: 1.2 };
const rage3: Clip = { id: 'u.rage3', face: 'angry', keys: [
  { t: 0, p: {} },
  { t: 0.6, p: { twist: -104, lean: -25, crouch: 0.55, bx: 0.13, hx: -0.14, hnod: -6, bsq: 0.1, lx: 0.66, ly: 1.3, lz: -0.1, lp: 10, rx: -0.62, ry: 1.52, rz: 0.4, rp: 160 }, e: 'out' },
  { t: 0.9, p: { twist: -112, lean: -29, crouch: 0.6, bx: 0.15, hx: -0.16, hnod: -6, bsq: 0.12, roll: -2, lx: 0.68, ly: 1.3, lz: -0.1, lp: 10, rx: -0.68, ry: 1.5, rz: 0.4, rp: 166 } },
  { t: 1, p: rageHit, e: 'in' },                                              // everything he has, in one line
  { t: 2.6, p: { ...rageHit, lean: 37, rx: 1.18 } },
  { t: 3, p: {} } ] };

// ================= taunt: 84 frames, no phases, so exact frames =================
const off = (hx: number, hy: number, turn: number, o: P = {}): P => ({ lean: -2, crouch: 0.2, twist: -50, hx, hy, hturn: turn, hnod: 0, lx: hx + 0.06, ly: 1.24 + hy, lz: -0.22, lp: 90, rx: hx, ry: 1.56 + hy, rz: 0.24, rp: 90, ...o });
const taunt: Clip = { id: 'u.taunt', face: [[0, 'neutral'], [2.2, 'grin'], [2.56, 'smug'], [2.74, 'neutral'], [2.84, 'shock'], [2.94, 'neutral']], keys: [
  { t: 0, p: {} },
  { f: 8, p: { lean: 0, crouch: 0.2, twist: -50, lx: 0.2, ly: 1.5, lz: -0.3, lp: 90, rx: 0.02, ry: 1.5, rz: 0.32, rp: 90 } },       // both hands to the head
  { f: 11, p: { lean: 0, crouch: 0.26, twist: -50, hy: -0.03, hsq: 0.1, lx: 0.2, ly: 1.47, lz: -0.3, lp: 90, rx: 0.02, ry: 1.47, rz: 0.32, rp: 90 } },
  { f: 17, p: off(0.42, -0.26, 80), e: 'back' },                              // pop: takes it off and holds it out
  { f: 23, p: off(0.42, -0.26, 60, { rx: 0.32, ry: 1.3 }) }, { f: 28, p: off(0.42, -0.24, 110, { rx: 0.54, ry: 1.32, htilt: 10 }) },    // polishes it
  { f: 33, p: off(0.42, -0.26, 60, { rx: 0.3, ry: 1.28 }) }, { f: 38, p: off(0.42, -0.24, 120, { rx: 0.54, ry: 1.3, htilt: -10 }) },
  { f: 44, p: off(0.48, -0.12, 90, { rx: 0.2, ry: 1.0, rz: 0.4, lean: -6 }) },                                                       // admires the shine
  { f: 52, p: { lean: 0, crouch: 0.3, twist: -50, hy: -0.04, hsq: 0.12, hturn: 202, lx: 0.2, ly: 1.46, lz: -0.3, lp: 90, rx: 0.02, ry: 1.46, rz: 0.32, rp: 90 }, e: 'in' },   // back on. The wrong way round.
  { f: 57, p: { lean: -5, crouch: 0, twist: -40, hturn: 202, ...hip, rx: 0.1, ry: 0.94, rz: 0.52, rp: 60 } },                        // stands there, very pleased
  { f: 65, p: { lean: -6, crouch: 0, twist: -40, hturn: 202, ...hip, rx: 0.1, ry: 0.94, rz: 0.52, rp: 60 } },
  { f: 69, p: { lean: 0, crouch: 0.2, twist: -50, hturn: 202, lx: 0.2, ly: 1.5, lz: -0.3, lp: 90, rx: 0.02, ry: 1.5, rz: 0.32, rp: 90 } },
  { f: 75, p: { lean: 0, crouch: 0.2, twist: -50, hturn: 22, hsq: -0.06, lx: 0.2, ly: 1.5, lz: -0.3, lp: 90, rx: 0.02, ry: 1.5, rz: 0.32, rp: 90 }, e: 'back' },             // turns it round
  { f: 84, p: {} } ] };

// ================= win poses (loops) =================
const flexF: P = { twist: -88, hturn: 70, lean: -4, crouch: 0, lx: 0.56, ly: 1.62, lz: -0.05, lp: 150, rx: -0.56, ry: 1.62, rz: 0.1, rp: 30 };
const flexS: P = { twist: -20, lean: 10, crouch: 0.3, hturn: 50, lx: 0.5, ly: 1.36, lz: -0.2, lp: 120, rx: 0.4, ry: 1.0, rz: 0.4, rp: 120 };
const win0: Clip = { id: 'win.0', loop: true, len: 110, face: [[0, 'smug'], [0.5, 'grin']], keys: [
  { t: 0, p: flexF },
  { t: 0.08, p: { ...flexF, crouch: 0.2, msq: 0.14, ly: 1.56, ry: 1.56 } }, { t: 0.16, p: { ...flexF, msq: -0.1, ly: 1.7, ry: 1.7 }, e: 'back' },     // pump
  { t: 0.26, p: { ...flexF, crouch: 0.2, msq: 0.14, ly: 1.56, ry: 1.56 } }, { t: 0.34, p: { ...flexF, msq: -0.1, ly: 1.72, ry: 1.72, hnod: -8 }, e: 'back' },
  { t: 0.46, p: { ...flexF, msq: -0.1, ly: 1.72, ry: 1.72, hnod: -8 } },
  { t: 0.56, p: flexS, e: 'back' },                                           // side chest
  { t: 0.7, p: { ...flexS, msq: 0.14, crouch: 0.4 } },
  { t: 0.78, p: { ...flexS, hturn: 10, hnod: 14, hx: 0.08, hy: -0.03, htilt: -14 } },                 // kisses the twig
  { t: 0.88, p: { ...flexS, hturn: 60, hnod: -6 } },
  ] };
const jug = (hy: number, hx: number, nod: number, l: number, r: number): P => ({ twist: -70, lean: -4, crouch: 0.2, hturn: 60, hx, hy, hnod: nod, lx: 0.44, ly: l, lz: -0.3, lp: 90, rx: -0.1, ry: r, rz: 0.4, rp: 90 });
const win1: Clip = { id: 'win.1', loop: true, len: 84, face: 'grin', keys: [       // juggles his own head
  { t: 0, p: jug(0, 0, 0, 1.2, 1.2) },
  { t: 0.06, p: { ...jug(-0.06, 0.1, 0, 1.36, 1.1), crouch: 0.4 } },
  { t: 0.28, p: jug(0.8, 0.2, 200, 1.7, 1.1), e: 'out' },
  { t: 0.5, p: { ...jug(-0.12, -0.12, 360, 1.1, 1.38), crouch: 0.4 }, e: 'in' },         // caught by the other hand
  { t: 0.501, p: { ...jug(-0.12, -0.12, 0, 1.1, 1.38), crouch: 0.4 }, e: 'hold' },
  { t: 0.56, p: { ...jug(-0.16, -0.12, 0, 1.1, 1.3), crouch: 0.5 } },
  { t: 0.78, p: jug(0.9, 0.04, -200, 1.1, 1.72), e: 'out' },
  { t: 0.999, p: jug(0, 0, -360, 1.2, 1.2), e: 'in' },
  { t: 1, p: jug(0, 0, 0, 1.2, 1.2), e: 'hold' } ] };
const gtr: P = { twist: -60, lean: -17, crouch: 0.35, bx: 0.08, hturn: 50, lx: 0.56, ly: 1.4, lz: 0.2, lp: 60, rx: 0.14, ry: 0.92, rz: 0.46, rp: 36 };
const win2: Clip = { id: 'win.2', loop: true, len: 96, face: 'effort', keys: [     // air guitar on the weapon
  { t: 0, p: { ...gtr, hnod: -16 } },
  { t: 0.06, p: { ...gtr, ry: 0.8, rp: 30, hnod: 18, crouch: 0.45 }, e: 'in' }, { t: 0.12, p: { ...gtr, hnod: -14 } },
  { t: 0.18, p: { ...gtr, ry: 0.8, rp: 30, hnod: 18, crouch: 0.45 }, e: 'in' }, { t: 0.25, p: { ...gtr, hnod: -14, lx: 0.44, ly: 1.3 } },
  { t: 0.31, p: { ...gtr, ry: 0.8, rp: 30, hnod: 18, crouch: 0.45, lx: 0.44, ly: 1.3 }, e: 'in' }, { t: 0.38, p: { ...gtr, hnod: -14 } },
  { t: 0.44, p: { ...gtr, ry: 0.8, rp: 30, hnod: 20, crouch: 0.5 }, e: 'in' },
  { t: 0.56, p: { ...gtr, lean: -34, crouch: 0.6, bx: 0.16, hnod: -34, lx: 0.64, ly: 1.56, lp: 76, ry: 1.0, rp: 54 }, e: 'out' },       // the solo: bends over backwards
  { t: 0.62, p: { ...gtr, lean: -36, crouch: 0.6, bx: 0.16, hnod: -30, roll: 2, lx: 0.56, ly: 1.5, lp: 76, ry: 0.94, rp: 54 } },
  { t: 0.68, p: { ...gtr, lean: -34, crouch: 0.6, bx: 0.16, hnod: -36, roll: -2, lx: 0.66, ly: 1.58, lp: 76, ry: 1.02, rp: 54 } },
  { t: 0.74, p: { ...gtr, lean: -36, crouch: 0.6, bx: 0.16, hnod: -30, roll: 2, lx: 0.56, ly: 1.5, lp: 76, ry: 0.94, rp: 54 } },
  { t: 0.86, p: { ...gtr, lean: -6, crouch: 0.1, rx: 0.5, ry: 1.9, rz: 0.4, rp: 90, lx: 0.3, ly: 1.2, hnod: -20 }, e: 'back' },           // windmill arm up
  ] };
const bowP: P = { lean: 74, crouch: 0.2, twist: -40, hnod: 20, lx: 0.5, ly: 0.7, lz: -0.6, lp: -20, rx: 0.3, ry: 0.66, rz: 0.7, rp: 200 };
const win3: Clip = { id: 'win.3', loop: true, len: 132, face: [[0, 'smug'], [0.3, 'shock'], [0.6, 'sad'], [0.8, 'neutral']], keys: [    // a bow; the head does not stay on
  { t: 0, p: { lean: -6, crouch: 0, twist: -40, hnod: -8, lx: 0.4, ly: 1.3, lz: -0.7, lp: 60, rx: 0.1, ry: 1.2, rz: 0.8, rp: 60 } },
  { t: 0.16, p: bowP, e: 'io' },
  { t: 0.26, p: { ...bowP, hx: 0.1, hnod: 40 } },
  { t: 0.3, p: { ...bowP, hx: 0.3, hy: 0.0, hnod: 90 }, e: 'in' },                         // it slides off
  { t: 0.36, p: { ...bowP, lean: 70, hx: 0.5, hy: -0.2, hnod: 200, lx: 0.9, ly: 0.5, lz: -0.2, lp: 0, rx: 0.9, ry: 0.44, rz: 0.24, rp: 0 }, e: 'in' },      // caught, just
  { t: 0.42, p: { ...bowP, lean: 76, hx: 0.5, hy: -0.3, hnod: 200, lx: 0.9, ly: 0.36, lz: -0.2, lp: 0, rx: 0.9, ry: 0.3, rz: 0.24, rp: 0 }, e: 'out' },
  { t: 0.56, p: { lean: 10, crouch: 0.2, twist: -40, hx: 0.4, hy: -0.4, hnod: 360, hturn: 80, lx: 0.44, ly: 1.02, lz: -0.2, lp: 0, rx: 0.4, ry: 0.96, rz: 0.24, rp: 0 }, e: 'io' },    // stands up holding it, looks at it
  { t: 0.561, p: { lean: 10, crouch: 0.2, twist: -40, hx: 0.4, hy: -0.4, hnod: 0, hturn: 80, lx: 0.44, ly: 1.02, lz: -0.2, lp: 0, rx: 0.4, ry: 0.96, rz: 0.24, rp: 0 }, e: 'hold' },
  { t: 0.68, p: { lean: 8, crouch: 0.2, twist: -40, hx: 0.4, hy: -0.4, hturn: 140, lx: 0.44, ly: 1.02, lz: -0.2, lp: 0, rx: 0.4, ry: 0.96, rz: 0.24, rp: 0 } },      // looks round: did anyone see?
  { t: 0.78, p: { lean: 0, crouch: 0.3, twist: -40, hy: -0.04, hsq: 0.12, lx: 0.2, ly: 1.46, lz: -0.3, lp: 90, rx: 0.02, ry: 1.46, rz: 0.32, rp: 90 }, e: 'in' },
  { t: 0.88, p: { lean: -6, crouch: 0, twist: -40, hnod: -8, lx: 0.4, ly: 1.3, lz: -0.7, lp: 60, rx: 0.1, ry: 1.2, rz: 0.8, rp: 60 } },
  ] };
const spr = (spin: number): P => ({ spin, twist: -80, lean: -6, crouch: 0.3, hturn: 60, lx: -0.1, ly: 1.62, lz: -0.2, lp: 200, rx: 0.9, ry: 1.3, rz: 0.2, rp: 0 });
const win4: Clip = { id: 'win.4', loop: true, len: 96, face: 'grin', keys: [       // sprinkler
  { t: 0, p: spr(-50) },
  ...[-30, -10, 10, 30, 50, 70].map((s, i): Key => ({ t: 0.1 + i * 0.1, p: { ...spr(s), crouch: i % 2 ? 0.3 : 0.4, by: i % 2 ? 0 : 0.02 }, e: 'back' })),
  { t: 0.72, p: spr(70) },
  { t: 0.92, p: { ...spr(-56), roll: 4 }, e: 'io' },                           // sweeps back
  ] };
// lies on his side like on a fur in front of the fireplace, head on one hand, and beckons with the weapon
const lounge: P = { flip: 80, y: -0.5, twist: -90, lean: 0, crouch: 0, hturn: 88, htilt: 44, hx: 0.06, hy: 0.02, lx: 0.3, ly: 1.46, lz: 0.02, lp: 90, rx: -0.34, ry: 0.62, rz: 0.2, rp: -90, rw: 20 };
const win5: Clip = { id: 'win.5', loop: true, len: 120, face: [[0, 'smug'], [0.45, 'grin'], [0.85, 'smug']], keys: [
  { t: 0, p: lounge }, { t: 0.18, p: { ...lounge, bx: 0.05, mx: -0.04, htilt: 52 }, e: 'io' }, { t: 0.34, p: { ...lounge, bx: -0.03, mx: 0.03 }, e: 'io' },
  { t: 0.5, p: { ...lounge, rx: -0.6, ry: 1.0, rz: 0.4, rp: 150, hnod: -8 }, e: 'io' }, { t: 0.6, p: { ...lounge, rx: -0.52, ry: 1.16, rz: 0.4, rp: 60, hnod: 6 }, e: 'io' },
  { t: 0.7, p: { ...lounge, rx: -0.6, ry: 1.0, rz: 0.4, rp: 150, hnod: -8 }, e: 'io' }, { t: 0.8, p: { ...lounge, rx: -0.52, ry: 1.16, rz: 0.4, rp: 60, hnod: 6 }, e: 'io' }, { t: 1, p: lounge, e: 'io' } ] };

// ================= intros (loops) =================
const cup: P = { lean: 18, crouch: 0.4, twist: -30, hnod: 16, lx: 0.5, ly: 1.1, lz: -0.2, lp: 90, rx: 0.3, ry: 0.84, rz: 0.4, rp: -40 };
const shiver = (p: P, t0: number, t1: number, n: number, a = 1): Key[] => Array.from({ length: n }, (_, i): Key => ({ t: t0 + ((t1 - t0) * i) / n, e: 'lin',
  p: { ...p, x: (i % 2 ? 0.012 : -0.012) * a, roll: (i % 2 ? 1.6 : -1.6) * a, hy: (i % 3 - 1) * 0.015 * a, ly: p.ly! + (i % 2 ? 0.03 : -0.02) * a, hz: (i % 2 ? 0.02 : -0.02) * a } }));
const paul: Clip = { id: 'intro.paul', loop: true, len: 120, face: [[0, 'sad'], [0.5, 'neutral'], [0.7, 'shock']], keys: [
  ...shiver(cup, 0, 0.42, 14),
  { t: 0.5, p: { ...cup, lean: 8, hnod: 24, lx: 0.4, ly: 1.44, lp: 60 }, e: 'io' },              // a sip
  { t: 0.62, p: { ...cup, lean: 4, hnod: -6, lx: 0.4, ly: 1.5, lp: 30 } },
  ...shiver(cup, 0.7, 1, 12, 1.8),                                                               // it does not help
  ] };
const sloppy: Clip = { id: 'intro.sloppy', loop: true, len: 96, face: [[0, 'neutral'], [0.3, 'ko'], [0.45, 'grin'], [0.6, 'shock'], [0.8, 'neutral']], keys: [
  { t: 0, p: {} },
  { t: 0.12, p: { twist: -88, hturn: 70, crouch: 0, lx: 0.82, ly: 1.16, lz: 0, lp: 0, rx: -0.82, ry: 1.16, rz: 0.1, rp: 180 }, e: 'hold' },     // T-pose
  { t: 0.22, p: { twist: -88, hturn: 70, crouch: 0, x: 0.06, lx: 0.82, ly: 1.16, lz: 0, lp: 0, rx: -0.82, ry: 1.16, rz: 0.1, rp: 180 }, e: 'hold' },
  { t: 0.3, p: { ...DOWN, y: -0.3 }, e: 'hold' },                                                // lying down, in mid-air
  { t: 0.38, p: { hx: 0.3, hy: 0.2, hnod: 90, spin: 180 }, e: 'hold' },
  { t: 0.45, p: { crouch: 1, lean: -30, lx: 0.3, ly: 1.9, rx: 0.2, ry: 1.9, y: 0.1 }, e: 'hold' },
  { t: 0.52, p: { flip: 180, y: 0.0, lean: 0 }, e: 'hold' },                                      // upside down
  { t: 0.6, p: { spin: 90, bx: 0.3, mx: -0.3, hx: 0.6, lx: 0.9, ly: 0.4, rx: -0.8, ry: 1.8 }, e: 'hold' },
  { t: 0.66, p: { hturn: 202, lean: 30, bsq: -0.4, msq: 0.3 }, e: 'hold' },
  { t: 0.72, p: {}, e: 'hold' },                                                                 // and suddenly completely normal
  { t: 0.9, p: { hturn: 30 } },
  { t: 0.93, p: { x: 0.05, roll: 8 }, e: 'hold' }, { t: 0.96, p: {}, e: 'hold' },
  ] };
const tug: P = { lean: 34, crouch: 0.5, hnod: 26, twist: -30, lx: 0.42, ly: 0.56, lz: -0.3, lp: -60, rx: 0.36, ry: 0.5, rz: 0.4, rp: -60 };
const pull = (k: number): P => ({ ...tug, lean: 20 - k * 20, crouch: 0, bsq: -0.1 * k, my: 0.1 * k, msq: -0.14 * k, hy: 0.08 * k, hnod: -10 * k, ly: 0.56 + 0.2 * k, ry: 0.5 + 0.2 * k });
const klaus: Clip = { id: 'intro.klaus', loop: true, len: 130, face: [[0, 'neutral'], [0.15, 'effort'], [0.8, 'sad']], keys: [
  { t: 0, p: { hnod: 20, lean: 12 } },
  { t: 0.14, p: tug, e: 'io' },                                                                  // gets a grip on his glued-down lower ball
  { t: 0.24, p: pull(1), e: 'out' }, { t: 0.3, p: { ...tug, bsq: 0.1 }, e: 'in' },               // pulls. It stays.
  { t: 0.42, p: pull(1.6), e: 'out' }, { t: 0.46, p: { ...pull(1.7), roll: 2 } }, { t: 0.5, p: { ...pull(1.7), roll: -2 } }, { t: 0.54, p: { ...pull(1.8), roll: 2 } },
  { t: 0.6, p: { ...tug, bsq: 0.16, msq: 0.14, hy: -0.04 }, e: 'in' },                           // snaps back together
  { t: 0.74, p: { lean: 4, hnod: 16, crouch: 0.2, lx: 0.3, ly: 0.9, lz: -0.5, lp: -60, rx: 0.1, ry: 0.84, rz: 0.6, rp: -60 } },
  { t: 0.84, p: { lean: -2, hnod: 4, crouch: 0, lx: 0.4, ly: 1.3, lz: -0.7, lp: 20, rx: 0.1, ry: 1.24, rz: 0.8, rp: 20, hy: 0.03 } },      // shrugs
  { t: 0.92, p: { hnod: 14, lean: 10 } },
  ] };
const wag = (ry: number, rp: number, tilt: number): P => ({ ...hip, lean: 12, twist: -10, crouch: 0.1, hnod: -6, htilt: tilt, hx: 0.04, rx: 0.9, ry, rz: 0.2, rp });
const karen: Clip = { id: 'intro.karen', loop: true, len: 110, face: 'angry', keys: [
  { t: 0, p: wag(1.3, 0, 0) },
  { t: 0.07, p: wag(1.4, 24, 8), e: 'in' }, { t: 0.14, p: wag(1.24, -8, -6), e: 'in' }, { t: 0.21, p: wag(1.4, 24, 8), e: 'in' }, { t: 0.28, p: wag(1.24, -8, -6), e: 'in' },    // the finger
  { t: 0.36, p: wag(1.3, 0, 0) },
  { t: 0.48, p: { ...hip, lean: -8, crouch: 0, hnod: -16, hturn: 70, htilt: -10, rx: 0.3, ry: 1.0, rz: 0.2, rp: 150 }, e: 'back' },       // looks for the manager
  { t: 0.66, p: { ...hip, lean: -9, crouch: 0, hnod: -18, hturn: -30, htilt: 10, rx: 0.3, ry: 1.0, rz: 0.2, rp: 150 }, e: 'io' },
  { t: 0.8, p: { lean: -4, crouch: 0, hnod: -10, lx: 0.34, ly: 1.06, lz: 0.1, lp: 150, rx: 0.34, ry: 1.0, rz: 0.1, rp: 30 } },            // arms crossed, taps
  { t: 0.86, p: { lean: -4, crouch: 0.1, hnod: -10, bsq: 0.06, lx: 0.34, ly: 1.06, lz: 0.1, lp: 150, rx: 0.34, ry: 1.0, rz: 0.1, rp: 30 } },
  { t: 0.92, p: { lean: -4, crouch: 0, hnod: -10, lx: 0.34, ly: 1.06, lz: 0.1, lp: 150, rx: 0.34, ry: 1.0, rz: 0.1, rp: 30 } },
  ] };
const chad: Clip = { id: 'intro.chad', loop: true, len: 120, face: [[0, 'smug'], [0.7, 'grin']], keys: [
  { t: 0, p: flexS },
  { t: 0.1, p: { ...flexS, msq: 0.16, crouch: 0.42, ly: 1.42 } }, { t: 0.2, p: { ...flexS, msq: -0.1, crouch: 0.2 }, e: 'back' },
  { t: 0.32, p: { ...flexF, ly: 1.2, ry: 1.2, crouch: 0.3 } },
  { t: 0.42, p: { ...flexF, msq: -0.14, bsq: -0.06, hnod: -10 }, e: 'back' },                      // front double biceps
  { t: 0.6, p: { ...flexF, msq: -0.16, bsq: -0.06, hnod: -12, ly: 1.66, ry: 1.66 } },
  { t: 0.7, p: { ...flexF, twist: -70, hturn: 110, hnod: 10, hx: -0.06, htilt: 16 }, e: 'io' },    // kisses the right one
  { t: 0.8, p: { ...flexF, hturn: 70, hnod: -8 } },
  { t: 0.9, p: { twist: -88, hturn: 70, lean: 20, crouch: 0.4, lx: 0.3, ly: 0.9, lz: 0.1, lp: 120, rx: -0.3, ry: 0.9, rz: 0.2, rp: 60, msq: 0.16 }, e: 'io' },   // most muscular
  ] };
const phone: P = { lean: 12, crouch: 0.2, twist: -40, hnod: 24, lx: 0.36, ly: 1.36, lz: -0.1, lp: 80, rx: 0.2, ry: 0.84, rz: 0.5, rp: -40 };
const harry: Clip = { id: 'intro.harry', loop: true, len: 150, face: [[0, 'neutral'], [0.3, 'sad'], [0.62, 'neutral'], [0.72, 'grin']], keys: [
  { t: 0, p: phone },
  { t: 0.1, p: { ...phone, hnod: 28, lx: 0.34 } }, { t: 0.2, p: { ...phone, hnod: 26, hx: 0.04, lean: 16 } },                  // scrolls, leans in
  { t: 0.3, p: { lean: -16, crouch: 0, hnod: -40, hx: -0.06, twist: -40, lx: 0.4, ly: 0.8, lz: -0.3, lp: -70, rx: 0.2, ry: 0.7, rz: 0.5, rp: -70 }, e: 'io' },   // not again
  { t: 0.44, p: { lean: -18, crouch: 0.1, hnod: -44, hx: -0.06, htilt: 10, twist: -40, lx: 0.4, ly: 0.76, lz: -0.3, lp: -70, rx: 0.2, ry: 0.66, rz: 0.5, rp: -70 } },
  { t: 0.54, p: { ...phone, lean: 20, hnod: 34, crouch: 0.4 }, e: 'io' },                                                       // looks again
  { t: 0.66, p: { ...phone, lean: 22, hnod: 34, crouch: 0.45, hx: 0.05 } },
  { t: 0.72, p: { y: 0.12, lean: -6, crouch: 0, bsq: -0.14, hnod: -20, lx: 0.4, ly: 1.9, lz: -0.5, lp: 90, rx: 0.1, ry: 1.84, rz: 0.7, rp: 90 }, e: 'in' },      // YES
  { t: 0.78, p: { lean: 4, crouch: 0.6, bsq: 0.16, hnod: 0, lx: 0.4, ly: 1.5, lz: -0.5, lp: 90, rx: 0.1, ry: 1.44, rz: 0.7, rp: 90 }, e: 'in' },
  { t: 0.84, p: { y: 0.1, lean: -6, crouch: 0, bsq: -0.12, hnod: -20, lx: 0.4, ly: 1.94, lz: -0.5, lp: 90, rx: 0.1, ry: 1.9, rz: 0.7, rp: 90 }, e: 'out' },
  { t: 0.92, p: { lean: 6, crouch: 0.4, bsq: 0.1, lx: 0.4, ly: 1.4, rx: 0.2, ry: 1.0 }, e: 'in' },
  ] };
const desk: P = { lean: 14, crouch: 0.3, twist: -30, hnod: 22, lx: 0.56, ly: 0.92, lz: -0.14, lp: 0 };
const stampU: P = { ...desk, rx: 0.4, ry: 1.46, rz: 0.2, rp: -90 }, stampD: P = { ...desk, lean: 18, bsq: 0.08, hy: -0.02, rx: 0.52, ry: 0.98, rz: 0.1, rp: -90 };
const bernd: Clip = { id: 'intro.bernd', loop: true, len: 108, face: 'neutral', keys: [
  { t: 0, p: stampU },
  { t: 0.08, p: stampD, e: 'in' }, { t: 0.16, p: stampU, e: 'out' }, { t: 0.24, p: stampD, e: 'in' }, { t: 0.32, p: stampU, e: 'out' }, { t: 0.4, p: stampD, e: 'in' },    // stamp, stamp, stamp
  { t: 0.5, p: { ...stampU, ry: 1.2 } },
  { t: 0.6, p: { ...stampU, ry: 1.2, lx: 0.9, lz: -0.4, lean: 20 }, e: 'io' },                       // pushes the paper away
  { t: 0.7, p: { ...stampU, ry: 1.2, lx: 0.3, lz: -0.3, lean: 10 }, e: 'io' },                       // takes the next one
  { t: 0.8, p: { ...stampU, ry: 1.1, hnod: 30, lean: 16 } },                                         // reads it. Sighs.
  { t: 0.9, p: { ...stampU, ry: 1.2, hnod: 14, lean: 10, msq: 0.1, hy: -0.02 } },
  ] };
const selfie = (tilt: number, o: P = {}): P => ({ lean: -12, crouch: 0.1, twist: -60, hturn: 30, hnod: -10, htilt: tilt, lx: 0.84, ly: 1.74, lz: -0.2, lp: 200, rx: 0.1, ry: 0.94, rz: 0.5, rp: -30, ...o });
const frostine: Clip = { id: 'intro.frostine', loop: true, len: 126, face: [[0, 'smug'], [0.34, 'grin'], [0.66, 'shock'], [0.8, 'smug']], keys: [
  { t: 0, p: selfie(14) },
  { t: 0.24, p: selfie(16, { lx: 0.86 }) },
  { t: 0.34, p: selfie(-14, { rx: 0.2, ry: 1.56, rz: 0.4, rp: 90, lean: -6, crouch: 0.3 }), e: 'back' },                 // peace sign
  { t: 0.56, p: selfie(-16, { rx: 0.2, ry: 1.58, rz: 0.4, rp: 90, lean: -6, crouch: 0.3 }) },
  { t: 0.66, p: selfie(0, { lean: -20, hnod: -24, hsq: -0.1, rx: 0.3, ry: 1.3, rz: 0.3, rp: 60, bx: 0.08 }), e: 'back' },    // the surprised one
  { t: 0.8, p: selfie(0, { lean: -20, hnod: -24, hsq: -0.1, rx: 0.3, ry: 1.3, rz: 0.3, rp: 60, bx: 0.08 }) },
  { t: 0.9, p: { lean: 12, hnod: 26, crouch: 0.2, lx: 0.4, ly: 1.3, lz: -0.1, lp: 80, rx: 0.36, ry: 1.2, rz: 0.2, rp: 100 }, e: 'io' },      // checks the result
  ] };
const bell = (lx: number): P => ({ lean: 10, twist: -70, crouch: 0.1, lx, ly: 1.3, lz: -0.1, lp: 0, rx: 0.1, ry: 0.9, rz: 0.5, rp: -30 });
const watch: P = { lean: 8, crouch: 0.2, hnod: 26, twist: -40, lx: 0.4, ly: 1.3, lz: 0.0, lp: 0, lw: 80, rx: 0.1, ry: 0.9, rz: 0.5, rp: -30 };
const dennis: Clip = { id: 'intro.dennis', loop: true, len: 150, face: [[0, 'neutral'], [0.45, 'angry'], [0.7, 'effort'], [0.86, 'smug']], keys: [
  { t: 0, p: bell(0.6) },
  { t: 0.05, p: bell(0.92), e: 'in' }, { t: 0.1, p: bell(0.7) }, { t: 0.15, p: bell(0.92), e: 'in' }, { t: 0.2, p: bell(0.7) },      // rings twice
  { t: 0.28, p: watch, e: 'io' },                                                                 // 0.3 seconds: nobody home
  { t: 0.36, p: { ...watch, bsq: 0.08 } }, { t: 0.4, p: { ...watch, bsq: -0.04, by: 0.02 } }, { t: 0.44, p: { ...watch, bsq: 0.08 } }, { t: 0.48, p: { ...watch, bsq: -0.04, by: 0.02 } },
  { t: 0.56, p: { ...watch, hnod: -4, hturn: 60 } },
  { t: 0.7, p: { twist: -90, lean: -16, crouch: 0.4, bx: 0.08, lx: 0.6, ly: 1.2, lp: 20, rx: -0.5, ry: 1.56, rz: 0.4, rp: 120 }, e: 'io' },     // winds up
  { t: 0.76, p: { twist: 60, lean: 24, crouch: 0.2, hx: 0.08, lx: -0.3, ly: 1.0, lz: -0.5, lp: 150, rx: 1.0, ry: 1.5, rz: 0.04, rp: 20 }, e: 'in' },   // parcel delivered
  { t: 0.84, p: { twist: 90, lean: 26, crouch: 0.3, lx: -0.3, ly: 1.0, lz: -0.5, lp: 150, rx: 0.5, ry: 0.8, rz: -0.3, rp: -40 }, e: 'out' },
  { t: 0.92, p: { lean: -4, hnod: -8, lx: 0.3, ly: 1.0, lz: -0.3, lp: 60, rx: 0.3, ry: 0.96, rz: 0.3, rp: 60 } },                             // dusts off his hands
  ] };
const om = (y: number, spin: number): P => ({ y, spin, crouch: 0.85, lean: -2, twist: -70, hturn: 60, hnod: 8, bsq: 0.06, lx: 0.5, ly: 0.86, lz: -0.56, lp: 90, rx: -0.3, ry: 0.86, rz: 0.66, rp: 90 });
const nils: Clip = { id: 'intro.nils', loop: true, len: 144, face: 'neutral', keys: [
  { t: 0, p: om(0.25, -8) }, { t: 0.25, p: { ...om(0.3, 0), msq: -0.06, hy: 0.02 }, e: 'io' }, { t: 0.5, p: om(0.25, 8), e: 'io' },
  { t: 0.75, p: { ...om(0.2, 0), msq: 0.06, hy: -0.02 }, e: 'io' }, { t: 1, p: om(0.25, -8), e: 'io' } ] };
const shoulder: P = { lean: -4, crouch: 0.05, twist: -40, lx: 0.3, ly: 0.92, lz: -0.4, lp: -40, rx: -0.14, ry: 1.46, rz: 0.4, rp: 162 };
const intro0: Clip = { id: 'intro.0', loop: true, len: 126, face: [[0, 'neutral'], [0.7, 'angry']], keys: [
  { t: 0, p: shoulder },
  { t: 0.14, p: { ...shoulder, htilt: 14, hnod: 4 }, e: 'io' },
  { t: 0.2, p: { ...shoulder, htilt: 34, hz: 0.05, hy: -0.02, hsq: 0.08 }, e: 'in' },             // crack
  { t: 0.3, p: { ...shoulder, htilt: 6 } },
  { t: 0.4, p: { ...shoulder, htilt: -14, hnod: 4 }, e: 'io' },
  { t: 0.46, p: { ...shoulder, htilt: -34, hz: -0.05, hy: -0.02, hsq: 0.08 }, e: 'in' },          // crack
  { t: 0.56, p: { ...shoulder, htilt: 0, hnod: -6 } },
  { t: 0.66, p: { ...shoulder, twist: -20, ry: 1.56, rp: 150, msq: -0.08, lean: -8 } },            // rolls the shoulder
  { t: 0.76, p: { twist: -50, lean: 10, crouch: 0.3, rx: 0.5, ry: 1.2, rz: 0.3, rp: 20, lx: 0.56, ly: 1.1, lz: 0.1, lp: 60 }, e: 'in' },     // weapon comes down into the other hand: ready
  { t: 0.9, p: { twist: -44, lean: 9, crouch: 0.25, rx: 0.46, ry: 1.16, rz: 0.3, rp: 26, lx: 0.56, ly: 1.1, lz: 0.1, lp: 60 } },
  ] };
const cine: Clip = { id: 'cine', keys: [{ t: 0, p: { lean: 2, twist: -30, crouch: 0, hturn: 20, hnod: 0, lx: 0.36, ly: 0.9, lz: -0.4, lp: -30, rx: 0.1, ry: 0.86, rz: 0.52, rp: 30 } }] };

export default [
  snowball, impact, reversal, uthrow, throwingFwd, thrownFwd, throwingBack, thrownBack, throwingCane, throwingNose, throwingSack,
  rage1, rage2, rage3, taunt, win0, win1, win2, win3, win4, win5,
  paul, sloppy, klaus, karen, chad, harry, bernd, frostine, dennis, nils, intro0, cine,
] satisfies Clip[];
