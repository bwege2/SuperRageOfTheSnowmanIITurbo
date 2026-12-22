// The small widget under the frost gauge that shows the own system of a roster character (and what the opponent
// did to you: muted, nose gone, glued to the floor). Built once, afterwards only texts, classes and one path change.
import { t, tr, type T } from '../game/lang.ts';
import { FOLLOW, MANAGER, PRICE, SEASON, TILT } from '../sim/kits.ts';
import type { FighterDef, KitId, World } from '../sim/types.ts';
import { NOSE_GONE } from '../sim/step.ts';
import { div, h, span } from './dom.ts';

const NAME: Record<KitId, T> = {
  bernd: tr('LUNCH', 'MITTAG'), karen: tr('MANAGER', 'CHEF'), harry: tr('$COAL', '$KOHLE'), frostine: tr('FOLLOWERS', 'FOLLOWER'),
  klaus: tr('GLUE', 'KLEBER'), steve: tr('TILT', 'TILT'), bunny: tr('SEASON', 'SAISON'),
};
const S = {
  ready: tr('READY', 'BEREIT'), eaten: tr('EATEN', 'GEGESSEN'), eating: tr('MUNCH', 'MAMPF'), busy: tr('IN A MEETING', 'IM MEETING'), glued: tr('GLUED', 'KLEBT'), loose: tr('LOOSE', 'LOSE'),
  muted: tr('MUTED', 'STUMM'), nose: tr('NO NOSE', 'NASE WEG'), stuck: tr('STUCK', 'KLEBT FEST'), file: tr('FILED', 'WIEDERVORLAGE'), foil: tr('FOIL', 'FOLIE'),
  plug: tr('PLUG ✓', 'STECKER ✓'), unplugged: tr('PLUG ✗', 'STECKER ✗'),
};

export class KitWidget {
  readonly el: HTMLElement;
  private tag: HTMLElement; private val: HTMLElement; private bar: HTMLElement; private extra: HTMLElement; private status: HTMLElement;
  private path: SVGPolylineElement | null = null; private hist: number[] = [];
  private kit: KitId | undefined; private i: 0 | 1; private last = '';
  constructor(i: 0 | 1, def: FighterDef) {
    this.i = i; this.kit = def.kit;
    this.tag = span('kit-tag', this.kit ? t(NAME[this.kit]) : ''); this.val = span('kit-val'); this.bar = h('i'); this.extra = span('kit-x'); this.status = div('kit-status');
    const body: HTMLElement[] = [this.tag, this.val];
    if (this.kit === 'harry') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 60 20'); svg.setAttribute('preserveAspectRatio', 'none'); svg.classList.add('kit-chart');
      const base = document.createElementNS('http://www.w3.org/2000/svg', 'line'); base.setAttribute('x1', '0'); base.setAttribute('x2', '60'); base.setAttribute('y1', '12'); base.setAttribute('y2', '12'); base.classList.add('kit-one');
      this.path = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); svg.append(base, this.path); body.splice(1, 0, svg as unknown as HTMLElement);
    } else if (this.kit && this.kit !== 'bernd' && this.kit !== 'klaus') body.push(div('kit-bar', this.bar));
    body.push(this.extra);
    this.el = div(`kit k-${this.kit ?? 'none'}`, this.kit ? div('kit-box', ...body) : null, this.status);
  }
  /** the language was switched: the name now, the values with the next update */
  relang(): void { this.tag.textContent = this.kit ? t(NAME[this.kit]) : ''; this.last = ''; }
  update(w: World): void {
    const f = w.f[this.i], k = this.kit;
    let val = '', fill = -1, cls = '', extra = '';
    switch (k) {
      case 'bernd': val = t(w.freeze > 0 && w.freezeBy === this.i && f.state === 'attack' && f.slot === 'spN' ? S.eating : f.k1 ? S.eaten : S.ready); cls = f.k1 ? 'is-used' : 'is-ready'; if (f.k3 > 0) extra = `${t(S.file)} ${Math.round(f.k2)}`; break;
      case 'karen': val = f.k1 > 0 ? t(S.busy) : t(S.ready); fill = 1 - f.k1 / MANAGER.cd; cls = f.k1 > 0 ? 'is-used' : 'is-ready'; break;
      case 'harry': {
        const k = f.k1 || PRICE.start, p = k / 1000; val = `×${p.toFixed(2)}`; cls = k >= 1000 ? 'is-up' : 'is-down';
        if (w.frame % 10 === 0 || !this.hist.length) { this.hist.push(k); if (this.hist.length > 31) this.hist.shift(); }
        const pts = this.hist.map((v, n) => `${(n * 2).toFixed(0)},${(20 - ((v - PRICE.min) / (PRICE.max - PRICE.min)) * 20).toFixed(1)}`).join(' ');
        if (this.path && pts !== this.path.getAttribute('points')) this.path.setAttribute('points', pts);
        break;
      }
      case 'frostine': { const n = f.k4 ? f.k1 : FOLLOW.start; val = `${n}k`; fill = n / FOLLOW.max; cls = n >= 6 ? 'is-up' : n <= 1 ? 'is-down' : ''; break; }
      case 'klaus': val = t(f.k1 ? S.glued : S.loose); cls = f.k1 ? 'is-ready' : 'is-used'; break;
      case 'steve': val = '!'.repeat(f.k1) || '—'; fill = f.k1 / TILT.max; cls = f.k1 >= 2 ? 'is-down' : ''; extra = t(f.k2 ? S.unplugged : S.plug); break;
      case 'bunny': val = `${f.k1}/${SEASON.max}`; fill = f.k1 / SEASON.max; cls = f.k1 >= 4 ? 'is-up' : ''; if (f.k3 > 0) extra = `${t(S.foil)} ${f.k2}`; break;
      default: break;
    }
    const st: string[] = [];
    if (f.mute > 0) st.push(`${t(S.muted)} ${(f.mute / 60).toFixed(1)}`);
    if (f.noseless >= NOSE_GONE) st.push(t(S.nose));
    if (f.stuck > 0) st.push(t(S.stuck));
    const key = `${val}|${fill.toFixed(2)}|${cls}|${extra}|${st.join(',')}`;
    if (key === this.last) return;
    this.last = key;
    this.val.textContent = val; this.extra.textContent = extra; this.el.dataset.s = cls;
    if (fill >= 0) this.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, fill)).toFixed(3)})`;
    this.status.replaceChildren(...st.map((s) => span('', s)));
  }
}
