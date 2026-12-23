// The screens of the trip north around the map: who travels, the event cards, the rival dialogue before a boss,
// the win quote after a victory, the continue countdown, spring, and the ending of each character.
import { audio } from '../../audio/engine.ts';
import { pickOne, t, tr, type T } from '../../game/lang.ts';
import { opponent } from '../../game/opponents.ts';
import { perkOf } from '../../game/perks.ts';
import { KIND, PLAYS, portraitUrl, unlocked } from '../../game/roster.ts';
import { persist, save } from '../../game/save.ts';
import { affordable, BUDGET, choices, choose, settle, co2Paper, CONTINUE_DAYS, daysLeft, DAY_BONUS, PLACES, type Choice, type EventId, type Outcome, type Trip } from '../../game/trip.ts';
import { dialogue, ENDINGS, SPRING, TRAVELLERS, WIN_QUOTES } from '../../game/tripTexts.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span, type Child } from '../dom.ts';
import { icon } from '../icon.ts';
import { award, type awardHeld } from '../medals.ts';
import { touch } from '../players.ts';
import { dateOf } from './map.ts';
import { endingArt, endingColour, EVENT_ART, STOP_ART } from './tripArt.ts';
import { tip2 } from '../tips.ts';
import '../trip.css';

const INK = '#15161c';
export const whoName = (who: string): string => (who === 'own' ? t(tr('Your snowman', 'Dein Schneemann')) : t(opponent(who).name));
const nameOf = (who: string): string => (who === 'own' ? t(tr('YOU', 'DU')) : t(opponent(who).name));
const put = (e: HTMLElement, ...c: Child[]) => e.replaceChildren(...Array.from(div('', ...c).childNodes));
/** words drawn into pictures: {English|Deutsch} */
const loc = (svg: string): string => svg.replace(/\{([^|}]*)\|([^}]*)\}/g, (_m, en: string, de: string) => t(tr(en, de)));

// ------------------------------------------------------------------------------------------------ the menu entry
export function tripEntry(tag: HTMLElement, start: () => void, resume: () => void): HTMLElement {
  const tp = save.trip;
  const sub = tp ? `${t(tr('Under way', 'Unterwegs'))}: ${dateOf(tp.day)} · ${t(PLACES[tp.places[tp.place]].name)}` : save.endings.length ? t(tr(`Endings seen: ${save.endings.length}/${TRAVELLERS.length}`, `Enden gesehen: ${save.endings.length}/${TRAVELLERS.length}`)) : t(tr('Thirty days to the Easter bonfire', 'Dreißig Tage bis zum Osterfeuer'));
  const ask = () => app.ask(t(tr('THE TRIP NORTH', 'DIE REISE NACH NORDEN')), sub, [
    [t(tr('Continue the trip', 'Weiterreisen')), resume],
    [t(tr('New trip', 'Neue Reise')), () => { tp!.done = 'quit'; settle(save, tp!); persist(); start(); }],
    [t(tr('Back', 'Zurück')), () => {}],
  ]);
  return h('button', { class: 'entry trip-entry is-first', click: () => { audio.sfx('ui_select'); if (tp) ask(); else start(); } }, h('i', { class: 'ic', html: icon('star') }),
    h('span', null, t(tr('THE TRIP NORTH', 'DIE REISE NACH NORDEN'))), h('small', null, sub, tag), span('trip-badge', tp ? t(tr('SAVED', 'GESPEICHERT')) : t(tr('NEW', 'NEU'))));
}

