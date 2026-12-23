// Checks of Matsch, the secret evil twin (src/game/matsch.ts): his fighter, the encounter on the trip north (no
// continues, the last stop before the bonfire, once, losing costs nothing, winning unlocks), the dialogues, and the
// unlock in old and new saves. Called from tools/test.ts.
import { arena, D, PRESS } from './lab.ts';
import { LINE_MAX } from './talktest.ts';
import { MEDALS } from '../src/game/achievements.ts';
import { MATSCH, MATSCH_FOE, MATSCH_TALK } from '../src/game/matsch.ts';
import { foeDef, opponent } from '../src/game/opponents.ts';
import { pickDef } from '../src/game/picks.ts';
import { CELLS, unlocked } from '../src/game/roster.ts';
import { defaults, upgrade, type Save } from '../src/game/save.ts';
import { fightPlan, newTrip, options, playerDef, slushDue, slushIn, slushLost, stopNow, travel, won, type Trip } from '../src/game/trip.ts';
import { TRAVELLERS } from '../src/game/tripTexts.ts';
import { KITS } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { ProjDef } from '../src/sim/types.ts';
import { createWorld, hashWorld } from '../src/sim/world.ts';
import { Cpu, STYLES } from '../src/game/ai.ts';

type Ok = (c: unknown, name: string) => void;

/** a trip that has flown to the Easter bonfire, every stop on the way done */
function atBonfire(s: Save, who = 'own'): Trip {
  const t = newTrip(s, who, 5);
  while (t.places[t.place] !== 'easter') { t.at = t.stops.length; travel(t, options(t).find((o) => o.by === 'plane' && !o.detour)!); }
  return t;
}
const projs = (d: ReturnType<typeof D>): ProjDef[] => Object.values(d.moves).flatMap((m) => (m?.proj ?? []).map(([, p]) => p).filter((p): p is ProjDef => p !== 'random'));

