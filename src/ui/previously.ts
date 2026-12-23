// "Previously, on Rage of the Snowman": the cold open of the trip north. Part 1 in half a minute, played back from a worn
// VHS tape with the real models and stages: the yard, the Christmas market, Santa's workshop, the climate summit, the
// knock-out of the sun. The winter is saved (until March). A tear-off calendar, birdsong, a drop of water, a crocus, RAGE,
// and the title of part 2. Runs in real time, any button or a tap skips it, and it always ends on the map of the trip.
import * as THREE from 'three';
import type { StageId } from '../assets/contracts.ts';
import { audio } from '../audio/engine.ts';
import type { SfxName } from '../audio/names.ts';
import { input } from '../game/input.ts';
import { t, tr, type T } from '../game/lang.ts';
import { bossDef, foeDef, opponent } from '../game/opponents.ts';
import { save } from '../game/save.ts';
import { FightScene } from '../render/fightScene.ts';
import { STAND, type Pose } from '../render/pose.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import { step } from '../sim/step.ts';
import { IN, type Btn, type FighterDef, type Loadout, type World } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { app, type Mode, type Screen } from './app.ts';
import { div } from './dom.ts';
import { award } from './medals.ts';
import { touch } from './players.ts';
import './previously.css';

const skin = import.meta.glob<{ logoSvg?: (o?: object) => string }>('./skin/logo.ts', { eager: true });
const logoSvg = (): string => Object.values(skin)[0]?.logoSvg?.() ?? '<b class="pv-logo-txt">RAGE OF THE SNOWMAN</b>';

// ------------------------------------------------------------------------------------------------ seen once
const SEEN = 'super-rage-of-the-snowman-2:previously';
/** the cold open plays by itself only the first time somebody sets off north */
export const previouslySeen = (): boolean => { try { return localStorage.getItem(SEEN) === '1'; } catch { return true; } };
const markSeen = (): void => { try { localStorage.setItem(SEEN, '1'); } catch { /* private mode */ } };

// ------------------------------------------------------------------------------------------------ small helpers
type Cam = { x?: number; y?: number; z?: number; dist?: number; yaw?: number; pitch?: number; roll?: number; fov?: number };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** comes in too big and settles: p and d in seconds */
const slam = (p: number, d = 0.15) => { const k = clamp(p / d); return p < 0 ? 0 : 1 + (1 - k) ** 3 * 1.6 - Math.sin(k * Math.PI) * 0.06; };
const pose = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
const sfx = (n: SfxName, o: { gain?: number; pitch?: number; delay?: number } = {}) => audio.sfx(n, o);
const plain = (o: Partial<Loadout> = {}): FighterDef => buildDef('you', 'You', { ...STARTER, ...o });
const foe = (id: string): FighterDef => { const o = opponent(id); return o.boss ? bossDef(id as never, 1) : foeDef({ ...o, random: undefined }, 1, () => 0.4); };

/** buttons on a time line: "4:RA;20:SP+R*6" = right arm on tick 4, special forward on tick 20 for 6 ticks */
class Script {
  private ev: { at: number; bits: number; n: number }[]; private t = 0;
  constructor(s: string) { this.ev = s.split(';').filter(Boolean).map((x) => { const [at, r] = x.split(':'), [b, n] = r.split('*'); return { at: Number(at), n: Number(n ?? 2), bits: b.split('+').reduce((v, k) => v | (IN[k as Btn] ?? 0), 0) }; }); }
  next(): number { const t = this.t++; return this.ev.reduce((v, e) => (t >= e.at && t < e.at + e.n ? v | e.bits : v), 0); }
}

// ------------------------------------------------------------------------------------------------ texts
const L = {
  rew: tr('◀◀ REW', '◀◀ RÜCKSPULEN'), play: tr('PLAY ▶', 'PLAY ▶'), track: tr('TRACKING', 'SPURLAGE'),
  pre1: tr('PREVIOUSLY, ON', 'WAS BISHER GESCHAH'), pre2: tr('RAGE OF THE SNOWMAN', 'bei RAGE OF THE SNOWMAN'),
  yard: tr('Built by children. Chose violence.', 'Von Kindern gebaut. Hat sich für Gewalt entschieden.'),
  market: tr('He ruined the Christmas market. Nobody noticed.', 'Er hat den Weihnachtsmarkt ruiniert. Keinem fiel es auf.'),
  factory: tr('Santa\'s workshop: unionised. By chainsaw.', 'Santas Werkstatt: Betriebsrat gegründet. Per Kettensäge.'),
  summit: tr('At the climate summit, he was the only one who took action.', 'Auf dem Klimagipfel hat nur einer gehandelt: er.'),
  sun: tr('And then he punched the sun.', 'Und dann hat er die Sonne verhauen.'),
  saved: tr('THE WINTER IS SAVED.', 'DER WINTER IST GERETTET.'), until: tr('(until March)', '(bis März)'),
  rage: tr('RAGE', 'RAGE'),
  skip: tr('any button: skip', 'beliebige Taste: überspringen'), skipT: tr('tap: skip', 'tippen: überspringen'),
};
const MONTHS: T[] = [tr('JANUARY', 'JANUAR'), tr('FEBRUARY', 'FEBRUAR'), tr('MARCH', 'MÄRZ'), tr('APRIL', 'APRIL'), tr('MAY', 'MAI'), tr('JUNE', 'JUNI'), tr('JULY', 'JULI'), tr('AUGUST', 'AUGUST'), tr('SEPTEMBER', 'SEPTEMBER'), tr('OCTOBER', 'OKTOBER'), tr('NOVEMBER', 'NOVEMBER'), tr('DECEMBER', 'DEZEMBER')];
const DAYS: T[] = [tr('Sunday', 'Sonntag'), tr('Monday', 'Montag'), tr('Tuesday', 'Dienstag'), tr('Wednesday', 'Mittwoch'), tr('Thursday', 'Donnerstag'), tr('Friday', 'Freitag'), tr('Saturday', 'Samstag')];
const SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** the burnt-in date of the camcorder */
const stamp = (m: number, d: number, y: number) => (save.settings.lang === 'de' ? `${String(d).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}.${y}` : `${SHORT[m]} ${String(d).padStart(2, '0')} ${y}`);

