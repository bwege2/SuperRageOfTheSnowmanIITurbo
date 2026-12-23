// "Super Rage of the Snowman II Turbo": a trailer for part 2 that parodies sequel trailers, about 60 s, built from the real
// game. A VHS "Previously…" of part 1, the clichés of sequel trailers as title cards ("THIS MARCH", "ONE SNOWMAN"), a
// montage of what is new (the select screen, the seven systems, the trip map, thaw, Critical Mass, weather, the bonus
// stage with the private jet, the 1991 cabinet), quote cards of fictional characters of the game, the logo with its
// stickers, and after the credits a short tease of the secret fighter (a silhouette in sleet, never his face or name).
//
// The song is not chosen yet. Every cut and every slam sits on a beat of BPM, counted from OFFSET (the second of the first
// downbeat in the song file). Changing these two numbers re-times the whole film; nothing else counts in seconds.
// The long film is END + STING = 139 beats (60.4 s at 138), the 30 s cut 67 beats (29.1 s). The sections start on the bars
// of the song (40 drop, 72 break, 88 second drop, 120 end): changes stay inside a section.
//
//   beats     long film                                                               30 s cut
//     0–  8   VHS "Previously, on", (until March), the calendar                       yes
//     8– 37   THIS MARCH, ONE SNOWMAN, THIRTY DAYS + the map, NO SNOW, THE FLOOR…     –
//    37– 40   SUPER · II · TURBO                                                      yes
//    40– 58   the drop: 18 FIGHTERS glass gag, the seven systems (two beats each)     yes
//    58– 62   Critical Mass, Avalanche!                                               yes
//    62– 66   weather: Sleet 1 beat, Föhn 1 beat, Sun Hole 2 beats                    yes
//    66– 72   BONUS STAGE (66), blow: door off (67), blow: wing off (68),             66–67 and 68–69
//             wrecked + the owner runs in, "No matter. I have three more." (69–72)
//    72– 88   the break: the 1991 cabinet, Remastered, Season Pass, two quotes        76–88
//    88–104   the second drop: a new challenger, twelve blows on the beat             –
//   104–120   the Easter bonfire, K.O., Spring is postponed                           –
//   120–136   the logo, RAGE, Play in your browser (fades to black in its last beat)  yes
//   136–139   after the credits: sleet, a dripping silhouette, two eyes, one line     –
//
// To try a song without editing: /dev/promo.html?film=sequel&bpm=150&offset=0.42, or --query 'bpm=150&offset=0.42' below.
//
//   check:   node tools/promo.mjs sequel --shots      or   node tools/promo.mjs sequel --stills 4,9.5,20 --cols 3
//            (the bonus stage is at 28.7–31.3 s and the secret at 59.1–60.4 s, at 138 BPM)
//   render:  node tools/promo.mjs sequel     (and sequel30)   -> .work/promo/sequel.mkv and its list of sounds, then
//            SONG='<file in .work/musik>' node tools/promo-sound.mjs sequel   -> release/promo/sequel.mp4
//   Every run of tools/promo.mjs needs both screenshot locks: mkdir .work/shot.lock0 .work/shot.lock1, rmdir both after.
import type * as THREE from 'three';
import type { StageId, VfxKind } from '../assets/contracts.ts';
import { buildJet, type JetModel } from '../assets/jet.ts';
import { audio } from '../audio/engine.ts';
import type { SfxName } from '../audio/names.ts';
import { JET_PRICE, JET_X, STEPS, euro, holdJet, jetDef } from '../game/bonus.ts';
import { CELLS, GAG } from '../game/roster.ts';
import { save } from '../game/save.ts';
import { newTrip, options, travel } from '../game/trip.ts';
import type { FighterView } from '../render/fighterView.ts';
import type { Pipeline } from '../render/pipeline.ts';
import { kitDef } from '../sim/moves/roster.ts';
import type { FighterDef, KitId, World } from '../sim/types.ts';
import { Cabinet, marketDressing } from '../ui/market.ts';
import { crocus } from '../ui/previously.ts';
import { challengerBanner } from '../ui/challenger.ts';
import { mapScreen } from '../ui/screens/map.ts';
import { Grid } from '../ui/screens/select.ts';
import { logoSvg } from '../ui/skin/logo.ts';
import '../ui/bonus.css';
import { actor, black, dance, ease, foe, me, mix, pose, slam, text, type Film, type Live, type Shot } from './promo-kit.ts';
import { BLU, CHROME, FIRE, GOLD, GRN, ICY, INK, PINK, PUR, RED, TOXIC, YEL, flash, hideAll, plate, scan, type Big } from './promo-arcade.ts';

// ------------------------------------------------------------------------------------------------ the beat
/** to try another song without changing the file: /dev/promo.html?film=sequel&bpm=150&offset=0.42 (tools/promo.mjs --query) */
const q = new URLSearchParams(location.search), num = (k: string, v: number) => (q.has(k) ? Number(q.get(k)) : v);
/** the tempo of the song: 138 is the eurodance title suggested in docs/SUNO_PROMPTS_3.md. Works from about 90 to 180 */
export const BPM = num('bpm', 138);
/** second of the first downbeat in the song file */
export const OFFSET = num('offset', 0);
const SPB = 60 / BPM, FPB = 60 * SPB;
/** beat n, in seconds of the film */
const B = (n: number) => OFFSET + n * SPB;
/** pictures from beat n0 to beat n0 + k, on the grid of the film (so that a slam inside a shot hits the beat too) */
const at = (n0: number, k: number) => Math.round(B(n0 + k) * 60) - Math.round(B(n0) * 60);
/** pictures of k beats */
const F = (k: number) => Math.round(k * FPB);
/** the end card is over after this many beats (the 30 s cut ends here too) */
const END = 136;
/** beats of the secret after the credits, only in the long film (at most 140 beats in all) */
const STING = 3;

const sfx = (name: SfxName, gain = 1, pitch = 1) => audio.sfx(name, { gain, pitch });
const both = (...f: ((p: number, n: number) => string)[]) => (p: number, n: number) => f.map((x) => x(p, n)).join('');
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const KIT: Record<KitId, [string, string]> = {
  bernd: ['Bernd', 'Civil Servant, Room 4.17'], karen: ['Karen Coldfront', 'Dissatisfied Customer'], harry: ['HODL Harry', 'Investor, Homeless'],
  frostine: ['frostine_official', '2.1M Followers (Bought)'], klaus: ['Gluey Klaus', 'Activist, Immobile'], steve: ['Salty Steve', 'Global Rank 48,112'], bunny: ['Harald', 'Easter Bunny, Finally Employed'],
};
const YOU: [string, string] = ['You', 'Fresh Snow'];
const hero = (o = {}) => me({ hat: 'none', ...o });

// ------------------------------------------------------------------------------------------------ the picture and the clock
const pipe = (l: Live) => (l.scene as unknown as { pipeline: Pipeline }).pipeline;
const fxOf = (l: Live) => l.scene as unknown as { chroma: number; glitch: number };
/** VHS look on (worn tape: grain, vignette, pale colours, colour bleeding) or the normal picture of the game */
function tape(l: Live, on: boolean): void { const g = pipe(l).grade; g.grain = on ? 0.085 : 0.022; g.vignette = on ? 0.66 : 0.42; if (on) g.saturation *= 0.72; }
/** the canvas of the game, for a card: out of focus and dark ('' = sharp again) */
const soft = (filter: string) => { const c = document.querySelector('canvas'); if (c) c.style.filter = filter; };
/** something to change on the models after the game has posed them, right before the picture is taken */
function late(l: Live, fn: () => void): void { const r = l.scene.render.bind(l.scene); l.scene.render = (t: number) => { fn(); r(t); }; }

// Screens of the game wait with setTimeout. Inside a shot they have to count pictures instead, or the film would differ
// from run to run: what a screen does inside `own` queues its timers, and `tick` runs them. Everything else (the loading of
// a stage, for one) keeps real timers.
const realTimeout = globalThis.setTimeout;
let timers: { at: number; fn: () => void }[] = [], ticks = 0, owning = false;
globalThis.setTimeout = ((fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) => {
  if (!owning || typeof fn !== 'function') return realTimeout(fn as never, ms, ...args);
  timers.push({ at: ticks + Math.max(1, Math.round((ms ?? 0) / (1000 / 60))), fn: () => fn(...args) }); return 0 as never;
}) as typeof setTimeout;
const own = (fn: () => void) => { owning = true; try { fn(); } finally { owning = false; } };
/** a new shot: forget the timers of the last one */
const freshTimers = () => { timers = []; ticks = 0; };
/** one picture of a screen: its timers that are due, then its own frame */
function tick(speed: number, frame?: () => void): void {
  own(() => {
    ticks += speed;
    for (;;) { const due = timers.filter((x) => x.at <= ticks); if (!due.length) break; timers = timers.filter((x) => x.at > ticks); due.forEach((x) => x.fn()); }
    frame?.();
  });
}
/** pictures of the game (portraits) that a screen of the shot shows: loaded before the first picture is taken */
const keep: HTMLImageElement[] = [];
const preload = (urls: string[]) => Promise.all(urls.map((u) => { const i = new Image(); i.src = u; keep.push(i); return i.decode().catch(() => {}); }));
/** the portraits live in public/portraits, the page in /dev */
const fixPics = (root: ParentNode) => {
  root.querySelectorAll<HTMLImageElement>('img').forEach((i) => { if (i.src.includes('/dev/portraits/')) i.src = i.src.replace('/dev/portraits/', '/portraits/'); });
  root.querySelectorAll<SVGImageElement>('image').forEach((i) => { const h = i.getAttribute('href') ?? ''; if (h.startsWith('./portraits/')) i.setAttribute('href', h.slice(1)); });
};
/** a layer with the variables of the game's interface (one unit = 1 % of the height) */
const uiLayer = (l: Live, ...els: HTMLElement[]) => { const d = document.createElement('div'); d.className = 'ui'; d.style.cssText = 'position:absolute;inset:0;--u:1vh;overflow:hidden'; d.append(...els); l.ui.append(d); return d; };

