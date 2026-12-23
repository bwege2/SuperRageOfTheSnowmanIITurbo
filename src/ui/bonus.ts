// The bonus stage on the screen: a normal fight against a parked private jet (src/game/bonus.ts), with its own intro,
// a damage counter in euros, call-outs for every part that comes off, the owner who comes running at the end, and a
// tally. Used by the airfield of the trip north and by the standalone entry in the training menu.
import { audio } from '../audio/engine.ts';
import type { VoiceSet } from '../audio/names.ts';
import type { VfxKind } from '../assets/contracts.ts';
import { buildJet } from '../assets/jet.ts';
import { Cpu, STYLES } from '../game/ai.ts';
import { BONUS_TIME, BONUS_WALL, bonusResult, euro, holdJet, jetDef, noFilms, ownerLine, STEPS, stepsAt, wreckOf, type BonusResult, type StepId } from '../game/bonus.ts';
import { t, tr, type T, type Txt } from '../game/lang.ts';
import { opponent } from '../game/opponents.ts';
import { persist, save } from '../game/save.ts';
import { buildDef } from '../sim/loadout.ts';
import { isKit, kitDef } from '../sim/moves/roster.ts';
import { step } from '../sim/step.ts';
import type { FighterDef, World } from '../sim/types.ts';
import { app, type Screen } from './app.ts';
import { div, h, span } from './dom.ts';
import { FightMode } from './fightMode.ts';
import { HintCard } from './hints.ts';
import type { SideInfo } from './hud.ts';
import { award } from './medals.ts';
import { Human } from './players.ts';
import { pauseScreen } from './screens/pause.ts';
import './bonus.css';

export interface BonusOpts {
  def: FighterDef; info: SideInfo; voice: VoiceSet; tag?: Txt; start?: { hp?: number; rage?: number }; seed?: number;
  /** what the stage pays: lines for the tally (label, value), and whether it is a new record */
  reward(r: BonusResult): { lines: [T, string][]; record?: boolean };
  /** the tally was closed (again: the player wants another go); null: the stage was left in the middle */
  done(r: BonusResult | null, again?: boolean): void;
  /** the label of "leave" in the pause menu */
  quit: T;
  /** offer another go on the tally */
  again?: boolean;
  /** the computer plays (a demo, and pictures of the dev tools) at this level */
  cpu?: number;
}

const W = {
  title: tr('BONUS STAGE', 'BONUSRUNDE'), sub: tr('Smash the private jet!', 'Zerlege den Privatjet!'), go: tr('GO!', 'LOS!'),
  wrecked: tr('WRECKED!', 'SCHROTT!'), perfect: tr('PERFECT', 'MAKELLOS'), dmg: tr('DAMAGE', 'SCHADEN'),
};
/** comic words and sounds of every step */
const BREAK: Record<StepId, { word: T; at: 'engine' | 'door' | 'wing' | 'tail' | 'nose' | 'mid'; sfx: Parameters<typeof audio.sfx>[0][]; vfx?: VfxKind; boom?: number }> = {
  dents: { word: tr('CLONK!', 'KLONK!'), at: 'nose', sfx: ['hit_bat', 'armor'] },
  cracks: { word: tr('CRACK!', 'KNACKS!'), at: 'mid', sfx: ['guard_break'], vfx: 'guard_break' },
  door: { word: tr('WHAM!', 'RUMMS!'), at: 'door', sfx: ['throw_slam', 'whoosh_heavy'], vfx: 'wall_splat', boom: 0.5 },
  windows: { word: tr('SMASH!', 'KLIRR!'), at: 'mid', sfx: ['guard_break', 'crowd_gasp'], vfx: 'block_heavy', boom: 0.35 },
  wing: { word: tr('KABOOM!', 'KRAWUMM!'), at: 'wing', sfx: ['explosion', 'whoosh_huge'], vfx: 'explosion', boom: 0.7 },
  smoke: { word: tr('PFFFT!', 'PFFFT!'), at: 'engine', sfx: ['burnout', 'record_scratch'], vfx: 'burnout', boom: 0.3 },
  tail: { word: tr('CRASH!', 'KRACH!'), at: 'tail', sfx: ['explosion', 'wall_splat'], vfx: 'explosion', boom: 0.8 },
  wreck: { word: tr('BOOM!', 'BUMM!'), at: 'mid', sfx: ['explosion', 'ko_boom'], vfx: 'explosion', boom: 1 },
};
const smooth = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