// ------------------------------------------------------------------------------------------------ who travels
export function travellerScreen(go: (who: string) => void, back: () => void, head?: [T, T]): Screen {
  const card = div('tpk-card');
  const show = (id: string) => {
    const open = unlocked(id, save.beaten), o = id === 'own' ? null : opponent(id);
    put(card, span('tpk-kind', open ? t(KIND[id] ?? tr('Snowman', 'Schneemann')) : '???'), h('b', null, open ? whoName(id) : '???'),
      div('tpk-title', open ? (o ? t(o.title) : t(tr('Your parts, your fault', 'Deine Teile, deine Schuld'))) : t(tr('Not yet', 'Noch nicht'))),
      div('tpk-line', open ? t((o && PLAYS[id]) ?? tr('Ten weapons, five heads, six bottoms. Everything you bought in the shop comes along.', 'Zehn Waffen, fünf Köpfe, sechs Unterteile. Alles, was du im Laden gekauft hast, kommt mit.')) : t(tr('Beat them on the trip or in the arena first.', 'Erst auf der Reise oder in der Arena besiegen.'))),
      save.endings.includes(id) ? span('tpk-seen', `★ ${t(tr('Ending seen', 'Ende gesehen'))}`) : null);
  };
  let done = false;
  const cells = TRAVELLERS.map((id, i) => {
    const open = unlocked(id, save.beaten), img = h('img', { class: open ? '' : 'is-locked' }) as HTMLImageElement; img.src = portraitUrl(id);
    return h('button', { class: `tpk-cell${open ? '' : ' locked'}${i === 0 ? ' is-first' : ''}${save.endings.includes(id) ? ' seen' : ''}`, style: `--k:${i}`, focus: () => show(id), click: () => {
      if (done) return; if (!open) { audio.sfx('ui_deny'); return; } done = true; audio.sfx('ui_start'); audio.announce('fight', 0.05); go(id);
    } }, img, open ? null : span('tpk-lock', '?'));
  });
  show('own');
  return {
    el: div('scr tpk', div('tpk-head', h('h1', null, t(head?.[0] ?? tr('WHO GOES NORTH?', 'WER REIST NACH NORDEN?'))), h('p', null, t(head?.[1] ?? tr('Thirty days, five acts, one bonfire. Everybody who finishes gets their own ending.', 'Dreißig Tage, fünf Akte, ein Feuer. Jeder, der ankommt, bekommt sein eigenes Ende.')))),
      div('tpk-row', ...cells), card, div('tpk-hint', touch.on ? t(tr('Tap a face. ◀ = back', 'Gesicht antippen. ◀ = zurück')) : t(tr('Choose with the arrows, confirm with Enter', 'Mit den Pfeilen wählen, mit Enter bestätigen')))),
    first: cells[0], back,
  };
}

