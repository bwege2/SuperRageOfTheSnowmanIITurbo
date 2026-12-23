// Duels: against a friend on the same sofa, against the computer, or online. Everything is unlocked here.
import { audio } from '../../audio/engine.ts';
import type { StageId } from '../../assets/contracts.ts';
import type { MusicName } from '../../audio/names.ts';
import { Cpu, STYLES } from '../../game/ai.ts';
import { partName } from '../../game/catalog.ts';
import { input, type Device } from '../../game/input.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { BOSSES, foeDef, FOES, opponent } from '../../game/opponents.ts';
import { save } from '../../game/save.ts';
import { ARMS, BACKS, BASES, buildDef, HEADS, STARTER } from '../../sim/loadout.ts';
import { IN, type FighterDef, type Loadout, type World } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { cap, div, h, span, type Child } from '../dom.ts';
import { level as strength } from '../level.ts';
import { FightMode } from '../fightMode.ts';
import { icon } from '../icon.ts';
import { devices, Human, schemeOf, touch } from '../players.ts';
import { Show } from '../show.ts';
import { menuScreen } from './menu.ts';
import { pauseScreen } from './pause.ts';
import { onlineScreen } from './online.ts';
import { award } from '../medals.ts';
import { CELLS, kitStyle, SECRET, unlocked } from '../../game/roster.ts';
import { cellOf, Grid } from './select.ts';
import { MATSCH, MATSCH_MIRROR } from '../../game/matsch.ts';
import { CLIMATES, climateLabel, climateOpts } from '../../game/climate.ts';
import { pickDef, type Pick } from '../../game/picks.ts';
import { addRound, newReplay, simulate, type Replay } from '../../game/replay.ts';
import { replayButtons, replaysScreen } from '../replay.ts';
import { count, rankCard } from '../ranks.ts';

export const STAGES: [StageId, T, MusicName][] = [['yard', tr('Front Yard', 'Vorgarten'), 'yard'], ['market', tr('Christmas Market', 'Weihnachtsmarkt'), 'market'], ['factory', tr('Santa\'s Workshop', 'Santas Werkstatt'), 'factory'], ['summit', tr('Climate Summit', 'Klimagipfel'), 'summit'], ['basement', tr('Ruprecht\'s Basement', 'Ruprechts Keller'), 'ruprecht'], ['training', tr('The Freezer', 'Die Tiefkühltruhe'), 'training'], ['suburb', tr('Suburbia in March', 'Vorstadt im März'), 'yard'], ['ski', tr('Ski Resort, Snow Not Included', 'Skigebiet ohne Schnee'), 'market'], ['glacier', tr('The Last Glacier', 'Der letzte Gletscher'), 'summit'], ['easter', tr('Easter Bonfire', 'Osterfeuer'), 'boss'], ['skihall', tr('Indoor Ski Hall, Desert Edition', 'Skihalle in der Wüste'), 'summit'], ['depot', tr('Frozen Goods Distribution Centre', 'Tiefkühl-Logistikzentrum'), 'factory']];
const HATS = ['none', 'tophat', 'santa', 'cone', 'chef', 'ushanka', 'party', 'beer', 'crown', 'halo', 'viking', 'propeller', 'headset', 'bucket', 'duck'] as const;
export const LISTS = { armR: ARMS, armL: ARMS, head: HEADS, base: BASES, back: BACKS, hat: HATS } as const;
const LABEL: Record<keyof Loadout, T> = { armR: tr('Right arm', 'Rechter Arm'), armL: tr('Left arm', 'Linker Arm'), head: tr('Head', 'Kopf'), base: tr('Bottom', 'Unterteil'), back: tr('Back', 'Rücken'), hat: tr('Hat', 'Hut') };
const ROWS = ['who', 'armR', 'armL', 'head', 'base', 'back', 'hat', 'random', 'ready'] as const;
type Row = (typeof ROWS)[number];
const rnd = <X>(a: readonly X[]): X => a[Math.floor(Math.random() * a.length)];
export const randomLoadout = (): Loadout => ({ armL: rnd(ARMS), armR: rnd(ARMS), head: rnd(HEADS), base: rnd(BASES), back: rnd(BACKS), hat: rnd(HATS) });

