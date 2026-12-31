// LAB effects: power moves. The body half is one function per move, each with its own silhouette, for a side view and for a front view
// (turned three-quarter by `turn`, or straight with turn: 0). It returns the fields to spread on the person (`{...castBeam(f, f0, go, end)}`):
// a `lab` pose (engine/lab/motion/clips.ts), the view and the face. The light half are cues (README.md). `beamMove`, `powerMove`, ... at the
// bottom give both halves for anybody, scaled to his size: an act calls those. The body functions (castBeam, castSlash, powerUp, castSpell,
// stretchPunch, handSeals, flashStep) are for an act that writes its own cues.
// Outside its frames, or with the effect lab off, a body is {} and the act's own pose plays. With only the motion lab off the bodies are {}
// too and the cues marked `body` are not drawn, so no light plays round somebody who does nothing; powerUp falls back to the rig's own acts.
import {LOOKS} from '../../chars/charparts';
import type {PersonP} from '../../chars/rig';
import type {V3} from '../../core/clock';
import {type Clip, type LabPerson, type Step, type LabPose, mixPose, P, STAND} from '../motion/clips';
import {alight, litAt} from '../motion/alight';
import {labOn} from '../motion/flag';
import {type Seal, SEALS} from '../motion/hands';
import {handTo, labPts, pokeTo} from '../motion/joints';
import {effectOn} from './flag';
import {type BeamHit, cl, type Cue, sm} from './cues';
import {onWho} from './follow';
import {beamsStop} from './strike';
import {impact, type ImpactO} from './impact';

export type Body = Partial<Pick<PersonP, 'view' | 'dir' | 'act' | 'from' | 'expr' | 'gaze'>> & {lab?: LabPerson['lab']};
type Dir = 1 | -1;
export type Facing = 'side' | 'front';
type Look = {dir?: Dir; view?: Facing; turn?: number};   // turn: front view only, 0 = to the camera, 0.5 = three-quarter toward `dir`
type Ease = 'soft' | 'snap' | 'in';
type Key = [number, LabPose, Ease?];
const EASE: Record<Ease, (x: number) => number> = {soft: sm, snap: (x) => 1 - Math.pow(1 - cl(x), 4), in: (x) => cl(x) ** 3};
/** the pose between keys; the ease belongs to the key it arrives at */
function track(f: number, keys: Key[]): LabPose {
  let i = 0; while (i + 1 < keys.length && keys[i + 1][0] <= f) i++;
  const n = keys[i + 1]; return n ? mixPose(keys[i][1], n[1], EASE[n[2] ?? 'soft']((f - keys[i][0]) / (n[0] - keys[i][0]))) : keys[i][1];
}
const pose = (o: Partial<LabPose>) => P({stL: 1, stR: 1, fist: 1, fistL: 1, front: false, seal: '', ...o});
/** steps between frames: motion blur samples f +- 0.25 and must not average both */
const jit = (f: number, a: number) => a * (Math.floor((f + 0.5) / 2) % 2 ? 1 : -1);
const body = (lab: LabPose, o: Look, face: Pick<Body, 'act' | 'expr'>): Body => ({...face, view: o.view ?? 'side', dir: o.dir ?? 1, lab: {...lab, ...(o.view === 'front' ? {turn: o.turn ?? 0.5, look: (o.turn ?? 0.5) * 0.8} : {}), ground: 0, vy: 0}});
const off = (f: number, a: number, b: number) => !effectOn() || !labOn() || f < a || f >= b;
const SIDE = pose({}), front = (o: Partial<LabPose>) => pose({turn: 0.5, fL: [0.03, 0, 0], fR: [0.03, 0, 0], aL: [0.1, 0.08, 0], aR: [0.1, 0.08, 0], ...o}), FRONT = front({k: 0});
const rest = (o: Look) => (o.view === 'front' ? FRONT : SIDE);