// ------------------------------------------------------------------------------------------------ words on top
/** the shouted words of fighting games (gradient letters, black outline, white rim), with room above for the dots of Ö */
const sf = (s: string, o: Big = {}) => {
  if ((o.scale ?? 1) <= 0 || (o.op ?? 1) <= 0) return '';
  const b = `position:absolute;left:${o.x ?? 50}%;top:${o.y ?? 45}%;padding:.16em .1em .04em;transform:translate(${o.align === 'left' ? '0' : '-50%'},-50%) rotate(${o.rot ?? -4}deg) skewX(${o.skew ?? -9}deg) scale(${o.scale ?? 1});opacity:${o.op ?? 1};white-space:nowrap;text-align:center;font:400 ${o.size ?? 16}vh/.98 Anton;text-transform:uppercase;letter-spacing:.01em`;
  return `<div style="${b};color:#fff;-webkit-text-stroke:.36em #fff;filter:drop-shadow(.05em .09em 0 rgba(6,8,20,.85))">${s}</div><div style="${b};color:${INK};-webkit-text-stroke:.2em ${INK}">${s}</div><div style="${b};background:${o.g ?? FIRE};-webkit-background-clip:text;background-clip:text;color:transparent">${s}</div>`;
};
/** cinema bars of a trailer; k = 1 closed to a 2.39 picture */
const bars = (k = 1) => (k <= 0 ? '' : `<div style="position:absolute;left:0;right:0;top:0;height:${(12 * k).toFixed(2)}vh;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:${(12 * k).toFixed(2)}vh;background:#000"></div>`);
/** a word that slams in on a beat of the shot */
const slamAt = (n0: number, k: number, s: string, o: Big = {}) => (p: number) => { const q = p - at(n0, k); return q < 0 ? '' : sf(s, { ...o, scale: slam(q, 6) * (o.scale ?? 1) }); };
const tagAt = (n0: number, k: number, s: string, o: { x?: number; y?: number; size?: number; rot?: number; box?: string; color?: string } = {}) => (p: number) => { const q = p - at(n0, k); return q < 0 ? '' : text(s, { x: o.x ?? 50, y: o.y ?? 84, size: o.size ?? 5.6, rot: o.rot ?? -2, box: o.box ?? INK, color: o.color, scale: Math.min(1, slam(q, 5)) }); };
/** the system of a roster character: the big word top left, the name plate low */
const callAt = (n0: number, k: number, s: string, g: string, o: Big = {}) => slamAt(n0, k, s, { x: 68, y: 30, size: 11, rot: -7, g, ...o });
/** VHS: what the camcorder burns into the picture, and the tape running badly */
function vhsOver(p: number, date: string, clock: string): string {
  const sec = String(7 + Math.floor(p / 60)).padStart(2, '0'), mono = "font:700 4.6vh/1 'DejaVu Sans Mono',monospace;color:#fff;text-shadow:.3vh .3vh 0 #000,-.25vh 0 0 rgba(255,40,80,.7),.25vh 0 0 rgba(40,220,255,.7);letter-spacing:.06em";
  const band = (y: number, h: number, op: number) => `<div style="position:absolute;left:0;right:0;top:${y}%;height:${h}vh;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,${op}),rgba(200,220,255,${op * 0.6}),rgba(255,255,255,0));mix-blend-mode:screen"></div>`;
  const y1 = (p * 1.7) % 120 - 10, y2 = (p * 3.1 + 40) % 130 - 15;
  return band(y1, 1.6, 0.22) + band(y2, 0.7, 0.35) + `<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 .25vh,transparent .25vh .5vh)"></div>`
    + `<div style="position:absolute;left:4%;top:6%;${mono}"><span style="color:#ff3b3b">●</span> PLAY ▶</div><div style="position:absolute;left:4%;bottom:7%;${mono}">${date}</div><div style="position:absolute;right:4%;bottom:7%;${mono}">${clock}:${sec}</div>`;
}
/** words of a trailer card: chrome letters, a light that sweeps across, slowly coming closer */
function cardWords(s: string, p: number, n: number, o: { size?: number; g?: string; sub?: string } = {}): string {
  const push = 1 + 0.07 * (p / n), sweep = -30 + (p / n) * 160;
  return sf(s, { y: 50, size: o.size ?? 17, rot: 0, skew: -6, g: o.g ?? CHROME, scale: slam(p, 5) * push })
    + `<div style="position:absolute;left:${sweep}%;top:30%;width:22%;height:40%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.28),transparent);mix-blend-mode:screen"></div>`
    + `<div style="position:absolute;left:0;right:0;top:50%;height:.35vh;transform:translateY(${(o.size ?? 17) * 0.62}vh) scaleX(${ease(p / 10) * 0.8});background:linear-gradient(90deg,transparent,#8fe3ff,transparent);box-shadow:0 0 2vh #8fe3ff"></div>`
    + (o.sub && p > F(1) ? text(o.sub, { y: 72, size: 4.2, rot: 0, font: "'Barlow Condensed'", color: '#cfe6ff', scale: Math.min(1, slam(p - F(1), 4)) }) : '');
}
/** a quote of a fictional character of the game, the way trailers print reviews: laurels, stars that are not stars */
function quote(s: string, by: string, small: string, p: number): string {
  const leaf = (side: 1 | -1) => `<svg viewBox="0 0 100 200" style="position:absolute;top:50%;${side < 0 ? 'left' : 'right'}:16%;width:14vh;height:28vh;transform:translateY(-62%) scaleX(${side});opacity:${ease(p / 8)}"><path d="M70 190 C 20 150 10 90 40 20" fill="none" stroke="#e9d27a" stroke-width="5"/>${Array.from({ length: 7 }, (_, i) => { const t = i / 6, x = 70 - 50 * t + 18 * Math.sin(t * 3), y = 185 - 160 * t; return `<ellipse cx="${x - 12}" cy="${y}" rx="13" ry="6" transform="rotate(${-40 + t * 20} ${x - 12} ${y})" fill="#e9d27a"/><ellipse cx="${x + 9}" cy="${y - 8}" rx="12" ry="5.5" transform="rotate(${40 - t * 30} ${x + 9} ${y - 8})" fill="#d9be5c"/>`; }).join('')}</svg>`;
  return `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,#1a2250 0%,#070918 70%)"></div>` + leaf(-1) + leaf(1)
    + `<div style="position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) scale(${Math.min(1, slam(p, 6)).toFixed(3)});font:400 13vh/1 Anton;color:#fff;text-transform:uppercase;white-space:nowrap;letter-spacing:.02em;text-shadow:0 0 3vh rgba(143,227,255,.35)">“${s}”</div>`
    + (p > F(1) ? `<div style="position:absolute;left:50%;top:62%;transform:translateX(-50%);font:800 5vh/1.1 'Barlow Condensed';color:#e9d27a;text-transform:uppercase;letter-spacing:.14em;white-space:nowrap">– ${by}</div>` : '')
    + (p > F(1.5) ? `<div style="position:absolute;left:50%;top:70%;transform:translateX(-50%);font:600 italic 3.2vh/1.1 'Barlow Condensed';color:#9aa4c8;white-space:nowrap">${small}</div>` : '');
}
/** the logo of part 2 with its stickers; each sticker slams on its own beat (k = beats since the logo) */
function logo2(p: number, n0: number, o: { x?: number; y?: number; w?: number; super?: number; ii?: number; turbo?: number; rm?: number } = {}): string {
  const st = (k?: number) => { if (k === undefined) return 'display:none'; const q = p - at(n0, k); return q < 0 ? 'opacity:0' : `animation:none;opacity:1;scale:${Math.min(1.3, slam(q, 6)).toFixed(3)}`; };
  return `<div class="logo" style="position:absolute;left:${o.x ?? 50}%;top:${o.y ?? 42}%;width:${o.w ?? 92}vh;translate:-50% -50%;${st(0)}">${logoSvg()}<b class="seq seq-super" style="${st(o.super)}">Super</b><b class="seq seq-ii" style="${st(o.ii)}">II</b><b class="seq seq-turbo" style="${st(o.turbo)}">Turbo</b><b class="seq seq-rm" style="${st(o.rm)}">Remastered</b></div>`;
}
/** the rubber stamp of the cold open of the game */
const rage = (q: number, x = 24, y = 74) => (q < 0 ? '' : `<div style="position:absolute;left:${x}%;top:${y}%;translate:-50% -50%;rotate:-12deg;scale:${Math.min(1.3, slam(q, 5)).toFixed(3)};padding:.04em .3em 0;font:400 19vh/1 Anton;letter-spacing:.04em;color:#ff2a3d;border:.09em solid #ff2a3d;border-radius:.06em;background:rgba(255,255,255,.08);text-shadow:0 0 .2em rgba(255,90,31,.6);box-shadow:inset 0 0 0 .03em rgba(255,255,255,.4),0 0 .3em rgba(255,60,30,.4)">RAGE</div>`);

