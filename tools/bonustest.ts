// Checks of the bonus stage "Private Jet" (src/game/bonus.ts): the computer smashes the jet and the stage ends cleanly,
// the jet stays where it is parked, the score grows with the damage, and on the trip the airfield comes once, never
// first, and pays coal and takes CO₂ off the counter. Called from tools/test.ts.
//   node --experimental-strip-types tools/bonustest.ts [-v] prints what the computer manages with every fighter
import { Cpu, STYLES } from '../src/game/ai.ts';
import { BONUS_TIME, BONUS_WALL, bonusResult, holdJet, JET_HP, JET_X, jetDef, noFilms, PLAYER_MAX, score, STEPS, stepsAt } from '../src/game/bonus.ts';
import { HintWatch } from '../src/game/hints.ts';
import { kitStyle } from '../src/game/roster.ts';
import { defaults } from '../src/game/save.ts';
import { airfieldReward, choices, choose, newTrip, options, stopNow, travel, type Trip } from '../src/game/trip.ts';
import { STARTER, buildDef } from '../src/sim/loadout.ts';
import { KITS, kitDef } from '../src/sim/moves/roster.ts';
import { step } from '../src/sim/step.ts';
import type { FighterDef, World } from '../src/sim/types.ts';
import { createWorld } from '../src/sim/world.ts';

type Ok = (c: unknown, name: string) => void;

/** one bonus stage, played by the computer at this level; returns the world at the end and what went wrong on the way */
export function smash(def: FighterDef, level: number, seed: number, style = STYLES.balanced): { w: World; frames: number; moved: number; hurt: number; behind: number } {
  const w = createWorld([noFilms(def), jetDef()], { time: BONUS_TIME, wall: BONUS_WALL, intro: 1, noPiles: true }, seed), cpu = new Cpu(0, level, style, seed);
  holdJet(w);
  let frames = 0, moved = 0, behind = 0;
  for (; frames < (BONUS_TIME + 14) * 60 && w.phase !== 'over'; frames++) {
    step(w, cpu.next(w), 0); holdJet(w);
    const j = w.f[1]; if (j.x !== JET_X || j.y !== 0) moved++;
    if (w.f[0].x > PLAYER_MAX) behind++;
  }
  return { w, frames, moved, hurt: w.f[0].stats.taken, behind };
}
const who = (id: string): FighterDef => (id === 'own' ? buildDef('you', 'You', { ...STARTER, armR: 'chainsaw' }) : kitDef(id as never));
const styleOf = (id: string) => (id === 'own' ? STYLES.balanced : kitStyle(id) ?? STYLES.balanced);

