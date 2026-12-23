// Checks of loading stored saves (src/game/save.ts): old saves get what is new, and nothing the player chose is lost.
// Called from tools/test.ts.
import { keys2Default, PRESETS } from '../src/game/input.ts';
import { defaults, upgrade, type Save } from '../src/game/save.ts';

type Ok = (c: unknown, name: string) => void;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/** a save as it was stored before the laptop keys of player 2: no flag, the number pad alone */
const old = (keys2 = structuredClone(PRESETS.numpad)): Partial<Save> => { const d = defaults() as Partial<Save>; const { p2laptop: _, ...settings } = d.settings!; return JSON.parse(JSON.stringify({ ...d, settings: { ...settings, keys2 } })); };

export function saveChecks(ok: Ok): void {
  ok(defaults().settings.p2laptop === true, 'a new save knows the laptop keys of player 2');
  ok(same(defaults().settings.keys2, keys2Default()), 'a new save gives player 2 both sets of keys');
  // the old default: brought up to date, with the flag, and once only
  const up = upgrade(old());
  ok(same(up.settings.keys2, keys2Default()), 'an old save with the number pad alone gets the laptop keys as well');
  ok(up.settings.p2laptop === true, 'the upgraded save remembers that it knows the laptop keys');
  ok(PRESETS.numpad.LA.every((c) => up.settings.keys2.LA.includes(c)) && up.settings.keys2.LA.includes('Comma'), 'the number pad keeps working after the upgrade');
  // the same keys in another order are still the old default
  const shuffled = structuredClone(PRESETS.numpad); shuffled.PA = [...shuffled.PA].reverse(); shuffled.DASH = [...shuffled.DASH].reverse();
  ok(same(upgrade(old(shuffled)).settings.keys2, keys2Default()), 'the old default in another order is upgraded too');
  // keys set by hand stay
  const hand = structuredClone(PRESETS.numpad); hand.LA = ['KeyB'];
  ok(same(upgrade(old(hand)).settings.keys2, hand), 'player 2 keys changed by hand stay as they are');
  const extra = structuredClone(PRESETS.numpad); extra.RA = [...extra.RA, 'KeyN'];
  ok(same(upgrade(old(extra)).settings.keys2, extra), 'an extra key added by hand stays as it is');
  ok(same(upgrade(old(structuredClone(PRESETS.laptop))).settings.keys2, PRESETS.laptop), 'the laptop preset stays the laptop preset');
  // the number pad picked as a preset in a save that already knows the laptop keys is a choice: kept
  const picked = old(); picked.settings!.p2laptop = true;
  ok(same(upgrade(picked).settings.keys2, PRESETS.numpad), 'the number pad picked after the update stays the number pad');
  ok(same(upgrade(JSON.parse(JSON.stringify(upgrade(old())))).settings.keys2, keys2Default()), 'loading an upgraded save again changes nothing');
  // other settings of the old save are kept
  const lang = old(); lang.settings!.lang = 'de'; lang.settings!.keys1 = structuredClone(PRESETS.arrows);
  const l = upgrade(lang); ok(l.settings.lang === 'de' && same(l.settings.keys1, PRESETS.arrows), 'the upgrade keeps the language and the keys of player 1');
  ok(same(upgrade({}).settings.keys2, keys2Default()), 'an empty save loads with the defaults');
}
