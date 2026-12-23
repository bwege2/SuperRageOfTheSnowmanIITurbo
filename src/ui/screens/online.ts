// Online duels: room code or any stranger, a lobby for both, fights with rollback, rematch, insults.
import { audio } from '../../audio/engine.ts';
import { input } from '../../game/input.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { FOES, opponent } from '../../game/opponents.ts';
import { persist, save } from '../../game/save.ts';
import { INSULTS, nameOf, randomName, type NameId } from '../../net/insults.ts';
import { anybody, CODE_LETTERS, host, join, LinkError, watchRoom, type Link, type Msg, type NetError } from '../../net/link.ts';
import { DELAY, NET_VERSION, Rollback, type Packet } from '../../net/rollback.ts';
import { IN, type Loadout, type World } from '../../sim/types.ts';
import { STARTER } from '../../sim/loadout.ts';
import { app, type Screen } from '../app.ts';
import { cap, div, h, span } from '../dom.ts';
import { FightMode } from '../fightMode.ts';
import { icon } from '../icon.ts';
import { devices, dummy, Human, schemeOf, touch } from '../players.ts';
import { menuScreen } from './menu.ts';
import { award } from '../medals.ts';
import { LISTS, Pair, pickDef, Picker, roster, STAGES, type Pick } from './versus.ts';
import { CLIMATES, climateLabel, climateOpts } from '../../game/climate.ts';
import { addRound, newReplay, type Replay } from '../../game/replay.ts';
import { SCHEMES, type Scheme } from '../../game/schemes.ts';
import { replayButtons } from '../replay.ts';
import { count, myRank, rankBadge, rankCard } from '../ranks.ts';
import { Cabinet, marketDressing } from '../market.ts';
import { Watcher } from '../watch.ts';

const INTRO = 150;
const ERR: Record<NetError, T> = {
  nobody: tr('Nobody there. Check the code, or your friendships.', 'Da ist niemand. Prüf den Code oder deine Freundschaften.'),
  broker: tr('The matchmaking server does not answer. It is probably on the Christmas market.', 'Der Vermittlungsserver antwortet nicht. Vermutlich ist er auf dem Weihnachtsmarkt.'),
  busy: tr('This room is taken. Somebody was faster.', 'Der Raum ist belegt. Jemand war schneller.'),
  blocked: tr('Your browser forbids direct connections. It means well.', 'Dein Browser verbietet Direktverbindungen. Er meint es gut.'),
};
const fail = (e: unknown) => app.ask(t(tr('FROZEN SOLID', 'EINGEFROREN')), t(ERR[(e as LinkError).why] ?? ERR.broker), [['OK', () => {}]]);
const legal = (p: unknown): Pick => {
  const x = (p ?? {}) as Partial<Pick>, who = typeof x.who === 'string' && (x.who === 'own' || Object.hasOwn(FOES, x.who) || roster().includes(x.who) || isFoe(x.who)) ? x.who : 'own', load = { ...STARTER } as Loadout;
  for (const k of Object.keys(LISTS) as (keyof Loadout)[]) { const v = x.load?.[k]; if (typeof v === 'string' && (LISTS[k] as readonly string[]).includes(v)) (load as unknown as Record<string, string>)[k] = v; }
  return { who, load };
};
const isFoe = (id: string) => { try { return !!opponent(id); } catch { return false; } };

// ------------------------------------------------------------------------------------------------ finding somebody