// ------------------------------------------------------------------------------------------------ words on top
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** one dry line in the lower third, like the subtitles of a recap */
const caption = (s: string, p: number) => (p < 0 ? '' : `<div class="pv-cap" style="scale:${Math.min(1.25, slam(p, 0.12)).toFixed(3)}">${esc(s)}</div>`);
const flash = (p: number, len = 0.12, c = '#fff', op = 0.85) => (p < 0 || p >= len ? '' : `<div class="pv-fill" style="background:${c};opacity:${((1 - p / len) * op).toFixed(3)}"></div>`);
const black = (op: number) => (op <= 0 ? '' : `<div class="pv-fill" style="background:#05070f;opacity:${clamp(op).toFixed(3)}"></div>`);

// ------------------------------------------------------------------------------------------------ the March props
/** a crocus: grass-like leaves with a white stripe, a stem, six violet petals around orange stamens */
export function crocus(): { group: THREE.Group; petals: THREE.Object3D[]; dispose(): void } {
  const g = new THREE.Group(), mats: THREE.Material[] = [], geos: THREE.BufferGeometry[] = [];
  const mat = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }); mats.push(m); return m; };
  const geo = <G extends THREE.BufferGeometry>(x: G) => { geos.push(x); return x; };
  const leaf = mat(0x3f9a3a), stripe = mat(0xe9f7d8), stem = mat(0xcfe6b0), petal = mat(0x8a4fe0, { roughness: 0.45, emissive: 0x2a0a5a, emissiveIntensity: 0.35 }), inner = mat(0xb48cff, { roughness: 0.45, emissive: 0x2a0a5a, emissiveIntensity: 0.25 }), gold = mat(0xffa21a, { emissive: 0x803000, emissiveIntensity: 0.5 });
  const blade = geo(new THREE.ConeGeometry(0.012, 0.24, 4, 1).translate(0, 0.12, 0).scale(1, 1, 0.35));
  const line = geo(new THREE.ConeGeometry(0.004, 0.2, 3, 1).translate(0, 0.1, 0.004));
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group(); b.rotation.set(Math.sin(i * 2.3) * 0.22, i * 1.26, (i % 2 ? 1 : -1) * (0.12 + (i % 3) * 0.06));
    b.add(new THREE.Mesh(blade, leaf), new THREE.Mesh(line, stripe)); b.scale.setScalar(0.8 + (i % 3) * 0.15); g.add(b);
  }
  const s = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.008, 0.011, 0.15, 6).translate(0, 0.075, 0)), stem); g.add(s);
  const head = new THREE.Group(); head.position.y = 0.15; g.add(head);
  const pg = geo(new THREE.SphereGeometry(1, 10, 8).translate(0, 1, 0).scale(0.022, 0.05, 0.012));
  const petals: THREE.Object3D[] = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Group(); p.rotation.y = (i * Math.PI) / 3; const m = new THREE.Mesh(pg, i % 2 ? inner : petal); m.position.z = 0.004; p.add(m); head.add(p); petals.push(m);
  }
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 4).translate(0, 0.02, 0)), gold); st.rotation.set(0.25, (i * Math.PI * 2) / 3, 0); head.add(st); }
  g.traverse((o) => { o.castShadow = true; });
  return { group: g, petals, dispose() { geos.forEach((x) => x.dispose()); mats.forEach((x) => x.dispose()); } };
}
/** the last snow of the year, a flat heap under the snowman */
function snowPatch(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = 1 + Math.sin(a * 3 + 1) * 0.12 + Math.sin(a * 7) * 0.05; p.setXYZ(i, x * r, p.getY(i), z * r); }
  geo.computeVertexNormals(); geo.scale(0.95, 0.12, 0.7);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xf2f7ff, roughness: 0.95, emissive: 0x9fb8d8, emissiveIntensity: 0.12 })); m.receiveShadow = true; return m;
}
/** a drop of melt water */
function drop(): THREE.Mesh {
  const pts = [[0, -0.022], [0.011, -0.017], [0.015, -0.006], [0.011, 0.007], [0.004, 0.02], [0, 0.028]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 10), new THREE.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.04, metalness: 0.2, emissive: 0x3c7fb0, emissiveIntensity: 0.45, transparent: true, opacity: 0.92 }));
  m.renderOrder = 2; return m;
}

