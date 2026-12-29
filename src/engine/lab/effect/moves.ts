// LAB effects, the body half of a power move: one function per move, each with its own silhouette. A move returns the fields to spread on
// the person (`{...castBeam(f, f0, go)}`): a `lab` pose (engine/lab/motion/clips.ts, needs the motion lab), the view and the face.
// Outside its frames, or with the effect lab or the motion lab off, it returns {} and the act's own pose plays. The light half are the cues (README.md).
import {SK} from '../../chars/charparts';
import type {PersonP} from '../../chars/rig';
import type {V3} from '../../core/clock';
import {type LabPerson, type LabPose, mixPose, P, STAND} from '../motion/clips';
import {labOn} from '../motion/flag';
import {effectOn} from './flag';
import {cl, sm} from './cues';

export type Body = Partial<Pick<PersonP, 'view' | 'dir' | 'act' | 'from' | 'expr'>> & {lab?: LabPerson['lab']};
type Ease = 'soft' | 'snap' | 'in';
type Key = [number, LabPose, Ease?];
const EASE: Record<Ease, (x: number) => number> = {soft: sm, snap: (x) => 1 - Math.pow(1 - cl(x), 4), in: (x) => cl(x) ** 3};
/** the pose between keys; the ease belongs to the key it arrives at */
function track(f: number, keys: Key[]): LabPose {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= f) i++;
  const n = keys[i + 1]; return n ? mixPose(keys[i][1], n[1], EASE[n[2] ?? 'soft']((f - keys[i][0]) / (n[0] - keys[i][0]))) : keys[i][1];
}
const pose = (o: Partial<LabPose>) => P({stL: 1, stR: 1, fist: 1, ...o});
/** steps between frames: motion blur samples f +- 0.25 and must not average both */
const jit = (f: number, a: number) => a * (Math.floor((f + 0.5) / 2) % 2 ? 1 : -1);
const body = (lab: LabPose, o: Body): Body => ({...o, lab: {...lab, ground: 0, vy: 0}});
const off = (f: number, a: number, b: number) => !effectOn() || !labOn() || f < a || f >= b;
const SIDE = pose({}), FRONT = {turn: 0, fL: [0.03, 0, 0], fR: [0.03, 0, 0], aL: [0.1, 0.08, 0], aR: [0.1, 0.08, 0]} as Partial<LabPose>;
type Dir = 1 | -1;

/** BEAM: both hands drawn back to the hip, knees deep, a held breath, then both palms thrown forward and the body pushed back by it */
export function castBeam(f: number, f0: number, go: number, end: number, o: {dir?: Dir; still?: number} = {}): Body {
  if (off(f, f0, end + 16)) return {};
  return body(beamPose(f, f0, go, end, o.still), {view: 'side', dir: o.dir ?? 1, act: f < go - 1 ? 'idle' : 'conjure', expr: f < go ? 'angry' : 'rage'});
}
function beamPose(f: number, f0: number, go: number, end: number, still = 8): LabPose {
  const back = pose({hip: 0.29, fL: [0.2, 0, 0], fR: [-0.17, 0, 0], aR: [-1.05, 0.75, 0.2], aL: [-0.75, 0.55, 0.2], lean: 0.1, hd: 0.05}), deep = {...back, hip: 0.265, lean: 0.04, aR: [-1.2, 0.8, 0.2] as V3, aL: [-0.9, 0.6, 0.2] as V3};
  const fire = pose({hip: 0.27, fL: [0.24, 0, 0], fR: [-0.24, 0, 0.1], aR: [1.72, -0.04, 0.2], aL: [1.6, 0, 0.2], lean: 0.24, hd: -0.1, sq: 1.03}), push = {...fire, lean: 0.12, hip: 0.29};
  const p = track(f, [[f0, SIDE], [f0 + 14, back], [go - still, deep], [go, {...deep, hip: 0.255}], [go + 3, fire, 'snap'], [end - 4, push], [end + 14, SIDE]]);
  const tr = f < go - still ? jit(f, 0.01 * cl((f - f0) / (go - f0))) : f >= go && f < end ? jit(f, 0.008) : 0; return {...p, sq: p.sq + tr};
}

