// Drawn backdrops of the trip north: one for every event card and one for the ending of every traveller. Flat colours,
// bold outlines, slanted panels, all SVG made here (no pictures). Words in {English|Deutsch} are translated by tripScreens.
// Every scene is 1600 × 900 and cut to the screen (slice): what matters sits between y 90 and 810, and on the side of
// the screen that the cards and texts leave free. Wide windows (phones) fade the outer 40 at both sides and show all of
// the width: words and props stay inside x 50–1550.
import type { EventId, StopTag } from '../../game/trip.ts';

const INK = '#15161c';
const o = (w = 8) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body: string) => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">${body}</svg>`;
/** rays from a point, alternating two colours */
const burst = (cx: number, cy: number, n: number, a: string, b: string) => Array.from({ length: n }, (_, i) => {
  const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2, r = 2400;
  return `<path d="M${cx} ${cy} L${cx + Math.cos(t0) * r} ${cy + Math.sin(t0) * r} L${cx + Math.cos(t1) * r} ${cy + Math.sin(t1) * r} Z" fill="${i % 2 ? a : b}"/>`;
}).join('');
/** a word on a slanted band */
const band = (x: number, y: number, w: number, h: number, fill: string, text: string, color: string, rot = -4, size = h * 0.62) =>
  `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><path d="M${x + 20} ${y} H${x + w} L${x + w - 20} ${y + h} H${x} Z" fill="${fill}" ${o(7)}/><text x="${x + w / 2}" y="${y + h / 2 + size * 0.36}" text-anchor="middle" font-family="Anton" font-size="${size}" fill="${color}" textLength="${w - 70}" lengthAdjust="spacingAndGlyphs">${text}</text></g>`;
/** something that floats up and down a little (class from trip.css) */
const bob = (i: number, inner: string, cls = 'ta-bob') => `<g class="${cls}" style="--i:${i}">${inner}</g>`;
const flakes = (n: number, seed: number) => Array.from({ length: n }, (_, i) => { const x = (i * 337 + seed * 71) % 1600, y = (i * 211 + seed * 13) % 760, r = 4 + ((i * 7) % 5); return `<circle class="ta-snow" style="--i:${i % 9};--d:${6 + (i % 5)}s" cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`; }).join('');

// ------------------------------------------------------------------------------------------------ events

const shop = svg(`<rect width="1600" height="900" fill="#2a1748"/>
<path d="M0 250 L1600 150 V900 H0 Z" fill="#5b2266"/><path d="M0 420 L1600 330 V900 H0 Z" fill="#b8325e"/><path d="M0 540 L1600 470 V900 H0 Z" fill="#ff7a3d"/>
<circle cx="1480" cy="590" r="140" fill="#ffd23a" ${o(10)}/>
<path d="M0 600 Q260 500 560 570 T1120 560 T1600 520 V900 H0 Z" fill="#2b1240" ${o(8)}/>
<path d="M770 575 L830 575 L1600 900 L0 900 Z" fill="#3a3a4a" ${o(8)}/>
${[0, 1, 2, 3].map((i) => { const y0 = 590 + i * i * 22 + i * 30, y1 = y0 + 14 + i * 14, k = (y: number) => 6 + ((y - 575) / 325) * 30; return `<path d="M${800 - k(y0)} ${y0} L${800 + k(y0)} ${y0} L${800 + k(y1)} ${y1} L${800 - k(y1)} ${y1} Z" fill="#ffd23a"/>`; }).join('')}
<rect x="170" y="140" width="28" height="760" fill="#2b2b3a" ${o(7)}/><path d="M184 150 Q260 90 330 120" fill="none" ${o(14)}/><path d="M184 150 Q260 90 330 120" fill="none" stroke="#2b2b3a" stroke-width="7"/>
<circle class="ta-glow" cx="335" cy="140" r="70" fill="#ffe9a0" opacity=".25"/><path d="M305 120 h60 l-10 26 h-40 Z" fill="#ffe9a0" ${o(6)}/>
<g class="ta-flicker" transform="translate(0 60) rotate(4 1420 110)"><rect x="1270" y="40" width="300" height="140" rx="16" fill="${INK}" stroke="#ff2a3d" stroke-width="12"/><text x="1420" y="108" text-anchor="middle" font-family="Anton" font-size="62" fill="#ffe100" textLength="250" lengthAdjust="spacingAndGlyphs">{OPEN 24/7|OFFEN 24/7}</text><text x="1420" y="158" text-anchor="middle" font-family="Anton" font-size="30" fill="#8fd6ff">{CASH ONLY|NUR BAR}</text></g>
${band(20, 92, 900, 110, '#7a3f1d', '{LAST SHOP BEFORE THE NORTH|LETZTER LADEN VOR DEM NORDEN}', '#ffe100', -3, 58)}
${[[1520, 800, 0], [1400, 830, 1], [1490, 700, 2], [90, 820, 3], [200, 860, 4]].map(([x, y, i]) => `<g transform="rotate(${(i % 2 ? 6 : -5)} ${x} ${y})"><path d="M${x - 70} ${y + 70} Q${x - 80} ${y - 40} ${x - 40} ${y - 70} L${x + 40} ${y - 70} Q${x + 80} ${y - 40} ${x + 70} ${y + 70} Z" fill="#6b5640" ${o(7)}/><path d="M${x - 40} ${y - 70} q40 -26 80 0" fill="none" ${o(6)}/><text x="${x}" y="${y + 20}" text-anchor="middle" font-family="Anton" font-size="34" fill="#fff">{COAL|KOHLE}</text></g>`).join('')}
<g transform="rotate(8 1500 640)"><rect x="1430" y="600" width="140" height="80" fill="#ffe100" ${o(6)}/><text x="1500" y="658" text-anchor="middle" font-family="Anton" font-size="46" fill="#ff2a3d">+30 %</text></g>`);

const indulgence = svg(`<rect width="1600" height="900" fill="#1f6b31"/>${burst(380, 560, 22, '#2a8a3e', '#37a34e')}
<path d="M0 690 Q420 590 820 680 T1600 650 V900 H0 Z" fill="#7cc95a" ${o(8)}/><path d="M0 800 Q520 730 1000 800 T1600 790 V900 H0 Z" fill="#5aa83e" ${o(8)}/>
<path d="M60 -40 L200 -40 L280 660 L-20 660 Z" fill="#fffbd6" opacity=".22"/>
<ellipse cx="130" cy="668" rx="110" ry="22" fill="#4f9a38" ${o(6)}/><path d="M130 666 V580" ${o(9)} fill="none"/><path d="M130 666 V580" stroke="#7a3f1d" stroke-width="4"/>
<circle cx="130" cy="568" r="30" fill="#4be07a" ${o(7)}/><circle cx="106" cy="586" r="18" fill="#4be07a" ${o(6)}/>
<g transform="rotate(-6 130 460)"><rect x="40" y="420" width="180" height="64" fill="#fffdf6" ${o(6)}/><text x="130" y="464" text-anchor="middle" font-family="Anton" font-size="36" fill="#2a8a3e">{THE TREE|DER BAUM}</text></g>
${band(770, 70, 780, 130, INK, '{100 % CLIMATE NEUTRAL*|100 % KLIMANEUTRAL*}', '#4be07a', -5, 70)}
<text x="1560" y="870" text-anchor="end" font-family="Anton" font-size="34" fill="#fffdf6" opacity=".9">{*on paper|*auf dem Papier}</text>
${[[90, 160, -14], [1480, 330, 12], [1240, 470, -8], [330, 820, 10], [700, 120, 6], [1430, 620, -12]].map(([x, y, r], i) => bob(i, `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 60}" y="${y - 40}" width="120" height="80" fill="#fffdf6" ${o(5)}/><path d="M${x - 44} ${y - 18} h70 M${x - 44} ${y} h56 M${x - 44} ${y + 18} h40" stroke="#9aa" stroke-width="5"/><circle cx="${x + 34}" cy="${y + 16}" r="14" fill="#ffd23a" ${o(4)}/></g>`)).join('')}`);

