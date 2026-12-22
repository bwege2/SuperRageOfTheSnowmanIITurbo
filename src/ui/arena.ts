// The roguelite run as a sequence of screens: fight -> presents -> fight -> ... -> puddle -> shop.
import { audio } from '../audio/engine.ts';
import { Cpu } from '../game/ai.ts';
import { pickOne, t, tr } from '../game/lang.ts';
import { ACTS, type Opponent } from '../game/opponents.ts';
import { perkOf, type Perk } from '../game/perks.ts';
import { addLoop, advance, aiLevel, currentDef, currentFoe, newRun, offers, playerDef, rewards, settle, startRage, takePerk, type Reward, type Run } from '../game/run.ts';
import { persist, save } from '../game/save.ts';
import type { World } from '../sim/types.ts';
import { app } from './app.ts';
import { FightMode } from './fightMode.ts';
import { Human } from './players.ts';
import type { SideInfo } from './hud.ts';
import { pauseScreen } from './screens/pause.ts';
import { perkScreen } from './screens/perk.ts';
import { resultScreen, winScreen } from './screens/result.ts';
import { menuScreen } from './screens/menu.ts';
import { shopScreen } from './screens/shop.ts';
import { award } from './medals.ts';

export const perkIcons = (ids: string[]): { icon: string; n: number }[] => { const m = new Map<string, number>(); for (const i of ids) m.set(perkOf(i).icon, (m.get(perkOf(i).icon) ?? 0) + 1); return [...m].map(([icon, n]) => ({ icon, n })); };
export const YOU: SideInfo = { name: '' };
export const playerInfo = (r: Run | null): SideInfo => ({ name: tr('YOU', 'DU'), title: r ? titleFor(save.wins, save.kos) : '', perks: perkIcons(r?.perks ?? []) });
function titleFor(wins: number, kos: number) {
  if (wins > 2) return tr('Climate Legend', 'Klimalegende'); if (wins > 0) return tr('Saved the World (Temporarily)', 'Weltretter (befristet)');
  if (kos > 60) return tr('Court-Appointed Snowman', 'Gerichtsbekannter Schneemann'); if (kos > 25) return tr('Repeat Offender', 'Wiederholungstäter'); if (kos > 8) return tr('Local Problem', 'Problem im Viertel'); if (kos > 0) return tr('Promising Youth', 'Hoffnungsvoller Nachwuchs');
  return tr('Fresh Snow', 'Neuschnee');
}

export class Arena {
  readonly run: Run; private foe!: Opponent;
  constructor() { this.run = newRun(save); }
  static start(): void { void new Arena().next(); }

  async next(): Promise<void> {
    const r = this.run, n = r.nodes[r.at]; this.foe = currentFoe(r);
    await app.go(async () => {
      const a = playerDef(save, r), b = currentDef(r), foe = this.foe, act = ACTS[n.act - 1], lv = aiLevel(r);
      const m = await FightMode.create({
        defs: [a, b], info: [playerInfo(r), { name: foe.name, title: foe.title }], stage: n.stage, music: n.music, foe, boss: n.boss, voices: ['snowman', foe.voice], heat: n.foe === 'sun' ? 1 : r.loop > 0 ? 0.4 : 0,
        opts: { time: n.boss ? 120 : 99, heat: n.foe === 'sun' ? 1 : 0 }, start: [{ hp: a.maxHp * r.mass, rage: startRage(r) }, {}], intro: 'story',
        tag: n.ambush ? tr('AMBUSH', 'ÜBERFALL') : () => `${act ? t(act.name) : t(tr('Basement', 'Keller'))} · ${r.at + 1}/${r.nodes.length}${r.loop ? ` · +${r.loop}°` : ''}`,
        sources: () => [new Human(), new Cpu(1, lv, foe.style, r.seed + r.at * 17)],
        onEnd: (w, fm) => this.end(w, fm),
        onPause: (fm) => app.push(pauseScreen(fm, { quit: tr('Give up', 'Aufgeben'), onQuit: () => this.lose(fm.w, true), defs: fm.o.defs })),
      });
      return m.screen;
    });
  }
  private end(w: World, m: FightMode): void {
    const r = this.run, n = r.nodes[r.at];
    award({ w, me: 0, foe: n.foe, boss: n.boss, won: w.winner === 0, mode: 'arena' });
    if (w.winner !== 0) { this.lose(w, false, m.photo); return; }
    const list = rewards(r, w), got = list.reduce((s, x) => s + x.coal, 0);
    if (!save.beaten.includes(n.foe)) { save.beaten.push(n.foe); if (n.boss) app.toast('shop', t(tr('New stock', 'Neue Ware')), t(tr('Ruprecht has unpacked something.', 'Ruprecht hat etwas ausgepackt.'))); persist(); }
    advance(r, w, got); void audio.music('victory', 0.2);
    if (r.at >= r.nodes.length) { this.done(list, got); return; }
    app.push(perkScreen(list, got, offers(r), r, (p: Perk) => { takePerk(r, p, save); void this.next(); }, m.photo));
  }
  private done(list: Reward[], got: number): void {
    const r = this.run; save.wins++; persist();
    app.push(winScreen(list, got, r, {
      more: () => { award({ event: 'loop' }); r.loop++; addLoop(r, save); void this.next(); },
      stop: () => { const c = settle(save, r, true); persist(); void this.after(c, r, null); },
    }));
  }
  private lose(w: World, gaveUp: boolean, photo: HTMLCanvasElement | null = null): void {
    const r = this.run; r.time += w.frame / 60; r.best.combo = Math.max(r.best.combo, w.f[0].stats.maxCombo); r.best.dmg = Math.max(r.best.dmg, Math.round(w.f[0].stats.maxComboDmg));
    if (gaveUp) award({ event: 'giveup' });
    const got = settle(save, r, false); persist(); void this.after(got, r, { gaveUp, photo });
  }
  private after(got: number, r: Run, lost: { gaveUp: boolean; photo: HTMLCanvasElement | null } | null): Promise<void> {
    void audio.music(lost ? 'gameover' : 'victory', 0.3);
    return app.go(() => resultScreen(r, got, lost ? { foe: this.foe, ...lost } : null, { again: () => Arena.start(), shop: () => void app.go(() => shopScreen()), menu: () => void app.go(() => menuScreen()) }));
  }
}
void pickOne;
