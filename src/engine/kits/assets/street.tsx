// ASSETS, street and market: lamps, poles, fences, gates, stalls, crates, benches, boards, boats, a horse.
import React from 'react';
import type {V3} from '../../core/clock';
import {asset, G, Merged, pick, rng, shade, type Build, type Place} from './build';
import {awningOn} from './buildings';

export const buildStreetLamp = (b: Build, o: {h?: number; col?: string; style?: 'ball' | 'lantern' | 'arm'; on?: boolean}) => { const {h = 3, col = '#33323c', style = 'lantern', on = true} = o, L = on ? '#ffe0a0' : '#e8e4d8', k = on ? 'glow' : 'col';
  b.geo('col', G.taper, col, [0, 0.2, 0], [0.3, 0.4, 0.3]); b.cyl(col, [0, h / 2, 0], 0.09, h);
  if (style === 'ball') b.geo(k, G.sph, L, [0, h + 0.12, 0], 0.32); else if (style === 'arm') { b.bar(col, [0, h, 0], [0, h + 0.25, 0.7], 0.07); b.box(col, [0, h + 0.25, 0.86], [0.2, 0.1, 0.5]); b.box(L, [0, h + 0.19, 0.88], [0.14, 0.04, 0.4], undefined, k); }
  else { b.geo('col', G.pot, col, [0, h + 0.03, 0], [0.26, 0.08, 0.26]); b.geo(k, G.pot, L, [0, h + 0.2, 0], [0.24, 0.28, 0.24]); b.geo('col', G.cone, col, [0, h + 0.43, 0], [0.38, 0.18, 0.38]); } };
/** a power pole with a cross arm and insulators; wires: a Wires between two of them */
export const buildPole = (b: Build, o: {h?: number}) => { const {h = 6} = o; b.geo('col', G.taper, '#7a7a84', [0, h / 2, 0], [0.26, h, 0.26]); b.box('#6a6a74', [0, h - 0.4, 0], [1.3, 0.09, 0.09]); for (const x of [-0.55, 0, 0.55]) b.cyl('#f4ead6', [x, h - 0.28, 0], 0.07, 0.15); };
const sagging = (a: V3, z: V3, sag: number, n: number, f: (p: V3, q: V3, i: number) => void) => { const at = (u: number): V3 => [a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (z[2] - a[2]) * u]; for (let i = 0; i < n; i++) f(at(i / n), at((i + 1) / n), i); };
export const buildWires = (b: Build, o: {a: V3; b: V3; sag?: number}) => { for (const dx of [-0.55, 0, 0.55]) sagging([o.a[0], o.a[1], o.a[2] + dx * 0.3], [o.b[0], o.b[1], o.b[2] + dx * 0.3], o.sag ?? 0.6, 10, (p, q) => b.bar('#2c2830', p, q, 0.022)); };
/** pennants on a string between two points */
export const buildPennants = (b: Build, o: {a: V3; b: V3; n?: number; cols?: string[]; sag?: number}) => { const {n = 18, cols = ['#d8382c', '#f6f0e4'], sag = 0.5} = o; sagging(o.a, o.b, sag, n, (p, q, i) => { b.bar('#2c2830', p, q, 0.016); b.geo('col', G.gable, cols[i % cols.length], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.01, (p[2] + q[2]) / 2], [0.24, 0.3, 0.015], [Math.PI, Math.atan2(q[2] - p[2], q[0] - p[0]), 0]); }); };
export const buildLights = (b: Build, o: {a: V3; b: V3; n?: number; cols?: string[]; sag?: number; size?: number}) => { const {n = 18, cols = ['#ff5a4a', '#ffd860', '#6ae07a', '#6ab0ff'], sag = 0.35, size = 0.09} = o; sagging(o.a, o.b, sag, n, (p, q, i) => { b.bar('#2c2830', p, q, 0.014); b.geo('glow', G.sph, cols[i % cols.length], [p[0], p[1] - 0.05, p[2]], size); }); };
export type FenceP = {w?: number; h?: number; style?: 'rail' | 'picket' | 'iron'; col?: string; base?: string};
/** rail = low wall with bars, picket = white pointed boards, iron = tall bars */
export const buildFence = (b: Build, o: FenceP) => { const {w = 4, style = 'rail'} = o, h = o.h ?? (style === 'iron' ? 2 : style === 'picket' ? 1 : 1.3), col = o.col ?? (style === 'picket' ? '#efe6d4' : style === 'iron' ? '#2a2830' : '#2f6f73'), base = o.base ?? '#f1e8d6';
  if (style === 'picket') { const n = Math.round(w / 0.32); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; b.box(col, [x, h * 0.45, 0], [0.19, h * 0.9, 0.05]); b.geo('col', G.gable, col, [x, h * 0.9, 0], [0.19, h * 0.1, 0.05]); } for (const y of [0.3, 0.7]) b.box(shade(col, 0.88), [0, h * y, -0.05], [w, 0.08, 0.05]); return; }
  const wall = style === 'rail' ? h * 0.46 : 0.3; b.box(base, [0, wall / 2, 0], [w, wall, 0.18], undefined, 'pat:plaster'); b.box(shade(base, 0.8), [0, wall + 0.02, 0], [w + 0.04, 0.07, 0.24]);
  const n = Math.round(w / 0.26); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; b.box(col, [x, (wall + h) / 2, 0], [0.045, h - wall, 0.045]); if (style === 'iron') b.geo('col', G.cone, col, [x, h + 0.07, 0], [0.09, 0.16, 0.09]); } for (const y of [wall + 0.14, h - 0.06]) b.box(col, [0, y, 0], [w, 0.055, 0.075]); };
