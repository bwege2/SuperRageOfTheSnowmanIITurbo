import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Puts the license of the game and the full license texts of all foreign parts into every build.
 *  Stops the build if a package comes without one. */
function licenses(): Plugin {
  return {
    name: 'licenses', apply: 'build',
    generateBundle() {
      const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8'), seen = new Set<string>(), parts: string[] = [];
      const add = (name: string) => {
        if (seen.has(name)) return; seen.add(name);
        const dir = `./node_modules/${name}/`, p = JSON.parse(read(`${dir}package.json`)), file = readdirSync(new URL(dir, import.meta.url)).find((f) => /^licen[cs]e/i.test(f));
        if (!file) throw new Error(`no license text in ${name}`);
        parts.push(`${'='.repeat(100)}\n${name} ${p.version} (${p.license})\n${'='.repeat(100)}\n\n${read(dir + file).trim()}\n`);
        for (const d of Object.keys(p.dependencies ?? {})) add(d);
      };
      for (const d of Object.keys(JSON.parse(read('./package.json')).dependencies)) add(d);
      const head = `Super Rage of the Snowman II Turbo\n\nThe game itself is under the PolyForm Noncommercial License 1.0.0, see LICENSE.md.\nThe songs are not covered by it: all rights reserved, they may not be passed on outside of the game.\nThe following parts were made by others and keep their own licenses.\n`;
      this.emitFile({ type: 'asset', fileName: 'LICENSE.md', source: read('./LICENSE.md') });
      this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_LICENSES.txt', source: [head, ...parts].join('\n') });
    },
  };
}

// itch.io serves the game from a sub-folder of its CDN: every path must be relative.
export default defineConfig({
  base: './',
  plugins: [licenses()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2500,
    assetsInlineLimit: 0,
    rollupOptions: { input: { main: 'index.html' } },
  },
  server: { watch: { ignored: ['**/.work/**', '**/public/audio/**', '**/docs/**'] } },
});
