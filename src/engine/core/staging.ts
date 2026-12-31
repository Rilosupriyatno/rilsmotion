// ENGINE core/staging: generic staging helpers (paths, cars on paths, seats, auto gaze, velocities).
// The story's stage(f) lives in '@story/stage' and uses these.
import {same} from '../chars/costume';
import * as THREE from 'three';
import {shotAt, TOTAL, sm01, type V3} from './clock';
import type {PersonP} from '../chars/rig';
import {LEG_DROP} from '../chars/charparts';
import type {CarP, MeterP} from '../kits/downtown/street';
import type {Floater} from '../fx/floaters';
import type {Over} from '../lab/motion/flight';
import type {LabPerson} from '../lab/motion/clips';
import type {HudP} from '../render/hud';
import type {ShortsUIP} from '../render/shortsui';
import {stage as storyStage} from '@story/stage';
import {placing} from './crowd';
import {struck} from '../lab/effect/strike';

/** car path: list of [frame, x, z] keys, smooth-stepped between keys; yaw follows the path tangent (front = (cos ry, -sin ry)) */
export type Key = [number, number, number];
export function pathAt(keys: Key[], lf: number): [number, number] {
  if (lf <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) if (lf <= keys[i][0]) { const [a, x0, z0] = keys[i - 1], [b, x1, z1] = keys[i], u = (lf - a) / (b - a);
    // x: constant speed inside a segment (eased only at the path ends), z: smooth lane change
    const ux = i === keys.length - 1 ? 1 - (1 - u) * (1 - u) : i === 1 && keys.length > 2 ? u * u : u;
    return [x0 + (x1 - x0) * ux, z0 + (z1 - z0) * sm01(u)]; }
  const k = keys[keys.length - 1]; return [k[1], k[2]];
}
export function carOn(keys: Key[], lf: number, col: string, base = Math.PI, driver?: string): CarP {
  const [x, z] = pathAt(keys, lf), [x2, z2] = pathAt(keys, lf + 1), [xb, zb] = pathAt(keys, lf - 1), dx = x2 - xb, dz = z2 - zb, mv = Math.hypot(dx, dz) > 1e-4;
  let ry = mv ? Math.atan2(-dz, dx) : base; if (mv && Math.cos(ry - base) < 0) ry += Math.PI;   // reversing keeps the nose
  let d = 0, px = keys[0][1], pz = keys[0][2]; for (let f = keys[0][0] + 1; f <= Math.min(lf, keys[keys.length - 1][0]); f++) { const q = pathAt(keys, f); d += Math.hypot(q[0] - px, q[1] - pz); px = q[0]; pz = q[1]; }
  return {p: [x, 0, z], ry, col, spin: d / 0.36, driver};
}
/** driver seat in world coordinates for a car pose (driver on the left = street side for a -x heading car) */
export const SEAT_Y = -0.07 + LEG_DROP;
export const seatOf = (c: CarP, side = 1): V3 => { const r = c.ry ?? 0, lx = -0.25, lz = -0.3 * side; return [c.p[0] + lx * Math.cos(r) + lz * Math.sin(r), SEAT_Y, c.p[2] - lx * Math.sin(r) + lz * Math.cos(r)]; };

/** story people without an explicit gaze look at the nearest scene partner (<= 4 m), else a meter close by (<= 2.5 m);
 *  people in cars and background walkers keep the rig default (off-centre resting turn). */
export function autoGaze(P: PersonP[], Mt: MeterP[]) {
  P.forEach((a) => {
    if (a.gaze || a.bg || a.extra || a.inCar || a.look !== undefined) return;
    let best: V3 | undefined, bd = 4;
    for (const b of P) { if (b === a || b.bg || b.extra) continue; const d = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]); if (d < bd) { bd = d; best = [b.p[0], 1, b.p[2]]; } }
    if (!best) for (const m of Mt) { const d = Math.hypot(m.p[0] - a.p[0], m.p[2] - a.p[2]); if (d < Math.min(bd, 2.5)) { bd = d; best = [m.p[0], 1, m.p[2]]; } }
    if (best) a.gaze = best;
  });
}
/** a thing the act's set draws itself (a kit creature, a wheel, a thrown prop): p = pivot, rx / ry / rz = turn (rad), r = pivot to rim in
 *  metres (0.5 if not given). The engine cannot see how it moves, so stage() lists it as `movers`, same order every frame */
export type Mover = {p: V3; rx?: number; ry?: number; rz?: number; r?: number};
/** the optional fields the engine reads from what stage(f) returns, next to people, carts, extra, cars, meters and things. An act's own type
 *  starts from it: `export type Stage = StageExtras & {people: StagePerson[]; ...}` */
export type StageExtras = {movers?: Mover[]; floaters?: Floater[]; hud?: HudP; ui?: ShortsUIP};
/** a person with the poses of the motion lab: `over` (windUp, flight.ts) and `lab` (clips.ts, the body of a power move) */
export type StagePerson = PersonP & {over?: Over; lab?: LabPerson['lab']};
export type Stage = ReturnType<typeof storyStage> & StageExtras;
const MEMO = new Map<number, Stage>(), CAST_ONLY = new Map<number, Stage>();
/** the staging of a story frame. Kept: the camera and the gates ask for the same frame hundreds of times. Read it, never change it */
export function stage(f: number): Stage {
  const M = placing() ? CAST_ONLY : MEMO; let s = M.get(f); if (s) return s;   // while the crowd is being placed only the cast is on stage
  if (M.size > 9000) M.clear();
  s = storyStage(f) as Stage; const P = struck(s.people as PersonP[], f); if (P !== s.people) s = {...s, people: P as Stage['people']};   // what a beam hits is knocked back (BEAM_HITS)
  M.set(f, s); return s;
}
/** per-person velocity (m/frame) from the neighbouring frame of the same shot -> walk direction / view choice */
export function velocities(f: number, st: Stage) {
  // velocity over a +-3 frame window inside the beat (per frame): a one-frame difference stutters near the end of an ease
  // and flipped a slowing walker's facing left/right every frame
  const name = shotAt(f).name, inBeat = (x: number) => x >= 0 && x < TOTAL && shotAt(x).name === name;
  let a = f, b = f; for (let k = 1; k <= 3; k++) { if (inBeat(f - k)) a = f - k; if (inBeat(f + k)) b = f + k; }
  if (a === b) return st.people.map(() => null);
  const A = a === f ? st : stage(a), Bs = b === f ? st : stage(b), n = b - a;
  return st.people.map((p) => { const q0 = A.people.find((x) => same(x.who, p.who)), q1 = Bs.people.find((x) => same(x.who, p.who)); if (!q0 || !q1) return null;
    const v = new THREE.Vector3((q1.p[0] - q0.p[0]) / n, 0, (q1.p[2] - q0.p[2]) / n); return v.length() > 1 ? new THREE.Vector3() : v; });
}
export {SIT_HIP, sitY} from './seat';
