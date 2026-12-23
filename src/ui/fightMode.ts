// One fight from the entrance to the last words. Used by the arena, versus, training and online play.
import { FightScene } from '../render/fightScene.ts';
import { audio } from '../audio/engine.ts';
import type { AnnouncerLine, MusicName, VoiceSet } from '../audio/names.ts';
import type { StageId } from '../assets/contracts.ts';
import { FightRunner, type Source } from '../game/fight.ts';
import { pickOne, t, tr, txt, type Txt } from '../game/lang.ts';
import type { Opponent } from '../game/opponents.ts';
import { TAUNTS } from '../game/opponents.ts';
import { INSULTS } from '../net/insults.ts';
import { save } from '../game/save.ts';
import type { FighterDef, GameEvent, Slot, World, WorldOpts } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { app, type Mode, type Screen } from './app.ts';
import { div, raf } from './dom.ts';
import { Hud, type SideInfo } from './hud.ts';
import { input, type Nav } from '../game/input.ts';
import { devices, Human, schemeOf } from './players.ts';
import type { Scheme } from '../game/schemes.ts';
import { schemeTag } from './schemeUi.ts';
import { Weather } from './weather.ts';
import { watch } from './medals.ts';
import { HintCard } from './hints.ts';

export interface FightSetup {
  defs: [FighterDef, FighterDef]; info: [SideInfo, SideInfo]; stage: StageId; music: MusicName; heat?: number; voices?: [VoiceSet, VoiceSet];
  opts?: Partial<WorldOpts>; seed?: number; start?: { hp?: number; rage?: number; frost?: number }[];
  sources(w: World): [Source, Source];
  /** entrance: opponent introduces himself / short / nothing at all / exactly opts.intro ticks (online) */
  intro: 'story' | 'short' | 'none' | 'fixed';
  foe?: Opponent;
  /** one line said as the round is called (the mirror match of the secret fighter): side, text */
  quip?: [0 | 1, Txt];
  boss?: boolean; rounds?: number; round?: number; tag?: Txt; time?: boolean;
  onEvent?(e: GameEvent, w: World, m: FightMode): void;
  onTick?(w: World, m: FightMode): void;
  /** called once when everything has been said */
  onEnd(w: World, m: FightMode): void;
  onPause?(m: FightMode): void;
  /** sides that are played by people in front of this screen (gamepad vibration) */
  humans?: (0 | 1)[];
  /** called right before the first frame, e.g. to replace the stepper */
  prepare?(m: FightMode): void;
  /** the letters of the control schemes where the sources do not know them (the opponent online, a replay) */
  schemes?: [Scheme | null, Scheme | null];
  /** nobody plays, everybody watches (replays): no buttons on the screen */
  watch?: boolean;
}
const LINES = { ready: tr('READY?', 'BEREIT?'), fight: tr('FIGHT!', 'LOS!'), round: tr('ROUND', 'RUNDE'), final: tr('FINAL ROUND', 'LETZTE RUNDE'), ko: 'K.O.', dko: tr('DOUBLE K.O.', 'DOPPEL-K.O.'), time: tr('TIME UP', 'ZEIT UM'), perfect: tr('PERFECT', 'MAKELLOS'), boss: tr('BOSS FIGHT', 'BOSSKAMPF'), skip: tr('press any button to skip', 'beliebige Taste zum Überspringen') };

