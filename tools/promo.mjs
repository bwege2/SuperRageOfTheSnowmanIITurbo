#!/usr/bin/env node
// Renders the promotional films picture by picture (1920x1080, 60 per second), needs the dev server:
//   node tools/promo.mjs pylon|rage|arcade|arcade30|sequel|sequel30 --stills 1.5,3,7.2 [--cols 4]     a contact sheet with these seconds: .work/promo/<film>.png
//   node tools/promo.mjs pylon|rage|arcade|arcade30|sequel|sequel30 --shots                           one picture from the middle of every shot (both print the frames of the cuts)
//   node tools/promo.mjs pylon|rage|arcade|arcade30|sequel|sequel30                                   the whole film without sound (.work/promo/<film>.mkv) and its list of sounds
//   --query 'bpm=150&offset=0.42'                                                                    more for the address of the film page
// Two browsers share the work, never more.
import { chromium } from 'playwright-core'; import { spawn, execFileSync } from 'node:child_process'; import { writeFileSync, mkdirSync } from 'node:fs'; import { once } from 'node:events';
const film = process.argv[2] ?? 'pylon', opt = (k) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? null : process.argv[i + 1] ?? ''; }, dir = '.work/promo'; mkdirSync(dir, { recursive: true });
const still = opt('stills') !== null || process.argv.includes('--shots'), [W, H] = still ? [960, 540] : [1920, 1080];
const launch = async () => { const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--hide-scrollbars'] }); const p = await b.newPage({ viewport: { width: W, height: H } }); let fail; const broken = new Promise((_, no) => { fail = no; }); broken.catch(() => {}); p.on('pageerror', (e) => { console.log('ERR', e.message); fail(e); }); p.on('console', (m) => { if (m.text().startsWith('shot ')) console.log(m.text()); }); await p.goto(`http://127.0.0.1:5299/dev/promo.html?film=${film}${opt('query') ? `&${opt('query')}` : ''}`); await Promise.race([p.waitForFunction(() => globalThis.__ready === true, null, { timeout: 90000 }), broken]); return [b, p]; };
const info = async (p) => p.evaluate(() => globalThis.__film);
const both = async (job) => { const r = await Promise.allSettled([0, 1].map(async (i) => { const [b, p] = await launch(); try { return await job(p, i); } finally { await b.close(); } })); const bad = r.find((x) => x.status === 'rejected'); if (bad) throw bad.reason; return r.map((x) => x.value); };
const t0 = Date.now();
if (still) {
  const pics = [];
  await both(async (p, i) => {
    const { cuts, frames } = await info(p); if (i === 0) console.log(`cuts ${cuts.join(',')} end ${frames}`); const at = opt('stills') ? opt('stills').split(',').map((x) => Math.round(Number(x) * 60)) : cuts.map((c, k) => Math.floor((c + (cuts[k + 1] ?? frames)) / 2));
    const mine = at.map((f, k) => [f, k]).filter(([, k]) => k % 2 === i);
    for (const [f, k] of mine) { await p.evaluate((n) => globalThis.__seek(n, true), f); pics[k] = { f, b: (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64') }; }
  });
  const [b, p] = await (async () => { const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true }); return [b, await b.newPage()]; })(); const cols = Number(opt('cols') ?? 4), cw = Number(opt('cell') ?? 480);
  await p.setViewportSize({ width: cols * cw, height: Math.ceil(pics.length / cols) * Math.round(cw * 9 / 16) });
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${cw}px);background:#000">${pics.map((x) => `<div style="position:relative;height:${Math.round(cw * 9 / 16)}px"><img style="width:100%" src="data:image/jpeg;base64,${x.b}"><b style="position:absolute;left:4px;top:2px;font:bold 15px sans-serif;color:#ff0;text-shadow:0 0 3px #000">${(x.f / 60).toFixed(2)}</b></div>`).join('')}`);
  await p.waitForFunction(() => [...document.images].every((x) => x.complete)); await p.screenshot({ path: `${dir}/${film}.png` }); await b.close();
} else {
  const parts = await both(async (p, i) => {
    const { cuts, frames } = await info(p), mid = cuts.reduce((a, c) => (Math.abs(c - frames / 2) < Math.abs(a - frames / 2) ? c : a), 0), [from, to] = i ? [mid, frames] : [0, mid], out = `${dir}/${film}${i}.mkv`;
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-c', 'copy', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = from; f < to; f++) { await p.evaluate((n) => globalThis.__seek(n), f); const b = await p.screenshot({ type: 'jpeg', quality: 96 }); if (!ff.stdin.write(b)) await once(ff.stdin, 'drain'); if ((f - from) % 300 === 0) console.log(`part ${i}: ${f - from} of ${to - from}, ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
    ff.stdin.end(); await once(ff, 'close'); return p.evaluate(() => globalThis.__log);
  });
  writeFileSync(`${dir}/${film}.sounds.json`, JSON.stringify(parts.flat())); writeFileSync(`${dir}/${film}.txt`, `file '${film}0.mkv'\nfile '${film}1.mkv'\n`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${dir}/${film}.txt`, '-c', 'copy', `${dir}/${film}.mkv`]);
}
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
