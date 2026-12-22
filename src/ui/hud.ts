// Everything on top of a running fight: gauges, combo counter, call-outs, announcements, speech bubbles.
// Markup is built once, afterwards only transforms, classes and short texts change.
import * as THREE from 'three';
import { audio } from '../audio/engine.ts';
import { t, tr, txt, type T, type Txt } from '../game/lang.ts';
import { save } from '../game/save.ts';
import type { FightScene } from '../render/fightScene.ts';
import { FROST, FROST_MAX, HP, RAGE_AT } from '../sim/consts.ts';
import type { FighterDef, GameEvent, World } from '../sim/types.ts';
import { div, h, span } from './dom.ts';
import { icon } from './icon.ts';
import { KitWidget } from './kitHud.ts';
import { ThawHud } from './thawHud.ts';

/** name and title may come in both languages, so that the HUD can follow a switch of the language in the pause menu */
export interface SideInfo { name: Txt; title?: Txt; perks?: { icon: string; n: number }[]; wins?: number }
const RANKS: [number, T][] = [[4, tr('COOL', 'COOL')], [6, tr('CHILLY', 'FROSTIG')], [8, tr('ICE COLD', 'EISKALT')], [11, tr('AVALANCHE', 'LAWINE')], [15, tr('ABSOLUTE ZERO', 'ABSOLUTER NULLPUNKT')], [20, tr('ICE AGE', 'EISZEIT')]];
const W = {
  counter: tr('COUNTER', 'KONTER'), punish: tr('PUNISH', 'BESTRAFT'), perfect: tr('PERFECT PARRY', 'PERFEKTE PARADE'), reversal: tr('MELT REVERSAL', 'BEFREIUNG'), tech: tr('NO HUGS', 'KEINE UMARMUNG'),
  armor: tr('ARMOUR', 'PANZERUNG'), stolen: tr('SNOW THEFT', 'SCHNEEDIEBSTAHL'), meltdown: tr('MELTDOWN', 'KERNSCHMELZE'), crack: tr('GUARD CRACKED', 'DECKUNG GEKNACKT'), hits: tr('HITS', 'TREFFER'), revive: tr('SECOND WINTER', 'ZWEITER WINTER'), first: tr('FIRST HIT', 'ERSTER TREFFER'), rage: tr('RAGE', 'WUT'),
};

