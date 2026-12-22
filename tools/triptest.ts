// Checks of the trip north (src/game/trip.ts): it can be finished, the day budget works, CO₂ warms the fights and
// certificates do not, every event and every fight of the route can be set up. Called from tools/test.ts.
import { defaults } from '../src/game/save.ts';
import { BUDGET, choices, choose, CONTINUE_DAYS, canContinue, co2Paper, fightPlan, isLastPlace, lost, newTrip, options, PLACES, playerDef, rewards, ROUTE, stopNow, thawOf, travel, won, type Option, type Travel, type Trip } from '../src/game/trip.ts';
import { createWorld } from '../src/sim/world.ts';
import { step } from '../src/sim/step.ts';
import type { World } from '../src/sim/types.ts';
import { dialogue, ENDINGS, TRAVELLERS, WIN_QUOTES } from '../src/game/tripTexts.ts';
import { COSTUMES } from '../src/assets/costumes.ts';

type Ok = (c: unknown, name: string) => void;
const save = () => { const s = defaults(); s.settings.difficulty = 1; return s; };
/** a short real fight that the player wins on paper */
function fight(t: Trip, s = save()): World {
  const p = fightPlan(t), a = playerDef(s, t), w = createWorld([a, p.def], { time: 99, intro: 0, ...p.opts }, 3, [{ hp: a.maxHp * t.mass }, {}]);
  for (let i = 0; i < 90; i++) step(w, 0, 0);
  w.f[1].hp = 0; w.winner = 0; w.phase = 'over';
  return w;
}
/** plays a whole trip with one kind of transport, winning every fight and taking the first answer of every event */
function play(by: Travel | ((t: Trip) => Travel), seed = 11): { t: Trip; fights: number; errors: string[] } {
  const s = save(), t = newTrip(s, 'own', seed); let fights = 0; const errors: string[] = [];
  for (let guard = 0; guard < 80 && !t.done; guard++) {
    const stop = stopNow(t);
    if (!stop) { const o = options(t), want = typeof by === 'function' ? by(t) : by, pick: Option = o.find((x) => x.by === want && !x.detour) ?? o[0]; if (!pick) { errors.push('no way on'); break; } travel(t, pick); continue; }
    if (stop.kind === 'event') { const c = choices(t, stop.event!).find((x) => (x.coal ?? 0) <= t.coal) ?? choices(t, stop.event!).at(-1)!; const at = t.at; choose(t, stop.event!, c, s); if (t.at !== at + 1) errors.push(`event ${stop.event} did not end`); continue; }
    try { const w = fight(t, s); const got = rewards(t, w).reduce((a, b) => a + b.coal, 0); won(t, w, got); fights++; } catch (e) { errors.push(`${stop.foe}: ${(e as Error).message}`); break; }
  }
  return { t, fights, errors };
}