export class FightMode implements Mode {
  readonly el = div('scr fight'); readonly screen: Screen = { el: this.el, nav: (n) => this.nav(n) }; scene!: FightScene; w!: World; run!: FightRunner; hud!: Hud; weather!: Weather; readonly o: FightSetup;
  /** seconds since the start of the entrance */
  private it = 0; private stepNo = 0; private time = 0; private ended = false; private koT = 0; private said = false; private skipAt = 0;
  started = false; paused = false;
  /** somebody always takes a picture of the knock-out */
  photo: HTMLCanvasElement | null = null; private photoIn = 0; private ready = false; private beep = 0;
  constructor(o: FightSetup) { this.o = o; }
  static async create(o: FightSetup): Promise<FightMode> {
    const m = new FightMode(o); app.setMode(null); m.scene = new FightScene(app.pipeline);
    const s = m.scene; s.flashes = save.settings.flashes ? 1 : 0; s.camera.shakeAmount = save.settings.shake; s.camera.resize(app.aspect);
    await s.load(o.defs, { stage: o.stage, heat: o.heat, voices: o.voices });
    m.w = createWorld(o.defs, { time: 99, intro: 1e9, stage: o.stage, ...o.opts }, o.seed ?? (Math.random() * 1e9) | 0, o.start ?? []);
    m.run = new FightRunner(m.w, s, o.sources(m.w)); m.run.onEvent = (e, w) => m.event(e, w); m.run.onTick = (w) => { input.endTick(); m.aim(w); m.missed(w); m.weather.tick(w); o.onTick?.(w, m); };
    m.hud = new Hud(s, o.defs, o.info, { rounds: o.rounds, boss: o.boss, time: o.time, tag: o.tag }); m.el.append(m.hud.el); m.weather = new Weather([o.info[0].name, o.info[1].name]); m.el.append(m.weather.el);
    o.prepare?.(m); m.tags(); HintCard.attach(m);
    await Promise.all([m.portraits(), s.director.warm(m.w)]);
    // whoever wears the pylon gets the song about the pylon. Bosses have no sense of humour
    const cone = !o.boss && audio.owns('pylon') && (o.humans ?? [0]).some((i) => o.defs[i].loadout.hat === 'cone');
    app.setMode(m); void audio.music(cone ? 'pylon' : o.music);
    return m;
  }
  /** two small pictures of the heads, taken with the real models */
  private async portraits(): Promise<void> {
    const s = this.scene, p = app.pipeline, w = this.w, cam = s.camera;
    for (const i of [0, 1] as const) {
      w.f[i].state = 'idle';
      for (let k = 0; k < 8; k++) s.update(w, 1 / 60, 1 / 60, k / 60);
      const v = s.views[i], big = v.body.dims.headR / 0.25; cam.hold({ x: v.headPos.x + (i ? -0.04 : 0.04), y: v.headPos.y, dist: 1.75 * big, yaw: i ? -26 : 26, pitch: 4, roll: 0, fov: 28 });
      cam.resize(1.25); app.pipeline.resize(200, 160); s.update(w, 0, 0, 0.2); s.views[(1 - i) as 0 | 1].group.visible = false; s.render(0.2);
      const c = document.createElement('canvas'); c.width = 200; c.height = 160; c.getContext('2d')!.drawImage(p.renderer.domElement, 0, 0, 200, 160); this.hud.sides[i].portrait.replaceChildren(c);
      s.views[(1 - i) as 0 | 1].group.visible = true;
    }
    for (const i of [0, 1] as const) w.f[i].state = 'intro';
    cam.hold(null); cam.cut(); app.size(); cam.resize(app.aspect); await raf();
  }
  resize(aspect: number): void { this.scene.camera.resize(aspect); }
  /** the little letter of the control scheme at the outer edge of each human side: C, M or S */
  private tagEls: (HTMLElement | null)[] = [null, null]; private tagOf: (Scheme | null)[] = [null, null];
  private schemeAt(i: 0 | 1): Scheme | null {
    const src = this.run.sources[i], H = this.o.humans ?? [0];
    if (src instanceof Human) return src.scheme;
    if (this.o.schemes) return this.o.schemes[i];
    return H.includes(i) ? schemeOf(H.length > 1 ? i : 0) : null;
  }
  tags(): void {
    for (const i of [0, 1] as const) {
      const s = this.schemeAt(i); if (s === this.tagOf[i]) continue;
      this.tagOf[i] = s; this.tagEls[i]?.remove(); this.tagEls[i] = s ? schemeTag(s, 'hud-tag') : null;
      if (this.tagEls[i]) this.hud.sides[i].el.append(this.tagEls[i]!);
    }
  }

  // ---------------------------------------------------------------------------------------------- frame

