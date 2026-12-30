// ASSETS, nature and air: trees, palms, bushes, pots, hills, clouds, the ground to the horizon and the sky dome.
import React from 'react';
import * as THREE from 'three';
import {LOOK_SKY, X, type Tod} from '../../look/look';
import type {V3} from '../../core/clock';
import {asset, G, Merged, mixCol, pick, type Place, rng, shade, type Build} from './build';

/** a round tree: h = total height */
export const buildTree = (b: Build, o: {h?: number; leaf?: string; seed?: number}) => { const {h = 4.5, leaf = '#4f9a48', seed = 1} = o, r = rng(seed + 2), R = h * 0.27;
  b.geo('col', G.taper, '#7a5230', [0, h * 0.25, 0], [h * 0.07, h * 0.5, h * 0.07]);
  for (let i = 0; i < 6; i++) { const a = i * 1.26 + r(), k = i ? 0.62 : 0; b.geo('col', G.leaf, i % 2 ? leaf : shade(leaf, 0.84), [Math.cos(a) * R * k, h * (i ? 0.58 + r() * 0.16 : 0.8), Math.sin(a) * R * k], [R * (1.3 + r() * 0.4), R * 1.25, R * 1.35], [0, a, 0]); } };
/** a slim conifer (cypress) */
export const buildCypress = (b: Build, o: {h?: number; leaf?: string}) => { const {h = 3.2, leaf = '#3a6a48'} = o; b.cyl('#5a3a2a', [0, h * 0.06, 0], 0.12, h * 0.12);
  b.geo('col', G.lowSph, leaf, [0, h * 0.38, 0], [h * 0.25, h * 0.62, h * 0.25]); b.geo('col', G.cone, shade(leaf, 0.9), [0, h * 0.7, 0], [h * 0.2, h * 0.62, h * 0.2]); };
/** a coconut palm; it leans by `lean` metres. Palm (below) also sways */
export const buildPalm = (b: Build, o: {h?: number; lean?: number; leaf?: string; seed?: number}) => { const {h = 4.2, lean = 0.4, leaf = '#3f9a55', seed = 1} = o, r = rng(seed), N = 6, at = (u: number): V3 => [lean * u * u, h * u, 0];
  for (let i = 0; i < N; i++) b.bar(i % 2 ? '#8a5a32' : '#7a4c28', at(i / N), at((i + 1.06) / N), 0.24 - i * 0.02);
  const [x, y] = at(1); for (let i = 0; i < 9; i++) b.at([x, y, 0], i / 9 * Math.PI * 2 + r() * 0.3, () => { const L = h * (0.24 + r() * 0.06), c = i % 2 ? leaf : shade(leaf, 0.8);   // a frond in three pieces that bend down
    let px = 0, py = 0.04; [0.42, -0.12, -0.75].forEach((a, k) => { const l = L * (k ? 0.72 : 0.6), qx = px + Math.cos(a) * l, qy = py + Math.sin(a) * l; b.geo('col', k === 2 ? G.cone : G.box, c, [(px + qx) / 2, (py + qy) / 2, 0], k === 2 ? [h * 0.085, l, 0.05] : [l * 1.05, 0.05, h * (0.075 + 0.02 * k)], [0, 0, k === 2 ? a - Math.PI / 2 : a]); px = qx; py = qy; }); });
  for (let i = 0; i < 4; i++) b.geo('col', G.sph, i % 2 ? '#6a8a3e' : '#6a3e22', [x + Math.cos(i * 1.6) * 0.17, y - 0.14, Math.sin(i * 1.6) * 0.17], 0.22); };
export const buildBush = (b: Build, o: {w?: number; h?: number; leaf?: string; flowers?: string; seed?: number}) => { const {w = 1.2, h = 0.8, leaf = '#3f8a45', flowers, seed = 1} = o, r = rng(seed); for (let i = 0; i < 4; i++) b.geo('col', G.leaf, i % 2 ? leaf : shade(leaf, 0.82), [(i / 3 - 0.5) * w * 0.7, h * (0.36 + r() * 0.12), (r() - 0.5) * w * 0.2], [w * 0.5, h * 0.95, w * 0.5]);
  if (flowers) for (let i = 0; i < 7; i++) b.geo('col', G.sph, flowers, [(r() - 0.5) * w * 0.9, h * (0.4 + r() * 0.4), w * 0.24], 0.1); };