/** BEAM: both hands drawn back to the hip, knees deep, a held breath, then both palms thrown forward and the body pushed back by it */
export function castBeam(f: number, f0: number, go: number, end: number, o: Look & {still?: number} = {}): Body {
  if (off(f, f0, end + 16)) return {};
  const F = o.view === 'front', N = rest(o), still = o.still ?? 8, near = pokeTo('R', 0.15, 0.17), far = pokeTo('L', 0.05, 0.17);
  const back = F ? front({hip: 0.3, fL: [0.13, 0, 0], fR: [0.13, 0, 0], aR: handTo('R', 0.29, 0.1, 0.8), aL: handTo('L', 0.2, 0.12, 0.95, -1), lean: 0.1, hd: -0.05})
    : pose({hip: 0.29, fL: [0.2, 0, 0], fR: [-0.17, 0, 0], aR: [-1.05, 0.75, 0.2], aL: [-0.75, 0.55, 0.2], lean: 0.1, hd: 0.05});
  const deep: LabPose = F ? {...back, hip: 0.27, lean: 0.15} : {...back, hip: 0.265, lean: 0.04, aR: [-1.2, 0.8, 0.2], aL: [-0.9, 0.6, 0.2]};
  const fire = F ? front({hip: 0.26, fL: [0.2, 0, 0], fR: [0.2, 0, 0], aR: near.a, stR: near.st, aL: far.a, stL: far.st, fist: 1.7, fistL: 1.7, hy: 0.02, lean: -0.05, sq: 0.97})
    : pose({hip: 0.27, fL: [0.24, 0, 0], fR: [-0.24, 0, 0.1], aR: [1.6, -0.04, 0.2], aL: [1.48, 0, 0.2], lean: 0.24, hd: -0.1, sq: 1.03});
  const push: LabPose = F ? {...fire, hip: 0.275, sq: 1} : {...fire, lean: 0.12, hip: 0.29};
  const p = track(f, [[f0, N], [f0 + 14, back], [go - still, deep], [go, {...deep, hip: deep.hip - 0.01}], [go + 3, fire, 'snap'], [end - 4, push], [end + 14, N]]);
  const tr = f < go - still ? jit(f, 0.01 * cl((f - f0) / (go - f0))) : f >= go && f < end ? jit(f, 0.008) : 0;
  return body({...p, sq: p.sq + tr}, o, {act: F || f < go - 1 ? 'idle' : 'conjure', expr: f < go || f > end + 4 ? 'angry' : 'shout'});
}

/** SLASH: the arm goes up and back over the head, the whole body follows it down through the cut and stays low */
export function castSlash(f: number, f0: number, go: number, o: Look & {hold?: number} = {}): Body {
  const end = go + 5 + (o.hold ?? 22), F = o.view === 'front', N = rest(o); if (off(f, f0, end + 12)) return {};
  const up = F ? front({hip: 0.37, fL: [0.08, 0, 0], fR: [0.08, 0, 0], aR: [2.5, 0, 0], stR: 1.45, aL: [0.75, 0.5, 0], lean: 0.12, hd: -0.05})
    : pose({hip: 0.36, fL: [0.1, 0, 0], fR: [-0.14, 0, 0], aR: [3.72, 0, 0], stR: 1.65, aL: [0.9, 0.5, 0], lean: -0.2, hd: 0.08});
  const cut = F ? front({hip: 0.27, fL: [0.24, 0, 0], fR: [0.2, 0, 0], aR: [-0.6, -0.1, 0], stR: 1.3, aL: [1.05, 0.3, 0], lean: -0.2, hd: 0.1, hy: -0.02})
    : pose({hip: 0.25, fL: [0.26, 0, 0], fR: [-0.24, 0, 0.15], aR: [0.55, 0.05, 0], stR: 1.35, aL: [-1.1, 0.3, 0], lean: 0.42, hd: -0.22});
  const wind: LabPose = {...up, lean: up.lean * 1.35, hip: up.hip - 0.015};
  return body(track(f, [[f0, N], [f0 + 12, up], [go, wind], [go + 4, cut, 'snap'], [end, {...cut, lean: cut.lean * 0.86}], [end + 12, N]]), o, {act: 'idle', expr: f < go || f > end ? 'angry' : 'rage'});
}

/** POWER UP: fists drawn in and down, a crouch that shakes harder and harder, then chest out, arms flung wide, a roar. Front view, turn 0, unless told otherwise */
export function powerUp(f: number, f0: number, go: number, end: number, o: Look = {}): Body {
  if (!effectOn() || f < f0 || f >= end + 14) return {};
  if (!labOn()) return {act: f < go ? 'flex' : 'cheer', expr: f < go ? 'angry' : 'shout', view: 'front'};
  const L: Look = {view: 'front', turn: 0, ...o}, N = L.view === 'front' ? FRONT : SIDE;
  const low = L.view === 'front' ? front({hip: 0.27, fL: [0.17, 0, 0], fR: [0.17, 0, 0], aL: [0.62, -1.0, 0], aR: [0.62, -1.0, 0], hy: -0.035, sq: 0.95})
    : pose({hip: 0.27, fL: [0.15, 0, 0], fR: [-0.15, 0, 0], aR: [-0.55, 1.75, 0], aL: [-0.3, 1.6, 0], lean: 0.26, hd: -0.16, hy: -0.03, sq: 0.95});
  const roar = L.view === 'front' ? front({hip: 0.33, fL: [0.19, 0, 0], fR: [0.19, 0, 0], aL: [0.95, 0.7, 0], aR: [0.95, 0.7, 0], hy: 0.035, sq: 1.05})
    : pose({hip: 0.31, fL: [0.19, 0, 0], fR: [-0.2, 0, 0], aR: [-0.75, 0.35, 0], aL: [-1.15, 0.3, 0], lean: -0.2, hd: 0.26, hy: 0.03, sq: 1.05});
  const p = track(f, [[f0, N], [f0 + 14, low], [go, {...low, hip: 0.25, sq: 0.92}], [go + 4, roar, 'snap'], [end, roar], [end + 14, N]]);
  const u = f < go ? 0.012 * cl((f - f0 - 8) / (go - f0 - 8)) : f < end ? 0.013 : 0;
  return body({...p, sq: p.sq + jit(f, u), roll: jit(f + 1, u * 0.5)}, L, {act: 'idle', expr: f < go || f > end + 2 ? 'angry' : 'shout'});
}

