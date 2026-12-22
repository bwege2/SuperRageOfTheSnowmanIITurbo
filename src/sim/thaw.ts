// Thaw, snow types and weather (milestone M3 "Tauwetter"). Part of the simulation: deterministic, no Math.random, no time.
// The stage melts during a round: snow -> powder -> slush -> grass. Piles melt faster the warmer it gets, slush makes
// everybody slide further, and from 0.8 on grass patches come out where no snow can lie. Hits push the thaw a little,
// fire more. Which snow falls is decided by the stage, the thaw and the hit. Weather per fight: Föhn, sleet, sun hole.
import { SNOW, THAW, thawLevel, type ThawLevel } from './consts.ts';
import type { Fighter, HitDef, Pile, SnowKind, World } from './types.ts';

/** how fast piles melt on each level (1 = part 1) */
export const MELT: Record<ThawLevel, number> = { snow: 1, powder: 1.3, slush: 1.6, grass: 1.85 };
/** slush: push-back and dashes go further */
export const SLIP = { push: 1.1, dash: 1.12 };
/** thaw added per point of damage, factor for fire, flat for Rage moves and Snow Impact */
export const HEAT = { dmg: 0.1 / 10000, fire: 2.5, big: 0.012 };
/** grass patches: half width when they come out at THAW.grass, growth per unit of thaw above it */
export const BARE = { min: 0.5, grow: 3.4 };
export const KIND = {
  powder: { reach: 1.7 },
  pack: { dmg: 1.3, scale: 1.25 },
  fake: { amt: 1.5, melt: 2 },
  /** whoever dashes through it: damage, no snow */
  yellow: { dmg: 260 },
} as const;
/** Föhn: metres per frame of push at full wind, frames between changes of the wind, faster thaw (warm wind) */
export const FOEHN = { push: 0.0045, proj: 0.004, min: 180, max: 360, thaw: 1.3, melt: 1.2 };
/** sleet: damage to both every few seconds, the thaw is slower (it is cold) */
export const SLEET = { dmg: 70, min: 240, max: 360, thaw: 0.75 };
/** sun hole: half width of the stripe, extra thaw inside after `ramp` frames, piles inside melt faster */
export const SUNHOLE = { w: 1.4, extra: 0.4, ramp: 1200, melt: 2 };

/** what lies on which stage: share of yellow snow (dogs, après-ski) and of artificial snow (cannons, cans) */
export const STAGE_SNOW: Record<string, { yellow: number; fake: number }> = {
  yard: { yellow: 0.08, fake: 0 }, market: { yellow: 0.05, fake: 0.35 }, factory: { yellow: 0, fake: 0.5 }, summit: { yellow: 0.03, fake: 0.25 },
  basement: { yellow: 0.04, fake: 0.2 }, suburb: { yellow: 0.12, fake: 0 }, ski: { yellow: 0.1, fake: 0.6 }, glacier: { yellow: 0.03, fake: 0 }, easter: { yellow: 0.06, fake: 0.1 },
  skihall: { yellow: 0.02, fake: 0.9 }, depot: { yellow: 0, fake: 0.3 },
};

