#!/usr/bin/env node
// Frame times of a computer fight: node tools/perf.mjs [width] [height] [query]
import { chromium } from 'playwright-core';
import { mkdirSync, rmdirSync } from 'node:fs';
const W = Number(process.argv[2] ?? 1280), H = Number(process.argv[3] ?? 720), q = process.argv[4] ?? 'a=armR:bat,back:tesla,base:wheels&b=armR:tree,head:chili,back:sack,base:tracks&seed=4'; let lock = '';
while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } });
const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://127.0.0.1:5299/dev/fight.html?${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const r = await p.evaluate(async () => {
  const gl = document.querySelector('canvas').getContext('webgl2'), info = gl.getExtension('WEBGL_debug_renderer_info'), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const t = [], gpu = [], open = []; let last = performance.now(); const end = last + 9000;
  await new Promise((done) => { const f = (n) => { t.push(n - last); last = n; if (ext) { for (let i = open.length - 1; i >= 0; i--) if (gl.getQueryParameter(open[i], gl.QUERY_RESULT_AVAILABLE)) { gpu.push(gl.getQueryParameter(open[i], gl.QUERY_RESULT) / 1e6); gl.deleteQuery(open[i]); open.splice(i, 1); } } if (n < end) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  t.sort((a, b) => a - b); const at = (k) => +t[Math.floor(t.length * k)].toFixed(1), i = __info();
  return { gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?', frames: t.length, median: at(0.5), p90: at(0.9), p99: at(0.99), worst: at(0.999), cpuMs: +i.cpu.toFixed(2), calls: i.calls, tris: i.tris };
});
console.log(JSON.stringify(r)); await b.close(); process.exit(0);
