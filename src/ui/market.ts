// The online lobby is an Easter market: an awning, bunting with eggs, a price board, and an arcade cabinet with part 1
// ("Rage of the Snowman", 1991) whose attract mode runs on a small canvas, drawn here in the look of the 1991 promo film.
import { audio } from '../audio/engine.ts';
import { t, tr } from '../game/lang.ts';
import { RANKS, rankOf } from '../game/ranks.ts';
import { save } from '../game/save.ts';
import { nameOf, randomName } from '../net/insults.ts';
import { app } from './app.ts';
import { div, h, span } from './dom.ts';
import { award } from './medals.ts';
import './m7.css';

const W = 256, H = 192, LOOP = 17;
const YEL = '#ffe100', RED = '#ff2a3d', BLU = '#2f8fe8', ORA = '#ff7a1e', ICE = '#8fe3ff', INK = '#15161c', PUR = '#4b2a91';
const MONO = "'DejaVu Sans Mono','Courier New',monospace";

/** the dressing around the online screen: awning, bunting, price board */
export function marketDressing(): HTMLElement {
  const eggs = ['#ffd84a', '#ff8fc8', '#8fe3ff', '#9cf07a', '#ff7a1e', '#c9a2ff', '#ffd84a', '#ff8fc8', '#8fe3ff', '#9cf07a', '#ff7a1e', '#c9a2ff', '#ffd84a'];
  return div('mk',
    div('mk-awning'),
    div('mk-bunting', ...eggs.map((c, i) => h('i', { class: i % 2 ? 'mk-flag' : 'mk-egg', style: `--c:${c};--i:${i}` }))),
    div('mk-board', h('b', null, t(tr('EASTER MARKET', 'OSTERMARKT'))), h('small', null, t(tr('Chocolate bunnies −30 %. Snowmen: clearance sale.', 'Schokohasen −30 %. Schneemänner: Restposten.')))),
  );
}

