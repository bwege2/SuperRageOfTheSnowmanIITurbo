// Online duel between two different browsers, the real thing with PeerJS and WebRTC, but without the internet:
//   node tools/firefox.mjs --steps tools/online-mixed.mjs --size 800x450
// First Chromium opens the room and Firefox joins, a whole duel; then the other way round until the fight runs.
// BASE=http://127.0.0.1:5300 uses another server, REMATCH=3 plays that many rematches,
// ONLY=firefox leaves out the first half.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

export default async ({ go, run, until, shot, key, wait, log }) => {
  const PORT = 9001, broker = spawn('node', ['tools/broker.mjs', String(PORT)], { stdio: 'ignore' }), errors = []; let bad = 0; process.on('exit', () => broker.kill());
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const page = await (await browser.newContext({ viewport: { width: 800, height: 450 } })).newPage(); page.on('pageerror', (e) => errors.push(`chromium: ${e.message}`));
  const check = (n, ok, x = '') => { if (!ok) bad++; log(`${ok ? 'ok  ' : 'FAIL'} ${n} ${x}`); if (!ok) throw new Error(`stopped at: ${n}`); };
  const C = {
    name: 'Chromium', open: (u) => page.goto(u, { waitUntil: 'load' }), run: (e) => page.evaluate(e), key: (k) => page.keyboard.press(`Key${k.toUpperCase()}`, { delay: 60 }), shot: (n) => page.screenshot({ path: `.work/${n}.png` }),
    until: (e, ms) => page.waitForFunction(e, null, { timeout: ms }).then(() => true, () => false),
  }, F = { name: 'Firefox', open: go, run, key, until, shot };
  const click = (b, sel, i = 0) => b.run(`(document.querySelectorAll('${sel}')[${i}].click(), 1)`), both = (f) => Promise.all([f(C), f(F)]).then((r) => r.every((x) => x !== false));
  const duel = async (host, guest, whole) => {
    log(`--- ${host.name} opens the room, ${guest.name} joins`);
    await both((b) => b.open(`${process.env.BASE ?? 'http://127.0.0.1:5299'}/?go=online&broker=${PORT}&lang=${b === host ? 'en' : 'de'}&wait=0`)); check('both pages ready', await both((b) => b.until('window.__ready === true', 60000)));
    await click(host, '.entry'); check('room opened', await host.until("/^[A-Z]{4}$/.test(document.querySelector('.code')?.textContent ?? '')", 20000)); const code = await host.run("document.querySelector('.code').textContent");
    await click(guest, '.entry', 1); await guest.until("document.querySelector('.codeb')", 10000); for (const c of code) { await guest.key(c.toLowerCase()); await wait(60); }
    check('both in the lobby', await both((b) => b.until("document.querySelector('.lobby')", 25000)), code); await wait(1200);
    // the last row is "ready": one step up from the first; from here the computer plays for both, one of them badly, so that it does not take long
    await both(async (b) => { await b.key('w'); await wait(200); await b.run(`(auto.level = ${b === host ? 0.95 : 0.35}, 1)`); await b.key('j'); });
    check('fight runs on both sides', await both((b) => b.until("app.mode?.w?.phase === 'fight'", 45000))); await wait(6000); await both((b) => b.shot(`mixed_${b.name.toLowerCase()}`));
    for (const b of [host, guest]) log(`     ${b.name.padEnd(8)}`, JSON.stringify(await b.run('(() => { const s = __room.session; return { tick: s.cur, rtt: Math.round(s.rtt), rollbacks: s.rollbacks, deepest: s.maxBack, stalls: s.stalls, ahead: +s.ahead.toFixed(2), desync: s.desync ?? 0 }; })()')));
    if (!whole) return;
    const where = async () => { for (const b of [host, guest]) log(`     ${b.name.padEnd(8)}`, await b.run("(() => { const r = __room, w = app.mode?.w; return [r.where, 'match ' + r.match, 'wins ' + r.wins.join(':'), w ? w.phase + ' tick ' + w.frame + ' clock ' + Math.round(w.time / 60) : 'no fight', 'stalls ' + r.session?.stalls, app.busy ? 'curtain' : '', document.querySelector('.duel-end') ? 'END SCREEN' : ''].join(', '); })()").catch((e) => e.message)); };
    const spy = setInterval(() => void where(), 25000), done = await both((b) => b.until("document.querySelector('.duel-end')", 330000)); clearInterval(spy); if (!done) await where(); check('duel finished', done); const end = await Promise.all([host, guest].map((b) => b.run("[...__room.wins].join(':')"))); check('same score on both sides', end[0] === end[1], end.join(' / '));
    for (let n = 1; n <= Number(process.env.REMATCH ?? 0); n++) {
      // sometimes the host asks first, sometimes the guest, sometimes both at the same moment
      const order = n % 3 === 0 ? [host, guest] : n % 3 === 1 ? [guest, host] : null, again = (b) => click(b, '.duel-end .btn'); if (order) { await again(order[0]); await wait(700); await again(order[1]); } else await both(again);
      check(`rematch ${n} runs`, await both((b) => b.until("__room.where === 'fight' && __room.wins.join() === '0,0' && app.mode?.w?.phase === 'fight' && !app.busy", 60000)));
      const over = await both((b) => b.until("document.querySelector('.duel-end') && __room.where === 'end'", 330000)); if (!over) await where(); check(`rematch ${n} finished`, over);
      const e = await Promise.all([host, guest].map((b) => b.run("[...__room.wins].join(':')"))); check('same score on both sides', e[0] === e[1], e.join(' / '));
    }
  };
  try { if (process.env.ONLY !== 'firefox') await duel(C, F, true); await duel(F, C, !!process.env.REMATCH); } catch (e) { bad ||= 1; log('FAIL', e.message.split('\n')[0]); } finally { if (errors.length) log([...new Set(errors)].slice(0, 8).join('\n')); await browser.close(); broker.kill(); }
  log(bad ? 'NOT ok' : 'Firefox and Chromium can fight each other');
};