export async function onlineScreen(): Promise<Screen> {
  // the lobby is an Easter market: you stand next to the old cabinet, the bunny keeps an eye on it
  save.nick ??= randomName(); const pair = new Pair([{ who: 'own', load: save.loadout }, { who: 'bunny', load: save.loadout }], 'easter'); await pair.build(); pair.show.actor(0, { x: 0.55, z: 0.3, facing: 1 }); pair.show.actor(1, { x: 3.6, z: -2.4, facing: -1 }); pair.show.shot({ x: 0.4, y: 1.05, dist: 5.6, yaw: 6, pitch: 3 }, 5, true); void audio.music('title');
  const cab = new Cabinet();
  const nick = h('b', null, t(nameOf(save.nick))), rank = rankBadge(myRank(), { pts: true });
  const e = (n: T, sub: T, ic: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: () => { audio.sfx('ui_select'); f(); } }, h('i', { class: 'ic', html: icon(ic) }), h('span', null, t(n)), h('small', null, t(sub)));
  const s: Screen = {
    el: div('scr sub online has-market', marketDressing(), cab.el, div('menu', h('h2', null, 'ONLINE'),
      e(tr('Open a room', 'Raum eröffnen'), tr('You get four letters. Shout them at a friend.', 'Du bekommst vier Buchstaben. Brüll sie einem Freund zu.'), 'lock', () => app.push(hostScreen()), true),
      e(tr('Enter a code', 'Code eingeben'), tr('Somebody shouted at you', 'Dir hat jemand was zugebrüllt'), 'fist_right', () => app.push(joinScreen())),
      e(tr('Any stranger', 'Irgendwer'), tr('First come, first punched', 'Wer zuerst kommt, kriegt zuerst'), 'online', () => app.push(strangerScreen())),
      e(tr('Watch a room', 'Zuschauen'), tr('Four letters, no risk, no glory', 'Vier Buchstaben, kein Risiko, kein Ruhm'), 'book', () => app.push(joinScreen(true))),
      h('button', { class: 'entry nick', click: () => { save.nick = randomName(); persist(); nick.textContent = t(nameOf(save.nick)); audio.sfx('ui_perk'); } }, h('i', { class: 'ic', html: icon('star') }), h('span', null, nick, rank), h('small', null, t(tr('That is you. Press for a worse name.', 'Das bist du. Drücken für einen schlimmeren Namen.')))),
      e(tr('Back', 'Zurück'), tr('People are exhausting', 'Menschen sind anstrengend'), 'arrow', () => void app.go(() => menuScreen()))),
      div('net-note', t(tr('Direct connection between both browsers: your opponent could find out your IP address. No chat, no accounts, no data kept.', 'Direktverbindung zwischen beiden Browsern: Dein Gegner könnte deine IP-Adresse herausfinden. Kein Chat, kein Konto, nichts wird gespeichert.')))),
    back: () => void app.go(() => menuScreen()), frame: (dt) => cab.frame(dt),
  };
  return s;
}
const waitBox = (title: T, body: (Node | string)[], cancel: () => void): Screen => ({ el: div('scr modal net-wait', div('panel dialog', h('h2', null, t(title)), ...body, div('snowload', h('i'), h('i'), h('i')), div('row', h('button', { class: 'btn is-first', click: cancel }, t(tr('Cancel', 'Abbrechen')))))), back: cancel });
function hostScreen(): Screen {
  let stop = () => {}, gone = false; const code = div('code', '····'), hint = h('p', null, t(tr('Getting letters ...', 'Buchstaben werden geholt ...')));
  const s = waitBox(tr('YOUR ROOM', 'DEIN RAUM'), [code, hint], () => { gone = true; stop(); app.close(s); });
  void (async () => {
    try { const w = await host(); if (gone) { w.cancel(); return; } stop = () => w.cancel(); code.textContent = w.code; hint.textContent = t(tr('Tell somebody. Waiting for a victim.', 'Weitersagen. Warte auf ein Opfer.')); const l = await w.link; if (!gone) new Room(l).lobby(); } catch (e) { if (!gone) { app.close(s); fail(e); } }
  })();
  return s;
}
function strangerScreen(): Screen {
  const ctl = new AbortController(), hint = h('p', null, t(tr('Looking for somebody who is bored, too ...', 'Suche jemanden, dem auch langweilig ist ...')));
  const s = waitBox(tr('ANY STRANGER', 'IRGENDWER'), [hint], () => { ctl.abort(); app.close(s); });
  anybody(() => { hint.textContent = t(tr('Nobody here yet. You are first in the queue. Congratulations.', 'Noch keiner da. Du bist Erster in der Schlange. Glückwunsch.')); }, ctl.signal).then((l) => { if (ctl.signal.aborted) l.close(); else new Room(l).lobby(); }, (e) => { if (!ctl.signal.aborted) { app.close(s); fail(e); } });
  return s;
}
function joinScreen(watch = false): Screen {
  const val = [0, 0, 0, 0].map(() => ''); let at = 0, busy = false; const box = val.map((_, i) => h('div', { class: 'codeb', click: () => { at = i; draw(); } })), hint = h('p', null, t(tr('Type it, or use up and down.', 'Eintippen oder mit hoch und runter drehen.')));
  const draw = () => box.forEach((b, i) => { b.textContent = val[i] || '_'; b.classList.toggle('on', i === at); });
  const go = async () => { if (busy || val.some((x) => !x)) { audio.sfx('ui_deny'); return; } busy = true; hint.textContent = t(tr('Knocking ...', 'Klopfe an ...')); try { const l = await (watch ? watchRoom : join)(val.join('')); if (app.top !== s) l.close(); else if (watch) new Watcher(l); else new Room(l).lobby(); } catch (e) { hint.textContent = t(ERR[(e as LinkError).why] ?? ERR.broker); audio.sfx('ui_deny'); } busy = false; };
  const turn = (d: number) => { const k = CODE_LETTERS.indexOf(val[at]); val[at] = CODE_LETTERS[(k + d + CODE_LETTERS.length) % CODE_LETTERS.length]; audio.sfx('ui_tick'); draw(); };
  const key = (e: KeyboardEvent) => {
    if (app.top !== s || e.ctrlKey || e.metaKey) return; const c = e.key.toUpperCase();
    if (/^[A-Z0-9]$/.test(c)) { e.stopImmediatePropagation(); e.preventDefault(); if (CODE_LETTERS.includes(c)) { val[at] = c; at = Math.min(3, at + 1); audio.sfx('ui_tick'); draw(); if (val.every((x) => x)) void go(); } else audio.sfx('ui_deny'); }
    if (e.key === 'Backspace') { e.stopImmediatePropagation(); e.preventDefault(); if (!val[at] && at > 0) at--; val[at] = ''; draw(); }
  };
  const s: Screen = {
    el: div('scr modal net-wait', div('panel dialog', h('h2', null, watch ? t(tr('WATCH WHICH ROOM?', 'WELCHEN RAUM ANSCHAUEN?')) : t(tr('WHICH ROOM?', 'WELCHER RAUM?'))), div('code', ...box), hint, div('row', h('button', { class: 'btn big is-first', click: () => void go() }, watch ? t(tr('Peek in', 'Reinschauen')) : t(tr('Knock', 'Anklopfen'))), h('button', { class: 'btn', click: () => app.close(s) }, t(tr('Back', 'Zurück')))))),
    nav: (n) => { if (n === 'up' || n === 'down') { turn(n === 'up' ? 1 : -1); return true; } if (n === 'left' || n === 'right') { at = Math.max(0, Math.min(3, at + (n === 'right' ? 1 : -1))); draw(); return true; } if (n === 'ok') { if (val[at] && at < 3 && !val[at + 1]) { at++; draw(); } else void go(); return true; } return false; },
    back: () => app.close(s), closed: () => window.removeEventListener('keydown', key, true),
  };
  window.addEventListener('keydown', key, true); draw(); return s;
}

