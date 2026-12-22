// A line between two players. WebRTC through PeerJS: the public broker only introduces both sides, the fight itself runs
// directly between the two browsers. A second kind of link (BroadcastChannel) connects two tabs for tests.
import type { DataConnection, Peer } from 'peerjs';

export interface Link { host: boolean; send(m: unknown): void; on: (m: Msg) => void; closed: () => void; close(): void; viewers?: Viewers }
/** the host's room also lets people in who only watch: whoever handles them sets on */
export interface Viewers { on: ((l: Link) => void) | null }
export type Msg = { k: string } & Record<string, any>;
export type NetError = 'nobody' | 'broker' | 'busy' | 'blocked';
export class LinkError extends Error { readonly why: NetError; constructor(why: NetError) { super(why); this.why = why; } }

const PREFIX = 'srots2a-', LETTERS = 'BCDFGHKLMNPQRSTVWXZ';
export const newCode = (): string => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
export const CODE_LETTERS = LETTERS;

async function peer(id?: string): Promise<Peer> {
  const { Peer } = await import('peerjs');
  return new Promise((ok, no) => {
    const o = testBroker(); let p: Peer; try { p = id ? new Peer(id, o) : new Peer(o); } catch { no(new LinkError('blocked')); return; }
    const t = setTimeout(() => { p.destroy(); no(new LinkError('broker')); }, 12000);
    p.once('open', () => { clearTimeout(t); ok(p); });
    p.once('error', (e) => { clearTimeout(t); p.destroy(); no(new LinkError((e as { type?: string }).type === 'unavailable-id' ? 'busy' : (e as { type?: string }).type === 'browser-incompatible' ? 'blocked' : 'broker')); });
  });
}
/** ?broker=9000: a broker on this computer (tools/broker.mjs) and no servers on the internet, for tests */
const testBroker = (): object => (import.meta.env?.DEV && param('broker') ? { debug: 1, host: '127.0.0.1', port: Number(param('broker')), path: '/', secure: false, config: { iceServers: [] } } : { debug: 0 });
function wrap(p: Peer, c: DataConnection, host: boolean): Link {
  const l: Link = { host, send: (m) => { if (c.open) c.send(m); }, on: () => {}, closed: () => {}, close: () => { dead = true; c.close(); p.destroy(); } }; let dead = false;
  const bye = () => { if (dead) return; dead = true; l.closed(); p.destroy(); };
  c.on('data', (m) => { if (!dead) l.on(m as Msg); }); c.on('close', bye); c.on('error', bye); p.on('disconnected', () => { /* the broker is not needed any more */ });
  c.peerConnection?.addEventListener('iceconnectionstatechange', () => { if (c.peerConnection?.iceConnectionState === 'failed') bye(); });
  return l;
}
export interface Waiting { code: string; link: Promise<Link>; cancel(): void }
/** a spectator's line: closing it leaves the room of the host open */
function viewerLink(c: DataConnection): Link {
  let dead = false; const l: Link = { host: true, send: (m) => { if (c.open && !dead) c.send(m); }, on: () => {}, closed: () => {}, close: () => { dead = true; c.close(); } };
  const bye = () => { if (dead) return; dead = true; l.closed(); };
  c.on('data', (m) => { if (!dead) l.on(m as Msg); }); c.on('close', bye); c.on('error', bye);
  return l;
}
/** connections to a room: the first player is the opponent, everybody who knocks with watch: true is a spectator */
function door(p: Peer, ok: (l: Link) => void): void {
  const hub: Viewers = { on: null }; let first = true;
  p.on('connection', (c) => { c.once('open', () => {
    if ((c.metadata as { watch?: boolean } | undefined)?.watch) { if (hub.on) hub.on(viewerLink(c)); else c.close(); return; }
    if (!first) { c.close(); return; } first = false; const l = wrap(p, c, true); l.viewers = hub; ok(l);
  }); });
}
const OPT = { reliable: false, serialization: 'json' } as const;

