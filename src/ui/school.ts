// Combo school: the game itself looks for combos with the parts you are wearing, shows them to you and lets you copy them.
import { audio } from '../audio/engine.ts';
import { ACTS, arena, inputsOf, searching, type Act, type Node, type SearchOpts } from '../game/combolab.ts';
import { t, tr, type T } from '../game/lang.ts';
import { persist, save } from '../game/save.ts';
import { inNeutral } from '../sim/step.ts';
import type { FighterDef, Slot, World } from '../sim/types.ts';
import { cloneWorld } from '../sim/world.ts';
import { app, type Screen } from './app.ts';
import { div, h, rich, span } from './dom.ts';
import type { FightMode } from './fightMode.ts';
import { icon } from './icon.ts';
import { award } from './medals.ts';
import { SLOT_INPUT } from './screens/moves.ts';

export interface Lesson { tier: number; seq: Act[]; dmg: number; hits: number; tape: number[] }
export const TIERS: { name: T; text: T; coal: number; o: SearchOpts; ok(n: Node): boolean }[] = [
  { name: tr('Starter Pack', 'Starterpaket'), text: tr('Costs nothing. Like you', 'Kostet nichts. Wie du'), coal: 5, o: { depth: 4 }, ok: (n) => n.seq.length >= 3 && n.seq.length <= 4 && !n.seq.some((s) => MOVES.has(s)) },
  { name: tr('Crowd Pleaser', 'Publikumsliebling'), text: tr('Still free, but now with height', 'Immer noch umsonst, aber mit Höhe'), coal: 10, o: { depth: 8 }, ok: (n) => n.seq.length >= 4 && n.seq.length <= 8 && n.seq.some((s) => s.startsWith('air')) },
  { name: tr('Premium Violence', 'Premium-Gewalt'), text: tr('Costs up to three bars of Frost', 'Kostet bis zu drei Balken Frost'), coal: 15, o: { depth: 8, frost: 3 }, ok: (n) => n.seq.length >= 4 && n.seq.length <= 9 && n.seq.some((s) => s.endsWith('+') || s === 'rush' || s === 'impact') },
  { name: tr('Feature Film', 'Abendfüllender Spielfilm'), text: tr('Needs a full Rage gauge and popcorn', 'Braucht volle Wut und Popcorn'), coal: 20, o: { depth: 6, rage: 3 }, ok: (n) => n.seq.length >= 3 && n.seq.length <= 7 && n.seq[n.seq.length - 1] === 'rage3' && n.seq.filter((s) => s === 'rage3').length === 1 },
  // part 2, at the end so that the combos learned before keep their numbers in the save: a combo that ends in Critical Mass
  { name: tr('Critical Mass', 'Kritische Masse'), text: tr('Two bars of Rage and a rumour that grows', 'Zwei Balken Wut und ein Gerücht, das wächst'), coal: 15, o: { depth: 5, rage: 2, acts: [...ACTS, 'rage2'] }, ok: (n) => n.seq.length >= 2 && n.seq.length <= 6 && n.seq[n.seq.length - 1] === 'rage2' && n.seq.filter((s) => s.startsWith('rage')).length === 1 },
];
const MOVES = new Set<string>(['jc', 'jump', 'dash', 'rush']);
const cache = new Map<string, Lesson[]>();
const nap = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** the best combo of every tier for these parts; takes about half a second, in small bites */
export async function lessons(d: FighterDef, foe: FighterDef): Promise<Lesson[]> {
  const key = JSON.stringify([d.loadout, foe.loadout]), have = cache.get(key); if (have) return have;
  const out: Lesson[] = [];
  for (const [tier, x] of TIERS.entries()) {
    // everything must also work for somebody who is three frames late
    const good: Node[] = []; let at = performance.now();
    for (const beam of [45, 160]) {
      const g = searching(d, { enemy: foe, real: true, lag: 3, beam, ...x.o }); let r = g.next();
      while (!r.done) { if (performance.now() - at > 10) { await nap(); at = performance.now(); } r = g.next(); }
      good.push(...r.value.filter(x.ok));
    }
    const n = good.sort((a, b) => b.dmg - a.dmg)[0];
    if (n) out.push({ tier, seq: n.seq as Act[], dmg: Math.round(n.dmg), hits: n.hits, tape: inputsOf(n) });
  }
  cache.set(key, out); return out;
}
/** how a step is pressed, in the notation of rich() */
export function stepInput(a: Act): string {
  if (a === 'jc' || a === 'jump') return '{U}'; if (a === 'dash' || a === 'rush') return '{DASH}'; if (a === 'stH2' || a === 'stH3') return '{RA}';
  const air = a.startsWith('air'), s = a.replace('+', '') as Slot, k = air ? (SLOT_INPUT[s] ?? '').replace('{U} ', '') : SLOT_INPUT[s] ?? '';
  return a.endsWith('+') ? k.replace('{SP}', '{PA} + {SP}') : k;
}
const stepName = (a: Act, d: FighterDef): string => (a === 'jc' ? t(tr('jump!', 'springen!')) : a === 'jump' ? t(tr('jump', 'springen')) : a === 'dash' ? 'Dash' : a === 'rush' ? t(tr('Powder Rush', 'Pulverrausch')) : d.moves[a as Slot]?.name ?? a);

