// Plays the finished build like a new player who only has a keyboard: title, first start, then a minute of wild fighting.
//   node tools/shot.mjs --url http://127.0.0.1:5301/ --steps tools/smoke.mjs --size 1280x720 --out .work/smoke.png
export default async ({ page, shot, log }) => {
  const errs = {}, add = (k) => { errs[k] = (errs[k] ?? 0) + 1; };
  page.on('pageerror', (e) => add(`pageerror ${(e.stack || e.message).slice(0, 400)}`)); page.on('console', (m) => { if (m.type() === 'error') add(`console ${m.text().slice(0, 200)}`); }); page.on('response', (r) => { if (r.status() >= 400) add(`${r.status()} ${r.url().slice(-60)}`); });
  await page.goto(process.env.BASE ?? 'http://127.0.0.1:5301/', { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('.scr, .title, canvas'), null, { timeout: 60000 }); await page.waitForTimeout(2500); await shot('smoke_0');
  const key = async (k, ms = 60) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); };
  const text = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 160));
  for (let i = 1; i <= 8; i++) { await key('Enter'); await page.waitForTimeout(1400); log(i, await text()); if (i % 2 === 0) await shot(`smoke_${i / 2}`); }
  const K = ['KeyA', 'KeyD', 'KeyD', 'KeyW', 'KeyS', 'KeyJ', 'KeyK', 'KeyL', 'KeyU', 'KeyI', 'KeyO', 'Space']; const t0 = Date.now(); let n = 4;
  while (Date.now() - t0 < 60000) { for (let i = 0; i < 24; i++) await key(K[Math.floor(Math.random() * K.length)], 30 + Math.random() * 120); if (++n % 4 === 0) { await shot(`smoke_${n / 4 + 4}`); log(n, await text()); } }
  log('errors', JSON.stringify(errs, null, 1));
};
