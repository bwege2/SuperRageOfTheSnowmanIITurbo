// Replays: a fight is its picks, its options, its seed and the buttons of both sides per tick. Nothing else.
// Stored in localStorage (the last ten, plus the saved ones) and as a short text that can be pasted anywhere.
// Pure data, no DOM: tools/replaytest.ts records and plays fights in Node.
import type { StageId } from '../assets/contracts.ts';
import { hashWorld, NET_VERSION } from '../net/rollback.ts';
import { step } from '../sim/step.ts';
import type { World, WorldOpts } from '../sim/types.ts';
import { createWorld } from '../sim/world.ts';
import { pickDef, type Pick } from './picks.ts';
import type { Scheme } from './schemes.ts';

/** format of the text; the simulation has its own number (NET_VERSION): a replay of another version shows another fight */
const FORMAT = 1, MAGIC = 'SROTS2R';
export type Start = { hp?: number; rage?: number; frost?: number };
/** one round: the buttons are kept per tick here and packed as runs in the text */
export interface Round { seed: number; opts: WorldOpts; start?: Start[]; n: number; a: number[]; b: number[]; hash: number; winner: number }
export type ReplayMode = 'sofa' | 'cpu' | 'online';
export interface Replay {
  sim: number; at: number; mode: ReplayMode; picks: [Pick, Pick]; names: [string, string];
  /** the letters of the control schemes on the screen (the buttons are already translated) */
  schemes: [Scheme | null, Scheme | null];
  stage: StageId; best: number; rounds: Round[];
}
export class ReplayError extends Error {}

export function newReplay(o: Omit<Replay, 'sim' | 'at' | 'rounds'>): Replay {
  return { sim: NET_VERSION, at: Date.now(), rounds: [], ...structuredClone(o) };
}
/** a finished round of a live fight: n ticks, the world after them */
export function addRound(r: Replay, seed: number, w: World, a: number[], b: number[], start?: Start[], n = w.frame, hash = hashWorld(w)): void {
  r.rounds.push({ seed, opts: structuredClone(w.opts), ...(start?.length ? { start: structuredClone(start) } : {}), n, a: a.slice(0, n), b: b.slice(0, n), hash, winner: w.winner });
}
export const score = (r: Replay): [number, number] => {
  const s: [number, number] = [0, 0]; for (const x of r.rounds) { if (x.winner === 0 || x.winner === 1) s[x.winner]++; else { s[0]++; s[1]++; } } return s;
};
export const worldOf = (r: Replay, k: number): World => { const R = r.rounds[k]; return createWorld([pickDef(r.picks[0], 'P1'), pickDef(r.picks[1], 'P2')], R.opts, R.seed, R.start ?? []); };
/** plays a round without a screen: the same hash as when it was recorded? */
export function simulate(r: Replay, k: number): { hash: number; winner: number; ok: boolean } {
  const R = r.rounds[k], w = worldOf(r, k);
  for (let i = 0; i < R.n; i++) step(w, R.a[i] ?? 0, R.b[i] ?? 0);
  const hash = hashWorld(w); return { hash, winner: w.winner, ok: hash === R.hash };
}
/** feeds the recorded buttons of one side, one per tick */
export class Feed {
  private i = 0; private l: number[];
  constructor(l: number[]) { this.l = l; }
  next(): number { return this.l[this.i++] ?? 0; }
}

// ------------------------------------------------------------------------------------------------ text

const varint = (o: number[], v: number) => { v = Math.max(0, Math.floor(v)); while (v > 127) { o.push((v & 127) | 128); v = Math.floor(v / 128); } o.push(v); };
class Reader {
  private i = 0; readonly b: Uint8Array;
  constructor(b: Uint8Array) { this.b = b; }
  int(): number { let v = 0, m = 1; for (let k = 0; k < 6; k++) { if (this.i >= this.b.length) throw new ReplayError('short'); const x = this.b[this.i++]; v += (x & 127) * m; if (x < 128) return v; m *= 128; } throw new ReplayError('varint'); }
  bytes(n: number): Uint8Array { if (this.i + n > this.b.length) throw new ReplayError('short'); const s = this.b.subarray(this.i, this.i + n); this.i += n; return s; }
}
/** runs of equal buttons: most of the time nobody changes what they press */
function packRuns(o: number[], l: number[], n: number): void {
  const runs: number[] = []; for (let i = 0; i < n;) { const v = l[i] ?? 0; let k = i + 1; while (k < n && (l[k] ?? 0) === v) k++; runs.push(v, k - i); i = k; }
  varint(o, runs.length / 2); for (const x of runs) varint(o, x);
}
function readRuns(r: Reader, n: number): number[] {
  const out: number[] = [], k = r.int(); if (k > n) throw new ReplayError('runs');
  for (let i = 0; i < k; i++) { const v = r.int(), c = r.int(); if (out.length + c > n) throw new ReplayError('runs'); for (let j = 0; j < c; j++) out.push(v); }
  if (out.length !== n) throw new ReplayError('runs'); return out;
}
async function through(b: Uint8Array, s: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  return new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(s)).arrayBuffer());
}
const b64 = (b: Uint8Array): string => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (s: string): Uint8Array => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };

