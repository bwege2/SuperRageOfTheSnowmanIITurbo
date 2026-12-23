// "Rage, My Little Snowman", the whole song (143 s): the game as an arcade fighting game from 1991 that never stopped getting
// new editions. Attract mode, story mode, player select, the map with the plane, versus screen, round call, counters and
// parries, a bonus stage with a car, training mode with frame data, continue screen, win quote, a new challenger. 150 bpm.
import * as THREE from 'three';
import type { Face } from '../assets/contracts.ts';
import { cyl, extrude, rbox } from '../assets/stages/common-b.ts';
import { audio } from '../audio/engine.ts';
import type { FighterView } from '../render/fighterView.ts';
import type { Pose } from '../render/pose.ts';
import type { FighterDef } from '../sim/types.ts';
import { actor, black, dance, ease, foe, logo, me, mix, pose, slam, text, type Cam, type Film, type Live, type Shot } from './promo-kit.ts';

/** beat n of the song, in seconds */
const B = (n: number) => 0.058 + 0.4 * n;
export const YEL = '#ffe100', RED = '#ff2a3d', BLU = '#2f8fe8', ORA = '#ff7a1e', ICE = '#8fe3ff', PUR = '#4b2a91', INK = '#15161c', GRN = '#2fbf4a';
export const FIRE = 'linear-gradient(180deg,#fffbd6 0%,#ffe100 36%,#ff8a1e 54%,#e01b1b 100%)';
export const ICY = 'linear-gradient(180deg,#ffffff 0%,#c4f5ff 40%,#3fb6ff 56%,#1b4fd8 100%)';
export const GOLD = 'linear-gradient(180deg,#fff8d0 0%,#ffd23a 46%,#c47a0c 54%,#ffe27a 100%)';
export const TOXIC = 'linear-gradient(180deg,#f4ffd6 0%,#93ff5e 44%,#1fa83c 56%,#0b6a2a 100%)';
export const CHROME = 'linear-gradient(180deg,#ffffff 0%,#e4eaf6 44%,#66728f 52%,#d2daee 100%)';
export const PINK = 'linear-gradient(180deg,#fff0fb 0%,#ff9de4 44%,#d6249c 56%,#7a1170 100%)';

const plain = (o = {}) => me({ hat: 'none', ...o });
const sfx = (name: string, gain = 1) => audio.sfx(name as never, { gain } as never);

// ------------------------------------------------------------------------------------------------ words on top
export interface Big { x?: number; y?: number; size?: number; rot?: number; skew?: number; scale?: number; op?: number; g?: string; align?: 'left' | 'center' }
/** the shouted words of fighting games: gradient letters, black outline, white rim */
export const sf = (s: string, o: Big = {}) => {
  if ((o.scale ?? 1) <= 0 || (o.op ?? 1) <= 0) return '';
  const b = `position:absolute;left:${o.x ?? 50}%;top:${o.y ?? 45}%;transform:translate(${o.align === 'left' ? '0' : '-50%'},-50%) rotate(${o.rot ?? -4}deg) skewX(${o.skew ?? -9}deg) scale(${o.scale ?? 1});opacity:${o.op ?? 1};white-space:nowrap;text-align:center;font:400 ${o.size ?? 16}vh/.98 Anton;text-transform:uppercase;letter-spacing:.01em`;
  return `<div style="${b};color:#fff;-webkit-text-stroke:.36em #fff;filter:drop-shadow(.05em .09em 0 rgba(6,8,20,.85))">${s}</div><div style="${b};color:${INK};-webkit-text-stroke:.2em ${INK}">${s}</div><div style="${b};background:${o.g ?? FIRE};-webkit-background-clip:text;background-clip:text;color:transparent">${s}</div>`;
};
export const flash = (p: number, len = 8, c = '#fff') => (p < 0 || p >= len ? '' : `<div style="position:absolute;inset:0;background:${c};opacity:${(1 - p / len) * 0.85}"></div>`);
const fade = (p: number, n: number, k = 6) => (p < k ? 1 : p > n - k ? Math.max(0, (n - p) / k) : 1);
const blink = (p: number, per = 30) => p % per < per * 0.62;
const sub = (s: string, p: number, y = 88) => text(s, { y, size: 7.2, rot: 0, scale: Math.min(1, slam(p, 5)), op: p < 0 ? 0 : 1 });
export const scan = (op = 1) => `<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.32) 0 .28vh,transparent .28vh .56vh);opacity:${op}"></div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,0,0,${0.75 * op}) 100%)"></div>`;
export const arcade = (s: string, o: { x?: number; y?: number; size?: number; color?: string; op?: number } = {}) => `<div style="position:absolute;left:${o.x ?? 50}%;top:${o.y ?? 50}%;transform:translate(-50%,-50%);font:700 ${o.size ?? 5}vh/1 'DejaVu Sans Mono',monospace;letter-spacing:.12em;color:${o.color ?? '#fff'};opacity:${o.op ?? 1};text-shadow:0 0 1.2vh ${o.color ?? '#fff'},.35vh .35vh 0 #000;white-space:nowrap">${s}</div>`;
/** the name plate of a fighter, low on one side */
export const plate = (name: string, title: string, p: number, right = false, color = RED) => {
  const k = ease(p / 10), x = right ? 100 - 4 - (1 - k) * 40 : 4 - (1 - k) * 40;
  return `<div style="position:absolute;${right ? `right:${4 + (1 - k) * -40}%;text-align:right` : `left:${x}%`};top:70%;transform:skewX(-10deg);opacity:${k}"><div style="display:inline-block;background:${color};border:.5vh solid ${INK};box-shadow:0 0 0 .45vh #fff,1.2vh 1.2vh 0 .45vh rgba(6,8,20,.7);padding:.6vh 3vh;font:400 10vh/1.05 Anton;color:#fff;text-transform:uppercase">${name}</div><div style="margin-top:2.2vh;font:800 4.4vh/1 'Barlow Condensed';color:#fff;text-transform:uppercase;letter-spacing:.06em;-webkit-text-stroke:.12em ${INK};paint-order:stroke fill">${title}</div></div>`;
};
/** a fighter profile, typed line by line */
function card(title: string, rows: [string, string][], p: number, o: { x?: number; y?: number; per?: number; color?: string } = {}): string {
  const per = o.per ?? 18, k = ease(p / 8);
  const r = rows.map(([a, b], i) => { const t = p - 12 - i * per; if (t < 0) return ''; const s = b.slice(0, Math.floor(t * 1.6)); return `<div style="display:flex;gap:2.4vh;margin:.9vh 0"><span style="flex:0 0 32vh;color:${o.color ?? YEL}">${a}</span><span>${s}${s.length < b.length ? '▌' : ''}</span></div>`; }).join('');
  return `<div style="position:absolute;left:${o.x ?? 56}%;top:${o.y ?? 50}%;transform:translate(0,-50%) skewX(-4deg) translateX(${(1 - k) * 30}vh);opacity:${k};width:78vh;background:rgba(10,12,30,.9);border:.5vh solid ${INK};box-shadow:0 0 0 .45vh #fff,1.4vh 1.6vh 0 .45vh rgba(6,8,20,.7);padding:2.6vh 3.4vh;font:800 3.9vh/1.15 'Barlow Condensed';color:#fff;text-transform:uppercase;letter-spacing:.03em"><div style="font:400 5.6vh/1 Anton;color:${o.color ?? YEL};margin-bottom:1.6vh;letter-spacing:.04em">${title}</div>${r}</div>`;
}
/** joystick notation, the way move lists print it */
const pad = (seq: string[], o: { y?: number; scale?: number; strike?: boolean } = {}) => `<div style="position:absolute;left:50%;top:${o.y ?? 22}%;transform:translate(-50%,-50%) scale(${o.scale ?? 1});display:flex;gap:1.4vh;align-items:center">${seq.map((k) => (k === '+' ? `<b style="font:400 8vh Anton;color:#fff;-webkit-text-stroke:.14em ${INK};paint-order:stroke fill">+</b>` : `<i style="display:grid;place-items:center;width:11vh;height:11vh;border-radius:50%;background:${/P/.test(k) ? RED : INK};border:.6vh solid #fff;box-shadow:.6vh .7vh 0 rgba(6,8,20,.75);font:700 ${/P/.test(k) ? '6.6vh/1 Anton' : "6.8vh/1 'DejaVu Sans',sans-serif"};color:#fff;font-style:normal">${k}</i>`)).join('')}${o.strike ? `<div style="position:absolute;left:-4%;right:-4%;top:46%;height:1.6vh;background:${RED};border:.4vh solid #fff;transform:rotate(-5deg)"></div>` : ''}</div>`;
/** letterbox, the story mode tag and a skip button that never works */
function story(p: number): string {
  const total = Math.round((B(48) - B(12)) * 60), k = Math.min(1, p / (total - 30)), fail = p > total - 30, R = 2.6, C = 2 * Math.PI * R;
  return `<div style="position:absolute;left:0;right:0;top:0;height:11vh;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:11vh;background:#000"></div>`
    + `<div style="position:absolute;left:3%;top:5.5vh;transform:translateY(-50%);font:400 4.2vh/1 Anton;letter-spacing:.12em;color:${YEL}">STORY MODE</div>`
    + `<div style="position:absolute;right:3%;bottom:5.5vh;transform:translateY(50%);display:flex;align-items:center;gap:1.4vh;font:800 3.2vh/1 'Barlow Condensed';letter-spacing:.08em;color:${fail ? RED : '#cfd6ee'}">${fail ? 'SKIP FAILED. ENJOY.' : 'HOLD START TO SKIP'}<svg viewBox="0 0 6 6" style="width:4.4vh;height:4.4vh;transform:rotate(-90deg)"><circle cx="3" cy="3" r="${R}" fill="none" stroke="#3a4060" stroke-width=".7"/><circle cx="3" cy="3" r="${R}" fill="none" stroke="${fail ? RED : '#fff'}" stroke-width=".7" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - (fail ? 0.97 : k * 0.97))}"/></svg></div>`;
}
const line = (s: string, p: number) => text(s, { y: 94.5, size: 6.2, rot: 0, scale: Math.min(1, slam(p, 5)), op: p < 0 ? 0 : 1 });
const storyAt = (n0: number) => (p: number) => story(p + Math.round((B(n0) - B(12)) * 60));

// ------------------------------------------------------------------------------------------------ people and pictures
export const face = (l: Live, f: Face, p = {}) => { l.scene.views[1].override = { visible: false }; actor(l.scene.views[0], { x: 0, z: 0, facing: 1, face: f, pose: pose({ twist: -58, hturn: 42, ...p }) }); };
export const hideAll = (l: Live) => [...l.scene.views, ...l.extras].forEach((v) => { v.override = { visible: false }; });
const orbit = (o: Cam, d: Cam) => (l: Live): Cam => { const t = l.f / l.n; return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v as number) + ((d as Record<string, number>)[k] ?? 0) * t])) as Cam; };
const ROSTER = ['paul', 'sloppy', 'klaus', 'karen', 'chad', 'harry', 'bernd', 'frostine', 'dennis', 'nils', 'steve', 'guenther', 'bunny', 'santa', 'sun', 'ruprecht'];
const NAME: Record<string, [string, string]> = {
  you: ['You', 'Fresh Snow'], paul: ['Paul', 'Unpaid Intern'], sloppy: ['SLOPPY', '100 % Generated Content'], klaus: ['Gluey Klaus', 'Activist, Immobile'], karen: ['Karen', 'Dissatisfied Customer'],
  chad: ['Chad', 'Never Skips Arm Day'], harry: ['HODL Harry', 'Investor, Homeless'], bernd: ['Bernd', 'Civil Servant, Room 4.17'], frostine: ['frostine', '2.1M Followers (Bought)'],
  dennis: ['Dennis', 'Sorry We Missed You'], nils: ['Namaste Nils', 'Mindset Coach'], steve: ['Salty Steve', 'Global Rank 48,112'], guenther: ['Günther', 'Mulled Wine Regular'],
  bunny: ['Harald', 'Easter Bunny, Unemployed'], santa: ['Santa', 'Chief Executive Officer'], sun: ['Sunny', 'Global Warming'], ruprecht: ['???', 'Not for sale'],
};
const you = () => plain({ armR: 'chainsaw', back: 'scarf' });
/** how big a head is, against the snowman's */
const bigOf = (v: FighterView) => { const d = v.def as FighterDef & { tall?: number }; return Math.max(1, (d.tall ?? 1.8) / 1.8) * v.scale; };
/** the whole stage goes away for a portrait; the lights stay */
let savedBg: THREE.Color | THREE.Texture | null = null;
export function studio(l: Live, color: number, on: boolean): void {
  const st = l.scene.stage, sc = l.scene.scene;
  if (on) { savedBg = sc.background as THREE.Color | null; st.group.children.forEach((c) => { if (!(c as THREE.Light).isLight) c.visible = false; }); sc.background = new THREE.Color(color); }
  else { st.group.children.forEach((c) => { c.visible = true; }); sc.background = savedBg; }
}
/** green screen: the colour of the corner goes transparent, green fringes go grey */
export function keyOut(c: HTMLCanvasElement): HTMLCanvasElement {
  const g = c.getContext('2d')!, img = g.getImageData(0, 0, c.width, c.height), d = img.data, kr = d[0], kg = d[1], kb = d[2];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], dist = Math.hypot(r - kr, gg - kg, b - kb), a = Math.min(1, Math.max(0, (dist - 60) / 110));
    const spill = gg - Math.max(r, b); if (spill > 0) d[i + 1] = gg - spill * (1 - a * 0.6);
    d[i + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0); return c;
}
/** a portrait of one fighter: head (k ~ 1) or more of the body (k ~ 2.5) */
export function portrait(l: Live, v: FighterView, o: { w: number; h: number; facing: 1 | -1; face: Face; k?: number; yaw?: number; down?: number; pose?: Partial<Pose>; clip?: string; t?: number; key?: boolean }): HTMLCanvasElement {
  [...l.scene.views, ...l.extras].forEach((x) => { x.override = { visible: false }; });
  actor(v, { x: 0, z: 0, facing: o.facing, face: o.face, pose: pose({ twist: -40 * o.facing, ...o.pose }), clip: o.clip, t: o.t });
  v.update(l.w.f[1], l.w, 1 / 60, 0, false); v.update(l.w.f[1], l.w, 1 / 60, 0, false);
  const big = bigOf(v), k = o.k ?? 1, h = v.headPos;
  const c = l.shoot(o.w, o.h, { x: h.x * (1 - (k - 1) * 0.2) + o.facing * 0.05, y: mix(h.y, h.y * 0.55, Math.min(1, (k - 1) / 1.6)) - (o.down ?? 0) * big, dist: 1.6 * big * k, yaw: (o.yaw ?? 24) * o.facing, pitch: 3, roll: 0, fov: 28 });
  return o.key ? keyOut(c) : c;
}
export const canvasStyle = (c: HTMLCanvasElement, css: string) => { c.style.cssText = css; return c; };
export const div = (css: string, html = '') => { const d = document.createElement('div'); d.style.cssText = css; d.innerHTML = html; return d; };

