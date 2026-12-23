// Training room: dummy with settings, frame meter, hit boxes, input history.
import * as THREE from 'three';
import { Cpu, STYLES } from '../game/ai.ts';
import { t, tr, type T } from '../game/lang.ts';
import { save } from '../game/save.ts';
import { FROST_MAX } from '../sim/consts.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import { hurtBoxes } from '../sim/step.ts';
import { IN, type Fighter, type FighterDef, type Loadout, type World } from '../sim/types.ts';
import { cloneWorld } from '../sim/world.ts';
import { app, type Screen } from './app.ts';
import { div, h, span } from './dom.ts';
import { FightMode } from './fightMode.ts';
import { FrameMeter } from './meter.ts';
import { Human } from './players.ts';
import { pickRow } from './screens/options.ts';
import { School, schoolScreen } from './school.ts';
import { pauseScreen } from './screens/pause.ts';
import { menuScreen } from './screens/menu.ts';
import { moveRow, SLOT_INPUT } from './screens/moves.ts';

export type DummyMode = 'stand' | 'crouch' | 'jump' | 'cpu' | 'attack';
export type BlockMode = 'none' | 'all' | 'first' | 'random' | 'parry';
export const tset = { dummy: 'stand' as DummyMode, block: 'none' as BlockMode, wake: 'none' as 'none' | 'reversal' | 'attack' | 'throw', boxes: false, meter: true, refill: true, counter: false, slow: 1 };

/** dummy that does what the settings say */
export class Dummy {
  private cpu = new Cpu(1, 0.7, STYLES.balanced, 5); private n = 0; private hitOnce = 0; private rnd = false;
  next(w: World): number {
    const f = w.f[1], o = w.f[0]; this.n++;
    if (tset.dummy === 'cpu') return this.cpu.next(w);
    const back = o.x < f.x ? IN.R : IN.L; let v = 0;
    if (tset.dummy === 'crouch') v |= IN.D; if (tset.dummy === 'jump' && this.n % 70 < 3 && f.y <= 0) v |= IN.U; if (tset.dummy === 'attack' && this.n % 75 < 2) v |= IN.RA;
    const threat = o.state === 'attack' || w.proj.some((p) => p.owner === 0);
    if (f.state === 'hit' || f.state === 'airhit') this.hitOnce = 45; else if (this.hitOnce > 0) this.hitOnce--;
    if (!threat) this.rnd = (this.n * 7919) % 100 < 50;
    const mv = o.state === 'attack' ? w.defs[0].moves[o.slot!] : null, low = mv?.hits.some((x) => x.level === 'low'), over = mv?.hits.some((x) => x.level === 'over');
    const guard = tset.block === 'all' || (tset.block === 'first' && this.hitOnce > 0) || (tset.block === 'random' && this.rnd);
    if (threat && guard) { v &= ~IN.D; v |= back; if (low && !over) v |= IN.D; }
    if (threat && tset.block === 'parry') v |= IN.PA;
    if (f.state === 'getup' && f.t >= f.dur - 3 && tset.wake !== 'none') v |= tset.wake === 'attack' ? IN.LA : tset.wake === 'throw' ? IN.TH : IN.SP | IN.D;
    return v;
  }
}

