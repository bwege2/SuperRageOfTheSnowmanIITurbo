// Replays on the screen: the buttons after a match, the shelf of replays, pasting a text, and the playback with the VAR.
import { audio } from '../audio/engine.ts';
import { pickOne, t, tr, type T } from '../game/lang.ts';
import { opponent } from '../game/opponents.ts';
import { pickDef, type Pick } from '../game/picks.ts';
import { favourite, Feed, fromText, ReplayError, shelf, shelve, unshelve, type Replay, type Shelved } from '../game/replay.ts';
import { hashWorld, NET_VERSION } from '../net/rollback.ts';
import type { World } from '../sim/types.ts';
import { app, type Screen } from './app.ts';
import { div, h, span, wait } from './dom.ts';
import { FightMode } from './fightMode.ts';
import type { SideInfo } from './hud.ts';
import { icon } from './icon.ts';
import { award } from './medals.ts';
import { touch } from './players.ts';
import { menuScreen } from './screens/menu.ts';
import { STAGES, versusMenu } from './screens/versus.ts';
import './m7.css';

const VAR: T[] = [
  tr('VAR check in progress. It has been in progress since the last ice age.', 'VAR-Check läuft. Er läuft seit der letzten Eiszeit.'),
  tr('The video referee is checking whether that snowball was offside. Nobody knows the rule.', 'Der Videoschiedsrichter prüft, ob der Schneeball im Abseits war. Die Regel kennt keiner.'),
  tr('The VAR has drawn the lines. The lines have melted.', 'Der VAR hat die Linien gezogen. Die Linien sind geschmolzen.'),
  tr('Every frame is checked twice. The decision will still be wrong.', 'Jedes Bild wird zweimal geprüft. Die Entscheidung wird trotzdem falsch.'),
  tr('The video referee watches on a phone in the car park. The screen is foggy.', 'Der Videoschiedsrichter guckt auf dem Handy auf dem Parkplatz. Das Display ist beschlagen.'),
  tr('VAR: we are looking at it from fourteen angles. All of them are snow.', 'VAR: Wir schauen es uns aus vierzehn Winkeln an. Alle zeigen Schnee.'),
];
const MODE: Record<Replay['mode'], T> = { sofa: tr('Sofa', 'Sofa'), cpu: tr('Computer', 'Computer'), online: tr('Online', 'Online') };
const hex = (n: number) => (n >>> 0).toString(16).toUpperCase().padStart(8, '0');
const stageName = (id: string): string => t(STAGES.find((s) => s[0] === id)?.[1] ?? tr('Somewhere', 'Irgendwo'));
const when = (at: number): string => { const d = new Date(at); return `${d.toLocaleDateString(t(tr('en-GB', 'de-DE')), { day: 'numeric', month: 'short' })} ${d.toLocaleTimeString(t(tr('en-GB', 'de-DE')), { hour: '2-digit', minute: '2-digit' })}`; };

// ------------------------------------------------------------------------------------------------ copying

/** the clipboard, or a box with the text selected when the browser does not allow it */
async function copy(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); app.toast('book', t(tr('COPIED', 'KOPIERT')), t(tr(`${text.length} characters of pure violence. Paste them anywhere.`, `${text.length} Zeichen reine Gewalt. Überall einfügen.`))); return; } catch { /* not allowed here */ }
  const box = h('textarea', { class: 'rp-text' }) as HTMLTextAreaElement; box.value = text; box.readOnly = true;
  const s: Screen = { el: div('scr modal', div('panel dialog rp-copy', h('h2', null, t(tr('COPY IT YOURSELF', 'SELBST KOPIEREN'))), h('p', null, t(tr('The browser does not let us. Select all and copy.', 'Der Browser lässt uns nicht. Alles markieren und kopieren.'))), box, div('row', h('button', { class: 'btn is-first', click: () => app.close(s) }, 'OK')))), back: () => app.close(s) };
  app.push(s); setTimeout(() => { box.focus(); box.select(); }, 50);
}

// ------------------------------------------------------------------------------------------------ after a match