export class School {
  readonly el = div('trial'); on = false;
  private m: () => FightMode; private defs: [FighterDef, FighterDef]; private list: Lesson[] = []; private i = 0;
  private tape: number[] | null = null; private ti = 0; private at = 0; private wait = 0; private state: 'demo' | 'play' | 'ok' | 'bad' = 'play';
  private was = { s: '', combo: 0, cine: false }; private armed: string | null = null; private steps: HTMLElement[] = []; private before: World | null = null;
  constructor(m: () => FightMode, defs: [FighterDef, FighterDef]) { this.m = m; this.defs = defs; this.el.style.display = 'none'; }
  get lesson(): Lesson | undefined { return this.list[this.i]; }
  key(l: Lesson): string { return `${this.defs[0].loadout.armR}:${l.tier}`; }
  async all(): Promise<Lesson[]> { return (this.list = await lessons(this.defs[0], this.defs[1])); }
  start(i: number): void {
    if (!this.list.length) return; const w = this.m().w; this.before ??= cloneWorld(w); this.on = true; this.view(true); this.i = (i + this.list.length) % this.list.length; const l = this.lesson!;
    this.steps = l.seq.map((a) => div('tstep', div('tk', rich(stepInput(a))), h('small', null, stepName(a, this.defs[0]))));
    this.el.replaceChildren(div('trial-h', h('b', null, t(TIERS[l.tier].name)), h('small', null, `${this.i + 1}/${this.list.length} · ${l.hits} ${t(tr('hits', 'Treffer'))} · ${l.dmg} ${t(tr('damage', 'Schaden'))}`)), div('trial-s', ...this.steps), div('trial-f', this.foot = span('trial-say')));
    this.el.style.display = ''; this.demo();
  }
  private foot!: HTMLElement;
  private say(x: T): void { this.foot.replaceChildren(rich(t(x)), ' ', h('kbd', null, '1'), t(tr('show again', 'noch mal zeigen')), h('kbd', null, '2'), t(tr('next', 'nächste')), h('kbd', null, '3'), t(tr('leave', 'Schluss'))); }
  private set(s: 'demo' | 'play' | 'ok' | 'bad'): void { this.state = s; this.el.className = `trial on ${s === 'demo' ? 'in' : s === 'ok' ? 'ok' : s === 'bad' ? 'bad' : ''}`; }
  demo(): void { if (!this.lesson) return; this.tape = this.lesson.tape; this.ti = 0; this.place(); this.set('demo'); this.say(tr('Watch.', 'Zuschauen.')); }
  private play(): void { this.tape = null; this.place(); this.set('play'); this.say(tr('Your turn!', 'Jetzt du!')); }
  /** both back to where the combo begins */
  private place(): void {
    const w = this.m().w, n = arena(this.defs[0], this.defs[1], 0.85, { ...w.opts, noPiles: true, training: true }); n.f[0].frost = 6000; n.f[0].rage = 3000;
    Object.assign(w, cloneWorld(n)); this.at = 0; this.armed = null; this.wait = 0; this.was = { s: 'idle', combo: 0, cine: false }; this.mark();
  }
  private mark(): void { this.steps.forEach((x, i) => { x.classList.toggle('done', i < this.at); x.classList.toggle('next', i === this.at); }); }
  /** the lesson sits at the bottom: the fighters move up and away, frame meter and record make room */
  private view(on: boolean): void { const m = this.m(); m.el.classList.toggle('schooling', on); m.scene.camera.rest = on ? { dist: 6.5, y: 0.72 } : { dist: 4.75, y: 1.02 }; }
  stop(): void { if (!this.on) return; this.on = false; this.view(false); this.tape = null; this.el.style.display = 'none'; if (this.before) { Object.assign(this.m().w, cloneWorld(this.before)); this.before = null; } }
  next(): void { if (this.on) this.start(this.i + 1); }
  /** the buttons of the demonstration; null = the player's own */
  feed(): number | null { if (!this.tape) return null; return this.tape[this.ti++] ?? 0; }

