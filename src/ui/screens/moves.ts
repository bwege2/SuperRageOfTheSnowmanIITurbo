// Move list with inputs and frame data, read directly from the data the simulation uses.
import { t, tr, type T } from '../../game/lang.ts';
import { partName } from '../../game/catalog.ts';
import { SYSTEM } from '../../game/roster.ts';
import type { FighterDef, Move, Slot } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { div, h, rich, span } from '../dom.ts';
import type { Scheme } from '../../game/schemes.ts';
import { CRIT, CRIT_AVALANCHE, CRIT_BALL } from '../../sim/moves/critmass.ts';
/** every hit of the ball is worth a bit more than the one before, then the avalanche */
const critTotal = (): number => Array.from({ length: CRIT.hits }, (_, i) => CRIT_BALL.hit.dmg * (1 + CRIT.v * i)).reduce((a, b) => a + b, 0) + CRIT_AVALANCHE.dmg;
import { SCHEME_HOW, schemeLabel, schemeOf, schemeTag } from '../schemeUi.ts';
import { moveInfo } from '../moveInfo.ts';

/** how a slot is pressed; {F} towards the opponent, {B} away from him */
export const SLOT_INPUT: Partial<Record<Slot, string>> = {
  stL: '{LA}', crL: '{D} + {LA}', airL: '{U} {LA}', stH: '{RA}', crH: '{D} + {RA}', fwH: '{F} + {RA}', airH: '{U} {RA}', stB: '{BA}', crB: '{D} + {BA}', airB: '{U} {BA}',
  spN: '{SP}', spF: '{F} + {SP}', spD: '{D} + {SP}', spB: '{B} + {SP}', impact: '{IM}', throw: '{TH}', rage1: '{D} + {RG}', rage2: '{F} + {RG}', rage3: '{RG}', taunt: '{TAUNT}',
  'spN+': '{PA} + {SP}', 'spF+': '{PA} + {F} + {SP}', 'spD+': '{PA} + {D} + {SP}', 'spB+': '{PA} + {B} + {SP}',
};
/** the same for Schneemann, the one-button scheme: what it cannot press directly comes out of the auto combo */
function snowInput(slot: Slot): string {
  const hold = t(tr('hold', 'halten')), auto = `{LA} {LA} {LA} ${t(tr('(auto)', '(Auto)'))}`;
  const m: Partial<Record<Slot, string>> = {
    stL: '{LA}', airL: '{U} {LA}', stH: `{LA} ${hold}`, airH: `{U} {LA} ${hold}`, crL: auto, crH: auto, fwH: auto, stB: auto, crB: auto, airB: auto, spN: auto,
    spF: '{F} + {LA}', spD: '{D} + {LA}', spB: '{B} + {LA}', throw: '{PA} + {LA}', rage1: `{LA} ${t(tr('hold long', 'lange halten'))}`, rage2: `{LA} ${t(tr('hold long', 'lange halten'))}`, rage3: `{LA} ${t(tr('hold long', 'lange halten'))}`, taunt: '{TAUNT}',
  };
  return m[slot] ?? '–';
}
/** how a slot is pressed in a scheme */
export function slotInput(slot: Slot, sc: Scheme): string {
  if (sc === 'snowman') return snowInput(slot);
  // Modern: the quick arm is the auto button, the rest is where it was
  if (sc === 'modern' && slot === 'stL') return `{LA} ${t(tr('(mash: auto combo)', '(hämmern: Auto-Combo)'))}`;
  return SLOT_INPUT[slot] ?? '';
}
const ORDER: Slot[] = ['stL', 'crL', 'airL', 'stH', 'crH', 'fwH', 'airH', 'stB', 'crB', 'airB', 'spN', 'spF', 'spD', 'spB'];
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
export function moveRow(m: Move, slot: Slot, sc: Scheme = 'classic'): HTMLElement {
  const hit = m.hits[0], last = m.hits[m.hits.length - 1], crit = (m.proj ?? []).some(([, p]) => typeof p !== 'string' && p.id === CRIT_BALL.id);
  // Critical Mass grows with every hit and ends in the avalanche: count all of it
  const dmg = crit ? critTotal() : m.hits.reduce((s, x) => s + x.dmg, 0) + (m.grab?.dmg ?? 0) + (m.proj ?? []).reduce((s, [, p]) => s + (typeof p === 'string' ? 0 : p.hit.dmg * (p.hits ?? 1)), 0);
  const free = m.total - (last?.from ?? m.first) + 1, [hs, bl] = last?.adv ?? (last?.stun ? [last.stun[0] - free, last.stun[1] - free] : [0, 0]), level = hit?.level;
  return div('mv', div('mv-in', rich(slotInput(slot, sc))), div('mv-n', h('b', null, m.name), m.info ? h('small', null, moveInfo(m.info)) : null), span('mv-f', m.first && (m.hits.length || m.grab || m.proj) ? String(m.first) : '–'), span('mv-d', dmg ? String(Math.round(dmg)) : '–'),
    span(`mv-a ${last && !last.launch ? (hs > 0 ? 'good' : hs < 0 ? 'bad' : '') : ''}`, last ? (last.launch ? t(tr('launch', 'hebt')) : sign(hs)) : '–'), span(`mv-a ${bl < -4 ? 'bad' : bl >= 0 ? 'good' : ''}`, last ? sign(bl) : '–'), span(`mv-l ${level ?? ''}`, m.grab ? t(tr('throw', 'Wurf')) : level === 'low' ? t(tr('low', 'unten')) : level === 'over' ? t(tr('overhead', 'von oben')) : ''));
}
const head = () => div('mv head', div('mv-in', t(tr('Input', 'Eingabe'))), div('mv-n', t(tr('Attack', 'Angriff'))), span('mv-f', t(tr('Frames', 'Frames'))), span('mv-d', t(tr('Damage', 'Schaden'))), span('mv-a', t(tr('On hit', 'Treffer'))), span('mv-a', t(tr('Blocked', 'Geblockt'))), span('mv-l', ''));

