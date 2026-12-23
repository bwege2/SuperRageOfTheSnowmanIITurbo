// Direct jumps to a screen: /?go=menu|shop|arena|tutorial|training|versus|cpu|perk|result|options|controls|moves|title&lang=de&coal=500
// The move list of a roster character: /?go=moves&who=bunny&tab=1
// The bonus stage: /?go=bonus&who=karen
// A fight between two: /?go=duel&a=chad&b=karen&stage=6&thaw=0.6 (thaw of the floor 0..1, for stages that can thaw)
import { audio } from '../audio/engine.ts';
import { patchNotesScreen, seasonPassScreen } from '../ui/screens/extras.ts';
import { app } from '../ui/app.ts';
import { Arena } from '../ui/arena.ts';
import { save } from '../game/save.ts';
import { newRun, offers } from '../game/run.ts';
import { FOES } from '../game/opponents.ts';
import { buildDef } from '../sim/loadout.ts';
import { isKit, kitDef } from '../sim/moves/roster.ts';
import { menuScreen, titleScreen } from '../ui/screens/menu.ts';
import { controlsScreen, optionsScreen } from '../ui/screens/options.ts';
import { moveScreen } from '../ui/screens/moves.ts';
import { perkScreen } from '../ui/screens/perk.ts';
import { resultScreen } from '../ui/screens/result.ts';
import { shopScreen } from '../ui/screens/shop.ts';
import { duel, versusSetup } from '../ui/screens/versus.ts';
import { trainingRoom } from '../ui/training.ts';
import { startTutorial } from '../ui/tutorial.ts';
import { creditsScreen } from '../ui/screens/credits.ts';
import { MEDALS } from '../game/achievements.ts';
import { medalScreen } from '../ui/medals.ts';
import { onlineScreen } from '../ui/screens/online.ts';
import { wait } from '../ui/dom.ts';
import { auto } from '../ui/players.ts';
import { FightMode } from '../ui/fightMode.ts';

/** the soak test goes shopping: looks at random shelves, buys something, wears something, and back into the arena */
let shopping = 0;
function errand(screen: string, log: string[]): boolean {
  const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)], any = (l: HTMLElement[]) => l[Math.floor(Math.random() * l.length)];
  if (screen.includes('result')) { any(all('.result .btn').slice(0, 2))?.click(); log.push('result: click'); return true; }
  if (screen.includes('tev-shop')) return false; // the travelling shop of the trip is an event: the trip clicker handles it
  if (!screen.includes('shop')) return false;
  if (++shopping % 9) { const x = shopping % 3 === 1 ? any(all('.ftab')) : any(all('.item')); x?.click(); log.push(`shop: ${x?.className.split(' ').slice(0, 2).join('.') ?? 'nothing'}`); return true; }
  all('.shop .btn').find((b) => /arena/i.test(b.textContent ?? ''))?.click(); log.push('shop: to the arena'); return true;
}