// ------------------------------------------------------------------------------------------------ shots
const fight = (n0: number, n1: number, o: Partial<Shot>): Shot => ({ stage: 'suburb', who: [hero(), kitDef('bernd')], dist: 1.3, beat: { e: 'hit', lead: 10 }, ...o, at: B(n0), to: B(n1) });
/** a card between the shots: the next stage behind it, dark and out of focus */
function card(n0: number, n1: number, s: string, stage: StageId, o: { size?: number; g?: string; sub?: string } = {}): Shot {
  return {
    at: B(n0), to: B(n1), stage, still: true, who: [hero(), kitDef('bernd')], setup: (l) => { hideAll(l); soft('blur(1.1vh) brightness(.34) saturate(.55)'); },
    pose: (l) => { if (l.f === 0) { sfx('impact_hit', 0.8, 0.7); sfx('whoosh_heavy', 0.6); } },
    cam: (l) => ({ x: 0, y: 2.2, dist: 9 + l.f / 60, yaw: 10, pitch: 4, fov: 40 }),
    over: (p, n) => cardWords(s, p, n, o) + bars(1) + flash(p, 6),
  };
}
/** a roster character doing their own system, two beats */
function system(n0: number, id: KitId, call: string, g: string, o: Partial<Shot> & { line?: string } = {}): Shot {
  const [nm, tt] = KIT[id];
  return fight(n0, n0 + 2, {
    who: [kitDef(id), hero({ armR: 'bat' })], hud: true, names: [[nm, tt], YOU], ...o,
    over: both(callAt(n0, 0.5, call, g), (p) => plate(nm, tt, p, true, PUR), o.line ? tagAt(n0, 1, o.line, { x: 68, y: 44, size: 4, rot: -4, box: INK }) : () => ''),
  });
}
/** one blow right on the beat */
const slap = (n: number, o: Partial<Shot>): Shot => fight(n, n + 1, { a: '40:RA', beat: { e: 'hit', lead: 3 }, ...o });

/** the snowman in March, standing, with a crocus at his feet; what changes is given per picture */
function march(l: Live, o: { flower: number; droop: number; rage: number; face: 'neutral' | 'angry' | 'sad'; p?: object }): void {
  const v = l.scene.views[0], f = l.w.f[0], fl = l.props.flower;
  l.scene.views[1].override = { visible: false, x: 6 }; f.x = 0;
  actor(v, { x: 0, z: 0, facing: 1, face: o.face, pose: pose({ twist: -58, hturn: 40, ly: 0.8, ry: 0.78, lp: -30, rp: -30, ...o.p }) });
  if (fl) {
    const k = clamp(o.flower); fl.visible = k > 0; fl.position.set(l.mem.fx ?? 0.75, mix(-0.36, 0, ease(k * 1.3)), 0.8); fl.scale.setScalar(2.1 * (0.35 + 0.65 * ease(k))); fl.rotation.set(0, -0.5, Math.sin(l.f / 30) * 0.03 * k);
    (l.mem as Record<string, number>).petal = -(0.08 + 0.38 * ease((k - 0.6) / 0.4));
  }
  l.mem.droop = o.droop; l.mem.rage = o.rage;
}
function marchSetup(l: Live): void {
  const c = crocus(); l.scene.scene.add(c.group); l.props.flower = c.group; c.group.visible = false;
  const petals = c.petals; l.mem.droop = 0; l.mem.rage = 0; l.mem.petal = -0.08;
  late(l, () => {
    const v = l.scene.views[0], nose = v.parts.head?.object, d = (l.mem.droop * Math.PI) / 180, P = 0.2;
    if (nose) { nose.rotation.z = -d; nose.position.set(P * (1 - Math.cos(d)), P * Math.sin(d), 0); }
    v.ctx.fx.rage.value = Math.max(v.ctx.fx.rage.value, l.mem.rage);
    petals.forEach((x, i) => { (x.parent as THREE.Object3D).rotation.x = 0; x.rotation.x = l.mem.petal * (i % 2 ? 0.8 : 1); });
  });
}
const thawed = (v: number) => (w: World) => { w.opts.thaw = { at: v, rate: 0 }; w.thaw = v; };
const birds = (l: Live, n0: number, from: number, to: number) => { for (let k = from; k < to; k += 0.75) if (l.f === at(n0, k)) sfx('bird', (k * 4) % 3 === 1 ? 0.55 : 0.8, 1 + ((Math.round(k * 4) % 5) - 2) * 0.04); };

// ------------------------------------------------------------------------------------------------ the select screen and its glass
function selectGag(n0: number, n1: number): Shot {
  let grid: Grid, head: HTMLElement;
  const hats: FighterDef[] = [hero({ hat: 'tophat', armR: 'bat' }), hero({ hat: 'crown', armR: 'chainsaw' })];
  return {
    at: B(n0), to: B(n1), stage: 'training', still: true, who: [hats[0], hats[1]], extras: [{ def: kitDef('bernd') }, { def: kitDef('karen') }],
    setup: async (l) => {
      await preload([...CELLS, ...GAG.map((_, i) => `gag${i}`)].filter((x) => x !== 'random').map((x) => `/portraits/${x}.webp`));
      grid = new Grid(['bernd', 'karen'], true, 'AGAINST THE COMPUTER', { hover() {}, pick() {}, unpick() {}, back() {}, clicker: () => 0 });
      head = grid.el.querySelector<HTMLElement>('.sel-head')!; grid.busy = true; grid.el.classList.add('gag');
      (grid as unknown as { fill(ids: string[], gag?: boolean): void }).fill([...GAG.map((_, i) => `gag${i}`), 'random'], true); grid.draw();
      head.innerHTML = '18 FIGHTERS!<span class="sel-sub">each one unique</span>';
      fixPics(grid.el); uiLayer(l, grid.el); l.mem.real = 0;
    },
    pose: (l) => {
      const f = l.f, cells = [...grid.el.querySelectorAll<HTMLElement>('.sel-cell')], real = f >= at(n0, 3);
      // the two in front: snowmen in hats, after the glass the real ones
      const [a, b] = l.scene.views, [c, d] = l.extras;
      const stand = (v: FighterView, x: number, facing: 1 | -1, face: 'smug' | 'angry' | 'grin') => actor(v, { x, z: -0.4, facing, face, pose: pose({ twist: -30 * facing, hturn: 20 * facing }) });
      if (!real) { stand(a, -2.3, 1, 'smug'); stand(b, 2.3, -1, 'smug'); c.override = { visible: false }; d.override = { visible: false }; }
      else { a.override = { visible: false }; b.override = { visible: false }; stand(c, -2.3, 1, 'angry'); stand(d, 2.4, -1, 'smug'); }
      if (f === 0) sfx('stamp');
      for (const [k, i] of [[0.5, 7], [0.75, 8], [1, 2]] as const) if (f === at(n0, k)) { cells.forEach((e, j) => e.classList.toggle('c1', j === i)); sfx('ui_move'); }
      if (f === at(n0, 1.5)) { grid.el.classList.add('crack'); sfx('guard_break'); sfx('record_scratch', 0.7); l.scene.camera.shake(0.2); }
      if (f === at(n0, 2.5)) {
        grid.el.classList.add('fly'); sfx('impact_hit', 0.7);
        cells.forEach((e, i) => { e.style.setProperty('--dx', `${((i % 6) - 2.5) * 22 + ((i * 37) % 11) - 5}vh`); e.style.setProperty('--dy', `${(Math.floor(i / 6) - 1) * 18 + 30 + ((i * 53) % 13)}vh`); e.style.setProperty('--r', `${((i * 71) % 90) - 45}deg`); });
      }
      if (real && !l.mem.real) {
        l.mem.real = 1; grid.el.classList.remove('gag', 'crack', 'fly');
        (grid as unknown as { fill(ids: string[]): void }).fill([...CELLS]); grid.busy = false; grid.draw(); head.textContent = 'OKAY. FOR REAL.'; sfx('ui_start');
        fixPics(grid.el);
      }
    },
    cam: () => ({ x: 0, y: 1.3, dist: 6.4, yaw: 0, pitch: 3, fov: 36 }),
    over: (p) => flash(p, 5) + flash(p - at(n0, 3), 6),
  };
}