/** small deterministic hash 0..1 */
const hash = (a: number, b: number, c = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

/** where the grass patches and the sun hole of a fight are: fixed by the seed, both computers agree */
export function placeWeather(seed: number, wall: number): { bare: number[]; hole: number } {
  const k = Math.min(1, (wall - 1.5) / 6);
  const bare = [-3.7 + (hash(seed, 1) - 0.5) * 1.6, (hash(seed, 2) - 0.5) * 1.4, 3.7 + (hash(seed, 3) - 0.5) * 1.6].map((x) => x * k);
  const hole = (hash(seed, 4) - 0.5) * 2 * Math.min(3.4, wall - 2);
  return { bare, hole };
}

export const thaws = (w: World) => !!w.opts.thaw && !w.opts.training;
/** thaw at a place: the sun hole is warmer */
export function thawAt(w: World, x: number): number {
  if (w.opts.weather !== 'sunhole' || Math.abs(x - w.hole) > SUNHOLE.w) return w.thaw;
  return Math.min(1, w.thaw + w.holeV);
}
export const levelAt = (w: World, x: number): ThawLevel => thawLevel(thawAt(w, x));
/** half width of a grass patch (0 = not there yet) */
export function bareWidth(w: World, c: number): number {
  const v = thawAt(w, c);
  return v < THAW.grass ? 0 : BARE.min + (v - THAW.grass) * BARE.grow;
}
/** all patches, the sun hole grows its own one */
export function patches(w: World): number[] { return w.opts.weather === 'sunhole' ? [...w.bare, w.hole] : w.bare; }
/** grass: nothing can lie here */
export function bareAt(w: World, x: number): boolean {
  if (w.thaw + (w.opts.weather === 'sunhole' ? w.holeV : 0) < THAW.grass) return false;
  for (const c of patches(w)) { const r = bareWidth(w, c); if (r > 0 && Math.abs(x - c) < r) return true; }
  return false;
}

/** fire melts more: burning hits, explosions */
const fiery = (h: HitDef) => h.effect === 'burn' || h.fx === 'hit_fire' || h.fx === 'explosion' || h.sfx === 'hit_fire';
/** a hit warms the stage a little */
export function heatUp(w: World, dmg: number, h: HitDef | null): void {
  if (!thaws(w)) return;
  w.thaw = Math.min(1, w.thaw + dmg * HEAT.dmg * (h && fiery(h) ? HEAT.fire : 1));
}
/** big moves (Rage, Snow Impact) warm it at once */
export function bigMove(w: World): void { if (thaws(w)) w.thaw = Math.min(1, w.thaw + HEAT.big); }

/** which snow falls here, from this hit (null: snow that came off without a hit), or from a projectile */
export function snowKind(w: World, x: number, h: HitDef | null, proj = false): SnowKind {
  const st = STAGE_SNOW[w.opts.stage ?? ''], r = hash(w.uid + 1, w.frame, 7);
  if (st && r < st.yellow) return 'yellow';
  if (st && r > 1 - st.fake) return 'fake';
  if (!w.opts.stage && !thaws(w)) return 'snow';
  if (h && fiery(h)) return 'snow';
  const lv = levelAt(w, x), wet = lv === 'slush' || lv === 'grass';
  if (proj) return wet ? 'pack' : 'snow';
  if (lv === 'snow') return h && h.str === 1 ? 'powder' : 'snow';
  if (lv === 'powder') return h && h.str >= 3 ? 'snow' : 'powder';
  return h && h.str >= 3 ? 'pack' : 'snow';
}
/** fire melts half of the snow it knocks off */
export const snowAmount = (kind: SnowKind, amt: number, h: HitDef | null) => amt * (kind === 'fake' ? KIND.fake.amt : 1) * (h && fiery(h) ? 0.5 : 1);

/** how fast a pile melts this frame */
export function meltRate(w: World, p: Pile): number {
  let r = p.kind === 'fake' ? KIND.fake.melt : 1;
  if (!thaws(w) && !w.opts.weather) return r;
  r *= MELT[levelAt(w, p.x)];
  if (w.opts.weather === 'foehn') r *= FOEHN.melt;
  if (w.opts.weather === 'sunhole' && Math.abs(p.x - w.hole) < SUNHOLE.w) r *= SUNHOLE.melt;
  return r;
}
/** slush under the feet: push-back and dashes slide further */
export function slip(w: World, f: Fighter, kind: 'push' | 'dash'): number {
  if (!thaws(w) || f.y > 0.05) return 1;
  const lv = levelAt(w, f.x);
  return lv === 'slush' || lv === 'grass' ? SLIP[kind] : 1;
}

/** once per frame of the fight */
export function tickThaw(w: World): void {
  const o = w.opts; if (o.training) return;
  if (o.thaw) {
    const k = o.weather === 'foehn' ? FOEHN.thaw : o.weather === 'sleet' ? SLEET.thaw : 1;
    w.thaw = Math.min(1, w.thaw + (o.thaw.rate / 60) * k);
    if (o.weather === 'sunhole') w.holeV = Math.min(SUNHOLE.extra, w.holeV + SUNHOLE.extra / SUNHOLE.ramp);
    // snow that lies where the grass comes out is gone
    if (w.thaw + w.holeV >= THAW.grass) for (const p of w.piles) if (p.amt > 0 && p.t >= SNOW.fly && bareAt(w, p.x)) { w.events.push({ e: 'snow', what: 'grass', who: p.owner, x: p.x, y: 0.2, v: p.amt }); p.amt = 0; }
  }
  const wx = o.weather; if (!wx) return;
  if (wx === 'foehn') {
    if (--w.wxT <= 0) {
      w.wxT = FOEHN.min + Math.floor(hash(w.frame, w.hole * 1000, 11) * (FOEHN.max - FOEHN.min));
      // mostly it turns, sometimes it only drops
      const r = hash(w.frame, 3, 12), s = w.windTo === 0 ? (r < 0.5 ? -1 : 1) : r < 0.75 ? -Math.sign(w.windTo) : Math.sign(w.windTo);
      w.windTo = s * (0.55 + 0.45 * hash(w.frame, 5, 13));
      w.events.push({ e: 'snow', what: 'wind', who: -1, x: 0, y: 2, v: w.windTo });
    }
    w.wind += (w.windTo - w.wind) * 0.02;
  } else if (wx === 'sleet') {
    if (--w.wxT <= 0) {
      w.wxT = SLEET.min + Math.floor(hash(w.frame, 7, 21) * (SLEET.max - SLEET.min));
      for (const f of w.f) if (f.hp > 1 && f.state !== 'cine' && f.state !== 'intro' && f.state !== 'win' && f.state !== 'ko') { const n = Math.min(SLEET.dmg, f.hp - 1); f.hp -= n; f.stats.taken += n; }
      w.events.push({ e: 'snow', what: 'sleet', who: -1, x: 0, y: 3, v: SLEET.dmg });
    }
  }
}
/** Föhn pushes everybody who is not held by something */
export function windable(f: Fighter): boolean {
  switch (f.state) { case 'cine': case 'thrown': case 'throwing': case 'ko': case 'win': case 'intro': case 'down': case 'getup': return false; default: return f.hitstop <= 0; }
}