// ------------------------------------------------------------------------------------------------ the screens
/** player select: everybody in a grid, the cursor hops on the beat and ends on the only playable character */
function selectScreen(n0: number, n1: number): Shot {
  const ids = ['paul', 'sloppy', 'klaus', 'karen', 'chad', 'harry', 'bernd', 'frostine', 'dennis', 'nils', 'steve', 'guenther', 'bunny', 'santa', 'you', 'sun', 'ruprecht', 'random'];
  const path = ['karen', 'chad', 'harry', 'santa', 'sun', 'ruprecht', 'steve', 'sloppy', 'paul', 'bernd', 'frostine', 'bunny', 'you'];
  const big: Record<string, HTMLCanvasElement> = {}, cells: Record<string, HTMLElement> = {}; let cursor: HTMLElement, hero: HTMLElement, label: HTMLElement;
  return {
    at: B(n0), to: B(n1), stage: 'shop', still: true, who: [you(), foe('santa')], extras: ROSTER.filter((i) => i !== 'santa').map((i) => ({ def: foe(i) })),
    setup: (l) => {
      const views: Record<string, FighterView> = { you: l.scene.views[0], santa: l.scene.views[1] }; ROSTER.filter((i) => i !== 'santa').forEach((i, k) => { views[i] = l.extras[k]; });
      studio(l, 0x141a3c, true);
      const heads: Record<string, HTMLCanvasElement> = {};
      for (const i of ids) if (views[i]) heads[i] = portrait(l, views[i], { w: 256, h: 256, facing: 1, face: i === 'you' ? 'angry' : 'smug', k: 1.05 });
      studio(l, 0, false); studio(l, 0x00ff00, true);
      for (const i of path) big[i] = portrait(l, views[i], { w: 620, h: 860, facing: 1, face: i === 'you' ? 'angry' : 'grin', k: 2.6, yaw: 18, key: true });
      studio(l, 0, false); hideAll(l);
      const root = div(`position:absolute;inset:0;background:radial-gradient(ellipse at 30% 40%,#2a3a8a 0%,#121638 55%,#07081a 100%)`);
      root.append(div(`position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.035) 0 2vh,transparent 2vh 5vh)`));
      hero = div(`position:absolute;left:5%;top:12%;width:43vh;height:60vh;transform:scale(1.36);transform-origin:top left`); root.append(hero);
      label = div(`position:absolute;left:3%;bottom:5%;width:70vh`); root.append(label);
      const grid = div(`position:absolute;right:3%;top:17%;display:grid;grid-template-columns:repeat(6,17vh);grid-auto-rows:17vh;gap:1.3vh`); root.append(grid);
      for (const i of ids) {
        const c = div(`position:relative;background:#0b0e24;border:.45vh solid #fff;box-shadow:.8vh .9vh 0 rgba(4,6,18,.8);overflow:hidden`);
        if (heads[i]) c.append(canvasStyle(heads[i], `width:100%;height:100%;display:block;${i === 'ruprecht' ? 'filter:brightness(0) drop-shadow(0 0 .6vh #ff2a3d)' : ''}`));
        if (i === 'random' || i === 'ruprecht') c.append(div(`position:absolute;inset:0;display:grid;place-items:center;font:400 11vh/1 Anton;color:${i === 'random' ? YEL : '#fff'};-webkit-text-stroke:.1em ${INK};paint-order:stroke fill`, '?'));
        c.append(div(`position:absolute;left:0;right:0;bottom:0;background:rgba(10,12,30,.85);font:800 2.3vh/1.5 'Barlow Condensed';color:#fff;text-align:center;text-transform:uppercase`, i === 'random' ? 'Random' : NAME[i][0]));
        cells[i] = c; grid.append(c);
      }
      cursor = div(`position:absolute;width:17vh;height:17vh;border:1vh solid ${RED};box-shadow:0 0 2vh ${RED},inset 0 0 2vh ${RED};pointer-events:none;transition:none`, `<span style="position:absolute;left:-1vh;top:-4.6vh;background:${RED};color:#fff;font:400 3.4vh/1.2 Anton;padding:0 1vh">1P</span>`);
      root.append(cursor); l.ui.append(root); l.mem.k = -1;
    },
    pose: (l) => {
      const k = Math.min(path.length - 1, Math.floor(l.f / 24)); if (k === l.mem.k) return; l.mem.k = k;
      const id = path[k], c = cells[id], r = c.getBoundingClientRect(); cursor.style.left = `${r.left - 4}px`; cursor.style.top = `${r.top - 4}px`;
      hero.replaceChildren(canvasStyle(big[id], 'width:100%;height:100%;display:block;filter:drop-shadow(1.2vh 1.4vh 0 rgba(4,6,18,.7))'));
      const [nm, tt] = NAME[id]; label.innerHTML = `<div style="font:400 11vh/1 Anton;color:#fff;text-transform:uppercase;-webkit-text-stroke:.1em ${INK};paint-order:stroke fill">${nm}</div><div style="font:800 4vh/1.2 'Barlow Condensed';color:${YEL};text-transform:uppercase;letter-spacing:.05em">${tt}</div>`;
      if (l.f > 0) sfx(id === 'you' ? 'ui_select' : 'ui_move', id === 'you' ? 1 : 0.8);
    },
    over: (p) => {
      const k = Math.floor(p / 24), done = k >= path.length - 1, q = p - (path.length - 1) * 24;
      return sf('Player Select', { y: 8, size: 9, rot: 0, skew: -8, g: FIRE }) + arcade(`TIME ${String(Math.max(0, 30 - k * 2)).padStart(2, '0')}`, { x: 92, y: 7, size: 4, color: YEL })
        + (done ? sf('Selected!', { x: 24, y: 56, size: 11, rot: -6, g: GOLD, scale: slam(q, 6) }) + (q > 20 ? text('The only playable character.', { x: 66, y: 92, size: 4.6, rot: 0, box: INK, color: '#fff', scale: Math.min(1, slam(q - 20, 5)) }) : '') + (q > 40 ? text('No DLC.', { x: 89, y: 92, size: 4.6, rot: 4, box: RED, scale: slam(q - 40, 5) }) : '') : '')
        + flash(q, 6);
    },
  };
}
/** the map with the plane: a private jet across the front yard */
function mapScreen(n0: number, n1: number): Shot {
  const P: [number, number][] = [[360, 760], [620, 260], [1260, 240], [1480, 610]];
  const at = (t: number): [number, number, number] => { const u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t]; const x = b.reduce((s, k, i) => s + k * P[i][0], 0), y = b.reduce((s, k, i) => s + k * P[i][1], 0), dx = d.reduce((s, k, i) => s + k * P[i][0], 0), dy = d.reduce((s, k, i) => s + k * P[i][1], 0); return [x, y, Math.atan2(dy, dx) * 180 / Math.PI]; };
  const land = 'M120 980 C 80 820 160 640 300 600 C 420 560 520 640 640 600 C 760 560 760 420 880 380 C 1000 340 1120 420 1240 380 C 1380 330 1500 380 1600 470 C 1720 580 1840 600 1880 720 C 1920 840 1860 1000 1700 1080 L 120 1080 Z';
  const isle = 'M520 120 C 600 60 760 80 820 150 C 880 220 780 300 680 290 C 580 280 460 200 520 120 Z', isle2 = 'M1500 120 C 1580 80 1720 110 1740 190 C 1760 260 1640 300 1560 270 C 1480 240 1440 160 1500 120 Z';
  const pin = (x: number, y: number, s: string, c: string, on: boolean) => `<g transform="translate(${x} ${y})"><circle r="${on ? 22 : 16}" fill="${c}" stroke="#fff" stroke-width="6"/><text x="0" y="${on ? -44 : -36}" text-anchor="middle" font-family="Anton" font-size="${on ? 46 : 36}" fill="#fff" stroke="${INK}" stroke-width="9" paint-order="stroke">${s}</text></g>`;
  const jet = `<path d="M-60 0 L30 -10 L60 0 L30 10 Z M-10 -6 L-30 -52 L-14 -52 L22 -6 Z M-10 6 L-30 52 L-14 52 L22 6 Z M-56 -3 L-70 -24 L-60 -24 L-44 -3 Z M-56 3 L-70 24 L-60 24 L-44 3 Z" fill="#f4f6ff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`;
  return {
    at: B(n0), to: B(n1), stage: 'yard', still: true, who: [plain(), foe('paul')], setup: (l) => hideAll(l),
    pose: (l) => { if (l.f === 2) sfx('jet_flyby', 0.9); },
    over: (p, n) => {
      const t = ease(Math.min(1, p / (n - 30))), [x, y, a] = at(t), trail = Array.from({ length: 41 }, (_, i) => at((t * i) / 40)).map(([u, v], i) => `${i ? 'L' : 'M'}${u.toFixed(0)} ${v.toFixed(0)}`).join(' ');
      const co2 = (t * 48.7).toFixed(1);
      return `<svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123a7a"/><stop offset="1" stop-color="#0a1c46"/></linearGradient></defs>
        <rect width="1920" height="1080" fill="url(#sea)"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 ${i * 96} H1920 M${i * 170} 0 V1080" stroke="#2b5aa8" stroke-width="2" opacity=".35"/>`).join('')}
        <path d="${land}" fill="#e8f3ff" stroke="${INK}" stroke-width="8"/><path d="${isle}" fill="#e8f3ff" stroke="${INK}" stroke-width="8"/><path d="${isle2}" fill="#e8f3ff" stroke="${INK}" stroke-width="8"/>
        <path d="${land}" fill="none" stroke="#9cc4ff" stroke-width="22" opacity=".5" transform="translate(0 14)"/>
        <path d="M${P[0][0]} ${P[0][1]} C ${P[1][0]} ${P[1][1]} ${P[2][0]} ${P[2][1]} ${P[3][0]} ${P[3][1]}" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="4 22" stroke-linecap="round" opacity=".45"/>
        <path d="${trail}" fill="none" stroke="${RED}" stroke-width="10" stroke-dasharray="26 18" stroke-linecap="round"/>
        ${pin(360, 760, 'FRONT YARD', BLU, false)}${pin(820, 640, 'CHRISTMAS MARKET', ORA, false)}${pin(1120, 470, "SANTA'S WORKSHOP", GRN, false)}${pin(1480, 610, 'CLIMATE SUMMIT', RED, t > 0.97)}${pin(1700, 900, '???', '#6a6f8a', false)}
        <circle cx="1480" cy="610" r="${70 + 8 * Math.sin(p / 4)}" fill="#ffb02e" opacity=".25"/>
        <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)}) scale(1.3)">${jet}</g>
        <g transform="translate(${(x - 95).toFixed(0)} ${(y - 74).toFixed(0)})"><rect x="-10" y="-36" width="190" height="48" fill="${GRN}" stroke="#fff" stroke-width="5"/><text x="85" y="2" text-anchor="middle" font-family="Anton" font-size="36" fill="#fff">ECO ONE</text></g>
      </svg>`
        + sf('Next stop: Climate Summit', { y: 9, size: 7.5, rot: 0, skew: -8, g: FIRE })
        + `<div style="position:absolute;left:3%;bottom:6%;background:rgba(8,10,28,.88);border:.45vh solid #fff;padding:1.6vh 2.6vh;font:800 3.6vh/1.35 'Barlow Condensed';color:#fff;text-transform:uppercase;letter-spacing:.04em">Distance: 900 m<br>Transport: private jet<br><span style="color:${YEL}">CO₂: ${co2} t</span></div>`
        + (p > n - 26 ? text('Short-haul. Obviously.', { x: 72, y: 90, size: 5.2, rot: -3, box: RED, scale: slam(p - n + 26, 5) }) : '');
    },
  };
}
/** versus screen: two portraits, diagonal colours, the VS slams in on the beat */
function vsScreen(n0: number, n1: number, foeId: string, flags: [string, string], stageName: string, top = ''): Shot {
  let L: HTMLCanvasElement, R: HTMLCanvasElement;
  return {
    at: B(n0), to: B(n1), stage: foeId === 'sun' ? 'summit' : 'factory', still: true, who: [you(), foe(foeId)],
    setup: (l) => {
      studio(l, 0x00ff00, true);
      L = portrait(l, l.scene.views[0], { w: 880, h: 1080, facing: 1, face: 'angry', k: 1.6, yaw: 22, down: 0.1, key: true });
      R = portrait(l, l.scene.views[1], { w: 880, h: 1080, facing: -1, face: 'smug', k: 1.6, yaw: 22, down: 0.1, key: true });
      studio(l, 0, false); hideAll(l);
      const root = div('position:absolute;inset:0;background:#000;overflow:hidden');
      root.append(div(`position:absolute;inset:0;background:linear-gradient(105deg,#c8102e 0%,#ff4a2a 49.6%,#fff 49.6%,#fff 50.4%,#1e4fd8 50.4%,#2f8fe8 100%)`));
      root.append(div(`position:absolute;inset:0;background:repeating-linear-gradient(105deg,rgba(0,0,0,.12) 0 1.2vh,transparent 1.2vh 3vh)`));
      root.append(canvasStyle(L, 'position:absolute;left:-4%;top:0;height:100%;filter:drop-shadow(1.4vh 1.4vh 0 rgba(6,8,20,.55))'), canvasStyle(R, 'position:absolute;right:-4%;top:0;height:100%;filter:drop-shadow(-1.4vh 1.4vh 0 rgba(6,8,20,.55))'));
      l.ui.append(root); l.mem.done = 0;
    },
    pose: (l) => {
      const k = ease(l.f / 10), d = (1 - k) * 60; L.style.transform = `translateX(${-d}vh)`; R.style.transform = `translateX(${d}vh)`;
      if (l.f === 0) sfx('whoosh_heavy'); if (l.f === 48) { sfx('stamp'); sfx('impact_hit', 0.7); }
    },
    over: (p, n) => {
      const [a, b] = NAME['you'], [c, d] = NAME[foeId];
      return (top ? sf(top, { y: 9, size: 7, rot: 0, skew: -8, g: FIRE, scale: slam(p - 4, 6) }) : '')
        + sf('VS', { y: 46, size: 34, rot: -6, skew: -12, g: GOLD, scale: slam(p - 48, 8) }) + flash(p - 48, 8)
        + plate(a, b, p - 6, false, RED) + plate(c, d, p - 14, true, BLU)
        + `<div style="position:absolute;left:4%;top:4%;font:800 3.4vh/1 'Barlow Condensed';color:#fff;letter-spacing:.08em;opacity:${ease((p - 20) / 8)}">⚑ ${flags[0]}</div><div style="position:absolute;right:4%;top:4%;font:800 3.4vh/1 'Barlow Condensed';color:#fff;letter-spacing:.08em;opacity:${ease((p - 26) / 8)}">${flags[1]} ⚑</div>`
        + (p > 70 ? text(`Stage: ${stageName}`, { y: 94, size: 4.2, rot: 0, box: INK, scale: Math.min(1, slam(p - 70, 5)) }) : '') + black((p - n + 5) / 5);
    },
  };
}
/** the screen after a lost fight: the winner says something wise */
function winQuote(n0: number, n1: number): Shot {
  const quote = 'You must defeat the Sun to stand a chance.';
  return {
    at: B(n0), to: B(n1), stage: 'factory', still: true, who: [you(), foe('santa')],
    setup: (l) => {
      studio(l, 0x0a0c1e, true);
      const W = portrait(l, l.scene.views[1], { w: 640, h: 720, facing: -1, face: 'smug', k: 1.6, yaw: 22, down: 0.1 }), Lo = portrait(l, l.scene.views[0], { w: 640, h: 720, facing: -1, face: 'ko', k: 1.35, yaw: 20, pose: { hnod: 16, htilt: 14 } });
      studio(l, 0, false); hideAll(l);
      const root = div('position:absolute;inset:0;background:#05060f'), frame = 'position:absolute;top:10%;width:62vh;height:70vh;border:.8vh solid #fff;box-shadow:0 0 0 .6vh #15161c,1.4vh 1.6vh 0 .6vh rgba(255,255,255,.08);overflow:hidden';
      const a = div(`${frame};left:8%`), b = div(`${frame};right:8%`); a.append(canvasStyle(W, 'width:100%;height:100%')); b.append(canvasStyle(Lo, 'width:100%;height:100%;filter:saturate(.35) brightness(.8)'));
      b.append(div('position:absolute;inset:0;background:radial-gradient(circle at 60% 40%,rgba(255,40,40,.0) 40%,rgba(120,0,0,.35) 100%)'));
      root.append(a, b); l.ui.append(root);
    },
    pose: (l) => { if (l.f % 3 === 0 && l.f > 24 && l.f < 24 + quote.length * 2) sfx('ui_tick', 0.35); },
    over: (p) => {
      const s = quote.slice(0, Math.max(0, Math.floor((p - 24) / 2)));
      return arcade('SANTA WINS', { x: 50, y: 5.5, size: 4.4, color: YEL })
        + `<div style="position:absolute;left:8%;right:8%;bottom:5%;min-height:13vh;border:.6vh solid #fff;background:#0a0c22;padding:2vh 3vh;font:700 4.6vh/1.3 'DejaVu Sans Mono',monospace;color:#fff;letter-spacing:.04em;text-transform:uppercase">${s}${p % 20 < 12 ? '▌' : ''}</div>`
        + scan(0.6) + black(1 - p / 8);
    },
  };
}