/** Watch / Save / Copy as text below the score of a finished match. The match is on the shelf of the last ten already */
export function replayButtons(rec: Replay, o: { watch?: boolean } = {}): HTMLElement {
  let x: Shelved | null = null; const ready = shelve(rec).then((s) => (x = s)).catch(() => null);
  const save = h('button', { class: 'btn rp-save', click: () => void ready.then(() => {
    if (!x) { audio.sfx('ui_deny'); return; }
    const on = !x.fav; if (!favourite(x.id, on)) { audio.sfx('ui_deny'); app.toast('star', t(tr('THE SHELF IS FULL', 'DAS REGAL IST VOLL')), t(tr('Thirty saved replays. Delete one first.', 'Dreißig gespeicherte Replays. Erst eins löschen.'))); return; }
    x.fav = on; audio.sfx(on ? 'stamp' : 'ui_back'); if (on) award({ event: 'replay' }); draw();
  }) });
  const draw = () => save.replaceChildren(x?.fav ? t(tr('★ Saved', '★ Gespeichert')) : t(tr('Save replay', 'Replay speichern')));
  draw();
  return div('row rp-row',
    o.watch ? h('button', { class: 'btn', click: () => void watch(rec, 0) }, t(tr('Watch replay', 'Replay ansehen'))) : null,
    save, h('button', { class: 'btn', click: () => void ready.then(() => (x ? copy(x.text) : audio.sfx('ui_deny'))) }, t(tr('Copy as text', 'Als Text kopieren'))));
}

// ------------------------------------------------------------------------------------------------ the shelf

const ERRORS: Record<string, T> = {
  none: tr('That is not a replay. A replay starts with SROTS2R.', 'Das ist kein Replay. Ein Replay fängt mit SROTS2R an.'),
  format: tr('This replay is from a newer or older game. Update, or downgrade your expectations.', 'Dieses Replay ist aus einem neueren oder älteren Spiel. Aktualisieren, oder die Erwartungen senken.'),
  broken: tr('This replay is broken. Something got lost on the way, probably the end.', 'Dieses Replay ist kaputt. Unterwegs ist was verloren gegangen, vermutlich das Ende.'),
};
/** back to the shelf from anywhere: menu, versus, replays */
export async function toReplays(): Promise<void> { await app.go(() => menuScreen()); app.push(versusMenu()); app.push(replaysScreen()); }

