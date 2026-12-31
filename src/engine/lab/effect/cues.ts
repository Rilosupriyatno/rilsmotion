// LAB effects: what an act can ask for. Pure data, no DOM: the gates read the same list. An act exports `EFFECTS: Cue[]` from stage.ts;
// numbers that work: README.md. Frames are absolute story frames (as in stage.ts), lengths are metres unless a comment says px.
import type {V3} from '../../core/clock';
import type {Over} from '../motion/flight';
import type {LabPose} from '../motion/clips';
import {labOn} from '../motion/flag';
import type {PersonP} from '../../chars/rig';
import {effectOn} from './flag';
import type {Solid} from '../../check/solid';

export type At = V3 | ((f: number) => V3);
type Base = {f0: number; f1: number; at: At; color?: string; seed?: number;
  on?: number;              // a new drawing every `on` frames (2 = on twos, 3 = on threes)
  cut?: 'ok';               // this effect may be broken by a camera cut on purpose (the gate says nothing)
  force?: number;           // this cue is where a blow lands, this hard (0.5 a jab, 1 heavy): what the hit sounds are made from (lab/sound, "hits"). Changes nothing in the picture
  landed?: 'body' | 'solid'; // with `force`: what it lands on, when a beam does it (strike.ts): the contact is heard, without the whoosh of a fist
  sound?: string | false;   // what it is heard as when the act plays power sounds (lab/sound/README.md): left out = by its kind, false = silent, or a kind: 'seal'
  body?: boolean};          // the light half of a power move (moves.ts): not drawn when the motion lab is off and nobody makes the move
export type Charge = Base & {kind: 'charge'; radius?: number; core?: number; still?: number};   // energy pulled into a point; the last `still` frames hold their breath
export type Shock = Base & {kind: 'shock'; radius?: number; amp?: number; ground?: boolean; n?: V3; impact?: boolean};   // amp = px on the 1920-high frame; impact = 2 two-tone frames; n = the ring stands in the air at `at`, facing this way (a fist on a door), instead of lying on the ground
export type Sheet = Base & {kind: 'sheet'; size?: number; sheet?: 'burst' | 'smoke'};
export type Light = Base & {kind: 'light'; i?: number; range?: number; back?: boolean; flicker?: number; orb?: number; attack?: number; release?: number};   // orb = draw the source, radius in m; back = behind the subject: rims all round
export type Decal = Base & {kind: 'burn' | 'frost' | 'crack' | 'scorch'; radius?: number; n?: V3; grow?: number; fade?: number; hot?: number; solid?: Solid | Solid[]};   // n = surface normal; grow / fade / hot in frames; solid = what was hit: the mark stays on it, goes round its corners, and is gone with it (`during`)
export type Hit = Base & {kind: 'hit'; size?: number; n?: V3};                 // the flash of a contact: a hard star with a hole that opens, and a double ring facing n. size = its radius in m
export type Sparks = Base & {kind: 'sparks'; n?: V3; count?: number; chips?: number; reach?: number; width?: number};   // thick sparks thrown off a surface that faces n, and chips of it that fall and stay down. reach = m
export type Streaks = Base & {kind: 'streaks'; count?: number; hole?: number};   // speed lines from the edge of the picture to the point. hole = the free middle, m
export type Bolt = Base & {kind: 'bolt'; to: At; width?: number; jag?: number; branches?: number};
/** power: 0-1 fades the coat; 1-2.5 thickens it (anime power-up), 1 and below draw exactly the plain coat */
export type Aura = Base & {kind: 'aura'; w?: number; h?: number; power?: number; strands?: number; motes?: number; attack?: number; release?: number; clear?: number; walk?: 'ok'};   // walk: 'ok' = he may walk while it burns (the gate says nothing); clear 0..1: the inside of a thick coat (power > 1) lets people behind it through, the rim stays
export type Flow = Base & {kind: 'flow'; n?: number; len?: number; radius?: number; rise?: number; width?: number};   // free curl-noise ribbons round a point
export type Haze = Base & {kind: 'haze'; radius?: number; amp?: number; attack?: number; release?: number};   // amp = px
export type Dim = Base & {kind: 'dim'; k?: number; attack?: number; release?: number};
export type Beam = Base & {kind: 'beam'; to: At; width?: number; reach?: number; tail?: number; light?: number; attack?: number; release?: number;
  by?: PersonP['who'];      // who throws it (left out: whoever stands at `at`)
  pierce?: boolean;         // it goes through everybody and everything on purpose (in an act where beams stop: BEAM_HITS, strike.ts)
  hit?: BeamHit;            // what happens where it stops
  stop?: number};           // made by strike.ts: the frame of the contact, from which the head is flat and splashes   // width = radius in m; reach = frames to get to `to`; tail = metres: a flying shot instead of a standing beam; light = how much it lights people and set (1), the shaft itself stays