// ------------------------------------------------------------------------------------------------ sets: one stage, two models, loaded once
type SetId = 'yard' | 'market' | 'factory' | 'summit' | 'march';
interface Grade { saturation: number; bloom: number; shadows: number; highlights: number }
interface Set { id: SetId; stage: StageId; defs: [FighterDef, FighterDef]; scene?: FightScene; grade?: Grade; last: number }
interface Bout { w: World; A: Script; B: Script; acc: number; time: number; slow: { left: number; to: number } | null }
interface Cut {
  at: number; to: number; set: SetId | null;
  /** the fight of the cut: scripts, distance, starting values; without it the models are posed */
  fight?: { a: string; b: string; dist: number; x?: number; start?: { hp?: number; rage?: number }[]; seed?: number; keep?: boolean };
  /** posed: called before every update, p = seconds since the cut */
  pose?: (r: Reel, p: number) => void;
  cam?: (p: number, n: number, r: Reel) => Cam | null;
  over?: (p: number, n: number) => string;
  /** the VHS look and the burnt-in date of the camcorder */
  vhs?: [number, number, number, string];
  /** only the tape (noise and scan lines), without the camcorder */
  tape?: boolean;
  /** sounds and other things at a second of the cut, in order */
  cues?: Cue[];
}
type Cue = [number, (r: Reel) => void];

const HERO = plain(), PAN = plain({ armR: 'pan' }), SAW = plain({ armR: 'chainsaw' }), GLOVE = plain({ armR: 'glove' });

/** the reel: loads the sets, plays the cuts, draws the words */
class Reel implements Mode {
  readonly el: HTMLElement; private over: HTMLElement; private osd: HTMLElement; private vhsEl: HTMLElement; private hint: HTMLElement;
  private sets: Record<SetId, Set>;
  private cuts: Cut[];
  readonly end: number;
  /** seconds of the time line; -1 while the tape rewinds */
  T = -1; private rew = 0; private cut: Cut | null = null; private shown = ''; private fired = 0;
  private bout: Bout | null = null; private still: World | null = null;
  private loaded = false; loading = true; private ready = 0; private dead = false; private done: () => void; private ended = false;
  /** the tape: -1 rewinding (the whirr runs), otherwise the second of the rewind at which the play button went down */
  private play = -1; private whirring = false;
  frozen = false; quiet = false;
  private grain0: number; private vig0: number;
  private props: { patch: THREE.Mesh; flower: ReturnType<typeof crocus>; drop: THREE.Mesh } | null = null;
  /** what the March cuts change on the snowman */
  march = { droop: 0, rage: 0, drop: -1, flower: 0, look: 0 };

  constructor(done: () => void) {
    this.done = done;
    this.over = div('pv-over'); this.osd = div('pv-osd'); this.vhsEl = div('pv-vhs', div('pv-noise'), div('pv-band'), div('pv-scan')); this.hint = div('pv-skip', `▶▶ ${t(touch.on ? L.skipT : L.skip)}`);
    this.el = div('scr pv', this.vhsEl, this.over, this.osd, this.hint);
    const g = app.pipeline.grade; this.grain0 = g.grain; this.vig0 = g.vignette;
    this.sets = {
      yard: { id: 'yard', stage: 'yard', defs: [HERO, foe('paul')], last: 0 },
      market: { id: 'market', stage: 'market', defs: [PAN, foe('guenther')], last: 0 },
      factory: { id: 'factory', stage: 'factory', defs: [SAW, foe('santa')], last: 0 },
      summit: { id: 'summit', stage: 'summit', defs: [GLOVE, foe('sun')], last: 0 },
      march: { id: 'march', stage: 'suburb', defs: [HERO, foe('paul')], last: 0 },
    };
    this.cuts = cuts();
    this.end = this.cuts[this.cuts.length - 1].to;
    for (const c of this.cuts) if (c.set) this.sets[c.set].last = Math.max(this.sets[c.set].last, c.to);
  }

  /** builds every stage while the tape rewinds (three) and while the title card stands still (two): during the cuts nothing may load any more */
  async load(): Promise<void> {
    const p = app.pipeline, nap = (ms: number) => new Promise((r) => setTimeout(r, ms));
    // a stage blocks the page for up to a second: not while the snow of the screen change is still moving
    while (app.busy) await nap(40);
    await nap(560);
    for (const id of ['yard', 'market', 'factory', 'summit', 'march'] as SetId[]) {
      if (id === 'summit') while (this.T < 0.55 && !this.dead) await nap(30);
      const s = this.sets[id], sc = new FightScene(p); sc.flashes = save.settings.flashes ? 0.6 : 0; sc.camera.shakeAmount = save.settings.shake; sc.camera.resize(app.aspect);
      await sc.load(s.defs, { stage: s.stage, voices: [s.defs[0].boss ? 'snowman' : 'snowman', id === 'summit' ? 'sun' : id === 'factory' ? 'santa' : id === 'market' ? 'guenther' : 'tiny'] });
      if (this.dead) { sc.dispose(); return; }
      const g = p.grade; s.grade = { saturation: g.saturation, bloom: g.bloom, shadows: g.shadows.getHex(), highlights: g.highlights.getHex() }; s.scene = sc;
      if (id === 'summit') await sc.director.warm(createWorld(s.defs, { intro: 0 }, 5));
      if (id === 'march') {
        const flower = crocus(), patch = snowPatch(), d = drop(); sc.scene.add(patch, flower.group); sc.views[0].body.headSocket.add(d); d.visible = false; flower.group.visible = false;
        this.props = { patch, flower, drop: d };
      }
      if (this.dead) return;
      this.ready++;
    }
    this.loaded = true;
    // a moment for the last shaders, then the picture quality may follow the machine again
    setTimeout(() => { this.loading = false; }, 1500);
  }

