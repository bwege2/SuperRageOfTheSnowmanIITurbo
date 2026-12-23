// The map of the trip north, like the world map of a fighting game: the land thaws with the CO₂ of the player, a dotted
// line leads from the suburb to the Easter bonfire, a plane, a train or a snowman travels along it, the calendar loses its
// pages and the CO₂ meter climbs. Between the acts the player picks the next means of transport here.
import { audio } from '../../audio/engine.ts';
import { t, tr, type T } from '../../game/lang.ts';
import { opponent } from '../../game/opponents.ts';
import { portraitUrl } from '../../game/roster.ts';
import { BUDGET, co2Paper, daysLeft, PLACES, ROUTE, stageOf, thawOf, TRIP_STAGES, weight, type Leg, type Option, type Place, type PlaceId, type Travel, type Trip } from '../../game/trip.ts';
import { thawLevel } from '../../sim/consts.ts';
import { app, type Screen } from '../app.ts';
import { div, h, span, type Child } from '../dom.ts';

/** replaces the children of an element; null and false are left out */
const put = (e: HTMLElement, ...c: Child[]) => e.replaceChildren(...Array.from(div('', ...c).childNodes));
import { icon } from '../icon.ts';
import { touch } from '../players.ts';
import '../trip.css';

type P = [number, number];
const INK = '#15161c';
// ------------------------------------------------------------------------------------------------ calendar
/** the trip runs in March; the first of March is a Monday */
const WEEK: T[] = [tr('Monday', 'Montag'), tr('Tuesday', 'Dienstag'), tr('Wednesday', 'Mittwoch'), tr('Thursday', 'Donnerstag'), tr('Friday', 'Freitag'), tr('Saturday', 'Samstag'), tr('Sunday', 'Sonntag')];
export const dateOf = (day: number): string => (day > 31 ? t(tr(`${day - 31} April`, `${day - 31}. April`)) : t(tr(`${day} March`, `${day}. März`)));
export const weekday = (day: number): string => t(WEEK[(day - 1) % 7]);
const monthOf = (day: number) => (day > 31 ? t(tr('APRIL', 'APRIL')) : t(tr('MARCH', 'MÄRZ')));

// ------------------------------------------------------------------------------------------------ geometry
const bez = (c: P[], u: number): P => { const v = 1 - u, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; return [b.reduce((s, k, i) => s + k * c[i][0], 0), b.reduce((s, k, i) => s + k * c[i][1], 0)]; };
const dir = (c: P[], u: number): number => { const a = bez(c, Math.max(0, u - 0.01)), b = bez(c, Math.min(1, u + 0.01)); return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; };
/** the line of a leg: planes fly an arc, trains a gentle curve, walkers wander */
function curve(a: Place, b: Place, by: Travel | 'plan'): P[] {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, at = (k: number, off: number): P => [a.x + dx * k + nx * off, a.y + dy * k + ny * off];
  if (by === 'plane') { const lift = len * 0.36; return [[a.x, a.y], [a.x + dx * 0.2, a.y + dy * 0.2 - lift], [a.x + dx * 0.8, a.y + dy * 0.8 - lift], [b.x, b.y]]; }
  if (by === 'foot') return [[a.x, a.y], at(0.3, 95), at(0.7, -70), [b.x, b.y]];
  return [[a.x, a.y], at(0.33, 45), at(0.66, -45), [b.x, b.y]];
}
const pathD = (c: P[]) => `M${c[0][0]} ${c[0][1]} C${c[1][0]} ${c[1][1]} ${c[2][0]} ${c[2][1]} ${c[3][0]} ${c[3][1]}`;
const poly = (c: P[], to = 1, n = 48) => Array.from({ length: Math.max(2, Math.ceil(n * to) + 1) }, (_, i) => bez(c, Math.min(to, i / n))).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

/** how a travelled leg looks: a red dashed flight path, a railway, footprints */
function legArt(c: P[], by: Travel, to = 1): string {
  if (by === 'plane') return `<path d="${poly(c, to)}" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" opacity=".55"/><path d="${poly(c, to)}" fill="none" stroke="#ff2a3d" stroke-width="9" stroke-dasharray="24 16" stroke-linecap="round"/>`;
  if (by === 'train') return `<path d="${poly(c, to)}" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="${poly(c, to)}" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="18 14"/>`;
  let s = ''; const n = 34;
  for (let i = 1; i < n * to; i++) { const u = i / n, [x, y] = bez(c, u), a = dir(c, u), side = i % 2 ? 7 : -7; s += `<ellipse cx="0" cy="${side}" rx="8" ry="5.5" fill="${INK}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})"/>`; }
  return s;
}

