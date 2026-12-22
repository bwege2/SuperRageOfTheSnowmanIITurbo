// Rollback netcode: both sides simulate the whole fight and only exchange buttons.
// The opponent's buttons are predicted (same as last tick). When the real ones turn out to be different, the world is
// rewound to that tick and simulated again. Pure data, no DOM: tools/nettest.ts runs two sessions against each other.
import { step } from '../sim/step.ts';
import type { GameEvent, World } from '../sim/types.ts';
import { cloneWorld } from '../sim/world.ts';

/** raise this whenever the simulation or the messages change: two versions would drift apart (replays carry it, too) */
export const NET_VERSION = 3;
/** own buttons act this many ticks later on both sides: hides most of the latency inside one country */
export const DELAY = 2;
/** never run further ahead of the opponent's last known buttons than this */
export const WINDOW = 9;
const RING = 32, HASH_EVERY = 30, NEAR = 2;

/** what goes over the wire, 60 times a second */
export interface Packet { k: 'i'; m: number; f: number; v: number[]; a: number; c: number; d: number; p: number; q: number; h?: [number, number] }

const eventKey = (e: GameEvent): string => { const x = e as unknown as Record<string, unknown>; return `${e.e}|${x.who ?? ''}|${x.by ?? ''}|${x.s ?? x.kind ?? x.slot ?? x.id ?? x.sfx ?? ''}`; };
export function hashWorld(w: World): number {
  const s = JSON.stringify({ ...w, events: 0, defs: 0 }); let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export class Rollback {
  readonly side: 0 | 1; readonly match: number; private send: (p: Packet) => void; private now: () => number;
  /** ticks simulated so far */
  cur = 0;
  private mine: number[] = []; private theirs: number[] = []; private used: number[] = [];
  /** the opponent's buttons are known for every tick below this one */
  private known = DELAY; private acked = 0; private wrong = Infinity;
  private saves: (World | null)[] = new Array(RING).fill(null); private shown: string[][] = [];
  private hashes = new Map<number, number>(); private hashed = 0; private outHash: [number, number] | undefined;
  private theirCur = 0; private theirAt = 0; private theirAdv = 0; private stamp = 0; private stampAt = 0; private waitCool = 0;
  /** statistics for the corner of the screen */
  rtt = 0; rollbacks = 0; maxBack = 0; stalls = 0; lastHeard = 0;
  onDesync: ((frame: number) => void) | null = null;
  /** the buttons of both fighters per tick as last simulated: final below the last tick both sides agree on (replays) */
  readonly tape: [number[], number[]] = [[], []];

  constructor(side: 0 | 1, match: number, send: (p: Packet) => void, now: () => number = () => performance.now()) {
    this.side = side; this.match = match; this.send = send; this.now = now; this.lastHeard = now();
    for (let i = 0; i < DELAY; i++) { this.mine[i] = 0; this.theirs[i] = 0; }
  }

  receive(p: Packet): void {
    if (p.m !== this.match) return; const t = this.now(); this.lastHeard = t;
    for (let i = 0; i < p.v.length; i++) {
      const f = p.f + i; if (f !== this.known) continue;
      this.theirs[f] = p.v[i]; this.tape[1 - this.side][f] = p.v[i]; this.known++;
      if (f < this.cur && this.used[f] !== p.v[i]) this.wrong = Math.min(this.wrong, f);
    }
    if (p.a > this.acked) this.acked = p.a;
    if (p.c >= this.theirCur) { this.theirCur = p.c; this.theirAt = t; this.theirAdv = p.d; }
    if (p.p > this.stamp) { this.stamp = p.p; this.stampAt = t; }
    if (p.q) { const r = t - p.q; this.rtt = this.rtt ? this.rtt * 0.95 + r * 0.05 : r; }
    if (p.h) this.compare(p.h[0], p.h[1]);
  }
  private compare(f: number, h: number): void { const own = this.hashes.get(f); if (own === undefined) { if (f > this.hashed) this.pending.set(f, h); } else if (own !== h) this.onDesync?.(f); }
  private pending = new Map<number, number>();

  /** how many ticks this side is ahead of the other one */
  get ahead(): number { return this.theirAt ? this.cur - (this.theirCur + (this.now() - this.theirAt + this.rtt / 2) * 0.06) : 0; }

  /** one tick of real time; returns false when the simulation had to wait for the opponent. Fills w.events. */
  tick(w: World, read: () => number): boolean {
    const late: GameEvent[] = [];
    if (this.wrong < this.cur) this.rewind(w, late);
    this.wrong = Infinity; this.confirm(w);
    let wait = this.cur - this.known >= WINDOW;
    // the faster computer waits for the slower one, one tick at a time
    if (!wait && this.waitCool-- <= 0 && (this.ahead - this.theirAdv) / 2 > 0.8) { wait = true; this.waitCool = 12; }
    if (!wait) {
      this.mine[this.cur + DELAY] = read(); this.simulate(w, this.cur); this.cur++;
      const fresh = this.fresh(w.events, this.cur - 1); w.events = late.length ? [...late, ...fresh] : fresh;
    } else { this.stalls++; w.events = late; }
    this.flush(); return !wait;
  }
  private simulate(w: World, f: number): void {
    this.saves[f % RING] = cloneWorld(w);
    const a = this.mine[f] ?? 0, b = f < this.known ? this.theirs[f] : this.theirs[this.known - 1] ?? 0; this.used[f] = b;
    this.tape[this.side][f] = a; this.tape[1 - this.side][f] = b;
    if (this.side === 0) step(w, a, b); else step(w, b, a);
  }
  private rewind(w: World, late: GameEvent[]): void {
    const back = this.cur - this.wrong; this.rollbacks++; this.maxBack = Math.max(this.maxBack, back);
    const s = this.saves[this.wrong % RING]; if (!s) return;
    Object.assign(w, cloneWorld(s));
    for (let f = this.wrong; f < this.cur; f++) { this.simulate(w, f); late.push(...this.fresh(w.events, f)); }
  }
  /** events that the player has not seen yet (after a rewind most of them are old news) */
  private fresh(list: GameEvent[], f: number): GameEvent[] {
    const out: GameEvent[] = [], mineNow = (this.shown[f] ??= []);
    const taken = new Set<string>();
    for (const e of list) {
      const k = eventKey(e); let seen = false;
      for (let g = Math.max(0, f - NEAR); g <= f + NEAR && !seen; g++) { const row = this.shown[g]; if (!row) continue; for (let i = 0; i < row.length; i++) if (row[i] === k && !taken.has(`${g}:${i}`) && (g === f || f < this.cur - 1 || g > f)) { taken.add(`${g}:${i}`); seen = true; break; } }
      if (!seen) { mineNow.push(k); taken.add(`${f}:${mineNow.length - 1}`); out.push(e); }
    }
    if (f > 40) delete this.shown[f - 40];
    return out;
  }
  /** states that can never change any more are compared with the other side */
  private confirm(w: World): void {
    const limit = Math.min(this.known, this.cur);
    for (let f = this.hashed + HASH_EVERY; f <= limit; f += HASH_EVERY) {
      const s = f === this.cur ? w : this.saves[f % RING]; if (!s || f <= this.cur - RING) { this.hashed = f; continue; }
      const h = hashWorld(s); this.hashes.set(f, h); this.hashed = f; this.outHash = [f, h]; const p = this.pending.get(f); if (p !== undefined) { this.pending.delete(f); if (p !== h) this.onDesync?.(f); }
      if (this.hashes.size > 12) this.hashes.delete(this.hashes.keys().next().value!);
    }
  }
  private flush(): void {
    const from = Math.max(this.acked, 0), to = this.mine.length; const v = this.mine.slice(from, Math.min(to, from + 40)), t = this.now();
    this.send({ k: 'i', m: this.match, f: from, v, a: this.known, c: this.cur, d: Math.round(this.ahead * 100) / 100, p: Math.round(t), q: this.stamp ? Math.round(this.stamp + (t - this.stampAt)) : 0, h: this.outHash }); this.outHash = undefined;
    // forget what both sides know for sure
    const old = Math.min(this.acked, this.cur) - 64; if (old > 0) { delete this.mine[old]; delete this.theirs[old]; delete this.used[old]; }
  }
  /** ticks whose buttons are known on both sides: they never change any more (spectators get them) */
  get confirmed(): number { return Math.min(this.known, this.cur); }
  /** the last state that can never change any more: [ticks, hash of the world after them] (replays) */
  settled(): [number, number] | null { let best: [number, number] | null = null; for (const [f, h] of this.hashes) if (!best || f > best[0]) best = [f, h]; return best; }
  /** keep the line alive while nothing is simulated */
  ping(): void { this.flush(); }
}