// ------------------------------------------------------------------------------------------------ event cards
interface Card { name: T; title: T; text: T; c: string; bg: string; pic: string }
const CARDS: Record<EventId, Card> = {
  shop: { name: tr('TRAVELLING SHOP', 'FAHRENDER LADEN'), title: tr('Ruprecht, on tour', 'Ruprecht auf Tour'), c: '#7a3f1d', bg: '#f3dcb6',
    text: tr('A van with no number plate stops next to you. Ruprecht leans out: "Same stuff as at home. A bit dearer. Petrol."', 'Ein Lieferwagen ohne Nummernschild hält neben dir. Ruprecht lehnt sich raus: „Dasselbe Zeug wie zu Hause. Etwas teurer. Sprit.“'),
    pic: `<path d="M-150 60 L-150 -30 Q-150 -50 -130 -50 L40 -50 L90 0 L150 10 L150 60 Z" fill="#f0f0f0" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M45 -40 L80 0 L45 0 Z" fill="#8fd6ff" stroke="${INK}" stroke-width="6"/><rect x="-130" y="-34" width="150" height="56" fill="#7a3f1d" stroke="${INK}" stroke-width="6"/><text x="-55" y="6" text-anchor="middle" font-family="Anton" font-size="34" fill="#ffe100">RUPRECHT</text><circle cx="-90" cy="66" r="24" fill="${INK}"/><circle cx="-90" cy="66" r="9" fill="#aaa"/><circle cx="100" cy="66" r="24" fill="${INK}"/><circle cx="100" cy="66" r="9" fill="#aaa"/><rect x="128" y="18" width="22" height="14" fill="#ffe100" stroke="${INK}" stroke-width="4"/><g transform="translate(0 -90)"><rect x="-40" y="-26" width="80" height="40" fill="#ff2a3d" stroke="${INK}" stroke-width="6" rx="4"/><text x="0" y="6" text-anchor="middle" font-family="Anton" font-size="26" fill="#fff">{OPEN|OFFEN}</text></g>` },
  indulgence: { name: tr('CARBON OFFSETS', 'ABLASSHANDEL'), title: tr('Fly now, feel good later', 'Jetzt fliegen, später gut fühlen'), c: '#2a8a3e', bg: '#e3f3d6',
    text: tr('A man in a fleece waistcoat sells certificates from a folding table. "Every tonne compensated. We plant a tree. Somewhere. Eventually."', 'Ein Mann in Fleeceweste verkauft an einem Klapptisch Zertifikate. „Jede Tonne kompensiert. Wir pflanzen einen Baum. Irgendwo. Irgendwann.“'),
    pic: `<rect x="-150" y="20" width="300" height="20" fill="#a0612f" stroke="${INK}" stroke-width="7"/><path d="M-130 40 L-150 90 M130 40 L150 90" stroke="${INK}" stroke-width="8"/><g transform="rotate(-6)"><rect x="-110" y="-90" width="150" height="104" fill="#fffdf6" stroke="${INK}" stroke-width="7"/><text x="-35" y="-56" text-anchor="middle" font-family="Anton" font-size="22" fill="#2a8a3e">{CERTIFICATE|ZERTIFIKAT}</text><path d="M-90 -36 H20 M-90 -18 H10 M-90 0 H-10" stroke="#9aa" stroke-width="5"/><circle cx="10" cy="-6" r="16" fill="#ffd23a" stroke="${INK}" stroke-width="4"/></g><g transform="translate(90 -20)"><path d="M0 40 V-30" stroke="#7a3f1d" stroke-width="8"/><circle cx="0" cy="-40" r="22" fill="#4be07a" stroke="${INK}" stroke-width="6"/><text x="30" y="-60" font-family="Anton" font-size="22" fill="${INK}">(1)</text></g>` },
  icecream: { name: tr('ICE-CREAM PARLOUR', 'EISDIELE'), title: tr('Open from March', 'Ab März geöffnet'), c: '#d6249c', bg: '#ffe0f2',
    text: tr('It is cold inside, and there is a lot of white in the display. Some of it looks a bit like your cousin.', 'Drinnen ist es kalt, und in der Theke liegt viel Weißes. Manches davon sieht ein bisschen aus wie dein Cousin.'),
    pic: `<path d="M-150 -60 L150 -60 L130 -20 L-130 -20 Z" fill="#ff8fc7" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>${[-110, -55, 0, 55, 110].map((x, i) => `<path d="M${x - 22} -20 Q${x} 4 ${x + 22} -20" fill="${i % 2 ? '#fff' : '#ff8fc7'}" stroke="${INK}" stroke-width="5"/>`).join('')}<rect x="-140" y="10" width="280" height="80" fill="#c8f0ff" stroke="${INK}" stroke-width="7"/>${[[-100, '#fff4d6'], [-40, '#ff9de4'], [20, '#7a3f1d'], [80, '#fff']].map(([x, c]) => `<ellipse cx="${x}" cy="60" rx="26" ry="18" fill="${c}" stroke="${INK}" stroke-width="5"/>`).join('')}<circle cx="74" cy="54" r="2.5" fill="${INK}"/><circle cx="86" cy="54" r="2.5" fill="${INK}"/><path d="M80 60 L92 62 L80 64 Z" fill="#ff8a1e"/>` },
  heatwave: { name: tr('HEATWAVE', 'HITZEWELLE'), title: tr('A lovely spring day', 'Ein herrlicher Frühlingstag'), c: '#ff5a1f', bg: '#ffe7b0',
    text: tr('Twenty-six degrees in March. The radio says "lovely weather" and plays a summer hit. Your carrot is sweating.', 'Sechsundzwanzig Grad im März. Das Radio sagt „herrliches Wetter“ und spielt einen Sommerhit. Deine Möhre schwitzt.'),
    pic: `<circle cx="0" cy="-10" r="62" fill="#ffd23a" stroke="${INK}" stroke-width="8"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 -84 L10 -104 L-10 -104 Z" fill="#ff8a1e" stroke="${INK}" stroke-width="4" transform="rotate(${i * 30} 0 -10)"/>`).join('')}<path d="M-34 -24 h22 M12 -24 h22" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M-26 14 Q0 34 26 14" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><g transform="translate(120 40)"><rect x="-8" y="-60" width="16" height="96" rx="8" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cy="44" r="20" fill="#ff2a3d" stroke="${INK}" stroke-width="6"/><rect x="-3" y="-52" width="6" height="90" fill="#ff2a3d"/></g>` },
  hitchhiker: { name: tr('HITCHHIKER', 'ANHALTER'), title: tr('A small snowman with a sign', 'Ein kleiner Schneemann mit Schild'), c: '#2f8fe8', bg: '#d6ecff',
    text: tr('At the side of the road stands a little snowman with a cardboard sign that says NORTH. His thumb is a twig.', 'Am Straßenrand steht ein kleiner Schneemann mit einem Pappschild, auf dem NORDEN steht. Sein Daumen ist ein Zweig.'),
    pic: `<ellipse cx="0" cy="96" rx="120" ry="12" fill="#000" opacity=".15"/><circle cx="-20" cy="50" r="44" fill="#fff" stroke="${INK}" stroke-width="7"/><circle cx="-20" cy="-18" r="32" fill="#fff" stroke="${INK}" stroke-width="7"/><circle cx="-30" cy="-26" r="4" fill="${INK}"/><circle cx="-10" cy="-26" r="4" fill="${INK}"/><path d="M-20 -16 L4 -12 L-20 -8 Z" fill="#ff8a1e" stroke="${INK}" stroke-width="3"/><path d="M14 30 L70 -10 L62 -30" fill="none" stroke="#6a3f1d" stroke-width="7" stroke-linecap="round"/><g transform="translate(-120 -10) rotate(-8)"><rect x="-56" y="-34" width="112" height="60" fill="#d9b483" stroke="${INK}" stroke-width="6"/><text x="0" y="8" text-anchor="middle" font-family="Anton" font-size="30" fill="${INK}">{NORTH|NORDEN}</text></g>` },
  suitcase: { name: tr('LOST PROPERTY', 'FUNDSACHE'), title: tr('A suitcase without a name tag', 'Ein Koffer ohne Namensschild'), c: '#5f6f99', bg: '#e1e6f2',
    text: tr('A suitcase lies by the road. The sticker says FRAGILE, in somebody\'s handwriting, with a smiley.', 'Am Straßenrand liegt ein Koffer. Auf dem Aufkleber steht ZERBRECHLICH, handgeschrieben, mit Smiley.'),
    pic: `<rect x="-120" y="-50" width="240" height="140" rx="18" fill="#ff8a1e" stroke="${INK}" stroke-width="8"/><path d="M-40 -50 V-80 H40 V-50" fill="none" stroke="${INK}" stroke-width="10"/><path d="M-60 -50 V90 M60 -50 V90" stroke="${INK}" stroke-width="6"/><g transform="rotate(-8)"><rect x="-56" y="-2" width="112" height="44" fill="#fff" stroke="${INK}" stroke-width="5"/><text x="0" y="28" text-anchor="middle" font-family="Anton" font-size="22" fill="#ff2a3d" textLength="100" lengthAdjust="spacingAndGlyphs">{FRAGILE :)|ZERBRECHLICH :)}</text></g>` },
  airfield: { name: tr('AIRFIELD', 'FLUGPLATZ'), title: tr('A private jet, unattended', 'Ein Privatjet, unbeaufsichtigt'), c: '#d6a72c', bg: '#fff4d6',
    text: tr('On the apron stands a private jet with a leaf painted on its tail. 100 % OFFSET, it says. The owner is in the lounge, the door is open, nobody is looking.', 'Auf dem Vorfeld steht ein Privatjet mit einem Blatt am Leitwerk. 100 % KOMPENSIERT steht drauf. Der Besitzer ist in der Lounge, die Tür ist offen, keiner guckt.'),
    pic: `<ellipse cx="0" cy="92" rx="150" ry="12" fill="#000" opacity=".15"/><path d="M-150 30 Q-150 -6 -100 -10 L80 -14 L120 -76 L146 -76 L140 -8 Q156 6 140 26 L-80 44 Q-146 48 -150 30 Z" fill="#f6f7fb" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M110 -66 Q132 -86 140 -60 Q124 -50 110 -66 Z" fill="#2f9e4f" stroke="${INK}" stroke-width="4"/><path d="M-126 14 L-96 -2 L-88 14 Z" fill="#1c2c4a" stroke="${INK}" stroke-width="4"/>${[-60, -30, 0, 30, 60].map((x) => `<circle cx="${x}" cy="8" r="7" fill="#7fb8f0" stroke="${INK}" stroke-width="4"/>`).join('')}<path d="M-90 30 L140 14" stroke="#1f8a45" stroke-width="7"/><path d="M-20 38 L40 84 L76 84 L36 34 Z" fill="#e8ecf2" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="100" cy="-14" rx="34" ry="14" fill="#f6f7fb" stroke="${INK}" stroke-width="6"/><path d="M-80 44 V70 M60 36 V70" stroke="${INK}" stroke-width="6"/><circle cx="-80" cy="76" r="10" fill="${INK}"/><circle cx="60" cy="76" r="10" fill="${INK}"/><g transform="translate(-118 -70) rotate(-8)"><rect x="-40" y="-22" width="80" height="40" fill="#15161c" stroke="#d6a72c" stroke-width="5" rx="4"/><text x="0" y="10" text-anchor="middle" font-family="Anton" font-size="28" fill="#d6a72c">VIP</text></g>` },
};
/** tonnes of CO₂ written as the map writes them: with a decimal comma in German */
export const tonnes = (v: number, digits = 1, least = digits): string => v.toLocaleString(save.settings.lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: least, maximumFractionDigits: digits });
const delta = (o: Outcome): HTMLElement[] => [
  o.coal ? span(o.coal < 0 ? 'bad' : '', `${o.coal > 0 ? '+' : ''}${o.coal} ${t(tr('coal', 'Kohle'))}`) : null,
  o.days ? span(o.days > 0 ? 'bad' : '', `${o.days > 0 ? '+' : ''}${o.days} ${t(Math.abs(o.days) === 1 ? tr('day', 'Tag') : tr('days', 'Tage'))}`) : null,
  o.mass ? span('', `+${Math.round(o.mass * 100)} % ${t(tr('mass', 'Masse'))}`) : null,
  o.co2 ? span('', `${tonnes(o.co2, 2, 0)} t CO₂ (${t(tr('on paper', 'auf dem Papier'))})`) : null,
  o.perk ? span('', `🎁 ${t(perkOf(o.perk).name)}`) : null,
  o.fight ? span('bad', t(tr('A fight!', 'Ein Kampf!'))) : null,
  o.bonus ? span('', t(tr('Bonus stage!', 'Bonusrunde!'))) : null,
].filter((x): x is HTMLElement => !!x);

