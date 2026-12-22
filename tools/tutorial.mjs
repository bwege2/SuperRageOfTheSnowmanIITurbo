#!/usr/bin/env node
// Plays the tutorial with real key presses and checks that every step can be finished.  node tools/tutorial.mjs [en|de]
import { chromium } from 'playwright-core';
import { mkdirSync, rmdirSync } from 'node:fs';
let lock = ''; while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } });
const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), log = []; let bad = 0;
p.on('pageerror', (e) => log.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') log.push(m.text()); });
const K = p.keyboard, tap = async (...k) => { for (const x of k) await K.down(x); await p.waitForTimeout(55); for (const x of k.reverse()) await K.up(x); };
const info = () => p.evaluate(() => { const w = app.mode?.w; if (!w) return null; const a = w.f[0], o = w.f[1]; return { step: document.querySelector('.tut-t small')?.textContent ?? '', ok: !!document.querySelector('.tut.ok'), d: Math.abs(a.x - o.x), dir: o.x > a.x ? 1 : -1, s: a.state, os: o.state, omt: o.mt, pile: w.piles.map((x) => x.x - a.x), phase: w.phase, rage: a.rage, hp: o.hp }; });
const fwd = (i) => (i.dir > 0 ? 'KeyD' : 'KeyA'), back = (i) => (i.dir > 0 ? 'KeyA' : 'KeyD');
const near = async (want) => { let i = await info(); for (let n = 0; n < 60 && i.d > want; n++) { await K.down(fwd(i)); await p.waitForTimeout(60); await K.up(fwd(i)); i = await info(); } return i; };
const DO = [
  async () => { await near(1.1); }, async () => { await near(1.05); await tap('KeyJ'); }, async () => { await near(1.1); await tap('KeyK'); await p.waitForTimeout(500); },
  async () => { await near(0.95); await tap('KeyJ'); await p.waitForTimeout(130); await tap('KeyJ'); await p.waitForTimeout(150); await tap('KeyL'); await p.waitForTimeout(170); await tap('KeyK'); await p.waitForTimeout(700); },
  async (n) => { const i = await near(1.2); if (n % 2) { await K.down(fwd(i)); await tap('KeyI'); await K.up(fwd(i)); } else await tap('KeyI'); await p.waitForTimeout(900); },
  async () => { const i = await info(), x = i.pile.sort((a, c) => Math.abs(a) - Math.abs(c))[0] ?? 1, k = x > 0 ? 'KeyD' : 'KeyA'; await K.down(k); await tap('Space'); await p.waitForTimeout(200); await K.up(k); },
  async () => { const i = await info(); await K.down(back(i)); await p.waitForTimeout(900); await K.up(back(i)); }, async () => { await near(0.9); await tap('KeyU'); await p.waitForTimeout(700); },
  async () => { const i = await near(1.3); for (let n = 0; n < 90; n++) { const j = await info(); if (j.os === 'attack' && j.omt < 5) { await tap('KeyO'); break; } await p.waitForTimeout(16); } await p.waitForTimeout(700); void i; },
  async () => { await near(1.3); await K.down('ShiftLeft'); await p.waitForTimeout(1500); await K.up('ShiftLeft'); await p.waitForTimeout(200); }, async () => { await near(0.95); await tap('KeyP'); await p.waitForTimeout(1500); },
];
try {
  await p.goto(`http://127.0.0.1:5299/?go=tutorial&lang=${process.argv[2] ?? 'de'}&wait=0`); await p.waitForFunction(() => window.__ready === true && document.querySelector('.tut-t small'), null, { timeout: 40000 });
  for (let n = 0; n < DO.length; n++) {
    const t0 = Date.now(); let tries = 0, done = false;
    while (Date.now() - t0 < 45000) { const i = await info(); if (!i || i.phase === 'over' || i.hp <= 0) { done = true; break; } const at = parseInt(i.step) - 1; if (at > n || (at === n && i.ok)) { done = true; break; } if (at === n) { if (tries === 0) { await p.waitForTimeout(450); if ([0, 4, 8, 10].includes(n)) await p.screenshot({ path: `.work/tut_${n}.png` }); } await DO[n](tries++); } else await p.waitForTimeout(80); }
    if (!done) bad++; console.log(`${done ? 'ok  ' : 'FAIL'} step ${n + 1} after ${((Date.now() - t0) / 1000).toFixed(1)} s, ${tries} tries`); if (!done) { await p.screenshot({ path: '.work/tut_fail.png' }); console.log(JSON.stringify(await info())); break; }
  }
  if (!bad) { await p.waitForSelector('.scr.main', { timeout: 30000 }); await p.waitForTimeout(900); await p.screenshot({ path: '.work/tut_menu.png' }); console.log('ok   ends in the main menu, tutorial saved:', await p.evaluate(() => save.tutorial)); }
} catch (e) { bad++; console.log('FAIL', e.message.split('\n')[0]); } finally { if (log.length) console.log([...new Set(log)].slice(0, 8).join('\n')); await b.close(); }
process.exit(bad ? 1 : 0);