/** CHANT: hands together at the chest, eyes closed; then one palm thrown at the target */
export function castSpell(f: number, f0: number, go: number, o: Look & {hold?: number} = {}): Body {
  const end = go + (o.hold ?? 26), F = o.view === 'front', N = rest(o), palm = pokeTo('R', 0.3, 0.27); if (off(f, f0, end + 12)) return {};
  const pray = F ? front({turn: 0, aR: handTo('R', 0.025, 0.27, 0.8), aL: handTo('L', -0.025, 0.27, 0.8), hd: 0, hy: -0.02}) : pose({aR: [0.35, 1.75, 0.3], aL: [0.45, 1.65, 0.3], hd: -0.1, lean: 0.03});
  const cast = F ? front({hip: 0.33, fL: [0.15, 0, 0], fR: [0.15, 0, 0], aR: palm.a, stR: palm.st, fist: 1.8, aL: [0.6, 0.45, 0], lean: 0.05})
    : pose({hip: 0.34, fL: [0.17, 0, 0], fR: [-0.17, 0, 0], aR: [1.62, 0, 0.4], aL: [-0.7, 0.5, 0], lean: 0.13, hd: -0.04});
  const kick: LabPose = F ? {...cast, lean: -0.05, hip: 0.345} : {...cast, lean: -0.03, aR: [1.85, 0.1, 0.5]};
  const p = track(f, [[f0, N], [f0 + 12, pray], [go - 6, {...pray, hip: 0.37}], [go, cast, 'snap'], [go + 3, kick, 'snap'], [go + 12, cast], [end, cast], [end + 12, N]]);
  return body({...p, hy: p.hy + (f > f0 + 12 && f < go - 6 ? 0.006 * Math.sin((f - f0) * 0.45) : 0)}, o, {act: F ? 'idle' : 'conjure', expr: f < go - 6 ? 'closed' : 'angry'});
}

/** STRETCH PUNCH: the arm is pulled far back, then shoots out, hangs there and snaps home. Side: `len` times its length. Front: the fist
 *  comes at the camera and fills the corner of the picture instead (`len` = how big, against its own size) */
export function stretchPunch(f: number, f0: number, go: number, o: Look & {len?: number; hold?: number} = {}): Body {
  const hold = o.hold ?? 14, F = o.view === 'front', N = rest(o), len = o.len ?? (F ? 9 : 2.7); if (off(f, f0, go + hold + 22)) return {};
  const near = pokeTo('R', 0.3, 0.13), home = pokeTo('R', 0.24, 0.3);
  const load = F ? front({hip: 0.31, fL: [0.15, 0, 0], fR: [0.12, 0, 0], aR: handTo('R', 0.4, 0.34, 0.8), aL: handTo('L', -0.12, 0.3, 0.7), lean: 0.2, hd: -0.12})
    : pose({hip: 0.3, fL: [0.22, 0, 0], fR: [-0.18, 0, 0], aR: [-1.45, 0.05, 0], stR: 1.3, aL: [1.2, 0.5, 0], lean: -0.22, hd: 0.12});
  const hit = F ? front({hip: 0.27, fL: [0.22, 0, 0], fR: [0.2, 0, 0], aR: [near.a[0], 0, 0.15 - near.a[0]], stR: near.st, fist: len, front: true, aL: [0.8, 0.5, 0], lean: -0.06, hd: 0.04, hy: -0.02})
    : pose({hip: 0.27, fL: [0.27, 0, 0], fR: [-0.27, 0, 0.15], aR: [1.9, 0, 0], stR: len, fist: 2.6, aL: [-0.9, 0.9, 0], lean: 0.33, hd: -0.16});
  const pass: LabPose = F ? {...hit, aR: home.a, stR: home.st, fist: 1.8, lean: 0.05} : {...hit, stR: 0.8, fist: 1.2, lean: 0.1, aR: [0.9, 0.9, 0]};
  const back: LabPose = F ? {...pass, fist: 1.2, hip: 0.31, front: false} : {...hit, stR: 0.8, fist: 1, lean: 0.12, aR: [1.2, 0.7, 0]};
  return body(track(f, [[f0, N], [f0 + 16, load], [go, {...load, stR: (load.stR ?? 1) * 1.12, lean: load.lean * 1.2}], [go + 2, pass, 'snap'], [go + 4, hit, 'snap'], [go + hold, {...hit, stR: (hit.stR ?? 1) * 0.97, fist: (hit.fist ?? 1) * 0.95}], [go + hold + 5, back, 'in'], [go + hold + 20, N]]), o, {act: 'idle', expr: f < go || f > go + hold + 5 ? 'angry' : 'shout'});
}

