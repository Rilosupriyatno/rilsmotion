// LAB effects: bystanders react to what goes off near them. In stage(f):
//   P.push(...reactTo(kotaExtras(k, f, taken), EFFECTS, f));
// The reaction is read from the cues, so there is nothing to time by hand: a standing beam, a shock, a burst, a bolt or a thick aura (power > 1)
// within reach makes a bystander step back, lean away and cover his face; a thick aura or a beam keeps blowing on him. While a power still gathers
// he only stares at it. Everybody has his own delay, strength and way to cover. Needs the motion lab; with a lab off people come back untouched.
// The colour on them is not made here: the picture pass lights everything within `range` of a light, bystanders included.
import type {V3} from '../../core/clock';
import type {PersonP} from '../../chars/rig';
import {type LabPerson, type LabPose, mixPose, P} from '../motion/clips';
import {handTo} from '../motion/joints';
import {labOn} from '../motion/flag';
import {effectOn} from './flag';
import {beamAt, cl, type Cue, pos, sm} from './cues';

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const gap = (a: V3, p: V3) => Math.hypot(a[0] - p[0], a[2] - p[2]);
/** the point of a -> b nearest to p, on the ground plan */
const nearest = (a: V3, b: V3, p: V3): V3 => { const x = b[0] - a[0], z = b[2] - a[2], k = cl(((p[0] - a[0]) * x + (p[2] - a[2]) * z) / (x * x + z * z || 1)); return [a[0] + x * k, a[1], a[2] + z * k]; };
/** a raised arm with the elbow out; the angle is kept positive so the arm comes up along the outside, not through the body */
const raise = (arm: 'R' | 'L', x: number, y: number, st: number): LabPose['aR'] => { const a = handTo(arm, x, y, st, -1); return [a[0] < -1 ? a[0] + Math.PI * 2 : a[0], a[1], 0]; };
/** what a cue does to somebody at p: where it comes from, how far it carries (m) and whether it keeps blowing until it ends */
function push(c: Cue, p: V3): {at: V3; far: number; wind: boolean} | null {
  const at = pos(c.at, c.f0);
  if (c.kind === 'shock') return {at, far: (c.radius ?? 3) + 1.2, wind: false};
  if (c.kind === 'beam' && c.tail === undefined) return {at: nearest(at, beamAt(c, c.f1).head, p), far: 4, wind: true};
  if (c.kind === 'sheet' && c.sheet !== 'smoke') return {at, far: 1.2 + 1.3 * (c.size ?? 2), wind: false};
  if (c.kind === 'bolt') return {at: pos(c.to, c.f0), far: 4, wind: false};
  if (c.kind === 'aura' && (c.power ?? 1) > 1) return {at, far: 4.5, wind: true};
  return null;
}
export type ReactO = {strength?: number; back?: number; delay?: number; seed?: number};   // strength 1; back = metres of the step (0.35); delay = latest start in frames (8)
export function reactTo(people: PersonP[], cues: Cue[], f: number, o: ReactO = {}): PersonP[] {
  if (!effectOn() || !labOn()) return people;
  return people.map((q0, i) => {
    const q: PersonP = {...q0, view: q0.view ?? 'front', dir: q0.dir ?? 1};   // or his step back would read as walking away and turn his back to us
    const s = (o.seed ?? 0) * 7 + i, late = Math.round((0.15 + 0.85 * ((i * 0.618 + hash(s) * 0.3) % 1)) * (o.delay ?? 8)), p = q.p;
    const hit = (f: number) => { let k = 0, blow = 0, from: V3 | undefined;
      for (const c of cues) { if (f < c.f0 || f > c.f1 + 60) continue; const e = push(c, p); if (!e) continue;
        const d = gap(e.at, p), near = (o.strength ?? 1) * sm((e.far - d) / (0.45 * e.far)); if (near <= 0) continue;
        const a = c.f0 + late + d * 0.8, b = Math.max(a + 16, e.wind ? c.f1 : c.f0 + 20) + 6 * hash(s + 3);   // the wave takes a moment to get there
        const v = near * sm((f - a) / 5) * (1 - sm((f - b) / 26)); if (v > k) { k = v; from = e.at; } if (e.wind) blow = Math.max(blow, v); }
      return {k, blow, from}; };
    const {k, blow, from} = hit(f), F = Math.round(f), kf = hit(F).k;   // the face changes on whole frames: motion blur samples f +- 0.25 and must not average two faces
    const way = (i + (o.seed ?? 0)) % 3, g = kf < 0.004 ? cues.find((c) => (c.kind === 'charge' || (c.kind === 'aura' && (c.power ?? 1) <= 1)) && F > c.f0 + late * 2 && F < c.f1 + 14 && gap(pos(c.at, F), p) < 5) : undefined;   // + 14: he keeps staring until it hits him
    const face: Partial<PersonP> = g ? {gaze: pos(g.at, Math.min(F, g.f1 - 1)), expr: i % 2 ? 'surprised' : 'worried'} : kf < 0.004 ? {} : {gaze: hit(F).from, expr: kf < 0.25 ? 'surprised' : way === 0 ? 'closed' : way === 1 ? 'shock' : 'worried', talk: false};
    if (!from || k < 0.004) return {...q, ...face};
    const dx = p[0] - from[0], dz = p[2] - from[2], D = Math.hypot(dx, dz) || 1, away = (Math.abs(dx) < 0.15 ? (i % 2 ? 1 : -1) : Math.sign(dx)) as 1 | -1;
    const gust = blow * (0.6 * Math.sin(f * 0.55 + s * 2.1) + 0.4 * Math.sin(f * 0.93 + s)), step = Math.sin(Math.PI * cl(k)), lift = 0.05 * step, turn = -away * 0.45;
    const base: Partial<LabPose> = {k: 1, turn, look: turn, stL: 1.45, stR: 1.45, fist: 1, fistL: 1, seal: '', front: way === 0};
    const cover: LabPose = way === 0   // a forearm across the eyes
      ? P({...base, hip: 0.35, fL: [0.1, lift, 0], fR: [0.14, 0, 0], aR: raise('R', -0.03, 0.74, 1.45), aL: [0.5, 0.35, 0], stL: 1, lean: away * 0.2, hd: -away * 0.12, hy: -0.02})
      : way === 1   // both hands thrown up beside the face
        ? P({...base, hip: 0.33, fL: [0.18, 0, 0], fR: [0.12, lift, 0], aR: raise('R', 0.36, 0.62, 1.2), stR: 1.2, aL: raise('L', -0.35, 0.7, 1.2), stL: 1.2, lean: away * 0.26, hd: -away * 0.05, hy: -0.03})
        : P({...base, hip: 0.27, fL: [0.2, lift, 0], fR: [0.2, 0, 0], aR: raise('R', 0.14, 0.9, 1.45), aL: raise('L', -0.16, 0.92, 1.45), lean: away * 0.12, hd: away * 0.1, hy: -0.055, sq: 0.97});   // ducks, arms over the head
    const lab = mixPose({...cover, k: 0}, {...cover, lean: cover.lean + away * 0.07 * gust, hd: cover.hd + 0.05 * gust, sq: cover.sq + 0.008 * gust}, k), back = (o.back ?? 0.35) * (0.75 + 0.5 * hash(s + 5)) * k;
    return {...q, p: [p[0] + back * dx / D, p[1], p[2] + back * dz / D], view: 'front', dir: 1, ...face,
      lab: {...lab, ground: p[1], vy: 0}} as LabPerson;
  });
}
