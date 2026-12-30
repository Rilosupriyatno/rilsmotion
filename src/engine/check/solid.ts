// Solids for solids.ts. The gates know boxes along the axes, [x0, x1, y0, y1, z0, z1, name]; a building that stands at an angle is cut into thin slices of those.
//   import {turnedBox} from '../../engine/check/solid';
//   export const SOLIDS = [...turnedBox('shop', [0.75, 4.2], [3, 0.2], -0.7), ...turnedBox('stall', [-2, 3], [1.4, 0.8], 0.4, [0, 1.1])];
// Pure data, no imports: solids.ts is read by the gates while they load.
export type Solid = [number, number, number, number, number, number, string];
/** a box turned by `ry` (three.js rotation.y, radians) round its centre [x, z]. size = [width along its own x, depth along its own z], y = [bottom, top].
 *  The slices are at most `step` m wide and never smaller than the box: a corner may stick out by up to one step. A wall with a door: one turnedBox left of it, one right */
export function turnedBox(name: string, at: [number, number], size: [number, number], ry: number, y: [number, number] = [0, 3], step = 0.1): Solid[] {
  const c = Math.cos(ry), s = Math.sin(ry), [w, d] = [size[0] / 2, size[1] / 2], P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [at[0] + u * c + v * s, at[1] - u * s + v * c]);
  const span = (k: number) => [Math.min(...P.map((p) => p[k])), Math.max(...P.map((p) => p[k]))], a = span(0)[1] - span(0)[0] >= span(1)[1] - span(1)[0] ? 0 : 1, b = 1 - a, [lo, hi] = span(a), n = Math.max(1, Math.ceil((hi - lo) / step)), out: Solid[] = [];
  for (let i = 0; i < n; i++) { const p0 = lo + (hi - lo) * i / n, p1 = lo + (hi - lo) * (i + 1) / n, q: number[] = [];
    P.forEach((A, k) => { const B = P[(k + 1) % 4]; if (A[a] >= p0 && A[a] <= p1) q.push(A[b]); for (const x of [p0, p1]) if ((A[a] - x) * (B[a] - x) < 0) q.push(A[b] + (B[b] - A[b]) * (x - A[a]) / (B[a] - A[a])); });
    if (q.length) { const r = [Math.min(...q), Math.max(...q)]; out.push(a === 0 ? [p0, p1, y[0], y[1], r[0], r[1], name] : [r[0], r[1], y[0], y[1], p0, p1, name]); } }
  return out;
}