/** HAND SEALS: a row of different signs in front of the chest, each held long enough to read, the last one held still; then both palms open
 *  and it goes off. `sealAt` tells which sign shows (for sound cues and lights) */
export type SealO = Look & {seals?: Seal[]; still?: number; hold?: number};
export function sealAt(f: number, f0: number, go: number, o: SealO = {}): {i: number; t: number; seal: Seal; step: number} {
  const L = o.seals ?? SEALS, a = f0 + 8, step = Math.max(1, (go - (o.still ?? 8) - a) / L.length), i = Math.min(L.length - 1, Math.max(0, Math.floor((f - a) / step))); return {i, t: f - a - i * step, seal: L[i], step};
}
export function handSeals(f: number, f0: number, go: number, o: SealO = {}): Body {
  const L: Look = {turn: 0, view: 'front', ...o}, end = go + (o.hold ?? 24), F = L.view === 'front', N = rest(L); if (off(f, f0, end + 12)) return {};
  const at = (y: number, st: number, i: number): Partial<LabPose> => (F ? {aR: handTo('R', 0.04, y, st), aL: handTo('L', -0.04, y, st), stR: st, stL: st} : {aR: [0.55 + (y - 0.2) * 2, 1.0, 0], aL: [0.65 + (y - 0.2) * 2, 0.95, 0]});
  const sign = (i: number, s: Seal | ''): LabPose => { const y = [0.2, 0.17, 0.2, 0.18][i % 4], o2 = {...at(y, [0.95, 0.8, 1.05, 0.85][i % 4], i), hip: 0.355 - 0.012 * (i % 2), lean: F ? 0.05 * (i % 2 ? 1 : -1) : 0.05 + 0.04 * (i % 2), hd: F ? -0.03 * (i % 2 ? 1 : -1) : -0.05, seal: s, fL: [0.1, 0, 0] as V3, fR: (F ? [0.1, 0, 0] : [-0.1, 0, 0]) as V3}; return F ? front(o2) : pose(o2); };
  const r = pokeTo('R', 0.3, 0.27), l = pokeTo('L', -0.3, 0.27), burst = F ? front({hip: 0.28, fL: [0.21, 0, 0], fR: [0.21, 0, 0], aR: r.a, stR: r.st, aL: l.a, stL: l.st, fist: 1.9, fistL: 1.9, hy: 0.02})
    : pose({hip: 0.29, fL: [0.22, 0, 0], fR: [-0.2, 0, 0], aR: [1.75, 0, 0.3], aL: [1.35, 0, 0.3], fist: 1.4, fistL: 1.4, lean: 0.16, hd: -0.05});
  let p: LabPose;
  if (f < f0 + 8) p = track(f, [[f0, N], [f0 + 8, sign(0, '')]]);
  else if (f < go) { const q = sealAt(f, f0, go, o), k = Math.exp(-Math.max(0, q.t) / 1.6); p = sign(q.i, q.seal); p = {...p, sq: 1 + (f < go - (o.still ?? 8) ? 0.035 * k : 0), hy: p.hy + 0.012 * k}; }   // a sign snaps in: no in-between to blur two of them
  else p = track(f, [[go, {...sign(0, ''), hip: 0.33}], [go + 3, burst, 'snap'], [end, burst], [end + 12, N]]);
  return body(p, L, {act: 'idle', expr: f < go || f > end ? 'angry' : 'shout'});
}

