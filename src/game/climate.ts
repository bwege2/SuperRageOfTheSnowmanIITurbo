// Thaw and weather of a fight, by stage (milestone M3). Versus and online use the forecast of the stage unless the
// players pick something else. Online both sides only know the stage and the choice, so both build the same options.
import type { StageId } from '../assets/contracts.ts';
import { THAW_VERSUS } from '../sim/consts.ts';
import type { WeatherId, WorldOpts } from '../sim/types.ts';
import { tr, type T } from './lang.ts';

/** the weather that belongs to a stage. Indoors there is none */
export const STAGE_WEATHER: Partial<Record<StageId, WeatherId>> = { market: 'sleet', summit: 'sunhole', suburb: 'foehn', ski: 'sunhole', glacier: 'foehn', easter: 'sleet' };
/** stages that do not thaw: the freezer, the cellar, the shop and the frozen-goods depot (minus twenty degrees, whatever happens outside) */
export const FROZEN: ReadonlySet<StageId> = new Set<StageId>(['training', 'basement', 'shop', 'depot']);

export type Climate = 'forecast' | 'thaw' | WeatherId | 'winter';
export const CLIMATES: Climate[] = ['forecast', 'thaw', 'foehn', 'sleet', 'sunhole', 'winter'];
export const CLIMATE_NAMES: Record<Climate, T> = {
  forecast: tr('As forecast', 'Wie vorhergesagt'), thaw: tr('Just thaw', 'Nur Tauwetter'), winter: tr('Eternal winter', 'Ewiger Winter'),
  foehn: tr('Föhn', 'Föhn'), sleet: tr('Sleet', 'Graupel'), sunhole: tr('Sun hole', 'Sonnenloch'),
};
export const WEATHER_NAMES: Record<WeatherId, T> = { foehn: CLIMATE_NAMES.foehn, sleet: CLIMATE_NAMES.sleet, sunhole: CLIMATE_NAMES.sunhole };
export const WEATHER_INFO: Record<WeatherId, T> = {
  foehn: tr('Warm wind pushes both of you, and it turns every few seconds', 'Warmer Wind schiebt euch beide, und er dreht alle paar Sekunden'),
  sleet: tr('Every few seconds it hurts both of you a little. It also keeps the snow longer', 'Alle paar Sekunden tut es euch beiden ein bisschen weh. Dafür hält der Schnee länger'),
  sunhole: tr('A stripe of sunshine: the floor there thaws much faster', 'Ein Streifen Sonne: Dort taut der Boden viel schneller'),
};

/** thaw and weather of a fight */
export function climateOpts(c: Climate, stage: StageId): Pick<WorldOpts, 'thaw' | 'weather'> {
  if (c === 'winter' || FROZEN.has(stage)) return {};
  const weather = c === 'forecast' ? STAGE_WEATHER[stage] : c === 'thaw' ? undefined : c;
  return { thaw: { ...THAW_VERSUS }, ...(weather ? { weather } : {}) };
}
/** what the setup screen shows: the choice, and for the forecast the weather it means */
export function climateLabel(c: Climate, stage: StageId): T {
  if (c !== 'forecast') return CLIMATE_NAMES[c];
  if (FROZEN.has(stage)) return tr('Frozen', 'Gefroren');
  const wx = STAGE_WEATHER[stage];
  return wx ? WEATHER_NAMES[wx] : tr('Thaw, no weather', 'Tauwetter, kein Wetter');
}
