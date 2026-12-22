// Gimmicks of single opponents and perks with their own behaviour. Everything stays inside the rules of the simulation:
// traits only change state and emit events.
import { addFrost, addPile, addRage, beginMove, defOf, endProj, heal, hurt, inCombo, inNeutral, moveOf, other, rand, setState, spawnProj } from './step.ts';
import type { Fighter, HitDef, ProjDef, Projectile, World } from './types.ts';
import { RAGE } from './consts.ts';
import { FOE_PROJ } from './moves/bosses.ts';
import { kitProj, tickKit } from './kits.ts';

const say = (w: World, f: Fighter, id: string, v?: number) => { w.events.push({ e: 'trait', who: f.id, id, v }); };

// ------------------------------------------------------------------------------------------------ mystery presents

const gift = (id: string, o: Partial<ProjDef>, hit: Partial<HitDef> & { dmg: number }): ProjDef => ({
  id: `gift_${id}`, model: 'gift', kind: 'arc', x: 0.5, y: 1.3, vx: 0.085, vy: 0.12, g: 0.0078, w: 0.17, h: 0.17, life: 150,
  hit: { level: 'mid', str: 3, stun: [26, 20], push: [0.6, 0.6], jug: [1, 1, 2], ...hit }, ...o,
});
export const GIFTS: { w: number; def: ProjDef }[] = [
  { w: 3, def: gift('bomb', { model: 'bomb', blast: 1.05, friendly: true }, { dmg: 1300, str: 4, launch: [0.06, 0.17], fx: 'explosion', sfx: 'explosion', chip: 100 }) },
  { w: 4, def: gift('sock', { model: 'sock', vx: 0.11 }, { dmg: 60, effect: 'dizzy', str: 2, word: 'EWW!' }) },
  { w: 4, def: gift('toy', { model: 'tool', vx: 0.14, vy: 0.07 }, { dmg: 900, launch: [0.06, 0.11] }) },
  { w: 3, def: gift('wine', { model: 'bottle' }, { dmg: 500, effect: 'burn', launch: [0.03, 0.12], fx: 'hit_fire', sfx: 'hit_fire' }) },
  { w: 2, def: gift('elf', { model: 'elf', kind: 'ground', vx: 0.085, vy: 0.05, h: 0.34, w: 0.24 }, { dmg: 700, launch: [0.03, 0.13] }) },
  { w: 2, def: gift('snow', { model: 'snowball', scale: 2, vx: 0.07, snow: 700 }, { dmg: 800, launch: [0.05, 0.12], fx: 'snowball_hit', sfx: 'snowball_hit' }) },
  { w: 1, def: gift('coal', { model: 'coin', vx: 0.12 }, { dmg: 777, word: 'JACKPOT!', launch: [0.04, 0.18] }) },
];
export function randomGift(w: World, _f: Fighter): ProjDef {
  const sum = GIFTS.reduce((s, g) => s + g.w, 0);
  let r = rand(w) * sum;
  for (const g of GIFTS) { r -= g.w; if (r <= 0) return g.def; }
  return GIFTS[0].def;
}

const helperBall: ProjDef = {
  id: 'elfball', model: 'snowball', kind: 'linear', x: -0.4, y: 1.5, vx: 0.13, vy: -0.002, w: 0.12, h: 0.12, life: 80, scale: 0.6,
  hit: { dmg: 260, level: 'mid', str: 1, stun: [18, 12], push: [0.2, 0.25], jug: [1, 0, 2], fx: 'snowball_hit', sfx: 'snowball_hit' },
};
const managerCall: ProjDef = {
  id: 'manager', model: 'paper', kind: 'homing', x: -0.6, y: 2.2, vx: 0.04, vy: 0.02, w: 0.16, h: 0.16, life: 170, hits: 1,
  hit: { dmg: 420, level: 'mid', str: 2, stun: [22, 17], push: [0.4, 0.5], jug: [1, 0, 2], word: 'COMPLAINT!' },
};

// ------------------------------------------------------------------------------------------------ every tick