// ------------------------------------------------------------------------------------------------ the bonus stage
/** the neighbour's new electric pickup: flat steel, sharp edges, armoured glass. Pieces that can come off */
function steelTruck(l: Live): Record<string, THREE.Object3D> {
  const g = new THREE.Group(), M = (c: number, o: object = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.15, ...o });
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const steel = M(0xc9cfd8, { metalness: 0.72, roughness: 0.3, flatShading: true }), trim = M(0x2a2d34, { roughness: 0.85 });
  // one wedge from the nose up to the roof edge and down to the tail, the wheel arches cut in at an angle
  const arch = (c: number): [number, number][] => [[c + 0.62, 0.5], [c + 0.42, 0.98], [c - 0.42, 0.98], [c - 0.62, 0.5]];
  const body = add(extrude([[-2.4, 0.5], [-2.17, 0.5], ...arch(-1.55).reverse(), [0.93, 0.5], ...arch(1.55).reverse(), [2.38, 0.5], [2.42, 0.86], [2.38, 1.02], [-0.1, 1.92], [-2.4, 1.16]].map(([x, y]) => [x, y]) as [number, number][], 1.8, 0.015), steel);
  for (const c of [-1.55, 1.55]) for (const q of [[[c - 0.7, 0.5], [c - 0.62, 0.5], [c - 0.42, 0.98], [c - 0.47, 1.05]], [[c - 0.47, 1.05], [c - 0.42, 0.98], [c + 0.42, 0.98], [c + 0.47, 1.05]], [[c + 0.62, 0.5], [c + 0.7, 0.5], [c + 0.47, 1.05], [c + 0.42, 0.98]]] as [number, number][][]) add(extrude(q, 1.84, 0.005), trim);
  add(extrude([[-0.93, 0.5], [0.93, 0.5], [0.93, 0.6], [-0.93, 0.6]], 1.84, 0.005), trim);
  // armoured glass, and the same glass after a snowball
  const glass = M(0x161a24, { roughness: 0.08, metalness: 0.7 });
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#161a24'; x.fillRect(0, 0, 512, 256); x.strokeStyle = 'rgba(235,240,255,.9)'; x.lineWidth = 3;
  for (const [cx, cy] of [[190, 120]] as [number, number][]) { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + Math.sin(i * 7) * 0.2; x.beginPath(); x.moveTo(cx, cy); let px = cx, py = cy; for (let s = 1; s <= 6; s++) { px = cx + Math.cos(a + Math.sin(s * i) * 0.12) * s * 40; py = cy + Math.sin(a + Math.sin(s * i) * 0.12) * s * 40; x.lineTo(px, py); } x.stroke(); } for (let r = 22; r < 220; r += 30 + r * 0.2) { x.beginPath(); for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI * 2, j = r * (0.85 + 0.3 * Math.abs(Math.sin(i * 3.7 + r))); if (i) x.lineTo(cx + Math.cos(a) * j, cy + Math.sin(a) * j); else x.moveTo(cx + Math.cos(a) * j, cy + Math.sin(a) * j); } x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); }
  const tc = new THREE.CanvasTexture(c); tc.colorSpace = THREE.SRGBColorSpace;
  const cracked = new THREE.MeshStandardMaterial({ map: tc, roughness: 0.2, metalness: 0.3 });
  const pane = (pts: [number, number][]) => { const geo = extrude(pts, 0.02, 0); const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.4) / 2.8, (p.getY(i) - 1.25) / 0.7); return add(geo, glass, 0, 0, 0.905); };
  const rear = pane([[-0.12, 1.32], [-0.12, 1.79], [-1.3, 1.43], [-1.3, 1.32]]), front = pane([[0.02, 1.32], [1.28, 1.34], [0.02, 1.76]]);
  const wheels = [-1.55, 1.55].flatMap((wx) => [0.82, -0.82].map((z) => { const w = new THREE.Group(); w.position.set(wx, 0.42, z); add(cyl(0.42, 0.42, 0.32, 20).rotateX(Math.PI / 2), M(0x15171d, { roughness: 0.9 }), 0, 0, 0, w); add(cyl(0.3, 0.3, 0.04, 6).rotateX(Math.PI / 2), M(0x9aa2b0, { metalness: 0.8, roughness: 0.3, flatShading: true }), 0, 0, 0.17 * Math.sign(z), w); g.add(w); return w; }));
  add(rbox(0.03, 0.035, 1.76, 0.01), M(0xffffff, { emissive: 0xeaf4ff, emissiveIntensity: 2.4 }), 2.385, 1.0, 0);
  add(rbox(0.03, 0.05, 1.76, 0.01), M(0xff2030, { emissive: 0xff1020, emissiveIntensity: 2 }), -2.41, 1.12, 0);
  const pc = document.createElement('canvas'); pc.width = 300; pc.height = 88; const y = pc.getContext('2d')!; y.fillStyle = '#e9eef4'; y.fillRect(0, 0, 300, 88); y.fillStyle = '#1c55b8'; y.fillRect(0, 0, 40, 88); y.fillStyle = '#141a2a'; y.font = 'bold 60px sans-serif'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText('BRRR 24', 170, 48);
  const t = new THREE.CanvasTexture(pc); t.colorSpace = THREE.SRGBColorSpace; const plate = add(new THREE.PlaneGeometry(0.6, 0.18), new THREE.MeshBasicMaterial({ map: t }), -2.42, 0.72, 0); plate.rotation.y = -Math.PI / 2;
  // the front door skin sits on top, so that it can leave
  const door = add(extrude([[0.05, 0.64], [0.88, 0.64], [0.88, 1.28], [0.05, 1.28]], 0.02, 0.004), steel, 0, 0, 0.912);
  const ball = add(new THREE.SphereGeometry(0.13, 14, 10), M(0xf4f8ff, { roughness: 0.9 }), 0, -5, 0, l.scene.scene); ball.visible = false;
  g.position.set(2.75, 0, -0.2); l.scene.scene.add(g);
  return { car: g, body, door, plate, rear, front, ball, wh0: wheels[0], cracked: new THREE.Mesh(undefined, cracked) };
}
/** a blow: picture of the hit, the move, what breaks */
type Blow = [number, string, ('ball' | 'glass2' | 'door' | 'wheel' | 'plate' | 'final')[], string];
/** the long version: a blow on every beat from beat 1 to 12; the fourth is a snowball against the armoured glass */
const BONUS_LONG: Blow[] = (['r.chainsaw.st', 'r.chainsaw.fw', 'r.chainsaw.st', 'u.snowball', 'u.impact', 'r.chainsaw.st', 'r.chainsaw.fw', 'r.chainsaw.sp', 'r.chainsaw.st', 'r.chainsaw.cr', 'r.chainsaw.fw', 'u.impact'] as const)
  .map((m, h) => [(h + 1) * 24, m, ({ 3: ['ball'], 5: ['glass2'], 6: ['door'], 8: ['wheel'], 10: ['plate'], 11: ['final'] } as Record<number, Blow[2]>)[h] ?? [], ['CLANG!', 'KLONK!', 'DONG!', 'OOPS.', 'BAM!', 'KLIRR!', 'SCHEPPER!', 'CLANG!', 'BONK!', 'RATTER!', 'KNACK!', 'BZZZT!'][h]]);
