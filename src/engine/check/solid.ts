// Solids for solids.ts. The gates know boxes along the axes, [x0, x1, y0, y1, z0, z1, name]; a building that stands at an angle is cut into thin slices of those.
//   import {turnedBox} from '../../engine/check/solid';
//   export const SOLIDS = [...turnedBox('shop', [0.75, 4.2], [3, 0.2], -0.7), ...turnedBox('stall', [-2, 3], [1.4, 0.8], 0.4, [0, 1.1])];
// Pure data, no imports: solids.ts is read by the gates while they load. Who asks which of them are there in a frame: core/solids.ts.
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

/** when something is there. Story frames (`from` included, `to` not) and / or beats by name; or a function of the story frame. No `when` = the whole act */
export type When = {from?: number; to?: number; shots?: string[]} | ((f: number) => boolean);
/** solids that are only there for a while: a door until it opens, a crate that lands, a car of one beat. Everything that reads SOLIDS and LOGIC_SOLIDS asks for the frame it looks at.
 *    const LEAF: Solid[] = [[1.2, 1.3, 0, 2, 4, 5, 'door']], OPEN = S('knock') + 40;
 *    export const SOLIDS = [...WALLS, ...during({to: OPEN}, ...LEAF)];
 *  Twice round the same solid: both must hold. (The condition travels behind the name, so the type stays the plain box) */
export const during = (when: When, ...boxes: Solid[]): Solid[] => boxes.map((b) => [...b, when] as unknown as Solid);
/** the conditions of a solid, [] = always there */
export const whens = (b: Solid): When[] => (b as unknown as unknown[]).slice(7) as When[];

/** where a blow lands on a solid: the point of its side that faces `at`, at the depth `at` stands on and `y` metres high. For `target` of punchCombo and gesture:
 *  punchCombo(HERO, AT, f0, {target: faceOf(LEAF, AT, 1.1)}). Moves, picture and gates then share one door. Several boxes (turnedBox) count as one */
export function faceOf(boxes: Solid[], at: [number, number, number], y = 1): [number, number, number] {
  const hit = boxes.filter((b) => at[2] >= b[4] - 0.02 && at[2] <= b[5] + 0.02 && y >= b[2] && y <= b[3]).map((b) => Math.min(b[1], Math.max(b[0], at[0]))).sort((a, b) => Math.abs(a - at[0]) - Math.abs(b - at[0]));
  if (!hit.length) throw new Error(`faceOf: nothing of '${boxes[0]?.[6] ?? '?'}' is at z ${at[2]}, ${y} m high: a blow goes along x, so stand level with it`);
  return [hit[0], y, at[2]];
}
/** the same solids as surfaces for OWN_SUPPORTS (gate FLOAT): things rest on top and hang on the sides, as long as the solid is there.  OWN_SUPPORTS = () => surfacesOf(...during({to: OPEN}, ...LEAF)) */
export const surfacesOf = (...boxes: Solid[]): {kind: 'top' | 'wall'; x: [number, number]; z: [number, number]; y: number; y1?: number; when?: When[]}[] => boxes.flatMap((b) => { const w = whens(b), when = w.length ? {when: w} : {};
  return [{kind: 'top' as const, x: [b[0], b[1]], z: [b[4], b[5]], y: b[3], ...when}, {kind: 'wall' as const, x: [b[0] - 0.15, b[1] + 0.15], z: [b[4], b[5]], y: b[2], y1: b[3], ...when}]; });