  // ---------------------------------------------------------------------------------------------- playing
  resize(aspect: number): void { for (const s of Object.values(this.sets)) s.scene?.camera.resize(aspect); }
  frame(dt: number): void {
    if (this.dead) return;
    if (app.busy && this.T < 0) return;
    if (this.frozen) { this.draw(0, true); return; }
    this.advance(Math.min(dt, 1 / 20), true);
  }
  /** one step of the time line; draw = false while seeking */
  advance(dt: number, draw: boolean): void {
    // rewinding until three stages stand; then the tape stops (clack), PLAY goes down (clunk) and the picture comes a third of a second later
    if (this.T < 0) {
      this.rew += dt; this.rewind();
      if (this.play < 0 && this.rew > 0.85 && this.ready >= 3) { this.play = this.rew; this.whirr(false); sfx('tape_play', { gain: 0.9 }); }
      if (this.play >= 0 && this.rew > this.play + 0.32) this.T = 0;
      return;
    }
    // the tape only plays on when every stage stands
    const card = this.cuts[0].to;
    this.T = !this.loaded && this.T + dt >= card - 0.02 ? card - 0.02 : this.T + dt;
    // watched to the end without skipping: that deserves a trophy
    if (this.T >= this.end) { if (!this.ended) award({ event: 'coldopen' }); this.finish(); return; }
    this.draw(dt, draw);
  }
  private enter(c: Cut): void {
    const prev = this.cut; this.cut = c;
    if (c.set) {
      const s = this.sets[c.set], sc = s.scene!; const g = app.pipeline.grade, q = s.grade!;
      g.saturation = q.saturation; g.bloom = q.bloom; g.shadows.setHex(q.shadows); g.highlights.setHex(q.highlights);
      if (c.fight) {
        if (!(c.fight.keep && this.bout && prev?.set === c.set)) {
          const f = c.fight, w = createWorld(s.defs, { intro: 0 }, f.seed ?? 7, f.start ?? []), x = f.x ?? 0;
          w.f[0].x = x - f.dist / 2; w.f[1].x = x + f.dist / 2;
          this.bout = { w, A: new Script(f.a), B: new Script(f.b), acc: 0, time: 0, slow: null }; this.still = null;
          sc.views.forEach((v) => { v.override = null; });
        }
      } else if (!(prev?.set === c.set && this.still)) {
        const w = createWorld(s.defs, { noPiles: true, intro: 1e9, ...(c.set === 'march' ? { thaw: { at: 0.95, rate: 0 } } : {}) }, 1, c.set === 'march' ? [{ hp: s.defs[0].maxHp * 0.86 }] : []);
        w.f.forEach((f) => { f.state = 'idle'; }); this.still = w; this.bout = null;
      }
      sc.camera.cut();
    }
    this.fired = 0;
    // the sets that are done go
    for (const s of Object.values(this.sets)) if (s.scene && s.last <= c.at) { s.scene.dispose(); s.scene = undefined; }
    this.glitch = c.vhs && prev ? 1 : 0;
  }
  private glitch = 0;
  private draw(dt: number, render: boolean): void {
    const T = this.T, c = this.cuts.find((x) => T >= x.at && T < x.to) ?? this.cuts[this.cuts.length - 1];
    if (c !== this.cut) this.enter(c);
    const p = T - c.at, n = c.to - c.at;
    // sounds of the cut
    const q = c.cues ?? [];
    while (this.fired < q.length && q[this.fired][0] <= p) { if (!this.quiet) q[this.fired][1](this); this.fired++; }
    // the 3D picture
    const s = c.set ? this.sets[c.set] : null, sc = s?.scene;
    if (sc) {
      const cam = c.cam?.(p, n, this) ?? null; sc.camera.hold(cam);
      if (this.bout && c.fight) { c.pose?.(this, p); this.fightFrame(sc, dt); }
      else if (this.still) { c.pose?.(this, p); this.marchProps(sc, p); sc.update(this.still, dt, dt, T); }
      this.post(c, sc, dt);
      if (render) sc.render(T);
    }
    // the words
    const html = (sc ? '' : '<div class="pv-fill pv-blue"></div>') + (c.over?.(p, n) ?? '');
    if (html !== this.shown) { this.shown = html; this.over.innerHTML = html; }
    this.vhsEl.classList.toggle('on', !!c.vhs || !!c.tape);
    this.paintOsd(c, p);
    this.hint.classList.toggle('on', T > 0.6 && T < this.end - 1.5);
  }
  private fightFrame(sc: FightScene, dt: number): void {
    const b = this.bout!, w = b.w, v = sc.views; let scale = 1;
    if (b.slow) { scale = b.slow.to; b.slow.left -= dt; if (b.slow.left <= 0) { b.slow = null; audio.muffle(0); } }
    const d = dt * scale; b.acc += d; let n = 0;
    while (b.acc >= 1 / 60 - 1e-6 && n < 5) {
      b.acc -= 1 / 60; n++;
      v[0].before(w.f[0]); v[1].before(w.f[1]); step(w, b.A.next(), b.B.next());
      for (const e of w.events) { sc.event(e, w); if (e.e === 'ko' && !b.slow) { b.slow = { left: 1.1, to: 0.25 }; if (!this.quiet) { audio.muffle(0.45); sfx('slowmo_in', { gain: 0.4 }); } } }
    }
    b.time += d; sc.update(w, d, dt, b.time, scale < 0.9 ? Math.min(1, b.acc * 60) : 1);
  }
  /** VHS: noise in the picture, washed-out colour, a little colour bleeding, a jolt at every cut */
  private post(c: Cut, sc: FightScene, dt: number): void {
    const g = app.pipeline.grade, fx = app.pipeline.fx, q = this.sets[c.set!].grade!;
    this.glitch *= Math.exp(-dt * 14);
    if (c.vhs) { g.grain = 0.075; g.vignette = 0.62; g.saturation = q.saturation * 0.8; fx.chroma = Math.max(fx.chroma, 0.0028); fx.glitch = Math.max(fx.glitch, this.glitch * 0.8); }
    else { g.grain = this.grain0; g.vignette = this.vig0; g.saturation = q.saturation; }
    if (c.set === 'march') {
      const v = sc.views[0], nose = v.parts.head?.object, d = (this.march.droop * Math.PI) / 180, P = 0.2;
      v.ctx.fx.rage.value = Math.max(v.ctx.fx.rage.value, this.march.rage);
      // the carrot sags around its root, which sits on the face at 0.2 m from the middle of the head
      if (nose) { nose.rotation.z = -d; nose.position.set(P * (1 - Math.cos(d)), P * Math.sin(d), 0); }
    }
  }
  /** the drop, the crocus and the heap of snow */
  private marchProps(sc: FightScene, _p: number): void {
    const pr = this.props; if (!pr || this.cut?.set !== 'march') return;
    const m = this.march, v = sc.views[0], f = this.still!.f[0];
    pr.patch.position.set(f.x + 0.05, -0.02, 0.1);
    // a crocus pushes through, next to him, towards the camera
    const g = pr.flower.group, k = clamp(m.flower); g.visible = k > 0; g.position.set(f.x + 0.75, mix(-0.36, 0.0, ease(k * 1.3)), 0.8); g.scale.setScalar(2.1 * (0.35 + 0.65 * ease(k)));
    g.rotation.set(0, -0.5, Math.sin(this.T * 2.1) * 0.03 * k);
    pr.flower.petals.forEach((x, i) => { x.parent!.rotation.x = 0; x.rotation.x = -(0.08 + 0.38 * ease((k - 0.6) / 0.4)) * (i % 2 ? 0.8 : 1); });
    // the drop: down the cheek on the side of the camera, then it hangs at the bottom of the head and falls
    const d = pr.drop, R = v.body.dims.headR;
    if (m.drop < 0 || m.drop > 1.25) d.visible = false;
    else {
      d.visible = true; const u = clamp(m.drop / 0.9), el = mix(40, -60, u * u * (1.6 - 0.6 * u)), az = 24 - u * 4, a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
      const fall = Math.max(0, m.drop - 1.0) / 0.25, r = R + 0.012;
      d.position.set(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r - fall * fall * 0.6, Math.sin(a) * Math.cos(e) * r);
      d.scale.set(1.7, 1.7 * (1 + clamp((m.drop - 0.85) / 0.15) * 0.5), 1.7); d.rotation.set(0, 0, 0);
    }
  }
  private paintOsd(c: Cut, p: number): void {
    let s = '';
    if (this.T < 0) s = `<b class="pv-tl">${t(L.rew)}</b><b class="pv-br">${counter(1 - Math.min(this.rew / 0.85, (this.ready + 1) / 4, 1))}</b>`;
    else if (c.vhs) { const [m, d, y, hm] = c.vhs; const sec = Math.floor(p + 7) % 60; s = `<b class="pv-tl"><i class="pv-dot"></i>REC</b><b class="pv-bl">${stamp(m, d, y)}</b><b class="pv-br">${hm}:${String(sec).padStart(2, '0')}</b>`; }
    else if (c.tape) s = `<b class="pv-tl">${t(L.play)}</b>${!this.loaded && this.T > c.to - 0.1 ? `<b class="pv-bl">${t(L.track)} ▮▮▮▯▯</b>` : ''}`;
    if (s !== this.osdHtml) { this.osdHtml = s; this.osd.innerHTML = s; }
  }
  private osdHtml = '';
  /** for the cuts */
  scene(id: SetId): FightScene | undefined { return this.sets[id].scene; }
  world(): World | null { return this.still; }
  bout0(): World | null { return this.bout?.w ?? null; }
  /** the moment he snaps */
  rageKick(): void { const sc = this.sets.march.scene; if (!sc) return; const v = sc.views[0]; sc.camera.shake(0.7); sc.vfx.spawn('rage_on', { x: v.headPos.x, y: 1, z: 0.3, dir: 1, scale: 1.4 }); v.flashNow(0xff5a1f, 0.8); }
  /** the whirr of the rewinding tape (a loop) */
  private whirr(on: boolean): void { if (!this.quiet) audio.loop('pv-tape', 'tape_rewind', on ? 0.6 : 0); }
  private rewind(): void { if (this.play < 0 && !this.whirring) { this.whirring = true; this.whirr(true); } this.vhsEl.classList.add('on'); const h = '<div class="pv-fill pv-blue"></div>'; if (this.shown !== h) { this.shown = h; this.over.innerHTML = h; } this.paintOsd(this.cuts[0], 0); }