function bonusStage(n0: number, n1: number, blows: Blow[] = BONUS_LONG, o: { time?: boolean; karen?: number; title?: number } = { time: true, karen: 24, title: 30 }): Shot {
  const lead = (b: Blow) => (b[1] === 'u.snowball' ? 16 : 7), has = (b: Blow, x: Blow[2][number]) => b[2].includes(x);
  const ballAt = blows.find((b) => has(b, 'ball'))?.[0] ?? -999, F = blows.find((b) => has(b, 'final'))?.[0] ?? 999, K = F + (o.karen ?? 24);
  return {
    at: B(n0), to: B(n1), stage: 'yard', still: true, who: [you(), foe('karen')],
    setup: (l) => { Object.assign(l.props, steelTruck(l)); l.mem.squash = 1; },
    pose: (l) => {
      const f = l.f, P = l.props, v = l.scene.views[0];
      let clip: string | null = null, t = 0;
      for (const b of blows) { const s = b[0] - lead(b); if (f >= s && f < s + 22) { clip = b[1]; t = (f - s) / 22; } }
      actor(v, { x: -0.55 + (clip === 'u.impact' ? 0.25 * Math.sin(Math.min(1, t) * Math.PI) : 0), z: 0.15, facing: 1, face: f > F ? 'grin' : 'angry', active: clip === 'u.snowball' ? 0 : 1, ...(clip ? { clip, t: Math.min(0.98, t) } : { pose: pose({ lean: 10, crouch: 0.2 }) }) });
      // the snowball: from the hand to the rear window, in nine pictures
      const ball = P.ball as THREE.Mesh, b0 = ballAt - 9, bt = (f - b0) / 9;
      ball.visible = bt >= 0 && bt < 1; if (ball.visible) ball.position.set(mix(-0.25, 2.05, bt), mix(1.55, 1.52, bt) + Math.sin(bt * Math.PI) * 0.25, mix(0.45, 0.74, bt));
      if (f === b0) sfx('snowball_throw');
      // Karen comes to see her truck
      const kv = l.scene.views[1], kt = ease((f - K - 5) / 20); kv.override = f < K ? { visible: false } : { visible: true, x: mix(5.8, 4.5, kt), z: 1.3, facing: -1, face: 'shock', pose: pose({ lean: -8, ly: 1.7, ry: 1.75, lx: 0.4, rx: 0.3, lz: -0.3, rz: 0.4 }) };
      const car = P.car as THREE.Group;
      blows.forEach((b, h) => {
        if (f !== b[0]) return;
        const fin = has(b, 'final'), s = fin ? 1.6 : 1; l.mem.hit = f; l.scene.camera.shake((has(b, 'ball') ? 0.15 : 0.35) * s); l.scene.flash(0.25 * s);
        if (has(b, 'ball')) { (P.rear as THREE.Mesh).material = (P.cracked as THREE.Mesh).material; l.scene.vfx.spawn('snowball_hit', { x: 2.05, y: 1.52, z: 0.8, dir: 1, scale: 1.1 }); sfx('snowball_hit'); sfx('guard_break', 0.9); sfx('crowd_gasp', 0.6); }
        else {
          sfx(b[1] === 'u.impact' ? 'impact_hit' : 'hit_saw', 0.9); sfx('armor', 0.8); l.mem.squash *= fin ? 0.55 : 0.95;
          l.scene.vfx.spawn(h % 2 ? 'hit_electric' : 'hit_saw', { x: 0.45, y: 0.9 + (h % 3) * 0.25, z: 0.6, dir: 1, scale: 1.2 * s }); l.scene.vfx.spawn('hit_heavy', { x: 0.5, y: 1.1, z: 0.6, dir: 1, scale: 0.8 });
        }
        if (has(b, 'glass2')) { (P.front as THREE.Mesh).material = (P.cracked as THREE.Mesh).material; sfx('guard_break', 0.7); } if (has(b, 'door')) l.mem.door = f; if (has(b, 'wheel')) l.mem.wheel = f; if (has(b, 'plate')) P.plate.visible = false;
        if (fin) { l.scene.vfx.spawn('explosion', { x: 2.6, y: 0.9, z: 0.3, dir: 1, scale: 2.2 }); l.scene.vfx.spawn('electric_aura', { x: 2.8, y: 1, z: 0.4, dir: 1, scale: 2.4 }); sfx('explosion'); sfx('tesla_zap'); sfx('crowd_cheer', 0.6); }
        l.scene.vfx.word(b[3], { x: 1.2 + (h % 3) * 0.6, y: 2.4 + (h % 2) * 0.3, z: 0.8, dir: 1, scale: fin ? 1.4 : 0.9 });
      });
      const since = f - (l.mem.hit ?? -99), jig = since < 12 ? Math.exp(-since / 4) * Math.sin(since * 1.9) : 0;
      car.scale.set(1 + (1 - l.mem.squash) * 0.25, l.mem.squash, 1); car.rotation.z = jig * 0.03 + (l.mem.wheel ? Math.min(0.09, (f - l.mem.wheel) * 0.01) : 0); car.position.x = 2.75 + jig * 0.04;
      if (l.mem.door) { const a = (f - l.mem.door) / 60; P.door.position.set(a * 3, Math.max(-0.6, a * 3 - a * a * 8), 0.912 + a * 2.2); P.door.rotation.set(a * 4, a * 2, a * 3); }
      if (l.mem.wheel) { const a = (f - l.mem.wheel) / 60; P.wh0.position.set(-1.55 - a * 3.4, 0.42 + Math.abs(Math.sin(a * 9)) * 0.3 * Math.exp(-a * 2), 0.82 + a * 1.6); P.wh0.rotation.z = a * 14; }
    },
    cam: (l) => ({ x: 1.9, y: 1.3, dist: mix(8, 7.3, l.f / l.n), yaw: 4, pitch: 4, fov: 34 }),
    over: (p, n) => {
      const k = Math.floor(p / 24), gl = p - ballAt, T = o.title ?? 30;
      return sf('Bonus Stage', { y: 11, size: 10, rot: -3, g: FIRE, scale: slam(p, 7), op: p < T ? 1 : Math.max(0, 1 - (p - T) / 8) })
        + (o.time && p > 40 ? arcade(`TIME ${String(Math.max(0, 30 - k * 2)).padStart(2, '0')}`, { x: 50, y: 7, size: 5, color: '#fff' }) : '')
        + (gl >= 2 && gl < 70 ? text('Armoured glass ✘', { x: 50, y: 24, size: 5.6, rot: -3, box: RED, scale: slam(gl - 2, 5), op: gl < 62 ? 1 : (70 - gl) / 8 }) : '')
        + (p > F + 5 ? sf('Perfect!', { x: 34, y: 24, size: 12, rot: -6, g: GOLD, scale: slam(p - F - 5, 6) }) + text('Panel gaps: fixed.', { x: 34, y: 38, size: 5.2, rot: -3, box: GRN, scale: slam(p - F - 14, 5) }) : '')
        + (p > K + 14 ? `<div style="position:absolute;right:4%;top:40%;max-width:48vh;background:#fff;border:.5vh solid ${INK};border-radius:2vh;padding:1.6vh 2.4vh;font:800 4vh/1.15 'Barlow Condensed';color:${INK};text-transform:uppercase;transform:rotate(2deg) scale(${Math.min(1, slam(p - K - 14, 5))})">I want to speak to your manufacturer!</div>` : '')
        + black((p - n + 4) / 4);
    },
  };
}

// ------------------------------------------------------------------------------------------------ training mode with frame data
function training(n0: number, n1: number): Shot {
  const tm = { mt: -1, max: -1, on: false }, M = { first: 24, last: 27, total: 46 };
  return {
    at: B(n0), to: B(n1), stage: 'training', who: [plain({ armR: 'chainsaw' }), foe('paul')], a: '40:R+RA*3', dist: 1.5, beat: { e: 'hit', lead: 60 }, hud: false,
    setup: (l) => { tm.mt = -1; tm.max = -1; tm.on = false; const m = l.w.defs[0].moves.fwH as unknown as { first: number; last: number; total: number } | undefined; if (m) Object.assign(M, { first: m.first, last: m.last, total: m.total }); },
    pose: (l) => { const f = l.w.f[0] as unknown as { state: string; slot?: string; mt: number }; if (f.state === 'attack' && f.slot === 'fwH') { tm.on = true; tm.mt = f.mt; tm.max = Math.max(tm.max, f.mt); } else if (tm.on) tm.max = M.total; },
    cam: (l) => ({ x: 0, y: 1.15, dist: 4.6, yaw: mix(10, 2, l.f / l.n), pitch: 2, fov: 34 }),
    over: (p) => {
      const cells = Array.from({ length: M.total }, (_, i) => { const n = i + 1, c = n < M.first ? '#3fd46c' : n <= M.last ? '#ff3d4e' : '#3f8bff', on = n <= tm.max; return `<i style="display:block;width:1.55vh;height:4vh;background:${on ? c : '#22263e'};border:.2vh solid #0a0c1c"></i>`; }).join('');
      const st = M.first, ac = M.last - M.first + 1, rc = M.total - M.last, rows: [string, string, number][] = [['Startup', `${st}f`, st], ['Active', `${ac}f`, M.last], ['Recovery', `${rc}f`, M.total], ['On hit', '+4', M.total + 10], ['On block', '−4', M.total + 22], ['On dignity', '−∞', M.total + 48]];
      const shown = (at: number) => tm.max >= Math.min(at, M.total) && (at <= M.total || p > 60 + at);
      return `<div style="position:absolute;left:3%;top:5%;font:400 5vh/1 Anton;color:#fff;letter-spacing:.06em;-webkit-text-stroke:.1em ${INK};paint-order:stroke fill">TRAINING MODE <span style="color:${ICE};font-size:3.4vh">· FREEZER</span></div>`
        + `<div style="position:absolute;right:3%;top:13%;width:58vh;background:rgba(8,10,28,.9);border:.45vh solid #fff;padding:2vh 2.8vh;font:800 4vh/1.4 'Barlow Condensed';color:#fff;text-transform:uppercase;letter-spacing:.04em"><div style="font:400 5vh/1.1 Anton;color:${YEL}">Tree Feller <span style="font:800 3vh 'Barlow Condensed';color:#9aa4c8">→ + heavy</span></div>${rows.map(([a, b, at]) => `<div style="display:flex;justify-content:space-between;opacity:${shown(at) ? 1 : 0.18}"><span>${a}</span><span style="color:${a === 'On dignity' ? RED : '#fff'}">${b}</span></div>`).join('')}</div>`
        + `<div style="position:absolute;left:50%;bottom:6%;transform:translateX(-50%);background:rgba(8,10,28,.88);border:.45vh solid #fff;padding:1.4vh 1.8vh"><div style="font:800 2.6vh/1 'Barlow Condensed';color:#cfd6ee;letter-spacing:.1em;margin-bottom:1vh">FRAME METER</div><div style="display:flex">${cells}</div></div>`
        + (p > 200 ? text('Hand-tuned. Every frame.', { x: 30, y: 74, size: 5, rot: -3, box: BLU, scale: slam(p - 200, 5) }) : '');
    },
  };
}

// ------------------------------------------------------------------------------------------------ the film
/** one blow, right on the beat */
const fight = (n0: number, n1: number, o: Partial<Shot>): Shot => ({ stage: 'yard', who: [plain(), foe('paul')], dist: 1.3, beat: { e: 'hit', lead: 10 }, ...o, at: B(n0), to: B(n1) });
const film = (lead = 72): Partial<Shot> => ({ rage: 3000, a: '40:RG', beat: { e: 'cineHit', last: true, lead } });
const call = (s: string, g: string, at = 10, o: Big = {}) => (p: number) => sf(s, { x: 26, y: 30, size: 11, rot: -7, g, scale: slam(p - at, 6), ...o });
const tag = (s: string, box: string, at = 6) => (p: number) => text(s, { x: 30, y: 86, size: 8.5, box, scale: slam(p - at, 6) });
const both = (...f: ((p: number, n: number) => string)[]) => (p: number, n: number) => f.map((x) => x(p, n)).join('');
const D2 = 252;