  tick(w: World): void {
    if (!this.on || !this.lesson) return; const a = w.f[0], b = w.f[1], l = this.lesson, p = this.was;
    if (a.state === 'attack' && a.mt === 1 && a.hitstop === 0) this.armed = a.slot;
    const want = l.seq[this.at], live = this.state === 'demo' || this.state === 'play';
    if (live && want) {
      const go = want === 'jc' || want === 'jump' ? a.state === 'air' && p.s !== 'air' : want === 'dash' ? a.state === 'dashF' && p.s !== 'dashF' : want === 'rush' ? a.state === 'rush' && p.s !== 'rush' : want === 'rage3' ? !!w.cine && !p.cine
        : b.combo > p.combo && this.armed !== null && this.armed === want;
      if (go && (this.at === 0 || b.combo > 0 || w.cine)) { this.at++; this.armed = null; audio.sfx('ui_tick'); this.mark(); }
    }
    this.was = { s: a.state, combo: b.combo, cine: !!w.cine };
    const calm = b.combo === 0 && inNeutral(b) && inNeutral(a) && !w.cine;
    if (this.state === 'demo') { if (this.ti >= this.tape!.length && calm && ++this.wait > 45) this.play(); }
    else if (this.state === 'play') {
      if (this.at >= l.seq.length) this.done(l);
      else if (this.at > 0 && b.combo === 0 && inNeutral(b)) { this.set('bad'); audio.sfx('ui_deny'); this.say(tr('Dropped it. Again!', 'Runtergefallen. Noch mal!')); }
    } else if (calm && ++this.wait > (this.state === 'ok' ? 70 : 40)) { if (this.state === 'ok') { const n = this.list.findIndex((x) => !save.learned.includes(this.key(x))); if (n >= 0) this.start(n); else this.play(); } else this.play(); }
  }
  private done(l: Lesson): void {
    this.set('ok'); audio.sfx('super_ready'); audio.announce('combo_great'); const k = this.key(l), x = TIERS[l.tier], first = !save.learned.includes(k);
    this.say(first ? tr('Learned!', 'Gelernt!') : tr('Still got it.', 'Kannst es noch.')); this.m().hud.announce(t(tr('LEARNED!', 'GELERNT!')), 'go', 900);
    if (first) { save.learned.push(k); save.coal += x.coal; persist(); app.toast('book', t(x.name), `+${x.coal} ${t(tr('coal', 'Kohle'))}`); award({ event: 'school' }); }
  }
}

/** list of the lessons for the current parts */
export function schoolScreen(s: School, m: FightMode): Screen {
  m.pause(true); const box = div('menu'), close = () => { app.close(scr); m.pause(false); };
  const scr: Screen = { el: div('scr sub school', div('panel big', h('h2', null, t(tr('COMBO SCHOOL', 'COMBO-SCHULE'))), h('p', null, t(tr('Fresh from the lab, made for exactly the parts you are wearing.', 'Frisch aus dem Labor, genau für die Teile, die du gerade trägst.'))), box)), back: close };
  box.append(div('snowload', h('i', null), h('i', null), h('i', null)));
  void s.all().then((list) => {
    box.replaceChildren(...list.map((l, i) => { const got = save.learned.includes(s.key(l)); return h('button', { class: `entry lesson${got ? ' got' : ''}${i ? '' : ' is-first'}`, click: () => { audio.sfx('ui_select'); close(); s.start(i); } }, h('i', { class: 'ic', html: icon(got ? 'star' : 'book') }), h('span', null, t(TIERS[l.tier].name)), h('small', null, t(TIERS[l.tier].text), ` · ${l.hits} ${t(tr('hits', 'Treffer'))} · ${l.dmg} ${t(tr('damage', 'Schaden'))}`), div('lesson-s', ...l.seq.map((a) => rich(stepInput(a))))); }));
    app.focus.attach(scr.el);
  });
  return scr;
}