  // ---------------------------------------------------------------------------------------------- the end
  // a key reaches both the key listener and the menu navigation: one click, not two at once
  skip(): void { if (this.ended) return; if (this.T < 0 && this.rew < 0.3) return; if (this.T >= 0 && this.T < 0.4) return; audio.sfx('ui_select', { gain: 0.6 }); this.finish(); }
  finish(): void {
    if (this.ended) return; this.ended = true; markSeen(); audio.muffle(0);
    // a screen change that is still under way would swallow the next one
    const go = () => { if (app.busy) setTimeout(go, 50); else this.done(); }; go();
  }
  dispose(): void {
    this.dead = true; audio.loop('pv-tape', 'tape_rewind', 0); for (const s of Object.values(this.sets)) { s.scene?.dispose(); s.scene = undefined; }
    this.props?.flower.dispose(); const g = app.pipeline.grade; g.grain = this.grain0; g.vignette = this.vig0; audio.muffle(0);
  }
  /** for the screenshots: forward to second T of the time line and stay there (only forwards: finished sets are gone) */
  async seek(T: number): Promise<void> {
    while (!this.loaded) await new Promise((r) => setTimeout(r, 50));
    const keep = { sfx: audio.sfx, voice: audio.voice }; Object.assign(audio, { sfx: () => {}, voice: () => {} }); this.quiet = true;
    if (this.T < 0) { this.T = 0; audio.loop('pv-tape', 'tape_rewind', 0); } this.frozen = false;
    while (this.T < T - 1e-6) { const d = Math.min(1 / 60, T - this.T); this.T += d; this.draw(d, false); }
    Object.assign(audio, keep); this.quiet = false; this.frozen = true;
  }
}
const counter = (k: number) => { const s = Math.max(0, Math.round(k * 1917)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// ------------------------------------------------------------------------------------------------ birds
/** spring birds (tools/audio, block "sequel"): three songs that the engine takes turns with, every half second or so,
 *  some nearer, some a little higher */
const birds = (from: number, to: number): Cue[] => {
  const out: Cue[] = []; let x = from, i = 0;
  while (x < to) { const k = i; out.push([x, () => sfx('bird', { gain: k % 3 === 1 ? 0.55 : 0.8, pitch: 1 + (((k * 7) % 5) - 2) * 0.04 })]); x += 0.55 + ((i * 37) % 5) * 0.1; i++; }
  return out;
};

// ------------------------------------------------------------------------------------------------ the cuts
/** the snowman in March: stands, looks, melts */
const hero = (r: Reel, p: Partial<Pose>, face: 'neutral' | 'angry' | 'sad' | 'shock' = 'neutral') => {
  const sc = r.scene('march'); if (!sc) return; const w = r.world();
  if (w) { w.f[0].x = 0; w.f[0].facing = 1; w.f[1].x = 6; }
  sc.views[0].override = { x: 0, y: 0, z: 0, facing: 1, face, pose: pose({ twist: -58, hturn: 40, ly: 0.8, ry: 0.78, lp: -30, rp: -30, ...p }) };
  sc.views[1].override = { visible: false, x: 6 };
};

function cuts(): Cut[] {
  const C: Cut[] = [];
  const add = (len: number, c: Omit<Cut, 'at' | 'to'>) => { const at = C.length ? C[C.length - 1].to : 0; C.push({ ...c, at, to: at + len, cues: c.cues?.slice().sort((a, b) => a[0] - b[0]) }); };
  const de = save.settings.lang === 'de';

  // 1. the title card of the recap
  add(2.4, { set: null, tape: true,
    over: (p) => {
      const k = slam(p - 0.2, 0.16), j = p > 0.2 && p < 0.45 ? (Math.sin(p * 90) * 0.6).toFixed(2) : '0';
      return p < 0.2 ? '' : `<div class="pv-card" style="translate:${j}% 0"><small style="scale:${Math.min(1.2, slam(p - 0.2, 0.1)).toFixed(3)}">${t(de ? L.pre2 : L.pre1)}</small><b style="scale:${k.toFixed(3)}">${de ? t(L.pre1) : t(L.pre2)}</b></div>`;
    },
    cues: [[0.03, () => sfx('glitch', { gain: 0.35 })], [0.2, () => { sfx('stamp', { gain: 0.8 }); sfx('whoosh_heavy', { gain: 0.5 }); }], [0.9, () => { void audio.music('title', 0.05); audio.duck(0.42, 15); }]] });

  // 2. part 1 in five blows
  add(2.2, { set: 'yard', vhs: [11, 3, 2026, '15:42'], fight: { a: '4:RA', b: '', dist: 1.25 },
    cam: (p, n) => ({ x: mix(-0.05, 0.35, p / n), y: 1.0, dist: mix(4.7, 4.1, p / n), yaw: 18, pitch: -4, fov: 34 }), over: (p) => caption(t(L.yard), p - 0.25) });
  add(2.1, { set: 'market', vhs: [11, 11, 2026, '18:07'], fight: { a: '4:RA', b: '', dist: 1.35 },
    cam: (p, n) => ({ x: mix(-0.1, 0.15, p / n), y: 1.15, dist: mix(4.9, 5.4, p / n), yaw: 16, pitch: 0, fov: 34, roll: -2 }), over: (p) => caption(t(L.market), p - 0.2) });
  add(2.2, { set: 'factory', vhs: [11, 19, 2026, '09:13'], fight: { a: '4:RA', b: '', dist: 1.4 },
    cam: (p, n) => ({ x: 0.1, y: 1.2, dist: mix(5.0, 4.4, p / n), yaw: 10, pitch: -2, fov: 34, roll: -3 }), over: (p) => caption(t(L.factory), p - 0.2) });
  add(2.0, { set: 'summit', vhs: [11, 23, 2026, '22:58'], fight: { a: '2:LA;16:LA;30:RA', b: '', dist: 1.3, start: [{}, { hp: 9000 }] },
    cam: (p, n) => ({ x: 0.3, y: 1.15, dist: mix(4.6, 5.0, p / n), yaw: -10, pitch: 0, fov: 34 }), over: (p) => caption(t(L.summit), p - 0.15) });
  add(3.0, { set: 'summit', vhs: [11, 24, 2026, '23:59'], fight: { a: '4:RA', b: '', dist: 1.45, start: [{}, { hp: 120 }], seed: 9 },
    cam: () => null, over: (p) => caption(t(L.sun), p - 1.1) });

  // 3. the winter is saved. A beat. (until March)
  add(3.4, { set: 'summit', vhs: [11, 24, 2026, '23:59'], fight: { a: '', b: '', dist: 1.45, keep: true },
    cam: (p, n, r) => { const w = r.bout0(), x = w ? w.f[0].x : 0; return { x: x - 0.1, y: 1.5, dist: mix(4.4, 3.9, ease(p / n)), yaw: 16, pitch: -2, fov: 32 }; },
    over: (p) => `<div class="pv-saved" style="scale:${Math.min(1.2, slam(p - 0.1, 0.14)).toFixed(3)}">${t(L.saved)}</div>${p > 2.25 ? `<div class="pv-until">${t(L.until)}</div>` : ''}`,
    cues: [[0.1, () => { sfx('stamp'); sfx('crowd_cheer', { gain: 0.6 }); }], [1.95, () => void audio.music(null, 0.03)], [2.25, () => sfx('ui_tick', { gain: 0.5 })]] });

  // 4. hard cut: the calendar tears from Christmas Eve to the first of March
  const FLIP = 1.6, PAGES = 67;
  const pageAt = (p: number) => { const k = clamp(p / FLIP); return Math.min(PAGES, Math.floor(PAGES * (k < 0.2 ? k * 0.25 : 0.05 + 0.95 * ((k - 0.2) / 0.8) ** 1.6))); };
  add(2.6, { set: null,
    over: (p) => calendar(p, pageAt, FLIP, PAGES),
    cues: [...Array.from({ length: 24 }, (_, i): Cue => [0.04 + FLIP * (i < 3 ? i * 0.09 : 0.27 + ((i - 3) / 21) ** 0.8 * 0.72), () => sfx('ui_page', { gain: i < 3 ? 1 : 0.55, pitch: 1 + (i % 4) * 0.06 })]),
      [FLIP + 0.04, () => sfx('stamp', { pitch: 0.75 })], ...birds(FLIP + 0.45, 2.6)] });

  // 5. March. Birds. A drop of water. The carrot
  const SAG = 2.3;
  add(3.4, { set: 'march',
    pose: (r, p) => { r.march.drop = p > 0.4 ? (p - 0.4) / 1.4 : -1; r.march.flower = 0; r.march.rage = 0;
      const k = clamp((p - SAG) / 0.7); r.march.droop = p > SAG ? 16 * ease((p - SAG) / 0.25) - Math.sin(k * Math.PI * 2.5) * 3 * (1 - k) : 0;
      hero(r, { hturn: 62, hnod: 2 }); },
    cam: (p, n) => ({ x: 0.16, y: 1.5, dist: mix(2.3, 2.1, p / n), yaw: 14, pitch: 1, fov: 26 }),
    cues: [...birds(0, 3.4), [1.75, () => sfx('ui_tick', { pitch: 0.55, gain: 0.5 })], [SAG, () => sfx('melt', { gain: 0.35, pitch: 0.8 })]] });

  // 6. a crocus. He looks at it. Silence. RAGE
  const RAGE = 2.95, GROW = 0.3, LOOK = 1.55;
  const rager = (p: number): Partial<Pose> => ({ twist: -66, hturn: 62, hnod: -4 + Math.sin(p * 40) * 1.2, crouch: 0.28, lean: 10, lx: 0.3, ly: 0.72, lz: -0.5, lp: -20, rx: 0.3, ry: 0.72, rz: 0.5, rp: -20 });
  add(3.8, { set: 'march',
    pose: (r, p) => { r.march.drop = -1; r.march.droop = 16; r.march.flower = clamp((p - GROW) / 1.0); const look = ease((p - LOOK) / 0.3);
      r.march.rage = p > RAGE ? ease((p - RAGE) / 0.12) : 0;
      hero(r, p < RAGE ? { hturn: mix(40, 20, look), hnod: mix(0, 30, look), htilt: 10 * look, lean: 6 * look } : rager(p), p < RAGE ? 'neutral' : 'angry'); },
    cam: (p, n) => p < RAGE ? { x: mix(0.45, 0.4, p / RAGE), y: mix(0.98, 0.92, ease(p / RAGE)), dist: mix(3.9, 3.3, ease(p / RAGE)), yaw: 14, pitch: -2, fov: 32 } : { x: 0.32, y: 1.3, dist: mix(2.3, 2.6, ease((p - RAGE) / (n - RAGE))), yaw: 6, pitch: -4, fov: 32 },
    over: (p) => (p > RAGE ? `<div class="pv-rage" style="scale:${Math.min(1.3, slam(p - RAGE, 0.1)).toFixed(3)}">${t(L.rage)}</div>${flash(p - RAGE, 0.1, '#ff3d2e', 0.6)}` : ''),
    cues: [...birds(0, LOOK + 0.2), [GROW + 0.05, () => sfx('snow_pickup', { gain: 0.5, pitch: 1.2 })], [GROW + 0.9, () => sfx('ui_move', { pitch: 2.1, gain: 0.45 })], [RAGE, (r) => { sfx('stamp', { gain: 1 }); sfx('rage_on'); r.rageKick(); }]] });

  // 7. the title of part 2, same stamps as the logo
  add(3.4, { set: 'march',
    pose: (r, p) => { r.march.rage = 1; r.march.droop = 16; r.march.flower = 1; hero(r, rager(p), 'angry'); },
    cam: (p) => ({ x: 0.1, y: 1.95, dist: 3.1 + p * 0.08, yaw: 6, pitch: 0, fov: 34 }),
    over: (p, n) => `<div class="pv-fill pv-dim"></div>${title(p)}${black((p - n + 0.35) / 0.35)}`,
    cues: [[0.05, () => { sfx('super_hit', { gain: 0.7 }); void audio.music('title', 0.05); }], [0.4, () => sfx('stamp')], [0.62, () => { sfx('stamp'); sfx('impact_hit', { gain: 0.6 }); }], [0.84, () => { sfx('stamp'); sfx('rocket_ignite', { gain: 0.5 }); }], ...(save.settings.remastered ? [[1.1, () => sfx('ui_unlock')] as Cue] : [])] });
  return C;
}

/** the tear-off calendar: pages fly off, faster and faster, from 24 December to 1 March */
function calendar(p: number, pageAt: (p: number) => number, FLIP: number, PAGES: number): string {
  const base = new Date(2026, 11, 24), at = (i: number) => { const d = new Date(base); d.setDate(base.getDate() + i); return d; };
  const page = (d: Date, cls: string, style = '') => `<div class="pv-page ${cls}" style="${style}"><b class="m">${t(MONTHS[d.getMonth()])}</b><b class="d">${d.getDate()}</b><i>${t(DAYS[d.getDay()])}</i></div>`;
  const now = pageAt(p), fly: string[] = [];
  // the last few torn pages are still in the air
  for (let i = Math.max(0, now - 5); i < now; i++) {
    const torn = (FLIP * i) / PAGES, age = clamp((p - flipTime(i, pageAt, FLIP)) / 0.32); void torn; if (age >= 1) continue;
    fly.push(page(at(i), 'gone', `translate:${(age * (i % 2 ? 60 : -40)).toFixed(1)}% ${(age * age * 140).toFixed(1)}%;rotate:${((i % 2 ? 1 : -1) * age * 40).toFixed(1)}deg;opacity:${(1 - age).toFixed(2)}`));
  }
  const land = p - FLIP, s = now >= PAGES ? Math.min(1.12, slam(land, 0.1)) : 1;
  return `<div class="pv-fill pv-wall"></div><div class="pv-cal" style="scale:${s.toFixed(3)}"><div class="pv-ring"></div>${page(at(Math.min(now + 1, PAGES)), 'under')}${page(at(Math.min(now, PAGES)), now >= PAGES ? 'last' : '')}${fly.join('')}</div>`;
}
function flipTime(i: number, pageAt: (p: number) => number, FLIP: number): number { let lo = 0, hi = FLIP; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (pageAt(m) > i) hi = m; else lo = m; } return hi; }

/** the logo gives its clip paths new ids on every call: built once, or the words of the title card would differ in every
 *  frame and the browser would parse and paint the whole logo again each time (every other frame took twice as long) */
let logo = '';
/** SUPER / RAGE OF THE SNOWMAN / II / TURBO, slammed in one after the other */
function title(p: number): string {
  logo ||= logoSvg();
  const st = (d: number) => { const q = p - d; return q < 0 ? 'opacity:0' : `animation:none;opacity:1;scale:${Math.min(1.25, slam(q, 0.13)).toFixed(3)}`; };
  return `<div class="pv-title"><div class="logo" style="${st(0.05)}">${logo}<b class="seq seq-super" style="${st(0.4)}">Super</b><b class="seq seq-ii" style="${st(0.62)}">II</b><b class="seq seq-turbo" style="${st(0.84)}">Turbo</b>${save.settings.remastered ? `<b class="seq seq-rm" style="${st(1.1)}">Remastered</b>` : ''}</div></div>${flash(p - 0.05, 0.12, '#fff', 0.7)}`;
}

// ------------------------------------------------------------------------------------------------ the screen
/** builds the cold open behind the wipe; `done` must open the map (it is called once, also when skipped) */
export function previously(done: () => void): Screen {
  const reel = new Reel(done); app.setMode(reel); void reel.load();
  const off = input.onKey(() => { if (app.top === s) reel.skip(); });
  const s: Screen = { el: reel.el, nav: () => { reel.skip(); return true; }, back: () => reel.skip(), closed: () => off() };
  reel.el.addEventListener('pointerdown', () => reel.skip());
  Object.assign(globalThis, { __previously: reel });
  return s;
}
export type { Reel };