/** SROTS2R1.<base64url of deflate(header length, header JSON, runs of every round)> */
export async function toText(r: Replay): Promise<string> {
  const head = new TextEncoder().encode(JSON.stringify({ ...r, rounds: r.rounds.map(({ a: _a, b: _b, ...x }) => x) })), o: number[] = [];
  varint(o, head.length); const body = new Uint8Array(o.length + head.length); body.set(o); body.set(head, o.length);
  const runs: number[] = []; for (const x of r.rounds) { packRuns(runs, x.a, x.n); packRuns(runs, x.b, x.n); }
  const all = new Uint8Array(body.length + runs.length); all.set(body); all.set(runs, body.length);
  return `${MAGIC}${FORMAT}.${b64(await through(all, new CompressionStream('deflate')))}`;
}
/** reads a pasted text; a chat message around it and line breaks inside it are ignored */
export async function fromText(text: string): Promise<Replay> {
  const m = new RegExp(`${MAGIC}(\\d+)\\.([A-Za-z0-9_\\-\\r\\n]+)`).exec(text); if (!m) throw new ReplayError('none');
  if (Number(m[1]) !== FORMAT) throw new ReplayError('format');
  let raw: Uint8Array; try { raw = await through(unb64(m[2].replace(/\s+/g, '')), new DecompressionStream('deflate')); } catch { throw new ReplayError('broken'); }
  const rd = new Reader(raw), n = rd.int(); let h: Replay;
  try { h = JSON.parse(new TextDecoder().decode(rd.bytes(n))) as Replay; } catch { throw new ReplayError('broken'); }
  if (!h || !Array.isArray(h.rounds) || !Array.isArray(h.picks) || h.picks.length !== 2 || typeof h.stage !== 'string') throw new ReplayError('broken');
  for (const x of h.rounds) { const k = Math.floor(Number(x.n)); if (!(k >= 0 && k < 60 * 60 * 30)) throw new ReplayError('broken'); x.n = k; x.a = readRuns(rd, k); x.b = readRuns(rd, k); }
  try { for (const p of h.picks) pickDef(p, 'P1'); } catch { throw new ReplayError('broken'); }
  h.names = [String(h.names?.[0] ?? 'P1').slice(0, 40), String(h.names?.[1] ?? 'P2').slice(0, 40)]; h.schemes ??= [null, null]; h.best = Math.max(1, Math.min(3, Math.floor(Number(h.best) || 1)));
  return h;
}

// ------------------------------------------------------------------------------------------------ the shelf in localStorage

const KEY = 'super-rage-of-the-snowman-2-replays', RECENT = 10, FAVS = 30;
export interface Shelved { id: string; at: number; fav: boolean; sim: number; mode: ReplayMode; names: [string, string]; stage: StageId; score: [number, number]; text: string }
const store = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
let memory: Shelved[] = [];
export function shelf(): Shelved[] {
  const s = store(); if (!s) return memory;
  try { const l = JSON.parse(s.getItem(KEY) ?? '[]') as Shelved[]; return Array.isArray(l) ? l.filter((x) => x && typeof x.text === 'string') : []; } catch { return []; }
}
function put(l: Shelved[]): boolean {
  l.sort((a, b) => b.at - a.at); let n = 0; const keep = l.filter((x) => x.fav ? true : ++n <= RECENT);
  memory = keep; const s = store(); if (!s) return true;
  for (;;) { try { s.setItem(KEY, JSON.stringify(keep)); return true; } catch { const i = keep.map((x) => !x.fav).lastIndexOf(true); if (i < 0) return false; keep.splice(i, 1); } }
}
/** every finished match lands here; the oldest of the unsaved ones falls off */
export async function shelve(r: Replay): Promise<Shelved> {
  const x: Shelved = { id: `${r.at.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, at: r.at, fav: false, sim: r.sim, mode: r.mode, names: r.names, stage: r.stage, score: score(r), text: await toText(r) };
  put([x, ...shelf()]); return x;
}
/** saved replays stay; there is room for thirty */
export function favourite(id: string, on: boolean): boolean {
  const l = shelf(), x = l.find((s) => s.id === id); if (!x) return false;
  if (on && !x.fav && l.filter((s) => s.fav).length >= FAVS) return false;
  x.fav = on; return put(l);
}
export function unshelve(id: string): void { put(shelf().filter((s) => s.id !== id)); }
