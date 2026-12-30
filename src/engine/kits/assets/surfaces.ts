// What the assets tell the gates (kits/registry.ts): where things rest and people sit. Used for a stage that lists its pieces in `assets`, and by kits that
// put pieces down themselves: supports: () => assetSupports([{kind: 'bench', p: [1, 0, 3]}]).
import {registerKit, type Support} from '../registry';
import type {AssetP} from './index';

/** in the piece's own place: front toward +z */
type Local = {kind: 'top' | 'seat' | 'wall'; x: [number, number]; z: [number, number]; y: number; y1?: number};
const n = (v: unknown, d: number) => (typeof v === 'number' ? v : d);
const slab = (w: number, d: number, y: number, kind: 'top' | 'seat' = 'top', z = 0): Local => ({kind, x: [-w / 2, w / 2], z: [z - d / 2, z + d / 2], y});
const face = (w: number, y1: number, z = 0, y = 0): Local => ({kind: 'wall', x: [-w / 2, w / 2], z: [z - 0.03, z + 0.12], y, y1});
/** surfaces of a piece, in metres; a kind that is missing here has none (trees, clouds, signs) */
const SURFACES: Partial<Record<AssetP['kind'], (o: any) => Local[]>> = {
  bench: (o) => [slab(n(o.w, 1.6), 0.46, n(o.h, 0.42), 'seat', 0.02), slab(n(o.w, 1.6), 0.46, n(o.h, 0.42), 'top', 0.02)],
  table: (o) => [slab(n(o.w, 1), o.round ? n(o.w, 1) : n(o.d, 0.7), n(o.h, 0.62))], lowtable: (o) => [slab(n(o.w, 1.2), o.round ? n(o.w, 1.2) : n(o.d, 0.7), n(o.h, 0.32))],
  stall: (o) => [slab(n(o.w, 2), 0.88, n(o.h, 0.78) + 0.14)], crates: () => [{kind: 'top', x: [-0.28, 0.9], z: [-0.21, 0.21], y: 0.4}], cabinet: (o) => [slab(n(o.w, 0.9), n(o.d, 0.5), n(o.h, 1.1) + 0.025)],
  shelf: (o) => { const w = n(o.w, 1.6), h = n(o.h, 1.7), d = n(o.d, 0.36), L = n(o.levels, 4); return Array.from({length: L + 1}, (_, i) => slab(w, d, 0.12 + i * (h - 0.1) / L, 'top', d / 2)); },
  lidbox: (o) => (n(o.open, 0) > 0.05 ? [] : [slab(n(o.w, 0.5), n(o.d, 0.34), n(o.h, 0.3) + 0.073)]), tin: (o) => (n(o.open, 0) > 0.02 ? [] : [slab(n(o.r, 0.11) * 2, n(o.r, 0.11) * 2, n(o.h, 0.2) + 0.03)]),
  pedestal: (o) => (o.on === 'none' ? [slab(0.52, 0.52, n(o.h, 1) + 0.005)] : []), fireplace: (o) => [slab(n(o.w, 1.9) + 0.26, 0.73, n(o.h, 1.35) + 0.105, 'top', 0.3)],
  door: (o) => (n(o.open, 0) > 0.05 ? [] : [face(n(o.w, 0.95), n(o.h, 1.95), 0.05)]), wall: (o) => [face(n(o.w, 4), n(o.h, 3))], house: (o) => [face(n(o.w, 5), n(o.h, 2.8))], shop: (o) => [face(n(o.w, 4.6), 3.2)], fence: (o) => [slab(n(o.w, 4), 0.2, o.style === 'picket' ? 1 : o.style === 'iron' ? 2 : n(o.h, 1.3))],
};
/** the same surfaces out in the set: placed, turned, scaled. A piece at an odd angle counts with the box around it */
export const assetSupports = (list: AssetP[] = []): Support[] => list.flatMap((a) => { const {p = [0, 0, 0], ry = 0, s = 1} = a as {p?: [number, number, number]; ry?: number; s?: number}, c = Math.cos(ry), q = Math.sin(ry);
  return (SURFACES[a.kind]?.(a) ?? []).map((u) => { const P = u.x.flatMap((x) => u.z.map((z) => [p[0] + s * (x * c + z * q), p[2] + s * (z * c - x * q)])), X = P.map((k) => k[0]), Z = P.map((k) => k[1]);
    return {kind: u.kind, x: [Math.min(...X), Math.max(...X)], z: [Math.min(...Z), Math.max(...Z)], y: p[1] + u.y * s, ...(u.y1 === undefined ? {} : {y1: p[1] + u.y1 * s})} as Support; }); });

registerKit<AssetP[]>({id: 'assets', key: 'assets', partial: true, supports: assetSupports});