class Side {
  readonly el: HTMLElement; private fill: HTMLElement; private trail: HTMLElement; private snow: HTMLElement; private frost: HTMLElement[]; private frostBox: HTMLElement; private rage: HTMLElement; private rageBox: HTMLElement; private lvl: HTMLElement;
  private kg: HTMLElement; readonly combo: HTMLElement; private hits: HTMLElement; private dmg: HTMLElement; private rank: HTMLElement; readonly calls: HTMLElement; readonly portrait: HTMLElement; private pips: HTMLElement;
  private ammo: HTMLElement; private lastAmmo = -1; private info: SideInfo; private nameEl: HTMLElement; private titleEl: HTMLElement | null; private words: [HTMLElement, T][] = [];
  private shown = 0; private trailV = 1; private last = 1; private hold = 0; private lastFrost = -1; private lastRage = -1; private comboOff = 0; private lastSnow = -1;
  readonly i: 0 | 1; private def: FighterDef; private kit: KitWidget;
  constructor(i: 0 | 1, def: FighterDef, s: SideInfo, rounds: number) {
    this.i = i; this.def = def; this.info = s;
    const word = (cls: string, x: T) => { const e = span(cls, t(x)); this.words.push([e, x]); return e; };
    this.fill = h('i', { class: 'hp-fill' }); this.trail = h('i', { class: 'hp-trail' }); this.snow = h('i', { class: 'hp-snow' }); this.kg = span('hp-kg');
    this.frost = Array.from({ length: 6 }, () => h('b')); this.frostBox = div('frost', ...this.frost.map((b) => h('i', null, b)), word('frost-melt', W.meltdown));
    // the next thing to throw: fills up like a clock, jumps when it is ready
    this.ammo = h('em', { class: 'ammo is-ready' }); this.frostBox.append(this.ammo);
    this.rage = h('i'); this.lvl = span('rage-lvl', '0'); this.rageBox = div('rage', div('rage-bar', this.rage), this.lvl, word('rage-tag', W.rage));
    this.portrait = div('portrait'); this.pips = div('pips', ...Array.from({ length: rounds > 1 ? rounds : 0 }, (_, k) => h('i', { class: k < (s.wins ?? 0) ? 'on' : '' })));
    this.hits = span('combo-n'); this.dmg = span('combo-d'); this.rank = span('combo-r'); this.combo = div('combo', div('combo-h', this.hits, word('combo-w', W.hits)), this.dmg, this.rank); this.calls = div('calls');
    this.nameEl = h('b', null, txt(s.name)); this.titleEl = s.title && txt(s.title) ? span('title', txt(s.title)) : null;
    this.el = div(`side p${i + 1}`, div('top', this.portrait, div('gauge', div('hp', this.trail, this.snow, this.fill, h('u', { class: 'hp-crack' })), div('plate', this.nameEl, this.titleEl, this.pips), this.frostBox), this.kg),
      div('perks', ...(s.perks ?? []).map((p) => h('i', { class: 'ic', html: icon(p.icon) }, p.n > 1 ? h('u', null, String(p.n)) : null))), (this.kit = new KitWidget(i, def)).el, this.combo, this.calls, this.rageBox);
  }
  update(w: World, dt: number): void {
    const f = w.f[this.i], foe = w.f[(1 - this.i) as 0 | 1], max = this.def.maxHp, v = Math.max(0, f.hp / max);
    if (v < this.last - 0.0005) { this.el.classList.remove('is-hit'); void this.el.offsetWidth; this.el.classList.add('is-hit'); }
    if (Math.abs(v - this.last) > 0.0002) { this.last = v; this.fill.style.transform = `scaleX(${Math.min(1, v).toFixed(4)})`; this.kg.textContent = save.settings.kg ? `${Math.round((f.hp / HP) * 184)} kg` : ''; this.el.classList.toggle('is-low', v > 0 && v < RAGE_AT); this.el.classList.toggle('is-over', v > 1.001); }
    else if (!this.shown) { this.fill.style.transform = `scaleX(${Math.min(1, v)})`; this.shown = 1; this.trailV = v; this.kg.textContent = save.settings.kg ? `${Math.round((f.hp / HP) * 184)} kg` : ''; }
    // the damage of a combo stays visible until it is over
    if (f.combo > 0 || f.hitstop > 0) this.hold = 0.35; else this.hold -= dt;
    if (this.trailV < v) this.trailV = v; else if (this.hold <= 0 && this.trailV > v) this.trailV = Math.max(v, this.trailV - dt * 0.75);
    this.trail.style.transform = `scaleX(${Math.min(1, this.trailV).toFixed(4)})`;
    let on = 0; for (const p of w.piles) if (p.owner === this.i) on += p.amt; const sn = Math.min(1, v + on / max);
    if (Math.abs(sn - this.lastSnow) > 0.002) { this.lastSnow = sn; this.snow.style.transform = `scaleX(${sn.toFixed(4)})`; }
    const am = f.reload > 0 ? Math.min(0.99, 1 - f.reload / f.reloadOf) : 1;
    if (Math.abs(am - this.lastAmmo) > 0.02 || (am === 1 && this.lastAmmo < 1)) { this.lastAmmo = am; this.ammo.style.setProperty('--a', `${Math.round(am * 360)}deg`); this.ammo.classList.toggle('is-ready', am === 1); }
    const fr = f.burnout > 0 ? -f.frost : f.frost;
    if (Math.abs(fr - this.lastFrost) > 12 || (fr >= FROST_MAX && this.lastFrost < FROST_MAX)) {
      this.lastFrost = fr; this.frostBox.classList.toggle('is-melt', f.burnout > 0);
      this.frost.forEach((b, k) => { const q = Math.min(1, Math.max(0, f.frost / 1000 - k)); b.style.transform = `scaleX(${q.toFixed(3)})`; b.classList.toggle('full', q >= 1); });
    }
    if (Math.abs(f.rage - this.lastRage) > 6 || (f.rage === 3000 && this.lastRage < 3000) || (f.rage === 0 && this.lastRage > 0)) {
      const l = Math.floor(f.rage / 1000), was = Math.floor(Math.max(0, this.lastRage) / 1000); this.lastRage = f.rage;
      this.rage.style.transform = `scaleX(${(l >= 3 ? 1 : (f.rage % 1000) / 1000).toFixed(3)})`; this.lvl.textContent = l >= 3 ? 'MAX' : String(l);
      this.rageBox.className = `rage lv${l}`; if (l > was && this.shown) { this.rageBox.classList.add('pop'); if (l === 3 || was === 0) audio.sfx('super_ready', { gain: 0.6 }); }
    }
    this.kit.update(w);
    // combo of this side = hits on the other one
    if (foe.combo > 1) this.showCombo(foe.combo, foe.comboDmg); else if (this.comboOff > 0) { this.comboOff -= dt; if (this.comboOff <= 0) this.combo.className = 'combo out'; }
  }
  private lastN = 0;
  private showCombo(n: number, d: number): void {
    if (n === this.lastN && this.comboOff > 0) { this.comboOff = 1.1; return; }
    this.lastN = n; this.comboOff = 1.1; this.hits.textContent = String(n); this.dmg.textContent = String(Math.round(d));
    let r = ''; for (const [k, x] of RANKS) if (n >= k) r = t(x); this.rank.textContent = r;
    this.combo.className = 'combo'; void this.combo.offsetWidth; this.combo.className = `combo on${n >= 11 ? ' hot' : ''}`;
  }
  /** the language was switched in the pause menu */
  relang(): void {
    this.nameEl.textContent = txt(this.info.name); if (this.titleEl && this.info.title) this.titleEl.textContent = txt(this.info.title);
    for (const [e, x] of this.words) e.textContent = t(x);
    this.kit.relang();
  }
  /** pressed although there is nothing to throw */
  empty(): void { this.ammo.classList.remove('is-empty'); void this.ammo.offsetWidth; this.ammo.classList.add('is-empty'); }
  call(text: string, cls: string): void {
    const e = div(`call ${cls}`, span('', text)); this.calls.append(e); while (this.calls.children.length > 3) this.calls.firstChild!.remove(); setTimeout(() => e.remove(), 1150);
  }
}