export function replaysScreen(): Screen {
  const list = div('rp-list');
  const row = (x: Shelved) => h('button', { class: `rp-item${x.fav ? ' fav' : ''}`, click: () => actions(x) },
    span('rp-star', x.fav ? '★' : ''), span('rp-when', when(x.at)), h('b', { class: 'rp-who' }, `${x.names[0]} `, span('rp-vs', 'vs'), ` ${x.names[1]}`),
    span('rp-where', stageName(x.stage)), span('rp-score', `${x.score[0]} : ${x.score[1]}`), span('rp-mode', t(MODE[x.mode] ?? MODE.sofa)), x.sim !== NET_VERSION ? span('rp-old', t(tr('old', 'alt'))) : null);
  const draw = (focus?: string) => {
    const l = shelf(); list.replaceChildren(...(l.length ? l.map(row) : [div('rp-empty', t(tr('Nothing here yet. Every finished versus or online match lands here by itself. Go and hit somebody.', 'Noch nichts da. Jedes fertige Duell und jedes Online-Match landet von selbst hier. Geh jemanden hauen.')))]));
    const i = focus ? l.findIndex((x) => x.id === focus) : -1; app.focus.attach(s.el, i >= 0 ? (list.children[i] as HTMLElement) : null);
  };
  const actions = (x: Shelved) => {
    audio.sfx('ui_select');
    const b = (l: T | string, f: () => void, first = false) => h('button', { class: `btn${first ? ' is-first' : ''}`, click: () => { app.close(d); f(); } }, typeof l === 'string' ? l : t(l));
    const d: Screen = { el: div('scr modal', div('panel dialog rp-act', h('h2', null, `${x.names[0]} vs ${x.names[1]}`), h('p', null, `${stageName(x.stage)} · ${x.score[0]} : ${x.score[1]} · ${when(x.at)}`), div('rp-btns',
      b(tr('Watch', 'Ansehen'), () => void open(x.text), true),
      b(x.fav ? tr('Do not keep', 'Nicht mehr behalten') : tr('Save', 'Speichern'), () => { if (!favourite(x.id, !x.fav)) { audio.sfx('ui_deny'); app.toast('star', t(tr('THE SHELF IS FULL', 'DAS REGAL IST VOLL')), t(tr('Thirty saved replays. Delete one first.', 'Dreißig gespeicherte Replays. Erst eins löschen.'))); } else { audio.sfx(x.fav ? 'ui_back' : 'stamp'); if (!x.fav) award({ event: 'replay' }); } draw(x.id); }),
      b(tr('Copy as text', 'Als Text kopieren'), () => void copy(x.text)),
      b(tr('Delete', 'Löschen'), () => { unshelve(x.id); audio.sfx('melt'); draw(); }),
      b(tr('Back', 'Zurück'), () => {})))), back: () => app.close(d) };
    app.push(d);
  };
  const s: Screen = {
    el: div('scr sub replays', div('panel big rp-panel', h('h2', null, t(tr('REPLAYS', 'REPLAYS')), h('small', null, t(tr('The last ten matches stay by themselves, saved ones stay for good.', 'Die letzten zehn Matches bleiben von selbst, gespeicherte für immer.')))),
      h('button', { class: 'rp-item rp-paste is-first', click: () => app.push(pasteScreen()) }, h('i', { class: 'ic', html: icon('book') }), h('b', null, t(tr('Paste a replay', 'Replay einfügen'))), span('rp-where', t(tr('Somebody sent you a text that starts with SROTS2R', 'Jemand hat dir einen Text geschickt, der mit SROTS2R anfängt')))),
      list, div('row', h('button', { class: 'btn', click: () => back() }, t(tr('Back', 'Zurück')))))),
    back: () => back(), shown: () => draw(),
  };
  const back = () => { if (app.stack.length > 1) app.close(s); else void app.go(() => menuScreen()); };
  return s;
}
async function open(text: string): Promise<void> {
  try { await start(await fromText(text)); } catch (e) { audio.sfx('ui_deny'); app.ask(t(tr('NO REPLAY', 'KEIN REPLAY')), t(ERRORS[(e as ReplayError).message] ?? ERRORS.broken), [['OK', () => {}]]); }
}
/** a replay of another version shows another fight: say so first */
async function start(r: Replay): Promise<void> {
  if (r.sim === NET_VERSION) { await watch(r, 0); return; }
  app.ask(t(tr('ANOTHER VERSION', 'ANDERE VERSION')), t(tr('This replay was recorded with another version of the game. It will probably show a different fight. The VAR will notice.', 'Dieses Replay stammt aus einer anderen Version des Spiels. Es zeigt vermutlich einen anderen Kampf. Der VAR wird es merken.')), [[t(tr('Watch anyway', 'Trotzdem ansehen')), () => void watch(r, 0)], [t(tr('Back', 'Zurück')), () => {}]]);
}
function pasteScreen(): Screen {
  const box = h('textarea', { class: 'rp-text' }) as HTMLTextAreaElement; box.placeholder = 'SROTS2R1.…'; box.spellcheck = false;
  const hint = h('p', null, t(touch.on ? tr('Tap the box and paste.', 'Ins Feld tippen und einfügen.') : tr('Ctrl+V anywhere, or the button below.', 'Strg+V irgendwo, oder der Knopf unten.')));
  const paste = (e: ClipboardEvent) => { if (app.top !== s || document.activeElement === box) return; const x = e.clipboardData?.getData('text'); if (x) { box.value = x; e.preventDefault(); audio.sfx('ui_tick'); } };
  const go = () => { const v = box.value.trim(); if (!v) { audio.sfx('ui_deny'); return; } app.close(s); void open(v); };
  const s: Screen = {
    el: div('scr modal', div('panel dialog rp-copy', h('h2', null, t(tr('PASTE A REPLAY', 'REPLAY EINFÜGEN'))), hint, box, div('row',
      h('button', { class: 'btn is-first', click: () => void navigator.clipboard?.readText().then((x) => { box.value = x; audio.sfx('ui_tick'); go(); }, () => { audio.sfx('ui_deny'); hint.textContent = t(tr('The browser keeps the clipboard to itself. Paste into the box.', 'Der Browser behält die Zwischenablage für sich. Ins Feld einfügen.')); }) }, t(tr('From the clipboard', 'Aus der Zwischenablage'))),
      h('button', { class: 'btn', click: go }, t(tr('Watch', 'Ansehen'))), h('button', { class: 'btn', click: () => app.close(s) }, t(tr('Back', 'Zurück')))))),
    back: () => app.close(s), closed: () => removeEventListener('paste', paste),
  };
  addEventListener('paste', paste); return s;
}