export function tripChecks(ok: Ok): void {
  { // a trip by train can be finished, with fights at every place and Harald at the end
    const { t, fights, errors } = play('train');
    ok(!errors.length, `the trip runs without errors (${errors.join(', ')})`);
    ok(t.done === 'won', `a trip by train can be finished (${t.done}, day ${t.day})`);
    ok(fights >= 10 && fights <= 16, `a trip has 10 to 16 fights (${fights})`);
    ok(ROUTE.every((p) => t.places.includes(p)), 'the trip visits every place of the route');
    ok(isLastPlace(t), 'the trip ends at the Easter bonfire');
  }
  { // the day budget: on foot all the way is too slow, by plane there is time left
    const foot = play('foot'), plane = play('plane');
    ok(foot.t.done === 'spring', `walking all the way is too slow: spring comes (${foot.t.done}, day ${foot.t.day})`);
    ok(plane.t.done === 'won' && plane.t.day <= BUDGET - 10, `by plane the trip arrives early (${plane.t.done}, day ${plane.t.day})`);
    ok(plane.t.co2 > 3 && foot.t.co2 === 0, `planes make CO₂, feet do not (${plane.t.co2}, ${foot.t.co2})`);
    const mix = play((t) => (t.legs.length < 2 ? 'foot' : 'train'));
    ok(mix.t.done === 'won', `two legs on foot and the rest by train can be done in time (${mix.t.done}, day ${mix.t.day})`);
    const coal = (by: Travel | ((t: Trip) => Travel)) => [1, 2, 3, 4, 5, 6].reduce((n, seed) => n + play(by, seed).t.coal, 0), walk = coal((t) => (t.legs.length < 2 ? 'foot' : 'train')), rail = coal('train');
    ok(walk > rail * 1.05, `walking two legs pays more coal than the train (${walk} against ${rail})`);
  }
  { // CO₂ warms the fights; certificates only change the paper
    const s = save(), t = newTrip(s, 'own', 5), cold = thawOf(t, 'suburb')!;
    t.co2 = 3; const warm = thawOf(t, 'suburb')!;
    ok(warm.at > cold.at + 0.2 && warm.rate > cold.rate * 1.5, `CO₂ raises thaw.at and its rate (${cold.at} -> ${warm.at}, ${cold.rate.toFixed(5)} -> ${warm.rate.toFixed(5)})`);
    t.coal = 500; t.stops = [{ kind: 'event', event: 'indulgence' }]; t.at = 0;
    choose(t, 'indulgence', choices(t, 'indulgence').find((c) => c.id === 'big')!, s);
    ok(co2Paper(t) < t.co2 && thawOf(t, 'suburb')!.at === warm.at, `certificates lower the meter, not the thaw (${co2Paper(t)} on paper, ${t.co2} real)`);
    ok(fightPlan({ ...t, stops: [{ kind: 'fight', foe: 'janitor' }], at: 0 }).opts.thaw!.at === warm.at, 'the fight gets the thaw of the trip');
    ok(thawOf(t, 'training') === undefined, 'the freezer does not thaw');
  }
  { // continues cost days; close to April there is none
    const s = save(), t = newTrip(s, 'own', 9), w = fight(t, s); w.winner = 1;
    const d = t.day; lost(t, w); ok(t.day === d + CONTINUE_DAYS && t.at === 0, 'a continue costs three days and repeats the fight');
    t.day = BUDGET - 1; ok(!canContinue(t), 'no continue when it would reach April');
    lost(t, w); ok(t.done === 'spring', 'losing after the last day means spring');
  }
  { // the same seed makes the same trip
    const a = play('train', 77), b = play('train', 77);
    ok(JSON.stringify(a.t) === JSON.stringify(b.t), 'a trip is deterministic for its seed');
  }
  { // every event, every answer
    const s = save();
    for (const e of ['shop', 'indulgence', 'icecream', 'heatwave', 'hitchhiker', 'suitcase'] as const) {
      const t0 = newTrip(s, 'own', 3);
      for (const c of choices(t0, e)) {
        const t = newTrip(s, 'own', 3); t.coal = 300; t.stops = [{ kind: 'event', event: e }, { kind: 'fight', foe: 'paul' }]; t.at = 0;
        const o = choose(t, e, choices(t, e).find((x) => x.id === c.id)!, s);
        ok(t.at === 1 && !!o.text.en && !!o.text.de, `event ${e}/${c.id} resolves`);
      }
    }
    const t = newTrip(s, 'own', 3); t.coal = 0; t.stops = [{ kind: 'event', event: 'shop' }]; t.at = 0;
    const c = choices(t, 'shop')[0]; choose(t, 'shop', c, s); ok(t.at === 0 && t.coal === 0, 'without coal Ruprecht sells nothing');
  }
  { // every opponent of the route can be set up, for every roster character as the player
    const s = save(); let bad = '';
    for (const who of ['own', 'bernd', 'karen', 'harry', 'frostine', 'klaus', 'steve', 'bunny']) {
      for (const p of Object.values(PLACES)) for (const foe of [...p.foes, p.boss, 'steve', 'karen', 'klaus']) {
        const t = newTrip(s, who, 1); t.stops = [{ kind: foe === p.boss ? 'boss' : 'fight', foe }]; t.at = 0;
        try { const w = fight(t, s); if (!(w.defs[1].maxHp > 0) || !(w.defs[0].maxHp > 0)) bad = `${who} vs ${foe}`; } catch (e) { bad = `${who} vs ${foe}: ${(e as Error).message}`; }
      }
    }
    ok(!bad, `every fight of the route can be set up (${bad})`);
    const t = newTrip(s, 'own', 1); ok(stopNow(t)?.kind === 'fight' && options(t).length === 3, 'the trip starts with a fight, and from the suburb there are three ways on');
  }
  {
    // texts: every boss and rival talks to every traveller, everybody who can arrive has an ending and something to say after a win
    const s = defaults(), full = (x: { en: string; de: string }) => !!x.en.trim() && !!x.de.trim();
    const rivals = [...new Set([...Object.values(PLACES).map((p) => p.boss), 'karen', 'steve', 'klaus'])];
    const missing: string[] = [];
    for (const who of TRAVELLERS) {
      const t = newTrip(s, who, 3);
      for (const foe of rivals) { const l = dialogue(foe, t); if (l.length < 4 || !l.every((x) => full(x.text)) || !l.some((x) => x.me) || !l.some((x) => !x.me)) missing.push(`${foe}->${who}`); }
      if (!ENDINGS[who] || !full(ENDINGS[who].title) || !full(ENDINGS[who].text)) missing.push(`ending ${who}`);
      if ((WIN_QUOTES[who] ?? []).filter(full).length < 3) missing.push(`quotes ${who}`);
    }
    ok(!missing.length, `every rival has a dialogue for every traveller, every traveller an ending and win quotes (${missing.join(', ')})`);
    const foes = ['janitor', 'apres', 'icecream', 'tourist', 'heater'];
    ok(foes.every((id) => !!COSTUMES[id as keyof typeof COSTUMES]?.build), 'the five people of the trip are dressed');
  }
}