/** two pillars and an arch with a name board */
export const buildArch = (b: Build, o: {w?: number; h?: number; col?: string; trim?: string; sign?: string}) => { const {w = 4.4, h = 3.6, col = '#d8382c', trim = '#f6f0e4', sign} = o;
  for (const s of [-1, 1]) { const x = s * w / 2; b.box(col, [x, h / 2, 0], [0.5, h, 0.5]); b.box(shade(trim, 0.9), [x, 0.2, 0], [0.66, 0.4, 0.66]); b.box(trim, [x, h + 0.1, 0], [0.62, 0.24, 0.62]); b.geo('col', G.pyramid, col, [x, h + 0.5, 0], [0.56, 0.6, 0.56]); }
  b.box(trim, [0, h - 0.2, 0], [w + 0.5, 0.62, 0.3]); if (sign) b.sign(sign, [0, h - 0.2, 0.17], w - 0.7, 0.44, {bg: col, fg: trim}); else b.box(col, [0, h - 0.2, 0.16], [w + 0.1, 0.4, 0.03]); };
/** stone pillars with lamps and an iron gate between them */
export const buildGate = (b: Build, o: {w?: number; h?: number}) => { const {w = 3, h = 2.3} = o; for (const s of [-1, 1]) { const x = s * (w / 2 + 0.3); b.box('#8d8578', [x, h / 2, 0], [0.6, h, 0.6], undefined, 'pat:brick'); b.box('#a8a090', [x, h + 0.07, 0], [0.76, 0.14, 0.76]); b.geo('glow', G.sph, '#f2c878', [x, h + 0.34, 0], 0.36); }
  b.at([0, 0, 0], 0, () => { const n = Math.round(w / 0.2); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n, H = h * (0.78 + 0.16 * Math.cos((x / w) * Math.PI)); b.box('#24222c', [x, H / 2 + 0.05, 0], [0.045, H, 0.045]); b.geo('col', G.cone, '#24222c', [x, H + 0.12, 0], [0.09, 0.16, 0.09]); } for (const y of [0.3, h * 0.66]) b.box('#24222c', [0, y, 0], [w, 0.06, 0.07]); }); };

export type BenchP = {w?: number; h?: number; back?: boolean; col?: string};
export const buildBench = (b: Build, o: BenchP) => { const {w = 1.6, h = 0.42, back = true, col = '#8a5a32'} = o; for (const z of [-0.14, 0.02, 0.18]) b.box(col, [0, h - 0.03, z], [w, 0.06, 0.14]); for (const s of [-1, 1]) { const x = s * (w / 2 - 0.16); b.box('#3a3a44', [x, (h - 0.06) / 2, 0.02], [0.07, h - 0.06, 0.4]); if (back) b.box('#3a3a44', [x, h + 0.2, -0.24], [0.06, 0.5, 0.05], [-0.12, 0, 0]); }
  if (back) for (const y of [0.16, 0.36]) b.box(col, [0, h + y, -0.2 - y * 0.12], [w, 0.13, 0.04], [-0.12, 0, 0]); };