export class BoxView {
  readonly group = new THREE.Group(); private lines: THREE.Line[] = []; private used = 0;
  private rect(x0: number, y0: number, x1: number, y1: number, c: number) {
    let l = this.lines[this.used]; if (!l) { l = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3)), new THREE.LineBasicMaterial({ depthTest: false, transparent: true })); l.renderOrder = 99; l.frustumCulled = false; this.lines.push(l); this.group.add(l); }
    this.used++; l.visible = true; (l.material as THREE.LineBasicMaterial).color.setHex(c).multiplyScalar(2); const p = l.geometry.getAttribute('position') as THREE.BufferAttribute; [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].forEach(([x, y], i) => p.setXYZ(i, x, y, 0.7)); p.needsUpdate = true;
  }
  update(w: World, on: boolean): void {
    this.used = 0;
    if (on) for (const f of w.f) {
      for (const b of hurtBoxes(w, f)) { const a = f.x + b[0] * f.facing, c = f.x + b[2] * f.facing; this.rect(Math.min(a, c), f.y + b[1], Math.max(a, c), f.y + b[3], 0x2fa8ff); }
      const mv = f.state === 'attack' ? w.defs[f.id].moves[f.slot!] : null;
      for (const x of mv?.hits ?? []) if (f.mt >= x.from && f.mt <= x.to) for (const b of (typeof x.box[0] === 'number' ? [x.box] : x.box) as number[][]) { const a = f.x + b[0] * f.facing, c = f.x + b[2] * f.facing; this.rect(Math.min(a, c), f.y + b[1], Math.max(a, c), f.y + b[3], 0xff2a3d); }
      if (mv?.grab && f.mt >= mv.grab.from && f.mt <= mv.grab.to) { const a = f.x, c = f.x + mv.grab.range * f.facing; this.rect(Math.min(a, c), 0.4, Math.max(a, c), 1.4, 0xffe100); }
    }
    if (on) for (const p of w.proj) this.rect(p.x - p.def.w * p.scale, p.y - p.def.h * p.scale, p.x + p.def.w * p.scale, p.y + p.def.h * p.scale, 0xff8a1e);
    for (let i = this.used; i < this.lines.length; i++) this.lines[i].visible = false;
  }
}
/** what the player pressed, newest on top */
export class History {
  readonly el = div('history'); private last = -1; private n = 0; private top: HTMLElement | null = null;
  tick(v: number, facing: 1 | -1): void {
    void facing; if (v === this.last) { this.n++; if (this.top && this.n < 100) this.top.firstChild!.textContent = String(this.n); return; }
    this.last = v; this.n = 1; const s: string[] = [];
    const d = (v & IN.U ? 1 : 0) | (v & IN.D ? 2 : 0) | (v & IN.L ? 4 : 0) | (v & IN.R ? 8 : 0), A: Record<number, string> = { 1: '↑', 2: '↓', 4: '←', 8: '→', 5: '↖', 9: '↗', 6: '↙', 10: '↘' }; if (A[d]) s.push(A[d]);
    for (const k of ['LA', 'RA', 'BA', 'SP', 'TH', 'IM', 'PA', 'RG', 'DASH'] as const) if (v & IN[k]) s.push(k);
    this.top = div('hi', h('small', null, '1'), ...s.map((x) => span(`hk k-${x}`, x))); this.el.prepend(this.top); while (this.el.children.length > 14) this.el.lastChild!.remove();
  }
}