// ------------------------------------------------------------------------------------------------ the room

export class Room {
  private link: Link; readonly me: 0 | 1; names: [NameId, NameId]; picks: [Pick, Pick]; ready: [boolean, boolean] = [false, false]; stage = 0; best = 2; wins: [number, number] = [0, 0];
  /** thaw and weather (index into CLIMATES), chosen by the host; the control schemes of both, for the letters on the screen */
  wx = 0; schemes: [Scheme, Scheme] = ['classic', 'classic'];
  /** rank points of both (each side only knows its own and believes the other one) */
  ranks: [number, number] = [0, 0];
  /** the replay of the match that is running, and the round that is being played */
  private rec: Replay | null = null; private live: { w: World; seed: number; s: Rollback; done: boolean; final: number; wins: [number, number] } | null = null;
  /** spectators (only the host has them): their line, the round they know, how far they have the buttons, whether they know it ended */
  private viewers: { l: Link; m: number; at: number; done: boolean }[] = []; private feeder = 0;
  private match = 0; private up = 0; private session: Rollback | null = null; private before: Rollback | null = null; private upWait: (() => void) | null = null; private again: [boolean, boolean] = [false, false]; private dead = false; private lastSay = 0;
  private onPick: (() => void) | null = null; private onSay: ((i: 0 | 1, text: string) => void) | null = null; private onAgain: (() => void) | null = null; private hello = false; private where: 'lobby' | 'fight' | 'end' = 'lobby';
  constructor(l: Link) {
    this.link = l; this.me = l.host ? 0 : 1; const n = save.nick ?? randomName(); this.names = [n, n]; this.picks = [{ who: 'own', load: { ...save.loadout } }, { who: 'own', load: { ...save.loadout } }]; this.schemes[this.me] = schemeOf(0); this.ranks[this.me] = myRank();
    l.on = (m) => this.recv(m); l.closed = () => this.lost(); if (l.viewers) l.viewers.on = (v) => this.viewer(v); this.send({ k: 'hello', v: NET_VERSION, n, rk: this.ranks[this.me] });
    if (import.meta.env.DEV) (globalThis as unknown as { __room: Room }).__room = this;
  }
  private get you(): 0 | 1 { return (1 - this.me) as 0 | 1; }
  private send(m: Msg): void { this.link.send(m); }
  private recv(m: Msg): void {
    const o = this.you;
    switch (m.k) {
      case 'i': { const p = m as unknown as Packet; if (!Array.isArray(p.v)) return; if (this.session?.match === p.m) this.session.receive(p); else if (this.before?.match === p.m) { this.before.receive(p); this.before.ping(); } break; }
      case 'hello': if (m.v !== NET_VERSION) { this.leave(); app.ask(t(tr('DIFFERENT SNOW', 'ANDERER SCHNEE')), t(tr('You both have different versions of the game. Reload the page, then try again.', 'Ihr habt unterschiedliche Versionen des Spiels. Seite neu laden, dann noch mal.')), [['OK', () => void app.go(() => onlineScreen())]]); return; } this.names[o] = nameOfSafe(m.n); this.ranks[o] = clampInt(m.rk, 0, 99999); if (!this.hello) { this.hello = true; this.send({ k: 'hello', v: NET_VERSION, n: this.names[this.me], rk: this.ranks[this.me] }); this.sendPick(); if (this.me === 0) this.sendOpt(); } this.onPick?.(); break;
      case 'pick': Object.assign(this.picks[o], legal(m.p)); this.ready[o] = !!m.r; this.schemes[o] = SCHEMES.includes(m.sc) ? m.sc : 'classic'; this.onPick?.(); if (this.me === 0) this.maybeStart(); break;
      case 'opt': if (this.me === 1) { this.stage = clampInt(m.s, 0, STAGES.length - 1); this.best = clampInt(m.b, 1, 3); this.wx = clampInt(m.x, 0, CLIMATES.length - 1); this.onPick?.(); } break;
      case 'go': if (this.me === 1) { this.picks[0] = legal(m.p?.[0]); this.picks[1] = legal(m.p?.[1]); this.stage = clampInt(m.s, 0, STAGES.length - 1); this.best = clampInt(m.b, 1, 3); this.wx = clampInt(m.x, 0, CLIMATES.length - 1); this.wins = [clampInt(m.w?.[0], 0, 9), clampInt(m.w?.[1], 0, 9)]; this.match = clampInt(m.m, 1, 1e6); void this.fight(m.seed >>> 0); } break;
      case 'up': this.up = Math.max(this.up, clampInt(m.m, 0, 1e6)); if (this.up >= this.match) this.upWait?.(); break;
      case 'say': { const x = INSULTS[clampInt(m.i, 0, INSULTS.length - 1)]; this.onSay?.(o, t(x)); break; }
      case 'again': this.again[o] = true; this.onAgain?.(); if (this.me === 0) this.maybeAgain(); break;
      case 'lobby': if (this.where === 'end') this.lobby(); else if (this.where === 'fight') this.toLobby = true; break; // still watching the end of the fight: go there afterwards
    }
  }
  private lost(): void {
    if (this.dead) return; this.dead = true; audio.sfx('ui_deny');
    app.ask(t(tr('GONE', 'WEG')), t(tr('The other one has left. We count that as a win for you and a loss for humanity.', 'Der andere ist abgehauen. Wir werten das als Sieg für dich und als Niederlage für die Menschheit.')), [['OK', () => void app.go(() => onlineScreen())]]);
  }
  leave(): void { this.dead = true; this.link.close(); for (const v of this.viewers) v.l.close(); this.viewers = []; clearInterval(this.feeder); }