const icecream = svg(`<defs><pattern id="ta-ic" width="120" height="900" patternUnits="userSpaceOnUse" patternTransform="skewX(-10)"><rect width="60" height="900" fill="#ffd6ec"/><rect x="60" width="60" height="900" fill="#fff3f9"/></pattern></defs>
<rect width="1600" height="900" fill="url(#ta-ic)"/>
<path d="M0 0 H1600 V130 H0 Z" fill="#ff8fc7" ${o(8)}/>${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 100 - 50} 128 q50 70 100 0" fill="${i % 2 ? '#fff' : '#ff8fc7'}" ${o(7)}/>`).join('')}
${Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100}" y="0" width="50" height="128" fill="#fff" opacity=".85"/>`).join('')}<path d="M0 130 H1600" ${o(8)}/>
<path d="M0 760 L1600 720 V900 H0 Z" fill="#fff" ${o(8)}/>${Array.from({ length: 14 }, (_, i) => `<path d="M${i * 130 - 20} ${770 - i * 2.8} l60 0 l-30 130 l-60 0 Z" fill="#ff8fc7"/>`).join('')}
<g class="ta-glow" transform="translate(-80 0) scale(.9)"><path d="M200 560 L120 300 L280 300 Z" fill="#e8a25a" ${o(9)}/><path d="M150 330 L250 330 M165 380 L235 380 M180 430 L220 430 M140 300 L200 520 M260 300 L200 520" stroke="#b86a2a" stroke-width="5"/>
<circle cx="160" cy="280" r="52" fill="#ff9de4" ${o(8)}/><circle cx="245" cy="280" r="52" fill="#b8f5d8" ${o(8)}/><circle cx="200" cy="220" r="56" fill="#fff" ${o(8)}/>
<circle cx="190" cy="212" r="5" fill="${INK}"/><circle cx="212" cy="212" r="5" fill="${INK}"/><path d="M200 222 l22 4 l-22 5 Z" fill="#ff8a1e"/></g>
<g class="ta-flicker"><text x="105" y="640" text-anchor="middle" font-family="Anton" font-size="50" fill="#ff2a8a" stroke="#fff" stroke-width="5" paint-order="stroke">{ICE CREAM|EIS}</text></g>
<g transform="translate(110 0) scale(.92) rotate(4 1420 420)"><rect x="1290" y="230" width="270" height="360" rx="10" fill="#243a30" stroke="#8a5a2e" stroke-width="16"/><text x="1425" y="300" text-anchor="middle" font-family="Anton" font-size="44" fill="#fff">{TODAY|HEUTE}</text>
<text x="1425" y="370" text-anchor="middle" font-family="Anton" font-size="34" fill="#ffd6ec">{Vanilla|Vanille}</text><text x="1425" y="420" text-anchor="middle" font-family="Anton" font-size="34" fill="#b8f5d8">{Mint|Minze}</text>
<text x="1425" y="470" text-anchor="middle" font-family="Anton" font-size="34" fill="#fff" textLength="220" lengthAdjust="spacingAndGlyphs">{Snowman|Schneemann}</text><path d="M1310 458 L1540 474" stroke="#ff2a3d" stroke-width="7"/><text x="1425" y="545" text-anchor="middle" font-family="Anton" font-size="32" fill="#ffe100">{from March|ab März}</text></g>`);

const heatwave = svg(`<rect width="1600" height="900" fill="#ff6a1f"/>${burst(1270, 170, 28, '#ff8a1e', '#ffb000')}
<g class="ta-spin"><circle cx="1270" cy="170" r="150" fill="#ffd23a" ${o(10)}/></g><path d="M1170 140 h80 q0 46 -40 46 q-40 0 -40 -46 Z M1290 140 h80 q0 46 -40 46 q-40 0 -40 -46 Z M1250 148 h40" fill="${INK}" ${o(6)}/><path d="M1210 230 Q1270 280 1330 230" fill="none" ${o(9)}/>
<path d="M0 720 Q400 680 800 720 T1600 700 V900 H0 Z" fill="#e9c46a" ${o(8)}/><path d="M200 800 l40 -30 l30 20 l40 -26 M900 830 l30 -24 l40 14 l20 -30 M1300 790 l36 -20 l26 22" fill="none" stroke="#b8883a" stroke-width="6"/>
<g transform="translate(110 0)"><rect x="-26" y="120" width="52" height="560" rx="26" fill="#fff" ${o(9)}/><circle cx="0" cy="700" r="62" fill="#ff2a3d" ${o(9)}/><rect x="-11" y="110" width="22" height="580" fill="#ff2a3d"/><path d="M-22 120 q22 -40 44 0" fill="#ff2a3d" ${o(5)}/>
${[200, 300, 400, 500, 600].map((y) => `<path d="M26 ${y} h24" ${o(5)}/>`).join('')}<g transform="rotate(-8 140 190)"><rect x="60" y="150" width="170" height="80" fill="#fff" ${o(7)}/><text x="145" y="212" text-anchor="middle" font-family="Anton" font-size="58" fill="#ff2a3d">26 °C</text></g></g>
<g transform="translate(560 790)"><ellipse rx="190" ry="36" fill="#8fd6ff" ${o(8)}/><ellipse rx="130" ry="18" fill="#c8f0ff"/><path d="M-30 -6 L46 4 L-30 14 Z" fill="#ff8a1e" ${o(5)}/><circle cx="-90" cy="0" r="12" fill="${INK}"/><circle cx="80" cy="-8" r="10" fill="${INK}"/><path d="M110 8 L170 -30 M-130 0 L-180 -36" stroke="#6a3f1d" stroke-width="8" stroke-linecap="round"/></g>
<g transform="translate(1340 610)"><path d="M0 -320 V160" ${o(12)}/><path d="M-230 -260 Q0 -420 230 -260 Z" fill="#ff2a3d" ${o(9)}/><path d="M-80 -296 Q0 -330 80 -296 L0 -260 Z" fill="#fff" ${o(6)}/>
<path d="M-200 150 L-120 20 L60 20 L120 150 M-150 80 L90 80" fill="none" ${o(10)}/><path d="M-120 20 L60 20 L90 80 L-150 80 Z" fill="#2f8fe8" ${o(6)}/></g>
${bob(1, `<g transform="translate(860 660)"><rect x="-70" y="-40" width="140" height="80" rx="14" fill="#2b2b3a" ${o(7)}/><circle cx="-30" cy="0" r="22" fill="#9aa" ${o(5)}/><rect x="10" y="-16" width="44" height="12" fill="#ffd23a"/><path d="M-40 -40 L-60 -90" ${o(6)}/></g>`)}
${[[900, 560, 0], [980, 500, 1], [1060, 560, 2]].map(([x, y, i]) => bob(i + 2, `<path d="M${x} ${y} v-50 l26 -8 v50" fill="none" ${o(6)}/><circle cx="${x - 8}" cy="${y}" r="10" fill="${INK}"/><circle cx="${x + 18}" cy="${y - 8}" r="10" fill="${INK}"/>`, 'ta-rise')).join('')}
${[260, 360, 460].map((y, i) => `<path class="ta-wave" style="--i:${i}" d="M300 ${y} q60 -24 120 0 t120 0 t120 0 t120 0 t120 0" fill="none" stroke="#fff" stroke-width="7" opacity=".35"/>`).join('')}`);

const hitchhiker = svg(`<rect width="1600" height="900" fill="#8fd6ff"/><rect y="300" width="1600" height="300" fill="#bde9ff"/>
<path d="M980 520 L1140 330 L1260 450 L1380 300 L1520 470 L1600 420 V560 H980 Z" fill="#e9f6ff" ${o(7)}/><path d="M1100 380 L1140 330 L1180 372 M1340 350 L1380 300 L1420 352" fill="none" ${o(5)}/>
${[[220, 150, 1], [760, 90, 1.3], [1240, 170, 0.9]].map(([x, y, s], i) => `<g class="ta-drift" style="--i:${i}"><path transform="translate(${x} ${y}) scale(${s})" d="M-120 30 Q-120 -10 -80 -10 Q-70 -50 -20 -44 Q10 -80 60 -50 Q120 -50 120 0 Q140 30 100 30 Z" fill="#fff" ${o(7)}/></g>`).join('')}
<path d="M0 560 Q300 500 640 540 T1300 520 T1600 540 V900 H0 Z" fill="#7fc45a" ${o(8)}/>
<path d="M-40 900 L1180 555 L1240 555 L560 900 Z" fill="#4a4a5a" ${o(8)}/>${[0, 1, 2, 3, 4].map((i) => { const t = i / 5, x = 1210 - t * t * 1000, y = 555 + t * t * 345, w = 8 + t * 40; return `<path d="M${x} ${y} l${-w} ${w * 0.35}" stroke="#fff" stroke-width="${4 + t * 10}"/>`; }).join('')}
<path d="M-40 760 L1150 545" ${o(8)}/><path d="M-40 760 L1150 545" stroke="#c8ccd8" stroke-width="4"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => { const x = i * 170, y = 760 - (i * 170 + 40) * 0.18; return `<path d="M${x} ${y} v40" ${o(6)}/>`; }).join('')}
${[620, 680, 740].map((y, i) => `<path class="ta-wave" style="--i:${i}" d="M${200 + i * 60} ${y + 40} L${600 + i * 40} ${y - 50}" stroke="#fff" stroke-width="6" opacity=".7" stroke-linecap="round"/>`).join('')}
<g transform="translate(1380 0) scale(.86)"><path d="M0 1000 V360" ${o(12)}/><path d="M0 1000 V360" stroke="#9aa" stroke-width="5"/><g transform="rotate(-3)"><rect x="-150" y="230" width="300" height="170" rx="14" fill="#2f6fd0" stroke="#fff" stroke-width="8"/><rect x="-150" y="230" width="300" height="170" rx="14" fill="none" ${o(5)}/>
<text x="0" y="300" text-anchor="middle" font-family="Anton" font-size="56" fill="#fff">{NORTH|NORDEN}</text><text x="0" y="370" text-anchor="middle" font-family="Anton" font-size="52" fill="#ffe100">1 200 km</text></g>
<g transform="translate(-60 -330) rotate(4)"><path d="M-170 430 H120 L170 480 L120 530 H-170 Z" fill="#ffe100" ${o(7)}/><text x="-20" y="496" text-anchor="middle" font-family="Anton" font-size="38" fill="${INK}" textLength="250" lengthAdjust="spacingAndGlyphs">{EASTER BONFIRE|OSTERFEUER}</text></g></g>`);

const suitcase = svg(`<rect width="1600" height="900" fill="#d8dde8"/><path d="M0 0 H1600 V160 L0 220 Z" fill="#c3cad9"/>
${band(380, 88, 840, 120, '#5f6f99', '{LOST PROPERTY|FUNDBÜRO}', '#fff', -2)}
<g transform="translate(1440 210) rotate(3)"><rect x="-130" y="-70" width="260" height="150" rx="10" fill="${INK}" ${o(6)}/><text x="0" y="-26" text-anchor="middle" font-family="Anton" font-size="26" fill="#9aa" textLength="210" lengthAdjust="spacingAndGlyphs">{NOW SERVING|ES WIRD BEDIENT}</text><text class="ta-flicker" x="0" y="54" text-anchor="middle" font-family="Anton" font-size="76" fill="#ff2a3d">0047</text></g>
${[300, 520, 740].map((y) => `<path d="M0 ${y} L360 ${y - 30} M1240 ${y - 20} L1600 ${y - 50}" ${o(12)}/><path d="M0 ${y} L360 ${y - 30} M1240 ${y - 20} L1600 ${y - 50}" stroke="#8a5a2e" stroke-width="5"/>`).join('')}
${[[30, 300, 150, 110, '#ff8a1e'], [190, 290, 130, 130, '#2f8fe8'], [40, 520, 120, 150, '#4be07a'], [170, 500, 170, 110, '#b07aff'], [60, 740, 200, 120, '#ff2a3d'], [1270, 280, 140, 120, '#ffd23a'], [1420, 250, 150, 150, '#2a8a3e'], [1260, 500, 190, 110, '#ff5fa2'], [1460, 470, 120, 150, '#5f6f99'], [1290, 720, 150, 130, '#7a3f1d'], [1450, 690, 140, 150, '#19c8ff']].map(([x, y, w, h, c], i) =>
    `<g transform="rotate(${(i % 3) - 1} ${x} ${y})"><rect x="${x}" y="${(y as number) - (h as number)}" width="${w}" height="${h}" rx="14" fill="${c}" ${o(7)}/><path d="M${(x as number) + (w as number) / 2 - 24} ${(y as number) - (h as number)} v-18 h48 v18" fill="none" ${o(7)}/>${i % 2 ? `<circle cx="${(x as number) + 34}" cy="${(y as number) - 34}" r="16" fill="#fff" ${o(4)}/>` : `<rect x="${(x as number) + 18}" y="${(y as number) - 50}" width="54" height="28" fill="#fff" ${o(4)}/>`}</g>`).join('')}