export function tickTraits(w: World, f: Fighter) {
  const d = defOf(w, f), o = other(w, f), mv = moveOf(w, f);
  if (mv?.script === 'taunt' && f.mt === mv.total - 6) addRage(w, f, RAGE.taunt);
  if (mv?.script === 'pogo' && f.contact && f.hitstop === 0 && f.mt > mv.hits[0].from) {
    // bounce off the head and be free to attack again
    setState(f, 'air'); f.vy = 0.135; f.g = d.jumpG; f.vx = f.facing * -0.012; f.airUsed = 0; f.airCombo = f.contact === 1 && o.state === 'airhit';
    w.events.push({ e: 'state', who: f.id, s: 'doublejump', x: f.x, y: f.y });
  }
  if (f.state === 'attack' && mv?.script && f.hitstop === 0) scripts(w, f, o, mv.script, mv.first);
  if (d.mods.elfHelper && w.frame % 360 === (f.id ? 180 : 0) && f.hp > 0 && !inCombo(f)) { spawnProj(w, f, helperBall); say(w, f, 'elfhelper'); }
  tickKit(w, f);
  if (!d.traits.length || f.hp <= 0) return;

  for (const t of d.traits) switch (t) {
    case 'lunch':
      // Bernd: lunch break once, when the clock says so
      if (!f.g1 && w.phaseT > 900 && inNeutral(f) && Math.abs(o.x - f.x) > 1.4) { f.g1 = 1; setState(f, 'special', 200); f.g2 = 200; say(w, f, 'lunch'); }
      if (f.g2 > 0) { f.g2--; if (f.state === 'special') { if (f.t % 40 === 20) { heal(w, f, 110); say(w, f, 'bite'); } } else if (f.g2 > 0) { f.g2 = 0; say(w, f, 'lunch_interrupted'); addRage(w, f, 900); } }
      break;
    case 'volatile':
      // Harry: the market decides
      if (w.phaseT % 240 === 239) {
        const r = rand(w), amt = Math.round(d.maxHp * (0.03 + rand(w) * 0.06));
        if (r < 0.5) { heal(w, f, amt); say(w, f, 'market', amt); } else if (f.hp > amt + 400) { hurt(w, f, amt, null); say(w, f, 'market', -amt); }
      }
      break;
    case 'glitch':
      // SLOPPY: teleports by accident, sometimes in the middle of something
      if (inNeutral(f) && w.phaseT % 60 === 13 && rand(w) < 0.16) {
        const side = rand(w) < 0.35 ? -1 : 1, nx = o.x - side * f.facing * (1.1 + rand(w) * 2);
        if (Math.abs(nx) < w.opts.wall - 0.4) { say(w, f, 'glitch', f.x); f.x = nx; f.facing = o.x > f.x ? 1 : -1; }
      }
      break;
    case 'followers':
      // frostine: grows with followers
      if (w.phaseT % 300 === 299 && f.g1 < 8) { f.g1++; say(w, f, 'followers', f.g1); }
      break;
    case 'manager':
      if (f.hp < d.maxHp * 0.5 && w.phaseT % 270 === 100 && !inCombo(f)) { spawnProj(w, f, managerCall); say(w, f, 'manager'); }
      break;
    case 'lag':
      // Steve: lag switch. Freezes for a moment, then was somewhere else all along
      if (f.g1 > 0) { f.g1--; if (f.g1 === 0 && !inCombo(f)) { const nx = o.x - o.facing * 1.05; if (Math.abs(nx) < w.opts.wall - 0.4) { say(w, f, 'lag_end', f.x); f.x = nx; f.facing = o.x > f.x ? 1 : -1; setState(f, 'idle'); beginMove(w, f, rand(w) < 0.5 ? 'stH' : 'stB'); } else setState(f, 'idle'); } }
      else if (inNeutral(f) && w.phaseT % 60 === 31 && rand(w) < (f.hp < d.maxHp * 0.5 ? 0.2 : 0.1)) { f.g1 = 34; setState(f, 'special', 60); say(w, f, 'lag'); }
      break;
    case 'salty':
      if (f.g2 === 0 && f.hp < d.maxHp * 0.35) { f.g2 = 1; addRage(w, f, 1500); say(w, f, 'ragequit'); }
      break;
    case 'drunk':
      // Günther: staggers sideways, sometimes out of harm's way
      if ((f.state === 'idle' || f.state === 'walkF' || f.state === 'walkB') && w.phaseT % 48 === 9 && rand(w) < 0.4) { f.pushD = (rand(w) < 0.5 ? -1 : 1) * (0.25 + rand(w) * 0.4); f.pushN = 18; f.pushK = 0; f.pushBy = -1; f.strikeInv = 9; say(w, f, 'stagger'); }
      break;
    case 'phase2':
      if (f.phase === 0 && f.hp < d.maxHp * 0.5 && !inCombo(f) && f.y <= 0 && f.hitstop === 0) { f.phase = 1; setState(f, 'special', 80); f.strikeInv = 90; f.throwInv = 90; f.burnout = 0; f.frost = 6000; addRage(w, f, 1000); say(w, f, 'phase', 2); w.freeze = 20; w.freezeBy = f.id; }
      break;
    case 'heat': {
      const ph = f.hp > d.maxHp * 0.66 ? 0 : f.hp > d.maxHp * 0.33 ? 1 : 2;
      if (ph > f.phase && !inCombo(f) && f.y <= 0 && f.hitstop === 0) { f.phase = ph; setState(f, 'special', 70); f.strikeInv = 80; f.throwInv = 80; addRage(w, f, 700); addFrost(f, 3000); say(w, f, 'phase', ph + 1); }
      // greenwashing: a coat of paint instead of a solution. He recovers until somebody hits it off
      if (f.g2 > 0) f.g2--;
      if (f.g1 > 0) {
        if (inCombo(f)) { f.g1 = 0; say(w, f, 'greenwash_off', 1); }
        else if (--f.g1 === 0) say(w, f, 'greenwash_off');
        else if (f.g1 % 20 === 0) heal(w, f, 70);
      } else if (f.phase > 0 && f.g2 === 0 && inNeutral(f) && w.phaseT % 60 === 17 && Math.abs(o.x - f.x) > 2 && rand(w) < 0.16) {
        f.g1 = 240; f.g2 = 840; setState(f, 'special', 44); say(w, f, 'greenwash');
      }
      // it is simply too warm in here
      if (w.phaseT % 30 === 0 && o.hp > 60 && o.state !== 'cine') { const m = 9 + f.phase * 7; o.hp = Math.max(1, o.hp - m); w.events.push({ e: 'melt', who: o.id, amt: m, x: o.x, y: 1 }); }
      break;
    }
  }
}