/** a jet seen from the side, for the portrait of the HUD */
const JET_ICON = '<svg viewBox="0 0 200 160"><rect width="200" height="160" fill="#9fc8f0"/><path d="M14 96 Q14 70 52 68 L150 66 L178 34 L192 34 L186 70 Q194 80 184 92 L60 104 Q20 106 14 96 Z" fill="#f6f7fb" stroke="#15161c" stroke-width="6" stroke-linejoin="round"/><path d="M168 40 L186 40" stroke="#2f9e4f" stroke-width="10"/><path d="M28 84 L50 74 L56 84 Z" fill="#1c2c4a"/><g fill="#3a6aa8">' +
  [70, 88, 106, 124].map((x) => `<circle cx="${x}" cy="80" r="5"/>`).join('') + '</g><path d="M60 92 L190 82" stroke="#1f8a45" stroke-width="5"/><path d="M80 98 L120 132 L138 132 L116 98 Z" fill="#e8ecf2" stroke="#15161c" stroke-width="5" stroke-linejoin="round"/><ellipse cx="160" cy="70" rx="22" ry="10" fill="#f6f7fb" stroke="#15161c" stroke-width="5"/></svg>';

export async function bonusStage(o: BonusOpts): Promise<void> {
  await app.go(async () => {
    const jet = buildJet(), human: { next(w: World): number } = o.cpu ? new Cpu(0, o.cpu, STYLES.balanced, o.seed ?? 1) : new Human(), defs: [FighterDef, FighterDef] = [noFilms(o.def), jetDef()];
    let clock = 0, started = false, steps = 0, koAt = -1, wrecked = false, tallied = false, said = false, shown = 0, cx = 1.1, runIn = 0, final: BonusResult | null = null, saidAt = 0;
    /** the score; frozen when the owner comes, because from then on the jet's mass is his (the view shows a snowman of full size) */
    const res = (w: World) => final ?? bonusResult(w);
    const dmgEl = span('bn-dmg-v', euro(0, save.settings.lang === 'de')), pips = div('bn-pips', ...STEPS.map(() => h('i'))), call = div('bn-call');
    const title = div('bn-title', h('b', null, t(W.title)), span('bn-sub', t(W.sub))), dmgL = span('bn-dmg-l', t(W.dmg));
    const box = div('bn-box', div('bn-dmg', dmgL, dmgEl), pips);
    const m: FightMode = await FightMode.create({
      defs, info: [o.info, { name: tr('PRIVATE JET', 'PRIVATJET'), title: tr('Parked. Unlocked. Offset.', 'Geparkt. Offen. Kompensiert.') }],
      stage: 'airfield', music: 'factory', voices: [o.voice, 'robot'], opts: { time: BONUS_TIME, wall: BONUS_WALL, noPiles: true }, start: [o.start ?? {}, {}], seed: o.seed,
      intro: 'none', tag: o.tag ?? W.title,
      sources: () => [human, { next: () => 0 }],
      onEvent: (e, w) => {
        if (e.e === 'hit' && e.who === 1) {
          jet.hit(e.x, e.y, e.str, e.dir);
          // metal, not snow
          m.scene.vfx.spawn(e.str >= 3 ? 'hit_saw' : 'armor', { x: e.x, y: e.y, z: 0.45, dir: e.dir, scale: 0.6 + e.str * 0.12 });
          audio.sfx(e.str >= 3 ? 'hit_bat' : 'block_light', { x: e.x, gain: 0.45, pitch: 0.8 });
        }
        if (e.e === 'ko' && koAt < 0) koAt = clock;
        void w;
      },
      onTick: (w) => breaks(w),
      onEnd: () => {},
      onPause: (fm) => app.push(pauseScreen(fm, { quit: o.quit, onQuit: () => o.done(null), defs: fm.o.defs })),
      prepare: (fm) => {
        fm.el.classList.add('bonus'); fm.scene.scene.add(jet.group); fm.scene.views[1].override = { visible: false }; holdJet(fm.w);
        // the smoke of the breaking jet: its shader now, not when the engine first burns
        jet.warm();
        // the stage starts after its own intro; the jet is put back after every tick, and its wreck is not a knock-out
        fm.run.stepper = (w) => { if (!started) return false; step(w, human.next(w), 0); holdJet(w); wreck(w); return true; };
        const draw = fm.run.frame.bind(fm.run); fm.run.frame = (dt) => { ui(dt); draw(dt); jet.update(fm.paused ? 0 : dt, clock); };
      },
    });
    m.hud.sides[1].portrait.innerHTML = JET_ICON; m.hud.extra.append(box, call, title);
    // the scene frees only what it built itself: the jet's meshes, materials and canvas textures go with the stage
    const dispose = m.dispose.bind(m); m.dispose = () => { dispose(); jet.dispose(); };
    // its own one-time hint card (game/hints.ts 'jet'): the fight mode gives none to a stage without an entrance
    if (!o.cpu) HintCard.attach(m, true);
    // a change of language in the pause menu: the damage counter and the title follow the rest of the HUD
    const relang = m.relang.bind(m); m.relang = () => { relang(); dmgL.textContent = t(W.dmg); dmgEl.textContent = euro(shown, save.settings.lang === 'de'); title.replaceChildren(h('b', null, t(W.title)), span('bn-sub', t(W.sub))); };
    audio.sfx('jet_flyby', { gain: 0.7 }); setTimeout(() => audio.sfx('stamp'), 250);
    // a key while the owner talks: straight to the tally
    const nav0 = m.screen.nav!; m.screen.nav = (n) => { if (said && clock - saidAt > 1.4 && !tallied) { tally(); return true; } return nav0(n); };

    /** the wreck is the end, but it is not a knock-out: our own banner instead of K.O. */
    function wreck(w: World): void {
      const i = w.events.findIndex((e) => e.e === 'ko' && e.by === 'ko'); if (i < 0) return;
      const e = w.events[i]; w.events.splice(i, 1); wrecked = true; koAt = clock;
      m.scene.event(e, w); m.run.slowmo(0.25, 1.3); void audio.music(null, 0.5);
      m.hud.announce(t(W.wrecked), 'ko', 2400, t(W.perfect)); audio.announce('ko'); setTimeout(() => audio.announce('perfect'), 1300);
      award({ event: 'jet' });
    }
    function breaks(w: World): void {
      const n = stepsAt(wreckOf(w)); if (n <= steps) return;
      for (let s = steps; s < n; s++) {
        const st = STEPS[s], b = BREAK[st.id], p = jet.at(b.at);
        for (const x of b.sfx) audio.sfx(x, { x: p.x });
        if (b.vfx) m.scene.vfx.spawn(b.vfx, { x: p.x, y: p.y, z: p.z, dir: 1, scale: 1 + (b.boom ?? 0) });
        m.scene.vfx.word(t(b.word), { x: Math.min(4.4, p.x), y: Math.min(3.2, p.y + 0.8), z: Math.max(0.6, p.z), dir: 1, scale: 1 + (b.boom ?? 0) * 0.4 });
        if (b.boom) { m.scene.camera.shake(0.3 + b.boom * 0.5); m.scene.camera.zoom(b.boom * 0.6); m.scene.flash(b.boom * 0.4); }
        (pips.children[s] as HTMLElement).classList.add('on');
        if (st.id !== 'wreck') { call.replaceChildren(span('', t(st.name))); call.classList.remove('on'); void call.offsetWidth; call.classList.add('on'); }
      }
      steps = n; jet.setSteps(n);
    }
    function ui(dt: number): void {
      if (m.paused) return;
      clock += dt; const w = m.w, de = save.settings.lang === 'de';
      if (!started && clock >= 2.1) { started = true; title.classList.add('out'); m.hud.announce(t(W.go), 'go', 700); audio.announce('fight'); audio.sfx('round_start'); audio.sfx('airhorn', { gain: 0.4 }); }
      // the damage in euros counts up
      const want = res(w).euros; if (shown < want) { shown = Math.min(want, shown + Math.max(25_000, (want - shown) * dt * 9)); dmgEl.textContent = euro(shown, de); }
      // the camera stands still, follows the player a little, and goes over to the owner at the end
      const end = koAt >= 0 ? smooth((clock - koAt - 1.6) / 1.6) : 0, px = w.f[0].x, mix = (a: number, b: number) => a + (b - a) * end;
      cx += (1.85 + (px + 1.4) * 0.12 - cx) * Math.min(1, dt * 3);
      m.scene.camera.hold({ x: mix(cx, 0.7), y: mix(1.75, 1.5), z: 0, dist: mix(9.8, 8.4), yaw: mix(4, 9), pitch: 3, roll: 0, fov: 32 });
      // the owner comes running out of the lounge on the left
      const v = m.scene.views[1];
      if (koAt >= 0 && clock - koAt > 1.9) {
        if (!final) { final = bonusResult(w); m.el.classList.add('bn-owner'); w.f[1].hp = w.defs[1].maxHp; }
        runIn = Math.min(1, runIn + dt / 1.5); const x = -6.4 + smooth(runIn) * 4.3, z = -1.1;
        v.override = runIn < 1 ? { visible: true, x, z, facing: 1, clip: 'walkF', t: (clock * 1.8) % 1, face: 'shock' } : { visible: true, x, z, facing: 1, face: wrecked ? 'shock' : 'angry', clip: 'idle', t: (clock * 0.6) % 1 };
        // he speaks once the fight is over for the HUD (it hushes every bubble then)
        if (runIn >= 1 && !said && m.hud.el.classList.contains('done')) { said = true; saidAt = clock; m.hud.say(1, t(ownerLine(res(w), w.frame)), 4.2); audio.voice('huge', 'talk'); if (wrecked) audio.sfx('sad_trombone', { gain: 0.5, delay: 0.6 }); }
      }
      if (said && !tallied && clock - saidAt > 4.4) tally();
    }
    function tally(): void {
      if (tallied) return; tallied = true; m.hud.hush();
      const r = res(m.w), rw = o.reward(r), de = save.settings.lang === 'de';
      const row = (l: T, v: string, cls = '') => div(`bn-row ${cls}`, span('', t(l)), h('b', null, v));
      const go = h('button', { class: 'btn big is-first', click: () => close(false) }, t(o.again ? tr('Again', 'Noch mal') : tr('Go on', 'Weiter')));
      const back = o.again ? h('button', { class: 'btn', click: () => close(true, true) }, t(tr('Back', 'Zurück'))) : null;
      const s: Screen = {
        el: div('scr bn-tally', div('panel', h('h2', null, t(r.perfect ? W.perfect : W.title)),
          row(tr('Damage', 'Schaden'), euro(r.euros - r.left * 250_000, de)), row(tr('Parts broken', 'Teile ab'), `${r.steps}/${STEPS.length}`),
          r.perfect ? row(tr('Time bonus', 'Zeitbonus'), `${r.left} s · ${euro(r.left * 250_000, de)}`) : null, row(tr('Best combo', 'Beste Combo'), String(r.maxCombo)),
          row(tr('Total', 'Gesamt'), euro(r.euros, de), 'sum'), ...rw.lines.map(([l, v], i) => row(l, v, `pay${i ? '' : ' first'}`)), rw.record ? div('bn-rec', t(tr('NEW RECORD!', 'NEUER REKORD!'))) : null,
          div('row', go, back))),
        // the stage ends in a flurry of mashing: the tally stays up a little longer than other screens before a key counts
        first: go, back: () => close(true, true), calm: 1800,
      };
      let gone = false;
      function close(_back: boolean, leave = false): void { if (gone) return; gone = true; audio.sfx('ui_start'); app.close(s); o.done(r, o.again && !leave); }
      app.push(s); audio.sfx('cash_register'); if (rw.record) setTimeout(() => audio.announce('new_record'), 500);
    }
    return m.screen;
  });
}

/** the bonus stage on its own, from the training menu: the own snowman or somebody from the roster, for the record */
export async function bonusAlone(who: string, after: () => void, cpu?: number): Promise<void> {
  const own = who === 'own' || !isKit(who), o = own ? null : opponent(who);
  await bonusStage({
    def: own ? buildDef('you', 'You', save.loadout) : kitDef(who as never), voice: o?.voice ?? 'snowman',
    info: { name: o?.name ?? tr('YOU', 'DU'), title: o?.title ?? tr('Your parts, your fault', 'Deine Teile, deine Schuld') },
    reward: (r) => {
      const best = save.bonusBest ?? 0, record = r.euros > best; save.bonusPlays = (save.bonusPlays ?? 0) + 1; if (record) save.bonusBest = r.euros; persist();
      return { lines: [[tr('Record', 'Rekord'), euro(Math.max(best, r.euros), save.settings.lang === 'de')]], record: record && r.euros > 0 };
    },
    done: (_r, again) => { if (again) void bonusAlone(who, after, cpu); else after(); },
    quit: tr('Leave the airfield', 'Flugplatz verlassen'), again: !cpu, cpu,
  });
}