/** the cabinet: marquee, screen with the attract mode, buttons, coin slot. Tap it or press the button for a coin */
export class Cabinet {
  readonly el: HTMLElement; private c: HTMLCanvasElement; private g: CanvasRenderingContext2D; private t = 0; private coinT = -1; private credits = 0;
  private scores: [string, number, number][];
  private flakes = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % W, y: (i * 53) % H, v: 9 + ((i * 7) % 13) }));
  constructor() {
    this.c = h('canvas', { class: 'cab-cv' }) as HTMLCanvasElement; this.c.width = W; this.c.height = H; this.g = this.c.getContext('2d')!; this.g.imageSmoothingEnabled = false;
    const me = t(nameOf(save.nick ?? randomName())).toUpperCase(), pts = save.rank.pts;
    // the high scores of the day: invented regulars, and you somewhere in the middle
    this.scores = [[t(nameOf([3, 7])).toUpperCase(), 1180, 5], [t(nameOf([11, 2])).toUpperCase(), 905, 4], [me, Math.max(pts, 12), rankOf(pts)], [t(nameOf([5, 14])).toUpperCase(), 333, 2], [t(nameOf([8, 9])).toUpperCase(), 99, 0]];
    this.scores.sort((a, b) => b[1] - a[1]);
    this.el = h('button', { class: 'cab', click: () => this.coin() },
      div('cab-top', div('cab-marq', span('cab-m1', 'RAGE OF THE'), span('cab-m2', 'SNOWMAN'), span('cab-m3', '1991'))),
      div('cab-body', div('cab-screen', this.c, div('cab-scan'), div('cab-glare')),
        div('cab-panel', div('cab-stick', h('i')), div('cab-btns', h('i', { class: 'b1' }), h('i', { class: 'b2' }), h('i', { class: 'b3' }))),
        div('cab-coin', h('i'), span('cab-price', t(tr('1 PLAY 1 DM', '1 SPIEL 1 DM'))))));
    this.draw();
  }
  /** a coin from 1991: it rattles down the chute into the box, the machine takes it and keeps it */
  coin(): void {
    this.credits = Math.min(9, this.credits + 1); this.coinT = 0; audio.sfx('coin_drop'); setTimeout(() => audio.sfx(this.credits > 2 ? 'sad_trombone' : 'bell', { gain: 0.5 }), 560);
    if (this.credits === 3) award({ event: 'coins' });
    if (this.credits === 3) app.toast('coal', t(tr('OUT OF ORDER', 'DEFEKT')), t(tr('Out of order since 1992. The technician is on the way. Your three Marks are not.', 'Defekt seit 1992. Der Techniker ist unterwegs. Deine drei Mark nicht.')));
  }
  frame(dt: number): void { this.t += Math.min(dt, 0.1); if (this.coinT >= 0) { this.coinT += dt; if (this.coinT > 5) this.coinT = -1; } this.draw(); }

  // ---------------------------------------------------------------------------------------------- the screen
  private draw(): void {
    const g = this.g, T = this.t % LOOP;
    g.fillStyle = '#07081a'; g.fillRect(0, 0, W, H);
    if (this.coinT >= 0) this.credit(this.coinT);
    else if (T < 4.6) this.title(T);
    else if (T < 11.6) this.demo(T - 4.6);
    else this.table(T - 11.6);
    if (this.coinT < 0) { const demo = T >= 4.6 && T < 11.6; if (Math.floor(this.t * 2.2) % 2 === 0) this.text(demo ? 'DEMO PLAY' : 'INSERT COIN', W / 2, H - 9, 9, demo ? ICE : YEL); }
    this.text(`CREDIT ${String(this.credits).padStart(2, '0')}`, W - 4, H - 2, 6, '#9aa', 'right');
  }
  private text(s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'center', bold = true): void {
    const g = this.g; g.font = `${bold ? 'bold ' : ''}${size}px ${MONO}`; g.textAlign = align; g.textBaseline = 'alphabetic';
    g.fillStyle = INK; g.fillText(s, x + 1, y + 1); g.fillStyle = color; g.fillText(s, x, y);
  }
  /** the logo of the promo film: fire letters with a black rim */
  private logo(s: string, x: number, y: number, size: number, k: number): void {
    const g = this.g; g.save(); g.translate(x, y); g.rotate(-0.07); g.transform(1, 0, -0.16, 1, 0, 0); g.scale(k, k);
    g.font = `${size}px Anton, 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = size * 0.36; g.strokeStyle = '#fff'; g.strokeText(s, 0, 0); g.lineWidth = size * 0.2; g.strokeStyle = INK; g.strokeText(s, 0, 0);
    const gr = g.createLinearGradient(0, -size / 2, 0, size / 2); gr.addColorStop(0, '#fffbd6'); gr.addColorStop(0.36, YEL); gr.addColorStop(0.54, '#ff8a1e'); gr.addColorStop(1, '#e01b1b');
    g.fillStyle = gr; g.fillText(s, 0, 0); g.restore();
  }
  private snow(speed = 1): void { const g = this.g; g.fillStyle = '#dfefff'; for (const f of this.flakes) { const y = (f.y + this.t * f.v * speed) % H, x = (f.x + Math.sin(this.t + f.y) * 3 + W) % W; g.fillRect(x | 0, y | 0, f.v > 16 ? 2 : 1, f.v > 16 ? 2 : 1); } }
  private title(T: number): void {
    const g = this.g, gr = g.createRadialGradient(W / 2, H * 0.42, 8, W / 2, H * 0.42, W * 0.7); gr.addColorStop(0, '#2a3a8a'); gr.addColorStop(0.55, '#121638'); gr.addColorStop(1, '#07081a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // rays behind the logo
    g.save(); g.translate(W / 2, H * 0.44); g.rotate(T * 0.25); g.fillStyle = 'rgba(75,42,145,.55)'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(200, -18); g.lineTo(200, 18); g.fill(); } g.restore();
    this.snow(0.6);
    const k = Math.min(1, T / 0.35), s = k < 1 ? 2.6 - 1.6 * k : 1 + Math.max(0, 0.08 - (T - 0.35) * 0.3);
    this.logo('RAGE OF THE', W / 2, 52, 20, s); this.logo('SNOWMAN', W / 2, 88, 42, s);
    if (T > 0.6) { this.text('© 1991', W / 2, 128, 10, '#fff'); this.text(t(tr('THE SNOW IS LIFE', 'DER SCHNEE IST LEBEN')), W / 2, 144, 8, ICE); }
    if (T > 2.9 && T < 3.1) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, 0, W, H); }
  }
  /** two snowmen of 1991: three balls, coal eyes, a carrot */
  private man(x: number, y: number, f: 1 | -1, o: { hat?: string; punch?: number; lean?: number; hurt?: boolean } = {}): void {
    const g = this.g, ball = (cx: number, cy: number, r: number) => { g.fillStyle = o.hurt ? '#ffd0d0' : '#eef6ff'; g.beginPath(); g.arc(cx | 0, cy | 0, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); };
    g.save(); g.translate(x, y); g.rotate((o.lean ?? 0) * f);
    ball(0, -12, 13); ball(0, -33, 10);
    // arms: the front one punches
    g.strokeStyle = '#6b3d16'; g.lineWidth = 2; g.beginPath(); g.moveTo(-8 * f, -34); g.lineTo(-18 * f, -42); g.moveTo(8 * f, -34); g.lineTo((18 + (o.punch ?? 0) * 16) * f, -36 - (o.punch ?? 0) * 3); g.stroke();
    if (o.punch) { g.fillStyle = '#6b3d16'; g.fillRect(((18 + o.punch * 16) * f - 2) | 0, -40, 4, 4); }
    ball(0, -50, 8);
    g.fillStyle = INK; g.fillRect(f * 2 - 1, -54, 2, 2); g.fillRect(f * 6 - 1, -54, 2, 2); g.fillRect(-1, -36, 2, 2); g.fillRect(-1, -28, 2, 2);
    g.fillStyle = ORA; g.beginPath(); g.moveTo(f * 4, -51); g.lineTo(f * 14, -49); g.lineTo(f * 4, -47); g.fill();
    if (o.hat === 'santa') { g.fillStyle = RED; g.beginPath(); g.moveTo(-8, -56); g.lineTo(8, -56); g.lineTo(-f * 10, -70); g.fill(); g.fillStyle = '#fff'; g.fillRect(-9, -58, 18, 3); g.fillRect(-f * 11 - 2, -72, 4, 4); }
    else { g.fillStyle = INK; g.fillRect(-7, -59, 14, 3); g.fillRect(-5, -68, 10, 9); g.fillStyle = RED; g.fillRect(-5, -61, 10, 2); }
    g.restore();
  }
  private demo(T: number): void {
    const g = this.g, sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, PUR); sky.addColorStop(0.7, '#e0629a'); sky.addColorStop(1, '#ffb36b'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff8d0'; g.beginPath(); g.arc(200, 52, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2a6a'; for (let i = 0; i < 9; i++) g.fillRect(i * 30, 120 - ((i * 37) % 22), 26, 60);
    g.fillStyle = '#fff'; g.fillRect(0, 152, W, 40); g.fillStyle = '#bfe0ff'; for (let i = 0; i < W; i += 16) g.fillRect(i + ((T * 30) % 16), 160, 8, 2);
    // fence
    g.fillStyle = '#7a4a24'; for (let x = 4; x < W; x += 12) g.fillRect(x, 132, 6, 20); g.fillRect(0, 138, W, 3);
    this.snow(1.2);
    // the fight: walk in, punch, snowball, jump, uppercut, K.O.
    let ax = 60, bx = 196, pa = 0, hb = false, ha = false, by = 0, ay = 0, lean = 0, ball = -1;
    const ph = T;
    if (ph < 1) { ax = 40 + ph * 40; bx = 216 - ph * 40; }
    else if (ph < 1.6) { ax = 80; bx = 176 - (ph - 1) * 50; pa = ph > 1.25 ? 1 : 0; hb = ph > 1.3 && ph < 1.5; }
    else if (ph < 2.8) { ax = 80; bx = 160 + (ph - 1.6) * 12; ball = (ph - 1.9) / 0.8; ay = ph > 2.1 && ph < 2.7 ? -Math.sin(((ph - 2.1) / 0.6) * Math.PI) * 34 : 0; }
    else if (ph < 3.6) { ax = 80 + (ph - 2.8) * 70; bx = 174; pa = ph > 3.3 ? 1 : 0; ay = ph > 3.3 ? -6 : 0; }
    else { ax = 136; bx = 174 + Math.min(1, (ph - 3.6) / 0.9) * 60; by = ph < 4.5 ? -Math.sin(((ph - 3.6) / 0.9) * Math.PI) * 50 : 0; lean = Math.min(1.4, (ph - 3.6) * 2.4); hb = ph < 4.6; }
    this.man(ax, 152 + ay, 1, { punch: pa, hurt: ha }); this.man(bx, 152 + by, -1, { hat: 'santa', hurt: hb, lean });
    if (ball >= 0 && ball < 1) { g.fillStyle = '#fff'; g.strokeStyle = INK; g.beginPath(); g.arc(bx - 20 - ball * 90, 118, 4, 0, Math.PI * 2); g.fill(); g.stroke(); }
    if (hb && Math.floor(T * 20) % 2) this.text(ph > 3.6 ? 'SMASH!' : 'HIT!', bx, 80 + by, 12, YEL);
    // the bars of 1991
    const hpB = ph < 1.3 ? 1 : ph < 3.4 ? 0.62 : ph < 3.7 ? 0.62 - (ph - 3.4) * 2 : 0;
    g.fillStyle = INK; g.fillRect(8, 8, 104, 9); g.fillRect(144, 8, 104, 9);
    g.fillStyle = YEL; g.fillRect(10, 10, 100, 5); g.fillStyle = RED; g.fillRect(146 + 100 * (1 - Math.max(0, hpB)), 10, 100 * Math.max(0, hpB), 5);
    this.text('1P', 10, 26, 8, ICE, 'left'); this.text('CPU', 246, 26, 8, RED, 'right'); this.text(String(Math.max(0, 99 - Math.floor(T * 3))), W / 2, 18, 12, '#fff');
    if (ph > 4.2) { const k = Math.min(1, (ph - 4.2) / 0.2); this.logo('K.O.', W / 2, 76, 44, 2.2 - 1.2 * k); }
  }
  private table(T: number): void {
    const g = this.g; g.fillStyle = '#0b0e24'; g.fillRect(0, 0, W, H); this.snow(0.4);
    this.text(t(tr("TODAY'S RAGE", 'WUT DES TAGES')), W / 2, 24, 13, YEL);
    this.text(t(tr('RANK  NAME                 PTS', 'RANG  NAME                 PKT')), W / 2, 42, 7, ICE);
    this.scores.forEach(([n, p, r], i) => {
      if (T < 0.25 + i * 0.22) return; const y = 60 + i * 20, mine = n === t(nameOf(save.nick ?? [0, 0])).toUpperCase(), c = [YEL, '#fff', ICE, '#ff9de4', '#9cf07a'][i];
      if (mine && Math.floor(this.t * 4) % 2) { g.fillStyle = 'rgba(47,143,232,.45)'; g.fillRect(14, y - 10, W - 28, 14); }
      this.text(`${i + 1}.`, 22, y, 9, c, 'left'); this.text(n.slice(0, 19), 44, y, 8, c, 'left'); this.text(String(p).padStart(4, ' '), 236, y, 9, c, 'right');
      this.text(t(RANKS[r].name).toUpperCase(), 44, y + 8, 5, '#8aa', 'left');
    });
  }
  private credit(T: number): void {
    const g = this.g; g.fillStyle = BLU; g.fillRect(0, 0, W, H); g.fillStyle = '#0b2a6a'; for (let y = 0; y < H; y += 8) g.fillRect(0, y, W, 4);
    this.text(`CREDIT ${String(this.credits).padStart(2, '0')}`, W / 2, 60, 16, YEL);
    if (T < 2.2) { if (Math.floor(T * 4) % 2 === 0) this.text(t(tr('PRESS START', 'START DRÜCKEN')), W / 2, 100, 12, '#fff'); }
    else { this.text(t(tr('OUT OF ORDER', 'DEFEKT')), W / 2, 100, 14, RED); this.text(t(tr('SINCE 1992', 'SEIT 1992')), W / 2, 118, 10, '#fff'); this.text(t(tr('THANK YOU FOR YOUR DONATION', 'DANKE FÜR DEINE SPENDE')), W / 2, 146, 8, ICE); }
  }
}