export function bonusChecks(ok: Ok): void {
  { // the computer plays the stage with everybody: it ends, the jet does not move, nobody is hurt
    const bad: string[] = [];
    for (const id of ['own', ...KITS]) {
      const r = smash(who(id), 0.9, 7, styleOf(id)), res = bonusResult(r.w);
      if (r.w.phase !== 'over') bad.push(`${id}: no end (${r.w.phase})`);
      if (r.moved) bad.push(`${id}: the jet moved ${r.moved} times`);
      if (r.behind) bad.push(`${id}: the player got behind the jet ${r.behind} times`);
      if (r.hurt > 0) bad.push(`${id}: the player lost ${r.hurt}`);
      if (!(res.dmg > 0)) bad.push(`${id}: no damage`);
      if (r.w.winner === 1) bad.push(`${id}: the jet won`);
    }
    ok(!bad.length, `the bonus stage ends cleanly with every fighter (${bad.join(', ')})`);
  }
  { // the score
    const a = score(JET_HP * 0.3, false, 0), b = score(JET_HP * 0.7, false, 0), c = score(JET_HP, true, 6), d = score(JET_HP, true, 0);
    ok(a.euros < b.euros && b.euros < d.euros && d.euros < c.euros, `more damage and time left give more euros (${a.euros} < ${b.euros} < ${d.euros} < ${c.euros})`);
    ok(a.coal < b.coal && b.coal < d.coal && d.coal < c.coal, `and more coal (${a.coal} < ${b.coal} < ${d.coal} < ${c.coal})`);
    ok(a.co2 < b.co2 && b.co2 <= c.co2 && c.co2 > 0, `and more CO₂ that will not fly (${a.co2} < ${b.co2} <= ${c.co2})`);
    ok(stepsAt(0) === 0 && stepsAt(1) === STEPS.length && stepsAt(0.5) > stepsAt(0.2), 'the jet breaks in steps');
    ok(score(0, false, 0).euros === 0 && score(0, false, 0).steps === 0, 'an untouched jet costs nothing');
  }
  { // the one-time hint of the bonus stage comes a moment after GO, and only there
    const asked = (defs: [FighterDef, FighterDef]) => {
      const w = createWorld(defs, { time: BONUS_TIME, wall: BONUS_WALL, intro: 1, noPiles: true }, 3), h = new HintWatch([0], () => false);
      for (let i = 0; i < 90; i++) { step(w, 0, 0); holdJet(w); h.tick(w); }
      return h.queue.map((a) => a.id);
    };
    ok(asked([who('own'), jetDef()]).includes('jet') && !asked([who('own'), who('own')]).includes('jet'), 'the bonus stage explains itself once, other fights do not');
  }
  { // a film would show the owner in the jet's place: the Rage level 3 of everybody hits without it, and harder
    const d = noFilms(who('own')), r3 = d.moves.rage3, orig = who('own').moves.rage3;
    ok(!!r3 && r3.hits.every((h) => !h.cine) && r3.hits[0].dmg > orig!.hits[0].dmg, 'no finishing films in the bonus stage');
  }
  { // on the trip: the airfield comes once, never at the first stop
    const s = defaults(); let met = 0, first = 0, twice = 0; const N = 60;
    for (let seed = 1; seed <= N; seed++) {
      const t = newTrip(s, 'own', seed); let n = 0, k = 0;
      for (let guard = 0; guard < 12 && options(t).length; guard++) {
        for (const st of t.stops) if (st.kind === 'event') { if (st.event === 'airfield') { n++; if (k === 0) first++; } k++; }
        const o = options(t); travel(t, o[guard % 2 ? 1 : 0]);
      }
      for (const st of t.stops) if (st.kind === 'event' && st.event === 'airfield') n++;
      if (n >= 1) met++; if (n > 1) twice++;
    }
    ok(met >= N * 0.8 && !first && !twice, `most trips meet the airfield once, never first (${met}/${N}, ${first} first, ${twice} twice)`);
  }
  { // the reward: coal by the damage, CO₂ off the counter, never below zero
    const s = defaults(), t: Trip = newTrip(s, 'own', 4); t.co2 = 1.8; t.coal = 10; t.stops = [{ kind: 'event', event: 'airfield' }, { kind: 'fight', foe: 'paul' }]; t.at = 0;
    const o = choose(t, 'airfield', choices(t, 'airfield').find((c) => c.id === 'smash')!, s);
    ok(o.bonus && t.at === 1, 'smashing it starts the bonus stage and ends the event');
    const r = airfieldReward(t, score(JET_HP, true, 5));
    ok(r.coal > 30 && t.coal === 10 + r.coal && t.co2 < 1.8 && r.co2 > 0, `a wreck pays coal and takes CO₂ off (${r.coal} coal, -${r.co2} t, now ${t.co2} t)`);
    t.co2 = 0.1; airfieldReward(t, score(JET_HP, true, 5)); ok(t.co2 === 0, 'the CO₂ does not go below zero');
    const t2 = newTrip(s, 'own', 4); t2.stops = [{ kind: 'event', event: 'airfield' }]; t2.at = 0;
    const o2 = choose(t2, 'airfield', choices(t2, 'airfield').find((c) => c.id === 'leave')!, s);
    ok(!o2.bonus && t2.at === 1 && !!o2.text.de, 'walking on is allowed');
    void stopNow;
  }
}

if (process.argv[1]?.endsWith('bonustest.ts')) {
  const lv = Number(process.argv.find((a) => a.startsWith('level='))?.slice(6) ?? 0.9);
  for (const id of ['own', ...KITS]) {
    const rows = [1, 2, 3].map((seed) => { const r = smash(who(id), lv, seed, styleOf(id)); return bonusResult(r.w); });
    console.log(`${id.padEnd(9)} ${rows.map((r) => `${Math.round(r.frac * 100)}%${r.perfect ? ` P${r.left}` : ''} c${r.maxCombo}`).join('  ')}`);
  }
  let pass = 0; const fails: string[] = []; bonusChecks((c, n) => { if (c) pass++; else fails.push(n); });
  console.log(`${pass} ok`, fails.length ? `\nFAIL:\n${fails.join('\n')}` : '');
}