const RULES: [string, T][] = [
  ['{B}', tr('Hold away from the enemy to block. Crouch-block ({D}) against low attacks, stand against attacks from above.', 'Vom Gegner weg halten: blocken. Im Ducken ({D}) gegen tiefe Angriffe, im Stehen gegen Angriffe von oben.')],
  ['{PA}', tr('Parry. Hold it. Press it just before the hit and time stops. Throws beat it.', 'Parade. Halten. Kurz vor dem Treffer gedrückt bleibt die Zeit stehen. Würfe schlagen sie.')],
  ['{IM}', tr('Snow Impact: swallows two hits, then slaps back. At the wall it even works on a guard. Answer with your own.', 'Schneewucht: schluckt zwei Treffer, dann schlägt sie zu. An der Wand sogar durch die Deckung. Antwort: selbst eine.')],
  ['{B} + {IM}', tr('While blocking: Melt Reversal. Get off me. Costs two bars.', 'Beim Blocken: Befreiungsschlag. Geh weg. Kostet zwei Balken.')],
  ['{PA} + {SP}', tr('Overdrive: every special has an expensive version.', 'Overdrive: Von jedem Spezial gibt es eine teure Version.')],
  ['{DASH}', tr('Dash (or tap a direction twice). Through your own snow: mass comes back. After a normal hit: Powder Rush, costs two bars.', 'Dash (oder Richtung doppelt tippen). Durch eigenen Schnee: Masse kommt zurück. Nach einem normalen Treffer: Pulverrausch, kostet zwei Balken.')],
  ['{TH}', tr('Throw. Goes through every guard. Press it at the same time to escape.', 'Wurf. Geht durch jede Deckung. Im selben Moment drücken, um zu entkommen.')],
  ['{B} + {SP}', tr('Snowball, made of your own body. Hold to make a big one. After everything that flies (and the boxing glove) you need about two seconds to make the next one: watch the small snowball next to the Frost gauge. Overdrive does not wait.', 'Schneeball aus eigener Produktion. Gedrückt halten für einen großen. Nach allem, was fliegt (und dem Boxhandschuh), dauert der nächste etwa zwei Sekunden: Das zeigt der kleine Schneeball neben der Frostleiste. Overdrive wartet nicht.')],
  ['{D} + {RG}', tr('Snowball Effect, costs one Rage level: you become the problem.', 'Schneeballeffekt, kostet eine Wutstufe: Du wirst zum Problem.')],
  ['{F} + {RG}', tr('Critical Mass, costs two Rage levels: a snowball rolls him up, grows with every hit and ends as an avalanche. Hit him while he is inside and it grows faster.', 'Kritische Masse, kostet zwei Wutstufen: Ein Schneeball rollt ihn ein, wächst mit jedem Treffer und endet als Lawine. Schlag zu, solange er drinsteckt, dann wächst er schneller.')],
  ['{RG}', tr('Rage is full: the finisher of your right arm. Film it. With two levels: Critical Mass.', 'Wut ist voll: der Finisher deines rechten Arms. Mitfilmen. Mit zwei Stufen: Kritische Masse.')],
  ['{TAUNT}', tr('Taunt. Gives Rage. Costs friends.', 'Verspotten. Bringt Wut. Kostet Freunde.')],
];
const COMBOS: [string, T][] = [
  ['{LA} {LA} {BA} {RA} {F}{SP}', tr('The bread and butter. Works with everything.', 'Das Butterbrot. Klappt mit allem.')],
  ['{D}{RA}  {U}  {LA} {LA} {BA} {RA}', tr('Launch, hold up, beat him in the air, spike him.', 'Hochschlagen, oben halten, in der Luft verprügeln, runterschmettern.')],
  ['{RA} {DASH} {BA} {RA} {F}{SP}', tr('Powder Rush: costs two bars, hurts like three.', 'Pulverrausch: kostet zwei Balken, tut weh wie drei.')],
  ['… {F}{SP} {RG}', tr('Any special into the finisher when Rage is full.', 'Aus jedem Spezial in den Finisher, wenn die Wut voll ist.')],
];

