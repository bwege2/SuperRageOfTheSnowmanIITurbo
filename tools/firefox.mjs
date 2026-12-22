#!/usr/bin/env node
// Runs a tour in the system Firefox (headless, own empty profile), for everything that only breaks in Firefox.
//
//   node tools/firefox.mjs --steps .work/tour.mjs [--size 1280x720] [--out .work/ff] [--port 9335]
//
// The file exports async ({ go, run, shot, wait, until, log }) => { ... }
//   go(url)            load a page completely          run('expression')     evaluate, promises are awaited, JSON comes back
//   until('expr', ms)  wait until it becomes true      shot('name')          PNG next to --out      key('j', 60)  press a key
// Speaks WebDriver BiDi directly, because playwright only drives its own patched Firefox.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const a = {};
for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) a[process.argv[i].slice(2)] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[++i];
const [width, height] = (a.size || '1280x720').split('x').map(Number), port = Number(a.port || 9335), out = a.out || '.work/ff';
const free = Number(/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576;
if (free < 3 && !a.force) { console.error(`not started: only ${free.toFixed(1)} GB of memory free`); process.exit(3); }

mkdirSync(dirname(out), { recursive: true }); mkdirSync('.work', { recursive: true });
const profile = mkdtempSync(resolve('.work/ffprofile-'));
// a quiet browser: no first run pages, no updates, no reports, sound may start without a click but stays mute
const prefs = {
  'browser.shell.checkDefaultBrowser': false, 'browser.startup.homepage_override.mstone': 'ignore', 'browser.aboutwelcome.enabled': false, 'browser.sessionstore.resume_from_crash': false,
  'datareporting.policy.dataSubmissionEnabled': false, 'datareporting.healthreport.uploadEnabled': false, 'toolkit.telemetry.enabled': false, 'toolkit.telemetry.unified': false, 'app.update.auto': false, 'app.normandy.enabled': false,
  'network.captive-portal-service.enabled': false, 'network.connectivity-service.enabled': false, 'extensions.update.enabled': false, 'browser.safebrowsing.malware.enabled': false, 'browser.safebrowsing.phishing.enabled': false,
  // two browsers on one computer can find each other without any server on the internet
  'media.peerconnection.ice.obfuscate_host_addresses': false, 'media.peerconnection.ice.loopback': true,
  'media.autoplay.default': 0, 'media.volume_scale': '0.0', 'webgl.enable-debug-renderer-info': true,
};
writeFileSync(`${profile}/user.js`, Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join('\n'));

const bin = ['/usr/lib64/firefox/firefox', '/usr/lib/firefox/firefox', '/usr/bin/firefox'].find((p) => existsSync(p));
const ff = spawn(bin, ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', String(port), 'about:blank'], { detached: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, MOZ_HEADLESS_WIDTH: String(width), MOZ_HEADLESS_HEIGHT: String(height) } });
let err = ''; ff.stderr.on('data', (d) => { err += d; });
// only this Firefox and its children: they are a process group of their own
const stop = () => { try { process.kill(-ff.pid, 'SIGTERM'); } catch {} };
process.on('exit', () => { stop(); try { rmSync(profile, { recursive: true, force: true }); } catch {} });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; !/WebDriver BiDi listening/.test(err); i++) { if (i > 300 || ff.exitCode !== null) { console.error('Firefox did not start', err.slice(-500)); process.exit(2); } await wait(100); }

const ws = new WebSocket(`ws://127.0.0.1:${port}/session`); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('no connection to Firefox')); });
let n = 0, got = 0, largest = 0, lastAt = Date.now(); const open = new Map(), logs = [];
ws.onmessage = (m) => {
  got++; largest = Math.max(largest, m.data.length); lastAt = Date.now(); const d = JSON.parse(m.data);
  if (d.id !== undefined) { const o = open.get(d.id); open.delete(d.id); if (d.type === 'error') o?.no(new Error(`${d.error}: ${d.message}`)); else o?.ok(d.result); } else if (d.method === 'log.entryAdded') logs.push(`[${d.params.level}] ${d.params.text}`);
};
// the remote control can break off while the page happily goes on: say so instead of waiting for an answer for ever
let gone = null; ws.onclose = (e) => { gone = new Error(`the remote control of Firefox broke off: code ${e.code} ${e.reason || '(no reason)'}, ${got} messages so far, largest ${largest}, last ${Date.now() - lastAt} ms ago, ${open.size} open questions, Firefox ${ff.exitCode === null && ff.signalCode === null ? 'still runs' : `ended with ${ff.exitCode ?? ff.signalCode}`}; its last words: ${err.trim().split('\n').slice(-4).join(' | ').slice(-500)}`); for (const o of open.values()) o.no(gone); open.clear(); };
const send = (method, params) => new Promise((ok, no) => { if (gone) { no(gone); return; } open.set(++n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params })); });

let code = 0;
try {
  const s = await send('session.new', { capabilities: {} }); console.log(`Firefox ${s.capabilities.browserVersion}`);
  await send('session.subscribe', { events: ['log.entryAdded'] });
  const context = (await send('browsingContext.getTree', {})).contexts[0].context;
  await send('browsingContext.setViewport', { context, viewport: { width, height } });
  const run = async (expression) => {
    const r = await send('script.evaluate', { expression: `(async () => JSON.stringify(await (${expression})))()`, target: { context }, awaitPromise: true });
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text); return r.result.value === undefined ? undefined : JSON.parse(r.result.value);
  };
  const until = async (expr, ms = 60000) => { const t = Date.now(); for (;;) { if (await run(`!!(${expr})`).catch(() => { if (gone) throw gone; return false; })) return true; if (Date.now() - t > ms) return false; await wait(120); } };
  const shot = async (name) => { const r = await send('browsingContext.captureScreenshot', { context }); writeFileSync(`${dirname(out)}/${name}.png`, Buffer.from(r.data, 'base64')); };
  const go = (url) => send('browsingContext.navigate', { context, url: /^https?:/.test(url) ? url : `http://127.0.0.1:5299${url}`, wait: 'complete' });
  const key = (value, hold = 60) => send('input.performActions', { context, actions: [{ type: 'key', id: 'kb', actions: [{ type: 'keyDown', value }, { type: 'pause', duration: hold }, { type: 'keyUp', value }] }] });
  const { default: tour } = await import(pathToFileURL(resolve(a.steps)).href);
  await tour({ go, run, until, shot, key, wait, log: (...x) => console.log(...x), logs });
} catch (e) { console.error(e.message); code = 1; }
const seen = [...new Set(logs.filter((l) => !/\[vite\]|\[debug\]/.test(l)))]; if (seen.length) console.log(seen.slice(0, 25).map((l) => l.slice(0, 300)).join('\n'));
ws.close(); process.exit(code);
