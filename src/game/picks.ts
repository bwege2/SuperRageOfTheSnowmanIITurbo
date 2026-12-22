// What a player picked for a duel, and the fighter that is built from it. Pure data: replays are played in Node, too.
import { buildDef } from '../sim/loadout.ts';
import { isKit, kitDef } from '../sim/moves/roster.ts';
import type { FighterDef, Loadout } from '../sim/types.ts';
import { foeDef, opponent } from './opponents.ts';

export interface Pick { who: string; load: Loadout }
/** the seven of the start roster fight with their own systems (src/sim/kits.ts); everybody else as in part 1 */
export const pickDef = (p: Pick, name: string): FighterDef => (p.who === 'own' ? buildDef(name, name, p.load) : isKit(p.who) ? kitDef(p.who) : { ...foeDef(opponent(p.who)), traits: opponent(p.who).boss ? foeDef(opponent(p.who)).traits : [] });
