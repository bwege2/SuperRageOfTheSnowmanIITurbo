#!/usr/bin/env node
// Frame times of a computer fight: node tools/perf.mjs [width] [height] [query]
//   BASE=http://127.0.0.1:5300 for another server; query as for dev/fight.html, e.g. 'stage=glacier&q=low&wx=forecast&thaw=0.6&a=kit:bernd&b=kit:karen'; SECONDS=9 by default
// The pictures are not limited to 60 per second, so the median says how much a frame costs; gpuMs is the time of the graphics
// card per picture (timer queries), cpuMs that of the processor for the step of the fight and handing the picture over.
// Without the limit the graphics card builds a queue now and then, so p99 and worst also show waiting that a player never sees.
// CAP=1 keeps the limit of 60 pictures per second, as at home: then gpuMs and cpuMs are the cost of one picture without any queue.
import { chromium } from 'playwright-core';
import { mkdirSync, rmdirSync } from 'node:fs';
const W = Number(process.argv[2] ?? 1280), H = Number(process.argv[3] ?? 720), q = process.argv[4] ?? 'a=armR:bat,back:tesla,base:wheels&b=armR:tree,head:chili,back:sack,base:tracks&seed=4'; let lock = '';
while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } });
const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', ...(process.env.CAP ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] });
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`${process.env.BASE ?? 'http://127.0.0.1:5299'}/dev/fight.html?${q}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
const r = await p.evaluate(async (secs) => {
  const gl = document.querySelector('canvas').getContext('webgl2'), info = gl.getExtension('WEBGL_debug_renderer_info'), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const t = [], gpu = [], cpu = [], open = [], calls = [], tris = []; let last = performance.now(); const end = last + secs * 1000;
  // time of the graphics card for every picture (a timer around the whole pipeline), time of the processor for step and drawing
  const P = app.pipeline, render = P.render.bind(P), run = __run, frame = run.frame.bind(run);
  if (ext) P.render = (...a) => { if (open.length > 8) return render(...a); const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); render(...a); gl.endQuery(ext.TIME_ELAPSED_EXT); open.push(q); };
  run.frame = (d) => { const a = performance.now(); frame(d); cpu.push(performance.now() - a); };
  const poll = () => { while (open.length && gl.getQueryParameter(open[0], gl.QUERY_RESULT_AVAILABLE)) { const v = gl.getQueryParameter(open[0], gl.QUERY_RESULT); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu.push(v / 1e6); gl.deleteQuery(open.shift()); } };
  await new Promise((done) => { const f = (n) => { t.push(n - last); last = n; const i = __info(); calls.push(i.calls); tris.push(i.tris); if (ext) poll(); if (n < end) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  for (const l of [t, calls, tris, gpu, cpu]) l.sort((a, b) => a - b);
  const at = (l, k) => (l.length ? +l[Math.min(l.length - 1, Math.floor(l.length * k))].toFixed(2) : -1), mem = __gl.info.memory;
  return { gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '?', frames: t.length, median: at(t, 0.5), p95: at(t, 0.95), p99: at(t, 0.99), worst: +t[t.length - 1].toFixed(1), gpuMs: at(gpu, 0.5), gpu95: at(gpu, 0.95), cpuMs: at(cpu, 0.5), cpu95: at(cpu, 0.95), cpu99: at(cpu, 0.99), calls: calls[calls.length >> 1], callsMax: calls[calls.length - 1], tris: tris[tris.length >> 1], geos: mem.geometries, texs: mem.textures, progs: __gl.info.programs.length, heapMB: +(performance.memory?.usedJSHeapSize / 1e6).toFixed(1) };
}, Number(process.env.SECONDS ?? 9));
console.log(JSON.stringify(r)); await b.close(); process.exit(0);