/** the motion inputs of other games, faster and faster: twelve cuts from beat 320 to 336 */
const inputCuts = (): Shot[] => ([
  [320, 322, { who: [plain({ armR: 'glove' }), foe('chad')], stage: 'factory', a: '40:RA' }],
  [322, 324, { who: [plain({ armR: 'bat' }), foe('nils')], stage: 'market', a: '40:RA' }],
  [324, 326, { who: [plain({ armR: 'pan' }), foe('dennis')], stage: 'summit', a: '40:RA+R' }],
  [326, 328, { who: [plain({ armR: 'tree' }), foe('paul')], stage: 'yard', a: '40:RA', dist: 1.6 }],
  [328, 329, { who: [plain({ armR: 'fish' }), foe('karen')], stage: 'market', a: '40:RA' }],
  [329, 330, { who: [plain({ armR: 'sword' }), foe('harry')], stage: 'factory', a: '40:RA' }],
  [330, 331, { who: [plain({ armR: 'cane' }), foe('bernd')], stage: 'yard', a: '40:RA+R' }],
  [331, 332, { who: [plain({ armR: 'chicken' }), foe('frostine')], stage: 'summit', a: '40:RA' }],
  [332, 333, { who: [plain({ armR: 'chainsaw' }), foe('dennis')], stage: 'basement', a: '40:RA' }],
  [333, 334, { who: [plain({ armR: 'glove' }), foe('klaus')], stage: 'market', a: '40:RA' }],
  [334, 335, { who: [plain({ armR: 'bat' }), foe('steve')], stage: 'factory', a: '40:RA' }],
  [335, 336, { who: [plain({ armR: 'tree' }), foe('guenther')], stage: 'yard', a: '40:RA', dist: 1.6 }],
] as [number, number, Partial<Shot>][]).map(([a, b, o], i) => fight(a, b, { dist: 1.3, beat: { e: 'hit', lead: i < 4 ? 10 : 6 }, ...o }));
/** what goes over them, p frames after beat 320 */
function inputOver(p: number): string {
  const k = Math.floor(p / 48), seqs = [['↓', '↘', '→', '+', 'P'], ['→', '↓', '↘', '+', 'P'], ['↓', '↘', '→', '↓', '↘', '→', '+', 'P'], ['→', '↘', '↓', '↙', '←', '→', '+', 'PPP']];
  if (k < 4) return pad(seqs[k], { y: 20, scale: Math.min(1, slam(p % 48, 5)) * (k === 3 ? 0.86 : 1) });
  const q = p - 192;
  return pad(seqs[3], { y: 20, scale: 0.86, strike: true }) + sf('Snowmen have no thumbs.', { y: 46, size: 9, rot: -4, g: FIRE, scale: slam(q, 5) }) + (q >= 96 ? text('One button. Done.', { y: 64, size: 7, rot: 3, box: GRN, scale: slam(q - 96, 5) }) : '');
}