  frame(dt: number): void {
    // behind the wipe: draw (so that shaders compile), but do not start yet
    if (app.busy && !this.time) { this.scene.update(this.w, 1 / 60, dt, 0.1); this.scene.render(0.1); return; }
    this.time += dt; if (!this.paused) this.entrance(dt); this.tags();
    this.run.paused = this.paused; this.run.frame(dt); this.hud.update(this.w, this.paused ? 0 : dt);
    if (this.ready) this.snap();
    if (!this.paused) { this.finale(dt); this.alarm(dt); }
  }
  /** the best moment: ten ticks after the loser has taken off */
  /** Dennis is sorry whenever he does not meet anybody */
  private swing: { slot: string; hit: boolean } | null = null; private sorry = 0;
  private missed(w: World): void {
    const l = this.o.foe?.says?.miss, f = w.f[1], s = this.swing; if (!l) return; if (this.sorry > 0) this.sorry--;
    if (f.state === 'attack' && f.slot) { if (s?.slot !== f.slot || f.mt <= 1) this.swing = { slot: f.slot, hit: f.contact > 0 }; else if (f.contact > 0) s.hit = true; return; }
    this.swing = null; if (!s || s.hit || this.sorry || w.phase !== 'fight' || (f.state !== 'idle' && f.state !== 'walkF' && f.state !== 'walkB') || !w.defs[1].moves[s.slot as Slot]?.hits.length) return;
    this.sorry = 400; this.hud.say(1, t(pickOne(l)), 1.7);
  }
  private aim(w: World): void { if (this.photoIn > 0 && w.f.every((f) => f.hitstop <= 0) && --this.photoIn === 0) this.ready = true; }
  private snap(): void {
    const s = app.pipeline.renderer.domElement, c = document.createElement('canvas'); c.width = 464; c.height = 290;
    const H = Math.min(s.height, (s.width * 0.94) / 1.6), W = H * 1.6; c.getContext('2d')!.drawImage(s, (s.width - W) / 2, (s.height - H) * 0.6, W, H, 0, 0, 464, 290);
    this.photo = c; this.ready = false; audio.sfx('camera_shutter'); this.scene.flash(0.45);
  }
  /** a quiet warning for the human who is nearly a puddle */
  private alarm(dt: number): void {
    const w = this.w; if (!this.started || w.phase !== 'fight' || w.opts.training) return;
    if (!(this.o.humans ?? [0]).some((i) => w.f[i].hp > 0 && w.f[i].hp < this.o.defs[i].maxHp * 0.13)) { this.beep = 0; return; }
    if ((this.beep -= dt) <= 0) { this.beep = 1.3; audio.sfx('low_health', { gain: 0.35 }); }
  }

  private entrance(dt: number): void {
    if (this.started) return; this.it += dt; const o = this.o, C = this.scene.camera, f = this.w.f, I = this.it, h = this.hud, at = (n: number, s: number, fn: () => void) => { if (this.stepNo === n && I >= s) { this.stepNo++; fn(); } };
    const go = (s: number) => {
      at(10, s, () => { h.clearCenter(); h.hush(); C.look(null, 5); this.roundCall(); if (o.quip) h.say(o.quip[0], txt(o.quip[1]), 2.6); });
      at(11, s + 1.15, () => { h.announce(t(LINES.fight), 'go', 700); audio.announce('fight'); this.begin(); });
    };
    if (o.intro === 'fixed') {
      if (this.stepNo === 0 && I > 0.3) { this.stepNo = 1; this.roundCall(); C.look(null, 5); }
      if (this.w.phase !== 'intro') { this.started = true; h.announce(t(LINES.fight), 'go', 700); audio.announce('fight'); }
      return;
    }
    const B = this.scene.views[1].body.dims, hy = B.headY;
    if (o.intro === 'none') { this.stepNo = 99; this.begin(); return; }
    h.el.classList.toggle('pre', o.intro === 'story' && this.stepNo <= 10);
    if (o.intro === 'short' || !o.foe) { if (this.stepNo < 10) this.stepNo = 10; go(0.35); return; }
    const foe = o.foe;
    at(0, 0.15, () => { C.look({ x: f[1].x - 0.62 * (hy / 1.5), y: hy * 0.66, dist: 4.7 * (hy / 1.5), yaw: -20, pitch: -1, roll: 2, fov: 32 }, 4); if (o.boss) { audio.announce('boss'); audio.sfx('crowd_gasp'); } else audio.announce('challenger'); h.card(1, t(foe.name), t(foe.title), foe.hint ? t(foe.hint) : ''); });
    at(1, 1.0, () => { const l = pickOne(foe.intro); h.say(1, t(l), 4); audio.voice(foe.voice, 'talk'); });
    if (this.stepNo === 2) this.stepNo = 10;
    go(4.6);
  }
  private roundCall(): void {
    const o = this.o, h = this.hud, r = o.round ?? 0;
    if (r) { const last = (o.info[0].wins ?? 0) + (o.info[1].wins ?? 0) >= 2 * ((o.rounds ?? 2) - 1); h.announce(last ? t(LINES.final) : `${t(LINES.round)} ${r}`, 'round', 900); audio.announce((last ? 'round_final' : `round_${Math.min(2, r)}`) as AnnouncerLine); }
    else { h.announce(t(LINES.ready), 'round', 750); audio.announce('ready'); }
    audio.sfx('round_start');
  }
  /** the fight starts with the next tick; written so that a replay with this value from the start does the same */
  private begin(): void { this.started = true; this.w.opts.intro = this.w.phaseT + 1; this.scene.camera.look(null, 6); }
  /** any button during the entrance */
  skip(): void { if (this.started || this.it < 0.5 || this.stepNo > 10) return; this.stepNo = 10; this.it = Math.max(this.it, 4.6); }