export function eventScreen(trip: Trip, e: EventId, done: (o: Outcome | null) => void, pause: () => void): Screen {
  const c = CARDS[e], side = div('tev-side'), purse = div('tev-purse');
  const paint = () => put(purse, span('', h('i', { class: 'ic', html: icon('coal') }), String(trip.coal)), span('', h('i', { class: 'ic', html: icon('heal') }), `${Math.round(trip.mass * 100)} %`), span('', h('i', { class: 'ic', html: icon('sack') }), `${trip.perks.length + trip.bags} kg`), span('', `☀ ${daysLeft(trip)}`));
  let gone = false;
  const list = choices(trip, e), first = list.find((x) => affordable(trip, x)) ?? list[list.length - 1];
  const opt = (x: Choice, i: number) => {
    const can = affordable(trip, x), p = x.perk ? perkOf(x.perk) : null;
    return h('button', { class: `tev-opt${x === first ? ' is-first' : ''}`, style: `--i:${i}`, disabled: !can, click: () => pick(x) },
      h('b', null, p ? [h('i', { class: 'ic', style: 'display:inline-block;width:1em;height:1em;vertical-align:-.12em;margin-right:.3em', html: icon(p.icon) }), t(x.label)] : t(x.label)), x.sub ? h('small', null, t(x.sub)) : null,
      x.coal ? span('price', h('i', { class: 'ic', html: icon('coal') }), String(x.coal)) : null);
  };
  const pick = (x: Choice) => {
    if (gone) return; gone = true;
    const o = choose(trip, e, x, save); award({ trip });
    audio.sfx(x.coal ? 'cash_register' : x.id === 'leave' ? 'ui_back' : 'ui_perk');
    if (o.fight) setTimeout(() => audio.sfx('airhorn', { gain: 0.5 }), 400);
    paint();
    const btn = h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_start'); done(o); } }, t(o.bonus ? tr('To the jet', 'Zum Jet') : tr('Go on', 'Weiter')));
    put(side, purse, div('tev-out', t(o.text), div('tev-deltas', ...delta(o))), btn);
    app.focus.attach(s.el, btn);
  };
  paint();
  put(side, purse, ...list.map(opt));
  const s: Screen = {
    el: h('div', { class: `scr tev tev-${e}`, style: `--c:${c.c};--bg:${c.bg}` }, h('div', { class: 'tev-bg', html: loc(EVENT_ART[e]) }), h('div', { class: 'tev-card' }, div('tev-top', span('', t(c.name)), span('', dateOf(trip.day))), h('div', { class: 'tev-pic', html: `<svg viewBox="-170 -130 340 240">${loc(c.pic)}</svg>` }),
      div('tev-body', h('h2', null, t(c.title)), h('p', null, t(c.text)))), side),
    back: pause, shown: () => audio.sfx(e === 'shop' ? 'cash_register' : 'ui_page'),
  };
  return s;
}

