// Checks of M3 (thaw, kinds of snow, weather, Critical Mass): src/sim/thaw.ts, src/sim/moves/critmass.ts. Called by tools/test.ts.
import { arena, D, IN } from './lab.ts';
import { THAW, THAW_VERSUS } from '../src/sim/consts.ts';
import { CRIT } from '../src/sim/moves/critmass.ts';
import { kitDef } from '../src/sim/moves/roster.ts';
import { addPile, step } from '../src/sim/step.ts';
import { bareAt, bareWidth, patches } from '../src/sim/thaw.ts';
import type { FighterDef, GameEvent, World, WorldOpts } from '../src/sim/types.ts';
import { cloneWorld, createWorld, hashWorld } from '../src/sim/world.ts';

type Ok = (c: unknown, name: string) => void;
/** inputs that look like a fight: a small generator of its own, the same for every run */
function noise(seed: number) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) & 0x1bfb; }; }   // no up, parry or taunt
const fight = (opts: Partial<WorldOpts>, seed = 99): World => { const w = createWorld([D({ armR: 'bat' }), kitDef('karen')], { time: 99, intro: 0, ...opts }, seed); return w; };

export function thawChecks(ok: Ok): void {
  // ------------------------------------------------------------------ thaw over a round, deterministic
  for (const weather of [undefined, 'foehn', 'sleet', 'sunhole'] as const) {
    const o: Partial<WorldOpts> = { thaw: THAW_VERSUS, weather, stage: 'yard' };
    const a = fight(o), b = fight(o), ia = noise(7), ib = noise(8), ja = noise(7), jb = noise(8);
    let c: World | null = null; const tape: [number, number][] = [];
    for (let i = 0; i < 2400; i++) {
      const x = ia(), y = ib(); step(a, x, y); step(b, ja(), jb());
      if (i === 900) c = cloneWorld(a);
      if (i > 900) tape.push([x, y]);
    }
    for (const [x, y] of tape) step(c!, x, y);
    ok(hashWorld(a) === hashWorld(b), `thaw ${weather ?? 'plain'}: the same inputs give the same world`);
    ok(hashWorld(a) === hashWorld(c!), `thaw ${weather ?? 'plain'}: a copy taken during the round runs on the same`);
    ok(a.thaw > 0.2 && a.thaw < 0.75, `thaw ${weather ?? 'plain'}: it gets warmer during a fight (${a.thaw.toFixed(2)} after 40 s)`);
  }
  {
    // a quiet round: thaw alone goes from 0 to about 0.75
    const w = fight({ thaw: THAW_VERSUS }); for (let i = 0; i < 99 * 60; i++) step(w, 0, 0);
    ok(Math.abs(w.thaw - 0.75) < 0.03, `99 quiet seconds thaw to about 0.75 (${w.thaw.toFixed(3)})`);
    const t = arena(D(), D(), 2, { training: true, thaw: THAW_VERSUS, weather: 'foehn' }); for (let i = 0; i < 1200; i++) step(t, 0, 0);
    ok(t.thaw === 0 && t.wind === 0, 'training never thaws and has no wind');
    const n = fight({}); for (let i = 0; i < 600; i++) step(n, 0, 0);
    ok(n.thaw === 0, 'without the option nothing thaws (part 1 rules)');
    // hits warm it up
    const q = fight({ thaw: THAW_VERSUS }), h = fight({ thaw: THAW_VERSUS }), r = noise(3);
    for (let i = 0; i < 1500; i++) { step(q, 0, 0); step(h, r(), 0); }
    ok(h.thaw > q.thaw + 0.005, `hits make it melt faster (${h.thaw.toFixed(3)} against ${q.thaw.toFixed(3)})`);
  }
  // ------------------------------------------------------------------ grass patches
  {
    const w = arena(D(), D(), 2, { noPiles: false, thaw: { at: 0.95, rate: 0 }, stage: 'yard' }); w.piles.length = 0;
    const ps = patches(w); let none = true, some = false;
    for (const c of ps) { const before = w.piles.length; addPile(w, c, 300, 0, c, 1, 'snow'); if (w.piles.length !== before) none = false; }
    for (let x = -w.opts.wall + 0.3; x < w.opts.wall - 0.3; x += 0.25) if (!bareAt(w, x)) { const n = w.piles.length; addPile(w, x, 300, 0, x, 1, 'snow'); if (w.piles.length > n) { some = true; break; } }
    ok(ps.length >= 3 && ps.every((c) => bareWidth(w, c) > 0), 'at grass level there are patches');
    ok(none, 'no pile lands on a grass patch');
    ok(some, 'next to the patches snow still lands');
    const cold = arena(D(), D(), 2, { noPiles: false, thaw: { at: THAW.slush, rate: 0 } });
    ok(!patches(cold).some((c) => bareAt(cold, c)), 'below grass level there is no patch');
    const a = createWorld([D(), D()], { thaw: THAW_VERSUS }, 1234), b = createWorld([D(), D()], { thaw: THAW_VERSUS }, 1234);
    ok(JSON.stringify(a.bare) === JSON.stringify(b.bare) && a.hole === b.hole, 'patches come from the seed');
  }
  // ------------------------------------------------------------------ kinds of snow
  {
    const w = arena(D(), D(), 3, { noPiles: false }); w.piles.length = 0;
    const f = w.f[0], hp = f.hp; w.piles.push({ uid: 900, x: f.x + 0.2, amt: 300, owner: 1, t: 40, kind: 'yellow', m: 0 });
    let said = false; for (let i = 0; i < 30; i++) { step(w, IN.DASH | IN.R, 0); if (w.events.some((e: GameEvent) => e.e === 'snow' && e.what === 'yellow')) said = true; }
    ok(f.hp < hp - 200 && said, `yellow snow hurts (${hp - f.hp})`);
    ok(w.piles.every((p) => p.kind !== 'yellow' || p.amt === 0), 'yellow snow is not picked up as snow');
    const v = arena(D(), D(), 3, { noPiles: false }); v.piles.length = 0; v.f[0].hp = 7000;
    v.piles.push({ uid: 901, x: v.f[0].x + 0.4, amt: 300, owner: 0, t: 40, kind: 'powder', m: 0 });
    for (let i = 0; i < 30; i++) step(v, IN.R, 0);
    ok(v.f[0].hp > 7000, 'powder is picked up just by walking through it');
    const p = arena(D(), D(), 3, { noPiles: false }); p.piles.length = 0;
    p.piles.push({ uid: 902, x: p.f[0].x + 0.3, amt: 300, owner: 0, t: 40, kind: 'pack', m: 0 });
    for (let i = 0; i < 20; i++) step(p, IN.DASH | IN.R, 0);
    ok(p.f[0].packed === 1, 'packing snow makes the next snowball a packed one');
  }
  // ------------------------------------------------------------------ Critical Mass
  const crit = (name: string, d: FighterDef, bits: number, guard = 0, rage = CRIT.cost) => {
    const w = arena(d, D(), 1.4, {}); w.f[0].rage = rage; const hp = w.f[1].hp; let slot = '', grow = 0, aval = false, buried = 0;
    for (let i = 0; i < 300; i++) {
      step(w, i === 0 ? bits : 0, guard);
      if (w.f[0].state === 'attack' && !slot) slot = w.f[0].slot ?? '';
      for (const e of w.events) if (e.e === 'snow') { if (e.what === 'grow') grow++; if (e.what === 'avalanche') aval = true; }
      buried = Math.max(buried, w.f[1].buried);
    }
    return { name, slot, dmg: hp - w.f[1].hp, grow, aval, buried, rage: w.f[0].rage };
  };
  for (const [name, d] of [['snowman', D()], ['snowman with other parts', D({ armR: 'chainsaw', head: 'laser', base: 'tracks', back: 'rocket' })], ['karen', kitDef('karen')], ['bunny', kitDef('bunny')], ['steve (boss)', kitDef('steve')]] as [string, FighterDef][]) {
    const r = crit(name, d, IN.RG | IN.R);
    ok(r.slot === 'rage2', `${name}: forward + Rage starts Critical Mass (${r.slot})`);
    ok(r.grow >= CRIT.hits - 1 && r.aval && r.buried > 30, `${name}: the ball grows (${r.grow}) and ends as an avalanche that buries (${r.buried})`);
    ok(r.dmg > 1800 && r.dmg < 4000, `${name}: Critical Mass does about two levels worth of damage (${r.dmg})`);
    ok(r.rage < CRIT.cost, `${name}: it costs two Rage levels`);
  }
  ok(crit('plain', D(), IN.RG).slot === 'rage2', 'Rage alone with two levels is Critical Mass');
  ok(crit('one', D(), IN.RG, 0, 1000).slot === 'rage1', 'Rage alone with one level is still the Snowball Effect');
  ok(crit('down', D(), IN.RG | IN.D).slot === 'rage1', 'down + Rage with two levels is the Snowball Effect');
  ok(crit('poor', D(), IN.RG | IN.R, 0, 1000).slot !== 'rage2', 'Critical Mass needs two levels');
  const bl = crit('blocked', D(), IN.RG | IN.R, IN.R);
  ok(!bl.aval && bl.dmg < 300, `blocked, the ball breaks (${bl.dmg})`);
}