/** SLASH: the arm goes up and back over the head, the whole body follows it down through the cut and stays low */
export function castSlash(f: number, f0: number, go: number, o: {dir?: Dir; hold?: number} = {}): Body {
  const end = go + 5 + (o.hold ?? 22); if (off(f, f0, end + 12)) return {};
  return body(slashPose(f, f0, go, end), {view: 'side', dir: o.dir ?? 1, act: 'idle', expr: f < go ? 'angry' : 'rage'});
}
function slashPose(f: number, f0: number, go: number, end: number): LabPose {
  const up = pose({hip: 0.36, fL: [0.1, 0, 0], fR: [-0.14, 0, 0], aR: [4.0, 0.1, 0], stR: 1.35, aL: [0.9, 0.5, 0], lean: -0.2, hd: 0.08}), cut = pose({hip: 0.25, fL: [0.26, 0, 0], fR: [-0.24, 0, 0.15], aR: [0.55, 0.05, 0], stR: 1.35, aL: [-1.1, 0.3, 0], lean: 0.42, hd: -0.22});
  return track(f, [[f0, SIDE], [f0 + 12, up], [go, {...up, lean: -0.27, hip: 0.345}], [go + 4, cut, 'snap'], [end, {...cut, lean: 0.36}], [end + 12, SIDE]]);
}

/** POWER UP: fists drawn in and down, a crouch that shakes harder and harder, then chest out, arms flung wide, head back, screaming (front view) */
export function powerUp(f: number, f0: number, go: number, end: number): Body {
  if (off(f, f0, end + 14)) return {};
  const N = pose(FRONT), low = pose({...FRONT, hip: 0.27, fL: [0.17, 0, 0], fR: [0.17, 0, 0], aL: [0.62, -1.0, 0], aR: [0.62, -1.0, 0], hy: -0.035, sq: 0.95}), roar = pose({...FRONT, hip: 0.33, fL: [0.19, 0, 0], fR: [0.19, 0, 0], aL: [0.95, 0.7, 0], aR: [0.95, 0.7, 0], hy: 0.035, sq: 1.05});
  const p = track(f, [[f0, {...N, k: 0}], [f0 + 14, low], [go, {...low, hip: 0.25, sq: 0.92}], [go + 4, roar, 'snap'], [end, roar], [end + 14, {...N, k: 0}]]);
  const u = f < go ? 0.012 * cl((f - f0 - 8) / (go - f0 - 8)) : f < end ? 0.013 : 0; return body({...p, sq: p.sq + jit(f, u), roll: jit(f + 1, u * 0.5)}, {view: 'front', act: 'idle', expr: f < go ? 'angry' : 'rage'});
}

/** CHANT: hands together at the chest, eyes closed; then one palm thrown at the target (side view) */
export function castSpell(f: number, f0: number, go: number, o: {dir?: Dir; hold?: number} = {}): Body {
  const end = go + (o.hold ?? 26); if (off(f, f0, end + 12)) return {};
  return body(spellPose(f, f0, go, end), {view: 'side', dir: o.dir ?? 1, act: 'conjure', expr: f < go - 6 ? 'closed' : 'angry'});
}
function spellPose(f: number, f0: number, go: number, end: number): LabPose {
  const pray = pose({aR: [0.35, 1.75, 0.3], aL: [0.45, 1.65, 0.3], hd: -0.1, lean: 0.03}), cast = pose({hip: 0.34, fL: [0.17, 0, 0], fR: [-0.17, 0, 0], aR: [1.62, 0, 0.4], aL: [-0.7, 0.5, 0], lean: 0.13, hd: -0.04});
  const p = track(f, [[f0, SIDE], [f0 + 12, pray], [go - 6, {...pray, hip: 0.37}], [go, cast, 'snap'], [go + 3, {...cast, lean: -0.03, aR: [1.85, 0.1, 0.5]}, 'snap'], [go + 12, cast], [end, cast], [end + 12, SIDE]]);
  return {...p, hy: p.hy + (f > f0 + 12 && f < go - 6 ? 0.006 * Math.sin((f - f0) * 0.45) : 0)};
}