  // ---------------------------------------------------------------------------------------------- spectators (host only)

  private viewer(l: Link): void {
    if (this.viewers.length >= 4 || this.dead) { l.close(); return; }
    const v = { l, m: 0, at: 0, done: false }; this.viewers.push(v);
    l.on = (m) => { if (m.k === 'va') { if (m.m === -1) v.m = 0; else if (m.m === v.m) { v.at = Math.max(v.at, clampInt(m.n, 0, 1e6)); v.done ||= !!m.d; } } };
    l.closed = () => { this.viewers = this.viewers.filter((x) => x !== v); if (!this.viewers.length) { clearInterval(this.feeder); this.feeder = 0; } };
    l.send(this.roomMsg()); if (!this.feeder) this.feeder = setInterval(() => this.feed(), 100) as unknown as number;
  }
  private roomMsg(): Msg { return { k: 'room', v: NET_VERSION, n: [t(nameOf(this.names[0])), t(nameOf(this.names[1]))], r: this.ranks, where: this.where, w: this.wins }; }
  private tellViewers(m: Msg): void { for (const v of this.viewers) v.l.send(m); }
  /** ten times a second: every spectator gets the buttons both sides agreed on, from where it has them */
  private feed(): void {
    const l = this.live; if (!l || !this.viewers.length) return; const s = l.s, n = l.done ? l.final : Math.min(s.confirmed, s.cur);
    for (const v of this.viewers) {
      if (v.m !== s.match) { if (this.where !== 'fight' || l.done) continue; v.l.send({ k: 'go', m: s.match, seed: l.seed, s: this.stage, b: this.best, x: this.wx, w: l.wins, p: this.picks, sc: this.schemes, n: [t(nameOf(this.names[0])), t(nameOf(this.names[1]))], r: this.ranks }); v.m = s.match; v.at = 0; v.done = false; }
      if (v.at >= n && (!l.done || v.done)) continue;
      const to = Math.min(n, v.at + 900); v.l.send({ k: 'vi', m: s.match, f: v.at, a: s.tape[0].slice(v.at, to), b: s.tape[1].slice(v.at, to), end: l.done && to === n ? 1 : 0, w: this.wins, where: this.where });
    }
  }
  insult(): void { const n = performance.now(); if (n - this.lastSay < 1300) return; this.lastSay = n; const i = Math.floor(Math.random() * INSULTS.length); this.send({ k: 'say', i }); this.onSay?.(this.me, t(INSULTS[i])); }
  private sendPick(): void { this.schemes[this.me] = schemeOf(0); this.send({ k: 'pick', p: this.picks[this.me], r: this.ready[this.me], sc: this.schemes[this.me] }); }
  private sendOpt(): void { this.send({ k: 'opt', s: this.stage, b: this.best, x: this.wx }); }

