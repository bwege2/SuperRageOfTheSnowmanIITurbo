import { audio } from '../../audio/engine.ts';
import { ACTIONS, input, keyName, keys2Default, PAD, PAD_NAMES, PRESETS, type Action, type KeyMap } from '../../game/input.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { persist, reset, save, type Settings } from '../../game/save.ts';
import type { Btn } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span, type Child } from '../dom.ts';
import { DIFFICULTY, level } from '../level.ts';
import { award } from '../medals.ts';
import { SCHEMES, type Scheme } from '../../game/schemes.ts';
import { SCHEME_HOW, SCHEME_JOKE, schemeLabel, schemeTag } from '../schemeUi.ts';

export function row(label: Child, value: () => Child, adjust: (d: 1 | -1) => void, hint?: string): HTMLElement {
  const v = div('val'), draw = () => v.replaceChildren(...[value()].flat().filter(Boolean).map((x) => (x instanceof Node ? x : String(x))) as (Node | string)[]); draw();
  return h('div', { class: 'opt', adjust: (d) => { adjust(d); draw(); }, click: () => { adjust(1); draw(); audio.sfx('ui_tick'); } }, span('opt-l', label, hint ? h('small', null, hint) : null), v);
}
export const pickRow = <X>(label: Child, list: [X, Child][], get: () => X, set: (v: X) => void, hint?: string): HTMLElement => {
  const at = () => Math.max(0, list.findIndex(([v]) => v === get()));
  return row(label, () => [span('arr', '◀'), h('b', null, list[at()][1]), span('arr', '▶')], (d) => set(list[(at() + d + list.length) % list.length][0]), hint);
};
const slider = (label: T, k: 'master' | 'music' | 'sfx' | 'voice' | 'shake', max = 1): HTMLElement =>
  row(t(label), () => { const v = save.settings[k]; return [div('slider', h('i', { style: `transform:scaleX(${v / max})` })), h('b', null, `${Math.round(v * 100)} %`)]; }, (d) => { const s = save.settings; s[k] = Math.round(Math.min(max, Math.max(0, s[k] + d * 0.1)) * 10) / 10; changed(); });
const changed = () => { persist(); app.settings(); };

export function optionsScreen(onLang?: () => void): Screen {
  const S = save.settings, onOff: [boolean, string][] = [[true, t(tr('On', 'An'))], [false, t(tr('Off', 'Aus'))]];
  const set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => { save.settings[k] = v; changed(); };
  const build = (): HTMLElement => div('panel big', h('h2', null, t(tr('OPTIONS', 'OPTIONEN'))), div('opts',
    pickRow<'en' | 'de'>(t(tr('Language', 'Sprache')), [['en', 'English'], ['de', 'Deutsch']], () => S.lang, (v) => { S.lang = v; changed(); const i = [...s.el.querySelectorAll('.f')].indexOf(app.focus.cur!); s.el.replaceChildren(build()); app.focus.attach(s.el, [...s.el.querySelectorAll<HTMLElement>('.f')][i]); onLang?.(); }),
    pickRow(t(tr('Difficulty', 'Schwierigkeit')), DIFFICULTY.map((x, i): [0 | 1 | 2, Child] => [i as 0 | 1 | 2, level(i, 3, x)]), () => S.difficulty, set('difficulty') as (v: 0 | 1 | 2) => void, t(tr('Harder opponents pay more coal.', 'Härtere Gegner zahlen mehr Kohle.'))),
    pickRow(t(tr('Hints', 'Hinweise')), onOff, () => S.hints !== false, set('hints') as (v: boolean) => void, t(tr('What is new in part 2, explained once, the first time it happens.', 'Was in Teil 2 neu ist, einmal erklärt, wenn es zum ersten Mal passiert.'))),
    h('button', { class: 'opt link', click: () => app.push(controlsScreen()) }, span('opt-l', t(tr('Controls', 'Steuerung'))), div('val', '▶')),
    slider(tr('Overall volume', 'Gesamtlautstärke'), 'master'), slider(tr('Music', 'Musik'), 'music'), slider(tr('Violence (sounds)', 'Gewalt (Geräusche)'), 'sfx'), audio.speaks && slider(tr('Voices', 'Stimmen'), 'voice'),
    pickRow(t(tr('Picture quality', 'Bildqualität')), [['auto', t(tr('Automatic', 'Automatisch'))], ['high', t(tr('High', 'Hoch'))], ['medium', t(tr('Medium', 'Mittel'))], ['low', t(tr('Potato', 'Kartoffel'))]], () => S.quality, set('quality') as (v: 'auto' | 'low' | 'medium' | 'high') => void),
    slider(tr('Screen shake', 'Bildwackeln'), 'shake'), pickRow(t(tr('Flashes', 'Lichtblitze')), onOff, () => S.flashes, set('flashes') as (v: boolean) => void, t(tr('Off if you are sensitive to flashing pictures.', 'Aus, wenn du auf Blitzlicht empfindlich reagierst.'))),
    pickRow(t(tr('Gamepad vibration', 'Gamepad-Vibration')), onOff, () => S.rumble, (v) => { set('rumble')(v); if (v) input.rumble(0.8, 0.8, 220); }, t(tr('Shivering is part of the job.', 'Zittern gehört zum Beruf.'))),
    pickRow(t(tr('Show mass in kilograms', 'Masse in Kilogramm anzeigen')), onOff, () => S.kg, set('kg') as (v: boolean) => void),
    pickRow('Remastered', onOff, () => S.remastered, (v: boolean) => { set('remastered')(v); if (v) award({ event: 'remaster' }); }, t(tr('Changes nothing. Tested very thoroughly.', 'Ändert nichts. Sehr gründlich getestet.'))),
    h('button', { class: 'opt link', click: () => { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}); } }, span('opt-l', t(tr('Full screen', 'Vollbild'))), div('val', '⛶')),
    h('button', { class: 'opt link danger', click: () => app.ask(t(tr('Delete progress?', 'Fortschritt löschen?')), t(tr('All coal, all parts, all memories.', 'Alle Kohle, alle Teile, alle Erinnerungen.')), [[t(tr('No', 'Nein')), () => {}], [t(tr('Yes, I want pain', 'Ja, ich will leiden')), () => { reset(); location.reload(); }]]) }, span('opt-l', t(tr('Delete progress', 'Fortschritt löschen'))), div('val', '✕'))));
  const s: Screen = { el: div('scr options'), back: () => app.close(s) }; s.el.append(build());
  return s;
}