/** open a room and wait for somebody */
export async function host(code = newCode()): Promise<Waiting> {
  if (local()) return localHost(code);
  for (let i = 0; ; i++) {
    try {
      const p = await peer(PREFIX + code); let no: (e: Error) => void = () => {};
      const link = new Promise<Link>((ok, bad) => { no = bad; door(p, ok); p.on('error', () => bad(new LinkError('broker'))); });
      link.catch(() => {}); return { code, link, cancel: () => { p.destroy(); no(new LinkError('nobody')); } };
    } catch (e) { if ((e as LinkError).why !== 'busy' || i > 3) throw e; code = newCode(); }
  }
}
export async function join(code: string, patience = 12000): Promise<Link> {
  if (local()) return localJoin(code);
  const p = await peer();
  return new Promise((ok, no) => {
    const c = p.connect(PREFIX + code.toUpperCase(), OPT), t = setTimeout(() => { p.destroy(); no(new LinkError('nobody')); }, patience);
    p.on('error', (e) => { clearTimeout(t); p.destroy(); no(new LinkError((e as { type?: string }).type === 'peer-unavailable' ? 'nobody' : 'broker')); });
    c.once('open', () => { clearTimeout(t); ok(wrap(p, c, false)); });
  });
}
/** a spectator: knocks at a room and only listens */
export async function watchRoom(code: string, patience = 12000): Promise<Link> {
  if (local()) return localWatch(code);
  const p = await peer();
  return new Promise((ok, no) => {
    const c = p.connect(PREFIX + code.toUpperCase(), { ...OPT, metadata: { watch: true } }), t = setTimeout(() => { p.destroy(); no(new LinkError('nobody')); }, patience);
    p.on('error', (e) => { clearTimeout(t); p.destroy(); no(new LinkError((e as { type?: string }).type === 'peer-unavailable' ? 'nobody' : 'broker')); });
    c.once('open', () => { clearTimeout(t); ok(wrap(p, c, false)); });
  });
}
/** any stranger: a handful of well-known rooms; the first free one is yours if nobody is waiting */
export async function anybody(say: (waiting: boolean) => void, signal: AbortSignal): Promise<Link> {
  for (;;) {
    for (const n of [1, 2, 3]) {
      if (signal.aborted) throw new LinkError('nobody');
      try { return await join(`OPEN${n}`, 6000); } catch (e) { if ((e as LinkError).why !== 'nobody') throw e; }
    }
    for (const n of [1, 2, 3]) {
      try {
        const w = await hostExact(`OPEN${n}`); say(true); const stop = () => w.cancel(); signal.addEventListener('abort', stop);
        return await w.link;
      } catch (e) { if ((e as LinkError).why !== 'busy') throw e; }
    }
  }
}
async function hostExact(code: string): Promise<Waiting> {
  if (local()) return localHost(code);
  const p = await peer(PREFIX + code); let no: (e: Error) => void = () => {};
  const link = new Promise<Link>((ok, bad) => { no = bad; door(p, ok); }); link.catch(() => {});
  return { code, link, cancel: () => { p.destroy(); no(new LinkError('nobody')); } };
}

// ------------------------------------------------------------------------------------------------ two tabs of one browser (tests)

/** ?net=tabs uses no network at all; &lag=80 delays every message */
const param = (k: string) => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get(k));
const local = () => import.meta.env?.DEV && param('net') === 'tabs';
function tabLink(ch: BroadcastChannel, host: boolean): Link {
  const lag = Number(param('lag') ?? 0), me = host ? 'h' : 'g';
  let open = true;
  const l: Link = { host, send: (m) => { if (open) ch.postMessage({ from: me, m: JSON.stringify(m) }); }, on: () => {}, closed: () => {}, close: () => { if (!open) return; ch.postMessage({ from: me, bye: true }); open = false; ch.close(); } };
  ch.onmessage = (e) => { if (e.data.from === me || e.data.knock || !open) return; if (e.data.bye) { open = false; ch.close(); l.closed(); return; } const go = () => l.on(JSON.parse(e.data.m)); if (lag) setTimeout(go, lag / 2 + Math.random() * lag * 0.15); else go(); };
  return l;
}
async function localHost(code: string): Promise<Waiting> {
  const ch = new BroadcastChannel(PREFIX + code), hub: Viewers = { on: null }; let stop = () => {};
  // spectators knock with a number and get a channel of their own
  ch.addEventListener('message', (e) => { if (!e.data.knock || !e.data.watch) return; const v = new BroadcastChannel(`${PREFIX}${code}-v${e.data.watch}`); if (!hub.on) { v.close(); return; } v.postMessage({ from: 'h', open: true }); hub.on(tabLink(v, true)); });
  const link = new Promise<Link>((ok, no) => { stop = () => { ch.close(); no(new LinkError('nobody')); }; ch.onmessage = (e) => { if (e.data.knock && !e.data.watch) { ch.postMessage({ from: 'h', open: true }); const l = tabLink(ch, true); l.viewers = hub; ok(l); } }; }); link.catch(() => {});
  return { code, link, cancel: () => stop() };
}
function localWatch(code: string): Promise<Link> {
  const id = Math.floor(Math.random() * 1e9).toString(36), v = new BroadcastChannel(`${PREFIX}${code.toUpperCase()}-v${id}`), main = new BroadcastChannel(PREFIX + code.toUpperCase());
  return new Promise((ok, no) => { const t = setTimeout(() => { v.close(); no(new LinkError('nobody')); }, 1500); v.onmessage = (e) => { if (e.data.open) { clearTimeout(t); ok(tabLink(v, false)); } }; main.postMessage({ knock: true, watch: id }); setTimeout(() => main.close(), 1000); });
}
function localJoin(code: string): Promise<Link> {
  const ch = new BroadcastChannel(PREFIX + code.toUpperCase());
  return new Promise((ok, no) => { const t = setTimeout(() => { ch.close(); no(new LinkError('nobody')); }, 700); ch.onmessage = (e) => { if (e.data.open) { clearTimeout(t); ok(tabLink(ch, false)); } }; ch.postMessage({ knock: true }); });
}
