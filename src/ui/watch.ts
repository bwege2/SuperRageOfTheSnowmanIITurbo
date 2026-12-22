// Spectating an online match: a third browser knocks at the host's room and gets the buttons both sides agreed on.
// It plays them a little behind the fight (LAG ticks), like a broadcast with a delay, and catches up when it joins late.
import { CLIMATES, climateOpts } from '../game/climate.ts';
import { t, tr } from '../game/lang.ts';
import { opponent } from '../game/opponents.ts';
import { pickDef, type Pick } from '../game/picks.ts';
import type { Scheme } from '../game/schemes.ts';
import type { Link, Msg } from '../net/link.ts';
import { NET_VERSION } from '../net/rollback.ts';
import { step } from '../sim/step.ts';
import { app, type Screen } from './app.ts';
import { div, h, span } from './dom.ts';
import { FightMode } from './fightMode.ts';
import type { SideInfo } from './hud.ts';
import { rankBadge } from './ranks.ts';
import { STAGES } from './screens/versus.ts';
import './m7.css';

/** ticks behind the newest buttons: about a second, enough for a bad line */
export const LAG = 60;
const INTRO = 150;
interface Go { m: number; seed: number; s: number; b: number; x: number; w: [number, number]; p: [Pick, Pick]; sc: [Scheme, Scheme]; n: [string, string]; r: [number, number] }
interface Match { go: Go; a: number[]; b: number[]; have: number; done: boolean }

export class Watcher {
  private link: Link; private matches = new Map<number, Match>(); private playing = 0; private names: [string, string] = ['?', '?']; private ranks: [number, number] = [0, 0];
  private where = 'lobby'; private wins: [number, number] = [0, 0]; private dead = false; private wait: Screen | null = null;
  constructor(l: Link) {
    this.link = l; l.on = (m) => this.recv(m); l.closed = () => this.gone();
    if (import.meta.env.DEV) (globalThis as unknown as { __watch: Watcher }).__watch = this;
    void go(() => this.waiting());
  }
  private recv(m: Msg): void {
    switch (m.k) {
      case 'room':
        if (m.v !== NET_VERSION) { this.leave(); app.ask(t(tr('DIFFERENT SNOW', 'ANDERER SCHNEE')), t(tr('You have a different version of the game. Reload the page, then try again.', 'Du hast eine andere Version des Spiels. Seite neu laden, dann noch mal.')), [['OK', () => void back()]]); return; }
        this.names = [String(m.n?.[0] ?? '?').slice(0, 40), String(m.n?.[1] ?? '?').slice(0, 40)]; this.ranks = [Number(m.r?.[0]) || 0, Number(m.r?.[1]) || 0]; this.where = String(m.where); this.wins = [Number(m.w?.[0]) || 0, Number(m.w?.[1]) || 0]; this.drawWait(); break;
      case 'go': { const g = m as unknown as Go; if (!this.matches.has(g.m)) this.matches.set(g.m, { go: g, a: [], b: [], have: 0, done: false }); this.names = g.n; this.ranks = g.r; this.where = 'fight'; if (!this.playing) this.next(); break; }
      case 'vi': {
        const x = this.matches.get(m.m); if (!x) { this.link.send({ k: 'va', m: -1, n: 0 }); return; }
        const f = Number(m.f) | 0; for (let i = 0; i < m.a.length; i++) { x.a[f + i] = m.a[i] | 0; x.b[f + i] = m.b[i] | 0; }
        while (x.a[x.have] !== undefined) x.have++; if (m.end) x.done = true;
        this.where = String(m.where ?? this.where); if (Array.isArray(m.w)) this.wins = [Number(m.w[0]) || 0, Number(m.w[1]) || 0];
        this.link.send({ k: 'va', m: m.m, n: x.have }); break;
      }
      case 'end': this.where = 'end'; this.wins = [Number(m.w?.[0]) || 0, Number(m.w?.[1]) || 0]; this.drawWait(); break;
      case 'lobby': this.where = 'lobby'; this.drawWait(); break;
    }
  }
  leave(): void { this.dead = true; this.link.close(); }
  private gone(): void { if (this.dead) return; this.dead = true; app.ask(t(tr('ROOM CLOSED', 'RAUM ZU')), t(tr('The players have gone home. Spectators always find out last.', 'Die Spieler sind nach Hause gegangen. Zuschauer erfahren es immer zuletzt.')), [['OK', () => void back()]]); }