// ------------------------------------------------------------------------------------------------ the map of the trip
function tripMap(n0: number, n1: number, speed = 1.9 * (BPM / 138)): Shot {
  let frame: ((dt: number, now: number) => void) | undefined, box: HTMLElement;
  return {
    at: B(n0), to: B(n1), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')],
    setup: async (l) => {
      hideAll(l); freshTimers(); await preload(['/portraits/own.webp']);
      const tp = newTrip(save, 'own', 7); tp.at = tp.stops.length;
      const s = mapScreen(tp, 'choose', { choose: (o) => travel(tp, o), go() {}, back() {} }, options(tp));
      frame = s.frame; box = uiLayer(l, s.el); fixPics(box);
    },
    pose: (l) => {
      tick(speed, () => { frame?.((1 / 60) * speed, l.f / 60); if (l.f === at(n0, 0.5)) box.querySelector<HTMLElement>('.tm-card.by-plane:not(.detour)')?.click(); });
      fixPics(box);
    },
    over: () => bars(1),
  };
}


/** the tear-off calendar of the cold open, from Christmas Eve to the first of March in one beat */
function calendar(p: number, n0: number): string {
  const M = ['JANUARY', 'FEBRUARY', 'MARCH', 'DECEMBER'], D = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  const day = (i: number) => { const d = new Date(2026, 11, 24 + i); return [M[(d.getMonth() + 1) % 12 === 0 ? 3 : d.getMonth()], d.getDate(), D[d.getDay()]] as const; };
  const PAGES = 67, k = clamp(p / at(n0, 1)), now = Math.min(PAGES, Math.floor(PAGES * k ** 1.5)), land = p - at(n0, 1);
  const page = (i: number, style = '') => { const [m, d, w] = day(i); return `<div style="position:absolute;inset:0;background:#fbfbf6;border-radius:1vh;box-shadow:0 1vh 0 rgba(0,0,0,.35);overflow:hidden;${style}"><div style="height:22%;background:${m === 'MARCH' ? '#2fbf4a' : '#e3000f'};display:grid;place-items:center;font:400 6vh/1 Anton;color:#fff;letter-spacing:.1em">${m}</div><div style="text-align:center;font:400 30vh/1.05 Anton;color:${INK}">${d}</div><div style="text-align:center;font:800 4vh/1 'Barlow Condensed';color:#555;letter-spacing:.2em">${w}</div></div>`; };
  const fly = [now - 1, now - 2].filter((i) => i >= 0 && now < PAGES).map((i, j) => page(i, `transform:translate(${(j + 1) * 30}%,${(j + 1) * 40}%) rotate(${(j + 1) * 18}deg);opacity:${0.7 - j * 0.3}`)).join('');
  return `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#3a4a6a,#141a2c 75%)"></div><div style="position:absolute;left:50%;top:50%;width:46vh;height:58vh;transform:translate(-50%,-50%) scale(${now >= PAGES ? Math.min(1.15, slam(land, 5)) : 1})">${page(now)}${fly}</div>`
    + (now >= PAGES ? flash(land, 6) : '');
}

// ------------------------------------------------------------------------------------------------ the bonus stage: the private jet
// Built from outside the bonus screen (src/ui/bonus.ts is not used): the airfield, the jet of src/assets/jet.ts as a model,
// the jet of src/game/bonus.ts as the second fighter (hidden, it only takes the blows), and the damage box, the pips, the
// call-outs and the title of the bonus screen through its classes in bonus.css. Each blow is its own shot, so that it lands
// on its beat; the next shot builds the jet again with what has come off so far, already lying on the apron.
/** the point of the screen (in % of width and height) where a point of the world is seen right now */
const onScreen = (l: Live, p: THREE.Vector3) => { const c = l.scene.camera.cam; c.updateMatrixWorld(); const v = p.clone().project(c); return { x: (v.x * 0.5 + 0.5) * 100, y: (0.5 - v.y * 0.5) * 100 }; };
let jetNow: JetModel | null = null;
/** the scene of a shot frees only what it built itself: the jet of the last shot goes when the next one is set up */
const dropJet = () => { jetNow?.dispose(); jetNow = null; };
/** the jet parked on the apron with `steps` of its 8 steps broken, the parts that came off already lying still */
function parkJet(l: Live, steps: number): JetModel {
  const j = buildJet(); l.scene.scene.add(j.group); j.warm(); j.setSteps(steps);
  for (let i = 0; i < 150; i++) j.update(1 / 60, i / 60);
  l.scene.views[1].override = { visible: false };
  return (jetNow = j);
}
/** euros of damage once `steps` steps are broken (the bonus screen counts the same: share of the jet times its price) */
const jetEuro = (steps: number) => (steps <= 0 ? 0 : Math.round((JET_PRICE * STEPS[Math.min(STEPS.length, steps) - 1].at) / 1000) * 1000);
/** the damage box under the clock, one pip for every step (the ones broken before this shot without their pop) */
function jetBox(l: Live, lit: number, title = false) {
  const d = uiLayer(l);
  d.innerHTML = `<div class="bn-box" style="top:4.5vh;scale:1.5;transform-origin:50% 0"><div class="bn-dmg"><span class="bn-dmg-l">DAMAGE</span><span class="bn-dmg-v"></span></div><div class="bn-pips">${STEPS.map((_, i) => `<i${i < lit ? ' class="on" style="animation:none"' : ''}></i>`).join('')}</div></div><div class="bn-call" style="top:31%"></div>`
    + (title ? '<div class="bn-title" style="top:30%"><b style="font-size:19vh">BONUS STAGE</b><span class="bn-sub" style="font-size:4.4vh;animation-delay:.1s">Smash the private jet!</span></div>' : '');
  const v = d.querySelector<HTMLElement>('.bn-dmg-v')!, call = d.querySelector<HTMLElement>('.bn-call')!, pips = [...d.querySelectorAll<HTMLElement>('.bn-pips i')];
  return {
    set: (eur: number) => { v.textContent = euro(eur, false); },
    lit: (n: number) => pips.forEach((x, i) => { if (i < n) x.classList.add('on'); }),
    call: (s: string) => { call.innerHTML = `<span>${s}</span>`; call.classList.add('on'); },
  };
}
/** what a blow of the trailer breaks: the words and sounds of the bonus screen for that step */
const BREAKS: Record<number, { word: string; at: 'door' | 'wing' | 'mid'; sfx: SfxName[]; vfx: VfxKind; boom: number }> = {
  3: { word: 'WHAM!', at: 'door', sfx: ['throw_slam', 'whoosh_heavy'], vfx: 'wall_splat', boom: 0.5 },
  5: { word: 'KABOOM!', at: 'wing', sfx: ['explosion', 'whoosh_huge'], vfx: 'explosion', boom: 0.7 },
  8: { word: 'BOOM!', at: 'mid', sfx: ['explosion', 'ko_boom'], vfx: 'explosion', boom: 1 },
};
function breakJet(l: Live, j: JetModel, to: number): void {
  const b = BREAKS[to], p = j.at(b.at);
  j.setSteps(to); for (const x of b.sfx) sfx(x);
  l.scene.vfx.spawn(b.vfx, { x: p.x, y: p.y, z: p.z, dir: 1, scale: 1 + b.boom });
  l.scene.vfx.word(b.word, { x: Math.min(4.4, p.x), y: Math.min(3.2, p.y + 0.8), z: Math.max(0.6, p.z), dir: 1, scale: 1.3 + b.boom * 0.4 });
  l.scene.camera.shake(0.3 + b.boom * 0.5); l.scene.camera.zoom(b.boom * 0.6); l.scene.flash(b.boom * 0.4);
}
/** one blow on the beat that breaks the jet from step `from` to step `to`; the counter races to the new sum */
function jetHit(n: number, from: number, to: number, who: FighterDef, cam: (t: number) => { x: number; y: number; dist: number; yaw: number }, o: Partial<Shot> = {}): Shot {
  let box: ReturnType<typeof jetBox>, hit = -1;
  return slap(n, {
    stage: 'airfield', who: [who, jetDef()], x: JET_X - 0.75, dist: 1.5, ...o,
    setup: (l) => { parkJet(l, from); box = jetBox(l, from); box.set(jetEuro(from)); hit = -1; },
    pose: (l) => {
      const j = jetNow!; holdJet(l.w);
      for (const e of l.w.events) if (e.e === 'hit' && e.who === 1) {
        j.hit(e.x, e.y, e.str, e.dir); l.scene.vfx.spawn(e.str >= 3 ? 'hit_saw' : 'armor', { x: e.x, y: e.y, z: 0.45, dir: e.dir, scale: 0.6 + e.str * 0.12 });
        if (hit < 0) { hit = l.f; breakJet(l, j, to); box.lit(to); if (STEPS[to - 1].id !== 'wreck') box.call(STEPS[to - 1].name.en); }
      }
      if (hit >= 0) box.set(mix(jetEuro(from), jetEuro(to), 1 - (1 - clamp((l.f - hit) / 22)) ** 3));
      j.update(1 / 60, l.f / 60);
    },
    cam: (l) => ({ ...cam(l.f / l.n), pitch: 3, fov: 34 }),
    over: (p) => (hit >= 0 ? flash(p - hit, 6) : ''),
  });
}

