// Three minutes against Paul, the unpaid intern. Every step wants one thing and shows the buttons for it.
import { audio } from '../audio/engine.ts';
import { t, tr, type T } from '../game/lang.ts';
import { FOES } from '../game/opponents.ts';
import { persist, save } from '../game/save.ts';
import { buildDef, STARTER } from '../sim/loadout.ts';
import { addPile } from '../sim/step.ts';
import { IN, type GameEvent, type World } from '../sim/types.ts';
import { app } from './app.ts';
import { div, h, rich } from './dom.ts';
import { FightMode } from './fightMode.ts';
import { Human, touch } from './players.ts';
import { pauseScreen } from './screens/pause.ts';
import { menuScreen } from './screens/menu.ts';
import { award } from './medals.ts';

type Paul = 'stand' | 'attack' | 'block';
interface Step { text: T; paul?: Paul; says?: T; n?: number; init?(w: World): void; event?(e: GameEvent, w: World): boolean; tick?(w: World): boolean }
const myHit = (slots: string[]) => (e: GameEvent, w: World) => e.e === 'hit' && e.by === 0 && (slots.length === 0 || slots.includes(w.f[0].slot ?? ''));

const STEPS: Step[] = [
  { text: tr('This is Paul. He is an intern. Walk over to him: {L} {R}', 'Das ist Paul. Er ist Praktikant. Geh zu ihm hin: {L} {R}'), says: tr('Hi! Are you the new one?', 'Hi! Bist du der Neue?'), tick: (w) => Math.abs(w.f[0].x - w.f[1].x) < 1.25 },
  { text: tr('Say hello with your quick arm: {LA}', 'Sag Hallo mit dem schnellen Arm: {LA}'), n: 3, says: tr('Ow. Is this part of the onboarding?', 'Aua. Gehört das zur Einarbeitung?'), event: myHit(['stL', 'crL', 'airL']) },
  { text: tr('Now the heavy arm. Slow, but honest: {RA}', 'Jetzt der schwere Arm. Langsam, aber ehrlich: {RA}'), n: 2, event: myHit(['stH', 'crH', 'fwH', 'airH']) },
  { text: tr('Press them one after another and he cannot do anything: {LA} {LA} {BA} {RA}', 'Nacheinander gedrückt kann er nichts tun: {LA} {LA} {BA} {RA}'), says: tr('I have a degree, you know.', 'Ich habe übrigens studiert.'), tick: (w) => w.f[1].combo >= 4 },
  { text: tr('Every part has its own special. Try {SP}, {F}+{SP} and {D}+{SP}', 'Jedes Teil hat einen eigenen Spezialangriff. Probier {SP}, {F}+{SP} und {D}+{SP}'), n: 2, says: tr('Is that a REAL carrot?', 'Ist das eine ECHTE Möhre?'), event: myHit(['spN', 'spF', 'spD', 'spN+', 'spF+', 'spD+']) },
  { text: tr('Down there lies a piece of you. Dash through it and it sticks to you again: {DASH} or {R}{R}', 'Da unten liegt ein Stück von dir. Dash hindurch, dann klebt es wieder: {DASH} oder {R}{R}'), init: (w) => { w.f[0].hp *= 0.55; for (const p of [-0.9, 0.1, 1.1]) addPile(w, Math.max(-6.5, Math.min(6.5, w.f[0].x + w.f[0].facing * p)), 900, 0, w.f[0].x, 1); }, tick: (w) => { if (!w.piles.length) addPile(w, Math.max(-6.5, Math.min(6.5, w.f[0].x + w.f[0].facing * 1.4)), 900, 0, w.f[0].x, 1); return false; }, event: (e) => e.e === 'pickup' && e.who === 0 },
  { text: tr('Paul wants to try it too. Hold {B} (away from him) to block', 'Paul will auch mal. Halte {B} (von ihm weg), um zu blocken'), paul: 'attack', n: 2, says: tr('Sorry! Sorry! My supervisor said…', '\'tschuldigung! Mein Betreuer hat gesagt …'), event: (e) => (e.e === 'block' && e.who === 0) || (e.e === 'parry' && e.who === 0) },
  { text: tr('Now he blocks as well. Politeness does not help: {TH} throws him through any guard', 'Jetzt blockt er auch. Höflichkeit hilft nicht: {TH} wirft ihn durch jede Deckung'), paul: 'block', says: tr('You cannot hurt me if I am insured.', 'Ich bin doch haftpflichtversichert.'), event: (e) => e.e === 'state' && e.s === 'grab' && e.who === 0 },
  { text: tr('Snow Impact eats his blow and hits back twice as hard. Wait until he swings: {IM}', 'Schneewucht schluckt seinen Schlag und haut doppelt zurück. Warte, bis er ausholt: {IM}'), paul: 'attack', event: (e, w) => e.e === 'hit' && e.by === 0 && w.f[0].slot === 'impact' },
  { text: tr('For show-offs: hold {PA} to parry. Pressed at the last moment it stops time', 'Für Angeber: {PA} halten pariert. Im letzten Moment gedrückt bleibt die Zeit stehen'), paul: 'attack', event: (e) => e.e === 'parry' && e.who === 0 },
  { text: tr('Your Rage is full. Get close. Press {RG}. Do not look away', 'Deine Wut ist voll. Geh nah ran. Drück {RG}. Nicht wegschauen'), says: tr('Can we talk about my letter of recommendation?', 'Können wir über mein Praktikumszeugnis reden?'), init: (w) => { w.opts.training = false; w.opts.time = 0; w.f[0].rage = 3000; w.f[1].hp = 3600; }, tick: (w) => { if (!w.cine && w.f[0].rage < 3000 && w.f[1].hp > 0 && w.f[0].state === 'idle') w.f[0].rage = 3000; return w.f[1].hp <= 0; } },
];