export { pickDef, type Pick } from '../../game/picks.ts';
export const roster = (): string[] => [...CELLS, ...SECRET].filter((id) => id !== 'random' && unlocked(id, save.beaten));
/** two people at one keyboard: the OK and back keys of both, player 2 with the second set */
const keysOf2 = (): Child[] => {
  const two: Device = { kind: 'keys', map: save.settings.keys2 }, back = t(tr(' = back', ' = zurück'));
  return [' ', span('vs-who p1', 'P1'), cap('LA'), ' = OK ', cap('RA'), back, '  ', span('vs-who p2', 'P2'), cap('LA', two), ' = OK ', cap('RA', two), back];
};
export const pickNameT = (p: Pick, i: 0 | 1): T => (p.who === 'own' ? (i ? tr('PLAYER 2', 'SPIELER 2') : tr('PLAYER 1', 'SPIELER 1')) : opponent(p.who).name);
export const pickName = (p: Pick, i: 0 | 1): string => t(pickNameT(p, i));

/** one column of the setup: rows for the parts, controlled by its own device */
export class Picker {
  readonly el: HTMLElement; readonly pick: Pick; row = 0; ready = false; onBack: (() => void) | null = null; private rows: HTMLElement[]; private last = 0xffff; private rep = 0; readonly i: 0 | 1; private change: () => void;
  constructor(i: 0 | 1, pick: Pick, change: () => void, title: string) {
    this.i = i; this.pick = pick; this.change = change;
    this.rows = ROWS.map((r, k) => h('div', { class: 'prow', click: () => { this.row = k; this.press(r === 'random' || r === 'ready' ? 0 : 1); } })); this.el = div(`picker p${i + 1}`, h('h3', null, title), ...this.rows); this.draw();
  }
  draw(): void {
    const p = this.pick, own = p.who === 'own';
    ROWS.forEach((r, k) => {
      const e = this.rows[k]; e.className = `prow f-${r}${k === this.row && !this.ready ? ' sel' : ''}${!own && r !== 'who' && r !== 'ready' ? ' off' : ''}`;
      if (r === 'who') e.replaceChildren(span('pl', t(tr('Fighter', 'Kämpfer'))), h('b', null, '◀ ', own ? t(tr('Build your own', 'Selbst gebaut')) : t(opponent(p.who).name), ' ▶'));
      else if (r === 'random') e.replaceChildren(h('b', null, t(tr('🎲 Surprise me', '🎲 Überrasch mich'))));
      else if (r === 'ready') e.replaceChildren(h('b', null, this.ready ? t(tr('READY!', 'BEREIT!')) : t(tr('Ready', 'Fertig')))); 
      else e.replaceChildren(h('i', { class: 'ic', html: icon(p.load[r] === 'none' ? 'back' : p.load[r]) }), span('pl', t(LABEL[r])), h('b', null, '◀ ', t(partName(r === 'armL' || r === 'armR' ? 'arm' : r, p.load[r])), ' ▶'));
    });
    this.el.classList.toggle('done', this.ready);
  }
  press(d: 1 | -1 | 0): void {
    const r: Row = ROWS[this.row], p = this.pick;
    if (this.ready) { if (d === 0) return; this.ready = false; this.draw(); return; }
    if (r === 'ready') { this.ready = true; audio.sfx('ui_select'); this.draw(); this.change(); return; }
    if (r === 'random') { p.who = 'own'; p.load = randomLoadout(); audio.sfx('ui_perk'); } else if (r === 'who') { const l = roster(); p.who = l[(l.indexOf(p.who) + (d || 1) + l.length) % l.length]; audio.sfx('ui_tick'); }
    else if (p.who === 'own') { const l = LISTS[r] as readonly string[]; (p.load as unknown as Record<string, string>)[r] = l[(l.indexOf(p.load[r]) + (d || 1) + l.length) % l.length]; audio.sfx('ui_tick'); } else { audio.sfx('ui_deny'); return; }
    this.draw(); this.change();
  }
  /** buttons that are down now count only after they have been let go */
  hold(): void { this.last = 0xffff; this.rep = 0; }
  /** own device of this player */
  poll(dev: Device[], dt: number): void {
    const now = input.read(dev), hit = now & ~this.last; this.rep = now & 15 ? this.rep + dt : 0; let d = hit; if (this.rep > 0.35) { this.rep -= 0.09; d |= now & 15; } this.last = now;
    if (!d) return;
    const step = (n: number) => { if (this.ready) return; let k = this.row; do { k = (k + n + ROWS.length) % ROWS.length; } while (this.pick.who !== 'own' && k > 0 && k < 7); this.row = k; audio.sfx('ui_move'); this.draw(); };
    if (d & IN.U) step(-1); else if (d & IN.D) step(1); else if (d & IN.L) this.press(-1); else if (d & IN.R) this.press(1);
    // a long frame (a fighter model being built) can bring a step and the confirm in one poll: the confirm still counts, after
    // the step. Not after left or right: on the fighter row that would turn the choice on by one more
    if (d & (IN.LA | IN.SP)) { if (!(d & (IN.L | IN.R))) this.press(0); }
    else if (!(d & 15) && d & (IN.RA | IN.BA | IN.TH)) { if (this.ready) { this.ready = false; audio.sfx('ui_back'); this.draw(); } else if (this.onBack) { audio.sfx('ui_back'); this.onBack(); } }
  }
}
const mem: { picks: [Pick, Pick]; stage: number; best: number; level: number; wx: number } = { picks: [{ who: 'own', load: { ...STARTER } }, { who: 'own', load: randomLoadout() }], stage: 0, best: 2, level: 2, wx: 0 };
const LEVELS: [number, T][] = [[0.12, tr('Garden gnome', 'Gartenzwerg')], [0.35, tr('Neighbour', 'Nachbar')], [0.55, tr('Bouncer', 'Türsteher')], [0.78, tr('Debt collector', 'Inkasso')], [1, tr('Tax office', 'Finanzamt')]];