const DASH = {side: pose({hip: 0.25, fL: [0.26, 0, 0], fR: [-0.3, 0.05, -0.5], aR: [-1.2, 0.35, 0], aL: [-0.95, 0.35, 0], lean: 0.5, hd: -0.3}), front: front({hip: 0.27, fL: [0.18, 0, 0], fR: [0.08, 0, 0], aR: [0.95, 0.2, 0], aL: [0.95, 0.2, 0], lean: 0.1, hy: -0.04})};
/** FLASH STEP, the body only (the whole move with its afterimages is flashMove): a dip, gone for `gone` frames, there again low and sliding to a stop. Gives `p` as well; with a lab off the person walks over
 *  instead. `lead`: the clip that brings him here (a run with stop: false that ends `ante` frames before `go`): the dip then grows out of its last pose, not out of a stand. Front view: `from` and `to` may differ in depth, so somebody can appear right in front of the camera */
export function flashStep(f: number, from: V3, to: V3, go: number, o: Look & {gone?: number; ante?: number; lead?: Clip} = {}): Body & {p: V3} {
  const gone = o.gone ?? 4, ante = o.ante ?? 8, w = sm((f - go + 10) / 24); if (!effectOn() || !labOn()) return {p: from.map((v, i) => v + (to[i] - v) * w) as V3, act: w > 0 && w < 1 ? 'walk' : 'idle'};
  const F = Math.floor(f + 0.5), p = F < go + Math.ceil(gone / 2) ? from : to, back = go + gone, dir = o.dir ?? ((to[0] >= from[0] ? 1 : -1) as Dir), L: Look = {...o, dir}, fr = o.view === 'front', N = rest(L);
  if (off(f, go - ante, back + 20)) return {p, view: o.view ?? 'side', dir};
  const dip = fr ? front({hip: 0.28, fL: [0.13, 0, 0], fR: [0.13, 0, 0], aR: [0.4, -0.5, 0], aL: [0.4, -0.5, 0], hy: -0.03, lean: 0.06}) : pose({hip: 0.28, fL: [0.13, 0, 0], fR: [-0.13, 0, 0], aR: [-0.6, 0.5, 0], aL: [-0.5, 0.5, 0], lean: 0.25, hd: -0.12});
  const land = fr ? front({hip: 0.24, fL: [0.27, 0, 0], fR: [0.27, 0, 0], aR: [1.05, 0.15, 0], aL: [1.05, 0.15, 0], hy: -0.045, sq: 0.94}) : pose({hip: 0.25, fL: [0.27, 0, 0], fR: [-0.25, 0, 0], aR: [-1.15, 0.2, 0], aL: [-0.95, 0.2, 0], lean: 0.32, hd: -0.2, sq: 0.96});
  const q = F < back ? track(f, [[go - ante, o.lead ? o.lead.pose(o.lead.f1) : N], [go, dip]]) : track(f, [[back, land], [back + 6, {...land, hip: 0.27, sq: 1}], [back + 20, N]]), s = F >= back ? 0.16 * Math.exp(-(F - back) / 2.5) : 0, D = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1;
  return {p: [p[0] - s * (to[0] - from[0]) / D, p[1], p[2] - s * (to[2] - from[2]) / D], ...body({...q, hide: F >= go && F < back}, L, {act: 'idle', expr: 'angry'})};
}

/** the hand of a move at any frame, so a cue can follow it: at: (f) => handOf(castBeam(f, f0, go, end), P, 'R', who). Camera near azimuth 0 */
export const handOf = (b: Body, p: V3, arm: 'R' | 'L' = 'R', who?: PersonP['who']): V3 => (b.lab && who ? labPts(who, b.lab, p, b.view === 'front' ? 'front' : 'side', b.dir ?? 1)[arm === 'R' ? 'handR' : 'handL'] : [p[0], p[1] + STAND + 0.2, p[2]]);

// ---------- both halves together: body(f) for the person, cues for EFFECTS. Lengths follow the size of the character ----------
export type Move<B = Body> = {body: (f: number) => B; cues: Cue[]};
type MoveO = Look & {who: PersonP['who']; p: V3; f0: number; go: number; color?: string; dim?: number; aim?: V3};   // aim = where it flies, metres from p's hand (not scaled)
const lit = (cues: Cue[]): Cue[] => cues.map((c) => ({...c, body: true})), size = (who: PersonP['who']) => LOOKS[who].scale ?? 1;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const aimOf = (o: MoveO, side: V3, fr: V3): V3 => { const d = o.dir ?? 1, a = o.aim ?? (o.view === 'front' ? fr : side); return o.aim ? a : [a[0] * d, a[1] * size(o.who), a[2]]; };   // the drop follows the body, or a child's shot ends in the ground

/** `light`: how much the beam lights the caster, the target and the set (1). The default stays under the gate's limit for a face, also with an aura of power 2.
 *  In an act with BEAM_HITS = 'stop' the ball sits in front of the palms and goes with them, and the shaft ends at the first body or solid on its way: `hit` = what happens there, `pierce` = it goes through (strike.ts) */