export function matschChecks(ok: Ok): void {
  const s = defaults();
  // ------------------------------------------------------------------ the fighter: the own snowman with one dirty twist
  const own = D(), m = pickDef({ who: MATSCH, load: s.loadout }, 'P2');
  ok(opponent(MATSCH) === MATSCH_FOE && m.costume === 'matsch', 'matsch: a fighter with his own costume, built from the opponent table');
  ok(JSON.stringify(Object.keys(m.moves).sort()) === JSON.stringify(Object.keys(own.moves).sort()), 'matsch: exactly the move slots of the own starter snowman');
  ok(Object.entries(own.moves).every(([k, x]) => { const y = m.moves[k as keyof typeof m.moves]; return !!x && !!y && x.id === y.id && x.total === y.total && x.first === y.first && JSON.stringify(x.hits) === JSON.stringify(y.hits); }), 'matsch: the same frame data and hits as the own snowman');
  ok(m.walkF === own.walkF && m.dashF.dist === own.dashF.dist && m.jumpV === own.jumpV, 'matsch: walks, dashes and jumps like the own snowman');
  ok(m.mods.poisonSnow === 1 && Math.round((m.maxHp / own.maxHp) * 100) === 97, 'matsch: the twist is road salt in the snowballs, paid for with 3 % less mass');
  const shots = projs(m);
  ok(shots.length > 0 && shots.every((p) => p.model !== 'snowball') && shots.some((p) => p.model === 'slush' && p.id.startsWith('snowball')), 'matsch: his snowballs look like slush and still count as snowballs');
  // a snowball that hits leaves road salt that stings; the own snowman's does not
  const throwAt = (a: ReturnType<typeof D>) => { const w = arena(a, D(), 3.2); let stung = 0; for (let i = 0; i < 90; i++) { step(w, i === 0 ? PRESS.spB! : 0, 0); stung = Math.max(stung, w.f[1].poison); } return { stung, hit: w.f[1].hp < w.defs[1].maxHp }; };
  const sm = throwAt(m), so = throwAt(own);
  ok(sm.hit && sm.stung > 0 && so.hit && so.stung === 0, `matsch: his snowball stings (${sm.stung} frames), the own one does not`);
  // the same fight twice is the same fight: nothing of him lives outside the simulation
  const fightHash = () => { const w = createWorld([m, foeDef(MATSCH_FOE)], { time: 30 }, 99), A = new Cpu(0, 0.7, STYLES.balanced, 3), B = new Cpu(1, 0.7, STYLES.balanced, 8); for (let i = 0; i < 30 * 60; i++) step(w, A.next(w), B.next(w)); return hashWorld(w); };
  ok(fightHash() === fightHash(), 'matsch: a mirror fight plays the same twice (deterministic)');
  // ------------------------------------------------------------------ hidden: not on the grid, not a traveller, not in the balance lists
  ok(!(CELLS as readonly string[]).includes(MATSCH) && !(KITS as string[]).includes(MATSCH) && !TRAVELLERS.includes(MATSCH), 'matsch: not one of the eighteen cells, not a kit, not a traveller');
  ok(!unlocked(MATSCH, []) && !unlocked(MATSCH, ['steve', 'santa']) && unlocked(MATSCH, [MATSCH]), 'matsch: locked until he is beaten');
  ok(unlocked('paul', []) && unlocked('steve', []) && !unlocked('santa', []), 'matsch: the other unlocks did not change');
  // ------------------------------------------------------------------ the encounter
  const t = atBonfire(s);
  ok(t.stops.length === 2 && stopNow(t)?.kind === 'fight' && t.stops[1].kind === 'boss', 'matsch: at the bonfire the trip has one fight before Harald');
  ok(slushDue(t), 'matsch: no continue, the last stop before the bonfire: he is due');
  const used = atBonfire(s); used.continues = 1;
  ok(!slushDue(used), 'matsch: a trip with a continue never meets him');
  const early = newTrip(s, 'own', 5); ok(!slushDue(early), 'matsch: not at the start of the trip');
  const glacier = newTrip(s, 'own', 5); while (glacier.places[glacier.place] !== 'glacier') { glacier.at = glacier.stops.length; travel(glacier, options(glacier).find((o) => o.by === 'plane' && !o.detour)!); }
  glacier.at = glacier.stops.findIndex((x) => x.kind === 'boss') - 1;
  ok(!slushDue(glacier), 'matsch: not before the boss of an earlier place');
  const boss = atBonfire(s); boss.at = 1; ok(!slushDue(boss), 'matsch: not at Harald himself');
  // walking: a fight on the road comes first, he waits for the fight right before Harald
  const walk = newTrip(s, 'karen', 9); while (walk.places[walk.place] !== 'easter') { walk.at = walk.stops.length; travel(walk, options(walk).find((o) => o.by === 'foot')!); }
  ok(walk.stops.length === 3 && !slushDue(walk) && (walk.at = 1, slushDue(walk)), 'matsch: on foot he skips the road fight and waits for the last one before Harald');
  for (const who of TRAVELLERS) ok(slushDue(atBonfire(s, who)), `matsch: ${who} can meet him`);
  // he drips in once
  const day = t.day, mass = (t.mass = 0.62), next = stopNow(t)!.foe;
  slushIn(t);
  ok(stopNow(t)?.foe === MATSCH && stopNow(t)?.tag === 'slush' && t.stops[t.at + 1]?.foe === next, 'matsch: he comes before the fight that was next');
  ok(!slushDue(t), 'matsch: once per trip');
  const plan = fightPlan(t);
  ok(plan.foe === MATSCH && plan.rival && !plan.boss && plan.def.costume === 'matsch' && plan.def.mods.poisonSnow === 1, 'matsch: the trip fights him as a rival, with his road salt');
  // losing costs nothing
  const w = createWorld([playerDef(s, t), plan.def], { time: 99 }, 7); w.frame = 1800; w.f[0].hp = 0; w.winner = 1;
  const lose = structuredClone(t); slushLost(lose, w);
  ok(lose.continues === 0 && lose.day === day && lose.mass === mass && stopNow(lose)?.foe === next && !slushDue(lose), 'matsch: losing to him uses no continue, no day, no mass, and the trip goes on with the next fight');
  // winning: no day either (a tag), on to the same fight, and the unlock and the trophy
  const win = structuredClone(t); w.f[0].hp = w.defs[0].maxHp * 0.5; w.f[1].hp = 0; w.winner = 0; won(win, w, 10);
  ok(win.day === day && win.continues === 0 && stopNow(win)?.foe === next, 'matsch: beating him costs no day either');
  const medal = MEDALS.find((x) => x.id === 'matsch');
  ok(!!medal && medal.secret && medal.part === 2 && medal.test({ w, me: 0, foe: MATSCH, won: true, mode: 'arena', trip: win }, s) && !medal.test({ w, me: 0, foe: 'klaus', won: true, mode: 'arena', trip: win }, s), 'matsch: a secret trophy for beating him');
  // ------------------------------------------------------------------ what he says
  const long: string[] = [];
  for (const who of TRAVELLERS) {
    const talk = MATSCH_TALK[who]?.(t) ?? [];
    ok(talk.length === 5 && talk.every((l, i) => l.me === (i % 2 === 1) && l.text.en && l.text.de), `matsch: a dialogue of his own with ${who}`);
    for (const l of talk) for (const x of [l.text.en, l.text.de]) if (x.length > LINE_MAX) long.push(x);
  }
  ok(!long.length, `matsch: every line fits the dialogue box${long.length ? `: ${long[0]}` : ''}`);
  ok([...MATSCH_FOE.intro, ...MATSCH_FOE.win, ...MATSCH_FOE.lose].every((l) => l.en && l.de) && MATSCH_FOE.win.length >= 3, 'matsch: intro, win and lose lines in both languages');
  // ------------------------------------------------------------------ saves: the unlock lives in save.beaten, old saves load
  const old = JSON.parse(JSON.stringify(defaults())) as Partial<Save>; delete (old as Record<string, unknown>).marks; old.beaten = ['steve', 'santa'];
  const up = upgrade(old);
  ok(!unlocked(MATSCH, up.beaten) && up.beaten.length === 2 && Array.isArray(up.marks), 'matsch: an old save loads, keeps its bosses and has him locked');
  const got = upgrade(JSON.parse(JSON.stringify({ ...defaults(), beaten: ['steve', MATSCH] })) as Partial<Save>);
  ok(unlocked(MATSCH, got.beaten) && unlocked('steve', got.beaten), 'matsch: a stored unlock survives saving and loading');
}