/** both fighters of a setup screen in 3D; follows the pickers */
export class Pair {
  show!: Show; private picks: [Pick, Pick]; private sig: string[] = []; private dirty = 0; private building = false; private stage: StageId;
  constructor(picks: [Pick, Pick], stage: StageId = 'training') { this.picks = picks; this.stage = stage; }
  private defs(): [FighterDef, FighterDef] { return [pickDef(this.picks[0], 'P1'), pickDef(this.picks[1], 'P2')]; }
  async build(): Promise<void> {
    this.building = true; this.sig = this.picks.map((p) => JSON.stringify(p)); const old = this.show as Show | undefined, n = await Show.create(this.stage, this.defs());
    if (old && app.mode !== old) { n.dispose(); return; }
    this.show = n; app.setMode(n); this.place(true); this.building = false;
  }
  /** while fighters are chosen on the grid they stand left and right of it, while parts are chosen in the middle */
  wide = false;
  setWide(on: boolean): void { if (on !== this.wide) { this.wide = on; this.place(false); } }
  private place(cut: boolean): void {
    const n = this.show as Show | undefined; if (!n) return; const x = this.wide ? 2.05 : 0.66;
    n.actor(0, { x: -x, facing: 1 }); n.actor(1, { x, facing: -1 });
    n.shot(this.wide ? { x: 0, y: 1.02, dist: 7.2, yaw: 0, pitch: 1 } : { x: 0, y: 0.84, dist: 5.9, yaw: 0, pitch: 2 }, 5, cut);
  }
  touch(): void { this.dirty = 0.12; }
  frame(dt: number): void {
    if (this.dirty <= 0) return; this.dirty -= dt; if (this.dirty > 0) return; if (this.building) { this.dirty = 0.1; return; }
    // parts are swapped live, another body needs a new model
    const now = this.picks.map((p) => JSON.stringify(p)), old = this.sig; if (now[0] === old[0] && now[1] === old[1]) return;
    if (this.picks.every((p, i) => p.who === 'own' && JSON.parse(old[i]).who === 'own')) { this.defs().forEach((d, i) => { if (now[i] !== old[i]) this.show.equip(i as 0 | 1, d); }); this.sig = now; return; }
    void this.build();
  }
}
/** alone against the computer the arrows and Enter work on the grid as in every other menu (with two players they belong to player 2) */
const MENU_KEYS: Device = { kind: 'keys', map: { L: ['ArrowLeft'], R: ['ArrowRight'], U: ['ArrowUp'], D: ['ArrowDown'], LA: ['Enter', 'NumpadEnter'], RA: [], BA: [], SP: [], TH: [], IM: [], PA: [], RG: [], DASH: [], TAUNT: [] } };
export async function versusSetup(cpu: boolean): Promise<Screen> {
  if (mem.picks[0].who === 'own' && mem.picks[0].load.armR === 'twig') mem.picks[0].load = { ...save.loadout };
  const pair = new Pair(mem.picks); await pair.build(); void audio.music('title');
  /** a side on the grid, or with its own snowman in the list of parts, or done */
  const inGrid = [true, true];
  const changed = (c: 0 | 1) => { pair.touch(); if (!inGrid[c]) { G.cur[c] = cellOf(mem.picks[c].who); G.draw(); } };
  const P = [new Picker(0, mem.picks[0], () => changed(0), t(tr('PLAYER 1', 'SPIELER 1'))), new Picker(1, mem.picks[1], () => changed(1), cpu ? t(tr('COMPUTER', 'COMPUTER')) : t(tr('PLAYER 2', 'SPIELER 2')))] as const;
  const G: Grid = new Grid([mem.picks[0].who, mem.picks[1].who], cpu, cpu ? t(tr('Against the computer', 'Gegen den Computer')) : t(tr('Sofa duel', 'Sofa-Duell')), {
    hover: (c, id) => { if (mem.picks[c].who === id) return; mem.picks[c].who = id; P[c].draw(); pair.touch(); },
    pick: (c, id) => { mem.picks[c].who = id; inGrid[c] = false; if (id === 'own') { P[c].ready = false; P[c].row = 1; } else P[c].ready = true; P[c].draw(); pair.touch(); },
    unpick: (c) => { P[c].ready = false; inGrid[c] = true; P[c].draw(); },
    // against the computer, back from its column means back to your own choice
    back: (c) => { if (cpu && c === 1) { inGrid[0] = mem.picks[0].who !== 'own'; P[0].ready = false; P[0].draw(); if (inGrid[0]) G.undo(0, true); audio.sfx('ui_back'); } else if (c === 0) { audio.sfx('ui_back'); void app.go(() => menuScreen()); } },
    clicker: () => (P[0].ready || (!inGrid[0] && mem.picks[0].who === 'own') ? 1 : 0),
  });
  for (const c of [0, 1] as const) P[c].onBack = () => { inGrid[c] = true; G.undo(c, true); };
  const layout = () => {
    let parts = false;
    for (const c of [0, 1] as const) { const own = !inGrid[c] && mem.picks[c].who === 'own'; parts ||= own; P[c].el.classList.toggle('is-out', !own); G.cards[c].classList.toggle('is-out', own); }
    pair.setWide(!parts);
  };
  const bar = div('vs-bar'); let level = mem.level;
  const drawBar = () => {
    const c = (l: string, v: Child, f: (d: 1 | -1) => void) => h('button', { class: 'vs-opt', click: () => { f(1); audio.sfx('ui_tick'); drawBar(); } }, span('pl', l), h('b', null, v));
    bar.replaceChildren(c(t(tr('Stage', 'Arena')), t(STAGES[mem.stage][1]), (d) => { mem.stage = (mem.stage + d + STAGES.length) % STAGES.length; }), c(t(tr('Rounds to win', 'Runden zum Sieg')), String(mem.best), () => { mem.best = (mem.best % 3) + 1; }), c(t(tr('Weather', 'Wetter')), t(climateLabel(CLIMATES[mem.wx], STAGES[mem.stage][0])), (d) => { mem.wx = (mem.wx + d + CLIMATES.length) % CLIMATES.length; }), cpu ? c(t(tr('Computer', 'Computer')), strength(level, LEVELS.length, LEVELS[level][1]), (d) => { level = mem.level = (level + d + LEVELS.length) % LEVELS.length; }) : '');
  };
  drawBar(); layout(); let started = false, turn = 0; const reader = ['', ''];
  const s: Screen = {
    el: div('scr vs-setup has-grid', G.el, P[0].el, P[1].el, bar, div('vs-hint', cpu ? t(tr('Pick yourself first, then your victim. Prices do not apply here. Ruprecht is crying.', 'Erst dich aussuchen, dann dein Opfer. Hier ist alles umsonst. Ruprecht weint.')) : t(tr('Everybody uses their own buttons.', 'Jeder benutzt seine eigenen Tasten.')), ...(touch.on ? [' ', t(tr('Tap = OK, ◀ = back', 'Tippen = OK, ◀ = zurück'))] : cpu ? [' ', cap('LA'), ' = OK  ', cap('RA'), t(tr(' = back', ' = zurück'))] : keysOf2()))),
    nav: (n) => { if (n === 'back' && app.navFrom === 'pad') return true; return n !== 'back' && n !== 'prev' && n !== 'next' ? true : n === 'back' ? false : (n === 'prev' ? (mem.stage = (mem.stage + STAGES.length - 1) % STAGES.length) : (mem.stage = (mem.stage + 1) % STAGES.length), drawBar(), audio.sfx('ui_tick'), true); },
    back: () => void app.go(() => menuScreen()),
    shown: () => void G.gag(),
    frame: (dt) => {
      if (app.busy || app.top !== s || started) return;
      // whoever reads a device now (grid or list, this side or the other) first waits until its buttons are let go
      const poll = (c: 0 | 1, dev: ReturnType<typeof devices>, d: number) => {
        const grid = inGrid[c] || mem.picks[c].who !== 'own', now = `${c}${grid}`;
        if (reader[d] !== now) { reader[d] = now; if (grid) G.hold(c); else P[c].hold(); }
        if (grid) G.poll(c, dev, dt); else P[c].poll(dev, dt);
      };
      if (cpu) { turn = P[0].ready ? 1 : 0; poll(turn as 0 | 1, [...devices(0, false), MENU_KEYS], 0); P[1 - turn as 0 | 1].el.classList.add('wait'); P[turn].el.classList.remove('wait'); G.el.classList.toggle('turn2', turn === 1); } else { poll(0, devices(0, true), 0); poll(1, devices(1, true), 1); }
      input.endTick(); layout(); pair.frame(dt);
      if (P[0].ready && P[1].ready && !G.busy) { started = true; audio.sfx('ui_start'); setTimeout(() => void duel({ picks: structuredClone(mem.picks), cpu: cpu ? LEVELS[level][0] : -1, stage: mem.stage, best: mem.best, wins: [0, 0], wx: mem.wx }), 350); }
    },
  };
  return s;
}