/** react: 'knock' = he is thrown back and slides (default), 'hold' = he braces himself and keeps his place, false = the act plays it. force 0.5-1.4 (default: by the width of the beam). decal: the mark on a solid or the ground ('burn'), stay = story frame until which it stays */
export type BeamHit = {react?: 'knock' | 'hold' | false; force?: number; decal?: 'burn' | 'crack' | 'scorch' | false; stay?: number};
export type Slash = Base & {kind: 'slash'; to?: At; radius?: number; dir?: 1 | -1; thick?: number; tilt?: number};   // without `to`: the smear of the swing round `at`; with `to`: the crescent that flies off
export type Circle = Base & {kind: 'circle'; n?: V3; radius?: number; spin?: number; grow?: number; release?: number};   // n = the way it faces, spin = rad per frame, grow = frames to draw itself
export type Debris = Base & {kind: 'debris'; n?: number; radius?: number; rise?: number; size?: number; drop?: number};   // stones float up; in the last `drop` frames they fall
export type Rush = Base & {kind: 'rush'; to: At; n?: number; radius?: number; width?: number};   // speed lines along at -> to
export type Ghost = Base & {kind: 'ghost'; to: At; who: PersonP['who']; pose: LabPose; view?: 'side' | 'front'; dir?: 1 | -1; n?: number};   // n silhouettes of `who` in `pose` (hat, hair and clothes) left behind between two places
export type Cue = Charge | Shock | Sheet | Light | Decal | Bolt | Aura | Flow | Haze | Dim | Beam | Slash | Circle | Debris | Rush | Ghost | Hit | Sparks | Streaks;

/** how many of each the picture pass can show at once (fixed shader arrays) */
export const MAX = {light: 6, decal: 8, haze: 3, ring: 3};
export const DEFAULT_COLOR = '#5ab4ff';
export const pos = (a: At, f: number): V3 => (typeof a === 'function' ? a(f) : a);
export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const BODIES = labOn();
export const live = (c: Cue, f: number) => f >= c.f0 && f < c.f1 && (!c.body || BODIES);
/** frames since the cue began, held on twos / threes: the anime frame-step */
export const held = (c: Cue, f: number, on = c.on ?? 2) => Math.floor((f - c.f0) / on + 1e-6) * on;
/** 0..1 fade in and out of a cue */
export const env = (c: Cue & {attack?: number; release?: number}, f: number, a = 5, r = 10) => sm((f - c.f0 + 1) / (c.attack ?? a)) * sm((c.f1 - f) / (c.release ?? r));

const go = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** where a beam ends right now, and how far along it is (0..1) */
export const beamAt = (c: Beam, f: number): {head: V3; k: number} => { const k = cl((f - c.f0 + 1) / (c.reach ?? 6)); return {head: go(pos(c.at, f), pos(c.to, f), k), k}; };
/** the flying crescent leaves fast and keeps its speed */
export const slashAt = (c: Slash, f: number): V3 => (c.to ? go(pos(c.at, f), pos(c.to, f), cl((f - c.f0) / (c.f1 - c.f0))) : pos(c.at, f));