// ------------------------------------------------------------------------------------------------ after the credits: the secret
/** a dark roadside in sleet, a figure that drips, two eyes that open. Never his face, never his name, never how to meet him */
function slushTease(n0: number, n1: number): Shot {
  let head = { x: 50, y: 40 }, foot = { x: 50, y: 80 }, k = 1;
  return {
    at: B(n0), to: B(n1), stage: 'suburb', still: true, who: [foe('matsch'), kitDef('bernd')], prep: thawed(0.55),
    setup: (l) => {
      late(l, () => {
        // a silhouette: the whole figure tinted nearly black, the street dark and without colour
        const v = l.scene.views[0], fx = v.ctx.fx, g = pipe(l).grade;
        fx.flashColor.value.setHex(0x0c0b0a); fx.flashAmount.value = 0.97;
        g.exposure = 0.78; g.saturation = 0.1; g.vignette = 0.9; g.grain = 0.1; g.bloom = 0.2; g.highlights.setHex(0xd9ccb4); g.shadows.setHex(0x8c8070);
        head = onScreen(l, v.headPos); foot = onScreen(l, v.group.position);
        k = 1 / Math.max(0.5, l.scene.camera.cam.position.distanceTo(v.headPos));
      });
    },
    pose: (l) => {
      l.scene.views[1].override = { visible: false, x: 8 };
      actor(l.scene.views[0], { x: 0.15, z: 0, facing: 1, face: 'angry', pose: pose({ twist: -85, hturn: 0, hnod: 8, crouch: 0.12, lean: 5, ly: 0.74, ry: 0.72, lp: -34, rp: -34 }) });
      if (l.f === 0) { sfx('salt_spray', 0.55, 0.62); sfx('melt', 0.5, 0.7); }
      if (l.f === at(n0, 1)) { sfx('melt', 0.9, 0.55); sfx('impact_hit', 0.35, 0.5); }
    },
    cam: (l) => ({ x: 0.15, y: 1.05, dist: mix(7, 6.1, ease(l.f / l.n)), yaw: -10, pitch: -2, fov: 30 }),
    over: (p, n) => {
      const u = k * 186.6, eyes = clamp((p - at(n0, 1)) / 5), blinkOn = eyes > 0 && !(p > at(n0, 2) && p < at(n0, 2) + 4);
      // grey sleet in two layers, slanted, falling
      const sleet = (deg: number, gap: number, op: number, v: number) => `<div style="position:absolute;left:-30%;right:-30%;top:-160vh;height:320vh;transform:translate(${(-p * v * 0.18).toFixed(2)}vh,${(p * v).toFixed(2)}vh);background:repeating-linear-gradient(${deg}deg,transparent 0 ${gap}vh,rgba(205,200,190,${op}) ${gap}vh ${(gap + 0.16).toFixed(2)}vh)"></div>`;
      // drops that leave the figure and fall to the ground, and drips that hang from the top edge
      const drop = (i: number) => { const t = ((p / 60) * 1.4 + i * 0.29) % 1, dx = (((i * 37) % 9) - 4) * u * 0.07, y0 = mix(head.y, foot.y, 0.35 + ((i * 53) % 5) * 0.08); return `<div style="position:absolute;left:calc(${foot.x.toFixed(2)}% + ${dx.toFixed(2)}vh);top:${mix(y0, foot.y, t * t).toFixed(2)}%;width:${(u * 0.05).toFixed(2)}vh;height:${(u * 0.08).toFixed(2)}vh;translate:-50% 0;border-radius:50% 50% 45% 45%/60% 60% 40% 40%;background:#6f6a62;opacity:${(1 - t * 0.6).toFixed(2)}"></div>`; };
      const drip = (i: number) => { const len = 2 + ((i * 7) % 4) + Math.min(1, p / n) * (1.5 + (i % 4)); return `<div style="position:absolute;top:11.8vh;left:${(i * 8.3 + 2).toFixed(1)}%;width:1vh;height:${len.toFixed(2)}vh;border-radius:0 0 .5vh .5vh;background:linear-gradient(180deg,#4a463f,#2c2925)"></div>`; };
      const eye = (side: number) => `<div style="position:absolute;left:calc(${head.x.toFixed(2)}% + ${(side * u * 0.085).toFixed(2)}vh);top:calc(${head.y.toFixed(2)}% - ${(u * 0.02).toFixed(2)}vh);width:${(u * 0.05).toFixed(2)}vh;height:${(u * 0.05 * (blinkOn ? eyes : 0.08)).toFixed(2)}vh;translate:-50% -50%;border-radius:50%;background:#ffb070;box-shadow:0 0 ${(u * 0.05).toFixed(2)}vh ${(u * 0.02).toFixed(2)}vh #ff5a1f,0 0 ${(u * 0.18).toFixed(2)}vh #ff4a1a"></div>`;
      return `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 38%,rgba(38,33,27,.2) 0%,rgba(30,26,22,.55) 45%,rgba(10,9,8,.93) 100%)"></div>`
        + sleet(105, 3.1, 0.32, 2.2) + sleet(100, 5.3, 0.26, 1.7)
        + [0, 1, 2, 3].map(drop).join('') + (eyes > 0 ? eye(-1) + eye(1) : '') + bars(1) + Array.from({ length: 12 }, (_, i) => drip(i)).join('')
        + (p >= at(n0, 1.5) ? `<div style="position:absolute;left:50%;top:88%;translate:-50% -50%;opacity:${clamp((p - at(n0, 1.5)) / 8).toFixed(2)};font:700 italic 5.2vh/1 'Barlow Condensed';color:#bdb6aa;white-space:nowrap;text-shadow:0 .3vh 0 #000">(He has been by the roadside since February.)</div>` : '')
        + black(1 - clamp(p / 4)) + black((p - n + 6) / 6);
    },
  };
}

