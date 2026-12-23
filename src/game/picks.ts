// What a player picked for a duel, and the fighter that is built from it. Pure data: replays are played in Node, too.
import { buildDef } from '../sim/loadout.ts';
import { isKit, kitDef } from '../sim/moves/roster.ts';
import type { FighterDef, Loadout } from '../sim/types.ts';
import { foeDef, opponent } from './opponents.ts';

export interface Pick { who: string; load: Loadout }
/** Sloppy draws his parts at random. Both computers of an online duel and every replay must build the same Sloppy, so his
 *  dice are seeded with the pick itself (who, and the parts in a fixed order), never with Math.random. The second side
 *  throws other dice, so Sloppy against Sloppy are two different heaps of parts (every caller builds side two as 'P2') */
const PARTS = ['armL', 'armR', 'head', 'base', 'back', 'hat'] as const;
export function pickDice(p: Pick, side: 0 | 1 = 0): () => number {
  let s = 2166136261;
  for (const ch of [p.who, ...PARTS.map((k) => String(p.load?.[k] ?? '')), ...(side ? ['P2'] : [])].join('|')) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  s = s >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s = s >>> 0 || 1; return s / 4294967296; };
}
/** the seven of the start roster fight with their own systems (src/sim/kits.ts); everybody else as in part 1 */
export const pickDef = (p: Pick, name: string): FighterDef => (p.who === 'own' ? buildDef(name, name, p.load) : isKit(p.who) ? kitDef(p.who) : { ...foeDef(opponent(p.who), 1, pickDice(p, name === 'P2' ? 1 : 0)), traits: opponent(p.who).boss ? foeDef(opponent(p.who)).traits : [] });
