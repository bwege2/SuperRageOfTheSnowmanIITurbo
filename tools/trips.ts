// Whole trips north played by the computer: how often does a player of a certain level arrive before spring, on which day,
// with how many continues, how much coal and CO₂, and who stops the trips that fail?
//   node tools/trips.ts [level=0.2,0.45,0.7] [policy=train,plane,foot,mix] [diff=1] [n=16] [who=own]
import { Cpu, STYLES } from '../src/game/ai.ts';
import { defaults } from '../src/game/save.ts';
import { autoTravel, canContinue, choices, choose, affordable, fightPlan, lost, newTrip, offers, playerDef, rewards, settle, startRage, stopNow, takePerk, travel, won, type Travel } from '../src/game/trip.ts';
import { step } from '../src/sim/step.ts';
import { createWorld } from '../src/sim/world.ts';

const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d;
const levels = arg('level', '0.2,0.45,0.7').split(',').map(Number), policies = arg('policy', 'train,mix,plane').split(',') as (Travel | 'mix')[];
const diff = Number(arg('diff', '1')) as 0 | 1 | 2, N = Number(arg('n', '16')), who = arg('who', 'own');
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0).toFixed(1);

for (const lv of levels) for (const policy of policies) {
  const days: number[] = [], conts: number[] = [], coal: number[] = [], co2: number[] = [], fights: number[] = [], mins: number[] = [];
  const by: Record<string, number> = {}; let wins = 0;
  for (let i = 0; i < N; i++) {
    const s = defaults(); s.runs = 5; s.settings.difficulty = diff; s.loadout.armR = 'bat';
    const t = newTrip(s, who, 1000 + i * 7919); let time = 0, guard = 0;
    while (!t.done && guard++ < 80) {
      const st = stopNow(t);
      if (!st) { travel(t, autoTravel(t, policy)); continue; }
      if (st.kind === 'event') {
        // the computer takes the first thing it can pay for, a present before anything else
        const list = choices(t, st.event!), c = list.find((x) => x.perk && affordable(t, x)) ?? list.find((x) => x.id !== 'leave' && x.id !== 'sweat' && affordable(t, x)) ?? list[list.length - 1];
        choose(t, st.event!, c, s); continue;
      }
      const plan = fightPlan(t), a = playerDef(s, t);
      const w = createWorld([a, plan.def], plan.opts, i * 91 + t.at * 7 + t.place * 131 + t.continues, [{ hp: a.maxHp * t.mass, rage: startRage(t) }, {}]);
      const A = new Cpu(0, lv, STYLES.balanced, i), B = new Cpu(1, plan.level, plan.style, i + 9);
      while (w.phase !== 'over') step(w, A.next(w), B.next(w));
      time += w.frame / 3600;
      if (w.winner === 0) { won(t, w, rewards(t, w).reduce((x, y) => x + y.coal, 0)); if (!t.done) { const o = offers(t); if (o[0]) takePerk(t, o[0], s); } }
      else { by[plan.foe] = (by[plan.foe] ?? 0) + 1; if (canContinue(t)) lost(t, w); else { lost(t, w); t.done = 'spring'; } }
    }
    if (t.done === 'won') { wins++; days.push(t.day); }
    conts.push(t.continues); fights.push(t.kos); co2.push(t.co2); mins.push(time); coal.push(settle(s, t));
  }
  const stops = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', ');
  console.log(`level ${lv} ${policy.padEnd(5)} diff ${diff}: arrived ${wins}/${N} (day ${avg(days)}), fights won ${avg(fights)}, continues ${avg(conts)}, coal ${avg(coal)}, CO₂ ${avg(co2)} t, ${avg(mins)} min of fighting | lost to: ${stops}`);
}
