// LAB motion for acts that fly their people with the rig's own `float` / `reach`. The rig keeps its pose, so a cup, a whisper or a
// rope stays in the hand; the lab only adds an overlay: squash / stretch, a dip of the hips, and better height curves.
// Anything the act pins to rig points must go through `labPoint` (same transform as LabCharacter).
import type * as THREE from 'three';
import {hit} from './clips';

/** sq: < 1 squash, > 1 stretch (volume kept); dip: hips down (m, front view); piv: height above the feet that stays put; vy: m / frame */
export type Over = {sq: number; dip: number; piv: number; vy: number};
export type Move = {y: number; over: Over};
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
export const HEAD_TOP = 1.3;
export const ANTIC = 6;   // frames of wind-up before the lift-off
const move = (y: (t: number) => number, t: number, o: Partial<Over> = {}, stretch = 0.8): Move => {
  const vy = y(t + 0.5) - y(t - 0.5), s = cl(Math.abs(vy) * stretch, 0, 0.14);
  // blur speed = the faster half of the shutter plus the body straightening up: at the instant of the lift-off the average hid both
  const peak = 2 * Math.max(Math.abs(y(t + 0.5) - y(t)), Math.abs(y(t) - y(t - 0.5))) + ((o.dip ?? 0) + Math.abs(1 - (o.sq ?? 1)) * HEAD_TOP) / 3;
  return {y: y(t), over: {dip: 0, piv: 0, ...o, sq: (o.sq ?? 1) + s, vy: Math.abs(vy) > 0.03 ? peak : vy}};
};
/** t = frames since the lift-off. Wind-up (ground: knees; air: a small sink), then a pop that slows into the hover */
export function popUp(t: number, dur: number, from: number, to: number, ground: boolean): Move {
  const sink = ground ? 0 : 0.07;
  const y = (q: number) => { const u = cl(q / dur); return from + (to - from) * (1 - (1 - u) ** 3) - sink * (q < 0 ? sm((q + ANTIC) / ANTIC) : 1 - sm(q / 5)); };
  const a = t < 0 ? sm((t + ANTIC) / (ANTIC - 1)) : 1 - sm(t / 3);
  return move(y, t, {dip: ground ? 0.075 * a : 0, sq: 1 - (ground ? 0.07 : 0.06) * a});
}
/** speeds up into a ceiling and bumps it: the hat stays at the ceiling, the body squashes up against it */
export function bump(t: number, dur: number, from: number, to: number, hard = 0.6): Move {
  const y = (q: number) => (q < 0 ? from - 0.06 * sm((q + ANTIC) / ANTIC) : q < dur ? from - 0.06 * (1 - sm(q / 5)) + (to - from) * (q / dur) ** 1.7 : to);
  return t < dur ? move(y, t, {sq: 1 - 0.05 * (t < 0 ? sm((t + ANTIC) / ANTIC) : 1 - sm(t / 4))}) : {y: to, over: {sq: 1 - 0.24 * hard * hit(t - dur, 1), dip: 0, piv: HEAD_TOP, vy: 0}};
}
/** a beat of nothing, then gravity; t = frames since the lie ended. dropFrames() = when the feet touch */
const HANG = 4, G = 17 / 900;
export const dropFrames = (h: number) => HANG + Math.sqrt(2 * h / G);
export function drop(t: number, h: number, hard = 0.8): Move {
  const T = dropFrames(h); return t < T ? move((q) => (q < HANG ? h : Math.max(0, h - G * (q - HANG) ** 2 / 2)), t) : {y: 0, over: landing(t - T, hard)};
}
/** the squash after any landing, t = frames since the feet touched; hard 0..1 */
export function landing(t: number, hard: number): Over { const a = hit(t, hard > 0.6 ? 2 : 0); return {sq: 1 - 0.2 * hard * a, dip: Math.max(0, 0.14 * hard * a), piv: 0, vy: 0}; }
/** falls like a leaf: u = 0..1 of the way. x = side offset -1..1, roll = body tilt -1..1, down = 0..1 (slow at the turns, quick between) */
export function leafAt(u: number, swings: number, ph0 = 0): {x: number; roll: number; down: number} {
  u = cl(u); const ph = ph0 + Math.PI * 2 * swings * u, w = 1 / (4 * Math.PI * swings), wob = (p: number) => Math.sin(2 * p) * w * 0.7, e = u + wob(ph0) * (1 - u) + wob(ph0 + Math.PI * 2 * swings) * u - wob(ph);
  return {x: Math.sin(ph), roll: Math.cos(ph), down: cl(e)};
}
type Pt = {p: number[]; over?: Over};
/** a rig point (camera.charPts) after the overlay; use it for hips, hands and head */
export function labPoint(p: Pt, v: THREE.Vector3): THREE.Vector3 {
  const o = p.over; if (!o) return v; const q = 1 / Math.sqrt(o.sq);
  return v.clone().set(p.p[0] + (v.x - p.p[0]) * q, p.p[1] + o.piv + (v.y - o.dip - p.p[1] - o.piv) * o.sq, p.p[2] + (v.z - p.p[2]) * q);
}
