// Checks of the one-time hints (src/game/hints.ts) and the tips of part 2 (src/ui/tips.ts): every text in both languages,
// every hint comes from the moment it is meant for and from nothing else, it never changes the fight, and an old save
// without the new fields still loads. Called from tools/test.ts.
import { arena, D, IN } from './lab.ts';
import { calm, FLOW, HINTS, HintFlow, HintWatch, lifeOf, type HintId } from '../src/game/hints.ts';
import { defaults } from '../src/game/save.ts';
import { kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { GameEvent, World, WorldOpts } from '../src/sim/types.ts';
import { cloneWorld, createWorld, hashWorld } from '../src/sim/world.ts';
import { SEQUEL, TIPS2, USEFUL } from '../src/ui/tips.ts';

type Ok = (c: unknown, name: string) => void;
const both = (x: { en: string; de: string }) => x.en.trim().length > 0 && x.de.trim().length > 0 && x.en !== x.de;
/** a running fight, side 0 played here: the watch sees every event and every tick, like the card does */
function watched(w: World, o: { humans?: (0 | 1)[]; seen?: HintId[]; heat?: number; foe?: string; scheme?: string } = {}) {
  const h = new HintWatch(o.humans ?? [0], (id) => (o.seen ?? []).includes(id), { heat: o.heat, foe: o.foe, scheme: () => o.scheme ?? 'classic' });
  const run = (n: number, a: number | ((i: number) => number) = 0, b = 0) => { for (let i = 0; i < n; i++) { step(w, typeof a === 'function' ? a(i) : a, b); for (const e of w.events) h.event(e, w); h.tick(w); } };
  const ids = () => h.queue.map((q) => q.id);
  return { h, run, ids, feed: (e: GameEvent) => h.event(e, w) };
}
const live = (opts: Partial<WorldOpts> = {}, a = D(), b = D()): World => arena(a, b, 2.4, { noPiles: false, ...opts });

export function hintChecks(ok: Ok): void {
  // ------------------------------------------------------------------ texts
  for (const [id, x] of Object.entries(HINTS) as [HintId, (typeof HINTS)[HintId]][]) {
    ok(both(x.name) || x.name.en === x.name.de, `hint ${id} has a name in both languages`);
    ok(both(x.line), `hint ${id} has its line in English and German`);
    ok('slot' in x || 'keys' in x || 'tag' in x, `hint ${id} shows a button or a tag`);
    ok(x.line.en.length <= 140 && x.line.de.length <= 150, `hint ${id} is short enough for the card (${x.line.en.length}/${x.line.de.length})`);
  }
  ok(TIPS2.length >= 20, `about twenty tips of part 2 (${TIPS2.length})`);
  ok(Math.abs(USEFUL.length - SEQUEL.length) <= 2, `half useful, half sequel jokes (${USEFUL.length}/${SEQUEL.length})`);
  ok(TIPS2.every(both), 'every tip of part 2 in English and German');
  ok(new Set(TIPS2.map((x) => x.en)).size === TIPS2.length, 'no tip twice');

  // ------------------------------------------------------------------ the save: old saves get the switch on and nothing seen
  { const d = defaults(); ok(d.settings.hints === true && Array.isArray(d.hints) && d.hints.length === 0, 'a new save has hints on and none seen'); }

  // ------------------------------------------------------------------ moments
  {
    const w = live(), t = watched(w); w.f[0].rage = 2100; t.run(2);
    ok(t.ids().includes('crit'), 'reaching 2000 Rage asks for Critical Mass');
    const v = live(), s = watched(v); v.f[0].rage = 1900; v.f[1].rage = 3000; s.run(40);
    ok(!s.ids().includes('crit'), 'not below 2000 Rage, and not for the computer side');
    const q = live(), r = watched(q, { seen: ['crit'] }); q.f[0].rage = 2100; r.run(2);
    ok(!r.ids().includes('crit'), 'a hint that was read is not asked again');
    t.run(30); ok(t.ids().filter((x) => x === 'crit').length === 1, 'every hint at most once per fight');
  }
  for (const wx of ['foehn', 'sleet', 'sunhole'] as const) {
    const w = live({ weather: wx }), t = watched(w); t.run(40);
    ok(t.ids().includes(`wx:${wx}`), `the first fight in ${wx} asks for its hint`);
  }
  {
    const w = live({ thaw: { at: 0.55, rate: 0 } }), t = watched(w); t.run(5);
    ok(t.ids().includes('slush') && !t.ids().includes('grass'), 'slush under the feet asks for the slush hint, not yet for grass');
    const g = live({ thaw: { at: 0.85, rate: 0 } }), u = watched(g); u.run(5);
    ok(u.ids().includes('grass'), 'grass patches ask for the grass hint');
    const n = live(), m = watched(n); m.run(120);
    ok(m.ids().length === 0, 'a quiet fight of part 1 rules asks for nothing');
  }
  {
    const w = arena(kitDef('bernd'), kitDef('karen'), 2.4), t = watched(w); t.run(40);
    ok(t.ids().includes('kit:bernd') && !t.ids().includes('kit:karen'), 'the own roster character is explained, the computer one is not');
    const b = arena(kitDef('bunny'), kitDef('steve'), 2.4), u = watched(b, { humans: [0, 1] }); u.run(40);
    ok(u.ids().includes('kit:bunny') && u.ids().includes('kit:steve'), 'two people in front of the screen: both systems');
    ok(u.h.queue.find((q) => q.id === 'kit:steve')?.side === 1, 'the hint of player 2 is for player 2');
  }
  {
    const w = live({ thaw: { at: 0.3, rate: 0 } }), t = watched(w, { heat: 0.4 }); t.run(40); ok(t.ids().includes('co2'), 'a warm fight of the trip explains the CO₂');
    const d = live(), e = watched(d, { heat: 0.4 }); e.run(40); ok(!e.ids().includes('co2'), 'not where the floor never thaws (the depot)');
    const s = live({ thaw: { at: 0.3, rate: 0 } }), u = watched(s, { heat: 1, foe: 'sun' }); u.run(40); ok(!u.ids().includes('co2'), 'Sunny is warm by himself, not because of flights');
  }
  {
    // kinds of snow: picked up for real by the simulation
    const w = live(), t = watched(w); w.piles.length = 0; w.f[0].hp = 7000;
    w.piles.push({ uid: 901, x: w.f[0].x + 0.4, amt: 300, owner: 0, t: 40, kind: 'powder', m: 0 }); t.run(1); t.run(30, IN.L);
    ok(t.ids().includes('powder'), 'picking up powder asks for the powder hint');
    const f = live(), u = watched(f); f.piles.length = 0; f.piles.push({ uid: 902, x: f.f[0].x - 0.3, amt: 300, owner: 0, t: 40, kind: 'fake', m: 0 }); u.run(1); u.run(20, IN.DASH | IN.L);
    ok(u.ids().includes('fake') && !u.ids().includes('powder'), 'artificial snow asks for its own hint');
    const p = live(), v = watched(p); p.piles.length = 0; p.piles.push({ uid: 903, x: p.f[0].x - 0.3, amt: 300, owner: 0, t: 40, kind: 'pack', m: 0 }); v.run(1); v.run(20, IN.DASH | IN.L);
    ok(v.ids().includes('pack'), 'packing snow asks for its hint');
    const y = live(), z = watched(y); y.piles.length = 0; y.piles.push({ uid: 904, x: y.f[0].x - 0.2, amt: 300, owner: 1, t: 40, kind: 'yellow', m: 0 }); z.run(1); z.run(20, IN.DASH | IN.L);
    ok(z.ids().includes('yellow'), 'dashing through yellow snow asks for the yellow hint');
  }
  {
    // what the others do to you
    const w = live(), t = watched(w);
    t.feed({ e: 'trait', who: 1, id: 'kit_nose' }); t.feed({ e: 'trait', who: 0, id: 'kit_muted', v: 300 }); t.feed({ e: 'trait', who: 0, id: 'stuck', v: 60 });
    ok(['nose', 'muted', 'glue'].every((x) => t.ids().includes(x as HintId)), 'nose theft, report and glue on the human side are explained');
    const s = live(), u = watched(s); u.feed({ e: 'trait', who: 0, id: 'kit_nose' }); u.feed({ e: 'trait', who: 1, id: 'kit_muted', v: 300 });
    ok(u.ids().length === 0, 'not when it happens to the computer');
    const c = live(), x = watched(c), m = live(), y = watched(m, { scheme: 'modern' });
    x.feed({ e: 'combo', by: 1, hits: 6, dmg: 1200 }); y.feed({ e: 'combo', by: 1, hits: 6, dmg: 1200 });
    ok(x.ids().includes('scheme') && !y.ids().includes('scheme'), 'a long combo against a Classic player suggests the other schemes, not against Modern');
  }
  {
    // a calm moment, and a hint never changes the fight
    const w = live(); ok(calm(w), 'standing apart is calm');
    w.f[1].hitstop = 5; ok(!calm(w), 'hit-stop is not calm'); w.f[1].hitstop = 0; w.freeze = 20; ok(!calm(w), 'a super flash is not calm');
    const mk = () => createWorld([kitDef('bunny'), kitDef('klaus')], { time: 99, intro: 0, thaw: { at: 0.3, rate: 0.01 }, weather: 'foehn', stage: 'suburb' }, 5);
    const a = mk(), b = mk(), t = watched(b, { humans: [0, 1] });
    let s = 77; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 8) & 0x1bfb; };
    let r = 77; const rnd2 = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return (r >>> 8) & 0x1bfb; };
    for (let i = 0; i < 1800; i++) { const x = rnd(), y = rnd() ^ 0x55; step(a, x, y); t.run(1, rnd2(), rnd2() ^ 0x55); }
    ok(hashWorld(a) === hashWorld(b), 'watching for hints does not change a single snowflake');
    void cloneWorld;
  }
  {
    // when the card comes and goes: Föhn is asked a moment after FIGHT!, the card waits for a calm moment, a hit takes it away
    const w = live({ weather: 'foehn' }), read: [HintId, boolean][] = [], log: string[] = [];
    const f = new HintFlow(new HintWatch([0], () => false), { show: (a, again) => log.push(`${again ? 'again' : 'show'} ${a.id}`), hide: (cut) => log.push(cut ? 'cut' : 'gone'), read: (id, full) => read.push([id, full]) });
    const run = (n: number) => { for (let i = 0; i < n; i++) { step(w, 0, 0); for (const e of w.events) f.event(e, w); f.tick(w); } };
    run(FLOW.FIRST + FLOW.QUIET - 2); ok(log.length === 0, 'no card in the first second of a fight');
    run(4); ok(log[0] === 'show wx:foehn' && f.cur?.id === 'wx:foehn', 'then the weather card, in a calm moment');
    run(30); const hit = { e: 'hit', by: 1, to: 0, dmg: 10, x: 0, y: 1, kind: 'light', blocked: false } as unknown as GameEvent;
    f.event(hit, w); ok(log.length === 1 && f.cur?.id === 'wx:foehn', 'a hit in its first two seconds leaves the card standing, so it can be read');
    const had = f.shown; w.freeze = 20; f.tick(w); w.freeze = 0;
    ok(log[1] === 'cut' && !f.cur && read.length === 0, 'a super flash takes the card away at once, before it was read');
    for (let i = 0; i < FLOW.QUIET + 5 && !f.cur; i++) run(1);
    ok(log[2] === 'again wx:foehn', 'it comes back in the next calm moment, without the page sound');
    run(lifeOf({ id: 'wx:foehn', side: 0 }) - had - 2); ok(f.cur?.id === 'wx:foehn', 'and stays for the time it had left');
    run(3); ok(log[3] === 'gone' && read[0]?.[0] === 'wx:foehn' && read[0][1], 'then it fades out and counts as read');
    run(FLOW.GAP + FLOW.QUIET + 10); ok(log.length === 4, 'one hint per moment, and nothing more to say');
    const g = new HintFlow(new HintWatch([0], () => false), { show: () => {}, hide: () => {}, read: (id, full) => read.push([id, full]) }), x = live({ weather: 'sleet' });
    for (let i = 0; i < FLOW.TRIES * 200; i++) { step(x, 0, 0); f.tick(x, false); g.tick(x); if (g.cur && g.shown === 10) { x.freeze = 5; g.tick(x); x.freeze = 0; } }
    ok(read.length === 2 && read[1][0] === 'wx:sleet' && !read[1][1], `a card cut short ${FLOW.TRIES} times gives up for this fight, unread`);
    const k = new HintFlow(new HintWatch([0], () => false), { show: () => {}, hide: (cut) => log.push(cut ? 'cut' : 'gone'), read: (id, full) => read.push([id, full]) }), y = live({ weather: 'sunhole' });
    for (let i = 0; i < 2000 && !(k.cur && k.shown >= FLOW.HOLD); i++) { step(y, 0, 0); k.tick(y); }
    const n = log.length; k.event({ e: 'hit' } as GameEvent, y);
    ok(log[n] === 'cut' && !k.cur && read[2]?.[0] === 'wx:sunhole' && read[2][1], 'after that a hit takes it away, and it counts as read');
  }
}