export function beamMove(o: MoveO & {end?: number; light?: number; pierce?: boolean; hit?: BeamHit}): Move {
  const {who, p, f0, go, color = '#3f9dff'} = o, F = o.view === 'front', end = o.end ?? go + 46, S = size(who), d = o.dir ?? 1, b = (f: number) => castBeam(f, f0, go, end, o), palm = handOf(b(go + 6), p, 'R', who), 
    kid = cl((0.9 - S) / 0.2), at: V3 = F ? add(palm, [-0.04 * d * S, 0, 0.12]) : add(palm, [(0.08 + 0.12 * kid) * d * S, -0.05 * kid * S, 0.02]), wide = (F ? 0.13 : 0.2 - 0.05 * kid) * S,
    held: V3 = F ? [-0.04 * d * S, 0, 0.1 + wide] : [Math.max((0.08 + 0.12 * kid) * S, wide * 1.15 + 0.01) * d, -0.05 * kid * S, 0.03], tip = add(palm, held), from = beamsStop() ? (f: number) => add(handOf(b(Math.max(f, go + 3)), p, 'R', who), held) : at, aim = aimOf(o, [5, 0.05, 0], [1.5, -0.12, 4]);   // kid: a child's arms are short beside his big head, so the ball is smaller and further out
  return {body: b, cues: lit([
    {kind: 'dim', f0, f1: end + 12, at: p, k: o.dim ?? 0.75, attack: 36},
    {kind: 'charge', f0: f0 + 6, f1: go, at: (f) => add(handOf(b(f), p, 'R', who), [0, 0, F ? 0.1 : 0]), color, still: 8, radius: 0.9 * S, core: 0.085 * S},
    {kind: 'beam', f0: go + 2, f1: end + 2, at: from, to: beamsStop() ? add(tip, aim) : add(at, aim), color, width: wide, light: o.light, by: who, ...(o.pierce ? {pierce: true} : {}), ...(o.hit ? {hit: o.hit} : {})},
    {kind: 'shock', f0: go + 2, f1: go + 24, at: palm, color, radius: 2.6 * S, amp: 24}])};
}
export function slashMove(o: MoveO): Move {
  const {who, p, f0, go, color = '#a45cff'} = o, F = o.view === 'front', S = size(who), d = o.dir ?? 1, b = (f: number) => castSlash(f, f0, go, o), from = add(p, F ? [0.25 * d * S, 0.6 * S, 0.3] : [0.3 * d * S, 0.8 * S, 0.05]);
  return {body: b, cues: lit([
    {kind: 'dim', f0, f1: go + 40, at: p, k: o.dim ?? 0.6, attack: 20},
    {kind: 'slash', f0: go + 1, f1: go + 10, at: add(p, [0.12 * d * S, 0.72 * S, 0.1]), color, radius: 0.8 * S, thick: 0.26, dir: d},
    {kind: 'slash', f0: go + 3, f1: go + (F ? 21 : 33), at: from, to: add(from, aimOf(o, [3, 0.05, 0], [0.75, -0.3, 3])), color, radius: (F ? 0.5 : 0.85) * S, thick: F ? 0.34 : 0.36, tilt: F ? -0.5 : -0.2, dir: d}])};
}
/** `keep`: the story frame until which he stays alight. The flame (and the dark that lets it read) then goes with him, whatever he does after the move and however often
 *  the picture cuts: one cue, so strength and phase run on. Without it it ends with the pose, where he stood. `clear`: Aura.clear
 *  `travel`: while he is alight a gait that would walk runs or flash-steps, in an act with POWERED_MOVE (lab/motion/README.md, "Powered up"); 'walk' = he walks on purpose.
 *  Its cues also play with the motion lab off: a standing person may be on fire */