// ------------------------------------------------------------------------------------------------ playback

const voice = (p: Pick) => (p.who === 'own' ? 'snowman' as const : opponent(p.who).voice);
const title = (p: Pick, name: string) => { if (p.who === 'own') return ''; const o = opponent(p.who); return t(o.name) === name ? t(o.title) : t(o.name); };
/** the VAR's verdict per round: null while it is still looking */
const verdicts = new WeakMap<Replay, (boolean | null)[]>();

/** plays round k of a replay and goes on with the next one */
export async function watch(r: Replay, k: number): Promise<void> {
  const R = r.rounds[k]; if (!R) return; const st = STAGES.find((s) => s[0] === r.stage) ?? STAGES[0];
  const done = verdicts.get(r) ?? []; verdicts.set(r, done); done[k] = null;
  const wins: [number, number] = [0, 0]; for (const x of r.rounds.slice(0, k)) { if (x.winner === 0 || x.winner === 1) wins[x.winner]++; else { wins[0]++; wins[1]++; } }
  let hash = 0;
  await app.go(async () => {
    const m = await FightMode.create({
      defs: [pickDef(r.picks[0], 'P1'), pickDef(r.picks[1], 'P2')], info: [0, 1].map((i) => ({ name: r.names[i], title: () => title(r.picks[i], r.names[i]), wins: wins[i] })) as [SideInfo, SideInfo], stage: st[0], music: st[2], voices: [voice(r.picks[0]), voice(r.picks[1])],
      intro: 'fixed', humans: [], watch: true, schemes: r.schemes, opts: R.opts, seed: R.seed, start: R.start, rounds: r.best, round: r.best > 1 ? k + 1 : 0,
      sources: () => [new Feed(R.a), new Feed(R.b)],
      onTick: (w: World) => { if (w.frame === R.n) { hash = hashWorld(w); done[k] = hash === R.hash; bar.classList.add(done[k] ? 'is-ok' : 'is-bad'); varLine.textContent = done[k] ? t(tr('VAR: checked. Every snowflake in the same place.', 'VAR: geprüft. Jede Schneeflocke am selben Platz.')) : t(tr('VAR: this is not the fight that was played!', 'VAR: Das ist nicht der Kampf, der gespielt wurde!')); } },
      onEnd: () => void (async () => { while (done[k] === null && app.mode === m) await wait(100); if (app.mode !== m) return; if (k + 1 < r.rounds.length) void watch(r, k + 1); else verdict(r, hash); })(),
      onPause: () => menu(),
    });
    const varLine = span('rp-var', t(pickOne(VAR))), speed = h('button', { class: 'rp-b', click: () => fast() }, '×2'), pause = h('button', { class: 'rp-b', click: () => hold() }, '❚❚');
    const bar = div('rp-bar', div('rp-tag', h('i'), 'REPLAY'), varLine, div('rp-ctl', pause, speed, h('button', { class: 'rp-b', click: () => void watch(r, k) }, '⟲'), h('button', { class: 'rp-b', click: () => menu() }, '☰')),
      div('rp-keys', t(tr('Space / A: pause · X: speed · Q / LB: round again · Esc / Start: menu', 'Leertaste / A: Pause · X: Tempo · Q / LB: Runde neu · Esc / Start: Menü'))));
    const hold = (v = !m.paused) => { m.pause(v); pause.textContent = v ? '▶' : '❚❚'; bar.classList.toggle('is-held', v); };
    const fast = () => { m.run.speed = m.run.speed > 1 ? 1 : 2; speed.textContent = m.run.speed > 1 ? '×1' : '×2'; bar.classList.toggle('is-fast', m.run.speed > 1); audio.sfx('ui_tick'); };
    const menu = () => { hold(true); app.push(replayPause(r, k, () => hold(false), fast, () => m.run.speed)); };
    m.hud.el.append(bar);
    const own = m.screen.nav!;
    m.screen.nav = (n) => {
      if (n === 'start' || n === 'back') { menu(); return true; }
      if (n === 'alt' || n === 'next') { fast(); return true; }
      if (n === 'prev') { void watch(r, k); return true; }
      if (n === 'ok') { if (m.started && m.w.phase !== 'fight' && !m.paused) return own(n); hold(); return true; }
      return true;
    };
    return m.screen;
  });
}