/** lights a frame shows: the authored ones plus what bolts, auras, charges and bursts give off by themselves */
export type Lit = {p: V3; color: string; i: number; range: number; back: boolean};
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** aura light: as `power` up to 1, then it grows slowly (a thick aura must not wash the face out) */
const aur = (pw: number) => (pw <= 1 ? pw : 1 + 0.3 * Math.min(1.5, pw - 1));
export function lightsAt(cues: Cue[], f: number): Lit[] {
  const out: Lit[] = [];
  for (const c of cues) { if (!live(c, f)) continue; const color = c.color ?? DEFAULT_COLOR, p = pos(c.at, f), h = held(c, f);
    if (c.kind === 'light') out.push({p, color, i: (c.i ?? 1.2) * env(c, f, 3, 12) * (1 - (c.flicker ?? 0) * hash(h + (c.seed ?? 0))), range: c.range ?? 4, back: !!c.back});
    if (c.kind === 'aura') out.push({p: [p[0], p[1] + 0.7, p[2]], color, i: 0.75 * aur(c.power ?? 1) * env(c, f) * (0.88 + 0.12 * hash(h)), range: 3.2 * (1 + 0.2 * cl((c.power ?? 1) - 1)), back: true});
    if (c.kind === 'charge') { const u = (f - c.f0) / (c.f1 - c.f0); out.push({p, color, i: 1.3 * u * u, range: 1 + 2 * u, back: false}); }
    if (c.kind === 'bolt') { const u = (f - c.f0) / (c.f1 - c.f0), q = pos(c.to, f); out.push({p: [q[0], q[1] + 0.7, q[2] + 0.2], color, i: 2.2 * (1 - 0.6 * u) * (0.7 + 0.3 * hash(h)), range: 5, back: false}); }
    if (c.kind === 'beam') { const q = beamAt(c, f), k = env(c, f, 2, 8) * (0.85 + 0.15 * hash(h)) * (c.light ?? 1), far = cl(Math.hypot(q.head[0] - p[0], q.head[1] - p[1], q.head[2] - p[2]) / 4);
      // a standing beam lights at both ends. Near each other they are one light: the far end counts by its distance, or a short beam washes the caster's face out
      if (c.tail === undefined) out.push({p, color, i: 1.4 * k, range: 3.4, back: false}); out.push({p: q.head, color, i: (c.tail === undefined ? 1.6 * far : 0.8) * k, range: 3.6, back: false}); }
    if (c.kind === 'slash' && c.to) out.push({p: slashAt(c, f), color, i: 1.5 * env(c, f, 2, 8), range: 3, back: false});
    if (c.kind === 'circle') out.push({p: [p[0], p[1] + 0.25, p[2]], color, i: (Math.abs((c.n ?? [0, 1, 0])[1]) > 0.7 ? 0.8 : 0.4) * env(c, f, c.grow ?? 24, c.release ?? 10), range: 2.6, back: Math.abs((c.n ?? [0, 1, 0])[1]) > 0.7});
    if (c.kind === 'sheet' && c.sheet !== 'smoke') { const u = (f - c.f0) / (c.f1 - c.f0); out.push({p, color, i: 2 * (1 - sm(u * 2.2)), range: 4.5, back: false}); }
  }
  return out.filter((l) => l.i > 0.01).sort((a, b) => b.i - a.i).slice(0, MAX.light);
}

/** ANTICIPATION, the body half: crouch and tremble while the power gathers, `still` frames of nothing, then the release stretches and settles.
 *  Put the result on the person as `over` (engine/lab/motion/flight.ts Over; needs the motion lab). Off with the effect lab. */
export function windUp(f: number, f0: number, release: number, o: {dip?: number; still?: number; shake?: number} = {}): Over | undefined {
  if (!effectOn() || f < f0 || f > release + 22) return undefined;
  const dip = o.dip ?? 0.15, still = o.still ?? 8, u = cl((f - f0) / Math.max(1, release - still - f0)), t = f - release;
  if (t < 0) { const calm = f >= release - still, tr = calm ? 0 : (o.shake ?? 0.008) * u * (Math.floor((f + 0.5) / 2) % 2 ? 1 : -1);   // steps between frames: motion blur samples f +- 0.25 and must not average both poses
    return {sq: 1 - 0.09 * sm(u) - (calm ? 0.02 : 0) + tr, dip: dip * sm(u) * (calm ? 1.12 : 1), piv: 0, vy: 0}; }
  const s = Math.exp(-t / 5) * Math.cos(t * 0.62);   // a fast stretch that rings out
  return {sq: 1 + 0.11 * s * cl(t / 1.5 + 0.4), dip: 0, piv: 0, vy: 0};
}