  // ---------------------------------------------------------------------------------------------- lobby

  lobby(): void {
    this.where = 'lobby'; this.toLobby = false; this.ready = [false, false]; this.wins = [0, 0]; this.again = [false, false]; this.session = this.before = null; this.tellViewers({ k: 'lobby' }); this.tellViewers(this.roomMsg());
    void app.go(async () => {
      const pair = new Pair(this.picks, 'easter'), me = this.me, o = this.you; await pair.build(); void audio.music('title');
      const label = (i: 0 | 1) => `${t(nameOf(this.names[i]))}${i === me ? t(tr(' (you)', ' (du)')) : ''}`, says = [div('lob-say p1'), div('lob-say p2')]; let sayT = [0, 0];
      const P = [0, 1].map((i) => new Picker(i as 0 | 1, this.picks[i], () => { pair.touch(); if (i === me) { this.ready[me] = P[me].ready; this.sendPick(); if (me === 0) this.maybeStart(); } }, label(i as 0 | 1))) as [Picker, Picker];
      // the host chooses stage, rounds and weather: tap the bar, or Q / E (LB / RB) for the stage and X (Start) for the weather
      const opt = div('vs-bar'), set = (f: () => void) => { if (me !== 0) return; f(); this.sendOpt(); drawOpt(); audio.sfx('ui_tick'); };
      const o3 = (l: string, v: string, f: () => void) => (me === 0 ? h('button', { class: 'vs-opt', click: () => set(f) }, span('pl', l), h('b', null, v)) : div('vs-opt', span('pl', l), h('b', null, v)));
      const drawOpt = () => opt.replaceChildren(o3(t(tr('Stage', 'Arena')), t(STAGES[this.stage][1]), () => { this.stage = (this.stage + 1) % STAGES.length; }), o3(t(tr('Rounds to win', 'Runden zum Sieg')), String(this.best), () => { this.best = (this.best % 3) + 1; }), o3(t(tr('Weather', 'Wetter')), t(climateLabel(CLIMATES[this.wx] ?? 'forecast', STAGES[this.stage][0])), () => { this.wx = (this.wx + 1) % CLIMATES.length; }),
        div('vs-net', me === 0 ? t(touch.on ? tr('You are the host: tap to choose stage, rounds and weather.', 'Du bist Gastgeber: Antippen wählt Arena, Runden und Wetter.') : tr('You choose: stage Q / E or LB / RB, weather X or Start', 'Du wählst: Arena Q / E oder LB / RB, Wetter X oder Start')) : t(tr('The host chooses stage, rounds and weather.', 'Der Gastgeber wählt Arena, Runden und Wetter.')))); drawOpt();
      const head = (i: 0 | 1) => P[i].el.querySelector('h3')!.replaceChildren(label(i), rankBadge(this.ranks[i]));
      this.onPick = () => { P[o].ready = this.ready[o]; P[o].row = -1; P[o].draw(); head(0); head(1); pair.touch(); drawOpt(); };
      this.onSay = (i, text) => { says[i].textContent = text; says[i].classList.remove('on'); void says[i].offsetWidth; says[i].classList.add('on'); sayT[i] = 3.4; audio.voice('snowman', 'taunt'); };
      P[o].el.classList.add('remote'); let was = false, lastReady = false;
      const s: Screen = {
        el: div('scr vs-setup lobby has-market', div('mk', div('mk-awning')), h('h2', null, t(tr('ONLINE DUEL', 'ONLINE-DUELL'))), P[0].el, P[1].el, opt, ...says, div('vs-hint', cap('TAUNT'), t(tr(' = insult the other one', ' = den anderen beleidigen')))),
        nav: (n) => { if ((n === 'prev' || n === 'next') && me === 0) { set(() => { this.stage = (this.stage + (n === 'next' ? 1 : STAGES.length - 1)) % STAGES.length; }); return true; } if (me === 0 && ((n === 'alt' && app.navFrom === 'keys') || (n === 'start' && app.navFrom === 'pad'))) { set(() => { this.wx = (this.wx + 1) % CLIMATES.length; }); return true; } if (n === 'back' && app.navFrom === 'pad' && P[me].ready) return true; return n !== 'back'; },
        back: () => app.ask(t(tr('LEAVE?', 'GEHEN?')), t(tr('The other one will tell everybody.', 'Der andere wird es allen erzählen.')), [[t(tr('Stay', 'Bleiben')), () => {}], [t(tr('Leave', 'Gehen')), () => { this.leave(); void app.go(() => onlineScreen()); }]]),
        frame: (dt) => {
          for (const i of [0, 1]) if (sayT[i] > 0 && (sayT[i] -= dt) <= 0) says[i].classList.remove('on'); pair.frame(dt);
          if (app.busy || app.top !== s) return; const dev = devices(0, false), bits = input.read(dev), tn = !!(bits & IN.TAUNT); if (tn && !was) this.insult(); was = tn;
          P[me].poll(dev, dt); input.endTick(); if (P[me].ready !== lastReady) { lastReady = P[me].ready; this.ready[me] = lastReady; this.sendPick(); if (me === 0) this.maybeStart(); }
        },
        closed: () => { this.onPick = this.onSay = null; },
      };
      this.onPick(); return s;
    });
  }
  private maybeStart(): void { if (this.where === 'lobby' && this.ready[0] && this.ready[1]) this.start(); }
  private start(): void { const seed = (Math.random() * 4294967296) >>> 0; this.match++; this.where = 'fight'; this.send({ k: 'go', m: this.match, seed, s: this.stage, b: this.best, x: this.wx, w: this.wins, p: this.picks }); void this.fight(seed); }
  /** the round that was just played goes into the replay, up to the last tick both sides agree on */
  private keep(): void {
    const l = this.live, r = this.rec; if (!l || l.done) return; l.done = true; if (!r) { l.final = Math.min(l.s.confirmed, l.s.cur); return; }
    const at = l.s.settled(); l.final = at ? at[0] : Math.min(l.s.confirmed, l.s.cur); if (at) addRound(r, l.seed, l.w, l.s.tape[0], l.s.tape[1], undefined, at[0], at[1]);
  }