export async function trainingRoom(load: Loadout = save.loadout, school = false): Promise<void> {
  await app.go(async () => {
    const defs: [FighterDef, FighterDef] = [buildDef('you', 'You', load), buildDef('dummy', 'Dummy', { ...STARTER }, { extra: { costume: 'paul' } })];
    const meter = new FrameMeter(), boxes = new BoxView(), hist = new History(), dummy = new Dummy(), combo = div('tr-info'); let best = 0, quiet = 0, saved: World | null = null; const human = new Human(); let lastIn = 0; const lab: School = new School(() => m, defs);
    const m: FightMode = await FightMode.create({
      defs, info: [{ name: tr('YOU', 'DU') }, { name: 'Paul', title: tr('Paid in experience', 'Wird in Erfahrung bezahlt') }], stage: 'training', music: 'training', intro: 'none', time: false, opts: { training: true, time: 0 }, voices: ['snowman', 'tiny'],
      sources: () => [{ next: (w: World) => (lastIn = lab.feed() ?? human.next(w)) }, { next: (w: World) => (lab.on ? 0 : dummy.next(w)) }],
      onTick: (w) => {
        if (tset.meter) meter.tick(w); hist.tick(lastIn, w.f[0].facing);
        const [a, b] = w.f; if (b.combo > 0) { best = Math.max(best, b.comboDmg); combo.textContent = `${b.combo} ${t(tr('hits', 'Treffer'))} · ${Math.round(b.comboDmg)} · ${t(tr('best', 'Rekord'))} ${Math.round(best)}`; quiet = 0; } else quiet++;
        lab.tick(w);
        if (tset.refill && quiet > 40 && !lab.on) { for (const f of [a, b] as Fighter[]) { const mx = w.defs[f.id].maxHp; if (f.hp < mx) f.hp = Math.min(mx, f.hp + mx * 0.05); f.frost = FROST_MAX; f.burnout = 0; } a.rage = 3000; }
      },
      onEnd: () => {}, onPause: (fm) => app.push(pauseScreen(fm, { quit: tr('Leave the freezer', 'Truhe verlassen'), onQuit: () => void app.go(() => menuScreen()), defs, extra: [[tr('Combo school', 'Combo-Schule'), () => app.push(schoolScreen(lab, fm))], ...(lab.on ? [[tr('Show the combo', 'Combo vorführen'), () => lab.demo()], [tr('Next combo', 'Nächste Combo'), () => lab.next()], [tr('Leave the school', 'Schule schwänzen'), () => lab.stop()]] as [T, () => void][] : [[tr('Dummy settings', 'Gegner einstellen'), () => app.push(settings(fm))]] as [T, () => void][])] })),
      prepare: (fm) => { fm.scene.scene.add(boxes.group); const draw = fm.run.frame.bind(fm.run); fm.run.frame = (dt) => { fm.run.speed = tset.slow; boxes.update(fm.w, tset.boxes); draw(dt); meter.el.style.display = tset.meter ? '' : 'none'; }; },
    });
    const legend = div('tr-keys'), keys = () => legend.replaceChildren(...([['F3', tr('hit boxes', 'Trefferboxen')], ['F4', tr('slow motion', 'Zeitlupe')], ['F6', tr('save', 'merken')], ['F7', tr('load', 'laden')], ['F8', tr('dummy', 'Gegner')], ['F9', tr('combo school', 'Combo-Schule')]] as [string, T][]).map(([k, x]) => div('', h('kbd', null, k), t(x))));
    m.el.classList.add('practice'); keys(); m.hud.extra.append(meter.el, hist.el, combo, lab.el, legend);
    // a change of language in the pause menu: the keys of the room follow the rest of the fight
    const relang = m.relang.bind(m); m.relang = () => { relang(); keys(); };
    const off = (await import('../game/input.ts')).input.onKey((c) => { if (app.mode !== m) { off(); return; } if (c === 'F3') tset.boxes = !tset.boxes; if (c === 'F9' && app.top === m.screen) app.push(schoolScreen(lab, m)); if (lab.on && app.top === m.screen) { if (c === 'Digit1') lab.demo(); if (c === 'Digit2') lab.next(); if (c === 'Digit3') lab.stop(); } if (c === 'F4') tset.slow = tset.slow === 1 ? 0.25 : 1; if (c === 'F6') saved = cloneWorld(m.w); if (c === 'F7' && saved) Object.assign(m.w, cloneWorld(saved)); if (c === 'F8' && app.top === m.screen) { m.pause(true); const s = settings(m); const cl = s.closed; s.closed = () => { cl?.(); m.pause(false); }; app.push(s); } });
    if (import.meta.env.DEV) Object.assign(globalThis, { __lab: lab });
    if (school) setTimeout(() => { if (app.mode === m) app.push(schoolScreen(lab, m)); }, 900);
    return m.screen;
  });
}
const L = (...x: [string, string, string][]): [string, string][] => x.map(([v, en, de]) => [v, t(tr(en, de))]);
function settings(m: FightMode): Screen {
  const on: [boolean, string][] = [[true, t(tr('On', 'An'))], [false, t(tr('Off', 'Aus'))]], R = <K extends keyof typeof tset>(label: T, k: K, list: [unknown, string][]) => pickRow(t(label), list as [(typeof tset)[K], string][], () => tset[k], (v) => { tset[k] = v; });
  const s: Screen = { el: div('scr options', div('panel big', h('h2', null, t(tr('DUMMY', 'GEGNER'))), div('opts',
    R(tr('Dummy does', 'Gegner macht'), 'dummy', L(['stand', 'nothing (like a manager)', 'nichts (wie ein Manager)'], ['crouch', 'crouch', 'ducken'], ['jump', 'jump', 'springen'], ['attack', 'hit back', 'zurückschlagen'], ['cpu', 'fight for real', 'ernsthaft kämpfen'])),
    R(tr('Guard', 'Deckung'), 'block', L(['none', 'what guard?', 'welche Deckung?'], ['all', 'block everything', 'alles blocken'], ['first', 'after the first hit', 'nach dem ersten Treffer'], ['random', 'sometimes', 'manchmal'], ['parry', 'parry', 'parieren'])),
    R(tr('When getting up', 'Beim Aufstehen'), 'wake', L(['none', 'sigh', 'seufzen'], ['attack', 'quick punch', 'schneller Schlag'], ['reversal', 'reversal', 'Konterangriff'], ['throw', 'throw', 'werfen'])),
    R(tr('Frame meter', 'Frame-Anzeige'), 'meter', on), R(tr('Hit boxes', 'Trefferboxen'), 'boxes', on), R(tr('Refill everything', 'Alles auffüllen'), 'refill', on), R(tr('Speed', 'Tempo'), 'slow', [[1, '100 %'], [0.5, '50 %'], [0.25, '25 %']])))), back: () => app.close(s) };
  void m; return s;
}
void moveRow; void SLOT_INPUT;
