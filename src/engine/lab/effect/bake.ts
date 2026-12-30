// LAB effects: the two "simulations", computed once per page with fixed seeds and kept as small data textures. No files, no media in git.
import * as THREE from 'three';
import {curl3, hash, noise3} from './noise';

const tex = (d: Uint8Array, n: number) => { const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, n, n, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const b8 = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255);

/** FLIPBOOK: a 4 x 4 sheet, 16 drawings of one burst. 46 blobs are thrown out and carried by curl noise. R = density, G = light from the upper
 *  left, B = heat. The shader cuts the smooth density at a level, so a 128 px cell still gives a sharp cel edge at any size. */
let sheetT: THREE.DataTexture | null = null;
export function burstSheet(): THREE.DataTexture {
  if (sheetT) return sheetT; const C = 128, N = C * 4, d = new Uint8Array(N * N * 4), n = 46;
  const P = Array.from({length: n}, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / n); return {x: Math.cos(a) * 0.1 * r, y: Math.sin(a) * 0.1 * r, vx: Math.cos(a) * (0.08 + 0.92 * hash(i)), vy: Math.sin(a) * (0.08 + 0.92 * hash(i)) + 0.12, s: 0.055 + 0.075 * hash(i + 50), l: 0.65 + 0.35 * hash(i + 90)}; });
  for (let k = 0; k < 16; k++) {
    const u = k / 15, F = new Float32Array(C * C), Q = new Float32Array(C * C);
    for (const p of P) {
      const v = 0.135 * Math.pow(1 - u, 2.2), c = curl3(p.x * 2.2 + 9, p.y * 2.2 + 4, u * 1.5); p.x += p.vx * v + c[0] * 0.012; p.y += p.vy * v + c[1] * 0.012 + 0.012 * u;
      const life = Math.max(0, 1 - Math.pow(u / p.l, 2.4)), R = p.s * (0.75 + 1.35 * Math.sqrt(u)) * Math.sqrt(life); if (R < 0.01) continue;
      const X = (p.x * 0.5 + 0.5) * C, Y = (p.y * 0.5 + 0.42) * C, rr = R * C * 0.95, x0 = Math.max(1, Math.floor(X - rr)), x1 = Math.min(C - 2, Math.ceil(X + rr)), y0 = Math.max(1, Math.floor(Y - rr)), y1 = Math.min(C - 2, Math.ceil(Y + rr));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = 1 - ((x - X) ** 2 + (y - Y) ** 2) / (rr * rr); if (q > 0) { const w = q * q; F[y * C + x] += w * 0.75; Q[y * C + x] = Math.max(Q[y * C + x], q * (0.55 - 0.55 * (x - X) / rr * 0.8 + 0.55 * (y - Y) / rr)); } }
    }
    const ox = (k % 4) * C, oy = (3 - Math.floor(k / 4)) * C;
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const i = y * C + x, o = ((oy + y) * N + ox + x) * 4, e = noise3(x / 13, y / 13, k * 0.35);
      d[o] = b8(F[i] * 0.62 - u * u * 0.5 * e); d[o + 1] = b8(Q[i]); d[o + 2] = b8((F[i] * 0.34 + 0.35 * (e - 0.35)) * Math.max(0, 1 - u * 1.7)); d[o + 3] = 255; }
  }
  return (sheetT = tex(d, N));
}

/** FROST: when the ice reaches each point (0 at the seed, 1 at the rim). Ferns = six-fold branches walked outward from the seed; plates =
 *  Voronoi cells that freeze one by one, so the front is made of facets. R = fern arrival (a little wider than the line), G = plate arrival,
 *  B = fern line (anti-aliased), A = plate edge. */
let frostT: THREE.DataTexture | null = null;
export function frostMap(): THREE.DataTexture {
  if (frostT) return frostT; const N = 1024, R = new Float32Array(N * N).fill(1), L = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  const dot = (x: number, y: number, r: number, t: number) => { const X = (x * 0.5 + 0.5) * N, Y = (y * 0.5 + 0.5) * N, q = r + 3;
    for (let j = Math.floor(Y - q); j <= Y + q; j++) for (let i = Math.floor(X - q); i <= X + q; i++) if (i >= 0 && j >= 0 && i < N && j < N) { const k = Math.hypot(i - X, j - Y), o = j * N + i; if (k <= q) R[o] = Math.min(R[o], t); L[o] = Math.max(L[o], Math.min(1, Math.max(0, r + 0.7 - k) / 1.4)); } };
  const grow = (x: number, y: number, a: number, len: number, t: number, lv: number, id: number) => {
    const st = 0.0022, n = Math.floor(len / st), gap = Math.floor([0.1, 0.055, 1][lv] / st);
    for (let i = 0; i < n; i++) { a += (noise3(id * 3.1, i * 0.02, 2) - 0.5) * 0.007; x += Math.cos(a) * st; y += Math.sin(a) * st; t += st; if (x * x + y * y > 0.92) return; dot(x, y, [4.6, 2.9, 1.8][lv] * (1 - 0.75 * i / n) + 0.5, Math.min(0.97, t));
      if (lv < 2 && i && i % gap === 0) for (const s of [-1, 1]) if (hash(id * 7 + i + s) > 0.1) grow(x, y, a + s * Math.PI / 3, (len - i * st) * (lv ? 0.34 : 0.40) * (0.7 + 0.5 * hash(id * 3 + i + s)), t, lv + 1, id * 5 + i + s); }
  };
  for (let i = 0; i < 6; i++) grow(0, 0, i * Math.PI / 3 + 0.2 * (hash(i + 3) - 0.5) + 0.2, 0.72 + 0.24 * hash(i + 11), 0.01, 0, i + 1);
  const G = 13, cx = (i: number, j: number) => (i + 0.12 + 0.76 * hash(i * 13.7 + j * 57.3)) / G, cy = (i: number, j: number) => (j + 0.12 + 0.76 * hash(i * 41.1 + j * 9.7 + 5)) / G;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, I = Math.floor(u * G), J = Math.floor(v * G); let a = 9, b = 9, ai = 0, aj = 0;
    for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const q = Math.hypot(u - cx(i, j), v - cy(i, j)); if (q < a) { b = a; a = q; ai = i; aj = j; } else if (q < b) b = q; }
    const o = (y * N + x) * 4, r = 2 * Math.hypot(cx(ai, aj) - 0.5, cy(ai, aj) - 0.5), t = r * 1.02 + 0.07 + 0.16 * (hash(ai * 3.3 + aj * 17.9) - 0.5);
    d[o] = b8(R[y * N + x]); d[o + 1] = b8(r > 0.9 ? 1 : Math.min(t, 0.985)); d[o + 2] = b8(L[y * N + x]); d[o + 3] = b8((b - a) * G * 1.6); }
  return (frostT = tex(d, N));
}
