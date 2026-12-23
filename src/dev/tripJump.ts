// Jumps into the trip north: /?go=trip&view=choose&who=karen&legs=train,plane&co2=2.4&seed=3
// views: pick (the select screen) | intro | choose | fight | challenger (a second player presses a button after &delay= ms) | event (&event=indulgence) | boss | rival | quote | continue | spring | quit | ending
// &legs=plane,train,foot,detour travels that far first (every stop of a place counts as done), &day=, &co2=, &offset=, &coal=, &perks=a,b, &pick=plane flies off by itself
// view=rival&foe=santa: any rival, the bosses with their boss dialogue; &tag=road overrides the stop tag, &buses=3 counts as three rail replacement buses so far
// Matsch, the secret: view=fight&legs=plane,plane,plane,plane meets him for real; view=unlock (&again=1) and view=drip show what comes after him
import { save } from '../game/save.ts';
import { newTrip, options, PLACES, travel, type EventId, type StopTag, type Travel } from '../game/trip.ts';
import { app } from '../ui/app.ts';
import { wait } from '../ui/dom.ts';
import { menuScreen } from '../ui/screens/menu.ts';
import { continueScreen, quoteScreen } from '../ui/screens/tripScreens.ts';
import { Journey } from '../ui/trip.ts';

export async function tripJump(q: URLSearchParams): Promise<void> {
  const view = q.get('view') ?? 'pick';
  if (view === 'pick') { await app.go(() => menuScreen()); await wait(100); Journey.start(); return; }
  const tp = newTrip(save, q.get('who') ?? 'own', Number(q.get('seed') ?? 7));
  for (const by of (q.get('legs') ?? '').split(',').filter(Boolean) as Travel[]) {
    tp.day += tp.stops.filter((s) => s.kind !== 'event' && !s.tag).length; tp.kos += tp.stops.filter((s) => s.kind !== 'event').length; tp.at = tp.stops.length;
    const o = options(tp).find((x) => (by === ('detour' as Travel) ? !!x.detour : x.by === by && !x.detour)); if (o) travel(tp, o);
  }
  const num = (k: string, f: (v: number) => void) => { if (q.has(k)) f(Number(q.get(k))); };
  num('day', (v) => { tp.day = v; }); num('co2', (v) => { tp.co2 = v; }); num('offset', (v) => { tp.offset = v; }); num('coal', (v) => { tp.coal = v; }); num('mass', (v) => { tp.mass = v; });
  if (q.has('perks')) tp.perks = q.get('perks')!.split(',');
  for (let i = 0; i < Number(q.get('buses') ?? 0); i++) tp.legs.push({ from: 'suburb', to: 'ski', by: 'train', day: tp.day, days: 3, co2: 0.06, news: [{ id: 'sev', text: { en: '', de: '' } }] });
  const j = new Journey(tp); Object.assign(globalThis, { __trip: tp });
  const at = (k: string) => { const i = tp.stops.findIndex((s) => s.kind === k); if (i >= 0) tp.at = i; };
  switch (view) {
    case 'intro': await app.go(() => j.map('intro')); break;
    case 'choose': {
      tp.at = tp.stops.length; await app.go(() => j.map('choose'));
      if (q.has('pick')) { await wait(Number(q.get('delay') ?? 900)); document.querySelector<HTMLElement>(`.tm-card.by-${q.get('pick')}${q.get('pick') === 'plane' ? ':not(.detour)' : ''}`)?.click(); }
      break;
    }
    case 'fight': await j.next(); break;
    case 'challenger': await j.next(); await wait(Number(q.get('delay') ?? 4000)); (await import('../ui/challenger.ts')).challenge.force = true; break;
    case 'event': at('event'); if (q.has('event')) tp.stops[tp.at].event = q.get('event') as EventId; await j.next(); break;
    case 'boss': at('boss'); await j.next(); break;
    case 'rival': {
      const foe = q.get('foe') ?? 'karen', home = Object.values(PLACES).find((p) => p.boss === foe), boss = !!home && !q.has('tag');
      // a boss waits at his own place: the plate and the stage say where
      if (boss && home.id !== tp.places[tp.place]) { tp.places.push(home.id); tp.place = tp.places.length - 1; }
      const tag = (q.get('tag') ?? ({ steve: 'diversion', klaus: 'blockade' } as Record<string, StopTag>)[foe] ?? 'sev') as StopTag;
      tp.stops.splice(tp.at, 0, boss ? { kind: 'boss', foe } : { kind: 'fight', foe, stage: tag === 'diversion' ? 'market' : 'suburb', tag }); await j.next(); break;
    }
    case 'quote': await app.go(() => quoteScreen(tp.who, null, () => {})); break;
    case 'unlock': { const m = await import('../ui/matsch.ts'); await app.go(() => m.slushBeaten(!q.has('again'), () => {})); break; }
    case 'drip': { const m = await import('../ui/matsch.ts'); await app.go(() => m.slushWon(null, () => {})); break; }
    case 'continue': await app.go(() => continueScreen(tp, q.get('foe') ?? 'janitor', null, () => {}, () => {})); break;
    case 'spring': tp.done = 'spring'; await j.next(); break;
    case 'quit': tp.done = 'quit'; await j.next(); break;
    case 'ending': tp.done = 'won'; tp.places.push('easter'); tp.place = tp.places.length - 1; await j.next(); break;
  }
}