export const buildPotPlant = (b: Build, o: {h?: number; pot?: string; leaf?: string; flowers?: string}) => { const {h = 0.8, pot = '#b8602e', leaf = '#4a9a48', flowers} = o, k = h / 0.8; b.geo('col', G.pot, pot, [0, 0.16 * k, 0], [0.34 * k, 0.32 * k, 0.34 * k]); b.cyl(shade(pot, 0.85), [0, 0.32 * k, 0], 0.4 * k, 0.07 * k);
  ([[0, 0.56, 0, 0.42], [0.13, 0.5, 0.08, 0.3], [-0.14, 0.5, 0.02, 0.32], [0.02, 0.68, -0.05, 0.26]] as const).forEach(([x, y, z, s], i) => b.geo('col', G.leaf, i % 2 ? leaf : shade(leaf, 0.82), [x * k, y * k, z * k], s * k));
  if (flowers) for (let i = 0; i < 6; i++) b.geo('col', G.sph, flowers, [Math.cos(i * 1.1) * 0.19 * k, (0.52 + (i % 3) * 0.1) * k, Math.sin(i * 1.1) * 0.19 * k + 0.05], 0.07 * k); };
/** a belt of trees and bushes between two distances from the origin */
export const buildGrove = (b: Build, o: {r0?: number; r1?: number; a0?: number; a1?: number; n?: number; seed?: number; palms?: number; h?: [number, number]; night?: boolean}) => { const {r0 = 16, r1 = 30, a0 = -Math.PI, a1 = Math.PI, n = 40, seed = 1, palms = 0, h = [3.5, 6], night} = o, r = rng(seed + 9), c = (x: string) => night ? mixCol(x, '#1c2848', 0.6) : x;
  for (let i = 0; i < n; i++) { const a = a0 + (i + r()) / n * (a1 - a0), R = r0 + r() * (r1 - r0), H = h[0] + r() * (h[1] - h[0]); b.at([Math.sin(a) * R, 0, -Math.cos(a) * R], r() * 6, () => { if (r() < palms) buildPalm(b, {h: H * 1.2, lean: (r() - 0.5) * 1.2, seed: i, leaf: c('#3f9a55')}); else buildTree(b, {h: H, seed: i, leaf: c(pick(r, ['#4f9a48', '#5aa04a', '#3f8a4a', '#7aaa4a']))}); }); } };
/** low hills around the set; the nearest is r0 away */
export const buildHills = (b: Build, o: {r0?: number; n?: number; h?: number; near?: string; far?: string; a0?: number; a1?: number; seed?: number; y?: number; night?: boolean}) => { const {r0 = 70, n = 22, h = 14, near = o.night ? '#2a3a4a' : '#7aa85a', far = o.night ? '#28345a' : '#8ab0a8', a0 = -Math.PI, a1 = Math.PI, seed = 1, y = 0} = o, r = rng(seed + 4);
  for (let i = 0; i < n; i++) { const back = i % 2, a = a0 + (i + r() * 0.5) / n * (a1 - a0), H = h * (0.6 + r() * 0.6) * (back ? 1.7 : 1), W = H * (3.4 + r() * 1.6), R = r0 + W * 0.5 + (back ? 35 : 0); b.geo('col', G.dome, back ? far : mixCol(near, '#5a8a4a', r() * 0.5), [Math.sin(a) * R, y - 0.5, -Math.cos(a) * R], [W, H * 2, W * 0.7], [0, -a, 0]); } };
/** a cumulus: w across, flat belly */
export const buildCloud = (b: Build, o: {w?: number; seed?: number; col?: string; belly?: string}) => { const {w = 10, seed = 1, col = '#fdf8ee', belly = '#c4d2ea'} = o, r = rng(seed + 6), n = 7;
  for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5, s = w * (0.2 + 0.24 * Math.cos(u * Math.PI)) * (0.85 + r() * 0.3), x = u * w * 0.86, z = (r() - 0.5) * w * 0.18; b.geo('cloud', G.sph, col, [x, s * 0.34, z], [s * 1.15, s, s]); b.geo('cloud', G.sph, belly, [x, s * 0.17, z], [s * 1.12, s * 0.62, s * 0.98]); } };
export type CloudsP = {n?: number; r?: number; y?: [number, number]; w?: [number, number]; seed?: number; col?: string; belly?: string};
/** clouds all round, far away */
export const buildClouds = (b: Build, o: CloudsP) => { const {n = 16, r: R = 120, y = [26, 60], w = [16, 34], seed = 1, col, belly} = o, r = rng(seed + 8); for (let i = 0; i < n; i++) { const a = (i + r() * 0.7) / n * Math.PI * 2, d = R * (0.85 + r() * 0.3); b.at([Math.sin(a) * d, y[0] + r() * (y[1] - y[0]), -Math.cos(a) * d], -a, () => buildCloud(b, {w: w[0] + r() * (w[1] - w[0]), seed: i + seed, col, belly})); } };