  // ---------------------------------------------------------------------------------------------- between the rounds
  private line = h('p', null, ''); private vs = div('wt-vs');
  private waiting(): Screen {
    const s: Screen = { el: div('scr modal wt-wait', div('panel dialog', h('h2', null, t(tr('SPECTATOR', 'ZUSCHAUER'))), this.vs, this.line, div('snowload', h('i'), h('i'), h('i')), div('row', h('button', { class: 'btn is-first', click: () => this.quit() }, t(tr('Leave', 'Gehen')))))), back: () => this.quit() };
    this.wait = s; this.drawWait(); return s;
  }
  private drawWait(): void {
    this.vs.replaceChildren(span('wt-n', this.names[0], rankBadge(this.ranks[0])), span('wt-x', 'vs'), span('wt-n', this.names[1], rankBadge(this.ranks[1])));
    this.line.textContent = this.where === 'end' ? t(tr(`It is over: ${this.wins[0]} : ${this.wins[1]}. Waiting to see whether they want more.`, `Vorbei: ${this.wins[0]} : ${this.wins[1]}. Mal sehen, ob sie mehr wollen.`))
      : this.where === 'fight' ? t(tr('The next round is coming. Spectators wait, it is what they do best.', 'Die nächste Runde kommt. Zuschauer warten, das können sie am besten.'))
      : t(tr('They are choosing parts. Nobody asked for your opinion.', 'Sie suchen sich Teile aus. Deine Meinung hat keiner gefragt.'));
  }
  private quit(): void { app.ask(t(tr('LEAVE?', 'GEHEN?')), t(tr('Nobody will notice. That is the nice thing about watching.', 'Keiner wird es merken. Das ist das Schöne am Zuschauen.')), [[t(tr('Stay', 'Bleiben')), () => {}], [t(tr('Leave', 'Gehen')), () => { this.leave(); void back(); }]]); }

  // ---------------------------------------------------------------------------------------------- a round
  private next(): void {
    const ids = [...this.matches.keys()].filter((k) => k > this.playing).sort((a, b) => a - b); if (!ids.length) { this.playing = 0; void go(() => this.waiting()); return; }
    // a late spectator skips straight to the newest round
    const id = ids[ids.length - 1]; for (const k of [...this.matches.keys()]) if (k < id) this.matches.delete(k);
    this.playing = id; void this.play(this.matches.get(id)!);
  }
  private async play(x: Match): Promise<void> {
    const g = x.go, st = STAGES[Math.max(0, Math.min(STAGES.length - 1, g.s | 0))], round = g.w[0] + g.w[1] + 1;
    const voice = (p: Pick) => (p.who === 'own' ? 'snowman' as const : opponent(p.who).voice), title = (p: Pick) => (p.who === 'own' ? '' : t(opponent(p.who).name));
    await go(async () => {
      const m = await FightMode.create({
        defs: [pickDef(g.p[0], 'P1'), pickDef(g.p[1], 'P2')], info: [0, 1].map((i) => ({ name: g.n[i], title: () => title(g.p[i]), wins: g.w[i] })) as [SideInfo, SideInfo], stage: st[0], music: st[2], voices: [voice(g.p[0]), voice(g.p[1])],
        intro: 'fixed', humans: [], watch: true, schemes: g.sc, opts: { intro: INTRO, ...climateOpts(CLIMATES[g.x] ?? 'forecast', st[0]) }, seed: g.seed >>> 0, rounds: g.b, round: g.b > 1 ? round : 0, sources: () => [{ next: () => 0 }, { next: () => 0 }],
        prepare: (fm) => {
          fm.run.stepper = (w) => {
            // joined late: jump to a second behind the fight without showing every tick
            while (x.have - w.frame > LAG + 120) step(w, x.a[w.frame], x.b[w.frame]);
            const f = w.frame; if (f >= x.have || (!x.done && x.have - f <= LAG)) { w.events = []; behind.classList.toggle('on', f >= x.have && !x.done); return false; }
            behind.classList.remove('on'); step(w, x.a[f], x.b[f]); fm.run.speed = x.have - f > LAG * 3 ? 1.5 : 1; return true;
          };
        },
        onEnd: () => { if (this.matches.get(this.playing) === x) this.next(); },
        onPause: () => this.quit(),
      });
      const behind = div('net-slow', t(tr('The players are slower than you ...', 'Die Spieler sind langsamer als du ...')));
      m.hud.extra.append(behind, div('rp-bar wt-bar', div('rp-tag', h('i'), t(tr('LIVE', 'LIVE'))), span('rp-var', t(tr(`You are watching. ${Math.round(LAG / 60)} second behind, like real television.`, `Du schaust zu. ${Math.round(LAG / 60)} Sekunde hinterher, wie echtes Fernsehen.`))), div('rp-ctl', h('button', { class: 'rp-b', click: () => this.quit() }, '✕'))));
      return m.screen;
    });
  }
}
/** a change of screen that waits for the one before it (a round can start while the waiting room is still coming in) */
const go = async (build: () => Screen | Promise<Screen>): Promise<void> => { while (app.busy) await new Promise((r) => setTimeout(r, 50)); await app.go(build); };
const back = async () => { const { onlineScreen } = await import('./screens/online.ts'); await app.go(() => onlineScreen()); };
