#!/usr/bin/env node
// Two tabs of one browser play an online duel against each other, without the internet.
//   node tools/online.mjs [lag in ms]      messages through a BroadcastChannel, screenshots go to .work/net_*.png
//   node tools/online.mjs rtc              the real thing: PeerJS and WebRTC, with the broker of tools/broker.mjs
//   PICK_A=matsch node tools/online.mjs     the host has beaten Matsch and picks him, the guest has not unlocked him
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, rmdirSync } from 'node:fs';
const pickA = process.env.PICK_A ?? '', rtc = process.argv[2] === 'rtc', lag = rtc ? 0 : Number(process.argv[2] ?? 80), base = process.env.BASE ?? 'http://127.0.0.1:5299'; let lock = '';
while (!lock) { for (const l of ['.work/shot.lock0', '.work/shot.lock1']) { try { mkdirSync(l); lock = l; break; } catch { /* taken */ } } if (!lock) await new Promise((r) => setTimeout(r, 300)); }
const broker = rtc ? spawn('node', ['tools/broker.mjs', '9000'], { stdio: ['ignore', 'inherit', 'inherit'] }) : null;
process.on('exit', () => { broker?.kill(); try { rmdirSync(lock); } catch { /* gone */ } });
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
let A, B; const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } }), log = []; let bad = 0;
const check = (n, ok, x = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} ${x}`); };
try {
  [A, B] = await Promise.all([0, 1].map(async (i) => { const p = await ctx.newPage(); p.on('pageerror', (e) => log.push(`${'AB'[i]} ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(`${'AB'[i]} ${m.text()}`); }); await p.goto(`${base}/?go=online&${rtc ? 'broker=9000' : `net=tabs&lag=${lag}`}&lang=${i ? 'de' : 'en'}&wait=0${i ? '&scheme=modern' : ''}`); await p.waitForFunction(() => window.__ready === true, null, { timeout: 40000 }); return p; }));
  if (pickA) await A.evaluate((id) => { if (!save.beaten.includes(id)) save.beaten.push(id); }, pickA);
  await A.locator('.entry').first().click(); await A.waitForFunction(() => /^[A-Z]{4}$/.test(document.querySelector('.code')?.textContent ?? '')); const code = await A.locator('.code').textContent(); check('room opened', !!code, code);
  await B.locator('.entry').nth(1).click(); await B.waitForSelector('.codeb'); await B.keyboard.type(code, { delay: 40 });
  await Promise.all([A, B].map((p) => p.waitForSelector('.lobby', { timeout: 15000 }))); check('both in the lobby', true);
  await A.waitForTimeout(1500); await B.keyboard.press('KeyT', { delay: 60 }); await A.waitForTimeout(500); await A.screenshot({ path: '.work/net_lobby.png' });
  // the host chooses the weather (X), the guest sees it
  await A.keyboard.press('KeyX', { delay: 60 }); await A.keyboard.press('KeyX', { delay: 60 }); await A.waitForTimeout(600);
  const wx = await Promise.all([A, B].map((p) => p.evaluate(() => __room.wx))); check('the host chooses the weather', wx[0] === 2 && wx[1] === 2, wx.join(' / '));
  // the host picks a fighter of his own (left from the own snowman is the last of his list, the secret one)
  if (pickA) { await A.keyboard.press('KeyA', { delay: 60 }); await A.waitForTimeout(700); const seenPick = await Promise.all([A, B].map((p) => p.evaluate(() => __room.picks[0].who))); check(`both see the host's pick ${pickA}`, seenPick.every((x) => x === pickA), seenPick.join(' / ')); }
  // the last row is "ready": one step up from the first
  await Promise.all([A, B].map(async (p) => { await p.keyboard.press('KeyW', { delay: 60 }); await p.waitForTimeout(150); await p.evaluate(() => { auto.level = 0.8; }); await p.keyboard.press('KeyJ', { delay: 60 }); }));
  if (pickA) { await A.waitForTimeout(1500); const r = await Promise.all([A, B].map((p) => p.evaluate(() => __room.ready[__room.me]))); if (!r.every(Boolean)) { console.log('     not ready after one press:', r.join(' / '), JSON.stringify(await A.evaluate(() => ({ row: document.querySelector('.picker.p1 .prow.sel')?.textContent })))); for (const [k, p] of [A, B].entries()) if (!r[k]) { await p.keyboard.press('KeyJ', { delay: 60 }); await p.waitForTimeout(800); } console.log('     after a second press:', (await Promise.all([A, B].map((p) => p.evaluate(() => __room.ready[__room.me])))).join(' / ')); } }
  await Promise.all([A, B].map((p) => p.waitForFunction(() => app.mode?.w?.phase === 'fight', null, { timeout: 30000 }))); check('fight runs on both sides', true);
  const look = (p) => p.evaluate(() => ({ tags: [...document.querySelectorAll('.hud-tag')].map((e) => e.textContent).join(''), weather: app.mode.w.opts.weather ?? '-' }));
  if (pickA) { const names = await Promise.all([A, B].map((p) => p.evaluate(() => app.mode.w.defs[0].name))); check('both fight with the host\'s pick', names[0] === names[1], names.join(' / ')); }
  const seen = await Promise.all([A, B].map(look)); check('both see the control schemes of both', seen[0].tags === 'CM' && seen[1].tags === 'CM', `${seen[0].tags} / ${seen[1].tags}`); check('the weather of the host on both sides', seen[0].weather === 'foehn' && seen[1].weather === 'foehn', `${seen[0].weather} / ${seen[1].weather}`);
  await A.waitForTimeout(6000); await Promise.all([A.screenshot({ path: '.work/net_a.png' }), B.screenshot({ path: '.work/net_b.png' })]);
  const stat = (p) => p.evaluate(() => { const s = __room.session; return { cur: s.cur, rtt: Math.round(s.rtt), rollbacks: s.rollbacks, deepest: s.maxBack, stalls: s.stalls, ahead: +s.ahead.toFixed(2) }; });
  console.log('     A', JSON.stringify(await stat(A)), '\n     B', JSON.stringify(await stat(B)));
  await Promise.all([A, B].map((p) => p.waitForSelector('.duel-end', { timeout: 240000 }))); const end = await Promise.all([A, B].map((p) => p.evaluate(() => [...__room.wins].join(':')))); check('same score on both sides', end[0] === end[1], end.join(' / ')); await B.screenshot({ path: '.work/net_end.png' });
  // the match is on the shelf of both, and its replay plays back to the hashes both sides agreed on
  const rep = await Promise.all([A, B].map((p) => p.waitForTimeout(800).then(() => p.evaluate(async () => { const R = await import('/src/game/replay.ts'), s = R.shelf()[0]; if (!s) return 'no replay'; const r = await R.fromText(s.text); return `${r.rounds.length} rounds ${r.rounds.map((_, k) => (R.simulate(r, k).ok ? 'ok' : 'BAD')).join(',')} ${s.text.length} chars`; }))));
  check('both keep a replay that plays back', rep.every((x) => /rounds (ok,?)+ /.test(x)), rep.join(' / '));
  await Promise.all([A, B].map((p) => p.locator('.duel-end .btn').first().click())); await Promise.all([A, B].map((p) => p.waitForFunction(() => __room.wins.join() === '0,0' && app.mode?.w?.phase === 'fight', null, { timeout: 30000 }))); check('rematch', true);
  await B.close(); await A.waitForSelector('.dialog', { timeout: 30000 }); check('the one who stays is told', true, await A.locator('.dialog h2').textContent());
} catch (e) { bad++; console.log('FAIL', e.message.split('\n')[0]); for (const [n, p] of [['a', A], ['b', B]]) { try { await p?.screenshot({ path: `.work/net_fail_${n}.png` }); console.log(`     ${n.toUpperCase()}`, await p?.evaluate(() => JSON.stringify({ where: __room.where, ready: __room.ready, picks: __room.picks.map((x) => x.who), top: [...document.querySelectorAll('.scr')].map((x) => x.className).join(' > ') }))); } catch { /* closed */ } } } finally { if (log.length) console.log([...new Set(log)].slice(0, 12).join('\n')); await browser.close(); }
process.exit(bad ? 1 : 0);