export type Goods = 'melon' | 'orange' | 'chili' | 'carrot' | 'cabbage' | 'banana' | 'mixed';
const GOOD: Record<Exclude<Goods, 'mixed'>, [string, V3]> = {melon: ['#3f8a3a', [0.34, 0.28, 0.28]], orange: ['#f29a2a', [0.15, 0.14, 0.15]], chili: ['#d8382c', [0.09, 0.07, 0.2]], carrot: ['#f08a2a', [0.08, 0.08, 0.24]], cabbage: ['#8ac05a', [0.22, 0.2, 0.22]], banana: ['#f2c84a', [0.12, 0.1, 0.26]]};
const heap = (b: Build, g: Goods, x0: number, x1: number, y: number, z0: number, z1: number, r: () => number) => { const k = g === 'mixed' ? pick(r, Object.keys(GOOD) as Exclude<Goods, 'mixed'>[]) : g, [c, s] = GOOD[k], nx = Math.max(1, Math.floor((x1 - x0) / (s[0] * 0.98))), nz = Math.max(1, Math.floor((z1 - z0) / (s[2] * 0.95)));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.geo('col', G.lowSph, r() < 0.3 ? shade(c, 0.85) : c, [x0 + (i + 0.5) * (x1 - x0) / nx, y + s[1] * 0.4 + r() * 0.03, z0 + (j + 0.5) * (z1 - z0) / nz], s, [0, r() * 0.6, 0]); };
export type StallP = {w?: number; h?: number; goods?: Goods; awning?: string; sign?: string; seed?: number};
/** a market stall: counter with sloping trays of goods, four posts, a striped awning; h = the counter */
export const buildStall = (b: Build, o: StallP) => { const {w = 2, h = 0.78, goods = 'mixed', awning = '#2f6f73', sign, seed = 1} = o, r = rng(seed); b.box('#a87a48', [0, h / 2, 0], [w, h, 0.8], undefined, 'pat:planks'); b.box('#7a5432', [0, h, 0], [w + 0.08, 0.06, 0.88]);
  const n = Math.max(2, Math.round(w / 0.7)), k = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * k; b.box('#8a6a42', [x, h + 0.08, 0.05], [k * 0.92, 0.12, 0.7]); heap(b, goods, x - k * 0.4, x + k * 0.4, h + 0.13, -0.24, 0.36, r); }
  for (const s of [-1, 1]) { b.box('#5a3a22', [s * w / 2, 1.12, -0.42], [0.07, 2.24, 0.07]); b.box('#5a3a22', [s * w / 2, 0.98, 0.42], [0.07, 1.96, 0.07]); } b.box('#5a3a22', [0, 2.2, -0.42], [w, 0.06, 0.06]);
  b.at([0, 0, -0.5], 0, () => awningOn(b, 0, 2.3, 0, w + 0.3, 1.25, awning)); if (sign) b.sign(sign, [0, h * 0.56, 0.44], w * 0.7, 0.32, {bg: awning});
  for (let i = 0; i < 4; i++) { const x = -w / 2 + 0.3 + i * (w - 0.6) / 3; b.bar('#3a3038', [x, 2.18, -0.3], [x, 1.95, -0.3], 0.015); b.geo('col', G.lowSph, pick(r, ['#f2c84a', '#c8352c', '#8ac05a']), [x, 1.85, -0.3], [0.16, 0.26, 0.16]); } };
export const buildCrates = (b: Build, o: {goods?: Goods; seed?: number; sack?: boolean}) => { const {goods = 'carrot', seed = 1, sack = true} = o, r = rng(seed); [[0, 0], [0.62, 0], [0.3, 0.36]].forEach(([x, y], i) => { const c = i % 2 ? '#7a5432' : '#a87a48'; b.box(shade(c, 0.6), [x, y + 0.17, 0], [0.5, 0.3, 0.36]); for (const q of [0.08, 0.2, 0.31]) b.box(c, [x, y + q, 0], [0.56, 0.085, 0.42]); heap(b, goods, x - 0.24, x + 0.24, y + 0.33, -0.17, 0.17, r); });
  if (sack) { b.geo('col', G.sph, '#d8c8a0', [-0.55, 0.26, 0.08], [0.5, 0.6, 0.42]); b.geo('col', G.pot, '#c8b48a', [-0.55, 0.56, 0.08], [0.24, 0.12, 0.22]); } };