/** wx: index into CLIMATES (thaw and weather), 0 = the forecast of the stage */
export interface Duel { picks: [Pick, Pick]; cpu: number; stage: number; best: number; wins: [number, number]; wx?: number; rec?: Replay }
export async function duel(d: Duel): Promise<void> {
  // every match is recorded: a new replay with the first round, the same one for the rounds after it
  if (!d.rec || d.wins[0] + d.wins[1] === 0) d.rec = newReplay({ mode: d.cpu < 0 ? 'sofa' : 'cpu', picks: d.picks, names: [pickName(d.picks[0], 0), pickName(d.picks[1], 1)], schemes: [schemeOf(0), d.cpu < 0 ? schemeOf(1) : null], stage: STAGES[d.stage][0], best: d.best });
  const rec = d.rec, seed = (Math.random() * 1e9) | 0;
  await app.go(async () => {
    const defs: [FighterDef, FighterDef] = [pickDef(d.picks[0], 'P1'), pickDef(d.picks[1], 'P2')], st = STAGES[d.stage], o1 = d.picks[1].who, round = d.wins[0] + d.wins[1] + 1, info = (i: 0 | 1) => ({ name: pickNameT(d.picks[i], i), title: d.picks[i].who === 'own' ? '' : opponent(d.picks[i].who).title, wins: d.wins[i] }), voice = (i: 0 | 1) => (d.picks[i].who === 'own' ? 'snowman' : opponent(d.picks[i].who).voice);
    const m = await FightMode.create({
      defs, info: [info(0), info(1)], stage: st[0], music: st[2], voices: [voice(0), voice(1)], intro: 'short', quip: d.picks[0].who === MATSCH && o1 === MATSCH ? [1, MATSCH_MIRROR] : undefined, humans: d.cpu < 0 ? [0, 1] : [0], opts: climateOpts(CLIMATES[d.wx ?? 0] ?? 'forecast', st[0]), rounds: d.best, round: d.best > 1 ? round : 0,
      sources: () => [new Human(0, d.cpu < 0), d.cpu < 0 ? new Human(1, true) : new Cpu(1, d.cpu, o1 === 'own' ? STYLES.balanced : kitStyle(o1) ?? opponent(o1).style, Date.now() & 0xffff)],
      seed, prepare: (fm) => { fm.run.tape = [[], []]; },
      onEnd: (w, fm) => { if (fm.run.tape) { addRound(rec, seed, w, fm.run.tape[0], fm.run.tape[1]); if (import.meta.env.DEV && !simulate(rec, rec.rounds.length - 1).ok) console.warn('replay: the recorded round does not play back to the same world'); } roundOver(d, w); }, onPause: (fm) => app.push(pauseScreen(fm, { quit: tr('Back to the setup', 'Zurück zur Auswahl'), onQuit: () => void app.go(() => versusSetup(d.cpu >= 0)), defs, restart: () => void duel({ ...d, wins: [0, 0] }) })),
    });
    return m.screen;
  });
}
function roundOver(d: Duel, w: World): void {
  if (d.cpu >= 0) award({ w, me: 0, won: w.winner === 0, mode: 'versus' });
  const win = w.winner; if (win === 0 || win === 1) d.wins[win]++; else { d.wins[0]++; d.wins[1]++; }
  if (d.wins[0] < d.best && d.wins[1] < d.best) { void duel(d); return; }
  const draw = d.wins[0] === d.wins[1], who = d.wins[0] > d.wins[1] ? 0 : 1; void audio.music('victory'); if (!draw) audio.announce(who ? 'player_2' : 'player_1');
  // only the hardest computer counts for the rank, and only when it loses
  const rk = d.cpu >= LEVELS[LEVELS.length - 1][0] && !draw && who === 0 ? count(true, 'cpu') : null;
  app.push({ el: div('scr finish duel-end', h('h1', null, draw ? t(tr('DRAW. BORING.', 'UNENTSCHIEDEN. LANGWEILIG.')) : t(tr(`${pickName(d.picks[who], who)} WINS`, `${pickName(d.picks[who], who)} GEWINNT`))), h('p', { class: 'obit' }, draw ? t(tr('Two puddles. One winner: the floor.', 'Zwei Pfützen. Ein Sieger: der Boden.')) : t(tr('The other one was having an off decade.', 'Der andere hatte ein schlechtes Jahrzehnt.'))), div('score', `${d.wins[0]} : ${d.wins[1]}`), rk ? rankCard(rk) : null,
    div('row', h('button', { class: 'btn big is-first', click: () => void duel({ ...d, wins: [0, 0] }) }, t(tr('Rematch', 'Revanche'))), h('button', { class: 'btn', click: () => void app.go(() => versusSetup(d.cpu >= 0)) }, t(tr('Other parts', 'Andere Teile'))), h('button', { class: 'btn', click: () => void app.go(() => menuScreen()) }, t(tr('Menu', 'Menü')))), d.rec ? replayButtons(d.rec, { watch: true }) : null) });
}

