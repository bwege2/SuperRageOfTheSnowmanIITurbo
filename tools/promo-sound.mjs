#!/usr/bin/env node
// Music and the sounds of the game under a rendered film, then the finished file:   node tools/promo-sound.mjs pylon|rage|arcade|arcade30
// The films of part 2 wait for their song:   SONG='<file in .work/musik>' [FROM=<second of the song at the first picture>] node tools/promo-sound.mjs sequel|sequel30
// Songs are Suno files that stay out of the repository (.work/musik). Output: release/promo/<film>.mp4
import { execFileSync } from 'node:child_process'; import { copyFileSync, readFileSync, mkdirSync } from 'node:fs';
const film = process.argv[2] ?? 'pylon', dir = '.work/promo', SR = 48000, M = '.work/musik/';
const read = (f, from = 0, len) => { const r = execFileSync('ffmpeg', ['-v', 'error', ...(from ? ['-ss', String(from)] : []), ...(len ? ['-t', String(len)] : []), '-i', f, '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1e9 }); return new Float32Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)); };
// [file, from, length, where in the film]; pieces are cut on the beat and overlap a little. skip: seconds cut off the front of picture and sound
// part 2: as long as the rendered picture; without SONG only the sounds of the game
const seconds = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
const part2 = () => { const len = seconds(`${dir}/${film}.mkv`); return { len, music: process.env.SONG ? [[process.env.SONG, Number(process.env.FROM ?? 0), len, 0]] : [], sfx: 0.3, fadeIn: 0.003 }; };
const PLAN = {
  sequel: film === 'sequel' ? part2() : null, sequel30: film === 'sequel30' ? part2() : null,
  pylon: { len: 66, music: [['Look at My Pylon.mp3', 64, 66, 0]], sfx: 0.34, skip: 1 },
  arcade: { len: 146, music: [['Rage My Little Snowman.mp3', 0, 143.2, 0]], sfx: 0.3 },
  // one unbroken piece from beat 284 to the end of the song; it starts on a kick, so it must not fade in
  arcade30: { len: 143.2 - 113.658, music: [['Rage My Little Snowman.mp3', 113.658, 143.2 - 113.658, 0]], sfx: 0.3, fadeIn: 0.003 },
  rage: { len: 29.95, music: [['Rage My Little Snowman.mp3', 4.858, 2.4, 0], ['Rage My Little Snowman.mp3', 9.658, 2.4, 2.4], ['Rage My Little Snowman.mp3', 12.858, 4.8, 4.8], ['Rage My Little Snowman.mp3', 17.858, 1.6, 9.6], ['Rage My Little Snowman.mp3', 99.658, 1.6 + 14.4, 11.2], ['Rage My Little Snowman.mp3', 139.858, 2.75, 27.2]], sfx: 0.34 },
}[film];
const N = Math.round(PLAN.len * SR), out = new Float32Array(N * 2), FX = new Float32Array(N * 2), fade = 0.02;
for (const [f, from, len, at] of PLAN.music) {
  const pre = at > 0 ? fade : 0, x = read(M + f, from - pre, len + pre + fade), o = Math.round((at - pre) * SR), n = x.length / 2, F = Math.round(2 * fade * SR);
  for (let i = 0; i < n; i++) { const g = Math.min(1, at > 0 ? i / F : i / (SR * (PLAN.fadeIn ?? 0.12)), (n - i) / F), k = o + i; if (k >= 0 && k < N) { out[k * 2] += x[i * 2] * g; out[k * 2 + 1] += x[i * 2 + 1] * g; } }
}
const man = JSON.parse(readFileSync('public/audio/sfx.json')), cache = new Map(), used = new Map(); let count = 0;
for (const e of JSON.parse(readFileSync(`${dir}/${film}.sounds.json`))) {
  const s = e.kind === 'sfx' ? man.sfx[e.name] : man.voices?.[e.name]?.[e.line] ?? man.voices?.snowman?.[e.line]; if (!s?.files.length) continue;
  const k = (used.get(e.name + e.line) ?? 0); used.set(e.name + e.line, k + 1); const f = 'public/audio/' + s.files[k % s.files.length]; if (!cache.has(f)) cache.set(f, read(f));
  const x = cache.get(f), g = (s.gain ?? 1) * e.gain * PLAN.sfx * (e.kind === 'voice' ? 0.8 : 1), o = Math.round((e.f / 60 + e.delay) * SR), n = Math.floor(x.length / 2 / e.pitch); count++;
  for (let i = 0; i < n && o + i < N; i++) { const p = i * e.pitch, a = Math.floor(p), t = p - a; if (o + i >= 0) for (const c of [0, 1]) FX[(o + i) * 2 + c] += ((x[a * 2 + c] ?? 0) * (1 - t) + (x[a * 2 + 2 + c] ?? 0) * t) * g; }
}
// soft limit, so that a pile of blows never crackles
let peak = 0; for (let i = 0; i < out.length; i++) { out[i] = 0.89 * Math.tanh((out[i] * 0.86 + Math.tanh(FX[i] * 1.2) * 0.42) * 1.62); peak = Math.max(peak, Math.abs(out[i])); }
const end = Math.round(0.35 * SR); for (let i = 0; i < end; i++) { const g = i / end, k = N - 1 - i; out[k * 2] *= g; out[k * 2 + 1] *= g; }
const skip = PLAN.skip ?? 0, sound = out.subarray(Math.round(skip * SR) * 2);
if (skip) for (let i = 0, n = Math.round(0.015 * SR); i < n; i++) { sound[i * 2] *= i / n; sound[i * 2 + 1] *= i / n; }
mkdirSync('release/promo', { recursive: true });
const enc = process.env.ENC ? process.env.ENC.split(' ') : ['-c:v', 'libopenh264', '-b:v', '16M', '-maxrate', '24M', '-profile:v', 'high', '-g', '120', '-pix_fmt', 'yuv420p'];
// KEEP=1: only the sound is new, the encoded picture stays
const keep = !!process.env.KEEP; if (keep) copyFileSync(`release/promo/${film}.mp4`, `${dir}/${film}.old.mp4`);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...(skip && !keep ? ['-ss', String(skip)] : []), '-i', keep ? `${dir}/${film}.old.mp4` : `${dir}/${film}.mkv`, '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', '-map', '0:v', '-map', '1:a', ...(keep ? ['-c:v', 'copy'] : ['-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', ...enc]), '-c:a', 'aac', '-b:a', '256k', '-map_metadata', '-1', '-movflags', '+faststart', '-shortest', `release/promo/${film}.mp4`], { input: Buffer.from(sound.buffer, sound.byteOffset, sound.byteLength), maxBuffer: 1e9 });
console.log(`${count} sounds, loudest ${peak.toFixed(2)}: release/promo/${film}.mp4`);
