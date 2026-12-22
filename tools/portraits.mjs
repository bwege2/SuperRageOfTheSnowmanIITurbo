#!/usr/bin/env node
// Renders the pictures of the select screen with the real models and saves them: node tools/portraits.mjs [id,id]
// Needs the development server (npm run dev). Output: public/portraits/<id>.webp
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const only = process.argv[2], b = await chromium.launch({ executablePath: '/usr/bin/chromium-browser', headless: true, args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: 400, height: 400 } }); let failed = false;
p.on('pageerror', (e) => { console.log('ERR', e.message); failed = true; }); p.on('console', (m) => { if (/^portrait /.test(m.text())) process.stdout.write('.'); });
await p.goto(`http://127.0.0.1:5299/dev/portraits.html${only ? `?only=${only}` : ''}`);
await p.waitForFunction(() => globalThis.__done === true || globalThis.__failed, null, { timeout: 300000 });
const list = await p.evaluate(() => globalThis.__portraits); await b.close();
mkdirSync('public/portraits', { recursive: true });
for (const { id, url } of list) writeFileSync(`public/portraits/${id}.webp`, Buffer.from(url.split(',')[1], 'base64'));
console.log(`\n${list.length} portraits in public/portraits${failed ? ', with errors' : ''}`);
