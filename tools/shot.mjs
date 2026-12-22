#!/usr/bin/env node
// Take screenshots of a dev-server page with the GPU-accelerated system Chromium.
// At most two browsers run at a time (locks in .work): never start browsers in another way.
//
//   node tools/shot.mjs --url '/preview.html?view=part&id=bat' --out .work/bat.png
//   node tools/shot.mjs --url '/?auto=1' --out .work/a.png --at 500,1500,3000     one PNG per time (ms)
//   node tools/shot.mjs --url '/x' --eval 'window.foo()' --out .work/x.png         run JS before the shot
//   node tools/shot.mjs --url '/x' --steps .work/tour.mjs --arg abc              a whole tour in one browser
// Options: --size 1280x720  --wait 800 (ms after ready)  --timeout 45000  --quiet  --touch (a phone or tablet: touch screen, mobile)
// A page may set window.__ready = true when it is done loading; otherwise load + wait is used.
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, rmdirSync, statSync, utimesSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
class Done extends Error {}

const a = {};
for (let i = 2; i < process.argv.length; i++) {
  const k = process.argv[i];
  if (k.startsWith('--')) a[k.slice(2)] = process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[++i];
}
const [w, h] = (a.size || '1280x720').split('x').map(Number);
const base = a.base || 'http://127.0.0.1:5299';
const url = /^https?:/.test(a.url || '') ? a.url : base + (a.url || '/');
const out = a.out || '.work/shot.png';
mkdirSync(dirname(out), { recursive: true });

// At most two browsers at once, because memory on this machine is tight.
mkdirSync('.work', { recursive: true });
let lock = '';
const t0 = Date.now();
// a browser with this game needs about 2 GB: wait while the computer is short of memory, and then use only one
const freeGB = () => { try { return Number(/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch { return 99; } };
// share of the last ten seconds in which programs had to wait for memory: above 15 % the computer is already swapping
const pressure = () => { try { return Number(/some avg10=([\d.]+)/.exec(readFileSync('/proc/pressure/memory', 'utf8'))[1]); } catch { return 0; } };
const tight = () => freeGB() < 2 || pressure() > 15;
while (tight() && Date.now() - t0 < 240000) await new Promise((r) => setTimeout(r, 1500));
// never push a full computer over the edge: somebody is working on it
if (tight() && !a.force) { console.error(`not started: ${freeGB().toFixed(1)} GB of memory free, memory pressure ${pressure()} %`); process.exit(3); }
const SLOTS = freeGB() < 7 ? ['.work/shot.lock0'] : ['.work/shot.lock0', '.work/shot.lock1'];
while (!lock) {
  for (const l of SLOTS) {
    try { mkdirSync(l); lock = l; break; } catch {
      try { if (Date.now() - statSync(l).mtimeMs > 180000) rmdirSync(l); } catch {}
    }
  }
  if (lock) break;
  if (Date.now() - t0 > 900000) { console.error('gave up waiting for a browser slot'); process.exit(2); }
  await new Promise((r) => setTimeout(r, 200 + Math.random() * 250));
}
// a long tour keeps its slot: without this the lock would count as forgotten after three minutes
setInterval(() => { try { const n = new Date(); utimesSync(lock, n, n); } catch {} }, 30000).unref();
const unlock = () => { try { rmdirSync(lock); } catch {} };
process.on('exit', unlock);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));

let browser;
try {
  browser = await chromium.launch({
    executablePath: '/usr/bin/chromium-browser', headless: true,
    args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
  });
  const page = await browser.newPage({ viewport: { width: w, height: h }, ...(a.touch ? { hasTouch: true, isMobile: true } : {}) });
  const logs = [];
  page.on('console', (m) => { if (!a.quiet || m.type() === 'error') logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.stack || e.message}`));
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()}`));
  await page.goto(url, { waitUntil: 'load', timeout: Number(a.timeout || 45000) });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: a.ready ? Number(a.timeout || 45000) : 4000 }).catch(() => { if (a.ready) logs.push('[shot] window.__ready never became true'); });
  // a whole tour in one browser: the file exports async ({ page, shot, wait, log }) => { ... }
  if (a.steps) {
    const { default: tour } = await import(pathToFileURL(resolve(a.steps)).href);
    await tour({ page, arg: a.arg, wait: (ms) => page.waitForTimeout(ms), log: (...x) => console.log(...x), shot: async (name) => { await page.screenshot({ path: join(dirname(out), `${name}.png`) }); } });
    if (logs.length) console.log([...new Set(logs.filter((l) => !/vite|requestfailed|404/.test(l)))].slice(0, 20).join('\n'));
    throw new Done();
  }
  if (a.eval) { const r = await page.evaluate(a.eval); if (r !== undefined) console.log('eval ->', typeof r === 'string' ? r : JSON.stringify(r)); }
  const times = a.at ? String(a.at).split(',').map(Number) : [Number(a.wait ?? 800)];
  let last = 0;
  for (const [i, t] of times.entries()) {
    await page.waitForTimeout(Math.max(0, t - last)); last = t;
    const file = times.length > 1 ? out.replace(extname(out), `_${i}${extname(out)}`) : out;
    await page.screenshot({ path: file });
    console.log('saved', file);
  }
  if (logs.length) console.log(logs.slice(0, 40).join('\n'));
} catch (e) { if (!(e instanceof Done)) throw e; } finally {
  await browser?.close();
  unlock();
}
