// LAB motion: where the joints of a lab pose are, as plain numbers (no React, no DOM). LabCharacter draws with `legTo`; the gates, the cues
// (hand of a move) and the afterimages ask the same skeleton, so they cannot disagree with the picture.
import {LOOKS, SK} from '../../chars/charparts';
import type {View} from '../../chars/charparts';
import type {PersonP} from '../../chars/rig';
import type {V3} from '../../core/clock';
import type {Arm2, Foot, LabPose} from './clips';

const cl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export type Leg = [number, number, number, number];
/** leg angles that put the ankle at `f` under a hip `hip` above the ground (side: 2-bone IK, knee forward; front: foreshortened thigh) */
export function legTo(f: Foot, hip: number, side: boolean): Leg {
  if (!side) return [0.035 + Math.max(0, f[0]) * 0.8, 0, f[2] * 0.3, cl(1 - (hip - f[1] - SK.S - SK.FH) / SK.T, 0, 0.92)];
  const dx = f[0], dy = f[1] + SK.FH - hip, d = cl(Math.hypot(dx, dy), 0.06, SK.T + SK.S - 1e-3), base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((SK.T ** 2 + d * d - SK.S ** 2) / (2 * SK.T * d), -1, 1)), B = Math.acos(cl((SK.T ** 2 + SK.S ** 2 - d * d) / (2 * SK.T * SK.S), -1, 1));
  return [base + A, -(Math.PI - B), f[2], 0];
}
const HAND = 0.035;   // wrist to the middle of the hand
/** front view: arm angles that put the hand at (x, y) from the hips, x to the right of the picture. st = arm length: < 1 = it points at the camera */
export function handTo(arm: 'R' | 'L', x: number, y: number, st = 1, bend: 1 | -1 = 1): Arm2 {
  const u = (arm === 'R' ? x : -x) - SK.SX, v = y - SK.SY, a = SK.UA * st, b = SK.FA * st + HAND, d = cl(Math.hypot(u, v), Math.abs(a - b) + 1e-3, a + b - 1e-3), base = Math.atan2(u, -v);
  const A = Math.acos(cl((a * a + d * d - b * b) / (2 * a * d), -1, 1)), B = Math.acos(cl((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B), 0];
}
/** front view: a straight arm just as long as it takes to put the hand at (x, y) */
export function pokeTo(arm: 'R' | 'L', x: number, y: number): {a: Arm2; st: number} {
  const u = (arm === 'R' ? x : -x) - SK.SX, v = y - SK.SY; return {a: [Math.atan2(u, -v), 0, 0], st: Math.max(0.1, (Math.hypot(u, v) - HAND) / (SK.UA + SK.FA))};
}
/** the point between the two hands, from the hips, in the frame of the torso */
export function pairAt(l: LabPose, side: boolean): [number, number] {
  const h = (a: Arm2, s: number, x: number, st = 1) => { const g1 = s * a[0], g2 = g1 + s * a[1], g3 = g2 + s * a[2]; return [x + SK.UA * st * Math.sin(g1) + SK.FA * st * Math.sin(g2) + HAND * Math.sin(g3), SK.SY - SK.UA * st * Math.cos(g1) - SK.FA * st * Math.cos(g2) - HAND * Math.cos(g3)]; };
  const r = h(l.aR, 1, side ? 0.02 : SK.SX, l.stR), q = h(l.aL, side ? 1 : -1, side ? -0.025 : -SK.SX, l.stL); return [(r[0] + q[0]) / 2, (r[1] + q[1]) / 2];
}
export type LabPts = Record<'head' | 'top' | 'chin' | 'cheekL' | 'cheekR' | 'eyes' | 'handR' | 'handL', V3>;
/** the points of a posed person in the world. yaw = the way the card faces (atan2 of the camera seen from him); 0 = a camera straight in front */
export function labPts(who: PersonP['who'], l: LabPose, p: V3, view: View, dir: number, yaw = 0): LabPts {
  const L = LOOKS[who], S = L.scale ?? 1, hk = L.headK ?? 1, side = view === 'side', t = -l.lean, q = 1 / Math.sqrt(l.sq), mid = 0.55 * S;
  type P2 = [number, number]; const rot = (x: number, y: number, a: number): P2 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], add = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
  const hips: P2 = [0, l.hip], arm = (a: number[], s: number, x: number, st = 1): P2 => { const g1 = t + s * a[0], g2 = g1 + s * a[1], g3 = g2 + s * a[2]; return add(add(add(add(hips, rot(x, SK.SY, t)), rot(0, -SK.UA * st, g1)), rot(0, -SK.FA * st, g2)), rot(0, -HAND, g3)); };
  const W = (a: P2, z = 0): V3 => { const c = rot(a[0] * dir * S * q, a[1] * S * l.sq - mid, l.roll); return [p[0] + c[0] * Math.cos(yaw) + z * Math.sin(yaw), p[1] + mid + c[1], p[2] - c[0] * Math.sin(yaw) + z * Math.cos(yaw)]; };
  const ha = t + l.hd, head = add(add(hips, rot(0, SK.NECK + l.hy, t)), rot(0, SK.HC * hk, ha)), H = (x: number, y: number) => add(head, rot(x * hk, y * hk, ha)), rx = SK.RX * 1.08, up = L.hat ? 0.36 : SK.RY + 0.03;
  return {head: W(head, 0.036), top: W(H(0, up)), chin: W(H(0, -SK.RY)), cheekL: W(H(-rx, 0)), cheekR: W(H(rx, 0)), eyes: W(H((side ? 0.12 * 1.15 : 0.16 * l.turn), 0.01), 0.04),
    handR: W(arm(l.aR, 1, side ? 0.02 : SK.SX, l.stR), 0.03), handL: W(arm(l.aL, side ? 1 : -1, side ? -0.025 : -SK.SX, l.stL), 0.02)};
}