/** the basics of the two other schemes */
const MODERN: [string, T][] = [
  ['{LA} {LA} {LA} {LA}', tr('Auto combo: mash the quick arm. Every hit climbs one rung (quick, lower body, heavy) and the last one ends in the special that hurts most. Down at the start begins low.', 'Auto-Combo: den schnellen Arm hämmern. Jeder Treffer steigt eine Stufe (schnell, Unterteil, schwer), am Ende kommt der Spezialangriff, der am meisten wehtut. Unten am Anfang beginnt tief.')],
  ['{RA}  {SP}', tr('The heavy arm and the specials are where they always were. Mash the quick arm after them and the combo goes on.', 'Schwerer Arm und Spezialangriffe sind, wo sie immer waren. Danach den schnellen Arm hämmern, und die Combo geht weiter.')],
];
const SNOW: [string, T][] = [
  ['{LA}', tr('Tap: the quick arm. Keep tapping and the combo makes itself, special at the end included.', 'Tippen: der schnelle Arm. Weitertippen, und die Combo macht sich von selbst, Spezialangriff am Ende inklusive.')],
  ['{LA} …', tr('Hold: the heavy arm. Hold longer with Rage: the Rage move.', 'Halten: der schwere Arm. Länger halten mit Wut: der Wutangriff.')],
  ['{F} {D} {B} + {LA}', tr('With a direction: the special of that direction.', 'Mit Richtung: der Spezialangriff dieser Richtung.')],
  ['{B}', tr('Hold away from the enemy to block.', 'Vom Gegner weg halten: blocken.')],
  ['{PA}', tr('Parry, hold it. Together with {LA}: a throw.', 'Parade, halten. Zusammen mit {LA}: ein Wurf.')],
  ['{U}  {R}{R}', tr('Jump, and dash with a double tap. Through your own snow: mass comes back.', 'Springen, und Dash mit doppeltem Tippen. Durch eigenen Schnee: Masse kommt zurück.')],
];

