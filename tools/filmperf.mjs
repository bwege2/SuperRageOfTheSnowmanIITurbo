#!/usr/bin/env node
// Does the picture stutter when a finishing film starts or ends? Longest frames around each of the ten films.
// Run it alone, anything else on the computer spoils the numbers:   node tools/filmperf.mjs [weapon,weapon] [--why]
// --cold forgets all translated shaders before every film, like on the computer of somebody who plays for the first time
// --why lists every frame above 50 ms with the tick of the film and what the graphics driver had to do in it
import { chromium } from 'playwright-core'; import { mkdirSync, rmdirSync } from 'node:fs';
const why = process.argv.includes('--why'), list = (process.argv.slice(2).find((x) => !x.startsWith('--')) ?? 'twig,bat,chainsaw,sword,pan,fish,cane,tree,glove,chicken').split(','); let lock = '';
while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } });
const cold = process.argv.includes('--cold'), launch = () => chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, env: cold ? { ...process.env, MESA_SHADER_CACHE_DISABLE: 'true', __GL_SHADER_DISK_CACHE: '0' } : process.env, args: [...(cold ? ['--disable-gpu-shader-disk-cache'] : []), '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] /* 60 pictures per second as at home: without the limit the graphics card gets a queue, and waiting for it looks like stutter */ });
let b = await launch();
try {
  for (const weapon of list) {
    if (cold && weapon !== list[0]) { await b.close(); b = await launch(); }
    const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
    if (why) await p.addInitScript(() => {
      const G = globalThis.__gl0 = { log: {}, reset() { const l = this.log; this.log = {}; return l; } }, P = WebGL2RenderingContext.prototype;
      const size = (a) => { for (const x of a) { if (x?.byteLength !== undefined) return x.byteLength; if (x?.width) return x.width * x.height * 4; } return 0; };
      for (const k of ['linkProgram', 'compileShader', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'getUniformLocation', 'getActiveUniform', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'bufferData', 'bufferSubData', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'readPixels', 'clientWaitSync', 'checkFramebufferStatus']) {
        const o = P[k]; P[k] = function (...a) { const t = performance.now(), r = o.apply(this, a), d = performance.now() - t, e = G.log[k] ??= [0, 0, 0]; e[0]++; e[1] += d; e[2] += size(a); return r; };
      }
    });
    await p.goto(`${process.env.BASE ?? 'http://127.0.0.1:5299'}/dev/fight.html?a=armR:${weapon},armL:pan&b=base:wheels&rage=3000&sa=90:RG&sb=0:LA*0&stage=yard&dist=1.2`); await p.waitForFunction(() => globalThis.__ready === true, null, { timeout: 120000 });
    const r = await p.evaluate(() => new Promise((done) => {
      const w = globalThis.__world, seen = { before: [], flash: [], start: [], film: [], end: [] }; let last = performance.now(), phase = 'before', n = 0, late = 0; const t0 = last;
      const known = new Set((globalThis.__gl?.info.programs ?? []).map((q) => q.id)), fresh = () => {
        const out = []; for (const q of globalThis.__gl?.info.programs ?? []) if (!known.has(q.id)) {
          known.add(q.id); const users = new Set(); globalThis.__scene.traverse((o) => { for (const m of [o.material].flat()) if (m && globalThis.__gl.properties.get(m).currentProgram === q) { const path = []; for (let x = o; x && path.length < 4; x = x.parent) path.push(x.name || x.type); users.add(`${m.name || m.type} on ${path.join(' < ')}`); } });
          out.push(`${q.name || q.type}${q.cacheKey ? ` [${q.cacheKey.length}]` : ''}: ${[...users].slice(0, 2).join(' + ') || 'not in the scene (picture pass or gone)'}`);
        } return out; };
      const slow = [], run = globalThis.__run, frame = run.frame.bind(run); let cpu = 0; run.frame = (d) => { const t = performance.now(); frame(d); cpu = performance.now() - t; };
      const f = (now) => {
        const ms = now - last; last = now; seen[phase].push(ms);
        const gl = globalThis.__gl0?.reset(); const now0 = gl ? fresh() : []; if (gl && (ms > 40 || now0.length) && phase !== 'before') slow.push(`${phase} tick ${w.cine?.t ?? '-'}: ${ms.toFixed(0)} ms, script ${cpu.toFixed(0)} | ${Object.entries(gl).filter(([, v]) => v[1] > 1.5).sort((x, y) => y[1][1] - x[1][1]).map(([k, v]) => `${k} x${v[0]} ${v[1].toFixed(0)} ms${v[2] > 1e5 ? ` ${(v[2] / 1e6).toFixed(1)} MB` : ''}`).join(', ')}${now0.length ? `\n        NEW ${now0.join('\n        NEW ')}` : ''}`);
        if (phase === 'before' && w.freeze > 0) phase = 'flash'; else if ((phase === 'before' || phase === 'flash') && w.cine) { phase = 'start'; n = 0; } else if (phase === 'start' && ++n > 12) phase = 'film'; else if ((phase === 'film' || phase === 'start') && !w.cine) { phase = 'end'; n = 0; } else if (phase === 'end' && ++late > 90) return finish();
        if (now - t0 > 40000) return finish(); requestAnimationFrame(f);
      };
      const finish = () => done(globalThis.__gl0 ? slow : Object.fromEntries(Object.entries(seen).map(([k, v]) => { const s = [...v].sort((x, y) => y - x), at = s.length ? v.indexOf(s[0]) : -1; return [k, s.length ? `${s[0].toFixed(0)} ms (frame ${at} of ${v.length}), 2nd ${(s[1] ?? 0).toFixed(0)}, median ${s[Math.floor(s.length / 2)].toFixed(1)}` : 'never']; })));
      requestAnimationFrame(f);
    }));
    console.log(weapon.padEnd(9), why ? `\n   ${r.join('\n   ')}` : JSON.stringify(r)); await p.close();
  }
} finally { await b.close(); }
process.exit(0);