export const ACTION_NAME: Record<Action, T> = {
  L: tr('Left', 'Links'), R: tr('Right', 'Rechts'), U: tr('Jump', 'Springen'), D: tr('Crouch', 'Ducken'), LA: tr('Left arm (quick)', 'Linker Arm (schnell)'), RA: tr('Right arm (heavy)', 'Rechter Arm (schwer)'), BA: tr('Lower body', 'Unterteil'), SP: tr('Special', 'Spezial'),
  TH: tr('Throw', 'Werfen'), IM: tr('Snow Impact', 'Schneewucht'), PA: tr('Parry (hold)', 'Parade (halten)'), RG: tr('Rage', 'Wut'), DASH: tr('Dash', 'Dash'), TAUNT: tr('Taunt', 'Verspotten'),
};
export function controlsScreen(): Screen {
  let waiting: (() => void) | null = null;
  const S = save.settings;
  const cell = (k: 'keys1' | 'keys2', a: Action): HTMLElement => {
    const b = h('button', { class: 'bind', click: () => listen(b, (code) => { const m = S[k]; for (const x of ACTIONS) if (x !== a) m[x] = m[x].filter((c) => c !== code); m[a] = [code]; if (k === 'keys1') S.layout = 'custom'; persist(); redraw(); }) }, S[k][a].map(keyName).join(' · ') || '–'); return b;
  };
  const pad = (a: Action): HTMLElement => { if (!(a in S.pad)) return span('bind fix', t(tr('stick', 'Stick'))); const b = h('button', { class: 'bind', click: () => listenPad(b, (i) => { const m = S.pad; for (const x in m) if (x !== a) m[x as Btn] = m[x as Btn].filter((c) => c !== i); m[a as Btn] = [i]; persist(); redraw(); }) }, S.pad[a as Btn].map((i) => PAD_NAMES[i] ?? `#${i}`).join(' / ') || '–'); return b; };
  const ask = (b: HTMLElement) => { b.textContent = t(tr('press…', 'drücken …')); b.classList.add('listen'); app.busy = true; };
  const stop = () => { waiting?.(); waiting = null; setTimeout(() => { app.busy = false; }, 60); };
  const listen = (b: HTMLElement, f: (code: string) => void) => { ask(b); setTimeout(() => { const off = input.onKey((code) => { off(); stop(); if (code === 'Escape') redraw(); else f(code); }); waiting = off; }, 80); };
  const listenPad = (b: HTMLElement, f: (i: number) => void) => {
    ask(b); let ready = false; const off = input.onKey(() => { clearInterval(id); off(); stop(); redraw(); });
    const id = setInterval(() => { const p = input.pads(), i = p.flatMap((x) => x.buttons.map((q, k) => (q.pressed && (k < 12) ? k : -1))).find((k) => k >= 0) ?? -1; if (i < 0) { ready = true; return; } if (ready) { clearInterval(id); off(); stop(); f(i); } }, 16); waiting = () => clearInterval(id);
  };
  const preset = (n: 'wasd' | 'arrows') => { S.keys1 = structuredClone(PRESETS[n]) as KeyMap; S.layout = n; persist(); redraw(); audio.sfx('ui_select'); };
  // player 2: the laptop keys, the number pad, or both at once (the default)
  const preset2 = (n: 'laptop' | 'numpad') => { S.keys2 = structuredClone(PRESETS[n]); persist(); redraw(); audio.sfx('ui_select'); };
  const has2 = (n: 'laptop' | 'numpad') => ACTIONS.every((a) => PRESETS[n][a].every((c) => S.keys2[a].includes(c)));
  // the three schemes, per player, and the buttons on the screen
  const scheme = (p: 0 | 1) => pickRow(span('', t(p ? tr('Player 2', 'Spieler 2') : tr('Player 1', 'Spieler 1'))), SCHEMES.map((x): [Scheme, Child] => [x, [schemeTag(x), ' ', schemeLabel(x)]]), () => S.schemes[p], (v) => { S.schemes = (p ? [S.schemes[0], v] : [v, S.schemes[1]]) as [Scheme, Scheme]; persist(); redraw(); }, t(SCHEME_HOW[S.schemes[p]]));
  const touchRows = () => [
    pickRow<'auto' | 'on' | 'off'>(t(tr('Buttons on the screen', 'Tasten auf dem Bildschirm')), [['auto', t(tr('On touch screens', 'Bei Touchscreens'))], ['on', t(tr('Always', 'Immer'))], ['off', t(tr('Never', 'Nie'))]], () => S.touch, (v) => { S.touch = v; persist(); app.settings(); }, t(tr('For phones, tablets and people who hit their monitor anyway.', 'Für Handys, Tablets und Leute, die ihren Monitor sowieso schlagen.'))),
    pickRow<'modern' | 'snowman'>(t(tr('Layout of the screen buttons', 'Belegung der Bildschirmtasten')), [['snowman', [schemeTag('snowman'), ' ', schemeLabel('snowman')]], ['modern', [schemeTag('modern'), ' ', schemeLabel('modern')]]], () => S.touchScheme, (v) => { S.touchScheme = v; persist(); redraw(); }, t(SCHEME_HOW[S.touchScheme])),
  ];
  const build = () => div('panel big', h('h2', null, t(tr('CONTROLS', 'STEUERUNG'))), div('opts scheme-opts', scheme(0), scheme(1), ...touchRows()), div('scheme-jokes', ...SCHEMES.map((x) => span('j', schemeTag(x), t(SCHEME_JOKE[x])))), div('row', h('button', { class: `btn small${S.layout === 'wasd' ? ' on' : ''}`, click: () => preset('wasd') }, 'WASD + JKL'), h('button', { class: `btn small${S.layout === 'arrows' ? ' on' : ''}`, click: () => preset('arrows') }, t(tr('Arrow keys + ASD', 'Pfeiltasten + ASD'))), h('button', { class: `btn small${has2('laptop') ? ' on' : ''}`, click: () => preset2('laptop') }, t(tr('P2: arrows + , . /', 'P2: Pfeile + , . -'))), h('button', { class: `btn small${has2('numpad') ? ' on' : ''}`, click: () => preset2('numpad') }, t(tr('P2: number pad', 'P2: Ziffernblock'))),
      h('button', { class: 'btn small', click: () => { S.keys2 = keys2Default(); S.pad = structuredClone(PAD); persist(); redraw(); } }, t(tr('Reset player 2 and pad', 'Spieler 2 und Pad zurücksetzen')))),
    div('binds', div('bind-r head', span('', ''), span('', t(tr('Player 1', 'Spieler 1'))), span('', t(tr('Player 2', 'Spieler 2'))), span('', 'Gamepad')), ...ACTIONS.map((a) => div('bind-r', span('', t(ACTION_NAME[a])), cell('keys1', a), cell('keys2', a), pad(a)))));
  const redraw = () => { const i = [...s.el.querySelectorAll('.f')].indexOf(app.focus.cur!); s.el.replaceChildren(build()); app.focus.attach(s.el, [...s.el.querySelectorAll<HTMLElement>('.f')][Math.max(0, i)]); };
  const s: Screen = { el: div('scr controls'), back: () => app.close(s), closed: () => { if (waiting) stop(); } }; s.el.append(build());
  return s;
}