/** boss moves that do not fit into tables */
function scripts(w: World, f: Fighter, o: Fighter, script: string, first: number) {
  const m = f.mt, lim = w.opts.wall - 0.4, at = Math.max(-lim, Math.min(lim, o.x));
  if (script === 'chimney') {
    // up through the roof, down through the chimney: follows the opponent until shortly before the impact
    if (m < 10 || m > first) return;
    f.vy = 0; f.g = 0; f.vx = 0;
    if (m < 18) f.y = (m - 9) * 0.8;
    else if (m < first - 6) { f.y = 8; if (m < first - 16) f.x += (at - f.x) * 0.22; }
    else f.y = Math.max(0, ((first - m) / 6) * 6.5);
    if (m === first) { f.y = 0; w.events.push({ e: 'state', who: f.id, s: 'slam', x: f.x, y: 0 }); }
  } else if (script === 'burrow') {
    if (m === 22) { const nx = o.x + (rand(w) < 0.5 ? -0.75 : 0.75); f.x = Math.max(-lim, Math.min(lim, nx)); f.facing = o.x >= f.x ? 1 : -1; say(w, f, 'burrow'); }
  } else if (script === 'atfoe') {
    if (m === first) { const p = FOE_PROJ[f.slot ?? '']; if (p) spawnProj(w, f, p, 0, at, p.y); }
  } else if (script === 'drink') {
    if (m === 52) { heal(w, f, 750); say(w, f, 'drink', 750); }
  } else if (script === 'rain') {
    if (m >= first && (m - first) % 5 === 0 && m < first + 55) { const p = FOE_PROJ.rain; spawnProj(w, f, p, 0, Math.max(-lim, Math.min(lim, o.x + (rand(w) - 0.5) * 3.6)), 4.6); }
  }
}

// ------------------------------------------------------------------------------------------------ after a hit

export function hitTraits(w: World, a: Fighter, d: Fighter, _h: HitDef | null, dm: number, _p: Projectile | undefined) {
  const ad = defOf(w, a);
  if (ad.mods.zap && a.stats.hits > 0 && a.stats.hits % 5 === 0 && d.hp > 1) { const z = Math.min(ad.mods.zap, d.hp - 1); hurt(w, d, z, a); d.shockT = 30; a.stats.dealt += z; say(w, d, 'zap', z); }
  if (ad.traits.includes('followers') && a.g1 > 0 && d.hp > 1) hurt(w, d, Math.min(d.hp - 1, Math.round(dm * 0.05 * a.g1)), a);
  if (ad.mods.coffee && a.stats.hits === 1) addFrost(a, 1000);
}

export function projTraits(w: World, p: Projectile) {
  const id = p.def.id;
  if (id === 'salt' || id === 'salt+') addHazard(w, 'salt', p.x, id === 'salt+' ? 0.9 : 0.6, p.owner, 420, 190);
  if (id === 'gift_wine') addHazard(w, 'fire', p.x, 0.5, p.owner, 150, 260);
  if (id === 'glue') addHazard(w, 'glue', p.x, 0.65, p.owner, 360, 30);
  if (id === 'oil') addHazard(w, 'oil', p.x, 0.9, p.owner, 400, 20);
  if (id === 'flame') addHazard(w, 'fire', p.x, 0.55, p.owner, 200, 240);
  kitProj(w, p);
}
export function addHazard(w: World, kind: World['haz'][number]['kind'], x: number, width: number, owner: 0 | 1, life: number, dps: number) {
  if (w.haz.length > 7) w.haz.shift();
  w.haz.push({ uid: ++w.uid, kind, x, w: width, owner, t: 0, life, dps });
}
void addPile; void endProj;