// ------------------------------------------------------------------------------------------------ the film
function shots(): Shot[] {
  const S: Shot[] = [];
  const add = (...x: Shot[]) => S.push(...x);
  // ---------------------------------------------------------------------------------------------- previously, on: the sun knocked out, on tape. (until March)
  add(fight(0, 4, {
    who: [hero({ armR: 'glove' }), foe('sun')], stage: 'summit', heat: 0.8, hp: [undefined, 60], prep: (w) => { w.f[1].phase = 2; }, a: '40:RA', dist: 1.45, beat: { e: 'ko', lead: F(1) }, seed: 9,
    setup: (l) => tape(l, true), pose: (l) => { fxOf(l).chroma = 0.0032; if (l.f === 0) sfx('tape_play', 0.9); if (l.f === at(0, 2)) { sfx('stamp'); sfx('crowd_cheer', 0.6); } },
    cam: (l) => (l.f < at(0, 1.3) ? null : { x: 0.4, y: 1.45, dist: mix(4.4, 3.8, ease((l.f - at(0, 1.3)) / F(2.7))), yaw: 16, pitch: -2, fov: 32 }),
    over: (p) => vhsOver(p, 'DEC 24 2026', '23:59')
      + (p < at(0, 2) ? `<div style="position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);text-align:center;white-space:nowrap"><div style="font:800 italic 4.6vh/1 'Barlow Condensed';letter-spacing:.22em;color:#cfe6ff;text-shadow:-.05em 0 0 rgba(255,40,80,.7),.05em 0 0 rgba(40,220,255,.7)">PREVIOUSLY, ON</div><div style="margin-top:1.2vh;font:400 10vh/1 Anton;color:#fff;-webkit-text-stroke:.12em ${INK};paint-order:stroke fill;text-shadow:-.05em 0 0 rgba(255,40,80,.85),.05em 0 0 rgba(40,220,255,.85);scale:${Math.min(1.2, slam(p - 3, 6)).toFixed(3)}">RAGE OF THE SNOWMAN</div></div>` : '')
      + (p >= at(0, 2) ? `<div style="position:absolute;left:50%;top:22%;translate:-50% -50%;rotate:-2deg;scale:${Math.min(1.2, slam(p - at(0, 2), 6)).toFixed(3)};white-space:nowrap;font:400 12vh/1 Anton;color:#fff;-webkit-text-stroke:.12em ${INK};paint-order:stroke fill;text-shadow:.04em .07em 0 ${INK},-.04em 0 0 rgba(255,40,80,.5),.04em 0 0 rgba(40,220,255,.5)">THE WINTER IS SAVED.</div>` : ''),
  }));
  add({ at: B(4), to: B(6), stage: 'summit', still: true, who: [hero(), foe('sun')], setup: (l) => hideAll(l),
    pose: (l) => { if (l.f === 0) { sfx('record_scratch', 0.8); sfx('glitch', 0.5); } },
    over: (p) => black(1) + `<div style="position:absolute;left:50%;top:50%;translate:-50% -50%;scale:${Math.min(1.15, slam(p - 2, 5)).toFixed(3)};font:700 italic 9.5vh/1 'Barlow Condensed';color:#e8f2ff;white-space:nowrap">(until March)</div>` });
  add({ at: B(6), to: B(8), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')], setup: (l) => hideAll(l),
    pose: (l) => { for (let k = 0; k < 1; k += 0.125) if (l.f === at(6, k)) sfx('ui_page', 0.6, 1 + k * 0.4); if (l.f === at(6, 1)) sfx('stamp', 1, 0.75); birds(l, 6, 1.4, 2); },
    over: (p) => calendar(p, 6) });

  // ---------------------------------------------------------------------------------------------- the clichés of sequel trailers
  add(card(8, 10, 'This March', 'suburb'));
  add({ at: B(10), to: B(14), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')], prep: thawed(0.8), setup: (l) => marchSetup(l),
    pose: (l) => { const look = ease((l.f - at(10, 2.5)) / 16); march(l, { flower: (l.f - at(10, 0.4)) / F(2.4), droop: 0, rage: 0, face: 'neutral', p: { hturn: mix(40, 20, look), hnod: mix(0, 30, look), htilt: 10 * look, lean: 6 * look } }); birds(l, 10, 0, 4); if (l.f === at(10, 0.5)) sfx('snow_pickup', 0.5, 1.2); },
    cam: (l) => ({ x: mix(0.55, 0.45, l.f / l.n), y: mix(0.86, 0.76, ease(l.f / l.n)), dist: mix(4.5, 3.8, ease(l.f / l.n)), yaw: 14, pitch: -4, fov: 32 }),
    over: () => bars(1) });
  add(card(14, 16, 'One Snowman', 'suburb'));
  add({ at: B(16), to: B(20), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')], prep: thawed(0.8), setup: (l) => marchSetup(l),
    pose: (l) => {
      const f = l.f, sag = at(16, 1), mad = at(16, 2.5), k = clamp((f - sag) / 40);
      const droop = f > sag ? 16 * ease((f - sag) / 8) - Math.sin(k * Math.PI * 2.5) * 3 * (1 - k) : 0;
      march(l, { flower: 1, droop, rage: f >= mad ? ease((f - mad) / 6) : 0, face: f >= mad ? 'angry' : f > sag ? 'sad' : 'neutral', p: f >= mad ? { hturn: 62, hnod: -4 + Math.sin(f * 0.7) * 1.2, crouch: 0.28, lean: 10, lx: 0.3, ly: 0.72, lz: -0.5, lp: -20, rx: 0.3, ry: 0.72, rz: 0.5, rp: -20 } : { hturn: 62, hnod: 2 } });
      if (f === sag) sfx('melt', 0.4, 0.8); if (f === at(16, 0.4)) sfx('ui_tick', 0.5, 0.55);
      if (f === mad) { sfx('rage_on'); sfx('impact_hit', 0.6, 0.7); l.scene.camera.shake(0.7); const v = l.scene.views[0]; l.scene.vfx.spawn('rage_on', { x: v.headPos.x, y: 1, z: 0.3, dir: 1, scale: 1.4 }); v.flashNow(0xff5a1f, 0.8); }
    },
    cam: (l) => (l.f < at(16, 2.5) ? { x: 0.16, y: 1.5, dist: mix(2.3, 2.05, l.f / at(16, 2.5)), yaw: 14, pitch: 1, fov: 26 } : { x: 0.3, y: 1.3, dist: mix(2.3, 2.7, ease((l.f - at(16, 2.5)) / F(1.5))), yaw: 6, pitch: -4, fov: 30 }),
    over: (p) => bars(1) + flash(p - at(16, 2.5), 6, '#ff3d2e') });
  add(card(20, 22, 'Thirty Days', 'suburb'));
  add(tripMap(22, 26));
  add(card(26, 28, 'No Snow', 'ski'));
  add({ at: B(28), to: B(32), stage: 'ski', still: true, who: [hero(), kitDef('karen')],
    pose: (l) => { actor(l.scene.views[0], { x: -0.6, z: 0.4, facing: 1, face: 'sad', pose: pose({ twist: -10, hturn: -10, hnod: -8, ly: 0.8, ry: 0.78, lp: -30, rp: -30 }) }); l.scene.views[1].override = { visible: false }; if (l.f === 4) sfx('crowd_laugh', 0.3); },
    cam: (l) => ({ x: mix(-3, 2.5, ease(l.f / l.n)), y: mix(2.2, 3.2, l.f / l.n), dist: mix(9, 12, l.f / l.n), yaw: mix(-10, 6, l.f / l.n), pitch: -3, fov: 40 }),
    over: (p) => bars(1) + tagAt(28, 2, 'Snow: sold out', { x: 72, y: 76, box: RED, rot: -3 })(p) });
  add(card(32, 34, 'The Floor Is Melting', 'yard', { size: 13 }));
  add(fight(34, 37, { who: [hero({ armR: 'tree' }), kitDef('karen')], stage: 'yard', prep: thawed(0.04), a: '30:RA;84:LA;100:RA', b: '50:RA', dist: 1.5, beat: { e: 'hit', lead: 12 }, hud: true, names: [YOU, KIT.karen],
    pose: (l) => { l.w.thaw = mix(0.04, 1, ease(l.f / l.n)); },
    cam: (l) => ({ x: 0, y: 0.95, dist: 5.4, yaw: mix(-14, 10, l.f / l.n), pitch: 9, fov: 40 }), over: both(() => bars(1), slamAt(34, 2, 'Now with Spring', { x: 50, y: 30, size: 11, rot: -5, g: TOXIC })) }));
  add({ at: B(37), to: B(40), stage: 'yard', still: true, who: [hero(), kitDef('karen')], setup: (l) => hideAll(l),
    pose: (l) => { for (const k of [0, 1, 2]) if (l.f === at(37, k)) { sfx('stamp'); sfx('impact_hit', 0.7, [0.8, 0.9, 1][k]); } },
    cam: () => ({ x: 0, y: 1.6, dist: 7, yaw: 0, pitch: 2, fov: 36 }),
    over: (p) => { const k = p >= at(37, 2) ? 2 : p >= at(37, 1) ? 1 : 0, q = p - at(37, k);
      return black(0.8) + [sf('Super', { y: 50, size: 34, rot: -8, skew: -10, g: FIRE, scale: slam(q, 6) }), sf('II', { y: 50, size: 56, rot: 6, skew: -8, g: GOLD, scale: slam(q, 6) }), sf('Turbo', { y: 50, size: 34, rot: -5, skew: -12, g: ICY, scale: slam(q, 6) })][k] + flash(q, 6); } });

  // ---------------------------------------------------------------------------------------------- the drop: what is new
  add(selectGag(40, 44));
  add(system(44, 'bernd', 'Clock Stopped', GOLD, { a: '40:SP', dist: 2.0, beat: { e: 'trait', s: 'kit_lunch', lead: F(0.5) }, line: 'Lunch break. By law.' }));
  add(system(46, 'karen', 'The Manager', FIRE, { stage: 'ski', a: '40:SP+R', dist: 2.4, beat: { e: 'trait', s: 'kit_manager', lead: F(0.5) }, line: 'He is in a meeting after this.' }));
  add(system(48, 'harry', 'To the Moon', GOLD, { stage: 'skihall', a: '40:SP+R', dist: 2.2, beat: { e: 'trait', s: 'kit_pump', lead: F(0.5) }, line: 'Damage follows the chart.' }));
  add(system(50, 'frostine', 'Ring Light', PINK, { stage: 'glacier', a: '40:SP+D', b: '56:L*40', dist: 2.6, beat: { e: 'hit', lead: F(0.5) }, line: '+1 follower' }));
  add(system(52, 'klaus', 'Immovable', CHROME, { stage: 'summit', a: '40:SP+D', b: '70:RA', dist: 1.6, beat: { e: 'trait', s: 'kit_glued', lead: F(0.4) }, line: 'Glued. For the climate.' }));
  add(system(54, 'steve', 'Lag Switch', TOXIC, { stage: 'depot', a: '40:SP+R', dist: 2.0, beat: { e: 'trait', s: 'kit_lag', lead: F(0.5) }, line: 'Not lag. Skill.' }));
  add(system(56, 'bunny', 'Nose Theft', FIRE, { stage: 'easter', a: '40:SP+R', dist: 1.6, beat: { e: 'trait', s: 'kit_nose', lead: F(0.5) } }));
  add(fight(58, 62, { who: [hero({ armR: 'bat' }), kitDef('karen')], stage: 'glacier', rage: 3000, a: '40:RG+R', dist: 1.6, beat: { e: 'snow', s: 'avalanche', lead: F(3) }, hud: true, names: [YOU, KIT.karen],
    cam: (l) => ({ x: mix(0, 2.2, ease(l.f / F(3))), y: 1.1, dist: 5.6, yaw: -8, pitch: 4, fov: 36 }),
    over: both(slamAt(58, 0, 'Critical Mass', { x: 34, y: 24, size: 12, rot: -6, g: ICY }), slamAt(58, 3, 'Avalanche!', { x: 62, y: 46, size: 14, rot: -4, g: CHROME })) }));
  // the weather, faster: one beat each for sleet and föhn, two for the sun hole
  add(fight(62, 63, { who: [kitDef('frostine'), hero({ armR: 'pan' })], stage: 'glacier', prep: (w) => { thawed(0.3)(w); w.opts.weather = 'sleet'; }, a: '40:RA', dist: 1.3, beat: { e: 'hit', lead: F(0.5) },
    cam: () => ({ x: 0, y: 1.3, dist: 5.2, yaw: 12, pitch: 2, fov: 38 }), over: callAt(62, 0, 'Sleet', ICY, { size: 16 }) }));
  add(fight(63, 64, { who: [kitDef('karen'), hero({ armR: 'fish' })], stage: 'ski', prep: (w) => { thawed(0.45)(w); w.opts.weather = 'foehn'; w.wind = 1; w.windTo = 1; w.wxT = 9999; }, a: '40:RA', dist: 1.3, beat: { e: 'hit', lead: F(0.5) },
    cam: () => ({ x: 0, y: 1.3, dist: 5.2, yaw: -12, pitch: 2, fov: 38 }), over: callAt(63, 0, 'Föhn', FIRE, { size: 16 }) }));
  add(fight(64, 66, { who: [hero({ armR: 'chainsaw' }), kitDef('bernd')], stage: 'suburb', prep: (w) => { thawed(0.4)(w); w.opts.weather = 'sunhole'; w.hole = 0; w.holeV = 0.4; }, a: '40:RA', dist: 1.3, beat: { e: 'hit', lead: F(0.5) },
    cam: () => ({ x: 0, y: 1.6, dist: 6, yaw: 6, pitch: 8, fov: 40 }), over: callAt(64, 0, 'Sun Hole', GOLD, { size: 16 }) }));

  // ---------------------------------------------------------------------------------------------- the bonus stage: BONUS STAGE, two blows, the wreck, the owner
  add({ at: B(66), to: B(67), stage: 'airfield', still: true, who: [hero({ armR: 'bat' }), jetDef()],
    setup: (l) => { parkJet(l, 0); jetBox(l, 0, true).set(0); },
    pose: (l) => {
      actor(l.scene.views[0], { x: JET_X - 1.5, z: 0, facing: 1, face: 'angry', clip: 'idle', t: ((l.f / 60) * 0.8) % 1 }); jetNow!.update(1 / 60, l.f / 60);
      if (l.f === 0) { sfx('jet_flyby', 0.7); sfx('stamp'); sfx('airhorn', 0.4); }
    },
    cam: (l) => ({ x: mix(2.7, 2.3, l.f / l.n), y: 1.8, dist: mix(10.8, 9.8, ease(l.f / l.n)), yaw: 6, pitch: 3, fov: 32 }),
    over: (p) => flash(p, 6) });
  add(jetHit(67, 0, 3, hero({ armR: 'bat' }), (t) => ({ x: mix(1.3, 1.15, t), y: 1.45, dist: mix(6.2, 5.8, t), yaw: 16 })));
  add(jetHit(68, 3, 5, hero({ armR: 'tree' }), (t) => ({ x: mix(2, 2.2, t), y: 1.5, dist: mix(8.4, 8, t), yaw: -4 }), { x: JET_X - 0.8, dist: 1.6 }));
  {
    let box: ReturnType<typeof jetBox>, bubble: HTMLElement, said = false;
    add({ at: B(69), to: B(72), stage: 'airfield', still: true, who: [hero({ armR: 'chainsaw' }), jetDef()],
      setup: (l) => {
        parkJet(l, 5); box = jetBox(l, 5); box.set(jetEuro(5)); said = false;
        bubble = uiLayer(l); bubble.innerHTML = '<div class="bubble"><p style="font-size:4.6vh;max-width:none">No matter. I have three more.<br>All offset.</p></div>'; bubble = bubble.firstElementChild as HTMLElement;
        late(l, () => { const h = onScreen(l, l.scene.views[1].headPos); bubble.style.left = `${h.x.toFixed(2)}%`; bubble.style.top = `${(h.y - 7).toFixed(2)}%`; });
      },
      pose: (l) => {
        const j = jetNow!, f = l.f, [you, owner] = l.scene.views, run = ease(f / F(1));
        if (f === 0) { breakJet(l, j, 8); box.lit(8); sfx('crowd_cheer', 0.5); }
        box.set(mix(jetEuro(5), JET_PRICE, 1 - (1 - clamp(f / 26)) ** 3));
        actor(you, { x: JET_X - 1.6, z: 0.4, facing: 1, face: 'grin', pose: pose(dance(f / F(1), 0, 1)) });
        actor(owner, f < F(1) ? { x: mix(-6.4, -2, run), z: -0.8, facing: 1, face: 'shock', clip: 'walkF', t: ((f / 60) * 1.8) % 1 } : { x: -2, z: -0.8, facing: 1, face: f < at(69, 1.4) ? 'shock' : 'smug', clip: 'idle', t: ((f / 60) * 0.6) % 1 });
        if (f >= at(69, 1) && !said) { said = true; bubble.classList.add('on'); audio.voice('huge', 'talk'); }
        if (f === at(69, 2)) sfx('sad_trombone', 0.5);
        j.update(1 / 60, (150 + f) / 60);
      },
      cam: (l) => ({ x: mix(0.5, -0.2, ease(l.f / l.n)), y: 1.55, dist: mix(9, 7.8, ease(l.f / l.n)), yaw: 8, pitch: 3, fov: 34 }),
      over: (p) => sf('Wrecked!', { y: 34, size: 20, rot: -4, g: FIRE, scale: slam(p, 8), op: p < F(0.85) ? 1 : 1 - (p - F(0.85)) / 6 }) + flash(p, 10) });
  }

  // ---------------------------------------------------------------------------------------------- the break: what every sequel needs
  add({ at: B(72), to: B(76), stage: 'easter', still: true, who: [hero(), kitDef('bunny')],
    setup: (l) => { hideAll(l); freshTimers(); const cab = new Cabinet(); cab.el.style.cssText = 'left:50%;right:auto;bottom:4%;width:36%;height:86%;transform:translateX(-50%) perspective(120vh) rotateY(-9deg)'; uiLayer(l, marketDressing(), cab.el); (l.props as Record<string, unknown>).cab = cab as unknown as THREE.Object3D; },
    pose: (l) => { const cab = l.props.cab as unknown as Cabinet; tick(1, () => { cab.frame(1 / 60); if (l.f === at(72, 2)) cab.coin(); }); },
    cam: (l) => ({ x: 0, y: 2, dist: mix(9, 7.5, l.f / l.n), yaw: 0, pitch: 2, fov: 40 }),
    over: both(() => '<div style="position:absolute;inset:0;background:rgba(6,8,24,.45)"></div>', slamAt(72, 0.5, 'Part 1 included', { x: 24, y: 20, size: 9, rot: -6, g: GOLD }), tagAt(72, 1.5, 'as a cabinet from 1991', { x: 24, y: 33, size: 4.4, rot: -4 })) });
  add({ at: B(76), to: B(80), stage: 'yard', still: true, who: [hero(), kitDef('bernd')], setup: (l) => hideAll(l),
    pose: (l) => { if (l.f === 0 || l.f === at(76, 1)) sfx('whoosh_heavy', 0.6); if (l.f === at(76, 2)) { sfx('stamp'); sfx('cash_register', 0.6); } if (l.f === at(76, 3)) sfx('rimshot', 0.7); },
    over: (p) => `<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,#1e2a66,#070918 75%)"></div>`
      + logo2(p, 76, { x: 25, y: 44, w: 66, super: 0, ii: 0, turbo: 0 }) + (p >= at(76, 1) ? logo2(p, 77, { x: 75, y: 44, w: 66, super: 0, ii: 0, turbo: 0, rm: 1 }) : '')
      + text('Before', { x: 25, y: 80, size: 6, rot: 0, box: INK }) + (p >= at(76, 1) ? text('After', { x: 75, y: 80, size: 6, rot: 0, box: RED, scale: slam(p - at(76, 1), 5) }) : '')
      + (p >= at(76, 3) ? text('(changes nothing)', { y: 91, size: 6.4, rot: -2, font: "'Barlow Condensed'", color: YEL, scale: Math.min(1, slam(p - at(76, 3), 5)) }) : '') });
  add({ at: B(80), to: B(84), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')], prep: thawed(1),
    setup: (l) => marchSetup(l),
    pose: (l) => { march(l, { flower: 1, droop: 16, rage: 0, face: 'sad', p: { hturn: 30, hnod: 14 } }); birds(l, 80, 0, 2); if (l.f === at(80, 2)) { sfx('cash_register'); sfx('stamp'); } },
    cam: (l) => ({ x: 0.3, y: 1.2, dist: mix(4.2, 3.6, l.f / l.n), yaw: 18, pitch: 2, fov: 32 }),
    over: both(slamAt(80, 0.5, 'Season Pass', { x: 66, y: 26, size: 12, rot: -5, g: GOLD }), tagAt(80, 1.5, 'Contains: spring.', { x: 66, y: 44, size: 6.4, rot: -3, box: GRN }), tagAt(80, 2.5, 'Not contained: preventing spring.', { x: 66, y: 56, size: 4, rot: -2, box: INK })) });
  add({ at: B(84), to: B(86), stage: 'yard', still: true, who: [hero(), kitDef('bernd')], setup: (l) => hideAll(l), pose: (l) => { if (l.f === 0) sfx('impact_hit', 0.5, 0.8); }, over: (p) => quote('Same game.', 'the snowman’s mum', 'who has not played it', p) });
  add({ at: B(86), to: B(88), stage: 'yard', still: true, who: [hero(), kitDef('bernd')], setup: (l) => hideAll(l), pose: (l) => { if (l.f === 0) sfx('impact_hit', 0.5, 0.9); if (l.f === at(86, 1)) sfx('camera_shutter', 0.7); }, over: (p) => quote('10/10', 'frostine_official', '2.1M followers (bought)', p) });

  // ---------------------------------------------------------------------------------------------- the second drop: a new challenger, blows on every beat, the Easter bonfire
  add({ at: B(88), to: B(92), stage: 'glacier', still: true, who: [hero({ armR: 'cane' }), kitDef('steve')],
    setup: (l) => { const s = challengerBanner(() => {}); uiLayer(l, s.el); },
    pose: (l) => { actor(l.scene.views[0], { x: -1.2, z: 0, facing: 1, face: 'shock', pose: pose({ lean: -8 }) }); actor(l.scene.views[1], { x: 1.3, z: 0, facing: -1, face: 'grin', pose: pose({ lean: 10, crouch: 0.2 }) }); if (l.f === 0) { sfx('airhorn', 0.7); sfx('crowd_gasp', 0.6); } },
    cam: (l) => ({ x: 0, y: 1.3, dist: mix(6.5, 5, l.f / l.n), yaw: -8, pitch: 3, fov: 36 }), over: (p) => flash(p, 8) });
  const kit = (id: KitId) => kitDef(id);
  add(slap(92, { who: [hero({ armR: 'chainsaw' }), kit('bernd')], stage: 'suburb' }));
  add(slap(93, { who: [kit('karen'), hero()], stage: 'ski' }));
  add(slap(94, { who: [hero({ armR: 'tree' }), kit('harry')], stage: 'skihall', dist: 1.6 }));
  add(slap(95, { who: [kit('frostine'), hero()], stage: 'glacier' }));
  add(slap(96, { who: [hero({ armR: 'fish' }), kit('klaus')], stage: 'depot' }));
  add(slap(97, { who: [kit('steve'), hero()], stage: 'depot' }));
  add(slap(98, { who: [kit('bunny'), hero()], stage: 'easter' }));
  add(slap(99, { who: [hero({ armR: 'pan' }), kit('karen')], stage: 'suburb' }));
  add(slap(100, { who: [kit('bernd'), hero()], stage: 'skihall' }));
  add(slap(101, { who: [hero({ armR: 'sword' }), kit('steve')], stage: 'glacier' }));
  add(slap(102, { who: [kit('harry'), hero()], stage: 'ski' }));
  add(slap(103, { who: [hero({ armR: 'glove' }), kit('bunny')], stage: 'easter', a: '40:IM', dist: 1.8, beat: { e: 'hit', lead: 4 } }));
  add(fight(104, 108, { who: [kit('bunny'), hero({ armR: 'bat' })], stage: 'easter', rage: 3000, a: '40:RG', dist: 1.4, beat: { e: 'hit', lead: F(3) }, hud: true, names: [KIT.bunny, YOU],
    over: callAt(104, 0.5, 'Easter Is<br>Cancelled', FIRE, { size: 10 }) }));
  add(fight(108, 112, { who: [hero({ armR: 'chainsaw' }), kit('bunny')], stage: 'easter', rage: 3000, a: '40:RG', dist: 1.3, beat: { e: 'cineHit', last: true, lead: F(3) } }));
  add(fight(112, 120, { who: [hero({ armR: 'tree', hat: 'crown' }), kit('bunny')], stage: 'easter', hp: [undefined, 60], a: '80:RA', dist: 1.5, beat: { e: 'ko', lead: F(2) }, hud: true, names: [YOU, KIT.bunny],
    cam: (l) => (l.f < F(3.5) ? null : { x: 0.6, y: 1.4, dist: mix(5, 6.6, ease((l.f - F(3.5)) / F(4))), yaw: mix(-4, -16, ease((l.f - F(3.5)) / F(4.5))), pitch: 4, fov: 36 }),
    over: (p) => (p >= at(112, 2) ? sf('K.O.', { y: 40, size: 34, rot: -4, g: FIRE, scale: slam(p - at(112, 2), 8), op: p < at(112, 4) ? 1 : Math.max(0, 1 - (p - at(112, 4)) / 8) }) + flash(p - at(112, 2), 12) : '')
      + slamAt(112, 4.5, 'Spring is postponed.', { y: 30, size: 9, rot: -3, g: TOXIC })(p) + tagAt(112, 6, '(until April)', { y: 44, size: 5, rot: -2 })(p) }));

  // ---------------------------------------------------------------------------------------------- the end: the logo, the crocus, RAGE, and where to play
  const endPose = (l: Live, mad: number) => {
    march(l, { flower: 1, droop: 16, rage: l.f >= mad ? 1 : 0.4, face: 'angry', p: { hturn: 50, hnod: -4 + Math.sin(l.f * 0.7) * 1.2, crouch: 0.28, lean: 10, lx: 0.3, ly: 0.72, lz: -0.5, lp: -20, rx: 0.3, ry: 0.72, rz: 0.5, rp: -20 } });
  };
  add({ at: B(120), to: B(128), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')], prep: thawed(0.85), setup: (l) => { marchSetup(l); l.mem.fx = -0.62; },
    pose: (l) => {
      endPose(l, at(120, 4));
      if (l.f === 0) { sfx('super_hit', 0.7); sfx('impact_hit', 0.8); } for (const k of [1, 2, 3]) if (l.f === at(120, k)) { sfx('stamp'); sfx(k === 3 ? 'rocket_ignite' : 'impact_hit', 0.5); }
      if (l.f === at(120, 4)) { sfx('stamp', 1, 0.8); sfx('rage_on'); l.scene.camera.shake(0.6); const v = l.scene.views[0]; l.scene.vfx.spawn('rage_on', { x: v.headPos.x, y: 1, z: 0.3, dir: 1, scale: 1.4 }); }
    },
    cam: (l) => ({ x: -1.05 - l.f / 2400, y: 1.22, dist: 4.4 - l.f / 1200, yaw: 14, pitch: 0, fov: 34 }),
    over: (p) => `<div style="position:absolute;inset:0;background:linear-gradient(100deg,rgba(5,7,15,.6),rgba(5,7,15,.05) 62%)"></div>` + logo2(p, 120, { x: 33, y: 36, w: 74, super: 1, ii: 2, turbo: 3 }) + rage(p - at(120, 4), 30, 80) + flash(p, 8) + flash(p - at(120, 4), 6, '#ff3d2e') });
  add({ at: B(128), to: B(END), stage: 'suburb', still: true, who: [hero(), kitDef('bernd')], prep: thawed(0.85), setup: (l) => marchSetup(l),
    pose: (l) => { endPose(l, 0); if (l.f === 0) { sfx('stamp'); sfx('impact_hit', 0.7); } if (l.f === at(128, 2)) sfx('ui_select', 0.6); birds(l, 128, 4, 8); },
    cam: (l) => ({ x: -0.2, y: 1.5, dist: 4.6 + l.f / 900, yaw: -10, pitch: -2, fov: 34 }),
    over: (p, n) => black(0.62) + logo2(p, 128, { y: 30, w: 70, super: 0, ii: 0, turbo: 0 })
      + sf('Play in your browser', { y: 70, size: 10, rot: -3, g: FIRE, scale: slam(p, 6) })
      + (p >= at(128, 2) ? text('Same game. New hats. (Not really.)', { y: 84, size: 4.4, rot: 0, font: "'Barlow Condensed'", color: YEL, scale: Math.min(1, slam(p - at(128, 2), 5)) }) : '')
      + scan(0.2) + black((p - n + F(1)) / F(1)) });

  // ---------------------------------------------------------------------------------------------- after the credits
  add(slushTease(END, END + STING));
  return S;
}