// ------------------------------------------------------------------------------------------------ the rival dialogue
/** `again`: the same foe right after a continue: only his last line, then the fight */
export function dialogueScreen(trip: Trip, foe: string, boss: boolean, tag: string | null, done: () => void, again = false): Screen {
  const all = dialogue(foe, trip), last = all.filter((l) => !l.me).slice(-1), lines = again && last.length ? last : all, o = opponent(foe), meName = nameOf(trip.who).toUpperCase(), foeName = t(o.name).toUpperCase();
  const L = div('tdl-pic l', h('img')), R = div('tdl-pic r', h('img'));
  (L.firstChild as HTMLImageElement).src = portraitUrl(trip.who); (R.firstChild as HTMLImageElement).src = portraitUrl(foe);
  const box = div('tdl-box');
  let i = -1, gone = false;
  const step = () => {
    if (gone) return;
    if (++i >= lines.length) { gone = true; audio.sfx('ui_start'); done(); return; }
    const l = lines[i]; L.classList.toggle('talk', l.me); L.classList.toggle('dim', !l.me); R.classList.toggle('talk', !l.me); R.classList.toggle('dim', l.me);
    box.className = `tdl-box${l.me ? '' : ' r'}`; put(box, h('b', null, l.me ? meName : foeName), h('p', null, t(l.text)), span('more', i < lines.length - 1 ? '▼' : '▶'));
    box.animate([{ transform: 'translateY(6%) scale(.98)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 140, easing: 'ease-out' });
    audio.sfx('ui_tick', { gain: 0.8 });
  };
  const place = PLACES[trip.places[trip.place]];
  // the dialogue is always about the stop the trip is at: some stops have a drawn place of their own (the bus stop)
  const art = boss ? undefined : STOP_ART[trip.stops[trip.at]?.tag ?? 'road'];
  const s: Screen = {
    el: h('div', { class: 'scr tdl', click: step }, art ? h('div', { class: 'tdl-bg', style: 'position:absolute;inset:0', html: loc(art) }) : null, L, R, div('tdl-plate l', meName, h('small', null, trip.who === 'own' ? t(tr('From the suburb', 'Aus der Vorstadt')) : t(opponent(trip.who).title))),
      div('tdl-plate r', foeName, h('small', null, t(o.title))), div('tdl-vs', 'VS'), span('tdl-tag', boss ? `${t(tr('BOSS', 'BOSS'))} · ${t(place.name).toUpperCase()}` : `${t(tr('RIVAL', 'RIVALE'))}${tag ? ` · ${tag}` : ''}`), box),
    nav: (n) => { if (n === 'ok' || n === 'right' || n === 'down') { step(); return true; } return n !== 'back'; },
    back: () => { if (gone) return; i = lines.length - 1; step(); },
    shown: () => { audio.announce(boss ? 'boss' : 'challenger', 0.1); step(); },
  };
  return s;
}

// ------------------------------------------------------------------------------------------------ the win quote
export function quoteScreen(who: string, photo: HTMLCanvasElement | null, done: () => void): Screen {
  const quote = t(pickOne(WIN_QUOTES[who] ?? WIN_QUOTES.own)), img = h('img') as HTMLImageElement; img.src = portraitUrl(who);
  const say = div('twq-say'), a = div('twq-frame l', img), b = div('twq-frame r loser', photo ?? span('', ''));
  let k = 0, acc = 0, gone = false;
  const go = () => { if (gone) return; if (k < quote.length) { k = quote.length; return; } gone = true; audio.sfx('ui_select'); done(); };
  const s: Screen = {
    el: h('div', { class: 'scr twq', click: go }, a, b, div('twq-who', who === 'own' ? t(tr('YOU WIN', 'DU GEWINNST')) : `${nameOf(who).toUpperCase()} ${t(tr('WINS', 'GEWINNT'))}`), say, div('twq-tip', h('b', null, t(tr('TIP', 'TIPP'))), tip2(true)), div('twq-scan')),
    nav: (n) => { if (n === 'ok' || n === 'back') { go(); return true; } return true; },
    frame: (dt) => {
      acc += dt; if (k < quote.length && acc > 0.4) { const n = Math.min(quote.length, k + Math.max(1, Math.floor((acc - 0.4) / 0.035))); if (n !== k && n % 2 === 0) audio.sfx('ui_tick', { gain: 0.3 }); k = n; acc = 0.4; }
      say.replaceChildren(quote.slice(0, k), h('i', null, k < quote.length || Math.floor(acc * 2) % 2 ? '█' : ' '));
    },
    shown: () => audio.announce('you_win', 0.1),
  };
  return s;
}

// ------------------------------------------------------------------------------------------------ continue?
export function continueScreen(trip: Trip, foe: string, photo: HTMLCanvasElement | null, yes: () => void, no: () => void): Screen {
  const o = opponent(foe), count = h('b', { class: 'count' }, '9'), img = h('img') as HTMLImageElement; img.src = portraitUrl(foe);
  // the people of the trip have no picture of their own yet: a dark silhouette of a snowman instead
  img.onerror = () => { img.onerror = null; img.src = portraitUrl('own'); img.style.filter = 'brightness(0) opacity(.75)'; };
  let n = 9.99, gone = false;
  const end = (f: () => void) => { if (gone) return; gone = true; f(); };
  const yesB = h('button', { class: 'btn big is-first', click: () => end(() => { audio.sfx('ui_start'); yes(); }) }, t(tr(`Yes (${CONTINUE_DAYS} days)`, `Ja (${CONTINUE_DAYS} Tage)`)));
  const noB = h('button', { class: 'btn', click: () => end(() => { audio.sfx('ui_back'); no(); }) }, t(tr('No, I melt', 'Nein, ich schmelze')));
  const s: Screen = {
    el: div('scr twq tcont', div('twq-frame l loser', photo ?? span('', '')), div('twq-frame r', img), div('twq-who', `${t(o.name).toUpperCase()} ${t(tr('WINS', 'GEWINNT'))}`),
      div('twq-cont', h('h1', null, t(tr('CONTINUE?', 'WEITER?'))), count, h('p', null, t(tr(`Three days in a health spa: ${dateOf(trip.day)} → ${dateOf(trip.day + CONTINUE_DAYS)}`, `Drei Tage Kur: ${dateOf(trip.day)} → ${dateOf(trip.day + CONTINUE_DAYS)}`))), div('row', yesB, noB)),
      div('twq-say', `"${t(pickOne(o.win))}"`), div('twq-scan')),
    first: yesB, back: () => end(() => { audio.sfx('ui_back'); no(); }),
    // as at the arcade: a confirm continues, Escape or the end of the countdown gives up; hands still hammering from the
    // fight (a direction, then an attack that confirms) must not walk over to "No" and end the whole trip
    nav: (k) => k === 'left' || k === 'right' || k === 'up' || k === 'down',
    frame: (dt) => { if (gone) return; const before = Math.floor(n); n -= dt * 0.8; const now = Math.floor(n); if (now !== before) { audio.sfx('ui_tick'); count.textContent = String(Math.max(0, now)); count.animate([{ transform: 'scale(1.4)' }, { transform: 'none' }], { duration: 200 }); } if (n <= 0) end(() => { audio.sfx('sad_trombone'); no(); }); },
    shown: () => audio.announce('you_lose', 0.1),
  };
  return s;
}

// ------------------------------------------------------------------------------------------------ spring, or giving up
export function springScreen(trip: Trip, coal: number, again: () => void, menu: () => void): Screen {
  const quit = trip.done === 'quit', txt = quit ? { title: tr('GIVEN UP', 'AUFGEGEBEN'), text: tr('You took the next train home. It was on time. Of course it was.', 'Du hast den nächsten Zug nach Hause genommen. Der war pünktlich. Natürlich.') } : pickOne(SPRING);
  const flowers = Array.from({ length: 22 }, (_, i) => { const x = 40 + ((i * 83) % 1840), y = 520 + ((i * 47) % 140), c = ['#ff5fa2', '#ffe100', '#fff', '#b07aff'][i % 4]; return `<g class="tsp-flower" style="--i:${i}"><path d="M${x} ${y} V${y - 60}" stroke="#2f7a3a" stroke-width="7"/><path d="M${x} ${y - 30} q-24 -6 -30 -24 q22 0 30 20" fill="#4fae4a"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 80}" rx="11" ry="20" fill="${c}" stroke="${INK}" stroke-width="3" transform="rotate(${a} ${x} ${y - 60})"/>`).join('')}<circle cx="${x}" cy="${y - 60}" r="10" fill="#ffb000" stroke="${INK}" stroke-width="3"/></g>`; }).join('');
  const puddle = `<g transform="translate(1420 610)"><ellipse rx="230" ry="44" fill="#8fd6ff" stroke="${INK}" stroke-width="7"/><ellipse rx="170" ry="26" fill="#c8f0ff" opacity=".8"/><path d="M-40 -6 L40 6 L-40 16 Z" fill="#ff8a1e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="-110" cy="4" r="14" fill="${INK}"/><circle cx="90" cy="-8" r="12" fill="${INK}"/><path d="M120 10 L190 -30 M-150 0 L-210 -40" stroke="#6a3f1d" stroke-width="8" stroke-linecap="round"/></g>`;
  const stats = div('rewards', div('reward', span('', t(tr('Fights won', 'Kämpfe gewonnen'))), h('b', null, String(trip.kos))), div('reward', span('', t(tr('Furthest place', 'Am weitesten gekommen'))), h('b', null, t(PLACES[trip.places[trip.place]].name))), div('reward', span('', t(tr('CO₂ (really)', 'CO₂ (wirklich)'))), h('b', null, `${tonnes(trip.co2)} t`)), div('reward sum', span('', t(tr('Coal', 'Kohle'))), h('b', null, h('i', { class: 'ic', html: icon('coal') }), `+${coal}`)));
  const s: Screen = {
    el: div('scr tsp', div('tsp-sun'), h('div', { class: 'tsp-land', html: `<svg viewBox="0 0 1920 700" preserveAspectRatio="xMidYMax slice" width="100%" height="100%">${flowers}${puddle}</svg>` }), div('tsp-t', h('h1', null, t(txt.title)), h('p', null, t(txt.text))),
      quit ? null : div('tsp-date', h('b', null, 'APRIL'), h('strong', null, String(Math.max(1, trip.day - 31 + (trip.day <= 31 ? 1 : 0)))), span('', t(tr('Spring', 'Frühling')))),
      div('tsp-row', stats, div('col', h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_start'); again(); } }, t(tr('Try again', 'Noch mal'))), h('button', { class: 'btn', click: () => { audio.sfx('ui_back'); menu(); } }, t(tr('Menu', 'Menü')))))),
    back: menu, shown: () => audio.sfx('sad_trombone'),
  };
  return s;
}

// ------------------------------------------------------------------------------------------------ the ending
/** `pic`: a picture of the traveller to use instead of the one of the select screen (the own snowman with his real parts),
 *  `medals`: the trophies of the arrival, shown under the stats once these are in */
export function endingScreen(trip: Trip, coal: number, menu: () => void, pic?: string | null, medals?: ReturnType<typeof awardHeld>): Screen {
  const slot = div('tend-toasts'); let wait = 0;
  const e = ENDINGS[trip.who] ?? ENDINGS.own, row = (a: T, b: string) => [span('', t(a)), h('b', null, b)];
  // every traveller in a scene of his own ending (the portrait of the select screen stands in it)
  const s: Screen = {
    el: h('div', { class: `scr tend tend-${trip.who}`, style: `--tc:${endingColour(trip.who)}` }, h('div', { class: 'tend-bg', html: loc(endingArt(trip.who, pic ?? portraitUrl(trip.who))) }),
      div('tend-t', span('tend-tag', `${t(tr('ENDING', 'ENDE'))} · ${whoName(trip.who).toUpperCase()}`), h('h1', null, t(e.title)), h('p', null, t(e.text)),
      div('tend-sum', div('stats', ...row(tr('Arrived on', 'Angekommen am'), dateOf(trip.day)), ...row(tr('Days left over', 'Tage übrig'), t(tr(`${daysLeft(trip)} of ${BUDGET} · ${daysLeft(trip) * DAY_BONUS} coal`, `${daysLeft(trip)} von ${BUDGET} · ${daysLeft(trip) * DAY_BONUS} Kohle`))), ...row(tr('Fights won', 'Kämpfe gewonnen'), String(trip.kos)), ...row(tr('Continues', 'Kuren'), String(trip.continues)),
        ...row(tr('CO₂ really / on paper', 'CO₂ wirklich / auf dem Papier'), `${tonnes(trip.co2)} / ${tonnes(co2Paper(trip))} t`), ...row(tr('Coal', 'Kohle'), `+${coal}`)), slot)),
      div('row', h('button', { class: 'btn big is-first', click: () => { audio.sfx('ui_start'); menu(); } }, t(tr('Menu', 'Menü')))), div('tend-fin', 'FIN')),
    back: menu, shown: () => { audio.announce('you_win', 0.2); if (medals) wait = window.setTimeout(() => medals.show(slot), 2200); },
    closed: () => { clearTimeout(wait); medals?.flush(); },
  };
  return s;
}
