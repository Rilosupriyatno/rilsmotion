// LAB camera maths: pure functions of (options, time). No randomness: the noise is hashed from the frame clock, so a frame looks the
// same however often, in whatever order and at whatever shutter offset it is rendered.
import {LAB_KEYS, list, type CamLabOpts, type Rack} from './options';
import type {Setup} from '../../camera/takes_api';

const cl01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = cl01(x); return u * u * u * (u * (6 * u - 15) + 10); };

/** blur at infinity of a key with a rack: the everyday values are too soft-spoken for a focus pull to read */
export const RACK_DOF = 60;
/** a key as the camera runs it. Off: without its lab options. On: presets become the engine's own fields. A key that uses none is returned as is */
export function labSetup(s: Setup, on: boolean): Setup {
  if (!LAB_KEYS.some((k) => s[k] !== undefined)) return s;
  if (!on) { const o = {...s}; for (const k of LAB_KEYS) delete o[k]; return o; }
  const o = {...s};
  if (s.dollyZoom) {   // the solver already re-solves the distance for every fov; the preset removes whatever else would change the size
    const [a, b] = s.dollyZoom === 'in' ? [22, 64] : s.dollyZoom === 'out' ? [64, 22] : s.dollyZoom;
    o.fov = a; o.fov1 = b; o.push = 1; o.pushIn = undefined; o.arc = s.arc ?? 0; o.settle = [0, 0.01];
  }
  if (s.pushIn !== undefined || s.truck !== undefined) { o.arc = s.arc ?? 0; o.settle = s.settle ?? [0, 0.01]; }
  if (s.truck !== undefined && s.push === undefined) o.push = 1;
  if (s.rack) o.dof = s.dof ?? RACK_DOF;
  return o;
}

// ---------- noise ----------
const hash = (n: number, seed: number) => { let h = Math.imul(n ^ Math.imul(seed, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 2147483647.5 - 1; };
/** smooth noise in -1..1; x in periods */
export const noise = (x: number, seed: number) => { const i = Math.floor(x); return hash(i, seed) + (hash(i + 1, seed) - hash(i, seed)) * smooth(x - i); };

// ---------- operator: shake + handheld ----------
/** offsets of the operator: x / y = aim in px on the 1920-high frame, roll in deg, tx / ty = the body's sway as a share of the subject distance */
export type Operator = {x: number; y: number; roll: number; tx: number; ty: number};
export function operatorAt(keys: Setup[], hand: number, rt: number): Operator | null {
  const o: Operator = {x: 0, y: 0, roll: 0, tx: 0, ty: 0}; let any = false;
  if (hand > 0) { any = true;   // breath and weight shift (slow), muscle correction (mid), tremor (barely)
    const n = (s: number) => 16 * noise(rt * 0.55, s) + 5 * noise(rt * 1.7, s + 1) + 1.1 * noise(rt * 5.5, s + 2);
    o.x += hand * n(11); o.y += hand * n(21); o.roll += hand * (0.35 * noise(rt * 0.45, 31) + 0.1 * noise(rt * 1.6, 32));
    o.tx += hand * 0.012 * noise(rt * 0.4, 41); o.ty += hand * 0.008 * noise(rt * 0.5, 51); }
  for (const s of keys) for (const h of list(s.shake)) {
    const d = rt - h.t, D = h.dur ?? 0.6; if (d < 0 || d >= D) continue; any = true;
    const env = h.hold ? Math.min(1, d / 0.12, (D - d) / 0.2) : (1 - d / D) ** 2, a = (h.amp ?? 36) * env, x = d * (h.hz ?? 10), seed = 100 + Math.round(h.t * 30);
    // the hit itself always reads: the first swing is a fixed downward jolt, the noise takes over
    const jolt = h.hold ? 0 : Math.max(0, 1 - x);
    o.x += a * noise(x, seed) * 0.8 * (1 - jolt * 0.5); o.y += a * (noise(x, seed + 1) * (1 - jolt) - jolt); o.roll += (h.roll ?? 0.8) * env * noise(x * 0.8, seed + 2); }
  return any ? o : null;
}

// ---------- speed ramp ----------
export type RampAt = {c: number; h: number; peak: number};
/** story time at real time rt: slow in, `peak` x speed at the centre of the whip, slow out, back in sync at both ends (slope 1) */
export function rampTime(R: RampAt[], rt: number): number {
  for (const r of R) { const x = (rt - r.c) / r.h; if (x <= -1 || x >= 1) continue;
    return rt + (r.peak - 1) * r.h / Math.PI * (0.5 * Math.sin(Math.PI * x) + 0.25 * Math.sin(2 * Math.PI * x)); }
  return rt;
}
export const rampSpeed = (R: RampAt[], rt: number): number => {
  for (const r of R) { const x = (rt - r.c) / r.h; if (x <= -1 || x >= 1) continue; return 1 + (r.peak - 1) * 0.5 * (Math.cos(Math.PI * x) + Math.cos(2 * Math.PI * x)); }
  return 1;
};

// ---------- rack focus ----------
/** focus distance: pulls run in 1 / distance (what a focus ring does), so near and far ends take equally long. `dist(sub)` = that subject's depth */
export function rackFocus(rs: Rack[], rt: number, own: number, dist: (sub: string) => number): number {
  let q = 1 / (rs[0].from ? dist(rs[0].from) : own);
  for (const r of rs) { const u = smooth((rt - r.t) / (r.dur ?? 0.6)); if (u > 0) q += (1 / dist(r.to) - q) * u; }
  return 1 / q;
}
