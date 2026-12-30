// LAB effects: bystanders react to what goes off near them. In stage(f):
//   P.push(...reactTo(kotaExtras(k, f, taken), EFFECTS, f));
// The reaction is read from the cues, so there is nothing to time by hand: a beam, a shock, a burst, a bolt, a thick aura (power > 1),
// a flying shot or slash as it passes him, a stretched punch, a flash step: he steps back, leans away and covers his face, less the further off he
// is. A thick aura or a standing beam keeps blowing on him. While a power still gathers
// he only stares at it. Everybody has his own delay, strength and way to cover. Needs the motion lab; with a lab off people come back untouched.
// The colour on them is not made here: the picture pass lights everything within `range` of a light, bystanders included.
import type {V3} from '../../core/clock';
import type {PersonP} from '../../chars/rig';
import {type LabPerson, type LabPose, mixPose, P} from '../motion/clips';
import {handTo} from '../motion/joints';
import {labOn} from '../motion/flag';
import {effectOn} from './flag';
import {beamAt, cl, type Cue, pos, slashAt, sm} from './cues';
import {crowdSince} from '../../core/crowd';

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const gap = (a: V3, p: V3) => Math.hypot(a[0] - p[0], a[2] - p[2]);
/** the point of a -> b nearest to p, on the ground plan */
const nearest = (a: V3, b: V3, p: V3): V3 => { const x = b[0] - a[0], z = b[2] - a[2], k = cl(((p[0] - a[0]) * x + (p[2] - a[2]) * z) / (x * x + z * z || 1)); return [a[0] + x * k, a[1], a[2] + z * k]; };
/** a raised arm with the elbow out; the angle is kept positive so the arm comes up along the outside, not through the body */
const raise = (arm: 'R' | 'L', x: number, y: number, st: number): LabPose['aR'] => { const a = handTo(arm, x, y, st, -1); return [a[0] < -1 ? a[0] + Math.PI * 2 : a[0], a[1], 0]; };
/** what a cue does to somebody at p: where it comes from, how far it carries at full force (m; it fades out at twice that), whether it keeps
 *  blowing until it ends, and for things that fly the frames until it passes him and the point he follows with his eyes */
