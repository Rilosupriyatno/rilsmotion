// LAB effects: everything drawn as a tapering stroke (bolts, curl ribbons, gather lines, sparks) goes into ONE dynamic mesh.
import * as THREE from 'three';
import {hash, curl3} from './noise';
import type {V3} from '../../core/clock';

const MAXV = 24000, a = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Vector3();
export class Ribbons {
  readonly geo = new THREE.BufferGeometry();
  private p = new Float32Array(MAXV * 3); private c = new Float32Array(MAXV * 4); private e = new Float32Array(MAXV * 2); private ix = new Uint32Array(MAXV * 3); private n = 0; private m = 0;
  constructor() {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.geo.setAttribute('tint', new THREE.BufferAttribute(this.c, 4)); this.geo.setAttribute('edge', new THREE.BufferAttribute(this.e, 2)); this.geo.setIndex(new THREE.BufferAttribute(this.ix, 1));
  }
  begin() { this.n = this.m = 0; }
  end() { for (const k of ['position', 'tint', 'edge']) this.geo.attributes[k].needsUpdate = true; this.geo.index!.needsUpdate = true; this.geo.setDrawRange(0, this.m); }
  /** w = half width in metres at u 0..1; core = share of the width that is white-hot */
  add(P: V3[], w: (u: number) => number, col: THREE.Color, alpha: number | ((p: V3) => number), core: number, eye: THREE.Vector3) {
    const k = P.length; if (k < 2 || this.n + k * 2 > MAXV || alpha === 0) return; const o = this.n;
    for (let i = 0; i < k; i++) {
      const A = P[Math.max(0, i - 1)], B = P[Math.min(k - 1, i + 1)]; a.set(...P[i]); t.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); c.copy(eye).sub(a); s.crossVectors(t, c).normalize().multiplyScalar(w(i / (k - 1)));
      const al = typeof alpha === 'number' ? alpha : alpha(P[i]); for (const g of [-1, 1]) { const v = this.n++; this.p.set([a.x + s.x * g, a.y + s.y * g, a.z + s.z * g], v * 3); this.c.set([col.r, col.g, col.b, al], v * 4); this.e.set([g, core], v * 2); }
      if (i) { const q = o + i * 2; this.ix.set([q - 2, q - 1, q, q, q - 1, q + 1], this.m); this.m += 6; }
    }
  }
}

/** BRANCHING BOLT: midpoint displacement, forks peel off at 20-50 deg and get thinner and shorter. Same seed = same bolt. */
export function bolt(A: V3, B: V3, seed: number, jag: number, forks: number, depth = 0): {pts: V3[]; w: number}[] {
  let P: V3[] = [A, B]; const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), n = depth ? 4 : 6; let amp = L * jag;
  for (let k = 0; k < n; k++) { const Q: V3[] = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], h = seed * 13.7 + k * 91.3 + i * 7.1;
    Q.push([(p[0] + q[0]) / 2 + (hash(h) - 0.5) * amp, (p[1] + q[1]) / 2 + (hash(h + 1.7) - 0.5) * amp * 0.6, (p[2] + q[2]) / 2 + (hash(h + 3.1) - 0.5) * amp * 0.5], q); } P = Q; amp *= 0.54; }
  const out = [{pts: P, w: Math.pow(0.5, depth)}];
  if (depth < 2) for (let b = 0; b < forks; b++) { const h = seed * 5.3 + b * 23.9 + depth * 71, i = Math.floor((0.12 + 0.7 * (b + hash(h)) / forks) * (P.length - 1)), p = P[i], d = L * (0.22 + 0.25 * hash(h + 2)), g = (b % 2 ? 1 : -1) * (0.35 + 0.5 * hash(h + 4)), dx = (B[0] - A[0]) / L, dy = (B[1] - A[1]) / L, dz = (B[2] - A[2]) / L;
    out.push(...bolt(p, [p[0] + (dx * Math.cos(g) - dy * Math.sin(g)) * d, p[1] + (dx * Math.sin(g) + dy * Math.cos(g)) * d, p[2] + dz * d], h + 0.5, jag * 1.1, Math.max(1, Math.floor(forks / 2)), depth + 1)); }
  return out;
}
/** CURL RIBBON: a point let go in the flow and followed for `len` steps; `pull` > 0 keeps it circling the axis through `o` */
export function strand(o: V3, i: number, T: number, len: number, radius: number, rise: number, orbit: number): V3[] {
  const life = 46, age = (T + hash(i * 4.4) * life) % life, born = Math.floor((T + hash(i * 4.4) * life) / life), h = i * 9.7 + born * 3.3, g = hash(h) * Math.PI * 2, r = radius * (0.45 + 0.55 * hash(h + 1));
  let p: V3 = [Math.cos(g) * r, (rise > 0 ? 0.05 : 0.2) + 0.9 * hash(h + 2) * (orbit ? 1 : 0.5), Math.sin(g) * r]; const P: V3[] = [], from = Math.max(0, age - len);
  for (let k = 0; k <= age; k++) { if (k >= from) P.push([o[0] + p[0], o[1] + p[1], o[2] + p[2]]);
    const c = curl3(p[0] * 1.3 + i * 0.13, p[1] * 1.3 - k * 0.004, p[2] * 1.3 + 7), q = Math.hypot(p[0], p[2]) + 1e-3, sw = orbit * 0.05, back = orbit * 0.12 * (q - r);
    p = [p[0] + c[0] * 0.024 - p[2] / q * sw - p[0] / q * back, Math.max(0.03, p[1] + c[1] * 0.018 + rise), p[2] + c[2] * 0.024 + p[0] / q * sw - p[2] / q * back]; }
  return P;
}
export const strandFade = (T: number, i: number) => { const u = ((T + hash(i * 4.4) * 46) % 46) / 46; return Math.min(1, u * 6) * Math.min(1, (1 - u) * 4); };