/** STRETCH PUNCH: the arm is pulled far back, then shoots out to `len` times its length, hangs there two beats and snaps home */
export function stretchPunch(f: number, f0: number, go: number, o: {dir?: Dir; len?: number; hold?: number} = {}): Body {
  const hold = o.hold ?? 9; if (off(f, f0, go + hold + 22)) return {};
  return body(punchPose(f, f0, go, o.len ?? 4, hold), {view: 'side', dir: o.dir ?? 1, act: 'idle', expr: f < go ? 'angry' : 'rage'});
}
function punchPose(f: number, f0: number, go: number, len = 4, hold = 9): LabPose {
  const load = pose({hip: 0.3, fL: [0.22, 0, 0], fR: [-0.18, 0, 0], aR: [-1.45, 0.05, 0], stR: 1.7, aL: [1.2, 0.5, 0], lean: -0.22, hd: 0.12}), hit = pose({hip: 0.27, fL: [0.27, 0, 0], fR: [-0.27, 0, 0.15], aR: [1.9, 0, 0], stR: len, fist: 2.6, aL: [-0.9, 0.9, 0], lean: 0.33, hd: -0.16});
  return track(f, [[f0, SIDE], [f0 + 16, load], [go, {...load, stR: 2, lean: -0.27}], [go + 2, {...hit, stR: 0.8, fist: 1.2, lean: 0.1, aR: [0.9, 0.9, 0]}, 'snap'], [go + 4, hit, 'snap'], [go + hold, {...hit, stR: len * 0.97}], [go + hold + 5, {...hit, stR: 0.8, fist: 1, lean: 0.12, aR: [1.2, 0.7, 0]}, 'in'], [go + hold + 20, SIDE]]);
}

/** FLASH STEP: a dip, gone for `gone` frames, there again low and sliding to a stop. Gives `p` as well; with a lab off the person walks over instead */
export function flashStep(f: number, from: V3, to: V3, go: number, o: {gone?: number; ante?: number} = {}): Body & {p: V3} {
  const gone = o.gone ?? 4, ante = o.ante ?? 8, k = sm((f - go + 10) / 24); if (!effectOn() || !labOn()) return {p: from.map((v, i) => v + (to[i] - v) * k) as V3, act: k > 0 && k < 1 ? 'walk' : 'idle'};
  const F = Math.floor(f + 0.5), p = F < go + Math.ceil(gone / 2) ? from : to, back = go + gone, dir = (to[0] >= from[0] ? 1 : -1) as Dir; if (off(f, go - ante, back + 20)) return {p, view: 'side', dir};
  const dip = pose({hip: 0.28, fL: [0.13, 0, 0], fR: [-0.13, 0, 0], aR: [-0.6, 0.5, 0], aL: [-0.5, 0.5, 0], lean: 0.25, hd: -0.12}), land = pose({hip: 0.25, fL: [0.27, 0, 0], fR: [-0.25, 0, 0], aR: [-1.15, 0.2, 0], aL: [-0.95, 0.2, 0], lean: 0.32, hd: -0.2, sq: 0.96});
  const q = F < back ? track(f, [[go - ante, SIDE], [go, dip]]) : track(f, [[back, land], [back + 6, {...land, hip: 0.27, sq: 1}], [back + 20, SIDE]]), s = F >= back ? 0.16 * Math.exp(-(F - back) / 2.5) : 0;
  return {p: [p[0] - s * dir, p[1], p[2]], ...body({...q, hide: F >= go && F < back}, {view: 'side', dir, act: 'idle', expr: 'angry'})};
}

/** where a hand is (side view, camera near azimuth 0): use it for the `at` of a cue. s = body scale of the character */
export function handAt(l: LabPose, p: V3, dir: Dir = 1, arm: 'R' | 'L' = 'R', s = 1): V3 {
  const a = arm === 'R' ? l.aR : l.aL, st = (arm === 'R' ? l.stR : l.stL) ?? 1, t = -l.lean, x0 = arm === 'R' ? 0.02 : -0.025, g1 = t + a[0], g2 = g1 + a[1], g3 = g2 + a[2];
  const x = x0 * Math.cos(t) - SK.SY * Math.sin(t) + SK.UA * st * Math.sin(g1) + SK.FA * st * Math.sin(g2) + 0.035 * Math.sin(g3), y = l.hip + x0 * Math.sin(t) + SK.SY * Math.cos(t) - SK.UA * st * Math.cos(g1) - SK.FA * st * Math.cos(g2) - 0.035 * Math.cos(g3);
  return [p[0] + x * dir * s, p[1] + y * s * l.sq, p[2] + 0.03];
}
/** the hand of a move at any frame, so a cue can follow it: at: (f) => handOf(castBeam(f, f0, go, end), P) */
export const handOf = (b: Body, p: V3, arm: 'R' | 'L' = 'R', s = 1): V3 => (b.lab ? handAt(b.lab, p, b.dir ?? 1, arm, s) : [p[0], p[1] + STAND + 0.2, p[2]]);
