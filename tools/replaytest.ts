// Checks of the replays (M7): src/game/replay.ts. Called by tools/test.ts.
// A computer fights a computer, the buttons are recorded, packed into text, read back and played again: same world?
// The same for an online fight between two rollback sessions over a bad line.
import { Cpu, STYLES } from '../src/game/ai.ts';
import { climateOpts } from '../src/game/climate.ts';
import { pickDef, type Pick } from '../src/game/picks.ts';
import { addRound, fromText, newReplay, simulate, toText, type Replay } from '../src/game/replay.ts';
import { kitStyle } from '../src/game/roster.ts';
import { hashWorld, Rollback, type Packet } from '../src/net/rollback.ts';
import { STARTER } from '../src/sim/loadout.ts';
import { step } from '../src/sim/step.ts';
import { createWorld } from '../src/sim/world.ts';

type Ok = (c: unknown, name: string) => void;
const STAGE = 'suburb' as const;
const opts = () => ({ time: 99, intro: 90, stage: STAGE, ...climateOpts('forecast', STAGE) });

/** one round between two computers, as FightRunner records it */
function cpuRound(r: Replay, seed: number, lv: [number, number]): void {
  const defs = [pickDef(r.picks[0], 'P1'), pickDef(r.picks[1], 'P2')] as const, w = createWorld([defs[0], defs[1]], opts(), seed);
  const st = (p: Pick) => (p.who === 'own' ? STYLES.balanced : kitStyle(p.who) ?? STYLES.balanced), c = [new Cpu(0, lv[0], st(r.picks[0]), seed & 0xffff), new Cpu(1, lv[1], st(r.picks[1]), (seed >> 3) & 0xffff)];
  const a: number[] = [], b: number[] = [];
  // the fight goes on for a while after the knock-out, like on the screen
  let after = 0; while (after < 200 && w.frame < 99 * 60 + 600) { const x = c[0].next(w), y = c[1].next(w); a.push(x); b.push(y); step(w, x, y); if (w.phase === 'over') after++; }
  addRound(r, seed, w, a, b);
}

export async function replayChecks(ok: Ok): Promise<void> {
  // ------------------------------------------------------------------ computer against computer, two rounds, through the text
  const r = newReplay({ mode: 'cpu', picks: [{ who: 'own', load: { ...STARTER, armR: 'bat', base: 'wheels' } }, { who: 'karen', load: { ...STARTER } }], names: ['PLAYER 1', 'Karen'], schemes: ['modern', null], stage: STAGE, best: 2 });
  cpuRound(r, 4711, [0.8, 1]); cpuRound(r, 815, [1, 0.55]);
  ok(r.rounds.every((x) => x.winner >= 0 && x.n > 600), `both rounds are finished (${r.rounds.map((x) => `${x.n} ticks, winner ${x.winner}`).join('; ')})`);
  for (const k of [0, 1]) ok(simulate(r, k).ok, `round ${k + 1} plays back to the same hash`);
  const text = await toText(r), back = await fromText(`look at this: ${text.slice(0, 40)}\n${text.slice(40)} lol`);
  const ticks = r.rounds.reduce((s, x) => s + x.n, 0);
  ok(text.length < 9000, `the text of ${ticks} ticks is short: ${text.length} characters`);
  ok(back.rounds.length === 2 && back.rounds.every((x, k) => x.n === r.rounds[k].n && x.a.every((v, i) => v === r.rounds[k].a[i]) && x.b.every((v, i) => v === r.rounds[k].b[i])), 'the text gives the same buttons back, also with chat around it');
  ok(back.names[1] === 'Karen' && back.schemes[0] === 'modern' && back.picks[0].load.armR === 'bat' && back.stage === STAGE && back.best === 2, 'names, schemes, picks and stage survive the text');
  for (const k of [0, 1]) ok(simulate(back, k).ok, `round ${k + 1} from the text plays back to the same hash`);
  // a single changed button is a different fight
  const bent = structuredClone(back), at = bent.rounds[0].a.findIndex((v, i) => i > 200 && v !== 0); bent.rounds[0].a[at] ^= 0x10; bent.rounds[0].a[at + 1] ^= 0x10;
  ok(!simulate(bent, 0).ok, 'one changed button gives a different hash');
  let bad = 0; for (const t of ['', 'hello', 'SROTS2R1.AAAA', `${text.slice(0, -30)}`, text.replace('SROTS2R1', 'SROTS2R9')]) { try { await fromText(t); } catch { bad++; } }
  ok(bad === 5, `broken texts are refused (${bad} of 5)`);

  // ------------------------------------------------------------------ an online fight: the tape of a rollback session
  let seed = 99; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const o = newReplay({ mode: 'online', picks: [{ who: 'bernd', load: { ...STARTER } }, { who: 'frostine', load: { ...STARTER } }], names: ['A', 'B'], schemes: ['classic', 'snowman'], stage: STAGE, best: 1 });
  const defs = [pickDef(o.picks[0], 'P1'), pickDef(o.picks[1], 'P2')] as const, W = [createWorld([defs[0], defs[1]], opts(), 31337), createWorld([defs[0], defs[1]], opts(), 31337)];
  const cpu = [new Cpu(0, 0.9, kitStyle('bernd') ?? STYLES.balanced, 3), new Cpu(1, 0.9, kitStyle('frostine') ?? STYLES.balanced, 4)];
  let now = 0; const wires: { at: number; to: 0 | 1; p: string }[] = [], S: Rollback[] = [];
  for (const i of [0, 1] as const) S[i] = new Rollback(i, 1, (p) => wires.push({ at: now + 30 + rnd() * 25 + (rnd() < 0.01 ? 120 : 0), to: (1 - i) as 0 | 1, p: JSON.stringify(p) }), () => now);
  const next = [0, 5]; let ended = 0;
  while (ended < 300 && now < 200000) {
    now++;
    for (let i = wires.length - 1; i >= 0; i--) if (wires[i].at <= now) { const x = wires.splice(i, 1)[0]; S[x.to].receive(JSON.parse(x.p) as Packet); }
    for (const i of [0, 1] as const) if (now >= next[i]) { next[i] += 1000 / 60; S[i].tick(W[i], () => cpu[i].next(W[i])); if (W[i].phase === 'over') ended++; }
  }
  for (const i of [0, 1] as const) {
    const s = S[i].settled(); ok(!!s && s[0] > 600, `side ${i}: a settled state near the end (${s?.[0]} of ${S[i].cur} ticks)`); if (!s) continue;
    const rr = structuredClone(o); addRound(rr, 31337, W[i], S[i].tape[0], S[i].tape[1], undefined, s[0], s[1]);
    ok(simulate(rr, 0).ok, `side ${i}: the online tape plays back to the hash both sides agreed on`);
    const t = await fromText(await toText(rr)); ok(simulate(t, 0).ok, `side ${i}: also through the text`);
  }
  ok(hashWorld(W[0]) === hashWorld(W[1]), 'both online sides end in the same world');
}