// ------------------------------------------------------------------------------------------------ the land
// the land runs on below the bottom edge, so that the map can step back while the travel cards are up
const LAND = 'M90 1500 L88 900 C60 780 140 700 240 690 C330 680 360 600 450 560 C540 520 520 430 600 380 C690 320 780 360 860 300 C940 240 900 160 1000 120 C1100 80 1180 140 1260 110 C1340 80 1420 60 1500 90 C1600 130 1580 220 1660 260 C1760 310 1860 300 1880 400 C1900 500 1820 560 1840 640 C1860 720 1760 760 1680 720 C1600 680 1560 620 1480 640 C1380 660 1340 600 1260 620 C1160 640 1120 720 1020 740 C900 764 860 860 760 900 C660 940 640 1040 560 1080 L540 1500 Z';
const DESERT = 'M838 965 C846 918 930 898 1004 906 C1078 914 1102 962 1086 1008 C1068 1056 962 1066 898 1052 C850 1042 830 1004 838 965 Z';
const mix = (a: number, b: number, k: number) => { const c = (s: number) => [(a >> s) & 255, (b >> s) & 255]; const r = [16, 8, 0].map((s) => { const [x, y] = c(s); return Math.round(x + (y - x) * k); }); return `rgb(${r.join(',')})`; };
/** a mountain with a snow cap that shrinks when it gets warm */
const peak = (x: number, y: number, w: number, hh: number, snow: number) => {
  const cap = Math.max(0.12, snow) * 0.45;
  return `<path d="M${x - w} ${y} L${x} ${y - hh} L${x + w} ${y} Z" fill="#7d8fb8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M${x} ${y - hh} L${x + w * 0.5} ${y - hh * 0.5} L${x} ${y - hh * 0.5} Z" fill="#5f6f99"/>`
    + `<path d="M${x - w * cap} ${y - hh * (1 - cap)} L${x} ${y - hh} L${x + w * cap} ${y - hh * (1 - cap)} L${x + w * cap * 0.45} ${y - hh * (1 - cap) + 10} L${x} ${y - hh * (1 - cap) - 4} L${x - w * cap * 0.5} ${y - hh * (1 - cap) + 12} Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
};
const tree = (x: number, y: number, s = 1) => `<path d="M${x} ${y - 34 * s} L${x + 15 * s} ${y} L${x - 15 * s} ${y} Z" fill="#2f7a4a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
/** little drawings at the places */
function sketch(id: PlaceId, x: number, y: number, warm: number): string {
  const g = (s: string) => `<g transform="translate(${x} ${y})">${s}</g>`;
  switch (id) {
    case 'suburb': return g([[-120, 20], [-70, 10], [-20, 24]].map(([hx, hy], i) => `<rect x="${hx}" y="${hy}" width="44" height="34" fill="${['#ffd9a0', '#c8e0ff', '#ffc4c4'][i]}" stroke="${INK}" stroke-width="5"/><path d="M${hx - 6} ${hy} L${hx + 22} ${hy - 24} L${hx + 50} ${hy} Z" fill="#c0392b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><rect x="${hx + 16}" y="${hy + 14}" width="11" height="20" fill="${INK}"/>`).join('') + Array.from({ length: 9 }, (_, i) => `<circle cx="${-118 + i * 12}" cy="${6 + (i % 2) * 4}" r="3.5" fill="${['#ff2a3d', '#ffe100', '#19c8ff'][i % 3]}"/>`).join(''));
    case 'ski': return g(`<path d="M-150 40 L-60 -110 L30 40 Z" fill="${mix(0x7fae5a, 0x9fbf6a, warm)}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-66 -100 L-52 -100 L-40 36 L-78 36 Z" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M-130 30 L-10 -60" stroke="${INK}" stroke-width="3"/>${[0.2, 0.45, 0.7].map((k) => `<rect x="${-130 + 120 * k - 7}" y="${30 - 90 * k}" width="14" height="12" fill="#ff5a1f" stroke="${INK}" stroke-width="3"/>`).join('')}<rect x="10" y="10" width="46" height="30" fill="#a0612f" stroke="${INK}" stroke-width="5"/><path d="M4 10 L33 -12 L62 10 Z" fill="#7a3f1d" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
    case 'depot': return g(`<rect x="-80" y="-18" width="150" height="62" fill="#d6dde9" stroke="${INK}" stroke-width="6"/><path d="M-86 -18 L-5 -48 L76 -18 Z" fill="#aab6cc" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>${[-60, -25, 10].map((d) => `<rect x="${d}" y="8" width="26" height="36" fill="#5f6f99" stroke="${INK}" stroke-width="4"/>`).join('')}<text x="44" y="22" text-anchor="middle" font-size="30" fill="#19c8ff">❄</text><rect x="80" y="14" width="50" height="26" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="128" y="20" width="18" height="20" fill="#ff2a3d" stroke="${INK}" stroke-width="4"/>`);
    case 'glacier': { const k = 1 - warm * 0.6; return g(`<path d="M-90 -40 C-40 ${-40 + 60 * k} ${-20 + 30 * (1 - k)} ${40 * k} 10 ${70 * k} C40 ${40 * k} 50 -10 70 -40 Z" fill="#c9f1ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M10 ${70 * k} C20 ${110 - 20 * k} 60 ${140 - 10 * k} 120 150" fill="none" stroke="#2f8fe8" stroke-width="${6 + warm * 12}" stroke-linecap="round"/>`); }
    case 'easter': return g(`<path d="M-50 30 L0 -10 L50 30 Z" fill="#7a3f1d" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${[-30, 0, 30].map((d) => `<path d="M${d - 8} 30 L${d} -14 L${d + 8} 30" fill="#9a5a2a" stroke="${INK}" stroke-width="3"/>`).join('')}<path class="tm-fire" d="M-34 0 C-40 -40 -10 -50 -6 -90 C10 -60 30 -60 20 -30 C40 -40 44 -10 34 4 Z" fill="#ff8a1e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path class="tm-fire" d="M-16 -2 C-20 -30 0 -38 0 -60 C10 -40 22 -36 14 -4 Z" fill="#ffe100"/>`);
    case 'skihall': return g(`<path d="M-90 30 L-90 -20 C-30 -70 50 -80 90 -60 L90 30 Z" fill="#e8eef8" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><text x="0" y="16" text-anchor="middle" font-family="Anton" font-size="30" fill="#ff2a3d">SKI</text>${[[-140, 30], [130, 40]].map(([px, py]) => `<path d="M${px} ${py} L${px + 4} ${py - 50}" stroke="#7a3f1d" stroke-width="7"/><path d="M${px + 4} ${py - 50} q-30 -4 -40 16 M${px + 4} ${py - 50} q30 -6 40 14 M${px + 4} ${py - 50} q-6 -26 -26 -30 M${px + 4} ${py - 50} q14 -24 34 -22" fill="none" stroke="#2f9e4f" stroke-width="8" stroke-linecap="round"/>`).join('')}`);
  }
}
/** the static picture: sea, land, mountains, trees, the places, the people who wait there */
function landscape(tr0: Trip, warm: number): string {
  const land = mix(0xeef6ff, 0x9fc46e, Math.min(1, warm * 1.1)), shade = mix(0xb9d4f2, 0x6f9a4e, Math.min(1, warm * 1.1)), snow = 1 - warm;
  const waves = Array.from({ length: 26 }, (_, i) => { const x = (i * 373) % 1880 + 20, y = (i * 211) % 1040 + 20; return `<path d="M${x} ${y} q12 -10 24 0 t24 0" fill="none" stroke="#5aa0e8" stroke-width="4" stroke-linecap="round" opacity=".5"/>`; }).join('');
  const mountains = [[560, 470, 70, 110], [640, 440, 60, 90], [800, 400, 64, 100], [1180, 230, 80, 140], [1290, 200, 70, 120], [1490, 190, 90, 150], [1580, 250, 60, 100], [920, 250, 70, 110]].map(([x, y, w, hh]) => peak(x, y, w, hh, snow)).join('');
  const trees = [[200, 790], [230, 820], [480, 700], [520, 740], [900, 560], [940, 590], [980, 560], [1200, 520], [1240, 540], [1560, 420], [1600, 450], [1750, 440], [1780, 600], [1100, 650], [420, 980], [460, 960], [1640, 640]].map(([x, y], i) => tree(x, y, 0.8 + (i % 3) * 0.15)).join('');
  const hall = !!TRIP_STAGES.skihall;
  return `<defs><linearGradient id="tm-sea" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1080"><stop offset="0" stop-color="#174a96"/><stop offset="1" stop-color="#0a1c46"/></linearGradient>
      <radialGradient id="tm-heat" gradientUnits="userSpaceOnUse" cx="960" cy="1056" r="1440" gradientTransform="scale(1 .5625)"><stop offset=".4" stop-color="#ff7a1e" stop-opacity="0"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="${(warm * 0.55).toFixed(2)}"/></radialGradient>
      <pattern id="tm-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="1.6" fill="#fff" opacity=".07"/></pattern></defs>
    <rect x="-1920" y="-1080" width="5760" height="3240" fill="url(#tm-sea)"/><rect x="-1920" y="-1080" width="5760" height="3240" fill="url(#tm-dots)"/>
    ${Array.from({ length: 17 }, (_, i) => `<path d="M-1920 ${(i - 4) * 135 + 40} H3840" stroke="#3b74c4" stroke-width="2" stroke-dasharray="6 14" opacity=".35"/>`).join('')}${waves}
    <path d="${LAND}" fill="none" stroke="#fff" stroke-width="34" stroke-linejoin="round" opacity=".9"/><path d="${LAND}" fill="${land}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    <path d="${LAND}" fill="none" stroke="${shade}" stroke-width="26" opacity=".55" transform="translate(10 14)" clip-path="url(#tm-clip)"/>
    <path d="${DESERT}" fill="none" stroke="#fff" stroke-width="30" opacity=".9"/><path d="${DESERT}" fill="#ecc878" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>
    ${[[880, 1010], [1040, 990], [1000, 1040]].map(([x, y]) => `<path d="M${x - 26} ${y} q26 -18 52 0" fill="none" stroke="#c99a48" stroke-width="5" stroke-linecap="round"/>`).join('')}
    ${mountains}${trees}
    <path d="M1370 470 C1400 520 1440 580 1474 632" fill="none" stroke="#2f8fe8" stroke-width="${5 + warm * 10}" stroke-linecap="round" opacity=".85"/>
    ${(['suburb', 'ski', 'depot', 'glacier', 'easter'] as PlaceId[]).map((id) => sketch(id, PLACES[id].x + (id === 'glacier' ? 0 : id === 'suburb' ? 40 : id === 'easter' ? 100 : 30), PLACES[id].y + (id === 'easter' ? 40 : 60), warm)).join('')}
    <g transform="translate(${PLACES.skihall.x + 40} ${PLACES.skihall.y + 50}) scale(.62)">${sketch('skihall', 0, 0, warm)}</g>
    ${hall ? '' : `<g transform="translate(${PLACES.skihall.x + 30} ${PLACES.skihall.y + 82}) rotate(-6) scale(.72)"><rect x="-120" y="-24" width="240" height="44" fill="#ffe100" stroke="${INK}" stroke-width="5"/><text x="0" y="10" text-anchor="middle" font-family="Anton" font-size="26" fill="${INK}">${t(tr('UNDER CONSTRUCTION', 'NOCH IM BAU'))}</text></g>`}
    <rect x="-1920" y="-1080" width="5760" height="3240" fill="url(#tm-heat)" pointer-events="none"/>`;
}

// ------------------------------------------------------------------------------------------------ things that move
const PLANE = `<path d="M-60 0 L30 -10 L60 0 L30 10 Z M-10 -6 L-30 -52 L-14 -52 L22 -6 Z M-10 6 L-30 52 L-14 52 L22 6 Z M-56 -3 L-70 -24 L-60 -24 L-44 -3 Z M-56 3 L-70 24 L-60 24 L-44 3 Z" fill="#f4f6ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M22 -4 L44 0 L22 4 Z" fill="#19c8ff"/>`;
const TRAIN = `<g transform="translate(-60 -22)"><rect x="0" y="0" width="120" height="40" rx="12" fill="#ff2a3d" stroke="${INK}" stroke-width="5"/><path d="M100 0 Q128 4 128 30 L128 40 L100 40 Z" fill="#ffe100" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${[12, 40, 68].map((x) => `<rect x="${x}" y="8" width="20" height="14" rx="3" fill="#c8f0ff" stroke="${INK}" stroke-width="3"/>`).join('')}<rect x="0" y="27" width="128" height="5" fill="#fff"/>${[22, 96].map((x) => `<circle cx="${x}" cy="44" r="8" fill="${INK}"/>`).join('')}<path d="M50 0 L60 -14 L70 0 M54 -14 H66" fill="none" stroke="${INK}" stroke-width="4"/></g>`;
const WALKER = `<g><ellipse cx="0" cy="28" rx="26" ry="7" fill="#000" opacity=".25"/><circle cx="0" cy="10" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="0" cy="-22" r="16" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="0" cy="-46" r="12" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M8 -46 L28 -42 L8 -40 Z" fill="#ff8a1e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="4" cy="-50" r="2.6" fill="${INK}"/><path d="M-14 -20 L-34 -34 M14 -20 L30 -6" stroke="#6a3f1d" stroke-width="5" stroke-linecap="round"/><path d="M-12 -30 Q0 -24 12 -30" fill="none" stroke="#ff2a3d" stroke-width="6" stroke-linecap="round"/></g>`;
const VEHICLE: Record<Travel, string> = { plane: PLANE, train: TRAIN, foot: WALKER };
export const TRAVEL_NAME: Record<Travel, T> = { plane: tr('PLANE', 'FLUGZEUG'), train: tr('TRAIN', 'ZUG'), foot: tr('ON FOOT', 'ZU FUSS') };
/** small pictures of the three means of transport for the cards */
const card = (by: Travel) => `<svg viewBox="-80 -70 160 120">${by === 'plane' ? `<g transform="rotate(-14) scale(1.15)">${PLANE}</g>` : by === 'train' ? `<g transform="scale(1.05)">${TRAIN}</g>` : `<g transform="translate(0 -4) scale(1.15)">${WALKER}</g>`}</svg>`;

// ------------------------------------------------------------------------------------------------ the screen

export interface MapHooks {
  /** the player picked a way on: travel and return the leg (the controller saves the trip) */
  choose(o: Option): Leg;
  /** go on: the first fight, or the first stop after arriving */
  go(): void;
  /** back / pause: leave the trip for now or give up */
  back(): void;
  /** watch the cold open "Previously, on…" again (a button on the start screen of the trip) */
  previously?(): void;
}
export type MapMode = 'intro' | 'choose' | 'return';
export function mapScreen(trip: Trip, mode: MapMode, hooks: MapHooks, opts: Option[] = []): Screen {
  const warm0 = Math.min(1, trip.co2 / 3.6), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 1920 1080'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'); svg.setAttribute('class', 'tm-svg');
  const base = document.createElementNS(svg.namespaceURI, 'g'), legs = document.createElementNS(svg.namespaceURI, 'g'), pins = document.createElementNS(svg.namespaceURI, 'g'), mover = document.createElementNS(svg.namespaceURI, 'g');
  svg.append(base, legs, pins, mover);
  const drawBase = (warm: number) => { base.innerHTML = `<clipPath id="tm-clip"><path d="${LAND}"/></clipPath>` + landscape(trip, warm); };
  drawBase(warm0);

  // travelled legs, the plan, the pins
  const placeOf = (id: PlaceId) => PLACES[id];
  const drawLegs = (skipLast = false) => {
    let s = '';
    const n = skipLast ? trip.legs.length - 1 : trip.legs.length;
    trip.legs.slice(0, n).forEach((l) => { s += legArt(curve(placeOf(l.from), placeOf(l.to), l.by), l.by); });
    // the way that is still ahead: dotted
    const here = trip.places[skipLast ? trip.place - 1 : trip.place], from = here === 'skihall' ? 'ski' : here, rest = ROUTE.slice(ROUTE.indexOf(from));
    if (here === 'skihall') s += `<path d="${pathD(curve(placeOf('skihall'), placeOf('depot'), 'plan'))}" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="2 20" stroke-linecap="round" opacity=".9"/>`;
    for (let i = here === 'skihall' ? 1 : 0; i < rest.length - 1; i++) s += `<path d="${pathD(curve(placeOf(rest[i]), placeOf(rest[i + 1]), 'plan'))}" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="2 20" stroke-linecap="round" opacity=".9"/>`;
    if (TRIP_STAGES.skihall && from === 'ski' && here !== 'skihall') s += `<path d="${pathD(curve(placeOf('ski'), placeOf('skihall'), 'plane'))}" fill="none" stroke="#ffe100" stroke-width="6" stroke-dasharray="2 16" stroke-linecap="round" opacity=".8"/>`;
    legs.innerHTML = s;
  };
  const drawPins = (at: PlaceId | null) => {
    const ids: PlaceId[] = [...ROUTE.slice(0, 2), ...(TRIP_STAGES.skihall ? ['skihall' as PlaceId] : []), ...ROUTE.slice(2)];
    pins.innerHTML = ids.map((id, k) => {
      const p = placeOf(id), seen = trip.places.includes(id), now = id === at, boss = opponent(p.boss), num = id === 'skihall' ? '★' : String(ROUTE.indexOf(id) + 1);
      const ring = now ? `<circle r="44" fill="none" stroke="#ffe100" stroke-width="7" class="tm-pulse"/>` : '';
      return `<g transform="translate(${p.x} ${p.y})" class="tm-pin${now ? ' now' : ''}" style="--k:${k}">${ring}<circle r="26" fill="${seen ? '#ff5a1f' : '#fff'}" stroke="${INK}" stroke-width="7"/><text y="11" text-anchor="middle" font-family="Anton" font-size="32" fill="${seen ? '#fff' : INK}">${num}</text>`
        + (now ? '' : `<text x="${id === 'glacier' ? -70 : 0}" y="-48" text-anchor="middle" font-family="Anton" font-size="36" fill="#fff" stroke="${INK}" stroke-width="10" paint-order="stroke" letter-spacing="1">${esc(t(p.name)).toUpperCase()}</text>`)
        + `<g transform="translate(${id === 'easter' || id === 'glacier' ? -96 : 70} ${id === 'glacier' ? 30 : 6})"><circle r="34" fill="#0b1430" stroke="${seen && trip.places[trip.place] !== id ? '#6a6f8a' : '#ff2a3d'}" stroke-width="6"/><clipPath id="tm-b${k}"><circle r="30"/></clipPath><image href="${portraitUrl(p.boss)}" x="-34" y="-34" width="68" height="68" clip-path="url(#tm-b${k})" ${seen && trip.places[trip.place] !== id ? 'opacity=".4"' : ''}/>${seen && trip.places[trip.place] !== id ? `<path d="M-22 -22 L22 22 M22 -22 L-22 22" stroke="#ff2a3d" stroke-width="8" stroke-linecap="round"/>` : `<text y="52" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="20" fill="#fff" stroke="${INK}" stroke-width="5" paint-order="stroke">${esc(t(boss.name)).toUpperCase()}</text>`}</g></g>`;
    }).join('');
  };
  /** the player: a portrait badge, on the vehicle while travelling */
  const badge = `<g class="tm-me"><circle r="38" fill="#19c8ff" stroke="${INK}" stroke-width="7"/><clipPath id="tm-me"><circle r="32"/></clipPath><image href="${portraitUrl(trip.who === 'own' ? 'own' : trip.who)}" x="-36" y="-36" width="72" height="72" clip-path="url(#tm-me)"/><path d="M-14 36 L0 58 L14 36 Z" fill="#19c8ff" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></g>`;
  const park = (id: PlaceId) => { const p = placeOf(id); mover.innerHTML = `<g transform="translate(${p.x - 4} ${p.y - 96})">${badge}</g>`; };

  // ---------------------------------------------------------------------------------------------- the interface on top
  const cal = div('tm-cal'), meter = div('tm-co2'), bag = div('tm-bag'), foot = div('tm-foot'), head = div('tm-head'), news = div('tm-news'), title = div('tm-place');
  let shownDay = trip.day, shownCo2 = co2Paper(trip);
  const drawCal = (day: number) => {
    const left = BUDGET - day + 1, strip = Array.from({ length: BUDGET }, (_, i) => h('i', { class: `${i + 1 < day ? 'x' : i + 1 === day ? 'now' : ''}${i + 1 === 28 ? ' egg' : ''}` }));
    put(cal, div('tm-cal-pad', div('tm-cal-ring'), div('tm-cal-page', h('b', { class: 'm' }, monthOf(day)), h('b', { class: 'd' }, String(day > 31 ? day - 31 : day)), h('i', null, weekday(day)))),
      div('tm-cal-left', h('b', null, String(Math.max(0, left))), span('', t(left === 1 ? tr('day until spring', 'Tag bis zum Frühling') : tr('days until spring', 'Tage bis zum Frühling')))), div('tm-cal-strip', ...strip));
    cal.classList.toggle('late', left <= 5);
  };
  const tear = () => {
    const page = cal.querySelector('.tm-cal-page'); if (!page) return;
    const c = page.cloneNode(true) as HTMLElement; c.classList.add('tear'); page.parentElement!.append(c); setTimeout(() => c.remove(), 700);
    audio.sfx('ui_page', { gain: 0.7 });
  };
  const MAX = 5;
  const drawMeter = (paper: number) => {
    const real = trip.co2, k = Math.min(1, paper / MAX), kr = Math.min(1, real / MAX), nextStage = stageOf(trip.places[trip.place]), th = thawOf(trip, nextStage), lvl = th ? thawLevel(th.at) : 'snow';
    put(meter, h('b', { class: 'tm-co2-t' }, 'CO₂'), div('tm-co2-tube', h('i', { class: 'fill', style: `clip-path:inset(${((1 - k) * 100).toFixed(1)}% 0 0 0 round 0)` }), trip.offset > 0 ? h('i', { class: 'real', style: `bottom:${(kr * 100).toFixed(1)}%` }, span('', `${t(tr('real', 'echt'))} ${fmt(real)} t`)) : null,
      ...[0, 1, 2, 3, 4, 5].map((v) => { const e = span('tick', String(v)); e.style.bottom = `${(v / MAX) * 100}%`; return e; })),
      h('b', { class: 'tm-co2-v' }, `${fmt(paper)} t`), trip.offset > 0 ? span('tm-stamp', t(tr('CLIMATE NEUTRAL*', 'KLIMANEUTRAL*'))) : null,
      div('tm-co2-wx', span('', t(tr('Next fight', 'Nächster Kampf'))), h('b', null, t(LEVEL[lvl])), th ? span('', `${Math.round(th.at * 100)} %`) : null));
  };
  const drawBag = () => {
    put(bag, div('tm-bag-row', h('i', { class: 'ic', html: icon('coal') }), h('b', null, String(trip.coal)), span('', t(tr('coal', 'Kohle')))), div('tm-bag-row', h('i', { class: 'ic', html: icon('sack') }), h('b', null, `${weight(trip)} kg`), span('', t(tr('luggage', 'Gepäck')))),
      div('tm-bag-mass', span('', t(tr('Mass', 'Masse'))), div('massbar', h('i', { style: `transform:scaleX(${trip.mass})` })), h('b', null, `${Math.round(trip.mass * 100)} %`)));
  };
  const here = () => placeOf(trip.places[trip.place]);
  put(head, h('b', null, t(tr('THE TRIP NORTH', 'DIE REISE NACH NORDEN'))), span('', `${t(tr('Act', 'Akt'))} ${Math.min(5, trip.legs.length + 1)} · ${t(here().name)}`));
  drawCal(shownDay); drawMeter(shownCo2); drawBag(); drawPins(trip.places[trip.place]); drawLegs(); park(trip.places[trip.place]);

  // it snows over the map while there is little CO₂ in the air; with a lot of it, the air shimmers instead
  const snow = h('div', { class: 'tm-snow', style: `opacity:${Math.max(0, 1 - warm0 * 1.6).toFixed(2)}` }), shimmer = h('div', { class: 'tm-shimmer', style: `opacity:${Math.max(0, warm0 * 1.4 - 0.5).toFixed(2)}` });
  const s: Screen = { el: div('scr tmap', svg, snow, shimmer, head, title, cal, meter, bag, news, foot), back: () => hooks.back() };

  // ---------------------------------------------------------------------------------------------- choosing
  const arrive = (o: Option) => {
    const d = trip.day + o.days;
    return d > BUDGET ? h('b', { class: 'tm-late' }, t(tr('Too late: spring!', 'Zu spät: Frühling!'))) : span('', `${t(tr('Arrival', 'Ankunft'))}: ${weekday(d).slice(0, 2)}, ${dateOf(d)}`);
  };
  const lines = (o: Option): (string | T)[] => o.by === 'plane'
    ? [tr('Every later fight thaws faster', 'Jeder spätere Kampf taut schneller'), ...(o.fee ? [tr(`Overweight: ${o.fee} coal`, `Übergepäck: ${o.fee} Kohle`)] : [tr('Security takes your liquids', 'Die Kontrolle nimmt dir Flüssigkeiten ab')])]
    : o.by === 'train' ? [tr('Delays, diversions, rail replacement bus', 'Verspätung, Umleitung, Schienenersatzverkehr')] : [tr(`One fight on the road, +${40} coal`, `Ein Kampf unterwegs, +${40} Kohle`), ...(o.days > 5 ? [tr(`Luggage: +${o.days - 5} days`, `Gepäck: +${o.days - 5} Tage`)] : [])];
  const choiceCard = (o: Option, i: number) => h('button', { class: `tm-card by-${o.by}${o.detour ? ' detour' : ''}${o.by === 'train' && !o.detour ? ' is-first' : ''}${trip.day + o.days > BUDGET ? ' late' : ''}`, style: `--i:${i}`, click: () => pick(o) },
    div('tm-card-pic', h('span', { html: card(o.by) })), div('tm-card-b', h('b', { class: 'tm-card-n' }, o.detour ? t(tr('DETOUR', 'ABSTECHER')) : t(TRAVEL_NAME[o.by])),
      div('tm-card-k', h('span', null, h('b', null, `+${o.days}`), ` ${t(o.days === 1 ? tr('day', 'Tag') : tr('days', 'Tage'))}`), h('span', { class: o.co2 > 0.5 ? 'hot' : '' }, h('b', null, `+${fmt(o.co2)}`), ' t CO₂')),
      o.detour ? div('tm-card-l', t(placeOf(o.to).name)) : null, ...lines(o).map((l) => div('tm-card-l', typeof l === 'string' ? l : t(l))), div('tm-card-a', arrive(o))));
  let busy = false;
  const pick = (o: Option) => {
    if (busy) return; busy = true; audio.sfx('ui_select');
    foot.classList.add('gone'); if (view) glide = { from: view, t: 0 }; const leg = hooks.choose(o); setTimeout(() => travelAnim(leg), 260);
  };
  const showChoices = () => {
    const next = placeOf(opts.find((o) => !o.detour)?.to ?? 'easter');
    foot.classList.add('tm-choose');
    put(foot, div('tm-next', span('', t(tr('Next stop', 'Nächstes Ziel'))), h('b', null, t(next.name)), h('em', null, t(next.line))), div('tm-cards', ...opts.map(choiceCard)),
      div('tm-hint', touch.on ? t(tr('Tap a card. ◀ = pause', 'Karte antippen. ◀ = Pause')) : t(tr('Pick how to travel. Esc = pause', 'Wähle, wie du reist. Esc = Pause'))));
    s.first = foot.querySelector<HTMLElement>('.is-first') ?? foot.querySelector<HTMLElement>('.tm-card');
  };
  const showIntro = () => {
    const who = trip.who === 'own' ? t(tr('Your snowman', 'Dein Schneemann')) : t(opponent(trip.who).name);
    put(foot, div('tm-intro', h('b', { class: 'tm-big' }, t(tr(`${BUDGET} DAYS UNTIL SPRING`, `${BUDGET} TAGE BIS ZUM FRÜHLING`))),
      h('p', null, t(tr(`It is the first of March. ${who} has to reach the Easter bonfire in the north before spring does. Every fight costs a day, every leg too: the plane is quick and heats up everything after it, the train is slow and unreliable, walking is slowest and pays.`, `Es ist der erste März. ${who} muss es vor dem Frühling bis zum Osterfeuer im Norden schaffen. Jeder Kampf kostet einen Tag, jede Etappe auch: Das Flugzeug ist schnell und heizt alles danach auf, der Zug ist langsam und unzuverlässig, Laufen ist am langsamsten und lohnt sich.`))),
      div('tm-start', h('button', { class: 'btn big is-first', click: () => { if (busy) return; busy = true; audio.sfx('ui_start'); hooks.go(); } }, t(tr('Off we go', 'Los geht\'s'))),
        hooks.previously && h('button', { class: 'btn small', click: () => { if (busy) return; busy = true; audio.sfx('ui_select'); hooks.previously!(); } }, t(tr('Previously…', 'Was bisher geschah …'))))));
    s.first = foot.querySelector<HTMLElement>('.is-first');
  };

  // ---------------------------------------------------------------------------------------------- travelling
  let anim: { leg: Leg; c: P[]; t: number; dur: number; torn: number; co2: [number, number] } | null = null;
  const travelAnim = (leg: Leg) => {
    const c = curve(placeOf(leg.from), placeOf(leg.to), leg.by);
    drawLegs(true); drawPins(null);
    anim = { leg, c, t: 0, dur: leg.by === 'plane' ? 2.6 : leg.by === 'train' ? 3.2 : 3.8, torn: 0, co2: [shownCo2, co2Paper(trip)] };
    audio.sfx(leg.by === 'plane' ? 'jet_flyby' : leg.by === 'train' ? 'whistle' : 'snow_pickup');
  };
  const live = document.createElementNS(svg.namespaceURI, 'g'); legs.after(live);

  // ---------------------------------------------------------------------------------------------- the camera
  // While the travel cards are up, the map steps back and aside, just so far that no card, calendar or meter covers a
  // stop, its name or its boss. Once a card is picked it glides back to the whole picture for the journey.
  type View = [number, number, number, number];
  let view: View | null = null, glide: { from: View; t: number } | null = null, fitted = '';
  /** the normal view: the whole map, cut at the top and bottom on wide screens */
  const whole = (W: number, H: number): View => { const k = Math.max(W / 1920, H / 1080); return [(1920 - W / k) / 2, (1080 - H / k) / 2, W / k, H / k]; };
  const setView = (v: View | null) => { view = v; svg.setAttribute('viewBox', v ? v.map((n) => n.toFixed(1)).join(' ') : '0 0 1920 1080'); };
  const fit = (W: number, H: number) => {
    const m = svg.getScreenCTM(), r0 = svg.getBoundingClientRect(); if (!m) return;
    const u = H / 100, pad = u * 0.8;
    // what must stay visible, in map units: every pin with its name and boss, the player, the Easter fire
    const toMap = (r: DOMRect) => [(r.left - m.e) / m.a, (r.top - m.f) / m.d, (r.right - m.e) / m.a, (r.bottom - m.f) / m.d];
    const items = [...pins.children, ...mover.children].map((g) => toMap(g.getBoundingClientRect()));
    items.push([PLACES.easter.x + 58, PLACES.easter.y - 52, PLACES.easter.x + 146, PLACES.easter.y + 72]);
    // what lies on top, in pixels of the screen; a focused card rises a little
    const hud = [head, cal, meter, bag, ...foot.children].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
      .map((r) => [r.left - r0.left - pad, r.top - r0.top - pad - (r.height > u * 12 ? u * 2.6 : 0), r.right - r0.left + pad, r.bottom - r0.top + pad]);
    const box = items.reduce((b, r) => [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])], [1e9, 1e9, -1e9, -1e9]);
    const k0 = Math.max(W / 1920, H / 1080);
    for (let f = 1; f >= 0.5; f -= 0.02) {
      const k = k0 * f, ok: [number, number][] = [];
      for (let x = u - box[0] * k; x <= W - u - box[2] * k; x += u * 0.5) {
        for (let y = u - box[1] * k; y <= H - u - box[3] * k; y += u * 0.5) {
          if (items.every((r) => hud.every((q) => r[0] * k + x >= q[2] || r[2] * k + x <= q[0] || r[1] * k + y >= q[3] || r[3] * k + y <= q[1]))) ok.push([x, y]);
        }
      }
      if (!ok.length) continue;
      // of all the places that work, the one nearest to their middle
      const cx = ok.reduce((s, p) => s + p[0], 0) / ok.length, cy = ok.reduce((s, p) => s + p[1], 0) / ok.length;
      const [x, y] = ok.reduce((b, p) => (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(b[0] - cx, b[1] - cy) ? p : b));
      setView([-x / k, -y / k, W / k, H / k]); return;
    }
  };
  s.frame = (dt) => {
    const W = svg.clientWidth, H = svg.clientHeight;
    if ((mode === 'choose' || mode === 'intro') && !busy && W && H && fitted !== `${W}x${H}`) { fitted = `${W}x${H}`; setView(null); fit(W, H); }
    if (glide && W && H) {
      glide.t += dt; const k = Math.min(1, glide.t / 0.9), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, to = whole(W, H);
      if (k >= 1) { glide = null; setView(null); } else setView(glide.from.map((v, i) => v + (to[i] - v) * e) as View);
    }
    if (!anim) return;
    const a = anim; a.t += dt; const k = Math.min(1, a.t / a.dur), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    const [x, y] = bez(a.c, e), ang = dir(a.c, e), bob = a.leg.by === 'foot' ? Math.abs(Math.sin(a.t * 11)) * -10 : 0;
    live.innerHTML = legArt(a.c, a.leg.by, e);
    const rot = a.leg.by === 'plane' ? ang : a.leg.by === 'train' ? Math.max(-25, Math.min(25, ((ang + 540) % 360) - 180 > 90 || ((ang + 540) % 360) - 180 < -90 ? 0 : ang)) : 0, flip = a.leg.by !== 'plane' && Math.abs(((ang + 540) % 360) - 180) > 90 ? -1 : 1;
    mover.innerHTML = `<g transform="translate(${x.toFixed(1)} ${(y + bob).toFixed(1)})"><g transform="rotate(${rot.toFixed(1)}) scale(${flip} 1) scale(${a.leg.by === 'plane' ? 1.25 : 1})">${VEHICLE[a.leg.by]}</g><g transform="translate(0 ${a.leg.by === 'plane' ? -86 : -100}) scale(.8)">${badge}</g></g>`;
    // one page per day of the leg
    const days = trip.day - shownDay, want = Math.min(days, Math.floor(k * (days + 0.4)));
    while (a.torn < want) { a.torn++; tear(); drawCal(shownDay + a.torn); }
    shownCo2 = a.co2[0] + (a.co2[1] - a.co2[0]) * e; drawMeter(shownCo2);
    if (k >= 1) {
      anim = null; shownDay = trip.day; drawCal(shownDay); drawMeter(co2Paper(trip)); drawBag();
      live.innerHTML = ''; drawLegs(); drawPins(trip.places[trip.place]); park(trip.places[trip.place]); drawBase(Math.min(1, trip.co2 / 3.6));
      landed(a.leg);
    }
  };
  /** the place slams in, then what happened on the way, one sticker at a time */
  const landed = (leg: Leg) => {
    const p = placeOf(leg.to); audio.sfx('stamp'); audio.sfx('crowd_cheer', { gain: 0.4 });
    put(head, h('b', null, t(tr('THE TRIP NORTH', 'DIE REISE NACH NORDEN'))), span('', `${t(tr('Act', 'Akt'))} ${Math.min(5, trip.legs.length + 1)} · ${t(p.name)}`));
    put(title, h('b', null, t(p.name)), h('em', null, t(p.line))); title.classList.add('on');
    put(news, ...leg.news.map((n, i) => h('div', { class: `tm-sticker${n.days || (n.mass ?? 0) < 0 || (n.coal ?? 0) < 0 ? ' bad' : (n.coal ?? 0) > 0 ? ' good' : ''}`, style: `--i:${i}` }, h('b', null, n.days ? `+${n.days} ${t(n.days === 1 ? tr('day', 'Tag') : tr('days', 'Tage'))}` : n.coal ? `${n.coal > 0 ? '+' : ''}${n.coal} ${t(tr('coal', 'Kohle'))}` : n.mass ? `${Math.round(n.mass * 100)} %` : '!'), span('', t(n.text)))));
    leg.news.forEach((_, i) => setTimeout(() => audio.sfx('ui_coal', { gain: 0.5 }), 700 + i * 420));
    const late = trip.done === 'spring';
    foot.classList.remove('gone');
    let gone = false;
    const btn = h('button', { class: 'btn big is-first', click: () => { if (gone) return; gone = true; audio.sfx('ui_start'); hooks.go(); } }, late ? t(tr('Oh no', 'Oh nein')) : t(tr('Fight on', 'Weiterkämpfen')));
    put(foot, div('tm-go', btn)); s.first = btn;
    setTimeout(() => { if (app.top === s) app.focus.attach(s.el, btn); }, 300);
  };

  if (mode === 'intro') showIntro(); else if (mode === 'choose') showChoices(); else put(foot, );
  s.shown = () => { if (mode === 'intro') audio.sfx('sleigh_bells', { gain: 0.6 }); };
  return s;
}
const LEVEL: Record<string, T> = { snow: tr('Fresh snow', 'Neuschnee'), powder: tr('Powder', 'Pulver'), slush: tr('Slush', 'Matsch'), grass: tr('Grass', 'Rasen') };
const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString(globalThis.document?.documentElement.lang === 'de' ? 'de-DE' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
