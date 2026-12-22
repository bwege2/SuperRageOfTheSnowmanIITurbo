// Checks of the control schemes (src/game/schemes.ts). Called by tools/test.ts.
import { arena, D, IN } from './lab.ts';
import { RAGE_MAX } from '../src/sim/consts.ts';
import { kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, KitId, Slot, World } from '../src/sim/types.ts';
import { cloneWorld, hashWorld } from '../src/sim/world.ts';
import { freshState, HOLD_HEAVY, HOLD_RAGE, translate, Translator, type Scheme } from '../src/game/schemes.ts';

type Ok = (c: unknown, name: string) => void;

/** a human presses `raw(i)` through a scheme for n ticks; the bits act `delay` ticks later (online). Returns what happened */
function play(def: FighterDef, scheme: Scheme, raw: (i: number) => number, n: number, o: { dist?: number; delay?: number; setup?: (w: World) => void } = {}) {
  const w = arena(def, D(), o.dist ?? 0.95); o.setup?.(w);
  const tr = new Translator(scheme, o.delay ?? 0), late: number[] = [], bits: number[] = [], starts: Slot[] = [];
  let max = 0, grabs = 0, dmg = 0;
  for (let i = 0; i < n; i++) {
    const b = tr.next(raw(i), w, 0); bits.push(b); late.push(b);
    step(w, o.delay ? late.length > o.delay ? late.shift()! : 0 : late.shift()!, 0);
    max = Math.max(max, w.f[1].combo); dmg = Math.max(dmg, w.f[1].comboDmg);
    if (w.f[0].state === 'attack' && w.f[0].mt === 1) starts.push(w.f[0].slot!);
    for (const e of w.events) if (e.e === 'state' && e.s === 'grab' && e.who === 0) grabs++;
  }
  return { w, max, dmg, bits, starts, grabs };
}
const mash = (every = 6) => (i: number) => (i % every < 2 ? IN.LA : 0);

