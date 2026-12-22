#!/usr/bin/env node
// Does anything stick out or need a scroll bar? Opens the screens in usual window sizes and both languages:
//   node tools/overflow.mjs [go,go] [WxH,WxH]      BASE=http://127.0.0.1:5300 for another server, PICS=1 saves a picture of every finding
import { chromium } from 'playwright-core';
const screens = (process.argv[2] ?? 'menu,options,controls,medals,moves,shop,credits,perk,result,online,cpu').split(','), sizes = (process.argv[3] ?? '1920x1080,1920x940,1707x960,1600x900,1536x730,1440x900,1366x768,1366x650,1280x720,1280x600,960x540').split(',');
const b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'], ignoreDefaultArgs: ['--hide-scrollbars'] }); let bad = 0;
try {
  for (const go of screens) for (const lang of ['de', 'en']) {
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => { bad++; console.log('ERR', go, e.message); });
    await p.goto(`${process.env.BASE ?? 'http://127.0.0.1:5299'}/?go=${go}&lang=${lang}`); await p.waitForFunction(() => globalThis.__ready === true, null, { timeout: 60000 }).catch(() => console.log(go, 'not ready')); await p.waitForTimeout(700);
    const seen = new Set();
    for (const s of sizes) {
      const [width, height] = s.split('x').map(Number); await p.setViewportSize({ width, height }); await p.waitForTimeout(260);
      // the chosen row is the one that sticks out: first and last of every list
      const rows = await p.evaluate(() => { const l = [...document.querySelectorAll('.opts .f, .binds .f, .flyer-grid .f, .medal-grid .f')]; return l.length; });
      for (const at of rows ? [0, rows - 1] : [-1]) {
      if (at >= 0) { await p.evaluate((i) => { const e = [...document.querySelectorAll('.opts .f, .binds .f, .flyer-grid .f, .medal-grid .f')][i]; if (e) globalThis.app?.focus.set(e); }, at); await p.waitForTimeout(260); }
      const found = await p.evaluate(() => [document.documentElement, ...document.body.querySelectorAll('*')].flatMap((e) => {
        const c = getComputedStyle(e), x = e.scrollWidth - e.clientWidth, y = e.scrollHeight - e.clientHeight, n = `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`; if (!e.clientWidth || c.visibility === 'hidden') return [];
        const out = []; // a list that scrolls down can also be pushed sideways without any bar, then letters are missing on the left
        if (x > 1 && (/auto|scroll/.test(c.overflowX) || /auto|scroll/.test(c.overflowY))) out.push(`${n} scrolls sideways by ${x} (width ${e.clientWidth})`); if (y > 1 && /auto|scroll/.test(c.overflowY)) out.push(`${n} scrolls down by ${y}`); if (e.scrollLeft > 1) out.push(`${n} is pushed sideways by ${Math.round(e.scrollLeft)}`); return out;
      }));
      const side = found.filter((f) => f.includes('sideways')); if (side.length) bad++;
      if (found.length && !seen.has(`${s}${found}`)) { seen.add(`${s}${found}`); console.log(`${side.length ? 'FAIL' : 'note'} ${go} ${lang} ${s}: ${found.join(' | ')}`); if (process.env.PICS) await p.screenshot({ path: `.work/over_${go}_${lang}_${s}.png` }); }
      }
    }
    await p.close();
  }
} finally { await b.close(); }
console.log(bad ? `${bad} problems` : 'nothing scrolls sideways'); process.exit(bad ? 1 : 0);