export function versusMenu(): Screen {
  const e = (n: T, sub: T, ic: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: () => { audio.sfx('ui_select'); f(); } }, h('i', { class: 'ic', html: icon(ic) }), h('span', null, t(n)), h('small', null, t(sub)));
  const s: Screen = { el: div('scr sub', div('menu', h('h2', null, t(tr('VERSUS', 'DUELL'))), e(tr('Two players', 'Zwei Spieler'), tr('One sofa, one keyboard, no mercy', 'Ein Sofa, eine Tastatur, keine Gnade'), 'versus', () => void app.go(() => versusSetup(false)), true), e(tr('Against the computer', 'Gegen den Computer'), tr('It does not get tired. You do.', 'Der wird nicht müde. Du schon.'), 'robovac', () => void app.go(() => versusSetup(true))), e(tr('Online', 'Online'), tr('Insult people in other countries', 'Leute in anderen Ländern beleidigen'), 'online', () => void app.go(() => onlineScreen())), e(tr('Replays', 'Replays'), tr('Watch it again. With the VAR.', 'Noch mal ansehen. Mit Videobeweis.'), 'book', () => app.push(replaysScreen())), e(tr('Back', 'Zurück'), tr('Chicken', 'Feigling'), 'arrow', () => app.close(s)))), back: () => app.close(s) };
  return s;
}
