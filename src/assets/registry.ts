// One place where game code asks for assets. Missing modules fall back to simple placeholders, so that the game runs at
// every stage of production.
import * as THREE from 'three';
import type {
  ArmId, BackId, BaseId, BodyModel, BossId, BuildCtx, CostumeId, HatId, HeadId, PartModel, ProjectileId, StageId, StageModel, TrailFx, VfxSystem,
} from './contracts.ts';
import { placeholderBody } from '../dev/placeholder.ts';

type Mod = Record<string, unknown>;
const files = import.meta.glob<Mod>(['./snowman.ts', './hats.ts', './parts/index.ts', './projectiles.ts', './bosses/index.ts', './vfx/index.ts', './stages/{yard,market,factory,summit,basement,training,shop,suburb,ski,glacier,easter,skihall,depot,airfield}.ts']);
const got: Record<string, Mod> = {};
export async function load(path: string): Promise<Mod> {
  if (got[path]) return got[path];
  const f = files[path];
  if (!f) return (got[path] = {});
  try { got[path] = await f(); } catch (e) { console.warn('asset module failed:', path, e); got[path] = {}; }
  return got[path];
}
/** everything that a fight needs apart from the stage */
export async function loadCore(progress?: (p: number) => void): Promise<void> {
  const list = ['./snowman.ts', './hats.ts', './parts/index.ts', './projectiles.ts', './vfx/index.ts'];
  let n = 0;
  await Promise.all(list.map((p) => load(p).then(() => progress?.(++n / list.length))));
}
function call<T>(path: string, name: string, args: unknown[], fallback: () => T): T {
  const fn = got[path]?.[name] as ((...a: unknown[]) => T) | undefined;
  if (!fn) return fallback();
  try { return fn(...args); } catch (e) { console.warn(`${name} failed`, args[1], e); return fallback(); }
}

const blank = (): PartModel => ({ object: new THREE.Group() });
export const buildBody = (ctx: BuildCtx, o: { costume?: CostumeId | null; seed?: number } = {}): BodyModel => call('./snowman.ts', 'buildSnowman', [ctx, o], () => placeholderBody(ctx, 0));
export async function buildBossBody(ctx: BuildCtx, id: BossId): Promise<BodyModel> { await load('./bosses/index.ts'); return call('./bosses/index.ts', 'buildBoss', [ctx, id], () => placeholderBody(ctx, 0)); }
export const buildBossArm = (ctx: BuildCtx, id: BossId, side: 'L' | 'R'): PartModel | null => call('./bosses/index.ts', 'buildBossArm', [ctx, id, side], () => null as PartModel | null);
function stick(ctx: BuildCtx): PartModel {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 8).translate(0, 0.35, 0), new THREE.MeshStandardMaterial({ color: 0x7a4a28 }));
  g.add(m); const tip = new THREE.Object3D(), hilt = new THREE.Object3D(); tip.position.y = 0.7; hilt.position.y = 0.1; g.add(tip, hilt); void ctx;
  return { object: g, tip, hilt };
}
export const buildArm = (ctx: BuildCtx, id: ArmId): PartModel => call('./parts/index.ts', 'buildArm', [ctx, id], () => (id === 'twig' ? blank() : stick(ctx)));
export const buildHeadPart = (ctx: BuildCtx, id: HeadId): PartModel => call('./parts/index.ts', 'buildHeadPart', [ctx, id], blank);
export const buildBase = (ctx: BuildCtx, id: BaseId): PartModel => call('./parts/index.ts', 'buildBase', [ctx, id], blank);
export const buildBack = (ctx: BuildCtx, id: BackId): PartModel => call('./parts/index.ts', 'buildBack', [ctx, id], blank);
export const buildHat = (ctx: BuildCtx, id: HatId): PartModel => (id === 'none' ? blank() : call('./hats.ts', 'buildHat', [ctx, id], blank));

export interface ProjectileModel { object: THREE.Object3D; update?(dt: number, time: number): void; dispose?(): void }
export const buildProjectile = (ctx: BuildCtx, id: ProjectileId): ProjectileModel => call('./projectiles.ts', 'buildProjectile', [ctx, id], () => ({ object: new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 2), new THREE.MeshStandardMaterial({ color: 0xf4faff, roughness: 0.9 })) }));

export async function buildStage(renderer: THREE.WebGLRenderer, id: StageId): Promise<StageModel> {
  const path = `./stages/${id}.ts`; await load(path);
  return call(path, 'build', [renderer], () => placeholderStage());
}
function placeholderStage(): StageModel {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f7fb8, roughness: 0.95 }));
  floor.receiveShadow = true; group.add(floor, new THREE.HemisphereLight(0x8fb4ff, 0x2a2148, 0.8));
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5 + (i * 37 % 5) * 0.5, 1), new THREE.MeshStandardMaterial({ color: 0x24305e })); b.position.set((i - 4) * 2.6, 0.8, -5 - (i % 3)); group.add(b); }
  const key = new THREE.DirectionalLight(0xfff0dc, 2.4); key.position.set(-3, 6, 5); group.add(key, key.target);
  return { group, key, background: new THREE.Color(0x141c3a), rim: 0x7fd8ff, update() {}, react() {}, dispose() {} };
}

export const createVfx = (): VfxSystem => call('./vfx/index.ts', 'createVfx', [], () => ({ group: new THREE.Group(), spawn() {}, word() {}, loop: () => ({ set() {}, stop() {} }), update() {}, clear() {} }));
export const createTrail = (): TrailFx => call('./vfx/index.ts', 'createTrail', [], () => ({ object: new THREE.Group(), push() {}, setStyle() {}, clear() {} }));
