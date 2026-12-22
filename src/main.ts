import './ui/style.ts';
import { loadCore } from './assets/registry.ts';
import './assets/anim/index.ts';
import { audio } from './audio/engine.ts';
import { readLayout } from './game/input.ts';
import { save } from './game/save.ts';
import { app } from './ui/app.ts';
import { titleScreen } from './ui/screens/menu.ts';
import { touchPad } from './ui/touch.ts';

async function boot(): Promise<void> {
  const q = new URLSearchParams(location.search), dev = import.meta.env.DEV;
  const curtain = document.getElementById('boot'), part = (p: number) => curtain?.style.setProperty('--p', p.toFixed(2)), up = () => { curtain?.classList.add('bye'); setTimeout(() => curtain?.remove(), 400); };
  app.init(); touchPad.init(); part(0.15);
  await Promise.all([loadCore((p) => part(0.15 + p * 0.6)), audio.loadManifests(), readLayout(), document.fonts?.ready]);
  part(0.85);
  void audio.preload();
  // shortcuts for development and screenshots: ?go=shop, ?go=arena, ...
  const go = dev ? q.get('go') : null;
  if (go) { Object.assign(globalThis, { app, save }); const { jump } = await import('./dev/jump.ts'); await jump(go, q); up(); (globalThis as unknown as { __ready: boolean }).__ready = true; return; }
  app.open(await titleScreen()); up();
}
void boot();