export async function jump(go: string, q: URLSearchParams): Promise<void> {
  Object.assign(globalThis, { auto, __audio: audio });
  if (q.has('lang')) save.settings.lang = q.get('lang') as 'en' | 'de'; if (q.has('coal')) save.coal = Number(q.get('coal')); if (q.has('free')) save.firstFree = true; if (q.has('beaten')) save.beaten = q.get('beaten')!.split(',');
  for (const kv of (q.get('wear') ?? '').split(',').filter(Boolean)) { const [k, v] = kv.split(':'); (save.loadout as unknown as Record<string, string>)[k] = v; }
  if (q.has('diff')) save.settings.difficulty = Number(q.get('diff')) as typeof save.settings.difficulty;
  // control schemes: &scheme=modern (player 1) or &scheme=modern,snowman, the buttons on the screen: &touch=on
  if (q.has('scheme')) { const [a, b] = q.get('scheme')!.split(','); save.settings.schemes = [a, b ?? 'classic'] as typeof save.settings.schemes; save.settings.touchScheme = a === 'modern' ? 'modern' : 'snowman'; }
  if (q.has('touch')) save.settings.touch = q.get('touch') as typeof save.settings.touch;
  // soak test: ?go=arena&auto=0.9&speed=6 plays and clicks through everything by itself
  if (q.has('auto')) {
    auto.level = Number(q.get('auto')); auto.speed = Number(q.get('speed') ?? 1); let n = 0; const log: string[] = []; (globalThis as unknown as { __log: string[] }).__log = log;
    setInterval(() => { if (app.busy) return; const m = app.mode; if (m instanceof FightMode) { if (m.run.speed !== auto.speed) m.run.speed = auto.speed; if (app.top === m.screen && m.w.phase === 'fight') return; } if (++n % 3 === 0) { if (errand(app.top?.el.className ?? '', log)) return; log.push(`${app.top?.el.className} ${document.querySelector('.is-focus')?.textContent?.slice(0, 40) ?? ''}`); app.nav('ok'); } }, 250);
  }
  const sub = async (f: () => void) => { await app.go(() => menuScreen()); await wait(100); f(); };
  switch (go) {
    case 'title': await app.go(() => titleScreen()); break; case 'menu': await app.go(() => menuScreen()); break; case 'shop': await app.go(() => shopScreen()); break;
    case 'arena': { const a = new Arena(); if (q.has('at')) a.run.at = Number(q.get('at')); if (q.has('foe')) a.run.nodes[a.run.at].foe = q.get('foe')!; if (q.has('perks')) a.run.perks = q.get('perks')!.split(','); await a.next(); break; }
    case 'tutorial': startTutorial(); await wait(3000); break; case 'training': await trainingRoom(); break; case 'school': await trainingRoom(undefined, true); break; case 'versus': await app.go(() => versusSetup(false)); break; case 'cpu': await app.go(() => versusSetup(true)); break;
    // thaw and weather (M3): &wx=0..5 picks like the versus bar (0 = the forecast of the stage, 5 = eternal winter), &thaw=0.6 starts there,
    // &rate=0 keeps it there, &weather=foehn|sleet|sunhole
    case 'duel': {
      await duel({ picks: [{ who: q.get('a') ?? 'chad', load: save.loadout }, { who: q.get('b') ?? 'karen', load: save.loadout }], cpu: Number(q.get('cpu') ?? 0.5), stage: Number(q.get('stage') ?? 0), best: 2, wins: [0, 0], wx: Number(q.get('wx') ?? 0) });
      const w = app.mode instanceof FightMode ? app.mode.w : null; if (!w) break;
      if (q.has('thaw') || q.has('rate')) { const at = Number(q.get('thaw') ?? w.thaw); w.opts.thaw = { at, rate: q.has('rate') ? Number(q.get('rate')) / 99 : w.opts.thaw?.rate ?? 0.75 / 99 }; w.thaw = at; }
      if (q.has('weather')) w.opts.weather = q.get('weather') as typeof w.opts.weather;
      break;
    }
    case 'perk': await sub(() => { const r = newRun(save); r.at = 2; app.open(perkScreen([{ label: { en: 'Prize money', de: 'Preisgeld' }, coal: 26 }, { label: { en: 'Perfect parries, show-off', de: 'Perfekte Paraden, Angeber' }, coal: 18 }], 44, offers(r), r, () => {})); }); break;
    case 'result': { const r = newRun(save); r.at = 5; r.kos = 5; r.perks = ['antifreeze', 'extra_scoop', 'yellow_snow']; r.time = 422; r.best = { combo: 9, dmg: 4210 }; await app.go(() => resultScreen(r, 231, { foe: FOES.karen, gaveUp: false }, { again() {}, shop() {}, menu() {} })); break; }
    case 'online': await app.go(() => onlineScreen()); break;
    // the trip north (M4): /?go=trip&view=choose&legs=train&co2=2, see src/dev/tripJump.ts
    case 'trip': await (await import('./tripJump.ts')).tripJump(q); break;
    // the bonus stage on its own: /?go=bonus&who=karen (own = the own snowman), &cpu=0.9 lets the computer smash it and wait on the tally
    case 'bonus': await (await import('../ui/bonus.ts')).bonusAlone(q.get('who') ?? 'own', () => void app.go(() => menuScreen()), q.has('cpu') ? Number(q.get('cpu')) : undefined); break;
    // the cold open of the trip: /?go=previously&t=12.5 stops at second 12.5 of it (for screenshots), &lang=de
    case 'previously': {
      const [{ previously }, { Journey }, { newTrip }] = await Promise.all([import('../ui/previously.ts'), import('../ui/trip.ts'), import('../game/trip.ts')]);
      const j = new Journey(newTrip(save, 'own', 7)); await app.go(() => previously(() => void app.go(() => j.map('intro'))));
      if (q.has('t')) await (globalThis as unknown as { __previously: { seek(t: number): Promise<void> } }).__previously.seek(Number(q.get('t')));
      break;
    }
    // the demo of the title screen: /?go=attract&stage=glacier&who=karen,chad
    case 'attract': { const w = q.get('who')?.split(','); await (await import('../ui/attract.ts')).attract(() => void app.go(() => titleScreen()), { stage: q.get('stage') ?? undefined, who: w?.length === 2 ? [w[0], w[1]] : undefined }); break; }
    case 'options': await sub(() => app.push(optionsScreen())); break; case 'controls': await sub(() => app.push(controlsScreen())); break; case 'notes': await sub(() => app.push(patchNotesScreen())); break; case 'pass': await sub(() => app.push(seasonPassScreen())); break; case 'credits': await sub(() => app.push(creditsScreen())); break;
    case 'medals': save.achievements = MEDALS.filter((_, i) => i % 3 === 0).map((m) => m.id); await sub(() => app.push(medalScreen())); break;
    case 'moves': { const who = q.get('who') ?? ''; await sub(() => app.push(moveScreen(isKit(who) ? kitDef(who) : buildDef('you', 'You', save.loadout), { tab: Number(q.get('tab') ?? 1) }))); break; }
  }
  await wait(Number(q.get('wait') ?? 500));
}