  // ---------------------------------------------------------------------------------------------- fight

  private toLobby = false;

  private async fight(seed: number): Promise<void> {
    const match = this.match; this.where = 'fight'; this.toLobby = false; this.again = [false, false]; this.keep(); while (app.busy) await new Promise((r) => setTimeout(r, 50));
    if (!this.rec || this.wins[0] + this.wins[1] === 0) this.rec = newReplay({ mode: 'online', picks: this.picks, names: [t(nameOf(this.names[0])), t(nameOf(this.names[1]))], schemes: [...this.schemes], stage: STAGES[this.stage][0], best: this.best });
    await app.go(async () => {
      const st = STAGES[this.stage], me = this.me, round = this.wins[0] + this.wins[1] + 1, net = div('net-stat'), slow = div('net-slow', t(tr('Waiting for the other one ...', 'Warte auf den anderen ...'))), human = new Human(0, false, me);
      // the scheme translates on this side only, with the latency the own buttons have; the other computer gets classic bits
      human.delay = DELAY;
      const voice = (i: 0 | 1) => (this.picks[i].who === 'own' ? 'snowman' as const : opponent(this.picks[i].who).voice), info = (i: 0 | 1) => ({ name: nameOf(this.names[i]), title: this.picks[i].who === 'own' ? (i === me ? tr('You', 'Du') : '') : opponent(this.picks[i].who).name, wins: this.wins[i] });
      let n = 0, over = false;
      const m = await FightMode.create({
        defs: [pickDef(this.picks[0], 'P1'), pickDef(this.picks[1], 'P2')], info: [info(0), info(1)], stage: st[0], music: st[2], voices: [voice(0), voice(1)], intro: 'fixed', humans: [me], schemes: [...this.schemes], opts: { intro: INTRO, ...climateOpts(CLIMATES[this.wx] ?? 'forecast', st[0]) }, seed, rounds: this.best, round: this.best > 1 ? round : 0, sources: () => [dummy, dummy],
        prepare: (fm) => {
          this.before = this.session; const s = (this.session = new Rollback(me, match, (p) => this.send(p as unknown as Msg))); this.live = { w: fm.w, seed, s, done: false, final: 0, wins: [...this.wins] }; s.onDesync = (f) => { console.warn('desync at tick', f); if (over) return; over = true; app.ask(t(tr('TWO REALITIES', 'ZWEI WIRKLICHKEITEN')), t(tr('Both computers saw a different fight. Nobody wins, everybody is right.', 'Beide Computer haben einen anderen Kampf gesehen. Keiner gewinnt, alle haben recht.')), [['OK', () => this.lobby()]]); };
          fm.run.stepper = (w) => { const ok = s.tick(w, () => human.next(w)), quiet = performance.now() - s.lastHeard; slow.classList.toggle('on', quiet > 1200); if (quiet > 15000 && !this.dead) { this.leave(); this.dead = false; this.lost(); } if (n++ % 30 === 0) net.textContent = `${Math.round(s.rtt)} ms`; return ok; };
        },
        onPause: (fm) => app.ask(t(tr('RUN AWAY?', 'ABHAUEN?')), t(tr('There is no pause online. He keeps hitting you while you read this.', 'Online gibt es keine Pause. Während du das liest, wirst du weiter verprügelt.')), [[t(tr('Keep fighting', 'Weiterkämpfen')), () => { void fm; }], [t(tr('Run away', 'Abhauen')), () => { this.leave(); void app.go(() => onlineScreen()); }]]),
        onEnd: (w) => { if (!over) { over = true; this.keep(); this.round(w, match); } },
      });
      m.hud.extra.append(net, slow); this.onSay = (i, text) => { m.hud.say(i, text, 2.6); };
      // both lift the curtain at the same time
      this.send({ k: 'up', m: this.match }); if (this.up < this.match) await new Promise<void>((ok) => { const timer = setTimeout(ok, 20000); this.upWait = () => { clearTimeout(timer); this.upWait = null; ok(); }; });
      return m.screen;
    });
  }
  private round(w: World, match: number): void {
    award({ w, me: this.me, won: w.winner === this.me, mode: 'online' });
    // the host was faster and has already started the next round: its score contains this one
    if (match !== this.match) return;
    const win = w.winner; if (win === 0 || win === 1) this.wins[win]++; else { this.wins[0]++; this.wins[1]++; }
    if (this.wins[0] < this.best && this.wins[1] < this.best) { if (this.me === 0) this.start(); return; }
    this.where = 'end'; this.tellViewers({ k: 'end', w: this.wins }); if (this.toLobby) { this.lobby(); return; }
    const draw = this.wins[0] === this.wins[1], who = this.wins[0] > this.wins[1] ? 0 : 1, mine = who === this.me, score = `${this.wins[0]} : ${this.wins[1]}`; void audio.music(draw || mine ? 'victory' : 'gameover');
    const rk = count(draw ? null : mine, 'online', this.ranks[this.you]); this.ranks[this.me] = save.rank.pts;
    const wait = h('p', null, ''); this.onAgain = () => { wait.textContent = this.again[this.you] ? t(tr('The other one wants more.', 'Der andere will mehr.')) : this.again[this.me] ? t(tr('Waiting for an answer ...', 'Warte auf Antwort ...')) : ''; };
    app.push({ el: div('scr finish duel-end', h('h1', null, draw ? t(tr('DRAW. BORING.', 'UNENTSCHIEDEN. LANGWEILIG.')) : mine ? t(tr('YOU WIN', 'GEWONNEN')) : t(tr('YOU ARE A PUDDLE', 'DU BIST EINE PFÜTZE'))), h('p', { class: 'obit' }, draw ? t(tr('Two puddles. One winner: the floor.', 'Zwei Pfützen. Ein Sieger: der Boden.')) : mine ? t(tr('Somewhere a stranger is shouting at a monitor.', 'Irgendwo schreit gerade jemand einen Monitor an.')) : t(tr('It was the lag. It is always the lag.', 'Es war der Lag. Es ist immer der Lag.'))), div('score', score), rk ? rankCard(rk) : null, wait,
      div('row', h('button', { class: 'btn big is-first', click: () => { if (this.again[this.me]) return; this.again[this.me] = true; this.send({ k: 'again' }); this.onAgain?.(); if (this.me === 0) this.maybeAgain(); } }, t(tr('Rematch', 'Revanche'))), h('button', { class: 'btn', click: () => { this.send({ k: 'lobby' }); this.lobby(); } }, t(tr('Other parts', 'Andere Teile'))), h('button', { class: 'btn', click: () => { this.leave(); void app.go(() => menuScreen()); } }, t(tr('Enough', 'Reicht')))), this.rec?.rounds.length ? replayButtons(this.rec) : null) });
  }
  private maybeAgain(): void { if (this.where === 'end' && this.again[0] && this.again[1]) { this.wins = [0, 0]; this.start(); } }
}
const clampInt = (v: unknown, a: number, b: number): number => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a; };
const nameOfSafe = (n: unknown): NameId => (Array.isArray(n) ? [clampInt(n[0], 0, 99), clampInt(n[1], 0, 99)] : [0, 0]);