const SNOW_COMBOS: [string, T][] = [
  ['{LA} {LA} {LA} {LA}', tr('Tap, tap, tap, tap. That is the whole secret. Do not tell the Classic players.', 'Tipp, tipp, tipp, tipp. Das ist das ganze Geheimnis. Nicht den Klassisch-Spielern erzählen.')],
  ['{LA} … {F}+{LA}', tr('Hold for the heavy arm, then forward and tap for the special.', 'Halten für den schweren Arm, dann vorwärts und tippen für den Spezialangriff.')],
];
export function moveScreen(d: FighterDef, o: { tab?: number; scheme?: Scheme } = {}): Screen {
  const sc = o.scheme ?? schemeOf(0);
  let tab = o.tab ?? 0; const body = div('mv-body'), tabs = [t(tr('Basics', 'Grundlagen')), t(tr('Arms', 'Arme')), t(tr('Specials', 'Spezial')), 'Combos'].map((n, i) => h('button', { class: 'tab', click: () => show(i) }, n));
  const draw = (slots: Slot[]) => div('mv-list', head(), ...slots.flatMap((s) => (d.moves[s] && !(sc === 'snowman' && s.endsWith('+')) && !(sc === 'snowman' && s === 'impact') ? [moveRow(d.moves[s]!, s, sc)] : [])));
  const L = d.loadout, sys = d.kit ? SYSTEM[d.kit] : undefined;
  // a roster character throws no snowball and has no arm finisher: those two lines are about the snowman
  const rules0 = d.kit ? RULES.filter(([k]) => k !== '{B} + {SP}' && k !== '{RG}') : RULES, rules = sc === 'snowman' ? SNOW : sc === 'modern' ? [...MODERN, ...rules0] : rules0;
  const banner = sc === 'classic' ? null : div('rule mv-scheme', div('mv-in', schemeTag(sc), ' ', schemeLabel(sc)), h('p', null, t(SCHEME_HOW[sc])));
  const show = (i: number) => {
    tab = (i + tabs.length) % tabs.length; tabs.forEach((b, k) => b.classList.toggle('on', k === tab));
    // Q/E and the arrows switch tabs without moving the focus: it follows, or the first tab stays lit next to the chosen one
    if (app.focus.cur && tabs.includes(app.focus.cur)) app.focus.set(tabs[tab], true);
    body.replaceChildren(tab === 0 ? div('mv-list rules', banner, ...(sys ? [div('rule kit-sys', div('mv-in', t(sys.name)), h('p', null, rich(t(sys.text))))] : []), ...rules.map(([k, x]) => div('rule', div('mv-in', rich(k)), h('p', null, rich(t(x)))))) : tab === 1 ? draw(ORDER.slice(0, 10)) : tab === 2 ? div('mv-specials', sys ? div('mv-sys', h('b', null, t(sys.name)), ' ', rich(t(sys.text))) : null, draw([...ORDER.slice(10), ...(d.kit ? (['spN+', 'spF+', 'spD+', 'spB+'] as Slot[]) : []), 'rage1', 'rage2', 'rage3', 'impact', 'throw'])) : div('mv-list rules', ...(sc === 'classic' ? COMBOS : sc === 'modern' ? [MODERN[0], ...COMBOS] : SNOW_COMBOS).map(([k, x]) => div('rule wide', div('mv-in', rich(k)), h('p', null, t(x))))));
  };
  show(tab);
  const s: Screen = { el: div('scr moves', div('panel big', div('tabs', ...tabs), d.boss || d.kit ? null : div('mv-parts', `${t(partName('arm', L.armL))} · ${t(partName('arm', L.armR))} · ${t(partName('head', L.head))} · ${t(partName('base', L.base))} · ${t(partName('back', L.back))}`), body)), back: () => app.close(s), nav: (n) => { if (n === 'prev' || n === 'left') { show(tab - 1); return true; } if (n === 'next' || n === 'right') { show(tab + 1); return true; } if (n === 'up' || n === 'down') { body.scrollBy({ top: (n === 'down' ? 1 : -1) * body.clientHeight * 0.3, behavior: 'smooth' }); return true; } return false; } };
  return s;
}