export function schemeChecks(ok: Ok): void {
  // ------------------------------------------------------------------ pure: same state, same buttons, same fight = same bits
  {
    const w = arena(D(), D(), 0.95), a = freshState(), raws = Array.from({ length: 160 }, (_, i) => (i % 7 < 2 ? IN.LA : 0) | (i % 40 > 30 ? IN.R : 0));
    const outA: number[] = [], outB: number[] = []; let same = true, untouched = true;
    for (const [i, r] of raws.entries()) {
      // a copy of the state and of the fight give the same answer, and translating does not change the fight
      const b = structuredClone(a), v = cloneWorld(w), h = hashWorld(w);
      outA.push(translate('modern', a, r, w, 0)); outB.push(translate('modern', b, r, v, 0));
      if (hashWorld(w) !== h) untouched = false;
      if (outA[i] !== outB[i]) same = false;
      step(w, outA[i], 0);
    }
    ok(same, 'modern: same state and buttons give the same bits');
    ok(untouched, 'modern: translating does not change the fight');
    const s = play(D(), 'snowman', (i) => (i % 9 < 3 ? IN.LA : 0) | (i % 50 > 40 ? IN.R : 0), 200), t = play(D(), 'snowman', (i) => (i % 9 < 3 ? IN.LA : 0) | (i % 50 > 40 ? IN.R : 0), 200);
    ok(s.bits.join() === t.bits.join() && hashWorld(s.w) === hashWorld(t.w), 'snowman: two runs with the same buttons are the same fight');
    const c = play(D(), 'classic', (i) => (i * 2654435761) >>> 18 & 0x3fff, 120);
    ok(c.bits.every((b, i) => b === (((i * 2654435761) >>> 18) & 0x3fff)), 'classic passes every bit through');
  }
  // ------------------------------------------------------------------ Modern: mashing one button is a combo
  const fighters: [string, () => FighterDef][] = [['snowman', () => D()], ['fish snowman', () => D({ armR: 'fish' })], ['chainsaw snowman', () => D({ armL: 'chainsaw', armR: 'chainsaw' })], ...(['bernd', 'karen', 'klaus'] as KitId[]).map((k): [string, () => FighterDef] => [k, () => kitDef(k)])];
  for (const [name, def] of fighters) {
    const r = play(def(), 'modern', mash(), 150), c = play(def(), 'classic', mash(), 150);
    ok(r.max >= 3, `modern: mashing is a chain of at least 3 hits for ${name} (${r.max}: ${r.starts.slice(0, 6).join(' ')})`);
    // some long arms can chain quick hits for ever; the ladder is shorter, but it should not throw much damage away
    ok(r.dmg >= c.dmg * 0.8, `modern: mashing does about as much as classic mashing for ${name} (${Math.round(r.dmg)} vs ${Math.round(c.dmg)})`);
    const d = play(def(), 'modern', mash(), 150, { delay: 2 });
    ok(d.max >= 3, `modern: the chain still works with the online delay for ${name} (${d.max})`);
  }
  {
    const r = play(D(), 'modern', mash(), 150), c = play(D(), 'classic', mash(), 150);
    ok(r.dmg > c.dmg * 1.5, `modern: for the snowman the auto combo hurts much more than mashing the quick arm (${Math.round(r.dmg)} vs ${Math.round(c.dmg)})`);
    ok(r.starts.includes('stB') && r.starts.some((s) => s.startsWith('sp')), `modern: the chain climbs to the lower body and ends in a special (${r.starts.slice(0, 5).join(' ')})`);
    ok(r.bits.every((b, i) => !(b & IN.LA) || !(r.bits[i - 1] & IN.LA)), 'modern: automatic presses are single taps');
    const air = play(D(), 'modern', (i) => (i === 0 ? IN.U : 0) | (i > 12 && i % 5 < 2 ? IN.LA : 0), 60, { dist: 1.1 });
    ok(air.starts.includes('airL'), 'modern: in the air the button is an air attack');
    const block = play(D(), 'modern', (i) => (i === 0 ? IN.RA : i > 2 && i % 6 < 2 ? IN.LA : 0), 60);
    ok(block.starts[0] === 'stH' && block.starts.slice(1).some((s) => s.startsWith('sp')), `modern: mashing after a heavy goes into a special (${block.starts.slice(0, 3).join(' ')})`);
  }
  // ------------------------------------------------------------------ Schneemann: one button
  {
    const tap = play(D(), 'snowman', (i) => (i < 3 ? IN.LA : 0), 30, { dist: 3 });
    ok(tap.starts[0] === 'stL' && tap.starts.length === 1, `snowman: a tap is the quick arm (${tap.starts.join(' ')})`);
    const any = play(D(), 'snowman', (i) => (i < 3 ? IN.SP : 0), 30, { dist: 3 });
    ok(any.starts[0] === 'stL', 'snowman: every attack key is the same button');
    const hold = play(D(), 'snowman', (i) => (i < HOLD_HEAVY + 4 ? IN.LA : 0), 70, { dist: 3 });
    ok(hold.starts.includes('stH'), `snowman: holding brings the heavy arm (${hold.starts.join(' ')})`);
    const fwd = play(D(), 'snowman', (i) => IN.R | (i === 2 ? IN.LA : 0), 30, { dist: 3 });
    ok(fwd.starts[0] === 'spF', `snowman: forward and tap is the forward special (${fwd.starts.join(' ')})`);
    const down = play(D(), 'snowman', (i) => IN.D | (i === 2 ? IN.LA : 0), 30, { dist: 3 });
    ok(down.starts[0] === 'spD', `snowman: down and tap is the down special (${down.starts.join(' ')})`);
    const thr = play(D(), 'snowman', (i) => IN.PA | (i === 4 ? IN.LA : 0), 80, { dist: 0.8 });
    ok(thr.grabs === 1, 'snowman: parry button and tap is a throw');
    const parry = play(D(), 'snowman', () => IN.PA, 10, { dist: 3 });
    ok(parry.w.f[0].state === 'parry', 'snowman: the second button parries');
    const rage = play(D(), 'snowman', (i) => (i < HOLD_RAGE + 3 ? IN.LA : 0), 260, { dist: 1.2, setup: (w) => { w.f[0].rage = RAGE_MAX; } });
    ok(rage.starts.includes('rage3') || rage.w.f[0].rage < RAGE_MAX, `snowman: a long hold with full Rage is the finisher (${rage.starts.join(' ')})`);
    const none = play(D(), 'snowman', (i) => (i < HOLD_RAGE + 3 ? IN.LA : 0), 120, { dist: 1.2 });
    ok(!none.starts.includes('rage3') && !none.starts.includes('rage1'), 'snowman: a long hold without Rage is no Rage move');
    const m = play(D(), 'snowman', mash(8), 150);
    ok(m.max >= 3, `snowman: mashing the button is a combo as well (${m.max})`);
  }
}