export const Tree = asset('tree', buildTree), Cypress = asset('cypress', buildCypress), Bush = asset('bush', buildBush), PotPlant = asset('potplant', buildPotPlant), Grove = asset('grove', buildGrove, false), Hills = asset('hills', buildHills, false), Cloud = asset('cloud', buildCloud, false), Clouds = asset<CloudsP>('clouds', buildClouds, false);
const PalmStill = asset('palm', buildPalm);
/** f = the frame, for the sway (leave it out: no wind) */
export const Palm: React.FC<Place & {h?: number; lean?: number; leaf?: string; seed?: number; f?: number}> = ({p = [0, 0, 0], ry = 0, s = 1, f, ...o}) => { const k = f === undefined ? 0 : Math.sin(f * 0.03 + p[0]) * 0.02; return <group position={p} rotation={[k * 0.5, 0, k]} scale={s}><PalmStill ry={ry} {...o} /></group>; };
/** the ground out to the horizon, under the set's own floor. col = the colour the floor ends in */
export const FarGround: React.FC<{col?: string; y?: number; pattern?: 'grass' | 'paving' | 'plaster'; size?: number; z?: number; haze?: boolean}> = ({haze, col = '#8ab060', y = -0.14, pattern, size = 420, z = 0}) => <Merged id={`ground${col}${y}${pattern}${size}${z}`} cast={false} haze={haze} build={(b) => b.box(col, [0, y - 0.05, z], [size, 0.1, size], undefined, pattern ? 'pat:' + pattern : 'col')} />;

// ---------- the sky ----------
export type SkyKind = Tod | 'dusk' | 'night' | 'high' | 'storm';
const SKIES: Record<'dusk' | 'night' | 'high' | 'storm', [number, string][]> = {   // top -> horizon (0.86) -> below it
  dusk: [[0, '#4a4a90'], [0.45, '#8a70a4'], [0.72, '#e89a7a'], [0.86, '#f4d0a0'], [1, '#e8b49c']], night: [[0, '#070a24'], [0.5, '#141a4a'], [0.8, '#2c2458'], [0.88, '#2a2858'], [1, '#1a2350']],
  high: [[0, '#2c4a9a'], [0.6, '#6a86c8'], [1, '#b6c4e6']], storm: [[0, '#1e2545'], [0.45, '#333d66'], [0.8, '#4f5d85'], [1, '#7886a8']]};
const SKY_MAT = new Map<string, THREE.MeshBasicMaterial>(), dome = new THREE.SphereGeometry(1, 40, 24);
const skyMat = (kind: SkyKind, mood: number) => { const q = Math.round(Math.min(1, Math.max(0, mood)) * 16) / 16, key = kind + q; let m = SKY_MAT.get(key); if (m) return m;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!, stops = kind in SKIES ? SKIES[kind as keyof typeof SKIES] : LOOK_SKY[kind as Tod].stops, night = kind === 'night' ? 1 : q;
  const fill = (S: [number, string][], a: number) => { const gr = g.createLinearGradient(0, 0, 0, 298); S.forEach(([k, col]) => gr.addColorStop(k, col)); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(0, 0, 1024, 512); g.globalAlpha = 1; };   // 298 px = the horizon (256) at stop 0.86
  fill(stops, 1); if (night > 0 && kind !== 'night') fill(SKIES.night, night);
  if (night > 0.5) { const r = rng(9); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,250,230,${(0.35 + r() * 0.6) * (night * 2 - 1)})`; const s = r() < 0.1 ? 2 : 1; g.fillRect(r() * 1024, r() * 215, s, s); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; m = new THREE.MeshBasicMaterial({map: X('skydbg') ? null : t, color: X('skydbg') ? '#ff00ff' : '#ffffff', side: THREE.BackSide, fog: false, depthWrite: false}); SKY_MAT.set(key, m); return m; };
/** the sky: only air colour and stars; everything in front of it (clouds, hills, city) is 3D. mood 0..1 = into the night */
export const SkyDome: React.FC<{kind?: SkyKind; mood?: number; p?: V3}> = ({kind = 'day', mood = 0, p = [0, 0, 6]}) => typeof document === 'undefined' ? null : <mesh geometry={dome} material={skyMat(kind, mood)} position={p} scale={230} renderOrder={-10} frustumCulled={false} dispose={null} />;
