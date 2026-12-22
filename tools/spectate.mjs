#!/usr/bin/env node
// Spectators of an online duel: A hosts, B plays, C watches from the start, D comes late (tabs of one browser, no network).
//   node tools/spectate.mjs        screenshots go to .work/sp_*.png; BASE=http://127.0.0.1:5399 for another dev server
import { chromium } from 'playwright-core';
import { mkdirSync, rmdirSync } from 'node:fs';
const base = process.env.BASE ?? 'http://127.0.0.1:5299', lag = 60; let lock = '';
while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
process.on('exit', () => { try { rmdirSync(lock); } catch { /* gone */ } });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } }), log = []; let bad = 0;
const check = (n, ok, x = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} ${x}`); };
try {
  const [A, B, C] = await Promise.all([0, 1, 2].map(async (i) => { const p = await ctx.newPage(); p.on('pageerror', (e) => log.push(`${'ABC'[i]} ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`${'ABC'[i]} ${m.text()}`); }); await p.goto(`${base}/?go=online&net=tabs&lag=${lag}&lang=${i === 2 ? 'de' : 'en'}&wait=0`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }); return p; }));
  await A.locator('.entry').first().click(); await A.waitForFunction(() => /^[A-Z]{4}$/.test(document.querySelector('.code')?.textContent ?? '')); const code = await A.locator('.code').textContent(); check('room opened', !!code, code);
  await B.locator('.entry').nth(1).click(); await B.waitForSelector('.codeb'); await B.keyboard.type(code, { delay: 40 });
  await Promise.all([A, B].map((p) => p.waitForSelector('.lobby', { timeout: 15000 }))); check('both in the lobby', true);
  await C.locator('.entry').nth(3).click(); await C.waitForSelector('.codeb'); await C.keyboard.type(code, { delay: 40 });
  await C.waitForSelector('.wt-wait', { timeout: 15000 }); await C.waitForTimeout(1200); await C.screenshot({ path: '.work/sp_wait.png' }); check('the spectator waits in the room', true, await C.locator('.wt-wait p').first().textContent());
  await Promise.all([A, B].map(async (p) => { await p.keyboard.press('KeyW', { delay: 60 }); await p.waitForTimeout(150); await p.evaluate(() => { auto.level = 0.8; }); await p.keyboard.press('KeyJ', { delay: 60 }); }));
  await Promise.all([A, B, C].map((p) => p.waitForFunction(() => app.mode?.w?.phase === 'fight', null, { timeout: 40000 }))); check('the spectator sees the fight', true);
  await A.waitForTimeout(5000);
  const fr = await Promise.all([A, C].map((p) => p.evaluate(() => app.mode.w.frame))); check('the spectator is a little behind', fr[1] < fr[0] && fr[0] - fr[1] < 200, `A ${fr[0]}, C ${fr[1]}`);
  await C.screenshot({ path: '.work/sp_live.png' }); await A.screenshot({ path: '.work/sp_a.png' });
  // a late spectator jumps into the middle of the round
  const D = await ctx.newPage(); D.on('pageerror', (e) => log.push(`D ${e.message}`)); await D.goto(`${base}/?go=online&net=tabs&lag=${lag}&lang=en&wait=0`); await D.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await D.locator('.entry').nth(3).click(); await D.waitForSelector('.codeb'); await D.keyboard.type(code, { delay: 40 });
  await D.waitForFunction(() => app.mode?.o?.watch && app.mode.w.frame > 100, null, { timeout: 40000 }); await D.waitForTimeout(1500);
  const fd = await Promise.all([A, D].map((p) => p.evaluate(() => app.mode.w.frame))); check('a late spectator catches up', fd[0] - fd[1] < 200 && fd[1] > 600, `A ${fd[0]}, D ${fd[1]}`);
  await D.screenshot({ path: '.work/sp_late.png' }); await D.close();
  // the same round everywhere: the world of the spectators at the end of round 1 against the host's
  const endOf = (p) => p.waitForFunction(() => app.mode?.w?.phase === 'ko' || app.mode?.w?.phase === 'over', null, { timeout: 400000 }).then(() => p.evaluate(() => { const w = app.mode.w; return `${w.winner} ${Math.round(w.f[0].hp)} ${Math.round(w.f[1].hp)}`; }));
  const ends = await Promise.all([A, C].map(endOf)); check('the spectator saw the same round', ends[0] === ends[1], ends.join(' / '));
  await C.waitForFunction(() => app.mode?.w?.phase === 'fight' && app.mode.w.frame > 200, null, { timeout: 60000 }); check('and the next round', true);
} catch (e) { bad++; console.log('FAIL', e.message.split('\n')[0]); } finally { if (log.length) console.log([...new Set(log)].slice(0, 14).join('\n')); await browser.close(); }
process.exit(bad ? 1 : 0);