export function filmArcade(): Film {
  const shots: Shot[] = [
    // ---------------------------------------------------------------------------------------- attract mode, 1991
    { at: 0, to: B(12), stage: 'yard', still: true, who: [you(), foe('paul')],
      pose: (l) => { face(l, 'neutral', { ly: 0.8, ry: 0.78, lp: -30, rp: -30 }); if (l.f === 77) sfx('ui_coal'); if (l.f >= 98 && l.f <= 98 + 7 * 24 && (l.f - 98) % 24 === 0) sfx(l.f === 98 ? 'stamp' : 'ui_tick', l.f === 98 ? 0.8 : 0.6); },
      cam: (l) => ({ x: 0, y: 1.3, dist: mix(5.2, 4.4, l.f / l.n), yaw: mix(-18, 8, l.f / l.n), pitch: 3, fov: 32 }),
      over: (p) => {
        const st = (k: number, s: string, o: Big & { box?: string }) => (p >= Math.round(B(k) * 60) ? (o.box ? text(s, { x: o.x, y: o.y, size: o.size, rot: o.rot, box: o.box, color: '#fff', scale: slam(p - Math.round(B(k) * 60), 5) }) : sf(s, { ...o, scale: slam(p - Math.round(B(k) * 60), 5) })) : '');
        return black(p < 98 ? 0.86 : 0.55) + (p >= 98 ? logo({ y: 40, w: 84, scale: slam(p - 98, 8) }) : '')
          + st(5, 'II', { x: 79, y: 27, size: 22, rot: -8, g: FIRE }) + st(6, 'Turbo', { x: 22, y: 64, size: 6.5, rot: -7, box: RED }) + st(7, 'Hyper', { x: 77, y: 60, size: 6.5, rot: 6, box: BLU })
          + st(8, 'Championship Edition', { x: 50, y: 74, size: 5.2, rot: -2, box: PUR }) + st(9, 'Alpha 3', { x: 20, y: 18, size: 6, rot: -10, box: ORA }) + st(10, 'Ultra', { x: 84, y: 84, size: 6, rot: 8, box: INK })
          + st(11, '6', { x: 90, y: 30, size: 28, rot: 8, g: GOLD }) + (p > Math.round(B(11) * 60) + 12 ? text('(same game, new hats)', { y: 90, size: 4.4, rot: 0, font: "'Barlow Condensed'", color: YEL }) : '')
          + (p < 98 ? (blink(p) ? arcade('INSERT COAL', { y: 62, size: 6, color: YEL }) : '') + arcade(`CREDIT ${p >= 77 ? 1 : 0}`, { x: 86, y: 94, size: 3.2 }) + arcade('© 1991 RUPRECHT ENTERPRISES · NO REFUNDS', { y: 94, x: 36, size: 2.6, color: '#9aa4c8' }) : '')
          + scan(1) + black(1 - p / 20);
      } },
    // ---------------------------------------------------------------------------------------- story mode: the song tells it
    { at: B(12), to: B(18), stage: 'yard', still: true, who: [plain(), foe('paul')],
      pose: (l) => { const a = l.f - 62, v = l.scene.views[0], s = a < 0 ? 0 : Math.exp(-a / 8) * Math.cos(a / 2.4); const h = v.parts.head; if (h) { h.object.visible = a >= 0; h.object.scale.setScalar(a < 0 ? 0.01 : 1 + s * 0.5); } if (a === 0) { l.scene.vfx.spawn('snow_puff', { x: v.headPos.x + 0.35, y: v.headPos.y, z: 0.3, dir: 1, scale: 0.8 }); sfx('nose_pop'); } face(l, a < 0 ? 'neutral' : a < 34 ? 'shock' : 'neutral', { hsq: 0.1 * s, hnod: 4 * s, ly: 0.8, ry: 0.78, lp: -30, rp: -30 }); },
      cam: (l) => ({ x: 0.05, y: 1.55, dist: mix(2.7, 2.3, l.f / l.n), yaw: 6, pitch: 1, fov: 28 }), over: (p) => storyAt(12)(p) + line('They gave me a carrot.', p - 10) },
    { at: B(18), to: B(24), stage: 'yard', still: true, who: [plain(), foe('paul')],
      pose: (l) => face(l, 'smug', { hturn: 30, hnod: -2, lx: 0.45, rx: 0.2, ly: 0.82, ry: 0.8, lp: -30, rp: -30 }),
      cam: (l) => ({ x: 0.95, y: 1.15, dist: 3.9, yaw: mix(-26, -6, l.f / l.n), pitch: 3, fov: 32 }),
      over: (p) => storyAt(18)(p) + card('Fighter profile', [['Name', 'You'], ['Height', '3 snowballs'], ['Weight', '184 kg (wet)'], ['Likes', 'Cold. Quiet. Order.'], ['Dislikes', 'March. The Sun.'], ['Style', 'Rolling']], p, { x: 46, y: 52, per: 16 }) },
    { at: B(24), to: B(32), stage: 'yard', who: [plain({ back: 'scarf' }), foe('paul')], a: '70:SP+D', dist: 1.1, beat: { e: 'hit', lead: 62 }, over: (p) => storyAt(24)(p) + line('They gave me a scarf.', p - 2) },
    { at: B(32), to: 15.958, stage: 'basement', still: true, who: [plain(), foe('paul')], pose: (l) => face(l, 'neutral', { hnod: 9 - 12 * ease((l.f - 70) / 50), ly: 0.8, ry: 0.78, lp: -30, rp: -30 }), cam: (l) => ({ x: 0, y: 1.3, dist: mix(4.4, 3.1, ease(l.f / l.n)), yaw: mix(-22, 4, l.f / l.n), pitch: 2, fov: 30 }), over: (p) => storyAt(32)(p) + line('Then somebody …', p - 14) },
    { at: 15.958, to: B(44), stage: 'basement', still: true, who: [plain({ armR: 'chainsaw' }), foe('paul')], pose: (l) => { face(l, 'angry', { lean: 6, hnod: 4, rx: 0.5, ry: 1.12 + Math.sin(l.f * 2.1) * 0.012, rz: 0.55, rp: 34, rw: 0, crouch: 0.15, ly: 0.8, lp: -30 }); l.scene.views[0].override!.active = 1; if (l.f % 16 === 0) l.scene.camera.shake(0.35); if (l.f === 2) sfx('saw_start'); },
      cam: (l) => ({ x: 0.42, y: 1.4, dist: mix(2.9, 3.25, l.f / l.n), yaw: -6, pitch: -5, fov: 34, roll: -3 }), over: (p) => story(p + Math.round((15.958 - B(12)) * 60)) + line('gave me a <span style="color:#ff3d2e">chainsaw.</span>', p) },
    { at: B(44), to: B(48), stage: 'yard', still: true, who: [plain({ armR: 'chainsaw' }), foe('paul')], pose: (l) => face(l, l.f < 62 ? 'neutral' : 'grin', { hturn: 62, hnod: 2, ly: 0.8, ry: 0.72, rx: 0.5, rp: 30 }), cam: (l) => ({ x: 0.05, y: 1.62, dist: mix(2.1, 1.75, l.f / l.n), yaw: 2, pitch: 0, fov: 26 }), over: (p) => storyAt(44)(p) + line('Merry Christmas.', p - 18) },
    // ---------------------------------------------------------------------------------------- choose, fly, versus
    selectScreen(48, 64),
    mapScreen(64, 72),
    vsScreen(72, 80, 'santa', ['Front Yard', 'North Pole Inc.'], "Santa's Workshop"),
    { at: B(80), to: B(88), stage: 'factory', still: true, who: [you(), foe('santa')],
      pose: (l) => { const t = l.f / l.n; actor(l.scene.views[0], { x: -1.5 + 0.5 * t ** 3, z: 0, facing: 1, face: 'angry', active: 1, pose: pose({ lean: mix(2, 22, t), crouch: 0.35 * t, rx: mix(0.1, -0.5, t), ry: 1.5, rz: 0.4, rp: 110, hturn: 20 }) }); actor(l.scene.views[1], { x: 1.4, z: 0, facing: -1, face: 'angry', pose: pose({ lean: mix(0, 14, t) }) }); if (l.f === 0) sfx('bell'); if (l.f === 120 || l.f === 144 || l.f === 168) sfx('ui_tick'); },
      cam: (l) => ({ x: 0, y: 1.1, dist: mix(6.6, 4.3, (l.f / l.n) ** 2), yaw: mix(16, 0, l.f / l.n), pitch: 2, fov: 32, roll: mix(0, -4, l.f / l.n) }),
      over: (p, n) => (p < 116 ? sf('Round 1', { y: 42, size: 22, rot: -4, g: CHROME, scale: slam(p, 7) }) : '') + (p >= 120 ? text(['3', '2', '1'][Math.min(2, Math.floor((p - 120) / 24))], { y: 42, size: 34, rot: 0, scale: slam((p - 120) % 24, 6) }) : '') + (p > n - 3 ? '<div style="position:absolute;inset:0;background:#fff;opacity:.8"></div>' : '') },
    // ---------------------------------------------------------------------------------------- drop: fight!
    fight(88, 92, { who: [plain({ armR: 'chainsaw' }), foe('santa')], stage: 'factory', a: '40:SP+PA+R', beat: { e: 'hit', lead: 2 }, cam: (l) => ({ x: 0.1, y: 1.15, dist: mix(3.1, 4.6, l.f / l.n), yaw: 10, pitch: 2, fov: 34, roll: -3 }), over: (p) => sf('Fight!', { y: 42, size: 30, rot: -5, g: FIRE, scale: slam(p, 7), op: p < 44 ? 1 : Math.max(0, 1 - (p - 44) / 8) }) }),
    fight(92, 94, { who: [plain({ armR: 'bat' }), foe('karen')], stage: 'market', a: '44:LA', b: '40:RA', dist: 1.15, beat: { e: 'hit', counter: 1, lead: 10 }, hud: true, over: call('Counter', GOLD) }),
    fight(94, 96, { who: [plain({ armR: 'tree' }), foe('nils')], stage: 'yard', a: '56:RA', b: '40:RA', dist: 2.4, beat: { e: 'hit', counter: 2, lead: 10 }, hud: true, over: call('Punish<br>Counter', FIRE, 10, { size: 10 }) }),
    fight(96, 98, { who: [plain({ armR: 'pan' }), foe('dennis', { armR: 'bat' })], stage: 'market', a: '46:PA*20', b: '40:SP+L', dist: 1.4, beat: { e: 'parry', lead: 8 }, hud: true, over: call('Perfect<br>Parry', ICY, 8, { size: 10 }) }),
    fight(98, 100, { who: [plain({ armR: 'glove', head: 'pot' }), foe('bernd')], stage: 'summit', a: '40:IM', dist: 1.8, beat: { e: 'hit', lead: 8 }, over: both(call('Snow Impact', CHROME, 8, { size: 10 }), (p) => (p > 14 ? text('(any resemblance to other impacts is purely legal)', { x: 30, y: 46, size: 2.8, rot: -4, font: "'Barlow Condensed'", color: '#fff', scale: Math.min(1, slam(p - 14, 4)) }) : '')) }),
    fight(100, 104, { who: [plain({ armR: 'sword' }), foe('chad')], stage: 'summit', ...film(72), over: (p) => (p < 40 ? `<div style="position:absolute;left:0;right:0;top:38%;height:24%;background:linear-gradient(90deg,transparent,rgba(255,40,30,.9) 20%,rgba(255,170,20,.95) 60%,transparent);transform:skewY(-4deg) scaleX(${ease(p / 6)})"></div>` + sf('Rage Art: On the Rocks', { y: 50, size: 9, rot: -4, g: ICY, scale: slam(p, 5) }) : '') }),
    fight(104, 106, { who: [plain({ armR: 'twig', base: 'ball' }), foe('paul')], a: '40:LA;54:LA;68:BA;84:RA', dist: 1.1, beat: { e: 'hit', lead: 12 }, hud: true, over: call('Textbook', TOXIC, 40, { size: 9 }) }),
    fight(106, 108, { who: [plain({ armR: 'glove' }), foe('harry')], stage: 'factory', prep: (w) => { w.f[1].frost = 120; }, b: '30:PA*80', a: '40:RA;62:RA;84:RA', dist: 1.3, beat: { e: 'state', s: 'burnout', lead: 12 }, hud: true, over: both(call('<s style="text-decoration-thickness:.12em">Burnout</s>', CHROME, 8, { size: 8, y: 22 }), call('Meltdown', ICY, 18, { y: 36, size: 12 })) }),
    fight(108, 110, { who: [plain({ armR: 'tree' }), foe('frostine')], stage: 'market', x: 5.6, a: '40:IM', dist: 1.6, beat: { e: 'state', s: 'wall', lead: 10 }, over: call('Wall Splat', PINK, 10, { x: 34 }) }),
    fight(110, 112, { who: [plain({ armR: 'cane' }), foe('bernd')], stage: 'yard', a: '48:TH', b: '40:TH', dist: 0.9, beat: { e: 'state', s: 'throwtech', lead: 12 }, hud: true, over: both(call('<s style="text-decoration-thickness:.12em">Throw Tech</s>', CHROME, 8, { size: 7, y: 20 }), call('No Hugs!', FIRE, 16, { y: 34 })) }),
    fight(112, 116, { who: [plain({ armR: 'bat', hat: 'cap' }), foe('frostine')], stage: 'market', ...film(72), over: (p) => (p > 72 ? sf('Home Run!', { x: 30, y: 24, size: 13, rot: -6, g: GOLD, scale: slam(p - 72, 6) }) : '') }),
    fight(116, 118, { who: [plain({ head: 'laser', hat: 'tophat' }), foe('chad')], stage: 'summit', a: '40:SP+PA', dist: 3.4, over: tag('10 weapons', ORA) }),
    fight(118, 120, { who: [plain({ armR: 'cane', back: 'rocket' }), foe('steve')], stage: 'basement', a: '40:SP+D', dist: 1.3, over: tag('6 backpacks', BLU) }),
    fight(120, 128, { who: [plain({ armR: 'chainsaw' }), foe('karen')], stage: 'market', a: '40:RA', hp: [undefined, 40], dist: 1.25, beat: { e: 'ko', lead: 24 }, hud: true, cam: (l) => ({ x: 0.3, y: 1.1, dist: mix(3.6, 4.6, ease(l.f / l.n)), yaw: mix(12, -6, l.f / l.n), pitch: 2, fov: 34 }),
      over: (p) => (p >= 24 ? sf('K.O.', { y: 40, size: 34, rot: -4, g: FIRE, scale: slam(p - 24, 8) }) + flash(p - 24, 10, '#fff') : '') + (p >= 96 ? sf('Perfect', { y: 70, size: 13, rot: -4, g: GOLD, scale: slam(p - 96, 6) }) : '') }),
    { at: B(128), to: B(132), stage: 'factory', still: true, who: [plain({ armR: 'chainsaw' }), foe('karen')], pose: (l) => { l.scene.views[1].override = { visible: false }; actor(l.scene.views[0], { x: 0, z: 0, facing: 1, face: 'grin', active: 1, clip: 'win.2', t: Math.min(0.98, l.f / 80) }); },
      cam: (l) => ({ x: 0.1, y: 1.3, dist: mix(3.4, 2.9, l.f / l.n), yaw: mix(24, 14, l.f / l.n), pitch: 2, fov: 30 }), over: (p) => sf('You Win', { y: 26, size: 16, rot: -4, g: FIRE, scale: slam(p - 4, 7) }) },
    // ---------------------------------------------------------------------------------------- the quiet bars: lunch, then a warning
    fight(132, 138, { who: [plain({ armR: 'fish' }), foe('bernd')], stage: 'yard', prep: (w) => { w.phaseT = 880; }, a: '58:R*46;108:RA', dist: 2.6, beat: { e: 'trait', s: 'lunch', lead: 8 }, hud: true,
      cam: (l) => ({ x: 0.4, y: 1.15, dist: 4.6, yaw: 6, pitch: 2, fov: 34 }), over: both(call('Lunch Break', GOLD, 12, { y: 24, size: 10 }), (p) => (p > 30 ? text('§ 4.17: 30 minutes, not negotiable', { x: 30, y: 36, size: 3.6, rot: -4, box: INK, scale: Math.min(1, slam(p - 30, 5)) }) : '')) }),
    { at: B(138), to: B(144), stage: 'yard', still: true, who: [you(), foe('bunny')], pose: (l) => { l.scene.views[0].override = { visible: false }; actor(l.scene.views[1], { x: 0, z: 0, facing: -1, face: 'angry', pose: pose({ lean: 12, crouch: 0.3 }) }); if (l.f % 24 === 0) sfx('time_warning', 0.8); },
      cam: (l) => ({ x: 0, y: 1.2, dist: mix(5, 3.6, l.f / l.n), yaw: -8, pitch: 4, fov: 30 }),
      over: (p) => { const on = p % 24 < 14; return black(0.9) + `<div style="position:absolute;left:0;right:0;top:30%;height:40%;background:repeating-linear-gradient(135deg,${on ? '#d8121f' : '#6a0a12'} 0 6vh,#15161c 6vh 12vh);opacity:.9"></div>` + sf('Warning!', { y: 40, size: 16, rot: 0, skew: -8, g: FIRE, op: on ? 1 : 0.55 }) + sf('A new challenger approaches', { y: 60, size: 6.6, rot: 0, skew: -8, g: CHROME }) + flash(p % 24, 5, '#ff2a3d'); } },
    // ---------------------------------------------------------------------------------------- second half of the drop: Harald, the van, everybody's trick
    fight(144, 148, { who: [plain({ armR: 'tree' }), foe('bunny')], stage: 'yard', b: '40:RA', dist: 1.3, beat: { e: 'hit', lead: 6 }, hud: true, cam: (l) => ({ x: 0.2, y: 1.2, dist: mix(4, 5, l.f / l.n), yaw: -10, pitch: 2, fov: 34 }),
      over: (p) => plate('Harald', 'Easter Bunny, unemployed', p - 2, true, PUR) + (p < 30 ? flash(p, 8) : '') }),
    bonusStage(148, 164),
    fight(164, 166, { who: [plain({ armR: 'pan' }), foe('karen')], stage: 'market', prep: (w) => { w.f[1].hp = Math.round(w.defs[1].maxHp * 0.45); w.phaseT = 40; }, dist: 2.2, beat: { e: 'trait', s: 'manager', lead: 14 }, hud: true, over: call('Manager!', FIRE, 14) }),
    fight(166, 168, { who: [plain({ armR: 'glove' }), foe('klaus')], stage: 'summit', a: '40:IM', dist: 1.8, beat: { e: 'hit', lead: 8 }, hud: true, over: both(call('Immovable', CHROME, 10), (p) => (p > 16 ? text('Glued. For the climate.', { x: 28, y: 44, size: 4.2, rot: -4, box: GRN, scale: Math.min(1, slam(p - 16, 5)) }) : '')) }),
    fight(168, 170, { who: [plain({ armR: 'bat' }), foe('steve')], stage: 'basement', seed: 5, dist: 1.6, beat: { e: 'trait', s: 'lag_end', lead: 22 }, hud: true, over: call('Lag Switch', TOXIC, 6) }),
    fight(170, 172, { who: [plain({ armR: 'fish' }), foe('harry')], stage: 'factory', prep: (w) => { w.phaseT = 200; }, dist: 1.8, beat: { e: 'trait', s: 'market', lead: 10 }, hud: true, over: call('HODL!', GOLD, 10) }),
    fight(172, 174, { who: [plain({ armR: 'cane' }), foe('frostine')], stage: 'market', prep: (w) => { w.phaseT = 280; }, dist: 1.8, beat: { e: 'trait', s: 'followers', lead: 10 }, hud: true, over: call('+1 Follower', PINK, 10, { size: 10 }) }),
    fight(174, 178, { who: [plain({ armR: 'chicken', hat: 'chef' }), foe('santa')], stage: 'factory', ...film(72) }),
    // ---------------------------------------------------------------------------------------- the break: training, continue, win quote
    training(178, 190),
    { at: B(190), to: B(200), stage: 'yard', still: true, who: [you(), foe('paul')],
      pose: (l) => { l.scene.views[1].override = { visible: false }; const t = l.f / l.n; actor(l.scene.views[0], { x: 0, y: -0.55 * t * t, z: 0, facing: 1, face: 'ko', clip: 'ko', t: 0.98 }); if (l.f % 24 === 0) sfx('ui_tick', 0.7); if (l.f % 18 === 5) l.scene.vfx.spawn('melt', { x: (l.f % 36 ? 0.4 : -0.4), y: 0.2, z: 0.4, dir: 1, scale: 0.9 }); },
      cam: (l) => ({ x: 0, y: 0.5, dist: mix(4.4, 3.9, l.f / l.n), yaw: 4, pitch: 26, fov: 34 }),
      over: (p) => black(0.4) + sf('Continue?', { y: 18, size: 14, rot: 0, skew: -6, g: ICY }) + text(String(9 - Math.min(9, Math.floor(p / 24))), { x: 78, y: 54, size: 30, rot: 0, scale: slam(p % 24, 5) }) + (blink(p, 24) ? arcade('INSERT COAL', { y: 88, size: 5.4, color: YEL }) : '') + arcade('CREDIT 0', { x: 88, y: 95, size: 2.8 }) + scan(0.45) },
    winQuote(200, 212),
    // ---------------------------------------------------------------------------------------- here comes a new challenger: the climate
    { at: B(212), to: B(220), stage: 'summit', still: true, heat: 0.8, who: [you(), foe('sun')],
      pose: (l) => { l.scene.views[0].override = { visible: false }; const t = l.f / l.n; l.w.f[1].hp = Math.round(l.w.defs[1].maxHp * (1 - 0.55 * t)); actor(l.scene.views[1], { x: 0.4, z: 0, facing: -1, face: 'smug', pose: pose({ lean: -6 }) }); if (l.f === 0) { sfx('sun_flare'); sfx('crowd_gasp', 0.7); } },
      cam: (l) => ({ x: 0.3, y: mix(2.6, 1.6, ease(l.f / l.n)), dist: mix(7.5, 4.6, ease(l.f / l.n)), yaw: -6, pitch: mix(-14, 0, ease(l.f / l.n)), fov: 34 }),
      over: (p) => `<div style="position:absolute;left:0;right:0;top:${p < 6 ? 50 - p * 2 : 38}%;height:${p < 6 ? p * 4 : 24}%;background:linear-gradient(180deg,#8a0710,#e0161f 50%,#8a0710);border-top:.6vh solid #fff;border-bottom:.6vh solid #fff;opacity:${p < 120 ? 0.92 : Math.max(0, 0.92 - (p - 120) / 20)}"></div>` + (p < 140 ? sf('Here comes a', { y: 43, size: 7.4, rot: 0, skew: -10, g: CHROME, scale: slam(p - 4, 5) }) + sf('new challenger!', { y: 54, size: 11, rot: 0, skew: -10, g: FIRE, scale: slam(p - 10, 6), op: p % 16 < 11 || p > 60 ? 1 : 0.6 }) : '') + flash(p, 10) },
    { at: B(220), to: B(228), stage: 'summit', still: true, heat: 0.8, who: [you(), foe('sun')],
      pose: (l) => { l.scene.views[0].override = { visible: false }; l.w.f[1].hp = Math.round(l.w.defs[1].maxHp * 0.42); actor(l.scene.views[1], { x: -0.9, z: 0, facing: 1, face: 'smug', pose: pose({ lean: -4, twist: 20 }) }); },
      cam: (l) => ({ x: 0.2, y: 1.6, dist: 5.4, yaw: mix(-20, -4, l.f / l.n), pitch: 2, fov: 32 }),
      over: (p) => card('Fighter profile', [['Name', 'Sunny'], ['Job', 'Global warming'], ['Height', '1,392,700 km'], ['Likes', 'SUVs, jets, summits'], ['Dislikes', 'You. Bicycles.'], ['Style', 'Physics']], p, { x: 48, y: 50, per: 16, color: ORA }) },
    { at: B(228), to: B(232), stage: 'summit', still: true, heat: 0.6, who: [you(), foe('sun')], setup: (l) => hideAll(l), pose: (l) => { l.w.f[1].hp = Math.round(l.w.defs[1].maxHp * 0.5); if (l.f === 6) sfx('jet_flyby'); },
      cam: (l) => ({ x: mix(7, 10, l.f / l.n), y: 5.6, z: -36, dist: 30, yaw: mix(-8, 4, l.f / l.n), pitch: -3, fov: 30 }),
      over: (p) => sf('900 delegates', { x: 50, y: 24, size: 9, rot: -3, g: CHROME, scale: slam(p - 2, 5) }) + sf('900 private jets', { x: 50, y: 76, size: 10, rot: -3, g: FIRE, scale: slam(p - 48, 6) }) },
    { at: B(232), to: B(236), stage: 'summit', still: true, heat: 0.8, who: [you(), foe('sun')], setup: (l) => hideAll(l), pose: (l) => { l.w.f[1].hp = Math.round(l.w.defs[1].maxHp * (1 - Math.min(1, l.f / 70))); if (l.f === 20) sfx('melt'); },
      cam: (l) => ({ x: 2.6, y: 0.95, z: -2.8, dist: mix(3.4, 2.7, l.f / l.n), yaw: 8, pitch: 6, fov: 32 }),
      over: (p) => sf('The 1.5° target', { x: 50, y: 18, size: 8.5, rot: -3, g: ICY, scale: slam(p - 2, 5) }) + (p > 48 ? text('Status: melting', { x: 50, y: 84, size: 6, rot: 2, box: RED, scale: slam(p - 48, 5) }) : '') },
    fight(236, 240, { who: [plain({ armR: 'pan' }), foe('sun')], stage: 'summit', heat: 0.8, prep: (w) => { w.f[1].hp = Math.round(w.defs[1].maxHp * 0.6); w.f[1].phase = 1; }, seed: 4, dist: 3, beat: { e: 'trait', s: 'greenwash', lead: 16 }, hud: true,
      over: both(call('Greenwashing', TOXIC, 18, { size: 10 }), (p) => (p > 34 ? text('Certified climate neutral. By himself.', { x: 30, y: 44, size: 3.8, rot: -4, box: GRN, scale: Math.min(1, slam(p - 34, 5)) }) : '')) }),
    vsScreen(240, 248, 'sun', ['Front Yard', '404 Flag not found'], 'Climate Summit', 'Final Boss'),
    { at: B(248), to: B(252), stage: 'summit', still: true, heat: 0.9, who: [plain({ armR: 'tree', hat: 'crown' }), foe('sun')],
      pose: (l) => { const t = l.f / l.n; l.w.f[1].hp = Math.round(l.w.defs[1].maxHp * 0.3); actor(l.scene.views[0], { x: -1.5 + 0.4 * t ** 3, z: 0, facing: 1, face: 'angry', pose: pose({ lean: mix(2, 20, t), crouch: 0.3 * t, hturn: 20 }) }); actor(l.scene.views[1], { x: 1.5, z: 0, facing: -1, face: 'smug', pose: pose({ lean: -6 }) }); if (l.f === 24 || l.f === 48 || l.f === 72) sfx('ui_tick'); },
      cam: (l) => ({ x: 0, y: 1.3, dist: mix(7, 4.6, (l.f / l.n) ** 2), yaw: mix(-14, 0, l.f / l.n), pitch: 2, fov: 32, roll: mix(0, 4, l.f / l.n) }),
      over: (p, n) => (p < 24 ? sf('Final Round', { y: 42, size: 18, rot: -4, g: FIRE, scale: slam(p, 5) }) : text(['3', '2', '1'][Math.min(2, Math.floor((p - 24) / 24))], { y: 42, size: 34, rot: 0, scale: slam((p - 24) % 24, 6), color: p >= 72 ? '#ff3d2e' : '#fff' })) + (p > n - 3 ? '<div style="position:absolute;inset:0;background:#fff;opacity:.8"></div>' : '') },
    // ---------------------------------------------------------------------------------------- the big drop
    fight(D2, D2 + 2, { who: [plain({ armR: 'chainsaw' }), foe('santa')], stage: 'factory', a: '40:SP+PA+R', beat: { e: 'hit', lead: 2 }, cam: (l) => ({ x: 0.1, y: 1.15, dist: mix(3.1, 4.3, l.f / l.n), yaw: 10, pitch: 2, fov: 34, roll: -3 }), over: (p) => sf('Rage!', { y: 42, size: 30, rot: -6, g: FIRE, scale: slam(p, 6) }) }),
    fight(D2 + 2, D2 + 4, { who: [plain({ armR: 'chainsaw' }), foe('santa')], stage: 'factory', ...film(34) }),
    fight(D2 + 4, D2 + 6, { who: [plain({ armR: 'bat', armL: 'pan' }), foe('karen')], stage: 'market', a: '40:BA;56:RA;74:SP+R', beat: { e: 'hit', n: 2, lead: 10 }, dist: 1.1, hud: true }),
    fight(D2 + 6, D2 + 8, { who: [plain({ armR: 'tree' }), foe('nils')], a: '40:RA', dist: 1.6, over: tag('6 lower bodies', PUR) }),
    fight(D2 + 8, D2 + 10, { who: [plain({ armR: 'glove', base: 'wheels' }), foe('guenther')], stage: 'market', a: '40:SP+R', dist: 2.8, over: tag('6 bosses', RED) }),
    fight(D2 + 10, D2 + 12, { who: [plain({ head: 'chili', armR: 'sword' }), foe('ruprecht')], stage: 'basement', a: '40:SP+PA', dist: 1.7 }),
    fight(D2 + 12, D2 + 16, { who: [plain({ armR: 'fish', hat: 'viking' }), foe('harry')], stage: 'market', dist: 1.2, ...film(72) }),
    fight(D2 + 16, D2 + 18, { who: [plain({ back: 'fireworks', base: 'spring' }), foe('guenther')], stage: 'yard', a: '40:SP+PA+D', dist: 2.6, over: tag('28 useless presents', BLU) }),
    fight(D2 + 18, D2 + 20, { who: [plain({ armR: 'cane', back: 'rocket' }), foe('steve')], stage: 'basement', a: '40:RG+D', rage: 3000, dist: 1.6, beat: { e: 'hit', lead: 20 }, cam: (l) => ({ x: mix(0, 1.2, l.f / l.n), y: 1.25, dist: 6.6, yaw: 0, pitch: 2, fov: 34 }), over: tag('Snowball effect', BLU) }),
    fight(D2 + 20, D2 + 24, { who: [plain({ armR: 'glove', hat: 'party' }), foe('karen')], stage: 'yard', ...film(72) }),
    fight(D2 + 24, D2 + 26, { who: [me({ armR: 'bat' }), foe('bernd')], stage: 'yard', a: '40:IM', dist: 1.8, hud: true, over: tag('Online 1 on 1', PUR) }),
    fight(D2 + 26, D2 + 28, { who: [plain({ armR: 'sword', base: 'tracks' }), foe('klaus')], stage: 'factory', a: '40:RA+R', dist: 1.5 }),
    fight(D2 + 28, D2 + 30, { who: [plain({ armR: 'pan' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 0.9, hp: [undefined, 2400], a: '40:RA', dist: 1.5, hud: true, over: call('+2.0°', FIRE, 10, { size: 13 }) }),
    fight(D2 + 30, D2 + 32, { who: [plain({ armR: 'twig' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 0.9, hp: [undefined, 2000], a: '30:L+SP', dist: 3.6, beat: { e: 'hit', lead: 10 }, hud: true, over: both(call('Snowball!', ICY, 10), (p) => (p > 16 ? text('Theme of the jam ✔', { x: 28, y: 44, size: 4.2, rot: -4, box: BLU, scale: Math.min(1, slam(p - 16, 5)) }) : '')) }),
    fight(D2 + 32, D2 + 36, { who: [plain({ armR: 'tree', hat: 'crown' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 0.9, hp: [undefined, 1600], dist: 1.5, ...film(72) }),
    fight(D2 + 36, D2 + 40, { who: [plain({ armR: 'chainsaw' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 0.95, hp: [undefined, 1200], dist: 1.4, ...film(72) }),
    fight(D2 + 40, D2 + 44, { who: [plain({ armR: 'cane', base: 'tracks' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 1, hp: [undefined, 900], a: '40:SP+PA', dist: 1.7, beat: { e: 'hit', lead: 10 }, hud: true, over: call('+3.0°', FIRE, 10, { size: 13 }) }),
    fight(D2 + 44, D2 + 56, { who: [plain({ armR: 'tree', hat: 'crown' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 1, hp: [undefined, 60], a: '80:RA', dist: 1.5, beat: { e: 'ko', lead: 96 }, hud: true,
      cam: (l) => (l.f < 110 ? null : { x: 0.6, y: 1.4, dist: mix(5, 6.4, ease((l.f - 110) / 120)), yaw: mix(-4, -16, ease((l.f - 110) / 160)), pitch: 4, fov: 36 }),
      over: (p) => (p >= 96 ? sf('K.O.', { y: 40, size: 34, rot: -4, g: FIRE, scale: slam(p - 96, 8), op: p < 150 ? 1 : Math.max(0, 1 - (p - 150) / 10) }) + flash(p - 96, 12) : '') + (p >= 160 ? sf('The winter is saved.', { y: 30, size: 9, rot: -3, g: ICY, scale: slam(p - 160, 6) }) : '') + (p >= 214 ? text('(until March)', { y: 44, size: 5, rot: -2, box: INK, scale: slam(p - 214, 5) }) : '') }),
    // ---------------------------------------------------------------------------------------- a secret boss, a shop without a season pass
    fight(308, 312, { who: [plain({ armR: 'chainsaw' }), foe('ruprecht')], stage: 'basement', b: '40:RA', dist: 1.4, beat: { e: 'hit', lead: 4 }, hud: true,
      over: (p) => plate('Knecht Ruprecht', 'He sold you the chainsaw', p, true, '#5a1018') + sf('Secret Boss', { x: 30, y: 22, size: 10, rot: -6, g: FIRE, scale: slam(p - 4, 6) }) + flash(p, 8) }),
    { at: B(312), to: B(320), stage: 'shop', still: true, who: [plain({ armR: 'chainsaw' }), foe('ruprecht')],
      pose: (l) => { actor(l.scene.views[0], { x: -1.1, z: 0.2, facing: 1, face: l.f < 50 ? 'shock' : 'grin', pose: pose({ twist: -40, hturn: 36, lean: 4 }) }); actor(l.scene.views[1], { x: 1.2, z: -0.3, facing: -1, face: 'smug', pose: pose({ lean: -4, rx: 0.3, ry: 1.2 }) }); if (l.f === 0) sfx('cash_register'); if (l.f === 48) sfx('stamp'); if (l.f === 96) sfx('ui_coal'); },
      cam: (l) => ({ x: 0, y: 1.3, dist: mix(5.4, 4.6, l.f / l.n), yaw: mix(12, -4, l.f / l.n), pitch: 2, fov: 34 }),
      over: (p) => text('Season Pass 4: 39.99', { x: 50, y: 22, size: 7, rot: -4, box: PUR, scale: slam(p, 5) }) + (p >= 48 ? sf('Nope.', { x: 50, y: 22, size: 15, rot: -12, g: FIRE, scale: slam(p - 48, 5) }) : '')
        + (p >= 96 ? text('All fighters included', { x: 50, y: 74, size: 6.2, rot: 2, box: GRN, scale: slam(p - 96, 5) }) : '') + (p >= 144 ? text('Pay in coal. Earned by punching.', { x: 50, y: 86, size: 4.6, rot: -1, box: INK, color: YEL, scale: slam(p - 144, 5) }) : '') },
    // ---------------------------------------------------------------------------------------- the inputs of other games, faster and faster
    ...inputCuts(),
    // ---------------------------------------------------------------------------------------- last drop: punchlines only
    fight(336, 338, { who: [plain({ armR: 'tree' }), foe('chad')], stage: 'yard', ...film(24) }),
    fight(338, 340, { who: [plain({ armR: 'bat' }), foe('karen')], stage: 'market', ...film(24) }),
    fight(340, 342, { who: [plain({ armR: 'pan' }), foe('harry')], stage: 'factory', ...film(24) }),
    fight(342, 344, { who: [plain({ armR: 'chicken' }), foe('frostine')], stage: 'summit', ...film(24) }),
    { at: B(344), to: B(348), stage: 'yard', still: true, who: [plain({ armR: 'chainsaw', hat: 'crown' }), foe('karen')], extras: ['chad', 'dennis', 'nils', 'harry', 'bernd', 'frostine', 'paul', 'sloppy', 'klaus'].map((i) => ({ def: foe(i) })),
      pose: (l) => { const ph = l.f / 24; actor(l.scene.views[0], { x: 0, z: 0.75, facing: 1, face: 'grin', active: 1, pose: dance(ph, 0, 1) }); [l.scene.views[1], ...l.extras].forEach((v, i) => { const row = i < 4 ? 0 : 1, k = row ? i - 4 : i, n = row ? 6 : 4, x = row ? (k - (n - 1) / 2) * 1.55 : [-2.5, -1.25, 1.25, 2.5][k]; actor(v, { x, z: row ? -1.5 : -0.25, facing: x > 0 ? -1 : 1, face: 'grin', pose: dance(ph, i + 1) }); }); },
      cam: orbit({ x: 0, y: 1.25, dist: 5.6, yaw: -12, pitch: 5, fov: 36 }, { dist: 1, yaw: 22 }), over: (p) => sf('All included', { y: 18, size: 11, rot: -4, g: GOLD, scale: slam(p, 6) }) },
    fight(348, 352, { who: [plain({ armR: 'chainsaw', hat: 'crown' }), foe('santa')], stage: 'factory', a: '40:RA', hp: [undefined, 50], prep: (w) => { w.f[1].phase = 1; }, dist: 1.3, beat: { e: 'ko', lead: 24 }, hud: true,
      over: (p) => (p >= 24 ? sf('K.O.', { y: 40, size: 34, rot: -4, g: FIRE, scale: slam(p - 24, 8) }) + flash(p - 24, 10) : '') + (p >= 72 ? sf('Perfect', { y: 70, size: 13, rot: -4, g: GOLD, scale: slam(p - 72, 6) }) : '') }),
    // ---------------------------------------------------------------------------------------- the end: ... and a happy new ice age
    { at: B(352), to: 146, stage: 'yard', still: true, who: [plain({ armR: 'chainsaw', armL: 'fish' }), foe('paul')],
      pose: (l) => { face(l, 'smug', { twist: -60, hturn: 46, rx: 0.2, ry: 1.75, rz: 0.55, rp: 85, lx: 0.2, ly: 1.5, lz: -0.6, lp: 80 }); l.scene.views[0].override!.active = 1; },
      cam: (l) => ({ x: 0, y: 1.15, dist: mix(4.6, 4, l.f / l.n), yaw: 6, pitch: -2, fov: 34 }),
      over: (p, n) => black(0.5) + logo({ y: 36, w: 96, scale: slam(p, 8) }) + (p > 14 ? text('Play it free in your browser', { y: 72, size: 7, rot: 0, color: YEL, scale: Math.min(1, slam(p - 14)) }) : '') + (p > 40 ? text('No DLC · no season pass · just coal', { y: 82, size: 4.4, rot: 0, scale: Math.min(1, slam(p - 40, 5)) }) : '') + (p > 70 ? text('Winter GenJam 2026', { y: 91, size: 4.2, rot: 0, color: ICE }) : '') + scan(0.25) + black((p - n + 24) / 24) },
  ];
  return {
    len: 146, shots,
    over: (f) => {
      const t = f / 60;
      if (t >= B(320) && t < B(336)) return inputOver(f - Math.round(B(320) * 60));
      return '';
    },
  };
}

// ------------------------------------------------------------------------------------------------ the 30 second cut
// One unbroken piece of the song, from beat 284 (the last phrase of the second drop) to the end of the file: the music
// is never cut. Every shot is placed on the song's own beats and then moved to the start of the clip.
const T0 = B(284), SONG_END = 143.2;
export const CLIP_LEN = SONG_END - T0;
export function filmArcade30(): Film {
  /** a cut of one beat whose blow lands right on the beat */
  const slap = (n: number, o: Partial<Shot>) => fight(n, n + 1, { a: '40:RA', beat: { e: 'hit', lead: 3 }, ...o });
  const song: Shot[] = [
    // ---------------------------------------------------------------------------------------- the drop, the title, its many editions
    slap(284, { who: [plain({ armR: 'chainsaw' }), foe('santa')], stage: 'factory' }),
    slap(285, { who: [plain({ armR: 'tree', hat: 'viking' }), foe('chad')], dist: 1.6 }),
    slap(286, { who: [plain({ armR: 'bat', hat: 'cap' }), foe('karen')], stage: 'market' }),
    slap(287, { who: [plain({ armR: 'glove', head: 'pot' }), foe('bernd')], stage: 'summit', a: '40:IM', dist: 1.8 }),
    slap(288, { who: [plain({ armR: 'pan', hat: 'chef' }), foe('harry')], stage: 'factory' }),
    slap(289, { who: [plain({ armR: 'sword', base: 'tracks' }), foe('klaus')], stage: 'summit' }),
    slap(290, { who: [plain({ armR: 'fish', hat: 'party' }), foe('frostine')], stage: 'market' }),
    slap(291, { who: [plain({ armR: 'chicken', head: 'chili' }), foe('dennis')], stage: 'basement' }),
    slap(292, { who: [plain({ armR: 'cane', back: 'rocket' }), foe('steve')], stage: 'basement' }),
    // ---------------------------------------------------------------------------------------- the break of the drop: the system, every blow on an offbeat
    fight(293, 295, { who: [plain({ armR: 'pan' }), foe('dennis', { armR: 'bat' })], stage: 'market', a: '46:PA*20', b: '40:SP+L', dist: 1.4, beat: { e: 'parry', lead: 12 }, hud: true, over: call('Perfect<br>Parry', ICY, 12, { size: 10 }) }),
    fight(295, 297, { who: [plain({ armR: 'tree' }), foe('nils')], stage: 'yard', a: '56:RA', b: '40:RA', dist: 2.4, beat: { e: 'hit', counter: 2, lead: 12 }, hud: true, over: call('Punish<br>Counter', FIRE, 12, { size: 10 }) }),
    fight(297, 299, { who: [plain({ armR: 'glove' }), foe('harry')], stage: 'factory', prep: (w) => { w.f[1].frost = 120; }, b: '30:PA*80', a: '40:RA;62:RA;84:RA', dist: 1.3, beat: { e: 'state', s: 'burnout', lead: 12 }, hud: true, over: both(call('<s style="text-decoration-thickness:.12em">Burnout</s>', CHROME, 10, { size: 8, y: 22 }), call('Meltdown', ICY, 20, { y: 36, size: 12 })) }),
    { ...fight(299, 301, { who: [plain({ armR: 'glove', head: 'pot' }), foe('bernd')], stage: 'summit', a: '40:IM', dist: 1.8, beat: { e: 'hit', lead: 12 }, over: call('Snow Impact', CHROME, 12, { size: 10 }) }), to: B(301) - 8 / 60 },
    // ---------------------------------------------------------------------------------------- two huge hits in the song: the first blow and the end of the truck
    { ...bonusStage(301, 314, [
      [8, 'u.impact', [], 'CLANG!'], [32, 'r.chainsaw.st', [], 'KLONK!'], [56, 'u.snowball', ['ball'], 'OOPS.'], [80, 'r.chainsaw.fw', [], 'DONG!'],
      [104, 'r.chainsaw.cr', ['glass2'], 'KLIRR!'], [128, 'r.chainsaw.sp', ['door'], 'SCHEPPER!'], [152, 'r.chainsaw.st', ['wheel', 'plate'], 'BONK!'], [173, 'u.impact', ['final'], 'BZZZT!'],
    ], { time: true, karen: 22, title: 30 }), at: B(301) - 8 / 60 },
    // ---------------------------------------------------------------------------------------- the quiet bars: the climate summit
    { at: B(314), to: B(320), stage: 'summit', still: true, heat: 0.6, who: [you(), foe('sun')], setup: (l) => hideAll(l), pose: (l) => { l.w.f[1].hp = Math.round(l.w.defs[1].maxHp * 0.5); if (l.f === 6) sfx('jet_flyby'); },
      cam: (l) => ({ x: mix(7, 10.5, l.f / l.n), y: 5.6, z: -36, dist: 30, yaw: mix(-8, 6, l.f / l.n), pitch: -3, fov: 30 }),
      over: (p) => sf('900 delegates', { x: 50, y: 24, size: 9, rot: -3, g: CHROME, scale: slam(p - 4, 5) }) + (p >= 58 ? sf('900 private jets', { x: 50, y: 76, size: 10, rot: -3, g: FIRE, scale: slam(p - 58, 6) }) : '') },
    // ---------------------------------------------------------------------------------------- the build: other games' inputs
    ...inputCuts(),
    // ---------------------------------------------------------------------------------------- last drop: punchlines, a dance, the final boss
    fight(336, 338, { who: [plain({ armR: 'tree' }), foe('chad')], stage: 'yard', ...film(24) }),
    fight(338, 340, { who: [plain({ armR: 'bat' }), foe('karen')], stage: 'market', ...film(24) }),
    fight(340, 342, { who: [plain({ armR: 'chicken' }), foe('frostine')], stage: 'summit', ...film(24) }),
    { at: B(342), to: B(346), stage: 'yard', still: true, who: [plain({ armR: 'chainsaw', hat: 'crown' }), foe('karen')], extras: ['chad', 'dennis', 'nils', 'harry', 'bernd', 'frostine', 'paul', 'sloppy', 'klaus'].map((i) => ({ def: foe(i) })),
      pose: (l) => { const ph = l.f / 24; actor(l.scene.views[0], { x: 0, z: 0.75, facing: 1, face: 'grin', active: 1, pose: dance(ph, 0, 1) }); [l.scene.views[1], ...l.extras].forEach((v, i) => { const row = i < 4 ? 0 : 1, k = row ? i - 4 : i, n = row ? 6 : 4, x = row ? (k - (n - 1) / 2) * 1.55 : [-2.5, -1.25, 1.25, 2.5][k]; actor(v, { x, z: row ? -1.5 : -0.25, facing: x > 0 ? -1 : 1, face: 'grin', pose: dance(ph, i + 1) }); }); },
      cam: orbit({ x: 0, y: 1.25, dist: 5.6, yaw: -12, pitch: 5, fov: 36 }, { dist: 1, yaw: 22 }), over: (p) => sf('All included', { y: 18, size: 11, rot: -4, g: GOLD, scale: slam(p, 6) }) + (p >= 40 ? text('No DLC. No season pass.', { y: 84, size: 5.4, rot: 2, box: GRN, scale: slam(p - 40, 5) }) : '') },
    fight(346, 352, { who: [plain({ armR: 'tree', hat: 'crown' }), foe('sun')], stage: 'summit', prep: (w) => { w.f[1].phase = 2; }, heat: 1, hp: [undefined, 60], a: '80:RA', dist: 1.5, beat: { e: 'ko', lead: 48 }, hud: true,
      cam: (l) => (l.f < 62 ? null : { x: 0.6, y: 1.4, dist: mix(5, 6.4, ease((l.f - 62) / 80)), yaw: mix(-4, -16, ease((l.f - 62) / 90)), pitch: 4, fov: 36 }),
      over: (p) => (p >= 48 ? sf('K.O.', { y: 40, size: 34, rot: -4, g: FIRE, scale: slam(p - 48, 8), op: p < 80 ? 1 : Math.max(0, 1 - (p - 80) / 8) }) + flash(p - 48, 12) : '') + (p >= 86 ? sf('The winter is saved.', { y: 30, size: 9, rot: -3, g: ICY, scale: slam(p - 86, 6) }) : '') + (p >= 112 ? text('(until March)', { y: 44, size: 5, rot: -2, box: INK, scale: slam(p - 112, 5) }) : '') }),
    // ---------------------------------------------------------------------------------------- the hard stop of the song and its last spoken line
    { at: B(352), to: SONG_END, stage: 'yard', still: true, who: [plain({ armR: 'chainsaw', armL: 'fish' }), foe('paul')],
      pose: (l) => { face(l, 'smug', { twist: -60, hturn: 46, rx: 0.2, ry: 1.75, rz: 0.55, rp: 85, lx: 0.2, ly: 1.5, lz: -0.6, lp: 80 }); l.scene.views[0].override!.active = 1; if (l.f === 0) { sfx('stamp'); sfx('impact_hit', 0.6); } },
      cam: (l) => ({ x: 0, y: 1.15, dist: mix(4.5, 4, l.f / l.n), yaw: 6, pitch: -2, fov: 34 }),
      over: (p) => black(0.55) + logo({ y: 34, w: 92, scale: slam(p, 8) }) + flash(p, 8) + (p > 10 ? text('Play it free in your browser', { y: 70, size: 7, rot: 0, color: YEL, scale: Math.min(1, slam(p - 10)) }) : '') + (p > 34 ? text('No DLC · no season pass · just coal', { y: 81, size: 4.4, rot: 0, scale: Math.min(1, slam(p - 34, 5)) }) : '') + (p > 52 ? text('Winter GenJam 2026', { y: 90, size: 4.2, rot: 0, color: ICE }) : '') + scan(0.25) },
  ];
  const shots = song.map((s) => ({ ...s, at: Math.max(0, s.at - T0), to: s.to - T0 }));
  return {
    len: CLIP_LEN, shots,
    over: (f) => {
      // the title and all its editions, one stamp per eighth note of the drop
      if (f < 9 * 24) {
        const st = (k: number, s: string, o: Big & { box?: string }) => (f >= k * 24 ? (o.box ? text(s, { x: o.x, y: o.y, size: o.size, rot: o.rot, box: o.box, color: '#fff', scale: slam(f - k * 24, 5) }) : sf(s, { ...o, scale: slam(f - k * 24, 5) })) : '');
        return black(0.42) + logo({ y: 40, w: 84, scale: slam(f, 8) }) + flash(f, 8)
          + st(1, 'II', { x: 79, y: 27, size: 22, rot: -8, g: FIRE }) + st(2, 'Turbo', { x: 22, y: 64, size: 6.5, rot: -7, box: RED }) + st(2.5, 'Hyper', { x: 77, y: 60, size: 6.5, rot: 6, box: BLU })
          + st(3, 'Championship Edition', { x: 50, y: 74, size: 5.2, rot: -2, box: PUR }) + st(4, 'Alpha 3', { x: 20, y: 18, size: 6, rot: -10, box: ORA }) + st(4.5, 'Ultra', { x: 84, y: 84, size: 6, rot: 8, box: INK })
          + st(5, '6', { x: 90, y: 30, size: 28, rot: 8, g: GOLD }) + (f >= 6 * 24 ? text('(same game, new hats)', { y: 91, size: 5.6, rot: -2, box: INK, color: YEL, scale: slam(f - 6 * 24, 5) }) : '') + scan(0.5);
      }
      const t = T0 + f / 60;
      if (t >= B(320) && t < B(336)) return inputOver(f - Math.round((B(320) - T0) * 60));
      return '';
    },
  };
}
