// Ranks, kept only on this computer (no server, a matter of honour): points from online matches and from versus wins
// against the hardest computer. A season is a calendar month; at the end of each one Permafrost thaws a little.
import { tr, type T } from './lang.ts';

export interface RankDef { id: string; name: T; from: number; joke: T }
export const RANKS: RankDef[] = [
  { id: 'slush', name: tr('Slush', 'Matsch'), from: 0, joke: tr('Grey, wet, everywhere. Everybody starts here.', 'Grau, nass, überall. Hier fängt jeder an.') },
  { id: 'powder', name: tr('Powder', 'Pulverschnee'), from: 100, joke: tr('Light and fluffy. Falls apart under pressure.', 'Leicht und locker. Zerfällt unter Druck.') },
  { id: 'fresh', name: tr('Fresh Snow', 'Neuschnee'), from: 250, joke: tr('Nobody has walked on you yet. Yet.', 'Auf dir ist noch keiner rumgelaufen. Noch.') },
  { id: 'firn', name: tr('Firn', 'Firn'), from: 450, joke: tr('Survived a summer. Barely. Grainy attitude.', 'Hat einen Sommer überlebt. Knapp. Körnige Einstellung.') },
  { id: 'glacier', name: tr('Glacier', 'Gletscher'), from: 700, joke: tr('Slow, heavy, unstoppable. Shrinking a bit every year.', 'Langsam, schwer, unaufhaltsam. Schrumpft jedes Jahr ein bisschen.') },
  { id: 'permafrost', name: tr('Permafrost', 'Permafrost'), from: 1000, joke: tr('Frozen for ever. Says the brochure.', 'Für immer gefroren. Sagt der Prospekt.') },
];
/** what the top rank loses at the end of every season */
export const THAW_PER_SEASON = 120;
export interface RankState { pts: number; season: string; best: number; w: number; l: number }
export const newRank = (now = new Date()): RankState => ({ pts: 0, season: season(now), best: 0, w: 0, l: 0 });
export const season = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const rankOf = (pts: number): number => { let i = 0; while (i + 1 < RANKS.length && pts >= RANKS[i + 1].from) i++; return i; };
/** share of the way to the next rank, 1 at the top */
export const progress = (pts: number): number => { const i = rankOf(pts); return i + 1 >= RANKS.length ? 1 : (pts - RANKS[i].from) / (RANKS[i + 1].from - RANKS[i].from); };

/** a new season since the last visit: Permafrost thaws once for every season that ended up there. Returns the points lost */
export function settle(r: RankState, now = new Date()): number {
  const s = season(now); if (r.season === s) return 0; if (!/^\d{4}-\d{2}$/.test(r.season)) { r.season = s; return 0; }
  const [y0, m0] = r.season.split('-').map(Number), months = Math.max(0, (now.getFullYear() - y0) * 12 + now.getMonth() + 1 - m0);
  let lost = 0; for (let k = 0; k < Math.min(months, 24) && r.pts >= RANKS[RANKS.length - 1].from; k++) { r.pts -= THAW_PER_SEASON; lost += THAW_PER_SEASON; }
  r.season = s; return lost;
}
export type RankWhy = 'online' | 'cpu';
export interface RankChange { from: number; to: number; delta: number; up: boolean; down: boolean }
/** points for a match: beating somebody above you is worth more, losing to somebody below you costs more. The computer only gives */
export function score(r: RankState, won: boolean | null, why: RankWhy, theirs = r.pts): RankChange {
  const from = r.pts, me = rankOf(from), them = rankOf(theirs);
  let d = 0;
  if (why === 'cpu') d = won ? 15 : 0;
  else if (won === true) d = Math.max(10, Math.min(45, 25 + 6 * (them - me)));
  else if (won === false) d = -Math.max(5, Math.min(30, 15 + 4 * (me - them)));
  r.pts = Math.max(0, from + d); r.best = Math.max(r.best, r.pts); if (won === true) r.w++; else if (won === false) r.l++;
  const a = rankOf(from), b = rankOf(r.pts);
  return { from, to: r.pts, delta: r.pts - from, up: b > a, down: b < a };
}