export function powerMove(o: MoveO & {end: number; keep?: number; clear?: number; travel?: 'fast' | 'walk'}): Move {
  if (o.keep && effectOn()) alight(o.who, o.go, o.keep, {color: o.color ?? '#ff7a1f', walk: o.travel === 'walk'});
  const {who, p, f0, go, end, color = '#ff7a1f'} = o, S = size(who), a = (S + 1) / 2;   // the aura of a small person is not that much smaller
  return {body: (f) => powerUp(f, f0, go, end, o), cues: [
    {kind: 'dim', f0, f1: Math.max(end + 20, o.keep ?? 0), at: p, k: o.dim ?? 0.8, attack: 40},
    {kind: 'debris', f0: f0 + 18, f1: end + 14, at: p, color, n: 18, radius: 1.15 * a, rise: 1.5 * a},
    {kind: 'crack', f0: f0 + 22, f1: end + 20, at: add(p, [0, 0, 0.1]), radius: 1.6 * a, grow: 34, fade: 1, hot: 200, color},
    {kind: 'aura', f0: f0 + 10, f1: go, at: p, color, power: 0.8, w: 1.8 * a, h: 2.1 * a, attack: 24, release: 2},
    {kind: 'aura', f0: go, f1: Math.max(end + 20, o.keep ?? 0), at: o.keep ? onWho(who) : p, color, power: 2, w: 1.9 * a, h: 2.5 * a, attack: 3, release: 10, clear: o.clear, ...(o.travel === 'walk' ? {walk: 'ok' as const} : {})},
    {kind: 'shock', f0: go, f1: go + 26, at: add(p, [0, 0.5 * S, 0]), color, radius: 4 * a, amp: 36, impact: true}]};
}
/** `hit`, `pierce`: as in beamMove, for the three shots */
export function spellMove(o: MoveO & {shot?: string; pierce?: boolean; hit?: BeamHit}): Move {
  const {who, p, f0, go, color = '#9fd8ff'} = o, F = o.view === 'front', S = size(who), d = o.dir ?? 1, b = (f: number) => castSpell(f, f0, go, o), palm = handOf(b(go + 1), p, 'R', who), at = add(palm, F ? [0.05 * d * S, -0.02 * S, 0.14] : [0.2 * d * S, 0, 0.02]), to = aimOf(o, [3.6, 0.12, 0], [0.5, 0.3, 3.6]);
  return {body: b, cues: lit([
    {kind: 'dim', f0, f1: go + 34, at: p, k: o.dim ?? 0.8, attack: 30},
    {kind: 'circle', f0: f0 + 8, f1: go + 26, at: add(p, [0, 0.03, 0]), color, radius: 0.95 * S, grow: 34},
    {kind: 'circle', f0: go - 12, f1: go + 22, at: add(at, [-0.04 * d * S, 0, 0]), n: F ? [0.25 * d, 0, 1] : [0.75 * d, 0, 0.66], color, radius: (F ? 0.36 : 0.45) * S, grow: 12, spin: 0.09},
    ...[0, 7, 14].map((q): Cue => ({kind: 'beam', f0: go + 2 + q, f1: go + (F ? 22 : 24) + q, at, to: add(at, [to[0], to[1] - 0.012 * q, to[2]]), color: o.shot ?? '#4fb0ff', width: 0.11 * S, reach: F ? 20 : 22, tail: 0.6, attack: 1, release: 2, seed: q, by: who, ...(o.pierce ? {pierce: true} : {}), ...(o.hit ? {hit: o.hit} : {})}))])};
}
/** `impact`: the fist hits something: the layers and the mark of impact() (impact.ts) in place of the plain burst, e.g. {on: DOOR, decal: 'crack'} */
export function punchMove(o: MoveO & {len?: number; hold?: number; impact?: Omit<Partial<ImpactO>, 'f' | 'at'>}): Move {
  const {who, p, f0, go, color = '#ff7a1f'} = o, F = o.view === 'front', S = size(who), d = o.dir ?? 1, b = (f: number) => stretchPunch(f, f0, go, o), fist = handOf(b(go + 5), p, 'R', who);
  // the burst starts after two clean frames of the fist and stays BEHIND it (seen from the camera), so the fist is always a dark shape on light
  return {body: b, cues: lit([
    {kind: 'dim', f0, f1: go + 40, at: p, k: o.dim ?? 0.45, attack: 24},
    F ? {kind: 'rush', f0: go + 2, f1: go + 12, at: add(fist, [-0.5 * d, 0.25, -2.2]), to: add(fist, [0.02 * d, 0, -0.12]), color, n: 26, radius: 0.55 * S, width: 0.02}
      : {kind: 'rush', f0: go + 2, f1: go + 10, at: [p[0] + 0.45 * d * S, fist[1], p[2] + 0.05], to: [fist[0], fist[1], p[2] + 0.05], color, n: 16, radius: 0.2 * S},
    ...(o.impact ? impact({f: go + 4, at: fist, n: F ? [0, 0, 1] : [-d, 0, 0], force: 1.1, color, ...o.impact}) : [
    {kind: 'sheet', f0: go + 6, f1: go + 30, at: F ? add(p, [0.15 * d * S, 0.75 * S, -0.7]) : add(fist, [0.36 * d * S, 0, -0.3]), color, size: (F ? 2.3 : 1.4) * S},
    {kind: 'shock', f0: go + 4, f1: go + 22, at: fist, color, radius: 2 * S, amp: 26, ground: false, force: 1}] as Cue[])])};
}
/** `keep`, `clear`, `travel`: as in powerMove */
export function sealMove(o: MoveO & SealO & {keep?: number; clear?: number; travel?: 'fast' | 'walk'}): Move {
  if (o.keep && effectOn()) alight(o.who, o.go, o.keep, {color: o.color ?? '#ff7a1f', walk: o.travel === 'walk'});
  const {who, p, f0, go, color = '#ff7a1f'} = o, S = size(who), b = (f: number) => handSeals(f, f0, go, o), n = (o.seals ?? SEALS).length, mid = (f: number): V3 => { const R = handOf(b(f), p, 'R', who), L = handOf(b(f), p, 'L', who); return [(R[0] + L[0]) / 2, (R[1] + L[1]) / 2, p[2] - 0.12]; }, st = sealAt(f0, f0, go, o).step;
  return {body: b, cues: lit([
    {kind: 'dim', f0, f1: Math.max(go + 40, o.keep ?? 0), at: p, k: o.dim ?? 0.75, attack: 24},
    // a beat of light behind every sign: it sets the dark outline off and gives the change a rhythm
    ...Array.from({length: n}, (_, i): Cue => { const a = Math.round(f0 + 8 + i * st); return {kind: 'light', f0: a, f1: Math.round(a + Math.min(st, 8)), at: add(mid(a + 1), [0, 0, 0.75]), color, i: 0.5 + 0.6 * i / n, range: 2, attack: 1, release: 6, sound: 'seal'}; }),
    {kind: 'aura', f0: f0 + 20, f1: go, at: p, color, power: 0.7, w: 1.7 * S, h: 1.9 * S, attack: 40, release: 2},
    {kind: 'aura', f0: go + 2, f1: Math.max(go + 40, o.keep ?? 0), at: o.keep ? onWho(who) : p, color, power: 1.6, w: 1.9 * S, h: 2.4 * S, attack: 3, release: 14, clear: o.clear, ...(o.travel === 'walk' ? {walk: 'ok' as const} : {})},
    {kind: 'sheet', f0: go + 1, f1: go + 33, at: add(p, [0, 0.75 * S, -0.6]), color, size: 2.8 * S},
    {kind: 'crack', f0: go + 1, f1: go + 40, at: add(p, [0, 0, 0.1]), radius: 1.5 * S, grow: 8, fade: 14, hot: 60, color},
    {kind: 'shock', f0: go + 1, f1: go + 27, at: add(p, [0, 0.55 * S, 0]), color, radius: 3.6 * S, amp: 34}])};
}
export function flashMove(o: Omit<MoveO, 'p' | 'f0' | 'aim'> & {from: V3; to: V3; gone?: number; ante?: number; lead?: Clip}): Move<Body & {p: V3}> {
  const {who, from, to, go, color = '#a45cff'} = o, S = size(who), v = o.view ?? 'side', dir = o.dir ?? ((to[0] >= from[0] ? 1 : -1) as Dir), mid = 0.65 * S;
  return {body: (f) => flashStep(f, from, to, go, o), cues: lit([
    {kind: 'dim', f0: go - 22, f1: go + 34, at: from, k: o.dim ?? 0.6, attack: 20, release: 14},
    {kind: 'ghost', f0: go, f1: go + 20, at: from, to, who, pose: {...DASH[v], turn: o.turn ?? DASH[v].turn}, view: v, dir, color, n: 3},
    {kind: 'rush', f0: go, f1: go + 7, at: add(from, [0, mid, 0]), to: add(to, [0, mid, 0]), color, n: 18, radius: 0.5 * S}])};
}
const shade = (c: string, k = 0.45) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** the light of the flash steps in a clip (gait, flash, a chain of them): afterimages and speed lines for each, in the colour of his aura unless `color` says otherwise. A clip without a flash step
 *  gives nothing, so it can stand in EFFECTS for every clip of somebody who is powered up: ...stepCues(WAY) */
export function stepCues(clip: Clip | Clip[], o: {color?: string; n?: number} = {}): Cue[] {
  return lit((Array.isArray(clip) ? clip : [clip]).flatMap((c) => c.steps ?? []).flatMap((s: Step, i): Cue[] => { const S = size(s.who), v = s.view === 'side' ? 'side' as const : 'front' as const, mid = 0.65 * S, lit_ = litAt(s.who, s.go), color = o.color ?? lit_?.color ?? '#a45cff', dark = lit_ ? shade(color) : color;   // in front of his own flame an afterimage has to be darker than it
    return [{kind: 'ghost', f0: s.go, f1: s.go + 16, at: s.from, to: s.to, who: s.who, pose: DASH[v], view: v, dir: s.dir, color: dark, n: o.n ?? 3, seed: i}, {kind: 'rush', f0: s.go, f1: s.go + 7, at: add(s.from, [0, mid, 0]), to: add(s.to, [0, mid, 0]), color, n: 18, radius: 0.5 * S, seed: i}]; }));
}
