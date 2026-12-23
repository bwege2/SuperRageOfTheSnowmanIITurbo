#!/usr/bin/env node
// Where does the picture stop? Plays the real game for a while and lists every long frame with its cause.
// All translated shaders are forgotten at the start, like on the computer of somebody who plays for the first time.
// Run it alone, anything else on the computer spoils the numbers:
//   node tools/stutter.mjs ["go=arena&auto=1&diff=1"] [seconds] [--warm] [--ms 40] [--size 1280x720] [--slow 4]      BASE=http://127.0.0.1:5300 for the fixed build
//   --page dev/fight.html runs the query on the test page instead of the game (scripted inputs: sa=30:D+SP;150:R+RG ...)
// --slow 4 pretends that the processor is four times slower (only after loading; the graphics card stays as it is)
// --soft draws without the graphics card, that is a very weak one: take a small --size with it
import { chromium } from 'playwright-core'; import { mkdirSync, rmdirSync } from 'node:fs';
// one of the two browser places of tools/shot.mjs
let lock = ''; while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const opt = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; }, free = process.argv.slice(2).filter((x, i, l) => !x.startsWith('--') && !['--ms', '--size', '--slow', '--page'].includes(l[i - 1]));
const query = free[0] ?? 'go=arena&auto=1&diff=1', seconds = Number(free[1] ?? 60), warm = process.argv.includes('--warm'), limit = Number(opt('--ms', 40)), [width, height] = opt('--size', '1280x720').split('x').map(Number);
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium-browser', headless: true, env: warm ? process.env : { ...process.env, MESA_SHADER_CACHE_DISABLE: 'true', __GL_SHADER_DISK_CACHE: '0' },
  args: [...(process.argv.includes('--soft') ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=gl-egl']), '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(warm ? [] : ['--disable-gpu-shader-disk-cache'])],
});
const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript((limit) => {
  const gl = { log: {} }, P = WebGL2RenderingContext.prototype, out = globalThis.__stutter = { slow: [], frames: 0, sum: 0, cats: {} };
  const size = (a) => { for (const x of a) { if (x?.byteLength !== undefined) return x.byteLength; if (x?.width) return x.width * x.height * 4; } return 0; };
  for (const k of ['linkProgram', 'compileShader', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'getUniformLocation', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'bufferData', 'bufferSubData', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'readPixels', 'clientWaitSync', 'checkFramebufferStatus']) {
    const o = P[k]; P[k] = function (...a) { const t = performance.now(), r = o.apply(this, a), d = performance.now() - t, e = gl.log[k] ??= [0, 0, 0]; e[0]++; e[1] += d; e[2] += size(a); return r; };
  }
  // everything that runs between two pictures counts as script, also what is not called by the animation frame
  let script = 0; const raf = globalThis.requestAnimationFrame.bind(globalThis); globalThis.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); try { f(t); } finally { script += performance.now() - a; } });
  const known = new Set(); let long = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) long = Math.max(long, e.duration); }).observe({ entryTypes: ['longtask'] }); } catch { /* not there */ }
  let last = 0; const t0 = performance.now();
  const step = (now) => {
    const a = globalThis.app, ms = now - last; last = now; const log = gl.log, s = script; gl.log = {}; script = 0; const m = a?.mode, w = m?.w, r = a?.pipeline?.renderer, fresh = [];
    // a new shader program: who uses it (the first object in the scene of the mode that draws with it)
    const who = (q) => { const sc = m?.scene?.scene; let u = ''; sc?.traverse?.((o) => { if (u) return; for (const x of [o.material].flat()) if (x && r.properties.get(x).currentProgram === q) { const path = []; for (let y = o; y && path.length < 3; y = y.parent) path.push(y.name || y.type); u = ` (${x.name || x.type} on ${path.join(' < ')})`; } }); return u; };
    for (const q of r?.info.programs ?? []) if (!known.has(q.id)) { known.add(q.id); fresh.push((q.name || q.type) + (a?.busy ? '' : who(q))); }
    const place = `${w ? `${w.phase}${w.cine ? ` film ${w.cine.id} tick ${w.cine.t}` : ''} frame ${w.frame}` : m?.constructor?.name ?? 'no mode'}${a?.busy ? ' (curtain)' : ''}`;
    if (globalThis.__ready) { out.frames++; out.sum += ms; if (ms > limit) { const k = a?.busy ? 'behind the curtain' : w ? w.phase : 'menus'; const c = out.cats[k] ??= [0, 0]; c[0]++; c[1] = Math.max(c[1], Math.round(ms)); } }
    if (globalThis.__ready && (ms > limit || (fresh.length && !a?.busy)) && out.slow.length < 400) out.slow.push(`${((now - t0) / 1000).toFixed(1).padStart(6)} s ${ms.toFixed(0).padStart(4)} ms, script ${s.toFixed(0).padStart(3)}, long task ${long.toFixed(0)} | ${place} | ${Object.entries(log).filter(([, v]) => v[1] > 1.5).sort((x, y) => y[1][1] - x[1][1]).slice(0, 4).map(([k, v]) => `${k} x${v[0]} ${v[1].toFixed(0)} ms${v[2] > 1e5 ? ` ${(v[2] / 1e6).toFixed(1)} MB` : ''}`).join(', ')}${fresh.length ? ` | NEW ${fresh.length}: ${[...new Set(fresh)].slice(0, 6).join(', ')}` : ''}`);
    long = 0; raf(step);
  };
  raf(step);
}, limit);
await p.goto(`${process.env.BASE ?? 'http://127.0.0.1:5299'}/${opt('--page', '')}?${query}`); await p.waitForFunction(() => globalThis.__ready === true, null, { timeout: 60000 });
const slow = Number(opt('--slow', 1)); if (slow > 1) { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
// how the time of the fight runs against the clock: 1 = full speed
const pace = []; for (let i = 0; i < seconds; i++) { const q = () => p.evaluate(() => [performance.now(), globalThis.app?.mode?.w?.frame ?? -1, globalThis.app?.mode?.w?.phase ?? '', globalThis.app?.pipeline?.resScale ?? 1, globalThis.app?.pipeline?.quality ?? '']); pace.push(await q()); await p.waitForTimeout(1000); }
const r = await p.evaluate(() => globalThis.__stutter); console.log(r.slow.join("\n"));
let game = 0, real = 0; for (let i = 1; i < pace.length; i++) { const [a, b2] = [pace[i - 1], pace[i]]; if (a[2] === 'fight' && b2[2] === 'fight' && b2[1] > a[1]) { game += (b2[1] - a[1]) / 60; real += (b2[0] - a[0]) / 1000; } }
console.log(`speed of the fight ${(game / real).toFixed(2)} (1 = full; hit-stop does not count as slow), picture scale over time ${pace.filter((x, i, l) => !i || x[3] !== l[i - 1][3]).map((x, i) => (i ? `${x[3]} (${((x[0] - pace[0][0]) / 1000).toFixed(0)} s)` : x[3])).join(' → ')} ${pace.at(-1)[4]}`); console.log(`\n${r.frames} frames, ${(1000 / (r.sum / r.frames)).toFixed(1)} per second; longer than ${limit} ms:`, JSON.stringify(r.cats)); await b.close(); process.exit(0);