export function startTutorial(): void {
  void app.go(async () => {
    const defs = [buildDef('you', 'You', { ...STARTER }), buildDef('paul', 'Paul', { ...STARTER }, { extra: { costume: 'paul' } })] as [ReturnType<typeof buildDef>, ReturnType<typeof buildDef>];
    let at = 0, n = 0, wait = 60, pt = 0; const box = div('tut'), dots = div('tut-dots'), txt = div('tut-t'); box.append(txt, dots);
    const cur = () => STEPS[at] as Step | undefined;
    const draw = (m: FightMode) => { const s = cur(); if (!s) { box.classList.add('out'); return; } txt.replaceChildren(h('small', null, `${at + 1}/${STEPS.length}`), h('p', null, rich(t(s.text)))); dots.replaceChildren(...Array.from({ length: s.n ?? 1 }, (_, i) => h('i', { class: i < n ? 'on' : '' }))); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); if (n === 0 && s.says) setTimeout(() => m.hud.say(1, t(s.says!), 3.2), 900); };
    const next = (m: FightMode) => {
      n++; audio.sfx(n >= (cur()?.n ?? 1) ? 'ui_unlock' : 'ui_tick'); if (n < (cur()?.n ?? 1)) { draw(m); return; }
      dots.replaceChildren(...Array.from({ length: cur()?.n ?? 1 }, () => h('i', { class: 'on' }))); box.classList.add('ok'); wait = 55;
    };
    const paul = { next: (w: World) => {
      const f = w.f[1], o = w.f[0], s = cur(); pt++; if (!s || wait > 0) return 0; const toward = o.x < f.x ? IN.L : IN.R, away = o.x < f.x ? IN.R : IN.L, d = Math.abs(o.x - f.x);
      if (s.paul === 'attack') return d > 1.35 ? toward : pt % 110 < 2 ? IN.RA : 0;
      if (s.paul === 'block') return o.state === 'attack' && o.slot !== 'throw' ? away : 0;
      return 0;
    } };
    // the lessons name the buttons of part 1; on a touch screen its own layout is taught instead (the caps follow)
    const me = new Human(0, false, 0, touch.on ? undefined : 'classic');
    const m = await FightMode.create({
      defs, info: [{ name: t(tr('YOU', 'DU')), title: t(tr('Freshly built', 'Frisch gebaut')) }, { name: 'Paul', title: t(FOES.paul.title) }], stage: 'yard', music: 'yard', foe: FOES.paul, voices: ['snowman', 'tiny'], intro: 'none', time: false, opts: { training: true, time: 0 },
      sources: () => [me, paul],
      onEvent: (e, w, fm) => { const s = cur(); if (s && wait <= 0 && s.event?.(e, w)) next(fm); },
      onTick: (w, fm) => {
        if (wait > 0) { wait--; if (wait === 0) { if (n >= (cur()?.n ?? 1)) { at++; n = 0; box.classList.remove('ok'); } cur()?.init?.(w); draw(fm); } return; }
        const s = cur(); if (s?.tick?.(w)) next(fm);
        // the one-button scheme has no Snow Impact: that lesson is for people with more buttons
        else if (s && me.scheme === 'snowman' && s.text.en.includes('{IM}')) next(fm); if (w.opts.training) { if (at !== 5 && w.f[0].hp < w.defs[0].maxHp * 0.5 && w.f[0].state === 'idle') w.f[0].hp += 60; w.f[1].hp = w.defs[1].maxHp; }
      },
      // afterwards the main menu, where the trip north waits as the first entry (the shop of part 1 hands out its free bat on the first visit anyway)
      onEnd: () => { save.tutorial = true; persist(); award({ mode: 'tutorial' }); void app.go(() => menuScreen()); },
      onPause: (fm) => app.push(pauseScreen(fm, { quit: t(tr('Skip school', 'Schule schwänzen')), onQuit: () => { save.tutorial = true; persist(); void app.go(() => menuScreen()); }, defs })),
    });
    m.hud.extra.append(box); return m.screen;
  });
}
