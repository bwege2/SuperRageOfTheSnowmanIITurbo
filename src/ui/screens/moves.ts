// Move list with inputs and frame data, read directly from the data the simulation uses.
import { t, tr, type T } from '../../game/lang.ts';
import { partName } from '../../game/catalog.ts';
import { SYSTEM } from '../../game/roster.ts';
import type { FighterDef, Move, Slot } from '../../sim/types.ts';
import { app, type Screen } from '../app.ts';
import { div, h, rich, span } from '../dom.ts';

/** how a slot is pressed; {F} towards the opponent, {B} away from him */
export const SLOT_INPUT: Partial<Record<Slot, string>> = {
  stL: '{LA}', crL: '{D} + {LA}', airL: '{U} {LA}', stH: '{RA}', crH: '{D} + {RA}', fwH: '{F} + {RA}', airH: '{U} {RA}', stB: '{BA}', crB: '{D} + {BA}', airB: '{U} {BA}',
  spN: '{SP}', spF: '{F} + {SP}', spD: '{D} + {SP}', spB: '{B} + {SP}', impact: '{IM}', throw: '{TH}', rage1: '{D} + {RG}', rage3: '{RG}', taunt: '{TAUNT}',
  'spN+': '{PA} + {SP}', 'spF+': '{PA} + {F} + {SP}', 'spD+': '{PA} + {D} + {SP}', 'spB+': '{PA} + {B} + {SP}',
};
const ORDER: Slot[] = ['stL', 'crL', 'airL', 'stH', 'crH', 'fwH', 'airH', 'stB', 'crB', 'airB', 'spN', 'spF', 'spD', 'spB'];
const sign = (n: number) => (n > 0 ? `+${n}` : String(n));
export function moveRow(m: Move, slot: Slot): HTMLElement {
  const hit = m.hits[0], last = m.hits[m.hits.length - 1], dmg = m.hits.reduce((s, x) => s + x.dmg, 0) + (m.grab?.dmg ?? 0) + (m.proj ?? []).reduce((s, [, p]) => s + (typeof p === 'string' ? 0 : p.hit.dmg * (p.hits ?? 1)), 0);
  const free = m.total - (last?.from ?? m.first) + 1, [hs, bl] = last?.adv ?? (last?.stun ? [last.stun[0] - free, last.stun[1] - free] : [0, 0]), level = hit?.level;
  return div('mv', div('mv-in', rich(SLOT_INPUT[slot] ?? '')), div('mv-n', h('b', null, m.name), m.info ? h('small', null, m.info) : null), span('mv-f', m.first && (m.hits.length || m.grab || m.proj) ? String(m.first) : '–'), span('mv-d', dmg ? String(Math.round(dmg)) : '–'),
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
  ['{RG}', tr('Rage is full: the finisher of your right arm. Film it.', 'Wut ist voll: der Finisher deines rechten Arms. Mitfilmen.')],
  ['{TAUNT}', tr('Taunt. Gives Rage. Costs friends.', 'Verspotten. Bringt Wut. Kostet Freunde.')],
];
const COMBOS: [string, T][] = [
  ['{LA} {LA} {BA} {RA} {F}{SP}', tr('The bread and butter. Works with everything.', 'Das Butterbrot. Klappt mit allem.')],
  ['{D}{RA}  {U}  {LA} {LA} {BA} {RA}', tr('Launch, hold up, beat him in the air, spike him.', 'Hochschlagen, oben halten, in der Luft verprügeln, runterschmettern.')],
  ['{RA} {DASH} {BA} {RA} {F}{SP}', tr('Powder Rush: costs two bars, hurts like three.', 'Pulverrausch: kostet zwei Balken, tut weh wie drei.')],
  ['… {F}{SP} {RG}', tr('Any special into the finisher when Rage is full.', 'Aus jedem Spezial in den Finisher, wenn die Wut voll ist.')],
];

export function moveScreen(d: FighterDef, o: { tab?: number } = {}): Screen {
  let tab = o.tab ?? 0; const body = div('mv-body'), tabs = [t(tr('Basics', 'Grundlagen')), t(tr('Arms', 'Arme')), t(tr('Specials', 'Spezial')), 'Combos'].map((n, i) => h('button', { class: 'tab', click: () => show(i) }, n));
  const draw = (slots: Slot[]) => div('mv-list', head(), ...slots.flatMap((s) => (d.moves[s] ? [moveRow(d.moves[s]!, s)] : [])));
  const L = d.loadout, sys = d.kit ? SYSTEM[d.kit] : undefined;
  // a roster character throws no snowball and has no arm finisher: those two lines are about the snowman
  const rules = d.kit ? RULES.filter(([k]) => k !== '{B} + {SP}' && k !== '{RG}') : RULES;
  const show = (i: number) => {
    tab = (i + tabs.length) % tabs.length; tabs.forEach((b, k) => b.classList.toggle('on', k === tab));
    body.replaceChildren(tab === 0 ? div('mv-list rules', ...(sys ? [div('rule kit-sys', div('mv-in', t(sys.name)), h('p', null, rich(t(sys.text))))] : []), ...rules.map(([k, x]) => div('rule', div('mv-in', rich(k)), h('p', null, rich(t(x)))))) : tab === 1 ? draw(ORDER.slice(0, 10)) : tab === 2 ? div('mv-specials', sys ? div('mv-sys', h('b', null, t(sys.name)), ' ', rich(t(sys.text))) : null, draw([...ORDER.slice(10), ...(d.kit ? (['spN+', 'spF+', 'spD+', 'spB+'] as Slot[]) : []), 'rage1', 'rage3', 'impact', 'throw'])) : div('mv-list rules', ...COMBOS.map(([k, x]) => div('rule wide', div('mv-in', rich(k)), h('p', null, t(x))))));
  };
  show(tab);
  const s: Screen = { el: div('scr moves', div('panel big', div('tabs', ...tabs), d.boss || d.kit ? null : div('mv-parts', `${t(partName('arm', L.armL))} · ${t(partName('arm', L.armR))} · ${t(partName('head', L.head))} · ${t(partName('base', L.base))} · ${t(partName('back', L.back))}`), body)), back: () => app.close(s), nav: (n) => { if (n === 'prev' || n === 'left') { show(tab - 1); return true; } if (n === 'next' || n === 'right') { show(tab + 1); return true; } if (n === 'up' || n === 'down') { body.scrollBy({ top: (n === 'down' ? 1 : -1) * body.clientHeight * 0.3, behavior: 'smooth' }); return true; } return false; } };
  return s;
}