  private finale(dt: number): void {
    const w = this.w; if (w.phase !== 'ko' && w.phase !== 'over') return; this.koT += dt; const o = this.o, win = w.winner === 0 || w.winner === 1 ? w.winner : null, h = this.hud;
    if (win !== null && this.koT > 2.5 && !this.said) {
      this.said = true; const f = w.f[win], V = this.scene.views[win]; // some winners lie down
      this.scene.camera.look({ x: f.x + f.facing * 0.2, y: Math.min(V.body.dims.headY * 0.8, Math.max(0.62, V.headPos.y * 0.9)), dist: 3.2 * this.scene.views[win].body.dims.headY / 1.5, yaw: f.facing * 18, pitch: -2, roll: 0, fov: 32 }, 4);
      if (o.foe && !this.ended) { const l = win === 0 ? pickOne(o.foe.lose) : pickOne(o.foe.win); h.say(1, t(l), 4); audio.voice(o.foe.voice, win === 0 ? 'hurt_light' : 'laugh'); }
    }
    if (!this.ended && (this.koT > (o.foe ? 6.4 : 4) || (this.skipAt && this.koT > 2))) { this.ended = true; h.hush(); h.el.classList.add('done'); o.onEnd(w, this); }
  }

  private event(e: GameEvent, w: World): void {
    this.hud.event(e, w); this.weather.event(e, w); this.o.onEvent?.(e, w, this); this.rumble(e); watch(e, w);
    // the same line on both screens of an online duel: chosen by the clock of the fight, not by chance
    if (e.e === 'taunt') { const own = e.who === 1 && this.o.foe ? TAUNTS[this.o.foe.id] : undefined, l = own ?? INSULTS; this.hud.say(e.who, t(l[(w.frame * 7 + e.who * 5) % l.length]), 2.2); }
    if (e.e === 'trait') { const foe = this.o.foe, l = e.who === 1 ? foe?.says?.[e.id === 'market' ? ((e.v ?? 0) > 0 ? 'market_up' : 'market_down') : e.id] : null; if (l) this.hud.say(1, t(pickOne(l)), 1.7); }
    if (e.e === 'ko') {
      const h = this.hud;
      if (e.by === 'time') { h.announce(t(LINES.time), 'ko', 1800); audio.announce('time_up'); }
      else if (e.who === -1) { h.announce(t(LINES.dko), 'ko', 2200); audio.announce('double_ko'); }
      else { const win = w.f[(1 - e.who) as 0 | 1], flawless = win.stats.taken < 1; h.announce(LINES.ko, 'ko', 2000, flawless ? t(LINES.perfect) : ''); audio.announce('ko'); if (flawless) setTimeout(() => audio.announce('perfect'), 1500); }
      if (e.by === 'ko' && e.who !== -1) this.photoIn = 10;
      void audio.music(null, 0.5);
    }
  }

  private rumble(e: GameEvent): void {
    const H = this.o.humans ?? [0], at = (side: 0 | 1, s: number, k: number, ms: number) => { if (H.includes(side)) input.rumble(s, k, ms, H.length > 1 ? devices(side, true).flatMap((d) => (d.kind === 'pad' ? input.pads().filter((p) => p.index === d.index) : [])) : undefined); };
    switch (e.e) {
      case 'hit': at(e.who, 0.18 + e.str * 0.2, 0.3, 70 + e.str * 45); at(e.by, e.str >= 3 ? 0.25 : 0, 0.15 + e.str * 0.12, 50 + e.str * 15); break;
      case 'block': at(e.who, 0.08 * e.str, 0.25, 60); break;
      case 'parry': at(e.who, e.perfect ? 0.7 : 0.1, e.perfect ? 1 : 0.4, e.perfect ? 180 : 70); break;
      case 'ko': at(0, 1, 1, 500); at(1, 1, 1, 500); break;
      default: break;
    }
  }

  // ---------------------------------------------------------------------------------------------- input

  nav(n: Nav): boolean {
    if (!this.started) { if (n === 'back' && app.navFrom === 'keys') this.o.onPause?.(this); else this.skip(); return true; }
    if (this.w.phase !== 'fight') { this.skipAt = 1; return true; }
    if (n === 'start' || (n === 'back' && app.navFrom === 'keys')) this.o.onPause?.(this);
    return true;
  }
  /** the language was switched in the pause menu: the HUD and the weather report follow */
  relang(): void { this.hud.relang(); this.weather.relang(); }
  pause(v: boolean): void { this.paused = v; audio.muffle(v ? 0.7 : 0); if (v) audio.stopLoops(); else input.release(); }
  dispose(): void { this.run.paused = true; this.scene.dispose(); audio.muffle(0); }
}