function replayPause(r: Replay, k: number, resume: () => void, fast: () => void, speed: () => number): Screen {
  const item = (label: string, f: () => void, first = false) => h('button', { class: `entry${first ? ' is-first' : ''}`, click: f }, h('span', null, label));
  const close = () => { app.close(s); resume(); };
  const sp = item(t(speed() > 1 ? tr('Normal speed', 'Normales Tempo') : tr('Double speed', 'Doppeltes Tempo')), () => { fast(); close(); });
  const s: Screen = {
    el: div('scr pause', div('pause-t', 'REPLAY', h('small', null, t(tr('The VAR is having a coffee. Take your time.', 'Der VAR holt sich einen Kaffee. Lass dir Zeit.')))), div('menu',
      item(t(tr('Continue', 'Weiter')), close, true), sp,
      item(t(tr('This round again', 'Diese Runde noch mal')), () => { app.close(s); void watch(r, k); }),
      r.rounds.length > 1 ? item(t(tr('From the first round', 'Ab der ersten Runde')), () => { app.close(s); void watch(r, 0); }) : null,
      item(t(tr('Back to the replays', 'Zurück zu den Replays')), () => { app.close(s); void toReplays(); }))),
    back: close, nav: (n) => { if (n === 'start') { close(); return true; } return false; },
  };
  return s;
}

/** the end of the last round: the VAR has decided */
function verdict(r: Replay, hash: number): void {
  const all = verdicts.get(r) ?? [], ok = all.length === r.rounds.length && all.every((x) => x === true), sc = [0, 0];
  for (const x of r.rounds) { if (x.winner === 0 || x.winner === 1) sc[x.winner]++; else { sc[0]++; sc[1]++; } }
  audio.sfx(ok ? 'whistle' : 'record_scratch');
  const s: Screen = {
    el: div('scr finish rp-end', h('h1', null, t(tr('VAR DECISION', 'VAR-ENTSCHEIDUNG'))), div(`rp-stamp ${ok ? 'ok' : 'bad'}`, ok ? t(tr('DECISION STANDS', 'ENTSCHEIDUNG BLEIBT')) : t(tr('TWO REALITIES', 'ZWEI WIRKLICHKEITEN'))),
      h('p', { class: 'obit' }, ok ? t(tr('Every tick played again, every snowflake in the same place. The result stands, the complaints stay.', 'Jeder Tick noch mal gespielt, jede Schneeflocke am selben Platz. Das Ergebnis bleibt, die Beschwerden auch.')) : t(tr('This replay shows a different fight than the one that was played. Probably another version of the game. The referee has gone home.', 'Dieses Replay zeigt einen anderen Kampf als den, der gespielt wurde. Vermutlich eine andere Version des Spiels. Der Schiedsrichter ist nach Hause gegangen.'))),
      div('score', `${sc[0]} : ${sc[1]}`), div('rp-sum', `${t(tr('checksum', 'Prüfsumme'))} ${hex(hash)}`),
      div('row', h('button', { class: 'btn big is-first', click: () => void watch(r, 0) }, t(tr('Watch again', 'Noch mal ansehen'))), h('button', { class: 'btn', click: () => void toReplays() }, t(tr('Replays', 'Replays'))), h('button', { class: 'btn', click: () => void app.go(() => menuScreen()) }, t(tr('Menu', 'Menü'))))),
    back: () => void toReplays(),
  };
  app.push(s);
}
