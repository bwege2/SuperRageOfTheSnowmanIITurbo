// Ranks on the screen: a badge per rank (drawn here), the card after a match that counts, stamps for promotion and demotion.
import { audio } from '../audio/engine.ts';
import { t, tr } from '../game/lang.ts';
import { progress, rankOf, RANKS, score, settle, THAW_PER_SEASON, type RankChange, type RankWhy } from '../game/ranks.ts';
import { persist, save } from '../game/save.ts';
import { app } from './app.ts';
import { div, h, span } from './dom.ts';
import './m7.css';

/** the emblems: a hexagon in the colour of the rank with its own sign */
const HEX = 'M32 3 57 17.5v29L32 61 7 46.5v-29z';
const flake = (r: number, w: number, branch: boolean) => [0, 60, 120].map((a) => `<g transform="rotate(${a} 32 32)"><path d="M32 ${32 - r}V${32 + r}" stroke-width="${w}"/>${branch ? `<path d="M26 ${32 - r * 0.62} 32 ${32 - r * 0.42} 38 ${32 - r * 0.62}M26 ${32 + r * 0.62} 32 ${32 + r * 0.42} 38 ${32 + r * 0.62}" stroke-width="${w * 0.75}" fill="none"/>` : ''}</g>`).join('');
const SIGN: string[] = [
  // slush: a grey-brown puddle with a drip
  `<path d="${HEX}" fill="#6f6556"/><path d="M14 40c2-6 10-7 14-5 3-4 12-5 16 0 5-1 9 3 7 7-2 5-12 6-19 5-8 1-20 0-18-7z" fill="#a39581"/><path d="M30 22c0 4-3 6-3 9a3 3 0 0 0 6 0c0-3-3-5-3-9z" fill="#c9bfae"/>`,
  // powder: a thin flake on light blue
  `<path d="${HEX}" fill="#7cc7f2"/><g stroke="#fff" stroke-linecap="round">${flake(17, 3.2, false)}</g><circle cx="32" cy="32" r="3.5" fill="#fff"/>`,
  // fresh snow: a full flake with branches, white on deep blue
  `<path d="${HEX}" fill="#2f8fe8"/><g stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${flake(19, 3.6, true)}</g><circle cx="47" cy="17" r="2" fill="#fff"/><circle cx="16" cy="45" r="1.6" fill="#fff"/>`,
  // firn: old grains, packed
  `<path d="${HEX}" fill="#a8b4bd"/>${[[24, 26, 6], [37, 24, 7], [30, 37, 7.5], [43, 37, 5.5], [20, 39, 5], [33, 48, 4.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#eef2f0" stroke="#7c8a94" stroke-width="1.6"/>`).join('')}`,
  // glacier: a tongue of ice between two peaks
  `<path d="${HEX}" fill="#1d8f9e"/><path d="M8 46 22 22l8 12 7-14 19 26-24 14z" fill="#b8f3f6"/><path d="M22 22l4 8-6 3zM37 20l5 8-7 2z" fill="#fff"/><path d="M20 44c6-3 18-3 24 0" stroke="#5fd6e0" stroke-width="3" fill="none"/>`,
  // permafrost: a deep crystal with a crown
  `<path d="${HEX}" fill="#2b2a8c"/><path d="M32 18 44 33 32 54 20 33z" fill="#8fe3ff"/><path d="M32 18 44 33H20z" fill="#d8f8ff"/><path d="M32 18v36" stroke="#2b2a8c" stroke-width="1.5"/><path d="M21 15l4 6 7-8 7 8 4-6v9H21z" fill="#ffc93c" stroke="#15161c" stroke-width="1.6" stroke-linejoin="round"/>`,
];
export const rankSvg = (i: number): string => `<svg viewBox="0 0 64 64"><path d="${HEX}" fill="none" stroke="#15161c" stroke-width="6"/>${SIGN[i] ?? SIGN[0]}<path d="${HEX}" fill="none" stroke="#15161c" stroke-width="3"/></svg>`;
/** the badge with the name of the rank; pts: also the points */
export function rankBadge(pts: number, o: { pts?: boolean; cls?: string } = {}): HTMLElement {
  const i = rankOf(pts); return span(`rk rk-${RANKS[i].id}${o.cls ? ` ${o.cls}` : ''}`, h('i', { class: 'rk-ic', html: rankSvg(i) }), h('b', null, t(RANKS[i].name)), o.pts ? h('small', null, String(Math.round(pts))) : null);
}

/** own points; once per new season the top rank thaws, and says so */
let told = false;
export function myRank(): number {
  const lost = settle(save.rank); if (lost) { persist(); if (!told) { told = true; setTimeout(() => app.toast('frost', t(tr('NEW SEASON', 'NEUE SAISON')), t(tr(`Your Permafrost has thawed: −${lost} points. Climate change, personally.`, `Dein Permafrost ist abgetaut: −${lost} Punkte. Klimawandel, ganz persönlich.`))), 600); } }
  return save.rank.pts;
}
/** counts a match */
export function count(won: boolean | null, why: RankWhy, theirs?: number): RankChange {
  myRank(); const c = score(save.rank, won, why, theirs); persist(); return c;
}

/** after a match that counts: old rank, points, bar, and a stamp when the rank changes */
export function rankCard(c: RankChange): HTMLElement {
  const from = rankOf(c.from), to = rankOf(c.to), bar = h('i'), badge = div('rk-badge', rankBadge(c.from)), pts = h('b', { class: 'rk-delta' }, `${c.delta >= 0 ? '+' : '−'}${Math.abs(c.delta)}`);
  const card = div(`rk-card${c.up ? ' is-up' : c.down ? ' is-down' : ''}`, badge, div('rk-mid', div('rk-line', pts, h('small', null, t(tr(`${c.to} points`, `${c.to} Punkte`)))), div('rk-bar', bar), h('small', { class: 'rk-next' }, c.delta === 0 && c.to === 0 ? t(tr('Slush cannot sink any lower. That is the good news.', 'Tiefer als Matsch geht nicht. Das ist die gute Nachricht.')) : to + 1 < RANKS.length ? t(tr(`${RANKS[to + 1].from - c.to} to ${t(RANKS[to + 1].name)}`, `noch ${RANKS[to + 1].from - c.to} bis ${t(RANKS[to + 1].name)}`)) : t(tr(`The top. Thaws by ${THAW_PER_SEASON} at the end of the month.`, `Ganz oben. Taut zum Monatsende um ${THAW_PER_SEASON} ab.`)))));
  bar.style.width = `${(from === to ? progress(c.from) : c.up ? 0 : 1) * 100}%`;
  setTimeout(() => { bar.style.width = `${progress(c.to) * 100}%`; audio.sfx(c.delta > 0 ? 'ui_coal' : c.delta < 0 ? 'melt' : 'ui_tick', { gain: 0.6 }); }, 700);
  if (from !== to) setTimeout(() => {
    badge.replaceChildren(rankBadge(c.to)); badge.classList.add('is-new');
    card.append(div(`rk-stamp ${c.up ? 'up' : 'down'}`, h('b', null, c.up ? t(tr('PROMOTED', 'BEFÖRDERT')) : t(tr('DEMOTED', 'ABGESTUFT'))), h('small', null, t(c.up ? tr(`to ${t(RANKS[to].name)}`, `zu ${t(RANKS[to].name)}`) : tr(`back to ${t(RANKS[to].name)}`, `zurück zu ${t(RANKS[to].name)}`)))));
    audio.sfx('stamp'); setTimeout(() => audio.sfx(c.up ? 'crowd_cheer' : 'sad_trombone', { gain: 0.5 }), 260);
  }, 1500);
  return card;
}