type Push = {at: V3; far: number; poses: number[]; wind?: boolean; when?: number; soft?: number; eye?: (f: number) => V3};   // poses: see `cover`
const share = (a: V3, b: V3, p: V3) => { const x = b[0] - a[0], z = b[2] - a[2]; return cl(((p[0] - a[0]) * x + (p[2] - a[2]) * z) / (x * x + z * z || 1)); };
function push(c: Cue, p: V3): Push | null {
  const at = pos(c.at, c.f0);
  switch (c.kind) {
    case 'shock': return {at, far: (c.radius ?? 3) + 0.5, poses: [1, 3, 4]};
    case 'beam': { const to = pos(c.to, c.f0), near = nearest(at, to, p); if (c.tail === undefined) return {at: near, far: 4, wind: true, poses: [0, 1, 3]};
      return {at: near, far: 3.4, poses: [2, 3], when: share(at, to, p) * (c.reach ?? 6), eye: (f) => beamAt(c, f).head}; }   // a flying shot
    case 'slash': { if (!c.to) return {at, far: 2.6, soft: 0.6, poses: [1, 3]}; const to = pos(c.to, c.f0);
      return {at: nearest(at, to, p), far: 3.6, poses: [2, 2, 3], when: share(at, to, p) * (c.f1 - c.f0) * 0.8, eye: (f) => slashAt(c, Math.min(f, c.f1))}; }
    case 'rush': { const to = pos(c.to, c.f0); return {at: nearest(at, to, p), far: 3.2, when: 2, poses: [4, 1, 3]}; }   // a stretched punch, the wind of a flash step
    case 'ghost': { const to = pos(c.to, c.f0); return {at: to, far: 4.5, when: 3, poses: [5], eye: (f) => { const t = f - c.f0; return t < 6 || (t > 15 && t < 22) ? at : to; }}; }   // gone here, there again: a double-take, back and forth
    case 'sheet': return c.sheet === 'smoke' ? null : {at, far: 1.2 + 1.3 * (c.size ?? 2), poses: [1, 4, 3]};
    case 'bolt': return {at: pos(c.to, c.f0), far: 4, poses: [2, 1, 3]};
    case 'aura': return (c.power ?? 1) > 1 ? {at, far: 4.5, wind: true, poses: [0, 1, 3]} : null;
    default: return null;
  }
}
const GATHER = ['charge', 'circle', 'crack'];
export type ReactO = {strength?: number; back?: number; delay?: number; seed?: number};   // strength 0.85; back = metres of the step (0.35); delay = latest start in frames (8)
export function reactTo(people: PersonP[], cues: Cue[], f: number, o: ReactO = {}): PersonP[] {
  if (!effectOn() || !labOn()) return people;
  const start = crowdSince(f), on = cues.filter((c) => f >= c.f0 - 1 && f < c.f1 + 220 && (c.f0 >= start - 1 || c.f1 > f));   // what went off before the cut is over: the crowd stands somewhere else now
  if (!on.length) return people;
  return people.map((q0, i) => { if ((q0 as LabPerson).lab) return q0;   // he is already doing something with his whole body (running off)
    const q: PersonP = {...q0, view: q0.view ?? 'front', dir: q0.dir ?? 1, seed: q0.seed ?? i * 3.7 + 1};   // view: or his step back would read as walking away; seed: the rig takes it from where he stands, and he moves
    const s = (o.seed ?? 0) * 7 + i, late = Math.round((0.15 + 0.85 * ((i * 0.618 + hash(s) * 0.3) % 1)) * (o.delay ?? 8)), p = q.p, F = Math.round(f);
    const steps = on.filter((c) => c.kind === 'ghost').map((c) => c.f0);
    const hits = on.flatMap((c) => { if (c.kind === 'rush' && steps.some((x) => Math.abs(x - c.f0) < 4)) return [];   // the wind of a flash step: the double-take is enough
      const e = push(c, p); if (!e) return []; const d = gap(e.at, p), near = (o.strength ?? 0.85) * (e.soft ?? 1) * sm((2 * e.far - d) / (1.25 * e.far)); if (near < 0.03) return [];
      const a = c.f0 + (e.when ?? 0) + late + d * 1.1; return [{e, near, a, b: Math.max(a + 16, e.wind ? Math.min(c.f1, a + 34) : a + 12) + 8 * hash(s + 3)}]; });   // the wave takes a moment to get there
    const hit = (f: number) => { let k = 0, blow = 0, e: Push | undefined; for (const h of hits) { const v = h.near * sm((f - h.a) / 5) * (1 - sm((f - h.b) / 20)); if (v > k) { k = v; e = h.e; } if (h.e.wind) blow = Math.max(blow, v); } return {k, blow, e}; };
    const {k, blow, e} = hit(f), H = hit(F), kf = H.k;   // the face changes on whole frames: motion blur samples f +- 0.25 and must not average two faces
    const way = H.e ? H.e.poses[(i + Math.floor(hash(s + 11) * 2)) % H.e.poses.length] : 0;
    const g = kf < 0.004 ? on.find((c) => (GATHER.includes(c.kind) || (c.kind === 'aura' && (c.power ?? 1) <= 1)) && F > c.f0 + late * 2 && F < c.f1 + 14 && gap(pos(c.at, F), p) < 9) : undefined;   // + 14: he keeps staring until it hits him
    const face: Partial<PersonP> = g ? {gaze: pos(g.at, Math.min(F, g.f1 - 1)), expr: i % 3 === 1 ? 'surprised' : i % 3 ? 'worried' : 'neutral', talk: false} : kf < 0.004 ? {} : {gaze: H.e!.eye?.(F) ?? H.e!.at, expr: kf < 0.25 ? 'surprised' : (['closed', 'shock', 'worried', 'closed', 'surprised', 'surprised'] as const)[way], talk: false};
    if (kf < 0.004 && !g) {   // too far off to be pushed, but he sees it too
      const c = on.find((c) => { const h = push(c, p), a = c.f0 + (h?.when ?? 0) + late * 2 + 2; return !!h && F >= a && F < Math.max(a + 24, h.wind ? c.f1 : 0) + 20 * hash(s + 3); }), h = c && push(c, p);
      if (h) Object.assign(face, {gaze: h.eye?.(F) ?? h.at, expr: (['surprised', 'worried', 'shock'] as const)[(i + Math.floor(hash(s) * 3)) % 3], talk: false}); }
    if (q.extra?.auto) { const over = Math.max(-1, ...hits.map((h) => h.b + 20)), feel = g ? 'curious' : kf >= 0.004 ? 'afraid' : hits.length && F >= over ? 'awe' : '';   // nobody told him how to feel: the move does
      if (feel) q.extra = {...q.extra, mood: feel};
      const a0 = Math.min(1e9, ...hits.map((h) => h.a)); if (!q.extra.role && F >= a0) Object.assign(face, {act: 'idle', from: {act: q.act}, k: cl((f - a0) / 8), talk: false}, feel === 'awe' ? {gaze: hits[0].e.at, expr: hash(s + Math.floor((F - over) / 60)) > 0.4 ? 'surprised' : 'worried'} : {}); }
    if (!e || k < 0.004) return {...q, ...face};
    const from = e.at, dx = p[0] - from[0], dz = p[2] - from[2], D = Math.hypot(dx, dz) || 1, away = (Math.abs(dx) < 0.15 ? (i % 2 ? 1 : -1) : Math.sign(dx)) as 1 | -1;
    const gust = blow * (0.6 * Math.sin(f * 0.55 + s * 2.1) + 0.4 * Math.sin(f * 0.93 + s)), lift = 0.05 * Math.sin(Math.PI * cl(k)), turn = -away * 0.45;
    const base: Partial<LabPose> = {k: 1, turn, look: turn, stL: 1.45, stR: 1.45, fist: 1, fistL: 1, seal: '', front: way === 0};
    const cover: LabPose = [
      () => P({...base, hip: 0.35, fL: [0.1, lift, 0], fR: [0.14, 0, 0], aR: raise('R', -0.03, 0.74, 1.45), aL: [0.5, 0.35, 0], stL: 1, lean: away * 0.2, hd: -away * 0.12, hy: -0.02}),   // a forearm across the eyes
      () => P({...base, hip: 0.33, fL: [0.18, 0, 0], fR: [0.12, lift, 0], aR: raise('R', 0.36, 0.62, 1.2), stR: 1.2, aL: raise('L', -0.35, 0.7, 1.2), stL: 1.2, lean: away * 0.26, hd: -away * 0.05, hy: -0.03}),   // both hands thrown up beside the face
      () => P({...base, hip: 0.27, fL: [0.2, lift, 0], fR: [0.2, 0, 0], aR: raise('R', 0.14, 0.9, 1.45), aL: raise('L', -0.16, 0.92, 1.45), lean: away * 0.12, hd: away * 0.1, hy: -0.055, sq: 0.97}),   // ducks, arms over the head
      () => P({...base, hip: 0.31, fL: [0.13, 0, 0], fR: [0.17, lift, 0], aR: [0.75, -1.9, 0], aL: [0.7, -1.8, 0], stL: 1, stR: 1, lean: away * 0.17, hd: away * 0.16, hy: -0.045, turn: away * 0.4, look: away * 0.4}),   // hugs himself and turns his face away
      () => P({...base, hip: 0.34, fL: [0.24, lift, 0], fR: [0.2, 0, 0], aR: [1.75, 0.35, 0], aL: [1.35, 0.5, 0], stL: 1.1, stR: 1.1, lean: away * 0.3, hd: -away * 0.14, hy: 0}),   // thrown off balance, arms out
      () => P({...base, hip: 0.36, fL: [0.1, 0, 0], fR: [0.13, lift, 0], aR: [0.5, 0.9, 0], aL: [0.45, 0.8, 0], stL: 1, stR: 1, fist: 0, fistL: 0, turn: 0, look: 0, lean: away * 0.07, hd: 0, hy: 0.01}),   // a start: only the hands come up
    ][way]();
    const lab = mixPose({...cover, k: 0}, {...cover, lean: cover.lean + away * 0.07 * gust, hd: cover.hd + 0.05 * gust, sq: cover.sq + 0.008 * gust}, k), back = (o.back ?? 0.35) * (0.75 + 0.5 * hash(s + 5)) * k;
    return {...q, p: [p[0] + 0.6 * back * dx / D, p[1], p[2] + back * dz / D], view: 'front', dir: 1, ...face,
      lab: {...lab, ground: p[1], vy: 0}} as LabPerson;
  });
}
