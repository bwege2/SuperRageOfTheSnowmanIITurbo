// Encodes the WAV masters to MP3 (parallel ffmpeg) and merges the partial manifests into public/audio/sfx.json.
// usage: node encode.js [--all]   (default: only masters that are newer than their MP3)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync, unlinkSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const WORK = join(ROOT, '.work/sfx'), OUT = join(ROOT, 'public/audio');
const all = process.argv.includes('--all');
const ORDER = ['hits', 'air_snow', 'system', 'announcer', 'voices', 'parts', 'move', 'crowd', 'comedy', 'ui', 'sequel'];

/** The synthetic voices and the announcer sounded bad and are left out of the game (20 Dec); SPEECH=1 brings them back. */
const SPEECH = !!process.env.SPEECH;
const manifest = { sfx: {}, voices: {}, announcer: {} };
const mans = readdirSync(join(WORK, 'man')).filter((f) => f.endsWith('.json'));
mans.sort((a, b) => ORDER.indexOf(a.replace('.json', '')) - ORDER.indexOf(b.replace('.json', '')));
for (const f of mans) {
  const m = JSON.parse(readFileSync(join(WORK, 'man', f), 'utf8'));
  if (m.kind !== 'sfx' && !SPEECH) continue;
  for (const [name, e] of Object.entries(m.entries)) {
    if (m.kind === 'sfx') manifest.sfx[name] = e;
    else if (m.kind === 'ann') manifest.announcer[name] = e;
    else { const [set, line] = name.split('/'); (manifest.voices[set] ??= {})[line] = e; }
  }
}
const wanted = new Set();
for (const e of Object.values(manifest.sfx)) e.files.forEach((f) => wanted.add(f));
for (const e of Object.values(manifest.announcer)) e.files.forEach((f) => wanted.add(f));
for (const v of Object.values(manifest.voices)) for (const e of Object.values(v)) e.files.forEach((f) => wanted.add(f));

const jobs = [];
for (const f of wanted) {
  const wav = join(WORK, 'wav', f.replace(/\.mp3$/, '.wav')), mp3 = join(OUT, f);
  if (!existsSync(wav)) { console.error('missing master', wav); process.exitCode = 1; continue; }
  if (all || !existsSync(mp3) || statSync(mp3).mtimeMs < statSync(wav).mtimeMs) jobs.push([wav, mp3]);
}
for (const d of ['sfx', 'voice', 'ann']) {
  mkdirSync(join(OUT, d), { recursive: true });
  for (const f of readdirSync(join(OUT, d))) if (!wanted.has(`${d}/${f}`)) unlinkSync(join(OUT, d, f));
}
const Q = { sfx: '5', voice: '6', ann: '5' }; // VBR quality per folder (smaller = better and bigger)
const ff = (args) => new Promise((res) => {
  const p = spawn('nice', ['-n', '10', 'ffmpeg', '-y', '-hide_banner', '-nostats', ...args], { stdio: ['ignore', 'ignore', 'pipe'] }); let err = '';
  p.stderr.on('data', (d) => { err += d; }); p.on('close', (c) => { // not 'exit': the measurement stands in the last lines of stderr
    if (c) { console.error('ffmpeg failed', args.join(' '), err); process.exitCode = 1; } res(err); });
});
/** Encode, decode again and measure the true peak; MP3 overshoots, so louder files are encoded once more a little lower. */
const CEIL = -1.05; let lowered = 0;
const run = async ([wav, mp3]) => {
  let vol = 0;
  for (let k = 0; k < 10; k++) {
    // 12 samples of fade-in, so that no file starts with a step;
    // at least 0.25 s: a file of three MP3 frames is not recognised by ffmpeg, and browsers use the same demuxer
    await ff(['-i', wav, '-af', `${vol ? `volume=${vol.toFixed(2)}dB,` : ''}afade=t=in:ns=12,apad=whole_dur=0.25`, '-c:a', 'libmp3lame', '-q:a', Q[wav.split('/').at(-2)] ?? '4', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '1', mp3]);
    const tp = /True peak:\s+Peak:\s+(-?[\d.]+|-inf)/.exec(await ff(['-i', mp3, '-af', 'ebur128=peak=true', '-f', 'null', '-'])), v = tp ? parseFloat(tp[1].replace('-inf', '-99')) : NaN;
    if (Number.isNaN(v)) { console.error('no peak measured:', mp3); process.exitCode = 1; break; }
    if (v <= CEIL) break; vol += CEIL - v - 0.08 - 0.05 * k; if (k === 0) lowered++;
  }
};
let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => { while (i < jobs.length) await run(jobs[i++]); }));
writeFileSync(join(OUT, 'sfx.json'), JSON.stringify(manifest));
let bytes = 0; for (const f of wanted) if (existsSync(join(OUT, f))) bytes += statSync(join(OUT, f)).size;
console.log(`encoded ${jobs.length} (${lowered} lowered for the true peak), manifest: ${Object.keys(manifest.sfx).length} sfx, ${Object.keys(manifest.voices).length} voice sets, ${Object.keys(manifest.announcer).length} announcer, ${wanted.size} files, ${(bytes / 1e6).toFixed(2)} MB`);