/** a free-standing board on two legs */
export const buildBillboard = (b: Build, o: {text?: string; w?: number; h?: number; y?: number; bg?: string; fg?: string}) => { const {text = 'INFO', w = 2.2, h = 0.8, y = 1.4, bg, fg} = o; for (const s of [-1, 1]) b.box('#5a5a64', [s * w * 0.36, (y + h / 2) / 2, -0.05], [0.08, y + h / 2, 0.08]); b.sign(text, [0, y, 0.02], w, h, {bg, fg}); };
/** a wooden sailing boat, bow toward +x; stands in the water at y = 0 */
export const buildBoat = (b: Build, o: {l?: number; hull?: string; sail?: string; trim?: string}) => { const {l = 7, hull = '#2f6f73', sail = '#f4ead6', trim = '#e2a640'} = o, k = l / 7;
  for (const [y, w, L, c] of [[0.12, 1.3, 0.76, shade(hull, 0.75)], [0.5, 1.7, 0.86, hull], [0.86, 1.9, 0.94, hull]] as const) { b.box(c, [-0.3 * k, y * k, 0], [l * L - 1.4 * k, 0.4 * k, w * k]); b.at([(l * L / 2 - 1 * k), y * k, 0], 0, () => b.geo('col', G.gable, c, [0, 0, 0], [w * k, 1.5 * k, 0.4 * k], [Math.PI / 2, 0, -Math.PI / 2])); }
  b.box(trim, [-0.3 * k, 1.09 * k, 0], [l * 0.94 - 1.4 * k, 0.08 * k, 1.96 * k]); b.box('#c8a070', [-1.9 * k, 1.5 * k, 0], [1.6 * k, 0.8 * k, 1.2 * k]); b.box(trim, [-1.9 * k, 1.94 * k, 0], [1.8 * k, 0.09 * k, 1.4 * k]); b.bar('#5a3a2a', [2.2 * k, 1.1 * k, 0], [4.3 * k, 1.75 * k, 0], 0.1 * k);
  for (const x of [-0.6, 1.3]) { b.bar('#5a3a2a', [x * k, 0.9 * k, 0], [x * k, 5.4 * k, 0], 0.13 * k); b.geo('col', G.sail, sail, [(x + 0.1) * k, 1.8 * k, 0], [1.6 * k, 3.2 * k, 0.04 * k]); b.bar('#5a3a2a', [x * k, 1.72 * k, 0], [(x + 1.75) * k, 1.72 * k, 0], 0.07 * k); } };
/** a horse with a saddle, nose toward +x, about 1.5 m at the back */
export const buildHorse = (b: Build, o: {col?: string; mane?: string}) => { const {col = '#7a5038', mane = '#3a2420'} = o; b.geo('col', G.sph, col, [0, 1.12, 0], [1.5, 0.72, 0.62]); b.geo('col', G.sph, col, [0.5, 1.2, 0], [0.7, 0.72, 0.56]); b.geo('col', G.sph, col, [-0.52, 1.2, 0], [0.72, 0.7, 0.6]);
  b.bar(col, [0.62, 1.25, 0], [1.02, 1.82, 0], 0.34); b.geo('col', G.sph, col, [1.18, 1.84, 0], [0.58, 0.3, 0.28], [0, 0, -0.45]); b.geo('col', G.sph, shade(col, 0.75), [1.38, 1.72, 0], [0.24, 0.22, 0.22]); for (const s of [-1, 1]) { b.geo('col', G.cone, col, [1.0, 2.04, s * 0.09], [0.1, 0.2, 0.08]); b.geo('col', G.sph, '#241726', [1.2, 1.9, s * 0.135], [0.06, 0.07, 0.03]); }
  for (let i = 0; i < 6; i++) b.geo('col', G.sph, mane, [0.5 + i * 0.09, 1.5 + i * 0.1, 0], [0.2, 0.22, 0.12]); b.bar(mane, [-0.84, 1.3, 0], [-1.06, 0.62, 0], 0.15);
  for (const [x, z, k] of [[0.5, 0.17, 0.03], [0.44, -0.17, -0.05], [-0.5, 0.18, 0.02], [-0.58, -0.18, -0.04]]) { b.bar(col, [x, 1.0, z], [x + k, 0.5, z], 0.2); b.bar(shade(col, 0.85), [x + k, 0.55, z], [x + k * 1.6, 0.08, z], 0.13); b.cyl(mane, [x + k * 1.6, 0.06, z], 0.17, 0.12); }
  b.box('#7a2f2a', [-0.02, 1.46, 0], [0.56, 0.06, 0.66]); b.geo('col', G.sph, '#5a3420', [-0.02, 1.52, 0], [0.5, 0.16, 0.4]); b.box('#5a3420', [-0.02, 1.12, 0], [0.07, 0.74, 0.68]); };

export const StreetLamp = asset('lamp', buildStreetLamp), Pole = asset('pole', buildPole), Wires = asset('wires', buildWires), Lights = asset('lights', buildLights), Fence = asset<FenceP>('fence', buildFence), Arch = asset('arch', buildArch), Gate = asset('gate', buildGate);
export const Bench = asset<BenchP>('bench', buildBench), Stall = asset<StallP>('stall', buildStall), Crates = asset('crates', buildCrates), Billboard = asset('billboard', buildBillboard), Horse = asset('horse', buildHorse), Pennants = asset('pennants', buildPennants);
const BoatStill = asset('boat', buildBoat);
/** f = the frame: the boat rides the water */
export const Boat: React.FC<Place & {l?: number; hull?: string; sail?: string; trim?: string; f?: number}> = ({p = [0, 0, 0], ry = 0, s = 1, f = 0, ...o}) => <group position={[p[0], p[1] + 0.05 * Math.sin(f * 0.05 + p[0]), p[2]]} rotation={[0, ry, 0.012 * Math.sin(f * 0.04 + p[0])]} scale={s}><BoatStill {...o} /></group>;
export {Merged};