<g transform="translate(1180 810) rotate(-8)"><path d="M0 0 V-260" ${o(9)}/><path d="M0 -260 Q-90 -250 -110 -170 Q-55 -200 0 -170 Q55 -200 110 -170 Q90 -250 0 -260 Z" fill="#ff2a3d" ${o(7)}/><path d="M0 0 q0 30 -30 30" fill="none" ${o(9)}/></g>
<g transform="translate(400 800)"><rect x="-50" y="-110" width="100" height="120" rx="16" fill="#c8f0ff" opacity=".8" ${o(7)}/><rect x="-56" y="-130" width="112" height="26" rx="6" fill="#ff8a1e" ${o(6)}/><path d="M-10 -80 L30 -20 L-10 -30 Z" fill="#ff8a1e" ${o(5)}/><text x="0" y="40" text-anchor="middle" font-family="Anton" font-size="30" fill="${INK}">{NOSE?|NASE?}</text></g>
<path d="M0 860 H1600" ${o(8)}/>`);

/** the airfield of the bonus stage: a sunny apron, a hangar for the rich, a windsock, a red carpet to nowhere */
const airfield = svg(`<rect width="1600" height="900" fill="#9fd0f4"/>${burst(1180, 120, 24, '#b4dcf8', '#9fd0f4')}
${[[260, 140, 1.1], [820, 80, 0.8]].map(([x, y, s], i) => `<g class="ta-drift" style="--i:${i}"><path transform="translate(${x} ${y}) scale(${s})" d="M-120 30 Q-120 -10 -80 -10 Q-70 -50 -20 -44 Q10 -80 60 -50 Q120 -50 120 0 Q140 30 100 30 Z" fill="#fff" ${o(7)}/></g>`).join('')}
<path d="M0 560 H1600 V900 H0 Z" fill="#6f7580" ${o(8)}/><path d="M0 600 Q800 580 1600 640" fill="none" stroke="#f2c230" stroke-width="18"/><path d="M0 760 H1600" stroke="#f2c230" stroke-width="12" stroke-dasharray="60 40"/>
<g transform="translate(1000 560)"><path d="M-330 0 V-170 Q0 -330 330 -170 V0 Z" fill="#b8c2cf" ${o(9)}/><rect x="-260" y="-150" width="520" height="150" fill="#22252e" ${o(7)}/>${[-200, -120, -40, 40, 120, 200].map((x) => `<path d="M${x} -150 V0" stroke="#3a3f4c" stroke-width="10"/>`).join('')}
<path d="M-150 -278 V-232 M150 -278 V-232" ${o(9)}/><rect x="-210" y="-330" width="420" height="52" fill="#1c2a4a" ${o(6)}/><text x="0" y="-292" text-anchor="middle" font-family="Anton" font-size="38" fill="#f2c230" textLength="380" lengthAdjust="spacingAndGlyphs">{EXECUTIVE HANGAR|EXECUTIVE HANGAR}</text></g>
<g transform="translate(220 560)"><path d="M0 0 V-330" ${o(10)}/><g class="ta-bob" style="--i:2"><path d="M0 -320 L210 -300 L210 -250 L0 -250 Z" fill="#ff6a1a" ${o(7)}/>${[50, 130].map((x) => `<path d="M${x} -315 L${x + 40} -312 L${x + 40} -251 L${x} -251 Z" fill="#fff"/>`).join('')}<path d="M0 -320 L210 -300 L210 -250 L0 -250 Z" fill="none" ${o(7)}/></g></g>
<path d="M560 900 L700 640 L780 640 L760 900 Z" fill="#c0182a" ${o(7)}/>${[[690, 660], [800, 660], [600, 860], [800, 860]].map(([x, y]) => `<path d="M${x} ${y} v-90" stroke="#d6a72c" stroke-width="12" stroke-linecap="round"/><circle cx="${x}" cy="${y - 92}" r="12" fill="#d6a72c" ${o(4)}/>`).join('')}
${band(1180, 700, 340, 90, INK, 'VIP', '#d6a72c', -3)}`);

export const EVENT_ART: Record<EventId, string> = { shop, indulgence, icecream, heatwave, hitchhiker, suitcase, airfield };

// ------------------------------------------------------------------------------------------------ rival dialogues
// The dialogue stands its two portraits left and right: the scene shows above their heads, between them under the VS
// and behind the text box. The red and blue halves of the versus screen lie over it as a tint.

/** the rail replacement bus: a stop that is a pole in a concrete block, a timetable of guesses on a post of its own
 *  (Karen always stands on the right, the timetable sits between her and the VS), and the bus, leaving */
const sev = svg(`<rect width="1600" height="900" fill="#d3dbe6"/><path d="M0 0 H1600 V170 Q1200 215 800 170 T0 190 Z" fill="#b7c2d1"/>
${[[300, 250, 1], [1290, 300, 0.85], [800, 105, 0.6]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-150 30 Q-150 -20 -90 -20 Q-70 -70 -10 -60 Q40 -100 90 -50 Q160 -50 150 30 Z" fill="#eef2f7" ${o(7)}/></g>`).join('')}
${Array.from({ length: 46 }, (_, i) => `<path d="M${(i * 173) % 1600} ${40 + ((i * 97) % 470)} l-12 30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>`).join('')}
<path d="M0 575 Q180 500 420 545 T880 530 T1300 505 T1600 550 V620 H0 Z" fill="#8fa38a" ${o(6)}/>
<path d="M0 575 H1600 V900 H0 Z" fill="#a9b77e" ${o(6)}/>${[-900, -560, -260, 260, 560, 900].map((d) => `<path d="M800 580 L${800 + d * 1.9} 900" stroke="#8a7a4a" stroke-width="7" opacity=".55"/>`).join('')}
<path d="M782 576 L818 576 L1380 900 L220 900 Z" fill="#6f7480" ${o(6)}/>${[[600, 4, 14], [650, 7, 30], [730, 11, 56], [840, 16, 90]].map(([y, w, h]) => `<rect x="${800 - w / 2}" y="${y}" width="${w}" height="${h}" fill="#fffbd6"/>`).join('')}
<g transform="translate(800 566)">${[0, 1, 2].map((i) => `<circle class="ta-rise" style="--i:${i * 2}" cx="${-62 - i * 16}" cy="${-8 - i * 10}" r="${12 + i * 6}" fill="#9aa3ad" opacity=".75"/>`).join('')}
<rect x="-60" y="-96" width="120" height="96" rx="12" fill="#ffd23a" ${o(6)}/><rect x="-47" y="-84" width="94" height="34" rx="5" fill="#8fd6ff" ${o(4)}/><path d="M-40 -80 l14 0 l-20 26 l-10 0 Z" fill="#fff" opacity=".7"/>
<rect x="-38" y="-44" width="76" height="20" fill="${INK}"/><text x="0" y="-28" text-anchor="middle" font-family="Anton" font-size="17" fill="#ffb000" letter-spacing="2">SEV</text>
<rect x="-55" y="-20" width="14" height="12" fill="#ff2a3d" ${o(3)}/><rect x="41" y="-20" width="14" height="12" fill="#ff2a3d" ${o(3)}/><rect x="-52" y="-2" width="22" height="10" fill="${INK}"/><rect x="30" y="-2" width="22" height="10" fill="${INK}"/></g>
<path d="M588 150 V900" ${o(16)}/><path d="M588 150 V900" stroke="#c9d1db" stroke-width="7"/>
<g transform="translate(588 830)"><path d="M-80 -60 H80 L92 70 H-92 Z" fill="#b8bec7" ${o(7)}/><path d="M-60 -30 H-10 M20 0 H70 M-70 30 H0" stroke="#8a929e" stroke-width="5"/></g>
<g transform="translate(588 180) rotate(-6)"><rect x="-100" y="-74" width="200" height="132" rx="18" fill="#ffd23a" ${o(8)}/><rect x="-82" y="-58" width="164" height="100" rx="10" fill="#fffdf6" ${o(5)}/>
<text x="0" y="16" text-anchor="middle" font-family="Anton" font-size="78" fill="${INK}" letter-spacing="4">SEV</text>
<g transform="translate(0 92)"><rect x="-96" y="-22" width="192" height="40" fill="#fffdf6" ${o(6)}/><text x="0" y="8" text-anchor="middle" font-family="Anton" font-size="24" fill="${INK}" textLength="170" lengthAdjust="spacingAndGlyphs">{REPLACEMENT STOP|ERSATZHALTESTELLE}</text></g></g>
<g transform="translate(985 0)"><path d="M0 220 V560" ${o(12)}/><path d="M0 220 V560" stroke="#c9d1db" stroke-width="5"/>
<g transform="translate(0 160) rotate(3) scale(.84)"><rect x="-92" y="-104" width="184" height="196" rx="6" fill="#4a5466" ${o(7)}/><rect x="-78" y="-90" width="156" height="168" fill="#fffdf6" ${o(4)}/><path d="M-78 -90 L-30 -90 L-78 -20 Z" fill="#fff" opacity=".5"/>
<text x="0" y="-56" text-anchor="middle" font-family="Anton" font-size="28" fill="${INK}" textLength="128" lengthAdjust="spacingAndGlyphs">{TIMETABLE|FAHRPLAN}</text><path d="M-62 -44 H62" ${o(4)}/>
${['7:00', '8:00', '9:00'].map((h, i) => `<text x="-62" y="${-12 + i * 30}" font-family="Anton" font-size="24" fill="${INK}">{approx.|ca.} ${h}</text>`).join('')}
<text x="-6" y="70" text-anchor="middle" font-family="Anton" font-size="28" fill="#e01b1b" transform="rotate(-8 -6 70)">{or so|oder so}</text></g></g>
<path d="M0 0 H905 L690 900 H0 Z" fill="#ff3a24" opacity=".13"/><path d="M905 0 H1600 V900 H690 Z" fill="#2f6fe8" opacity=".13"/><path d="M905 0 L690 900" stroke="#fff" stroke-width="12"/>`);
/** the scenes behind the rival dialogue, by the tag of the stop; the others keep the plain versus screen */
export const STOP_ART: Partial<Record<StopTag, string>> = { sev };

// ------------------------------------------------------------------------------------------------ endings
// The left half lies under the text and a dark veil; the scene and the traveller stand on the right.

const own = (`<rect width="1600" height="900" fill="#0d1838"/><path d="M0 0 H1600 V380 Q800 300 0 380 Z" fill="#101f48"/>
${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 389) % 1600}" cy="${(i * 97) % 360}" r="${2 + (i % 3)}" fill="#fff" opacity=".7"/>`).join('')}
<circle cx="1420" cy="140" r="56" fill="#fffbd6" ${o(7)}/><circle cx="1444" cy="128" r="50" fill="#101f48"/>
<path d="M0 560 L120 560 L120 470 L190 420 L260 470 L260 560 L360 560 L360 500 L430 450 L500 500 L500 560 L700 560 L700 440 L740 400 L780 440 L780 560 L1600 560 V900 H0 Z" fill="#0a1230" ${o(6)}/>
<rect x="400" y="480" width="26" height="30" fill="#ffd23a"/><rect x="150" y="490" width="22" height="26" fill="#ffd23a"/>
<g transform="translate(740 380)"><circle r="44" fill="#fffdf6" ${o(6)}/><path d="M0 0 V-30 M0 0 H22" ${o(6)}/><text y="80" text-anchor="middle" font-family="Anton" font-size="34" fill="#8fd6ff">3:00</text></g>
<path d="M0 700 Q400 640 800 690 T1600 660 V900 H0 Z" fill="#dfe9f7" ${o(8)}/>
<g transform="translate(1180 760)">${[[-260, 0, -18], [-140, -30, 12], [0, -50, -6], [140, -20, 16], [250, 10, -10], [-180, -110, 8], [60, -120, -14], [-50, -180, 4]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-120 0 L0 -60 L120 0 Z" fill="#4f6a3a" ${o(7)}/><path d="M-80 -6 L0 -40 L80 -6" fill="none" stroke="#7a5a2e" stroke-width="5"/><path d="M-150 0 H150" ${o(10)}/><path d="M-150 0 H150" stroke="#7a3f1d" stroke-width="4"/></g>`).join('')}
${Array.from({ length: 9 }, (_, i) => `<circle class="ta-glow" style="--i:${i}" cx="${-200 + i * 50}" cy="${20 - (i % 3) * 14}" r="${8 + (i % 3) * 4}" fill="${i % 2 ? '#ff8a1e' : '#ffd23a'}"/>`).join('')}
${[0, 1, 2].map((i) => `<path class="ta-rise" style="--i:${i * 3}" d="M${-120 + i * 110} -200 q-30 -60 0 -120 t0 -120" fill="none" stroke="#5a6688" stroke-width="16" stroke-linecap="round" opacity=".55"/>`).join('')}</g>
<g transform="translate(650 770)"><path d="M0 0 V-40" stroke="#2f7a3a" stroke-width="7"/><path d="M0 -40 q-20 -20 -6 -60 q6 22 6 60 q0 -38 6 -60 q14 40 -6 60" fill="#b07aff" ${o(4)}/></g>
`);

const bernd = (`<rect width="1600" height="900" fill="#c8d3b8"/><path d="M0 0 H1600 V90 H0 Z" fill="#aab79a" ${o(6)}/>
${[300, 900, 1400].map((x) => `<rect x="${x - 120}" y="20" width="240" height="30" fill="#fffbd6" ${o(5)}/><rect class="ta-flicker" style="--i:${x % 7}" x="${x - 110}" y="26" width="220" height="18" fill="#fff"/>`).join('')}
<path d="M0 780 H1600 V900 H0 Z" fill="#8a8f7a" ${o(8)}/>
<g transform="translate(880 88) scale(.92)"><rect width="380" height="250" fill="#2a2f3a" ${o(9)}/><rect x="14" y="14" width="352" height="222" fill="#fffdf6"/><path d="M60 200 L110 120 L150 170 L190 90 L240 180 L300 200 Z" fill="#ff8a1e" ${o(5)}/><text x="190" y="60" text-anchor="middle" font-family="Anton" font-size="28" fill="${INK}">{EASTER BONFIRE|OSTERFEUER}</text>
<g transform="rotate(-14 190 140)"><rect x="40" y="96" width="300" height="88" rx="10" fill="none" stroke="#e01b1b" stroke-width="9"/><text x="190" y="164" text-anchor="middle" font-family="Anton" font-size="62" fill="#e01b1b" textLength="270" lengthAdjust="spacingAndGlyphs">{REJECTED|ABGELEHNT}</text></g></g>
${[[1430, 330], [1430, 560]].map(([x, y]) => `<g transform="translate(${x} ${y})"><rect x="-90" y="0" width="180" height="${900 - y - 120}" fill="#9aa3ad" ${o(8)}/>${[0, 1, 2].map((k) => `<rect x="-70" y="${20 + k * 70}" width="140" height="56" fill="#b8c0c8" ${o(5)}/><rect x="-24" y="${36 + k * 70}" width="48" height="12" fill="#fffdf6" ${o(3)}/>`).join('')}</g>`).join('')}
<g transform="translate(1100 780)"><rect x="-230" y="-200" width="460" height="200" rx="18" fill="#f4f8ff" ${o(9)}/><path d="M-240 -200 L-220 -300 L220 -300 L240 -200 Z" fill="#dfe9f7" ${o(8)}/><rect x="-200" y="-150" width="400" height="60" fill="#8fd6ff" ${o(5)}/>
<text x="0" y="-108" text-anchor="middle" font-family="Anton" font-size="34" fill="${INK}" textLength="360" lengthAdjust="spacingAndGlyphs">{CHEST FREEZER · DEPT 3B|TIEFKÜHLTRUHE · AMT 3B}</text>
${[0, 1, 2].map((i) => `<path class="ta-rise" style="--i:${i * 2}" d="M${-120 + i * 120} -310 q-20 -40 0 -80 t0 -80" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".7"/>`).join('')}</g>
${[[740, 780, 7], [810, 780, 11], [880, 780, 5]].map(([x, y, n]) => Array.from({ length: n as number }, (_, k) => `<rect x="${(x as number) - 40 + (k % 2) * 4}" y="${(y as number) - 22 * (k + 1)}" width="80" height="22" fill="#fffdf6" ${o(4)}/>`).join('')).join('')}
<g transform="translate(612 652) rotate(2) scale(.86)"><rect width="300" height="150" fill="#fffdf6" ${o(7)}/><text x="150" y="50" text-anchor="middle" font-family="Anton" font-size="30" fill="${INK}" textLength="260" lengthAdjust="spacingAndGlyphs">{OFFICE HOURS|SPRECHZEITEN}</text><text x="150" y="100" text-anchor="middle" font-family="Anton" font-size="34" fill="#e01b1b" textLength="260" lengthAdjust="spacingAndGlyphs">{TUESDAYS|DIENSTAGS} 9:00–9:15</text><text x="150" y="134" text-anchor="middle" font-family="Anton" font-size="22" fill="#5a6070">{(not this Tuesday)|(nicht diesen Dienstag)}</text></g>`);

const karen = (`<rect width="1600" height="900" fill="#cfe6ff"/>
<g transform="translate(1210 150) scale(.82) rotate(-6)"><rect x="-330" y="-90" width="660" height="180" rx="20" fill="#fffdf6" ${o(9)}/>${[0, 1, 2, 3, 4].map((i) => `<path transform="translate(${-240 + i * 120} 0) scale(2.2)" d="M0 -22 L6.5 -7 L22 -6 L10 4 L14 20 L0 11 L-14 20 L-10 4 L-22 -6 L-6.5 -7 Z" fill="${i ? '#fffdf6' : '#ffc93c'}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`).join('')}</g>
<path d="M0 640 H1600 V900 H0 Z" fill="#7fc45a" ${o(8)}/><path d="M0 700 H1600" stroke="#5aa83e" stroke-width="10"/><path d="M0 760 H1600 V820 H0 Z" fill="#9aa3ad" ${o(6)}/>
${[0, 1, 2, 3, 4, 5].map((i) => { const x = 40 + i * 270, c = ['#ffd6ec', '#d6ecff', '#fff3c4', '#e3d6ff', '#d6ffe6', '#ffe0cc'][i]; return `<g transform="translate(${x} 640)"><rect x="0" y="-200" width="220" height="200" fill="${c}" ${o(7)}/><path d="M-20 -200 L110 -310 L240 -200 Z" fill="#b84a3a" ${o(7)}/><rect x="80" y="-90" width="60" height="90" fill="#7a3f1d" ${o(5)}/><rect x="22" y="-160" width="50" height="46" fill="#8fd6ff" ${o(5)}/><rect x="148" y="-160" width="50" height="46" fill="#8fd6ff" ${o(5)}/><rect x="-10" y="-30" width="240" height="40" rx="18" fill="#3f8a3a" ${o(6)}/></g>`; }).join('')}
<g transform="translate(1470 700) scale(.8)"><path d="M0 0 V120" ${o(10)}/><rect x="-70" y="-70" width="140" height="80" rx="30" fill="#2f6fd0" ${o(8)}/><path d="M60 -60 V-110 h40 v24 h-40" fill="#ff2a3d" ${o(5)}/>
${bob(0, `<g transform="rotate(-12 0 -150)"><rect x="-150" y="-260" width="300" height="190" fill="#fffdf6" ${o(8)}/><path d="M-150 -260 L0 -170 L150 -260" fill="none" ${o(6)}/><text x="0" y="-120" text-anchor="middle" font-family="Anton" font-size="34" fill="#e01b1b" textLength="250" lengthAdjust="spacingAndGlyphs">{GESTURE OF GOODWILL|AUS KULANZ}</text><text x="0" y="-84" text-anchor="middle" font-family="Anton" font-size="24" fill="${INK}" textLength="270" lengthAdjust="spacingAndGlyphs">{−10 % on the next ice age|−10 % auf die nächste Eiszeit}</text></g>`)}</g>
<g transform="translate(720 700) rotate(-4)"><path d="M0 40 V120" ${o(8)}/><rect x="-130" y="-30" width="260" height="80" fill="#fffdf6" ${o(7)}/><text x="0" y="22" text-anchor="middle" font-family="Anton" font-size="34" fill="#e01b1b" textLength="220" lengthAdjust="spacingAndGlyphs">{PRIVATE · NO SPRING|PRIVAT · KEIN FRÜHLING}</text></g>`);

const harry = (`<defs><pattern id="ta-grid" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0 H0 V80" fill="none" stroke="#1a3a2a" stroke-width="3"/></pattern></defs>
<rect width="1600" height="900" fill="#06140f"/><rect width="1600" height="900" fill="url(#ta-grid)"/>
${Array.from({ length: 16 }, (_, i) => { const x = 640 + i * 58, up = i % 4 !== 2, base = 720 - i * 34 - (i % 3) * 18, h = 40 + (i % 4) * 22; return `<path d="M${x} ${base - h - 26} V${base + 26}" stroke="${up ? '#1fe07a' : '#ff2a3d'}" stroke-width="5"/><rect x="${x - 16}" y="${base - h}" width="32" height="${h}" fill="${up ? '#1fe07a' : '#ff2a3d'}" ${o(4)}/>`; }).join('')}
<path d="M600 760 L760 690 L860 710 L980 560 L1080 590 L1200 420 L1300 450 L1420 230 L1560 120" fill="none" stroke="${INK}" stroke-width="22" stroke-linejoin="round"/><path class="ta-glow" d="M600 760 L760 690 L860 710 L980 560 L1080 590 L1200 420 L1300 450 L1420 230 L1560 120" fill="none" stroke="#1fe07a" stroke-width="12" stroke-linejoin="round"/>
<path d="M1560 120 l-70 6 l46 52 Z" fill="#1fe07a" ${o(6)}/>
<path d="M600 160 L800 210 L960 320 L1100 380 L1240 520 L1380 600 L1560 700" fill="none" stroke="#8fd6ff" stroke-width="10" stroke-dasharray="26 16"/>
<g transform="translate(1180 130) rotate(-4)"><rect x="-200" y="-56" width="400" height="112" fill="${INK}" stroke="#1fe07a" stroke-width="7"/><text x="0" y="26" text-anchor="middle" font-family="Anton" font-size="70" fill="#1fe07a" textLength="360" lengthAdjust="spacingAndGlyphs">{$COAL|$KOHLE} ▲ 4000 %</text></g>
<g transform="translate(1340 770) rotate(3)"><rect x="-200" y="-46" width="400" height="92" fill="${INK}" stroke="#8fd6ff" stroke-width="6"/><text x="0" y="22" text-anchor="middle" font-family="Anton" font-size="52" fill="#8fd6ff" textLength="360" lengthAdjust="spacingAndGlyphs">{GLACIER|GLETSCHER} ▼ 99 %</text></g>
<g transform="rotate(-2 800 880)"><rect x="-20" y="840" width="1640" height="70" fill="#ffc93c" ${o(7)}/><text class="ta-ticker" x="0" y="890" font-family="Anton" font-size="42" fill="${INK}">{$COAL +4000 % · GLACIER −99 % · EASTER BONFIRE SOLD OUT · SOFT LANDING · $COAL +4000 % · GLACIER −99 % ·|$KOHLE +4000 % · GLETSCHER −99 % · OSTERFEUER AUSVERKAUFT · SANFTE LANDUNG · $KOHLE +4000 % · GLETSCHER −99 % ·}</text></g>`);

const frostine = (`<rect width="1600" height="900" fill="#3a0d3e"/><path d="M0 0 H1600 V900 Z" fill="#5a1460"/><path d="M700 0 H1600 V900 H1100 Z" fill="#7a1170"/>
<circle class="ta-glow" cx="1180" cy="430" r="330" fill="none" stroke="#fff" stroke-width="90" opacity=".25"/><circle cx="1180" cy="430" r="300" fill="none" stroke="${INK}" stroke-width="78"/><circle cx="1180" cy="430" r="300" fill="none" stroke="#fffdf6" stroke-width="60"/>
<path d="M1180 730 V900 M1080 900 L1180 820 L1280 900" ${o(14)} fill="none"/>
<g transform="translate(1290 110) rotate(4)"><rect x="-140" y="-40" width="280" height="80" rx="40" fill="#ff2a3d" ${o(7)}/><circle class="ta-flicker" cx="-90" cy="0" r="16" fill="#fff"/><text x="20" y="22" text-anchor="middle" font-family="Anton" font-size="56" fill="#fff">LIVE</text></g>
<g transform="translate(860 120) rotate(-3)"><rect x="-150" y="-40" width="300" height="80" rx="16" fill="${INK}" ${o(5)}/><text x="0" y="22" text-anchor="middle" font-family="Anton" font-size="46" fill="#fff" textLength="250" lengthAdjust="spacingAndGlyphs">{2.1M VIEWS|2,1 MIO. AUFRUFE}</text></g>
${[[640, 560, 0], [760, 700, 1], [700, 400, 2], [1520, 600, 3], [1460, 760, 4], [600, 760, 5]].map(([x, y, i]) => bob(i, `<path transform="translate(${x} ${y}) scale(1.7)" d="M0 12 C-20 -2 -26 -16 -14 -24 C-6 -29 0 -22 0 -18 C0 -22 6 -29 14 -24 C26 -16 20 -2 0 12 Z" fill="#ff5fa2" ${o(3)}/>`, 'ta-rise')).join('')}
<path d="M560 820 H900" ${o(12)}/><path d="M560 820 H900" stroke="#c07a4a" stroke-width="5"/>
${[610, 700, 790, 870].map((x, i) => `<g transform="translate(${x} 816)"><rect x="-34" y="-96" width="68" height="96" rx="10" fill="#dff4ff" opacity=".9" ${o(6)}/><rect x="-38" y="-112" width="76" height="22" rx="5" fill="#ff5fa2" ${o(5)}/><circle cx="0" cy="-40" r="18" fill="#fff"/>${i % 2 ? '' : `<g transform="rotate(-24 0 -50)"><rect x="-60" y="-66" width="120" height="30" fill="#ffe100" ${o(4)}/><text x="0" y="-44" text-anchor="middle" font-family="Anton" font-size="20" fill="#ff2a3d" textLength="104" lengthAdjust="spacingAndGlyphs">{SOLD OUT|AUSVERKAUFT}</text></g>`}</g>`).join('')}
<g transform="translate(740 650) rotate(-6)"><rect x="-90" y="-30" width="180" height="60" fill="#fffdf6" ${o(6)}/><text x="0" y="18" text-anchor="middle" font-family="Anton" font-size="40" fill="${INK}">{49.99|49,99}</text></g>`);

const klaus = (`<rect width="1600" height="900" fill="#13204a"/>${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 433) % 1600}" cy="${(i * 113) % 300}" r="${2 + (i % 3)}" fill="#fff" opacity=".6"/>`).join('')}
<path d="M0 420 Q400 380 800 410 T1600 400" fill="none" stroke="${INK}" stroke-width="5"/>${Array.from({ length: 14 }, (_, i) => `<circle class="ta-glow" style="--i:${i}" cx="${60 + i * 115}" cy="${418 - Math.sin(i / 2) * 12}" r="16" fill="${['#ffd23a', '#ff5fa2', '#4be07a', '#19c8ff'][i % 4]}" ${o(4)}/>`).join('')}
<path d="M0 690 Q600 640 1200 690 T1600 680 V900 H0 Z" fill="#2f4a2a" ${o(8)}/>
<g transform="translate(1130 690)">${[[-260, -20, -24], [-160, -80, -12], [-40, -130, -4], [80, -110, 10], [200, -60, 20], [280, -10, 30], [-120, -190, 30], [60, -200, -30], [-20, -270, 4]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-140" y="-16" width="280" height="32" rx="14" fill="#8a5a2e" ${o(7)}/><circle cx="-140" cy="0" r="16" fill="#d8a46a" ${o(5)}/></g>`).join('')}</g>
<ellipse cx="1100" cy="770" rx="440" ry="70" fill="#ffc93c" ${o(8)}/><ellipse cx="1000" cy="756" rx="120" ry="16" fill="#fff6c8" opacity=".9"/><ellipse cx="1300" cy="780" rx="70" ry="10" fill="#fff6c8" opacity=".8"/>
${[[780, 700], [1420, 700], [1180, 640]].map(([x, y]) => `<path d="M${x} ${y} q8 40 0 74" fill="none" stroke="#ffc93c" stroke-width="10" stroke-linecap="round"/>`).join('')}
${[[1130, 130, -6, '{HANDS OFF WINTER|FINGER WEG VOM WINTER}'], [1380, 330, 7, '{NO FIRE|KEIN FEUER}']].map(([x, y, r, t]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.86)"><path d="M-150 60 V300 M150 60 V300" ${o(9)}/><rect x="-200" y="-60" width="400" height="130" fill="#fffdf6" ${o(8)}/><text x="0" y="28" text-anchor="middle" font-family="Anton" font-size="56" fill="#e01b1b" textLength="350" lengthAdjust="spacingAndGlyphs">${t}</text></g>`).join('')}
<g transform="translate(1455 520) rotate(8)"><rect x="-70" y="-80" width="140" height="150" fill="#fffdf6" ${o(7)}/><rect x="-70" y="-80" width="140" height="44" fill="#e01b1b" ${o(7)}/><text x="0" y="-48" text-anchor="middle" font-family="Anton" font-size="32" fill="#fff">{MAY|MAI}</text><text x="0" y="40" text-anchor="middle" font-family="Anton" font-size="74" fill="${INK}">31</text></g>`);

const steve = (`<rect width="1600" height="900" fill="#120a24"/><path d="M0 760 H1600 V900 H0 Z" fill="#1d1236" ${o(6)}/>
<path class="ta-rgb" d="M0 90 H1600" stroke-width="16" stroke="#ff2a3d"/><path class="ta-rgb" style="--i:3" d="M0 760 H1600" stroke-width="12" stroke="#19c8ff"/>
${[[950, 110, -3], [1190, 95, 0], [1430, 115, 3]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.86)"><rect x="-140" y="0" width="280" height="170" rx="8" fill="#0b0716" ${o(8)}/><rect x="-126" y="14" width="252" height="142" fill="${['#2a1060', '#13204a', '#3a0d3e'][i]}"/>${i === 0 ? `<rect x="-110" y="30" width="80" height="34" rx="6" fill="#ff2a3d"/><text x="-70" y="56" text-anchor="middle" font-family="Anton" font-size="24" fill="#fff">LIVE</text><text x="50" y="58" text-anchor="middle" font-family="Anton" font-size="26" fill="#fff" textLength="130" lengthAdjust="spacingAndGlyphs">{11 VIEWERS|11 ZUSCHAUER}</text><text x="0" y="120" text-anchor="middle" font-family="Anton" font-size="24" fill="#9aa" textLength="220" lengthAdjust="spacingAndGlyphs">{(9 of them bots)|(9 davon Bots)}</text>` : i === 1 ? `<text x="0" y="62" text-anchor="middle" font-family="Anton" font-size="30" fill="#ffe100" textLength="230" lengthAdjust="spacingAndGlyphs">{REPORT: THE SUN|MELDUNG: DIE SONNE}</text><text x="0" y="100" text-anchor="middle" font-family="Anton" font-size="24" fill="#fff" textLength="230" lengthAdjust="spacingAndGlyphs">{REASON: CHEATING|GRUND: CHEATEN}</text><text class="ta-flicker" x="0" y="138" text-anchor="middle" font-family="Anton" font-size="26" fill="#ff5a1f" textLength="200" lengthAdjust="spacingAndGlyphs">{PENDING…|IN BEARBEITUNG …}</text>` : `<text x="-100" y="52" font-family="Anton" font-size="24" fill="#4be07a">bot_7: gg</text><text x="-100" y="88" font-family="Anton" font-size="24" fill="#19c8ff">bot_3: gg</text><text x="-100" y="124" font-family="Anton" font-size="24" fill="#ffe100" textLength="200" lengthAdjust="spacingAndGlyphs">{mum: dinner|Mama: Essen}</text>`}</g>`).join('')}
<g transform="translate(1180 900) scale(.82)"><path d="M-40 0 L-120 -10 M40 0 L120 -10 M0 0 V-120" ${o(12)}/><path d="M-200 -170 Q-220 -620 -120 -700 L120 -700 Q220 -620 200 -170 Z" fill="#e01b1b" ${o(10)}/><path d="M-120 -650 L120 -650 L100 -220 L-100 -220 Z" fill="${INK}"/>
<path d="M-60 -600 L60 -600 L50 -270 L-50 -270 Z" fill="#e01b1b" opacity=".85"/><path d="M-260 -300 Q-280 -200 -200 -170 L-180 -330 Z M260 -300 Q280 -200 200 -170 L180 -330 Z" fill="#2b2b3a" ${o(8)}/><rect x="-230" y="-220" width="460" height="80" rx="30" fill="#2b2b3a" ${o(9)}/></g>
<g transform="translate(720 720)"><rect x="-32" y="-110" width="64" height="110" rx="12" fill="#4be07a" ${o(6)}/><text x="0" y="-48" text-anchor="middle" font-family="Anton" font-size="22" fill="${INK}" transform="rotate(-90 0 -56)">RAGE JUICE</text></g>
<g transform="translate(1500 640)"><path d="M-60 -100 h120 q0 90 -60 100 q-60 -10 -60 -100 Z" fill="#ffc93c" ${o(7)}/><path d="M-20 0 h40 v50 h40 v24 h-120 v-24 h40 Z" fill="#ffc93c" ${o(6)}/><text x="0" y="-50" text-anchor="middle" font-family="Anton" font-size="34" fill="${INK}">#1</text></g>`);

const bunny = (`<rect width="1600" height="900" fill="#2a1240"/><path d="M0 0 H1600 V560 H0 Z" fill="#4a1a48"/><circle cx="1150" cy="560" r="560" fill="#ff8a1e" opacity=".28"/><circle cx="1150" cy="560" r="380" fill="#ffd23a" opacity=".22"/>
<path d="M0 680 Q500 620 1000 680 T1600 660 V900 H0 Z" fill="#3f7a3a" ${o(8)}/>
<g transform="translate(1150 690)"><path d="M-300 0 L-80 -120 M300 0 L80 -120 M-200 0 L0 -150 M200 0 L0 -150" ${o(26)}/><path d="M-300 0 L-80 -120 M300 0 L80 -120 M-200 0 L0 -150 M200 0 L0 -150" stroke="#7a3f1d" stroke-width="14"/>
<g class="ta-fire"><path d="M-260 -10 Q-280 -200 -150 -300 Q-160 -200 -80 -220 Q-110 -380 0 -520 Q40 -380 110 -330 Q120 -240 180 -280 Q300 -180 260 -10 Z" fill="#ff5a1f" ${o(9)}/><path d="M-160 -20 Q-170 -150 -60 -230 Q-40 -150 0 -180 Q20 -300 60 -360 Q120 -250 120 -160 Q170 -170 170 -20 Z" fill="#ffb000"/><path d="M-60 -20 Q-80 -110 0 -170 Q60 -110 60 -20 Z" fill="#fff6b0"/></g>
${Array.from({ length: 10 }, (_, i) => `<circle class="ta-rise" style="--i:${i}" cx="${-200 + i * 44}" cy="${-300 - (i % 4) * 60}" r="${5 + (i % 3) * 2}" fill="#ffd23a"/>`).join('')}</g>
${[[640, 760, '#ff5fa2'], [760, 800, '#19c8ff'], [880, 770, '#ffe100'], [1420, 780, '#4be07a'], [1530, 740, '#b07aff'], [560, 820, '#ff8a1e'], [1000, 830, '#fff']].map(([x, y, c], i) => `<g transform="rotate(${(i % 2 ? 1 : -1) * 12} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="34" ry="44" fill="${c}" ${o(6)}/><path d="M${(x as number) - 30} ${(y as number) - 6} q15 -12 30 0 t30 0" fill="none" stroke="${INK}" stroke-width="5"/></g>`).join('')}
<g transform="translate(1150 175) scale(.9) rotate(-5)"><rect x="-220" y="-70" width="440" height="140" fill="#fffdf6" ${o(8)}/><text x="0" y="-12" text-anchor="middle" font-family="Anton" font-size="50" fill="#e01b1b" textLength="380" lengthAdjust="spacingAndGlyphs">{OUT OF OFFICE|ABWESEND}</text><text x="0" y="44" text-anchor="middle" font-family="Anton" font-size="36" fill="${INK}" textLength="380" lengthAdjust="spacingAndGlyphs">{back next Easter|zurück nächstes Ostern}</text></g>
<g transform="translate(1480 380)"><path d="M-70 -40 L-40 -100 L0 -50 L40 -100 L70 -40 Z" fill="#ffc93c" ${o(7)}/><circle cx="-40" cy="-100" r="10" fill="#ff2a3d" ${o(4)}/><circle cx="40" cy="-100" r="10" fill="#19c8ff" ${o(4)}/></g>`);

/** the colour of each traveller's ending, the scene, and where the traveller stands in it (x, y, size of the portrait) */
const ENDINGS: Record<string, { c: string; back: string; front?: string; at: [number, number, number] }> = {
  own: { c: '#8fd6ff', back: own, front: flakes(36, 3), at: [940, 300, 520] }, bernd: { c: '#e01b1b', back: bernd, at: [860, 360, 540] }, karen: { c: '#b07aff', back: karen, at: [800, 340, 560] },
  harry: { c: '#1fe07a', back: harry, at: [860, 330, 540] }, frostine: { c: '#ff5fa2', back: frostine, at: [930, 200, 500] }, klaus: { c: '#ffc93c', back: klaus, at: [860, 330, 520] },
  steve: { c: '#a64bff', back: steve, at: [930, 330, 520] }, bunny: { c: '#ff8a1e', back: bunny, at: [880, 340, 540] },
};
export const endingColour = (who: string): string => (ENDINGS[who] ?? ENDINGS.own).c;
/** the ending of a traveller: the scene, the traveller (portrait at `href`, with a bold outline), what stands in front */
export function endingArt(who: string, href: string): string {
  const e = ENDINGS[who] ?? ENDINGS.own, [x, y, s] = e.at;
  const ink = `<filter id="ta-ink" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/><feFlood flood-color="${INK}"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  return svg(`<defs>${ink}</defs>${e.back}<image class="ta-who" href="${href}" x="${x}" y="${y}" width="${s}" height="${s}" filter="url(#ta-ink)"/>${e.front ?? ''}`);
}
