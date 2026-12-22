// The thermometer under the clock (M3): how far the stage has thawed (Snow, Powder, Slush, Grass) and the weather.
import { t, tr, type T } from '../game/lang.ts';
import { WEATHER_NAMES } from '../game/climate.ts';
import { THAW, thawLevel, type ThawLevel } from '../sim/consts.ts';
import type { World } from '../sim/types.ts';
import { div, h, span } from './dom.ts';

export const LEVEL_NAMES: Record<ThawLevel, T> = { snow: tr('SNOW', 'SCHNEE'), powder: tr('POWDER', 'PULVER'), slush: tr('SLUSH', 'MATSCH'), grass: tr('GRASS', 'RASEN') };

export class ThawHud {
  readonly el: HTMLElement; private fill: HTMLElement; private lab: HTMLElement; private wx: HTMLElement; private arrow: HTMLElement;
  private lv: ThawLevel | null = null; private shown = -1; private dir = 0;
  constructor() {
    this.fill = h('i', { class: 'th-fill' }); this.lab = span('th-lab', ''); this.arrow = span('th-arrow', ''); this.wx = span('th-wx', '');
    const ticks = [THAW.powder, THAW.slush, THAW.grass].map((v) => h('u', { style: `left:${(v * 100).toFixed(0)}%` }));
    this.el = div('thaw-hud is-off', div('th-row', span('th-bulb', ''), div('th-tube', this.fill, ...ticks), this.lab), div('th-row th-under', this.arrow, this.wx));
  }
  /** the language was switched: the level now, the weather with the next update */
  relang(): void { if (this.lv) this.lab.textContent = t(LEVEL_NAMES[this.lv]); }
  update(w: World): void {
    const on = !!w.opts.thaw || !!w.opts.weather; this.el.classList.toggle('is-off', !on); if (!on) return;
    const v = w.thaw;
    if (Math.abs(v - this.shown) > 0.003) { this.shown = v; this.fill.style.transform = `scaleX(${Math.max(0.02, v).toFixed(3)})`; this.el.style.setProperty('--heat', v.toFixed(3)); }
    const lv = thawLevel(v);
    if (lv !== this.lv) {
      const first = this.lv === null; this.lv = lv; this.lab.textContent = t(LEVEL_NAMES[lv]);
      this.el.className = `thaw-hud lv-${lv}`; if (!first) { void this.el.offsetWidth; this.el.classList.add('pop'); }
    }
    const wx = w.opts.weather;
    const wt = wx ? t(WEATHER_NAMES[wx]).toUpperCase() : ''; if (this.wx.textContent !== wt) { this.wx.textContent = wt; this.el.classList.toggle('has-wx', !!wx); }
    const d = wx === 'foehn' ? (Math.abs(w.wind) < 0.15 ? 0 : Math.sign(w.wind)) : 0, a = wx === 'foehn' ? (d > 0 ? '»»' : d < 0 ? '««' : '··') : wx === 'sleet' ? '❄' : wx === 'sunhole' ? '☀' : '';
    if (a !== this.arrow.textContent) this.arrow.textContent = a; this.dir = d;
  }
}