// ------------------------------------------------------------------------------------------------ both films
/** the shots of the given beat ranges of the long film, one after the other; black until the first downbeat */
function edit(ranges: [number, number][]): Film {
  const all = shots().map((s) => ({ ...s, setup: (l: Live) => { freshTimers(); dropJet(); tape(l, false); soft(''); return s.setup?.(l); } })), out: Shot[] = [];
  let pos = 0;
  for (const [a, b] of ranges) {
    const d = (a - pos) * SPB;
    for (const s of all) if (s.at >= B(a) - 1e-6 && s.to <= B(b) + 1e-6) out.push({ ...s, at: s.at - d, to: s.to - d });
    pos += b - a;
  }
  if (OFFSET > 0) out.unshift({ at: 0, to: B(0), stage: 'yard', still: true, who: [hero(), kitDef('bernd')], setup: (l) => hideAll(l), over: () => black(1) });
  return { len: B(pos), shots: out };
}
/** about 60 s, and the secret after the credits */
export const filmSequel = (): Film => edit([[0, END + STING]]);
/** about 30 s: the cold open, SUPER II TURBO, the first drop up to the sun hole, BONUS STAGE and the jet's wing, Remastered,
 *  the season pass, the quotes, the end (without the secret) */
export const filmSequel30 = (): Film => edit([[0, 8], [37, 67], [68, 69], [76, 88], [120, END]]);