export class Hud {
  readonly el: HTMLElement; readonly sides: [Side, Side]; private timer: HTMLElement; private center: HTMLElement; private bubbles: [HTMLElement, HTMLElement]; private bt = [0, 0]; private lastT = -1;
  private scene: FightScene; readonly extra = div('hud-extra'); readonly thaw = new ThawHud(); private tag: [HTMLElement, Txt] | null = null;
  constructor(scene: FightScene, defs: [FighterDef, FighterDef], info: [SideInfo, SideInfo], o: { rounds?: number; boss?: boolean; time?: boolean; tag?: Txt } = {}) {
    this.scene = scene; this.sides = [new Side(0, defs[0], info[0], o.rounds ?? 1), new Side(1, defs[1], info[1], o.rounds ?? 1)];
    this.timer = div('timer', o.time === false ? '∞' : ''); this.center = div('center'); this.bubbles = [div('bubble p1'), div('bubble p2')];
    this.el = div(`hud${o.boss ? ' boss' : ''}`, this.sides[0].el, this.sides[1].el, div('clock', this.timer, o.tag ? (this.tag = [span('clock-tag', txt(o.tag)), o.tag])[0] : null), this.center, this.bubbles[0], this.bubbles[1], this.extra, this.thaw.el);
    if (o.time === false) this.lastT = -2;
  }
  /** after a switch of the language in the pause menu: names, titles, gauges, kits and the thermometer in the new one */
  relang(): void { this.sides[0].relang(); this.sides[1].relang(); this.thaw.relang(); if (this.tag) this.tag[0].textContent = txt(this.tag[1]); }
  update(w: World, dt: number): void {
    this.sides[0].update(w, dt); this.sides[1].update(w, dt); this.thaw.update(w);
    if (this.lastT !== -2) { const s = Math.ceil(w.timer / 60); if (s !== this.lastT) { this.lastT = s; this.timer.textContent = String(s); this.timer.classList.toggle('late', s <= 10); if (s <= 10 && s > 0 && w.phase === 'fight') audio.sfx('time_warning', { gain: 0.5 }); } }
    for (const i of [0, 1] as const) if (this.bt[i] > 0) { this.bt[i] -= dt; if (this.bt[i] <= 0) this.bubbles[i].classList.remove('on'); else this.place(i); }
  }
  private place(i: 0 | 1): void {
    const v = this.scene.views[i], p = v3.copy(v.headPos); p.y += v.body.dims.headR + 0.2; p.project(this.scene.camera.cam);
    const b = this.bubbles[i], box = this.el.getBoundingClientRect(), x = (p.x * 0.5 + 0.5) * innerWidth - box.left, y = (0.5 - p.y * 0.5) * innerHeight - box.top;
    b.style.transform = `translate(${Math.max(box.width * 0.16, Math.min(box.width * 0.84, x)).toFixed(1)}px,${Math.max(box.height * 0.26, y).toFixed(1)}px)`;
  }
  say(i: 0 | 1, text: string, seconds = 2.4): void { const b = this.bubbles[i]; b.replaceChildren(h('p', null, text)); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); this.bt[i] = seconds; this.place(i); }
  hush(): void { this.bt = [0.01, 0.01]; }
  announce(text: string, cls = '', ms = 1200, sub = ''): void {
    const e = div(`ann ${cls}`, h('b', { data: { t: text } }, text), sub ? span('ann-sub', sub) : null); this.center.replaceChildren(e); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 320); }, ms);
  }
  /** name card of a fighter during the entrance */
  card(i: 0 | 1, name: string, title: string, hint = ''): void { this.center.replaceChildren(div(`card p${i + 1}`, h('b', null, name), span('card-t', title), hint ? span('card-h', hint) : null)); }
  clearCenter(): void { for (const e of [...this.center.children]) { e.classList.add('out'); setTimeout(() => e.remove(), 320); } }
  event(e: GameEvent, w: World): void {
    const S = this.sides, o = (i: 0 | 1) => S[(1 - i) as 0 | 1];
    switch (e.e) {
      case 'hit': if (e.counter === 2) { S[e.by].call(t(W.punish), 'c-punish'); audio.announce('punish'); } else if (e.counter === 1) S[e.by].call(t(W.counter), 'c-counter'); break;
      case 'parry': if (e.perfect) S[e.who].call(t(W.perfect), 'c-perfect'); break;
      case 'pickup': if (!e.own) S[e.who].call(t(W.stolen), 'c-steal'); break;
      case 'state':
        if (e.s === 'reversal') S[e.who].call(t(W.reversal), 'c-rev'); else if (e.s === 'throwtech') { S[0].call(t(W.tech), 'c-tech'); } else if (e.s === 'burnout') S[e.who].call(t(W.meltdown), 'c-melt');
        else if (e.s === 'empty') S[e.who].empty();
        else if (e.s === 'guardbreak') o(e.who).call(t(W.crack), 'c-punish'); else if (e.s === 'revive') S[e.who].call(t(W.revive), 'c-perfect'); break;
      case 'combo': if (e.hits >= 11) audio.announce('combo_insane'); else if (e.hits >= 8) audio.announce('combo_great'); else if (e.hits >= 6) audio.announce('combo_good'); break;
      default: break;
    }
    void w; void FROST;
  }
}
const v3 = new THREE.Vector3();
