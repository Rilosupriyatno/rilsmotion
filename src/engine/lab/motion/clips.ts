// LAB motion (EXPERIMENT, opt-in): tempo gaits and gravity as pure functions of the story frame. See README.md.
// A Clip says where a person is (`pos`) and how the body is held (`pose`) at any (fractional) story frame.
//   sneak / walk / run   gait(who, style, from, to, f0, f1)
//   jump                 leap(who, from, to, apex, f0)
//   drop / drift         fall(who, at, y0, y1, f0, {style: 'drop' | 'leaf'})
//   lifted               rise(who, at, y0, y1, f0, f1)          (hovers after f1)
//   sequence             chain(a, b, c).at(f) -> PersonP for stage().people
// Feet are given relative to the hip in metres and solved with IK in LabCharacter, so a planted foot does not skate.
import type {PersonP} from '../../chars/rig';
import type {HandK} from '../../chars/charparts';
import {realOf, type V3} from '../../core/clock';
import {fastWhenLit, litAt, walksOnPurpose} from './alight';
import {labOn} from './flag';
import type {Seal} from './hands';

export type Foot = [number, number, number];   // x ahead of the hip (side view), ankle lift, foot rotation (+ = toe up)
export type Arm2 = [number, number, number];   // shoulder, elbow, wrist (+ = forward in side view, outward/up in front view)
export type LabPose = {
  k: number;              // weight over the act's own pose (0 = the act plays untouched)
  hip: number;            // hip height above the ground point (standing = STAND)
  fL: Foot; fR: Foot; aL: Arm2; aR: Arm2;
  lean: number; hd: number; hy: number;
  sq: number;             // whole-body squash (< 1) / stretch (> 1), volume kept
  roll: number;           // whole-body roll around the belly
  stL?: number; stR?: number;   // arm length (1 = the rig's own): a punch that stretches
  fist?: number;          // size of the right hand, the arm thickens with it (1 = the rig's own; keep the elbow straight)
  seal?: Seal | '';       // both hands drawn as one sign between them (hands.ts) instead of two balls
  fistL?: number; front?: boolean;   // the left hand; front = the right arm is drawn over the head (a fist at the camera)
  hide?: boolean;         // not drawn at all (between two places of a flash step)
  turn: number; look: number;   // face: 1.15 = side profile, 0 = to the camera, < 0 = back over the shoulder
  hL?: HandK; hR?: HandK;       // hand shapes of the rig (left out = the act's own; with hR, `front` shows that hand instead of the big fist)
  blade?: number;               // a blade in the right hand, 0..1 of its length (0 = none)
};
export type LabPerson = PersonP & {lab: LabPose & {ground: number; vy: number}};
export type FxEvent =
  | {kind: 'dust'; f: number; p: V3; s?: number; dir?: number; n?: number}                // dir: -1 / 1 = blown that way in x, 0 = ring
  | {kind: 'lines'; f0: number; f1: number; at: (f: number) => V3; dir: V3; s?: number};  // streaks trailing behind `dir`
export type KickE = {f: number; a: number; z: number};
/** a fist or foot that lands: what the hit sounds (lab/sound) and the impact effects (lab/effect) hang on. force: 0.5 a jab, 1 a finishing blow; at = the fist in the world on that frame.
 *  against: what it lands on; left out = found out from who and what stands there. stops = it was aimed at a target; taken = the one who is hit says so (hitReact) */
export type Blow = {who: PersonP['who']; f: number; force: number; dir: 1 | -1; at: V3; pos: V3; against?: 'air' | 'body' | 'solid'; stops?: boolean; taken?: boolean; sound?: false};
/** one flash step of a clip: gone from `from` on frame `go`, there again at `to` `gone` frames later. The light of it: stepCues (lab/effect/moves.ts) */
export type Step = {who: PersonP['who']; go: number; gone: number; from: V3; to: V3; view: 'side' | 'front' | 'back'; dir: 1 | -1};
export type Clip = {
  who: PersonP['who']; f0: number; f1: number;
  pos: (f: number) => V3; pose: (f: number) => LabPose;
  air: (f: number) => boolean; ground: number;
  meta: (f: number) => Partial<PersonP>; events: FxEvent[]; kicks: KickE[];
  /** absolute frame of the hit (leap / fall), for sound cues and reactions of other people */
  impact?: number;
  blows?: Blow[];
  steps?: Step[];
  at: (f: number) => LabPerson;
};
export type MotionOpts = Partial<Omit<PersonP, 'who' | 'p' | 'act' | 'from' | 'k'>>;

// ---------- math ----------
const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = <T extends number[]>(a: T, b: T, k: number) => a.map((v, i) => mix(v, b[i], k)) as T;
export const STAND = 0.385;   // hip height of a standing rig (leg length 0.395 minus a soft knee)
const REST: LabPose = {k: 1, hip: STAND, fL: [0.05, 0, 0], fR: [-0.05, 0, 0], aL: [-0.08, 0.15, 0], aR: [0.06, 0.18, 0], lean: 0, hd: 0, hy: 0, sq: 1, roll: 0, turn: 1.15, look: 0};
export const P = (o: Partial<LabPose>): LabPose => ({...REST, ...o});
/** what a pose without the optional number means (a gait knows nothing of arm length): chain() blends it with one that has it */
const OPT: Partial<Record<keyof LabPose, number>> = {stL: 1, stR: 1, fist: 1, fistL: 1, blade: 0};
export function mixPose(a: LabPose, b: LabPose, k: number): LabPose {
  if (k <= 0) return a; if (k >= 1) return b;
  const o = {...a} as any;
  for (const n of Object.keys({...b, ...a}) as (keyof LabPose)[]) { const x = a[n] ?? OPT[n], y = b[n] ?? OPT[n];   // switches and drawings change on arrival
    o[n] = Array.isArray(x) ? mix3(x as number[], y as number[], k) : typeof x === 'number' ? mix(x, y as number, k) : a[n]; }
  return o;
}

// ---------- clip plumbing ----------
type Raw = Omit<Clip, 'at' | 'meta' | 'air' | 'kicks'> & Partial<Pick<Clip, 'meta' | 'air' | 'kicks'>>;
const person = (c: Omit<Clip, 'at'>, f: number, pose = c.pose(f)): LabPerson => {
  const p = c.pos(f), vy = c.air(f) ? c.pos(f + 0.5)[1] - c.pos(f - 0.5)[1] : 0;
  return {who: c.who, act: 'idle', ...c.meta(f), p, ...(c.air(f) ? {lift: 'air' as const} : {}), lab: {...pose, ground: c.ground, vy}};
};
const clip = (r: Raw): Clip => {
  const c = {meta: () => ({}), air: () => false, kicks: [], ...r};
  return {...c, at: (f) => person(c, f)};
};
/** default facing for a move across the frame with the camera near az 0; pass {view, dir} for other cameras */
const facing = (from: V3, to: V3, o: MotionOpts): MotionOpts => {
  const dx = to[0] - from[0], dz = to[2] - from[2];
  return Math.abs(dx) >= Math.abs(dz) ? {view: 'side', dir: dx >= 0 ? 1 : -1, ...o} : {view: dz >= 0 ? 'front' : 'back', ...o};
};
/** play clips one after another; the body blends over `fade` frames at each seam (positions must meet: end of a = start of b) */
export function chain(...cs: Clip[]): Clip {
  const last = cs[cs.length - 1], idx = (f: number) => { let i = 0; while (i + 1 < cs.length && cs[i + 1].f0 <= f) i++; return i; };
  const fade = 4, pose = (f: number) => {
    const i = idx(f), c = cs[i], u = (f - c.f0) / fade;
    return i > 0 && u < 1 ? mixPose(cs[i - 1].pose(c.f0), c.pose(f), sm(u)) : c.pose(f);
  };
  return {who: last.who, f0: cs[0].f0, f1: last.f1, pos: (f) => cs[idx(f)].pos(f), pose, air: (f) => cs[idx(f)].air(f), ground: last.ground,
    meta: (f) => cs[idx(f)].meta(f), events: cs.flatMap((c) => c.events), kicks: cs.flatMap((c) => c.kicks), impact: last.impact, ...(cs.some((c) => c.blows) ? {blows: cs.flatMap((c) => c.blows ?? [])} : {}), ...(cs.some((c) => c.steps) ? {steps: cs.flatMap((c) => c.steps ?? [])} : {}),
    at: (f) => person(cs[idx(f)], f, pose(f))};
}
/** camera kicks of the hard landings (none with the motion lab off): `export const KICKS = [...labKicks(HERO)]` in takes.ts */
export const labKicks = (...cs: Clip[]) => (labOn() ? cs : []).flatMap((c) => c.kicks).map((k) => ({t: realOf(k.f / 30), a: k.a, z: k.z}));

// ---------- gaits ----------
export type GaitOpts = MotionOpts & {
  step?: number;        // step length (m); default per style
  listen?: number[];    // sneak: after which steps he freezes and looks around (default: once, in the middle, when there is time)
  start?: boolean;      // run: wind-up before the start (default true); false = already at full speed on f0
  stop?: boolean;       // run: skid + overshoot at the end (default true)
  expr2?: PersonP['expr'];  // expression while listening / skidding
  powered?: 'auto' | 'run' | 'flash' | false;   // walk: how he covers the ground instead. Left out = 'auto' while he is powered up (alight.ts), else he walks. false = he walks, alight or not
  hop?: number;         // powered: longest single flash step (m), as in flash()
};
/** how somebody with his power on gets from here to there: a run when there is room for one, else a flash step. Both start on f0 and are there by f1; with time to spare he is early and stands */
const RUN_AT = 0.2, RUN_REST = 33.5;   // m per frame; frames of wind-up, skid and settling that a run needs on top
function swift(who: PersonP['who'], from: V3, to: V3, f0: number, f1: number, o: GaitOpts, how: 'auto' | 'run' | 'flash'): Clip {
  const D = Math.hypot(to[0] - from[0], to[2] - from[2]), len = f1 - f0, want = D / RUN_AT + RUN_REST, full = D / Math.max(1, len - RUN_REST), {step: _s, hop: _h, ...oo} = o;
  if (how === 'flash' || how === 'auto' && (D < 1.8 || len < want && full > 0.32)) return flash(who, from, to, f0, f1, o);
  const r = gait(who, 'run', from, to, f0, Math.min(f1, f0 + Math.round(want)), {...oo, powered: undefined}); return {...r, f1};
}
const LOW = {side: {hip: 0.28, fL: [0.13, 0, 0], fR: [-0.13, 0, 0], aR: [-0.6, 0.5, 0], aL: [-0.5, 0.5, 0], lean: 0.25, hd: -0.12}, front: {hip: 0.28, fL: [0.13, 0, 0], fR: [0.13, 0, 0], aR: [0.4, -0.5, 0], aL: [0.4, -0.5, 0], hy: -0.03, lean: 0.06, turn: 0.5, look: 0.4}} as Record<'side' | 'front', Partial<LabPose>>;
const SLIDE = {side: {hip: 0.25, fL: [0.27, 0, 0], fR: [-0.25, 0, 0], aR: [-1.15, 0.2, 0], aL: [-0.95, 0.2, 0], lean: 0.32, hd: -0.2, sq: 0.96}, front: {hip: 0.24, fL: [0.27, 0, 0], fR: [0.27, 0, 0], aR: [1.05, 0.15, 0], aL: [1.05, 0.15, 0], hy: -0.045, sq: 0.94, turn: 0.5, look: 0.4}} as Record<'side' | 'front', Partial<LabPose>>;
export type FlashOpts = MotionOpts & {hop?: number; gone?: number};   // hop = longest single step in metres (2.4), a longer way is a row of them; gone = frames out of sight (3)
/** FLASH STEP: a dip, out of sight for 3 frames, there again low and sliding to a stop; a long way is several in a row, each a beat of its own. What belongs to him (an aura with onWho) shoots along the
 *  line while he is gone. Afterimages and streaks: `...stepCues(clip)` in EFFECTS */
export function flash(who: PersonP['who'], from: V3, to: V3, f0: number, f1: number, o: FlashOpts & Partial<GaitOpts> = {}): Clip {
  const {hop = 2.4, gone = 3, step: _s, listen: _l, start: _a, stop: _b, expr2: _e, powered: _p, ...rest} = o, meta = facing(from, to, rest), view = (meta.view === 'auto' ? 'front' : meta.view) as Step['view'], key = view === 'side' ? 'side' as const : 'front' as const;
  const D = Math.hypot(to[0] - from[0], to[2] - from[2]), n = Math.max(1, Math.ceil(D / hop)), need = 7 + gone + (n - 1) * (10 + gone) + 14, q = Math.min(1, (f1 - f0) / need), at = (k: number): V3 => from.map((v, i) => mix(v, to[i], k / n)) as V3;
  const G = Array.from({length: n}, (_, i) => Math.round(f0 + q * (7 + i * (10 + gone)))), low = P(LOW[key]), land = P(SLIDE[key]), dirV: V3 = D ? [(to[0] - from[0]) / D, 0, (to[2] - from[2]) / D] : [1, 0, 0], side = Math.sign(dirV[0]) || 1;
  const near = (f: number) => { const F = Math.floor(f + 0.5); let i = -1; while (i + 1 < n && G[i + 1] <= F) i++; return {F, i, t: i < 0 ? -1 : F - G[i]}; };
  const pos = (f: number): V3 => { const {i, t, F} = near(f); if (i < 0) return from; if (t < gone) { const a = at(i), b = at(i + 1), u = gone > 1 ? t / (gone - 1) : 1; return   /* the way is made while nobody sees him: gate FLICKER */ a.map((v, j) => mix(v, b[j], u)) as V3; }
    const s = 0.16 * Math.exp(-(F - G[i] - gone) / 2.5), e = at(i + 1); return [e[0] - dirV[0] * s, e[1], e[2] - dirV[2] * s]; };
  const pose = (f: number): LabPose => { const {i, t} = near(f); if (i < 0) return mixPose(P({k: 0, turn: low.turn}), low, sm((f - f0) / Math.max(1, G[0] - f0))); if (t < gone) return {...low, hide: true};
    const back = f - G[i] - gone, next = i + 1 < n; return next ? mixPose(land, low, sm((back - 3) / 5)) : back < 5 ? mixPose(land, {...land, hip: land.hip + 0.02, sq: 1}, sm(back / 5)) : mixPose({...land, hip: land.hip + 0.02, sq: 1}, P({k: 0, turn: land.turn}), sm((back - 5) / 11)); };
  const events: FxEvent[] = G.flatMap((g, i): FxEvent[] => [{kind: 'dust', f: g, p: at(i), s: 0.8, dir: -side, n: 5}, {kind: 'dust', f: g + gone, p: at(i + 1), s: 0.7, dir: side, n: 4}, {kind: 'lines', f0: g, f1: g + gone, at: pos, dir: dirV, s: 1.4}]);
  const steps = G.map((go, i): Step => ({who, go, gone, from: at(i), to: at(i + 1), view, dir: (meta.dir ?? side) as 1 | -1})); for (const s of steps) STEPS.set(`${who}|${s.go}|${s.from.map((x) => x.toFixed(2))}`, s);
  return {...clip({who, f0, f1, ground: to[1], events, meta: () => ({expr: 'angry', ...meta}), pos, pose}), steps};
}
const STEPS = new Map<string, Step>();
/** every flash step a clip has made so far, played or not (the gate looks which) */
export const madeSteps = (): Step[] => [...STEPS.values()];
export function gait(who: PersonP['who'], style: 'sneak' | 'walk' | 'run', from: V3, to: V3, f0: number, f1: number, o: GaitOpts = {}): Clip {
  if (style === 'walk' && labOn()) { const lit = litAt(who, f0), how = o.powered ?? (lit && !lit.walk && fastWhenLit() ? 'auto' : undefined); if (how) return swift(who, from, to, f0, f1, o, how); if (o.powered === false) walksOnPurpose(who, f0, f1); }
  const {step, powered: _p, hop: _h, listen, start = true, stop = true, expr2, ...rest} = o, meta = facing(from, to, rest);
  const D = Math.hypot(to[0] - from[0], to[2] - from[2]), at = (d: number): V3 => { const u = D ? d / D : 0; return [mix(from[0], to[0], u), mix(from[1], to[1], cl(u)), mix(from[2], to[2], u)]; };
  const base = {who, f0, f1, ground: to[1]};
  if (style === 'sneak') {
    const N = Math.max(1, Math.round(D / (step ?? 0.34))), L = D / N, len = f1 - f0;
    const stops = listen ?? (len > 75 && N > 3 ? [Math.ceil(N / 2)] : []), Q = stops.length ? Math.min(30, len * 0.3 / stops.length) : 0, T = (len - Q * stops.length) / N;
    /** step index, progress inside the step 0..1, listening progress 0..1 (-1 = not listening) */
    const where = (f: number): [number, number, number] => {
      let t = cl(f - f0, 0, len - 1e-4);
      for (let n = 0; n < N; n++) { if (t < T) return [n, t / T, -1]; t -= T; if (stops.includes(n + 1)) { if (t < Q) return [n, 1, t / Q]; t -= Q; } }
      return [N - 1, 1, -1];
    };
    const mv = (u: number) => cl(u / 0.68), go = (u: number) => sm(mv(u));   // move, then hold: tip ... toe ...
    return clip({...base, events: [],
      meta: (f) => ({...meta, ...(expr2 && where(f)[2] >= 0 ? {expr: expr2} : {})}),
      pos: (f) => { const [n, u] = where(f); return at(L * (n + go(u))); },
      pose: (f) => {
        const [n, u, q] = where(f), g = go(u), m = mv(u), air = Math.sin(Math.PI * m), hold = sm((u - 0.68) / 0.3);
        const plant: Foot = [L / 2 - L * g, 0.03 * (1 - 0.6 * hold), -0.42 * (1 - 0.6 * hold)];
        const swing: Foot = [-L / 2 + L * g, 0.03 + 0.12 * Math.pow(air, 0.8), -0.42 - 0.5 * air * (1 - m) + 0.25 * m * air];
        const odd = n % 2 === 1, w = odd ? -1 : 1;
        // listening: freeze, rise a little, the face slides round to the camera, over the shoulder, and back
        const ear = q < 0 ? 0 : sm(q / 0.16) * (1 - sm((q - 0.84) / 0.16)), back = q < 0 ? 0 : sm((q - 0.42) / 0.14) * (1 - sm((q - 0.8) / 0.14));
        return P({hip: 0.285 + 0.035 * air - 0.012 * hold + 0.03 * ear, fR: odd ? plant : swing, fL: odd ? swing : plant,
          lean: 0.36 - 0.05 * air - 0.16 * ear, hd: 0.3 + 0.05 * air - 0.16 * ear + 0.2 * back, hy: 0.012 * air + 0.02 * ear,
          aR: [0.62 + 0.2 * w * (g - 0.5), 1.5 - 0.25 * w * (g - 0.5), -0.75], aL: [0.4 - 0.2 * w * (g - 0.5), 1.6 + 0.25 * w * (g - 0.5), -0.75],
          turn: 1.15 - 0.68 * ear, look: 0.35 * (1 - ear) + 0.45 * ear - 1.4 * back});
      }});
  }
  if (style === 'walk') {
    const N = Math.max(1, Math.round(D / (step ?? 0.4))), L = D / N, len = f1 - f0, e = Math.min(0.2, 6 / len);
    const go = (f: number) => { const u = cl((f - f0) / len), v = 1 / (1 - e); return D * v * (u < e ? u * u / (2 * e) : u > 1 - e ? 1 - e - (1 - u) * (1 - u) / (2 * e) : u - e / 2); };
    return clip({...base, events: [], meta: () => meta, pos: (f) => at(go(f)), pose: (f) => {
      const x = Math.min(go(f) / L, N - 1e-4), n = Math.floor(x), g = x - n, air = Math.sin(Math.PI * g), odd = n % 2 === 1, s = Math.cos(Math.PI * x);
      const plant: Foot = [L / 2 - L * g, 0.02 * sm((g - 0.7) / 0.3), -0.4 * sm((g - 0.7) / 0.3)], swing: Foot = [-L / 2 + L * g, 0.06 * air, -0.4 * (1 - g) * (1 - g) + 0.25 * g * air];
      return P({hip: 0.352 + 0.028 * air, fR: odd ? plant : swing, fL: odd ? swing : plant, lean: 0.06, hd: -0.02 + 0.03 * air, aR: [0.5 * s, 0.35, 0], aL: [-0.5 * s, 0.35, 0]});
    }});
  }
  // run: wind up -> burst -> full speed -> heels in, skid -> the body swings over and settles
  const A = start ? 9 : 0, C = stop ? 16 : 0, B = stop ? 11 : 0, up = start ? 6 : 1e-3, M = Math.max(4, f1 - f0 - A - C), v = D / (M - up / 2 - B / 2), cyc = 4 * (step ?? 0.76) / 2;
  const fa = f0 + A, fs = f1 - C - B, fe = f1 - C, back = 0.09;
  const dist = (f: number) => { const t = f - fa; if (t <= 0) return 0; if (f >= fe) return D; const a = t < up ? v * t * t / (2 * up) : v * (t - up / 2); if (f <= fs) return a; const q = f - fs; return a - v * q * q / (2 * B); };
  const sway = (f: number) => (f < fa ? -back * sm((f - f0) / (A * 0.7)) : -back * (1 - sm((f - fa) / 4))) * (A ? 1 : 0);
  const duty = 0.36, r = cyc * duty / 2;
  const foot = (c: number): Foot => { c = ((c % 1) + 1) % 1; if (c < duty) { const q = c / duty; return [r * (1 - 2 * q), 0.03 * sm((q - 0.6) / 0.4), -0.6 * sm((q - 0.55) / 0.45)]; }
    const w = (c - duty) / (1 - duty); return [-r + 2 * r * sm(w * 1.05), 0.03 * (1 - w) + 0.19 * Math.pow(Math.sin(Math.PI * Math.pow(w, 0.8)), 1.0), -1.1 * (1 - w) * (1 - w) + 0.2 * w]; };
  const full = (f: number): LabPose => { const c = dist(f) / cyc + 0.1, b = Math.cos(2 * TAU * (c - duty / 2)), s = Math.cos(TAU * (c - 0.06));
    return P({hip: 0.335 - 0.04 * b, fR: foot(c), fL: foot(c + 0.5), lean: 0.42, hd: 0.2 - 0.05 * b, hy: -0.008 * b, sq: 1 - 0.035 * b, aR: [-1.0 * s, 1.35 + 0.25 * s, 0], aL: [1.0 * s, 1.35 - 0.25 * s, 0], look: 0.4}); };
  const wind = (f: number): LabPose => { const u = sm((f - f0) / (A * 0.7)), x = -sway(f);   // feet stay planted while the body sinks back
    return P({hip: mix(STAND, 0.262, u), fR: [-0.13 * u + x, 0, 0], fL: [0.13 * u + x, 0.02 * u, 0.3 * u], lean: -0.22 * u, hd: 0.12 * u, sq: 1 - 0.07 * u, aR: [1.0 * u, 1.3 * u, 0], aL: [-0.95 * u, 1.1 * u, 0]}); };
  const skid = (f: number): LabPose => P({hip: 0.3, fR: [0.24, 0, 0.38], fL: [0.1, 0, 0.25], lean: -0.36, hd: 0.14, sq: 0.97, aR: [1.5 + 0.25 * Math.sin(f * 1.1), 0.3, 0.3], aL: [-1.1 - 0.25 * Math.sin(f * 1.1), 0.2, 0], look: 0.4});
  const settle = (f: number): LabPose => { const t = f - fe, w = Math.exp(-t / 5) * Math.cos(t * 0.52), q = sm(t / 9), over = Math.max(0, -w);
    return P({k: 1 - sm((t - C + 6) / 6), hip: mix(0.3, STAND, sm(t / 7)) - 0.05 * over, fR: [mix(0.24, 0.07, q), 0.04 * Math.sin(Math.PI * q), 0.38 * (1 - q)], fL: [mix(0.1, -0.06, q), 0, 0.25 * (1 - sm(t / 3)) - 0.5 * over],
      lean: -0.36 * w, hd: 0.14 * w, sq: 1 + 0.06 * over, aR: [1.5 * w, 0.3, 0.3 * (1 - q)], aL: [-1.1 * w, 0.2, 0]}); };
  const dirV: V3 = D ? [(to[0] - from[0]) / D, 0, (to[2] - from[2]) / D] : [1, 0, 0], side = Math.sign(dirV[0]) || 1, events: FxEvent[] = [];
  if (start) events.push({kind: 'dust', f: fa, p: at(0), s: 1.1, dir: -side, n: 6}, {kind: 'dust', f: fa + 4, p: at(dist(fa + 4) - 0.1), s: 0.75, dir: -side, n: 4});
  if (v > 0.1) events.push({kind: 'lines', f0: fa + 3, f1: fs + 2, at: (f) => at(dist(f)), dir: dirV});
  if (stop) for (let i = 0; i < 4; i++) events.push({kind: 'dust', f: fs + 1 + i * 3, p: at(dist(fs + 1 + i * 3) + 0.3), s: 0.62 - 0.08 * i, dir: side, n: 4});
  return clip({...base, events, meta: (f) => ({...meta, ...(expr2 && f >= fs ? {expr: expr2} : {})}), pos: (f) => at(dist(f) + sway(f)),
    // without a wind-up there is no crouch to leave (its length A is 0): the stride runs from the first frame
    pose: (f) => (start && f < fa ? wind(f) : start && f < fa + 6 ? mixPose(wind(fa), full(f), sm((f - fa) / 6)) : f < fs || !stop ? full(f) : f < fe ? mixPose(full(f), skid(f), sm((f - fs) / 6)) : settle(f))});
}

// ---------- gravity ----------
/** damped squash after a hit: 1 at the hit's deepest point (after 2 frames), below 0 = rebound */
export const hit = (t: number, hold: number) => (t < 0 ? 0 : t < 2 ? sm(t / 2) : t < 2 + hold ? 1 : Math.exp(-(t - 2 - hold) / 5.5) * Math.cos((t - 2 - hold) * 0.42));
const LAND = 26;   // frames from the hit until the act has the body back
type LandO = {hard: number; hold: number; side: boolean};
const landPose = (t: number, {hard, hold, side}: LandO): LabPose => { const a = hit(t, hold), d = Math.max(0, a), u = Math.max(0, -a), q = sm((t - hold - 6) / 10), sp = side ? 0.15 : 0.1;
  return P({k: 1 - sm((t - hold - LAND + 8) / 8), hip: cl(STAND - 0.2 * hard * d, 0.17, 0.395), sq: 1 - 0.27 * hard * d + 0.2 * hard * u, fR: [mix(-sp, -0.05, q), 0, 0], fL: [mix(sp, 0.05, q), 0, 0],
    lean: 0.2 * hard * d * (side ? 1 : 0.3) - 0.1 * u, hd: -0.1 * hard * d + 0.12 * u, hy: -0.03 * hard * d, aR: [mix(0.1, 0.95, d) + 0.7 * u, 0.2 + 0.35 * d, 0.4 * d], aL: [mix(0.1, side ? -0.8 : 0.95, d) + (side ? -0.5 : 0.7) * u, 0.2 + 0.35 * d, 0.4 * d], turn: side ? 1.15 : 0, look: 0}); };
const hop = (t: number, {hard, hold}: LandO) => Math.max(0, -hit(t, hold)) * 0.3 * hard;   // small rebound off the ground
/** height under gravity with hang time: decelerating rise, a float at the top, a faster fall. t in frames; velocity stays continuous */
export type Arc = {up: number; hang: number; down: number; y: (t: number) => number};
export function arc(yA: number, apex: number, yB: number, o: {gUp?: number; gDown?: number; hang?: number} = {}): Arc {
  const g1 = (o.gUp ?? 9.8) / 900, g2 = (o.gDown ?? 17) / 900, hang = o.hang ?? 5, up = Math.sqrt(2 * Math.max(0, apex - yA) / g1), down = Math.sqrt(2 * Math.max(0, apex - yB) / g2);
  return {up, hang, down, y: (t) => (t < up ? apex - g1 * (up - t) ** 2 / 2 : t < up + hang ? apex : Math.max(yB, apex - g2 * (t - up - hang) ** 2 / 2))};
}
const impactFx = (f: number, p: V3, hard: number): Pick<Clip, 'events' | 'kicks'> => ({
  events: hard > 0.2 ? [{kind: 'dust', f, p, s: 0.6 + 0.6 * hard, dir: 0, n: Math.round(6 + 6 * hard)}] : [], kicks: hard >= 0.6 ? [{f, a: 10 + 12 * hard, z: 0.02 + 0.02 * hard}] : []});
export type LeapOpts = MotionOpts & {antic?: number; hang?: number; hard?: number; hold?: number; exprAir?: PersonP['expr']; exprHit?: PersonP['expr']};
/** crouch -> spring -> hang at `apex` (absolute height of the feet) -> fast fall -> squash, rebound, settle. Clip.impact = the hit */
export function leap(who: PersonP['who'], from: V3, to: V3, apex: number, f0: number, o: LeapOpts = {}): Clip {
  const {antic = 10, hang = 5, hard = 1, hold = 2, exprAir, exprHit, ...rest} = o, meta = facing(from, to, rest), side = meta.view === 'side';
  const c = arc(from[1], apex, to[1], {hang}), ft = f0 + antic, T = c.up + hang + c.down, hitF = ft + T, L: LandO = {hard, hold, side};
  const fx = impactFx(hitF, to, hard);
  const crouch = (f: number): LabPose => { const u = sm((f - f0) / (antic * 0.75)); return P({hip: mix(STAND, 0.215, u), sq: 1 - 0.1 * u, lean: 0.4 * u * (side ? 1 : 0.4), hd: 0.16 * u, fR: [-0.07, 0, 0], fL: [0.07, 0, 0], aR: [-1.15 * u * (side ? 1 : -0.6), 0.2, 0], aL: [-1.0 * u * (side ? 1 : -0.6), 0.2, 0], turn: side ? 1.15 : 0}); };
  const airP = (t: number): LabPose => { const vy = (c.y(t + 0.5) - c.y(t - 0.5)), top = Math.exp(-(((t - c.up - hang / 2) / (hang / 2 + 4)) ** 2)), dn = sm((t - c.up - hang) / 5), fl = Math.sin(t * 1.25);
    return P({hip: 0.39 - 0.03 * top, sq: 1 + cl(Math.abs(vy) * 0.85, 0, 0.17), lean: side ? 0.22 * (1 - dn) - 0.2 * dn : 0, hd: 0.12 - 0.3 * dn,
      fR: [mix(-0.2, 0.16, sm(t / (c.up + hang))) * (1 - dn) + 0.13 * dn + 0.05 * fl * dn, 0.04 + 0.13 * top, -0.7 * (1 - dn) * (1 - top)], fL: [mix(-0.06, 0.02, dn) - 0.05 * fl * dn, 0.02 + 0.17 * top, -0.8 * (1 - dn) * (1 - top)],
      aR: [2.35 + 0.35 * fl * (0.25 + dn), 0.35, 0], aL: [(side ? 1.7 : 2.35) - 0.35 * fl * (0.25 + dn), 0.35, 0], turn: side ? 1.15 : 0}); };
  return clip({who, f0, f1: hitF + hold + LAND, ground: to[1], impact: hitF, air: (f) => (f > ft && f < hitF) || (f >= hitF && hop(f - hitF, L) > 0.004), events: [{kind: 'dust', f: ft, p: from, s: 0.7, dir: 0, n: 6}, ...fx.events], kicks: fx.kicks,
    meta: (f) => ({...meta, ...(f > ft && f < hitF ? {act: 'cheer', ...(exprAir ? {expr: exprAir} : {})} : f >= hitF && f < hitF + hold + 14 && exprHit ? {expr: exprHit} : {})}),
    pos: (f) => { const t = f - ft; if (t <= 0) return from; if (f >= hitF) return [to[0], to[1] + hop(f - hitF, L), to[2]]; const u = t / T; return [mix(from[0], to[0], u), c.y(t), mix(from[2], to[2], u)]; },
    pose: (f) => (f <= ft ? crouch(f) : f < ft + 2 ? mixPose(crouch(ft), airP(f - ft), sm((f - ft) / 2)) : f < hitF ? airP(f - ft) : f < hitF + 1.5 ? mixPose(airP(T), landPose(f - hitF, L), sm((f - hitF) / 1.5)) : landPose(f - hitF, L))});
}
export type FallOpts = LeapOpts & {style?: 'drop' | 'leaf'; frames?: number; sway?: number; swings?: number};
/** drop: a cartoon beat of nothing (hang), then gravity and a hard landing. leaf: swings down side to side in `frames`, soft landing */
export function fall(who: PersonP['who'], at: V3, y0: number, y1: number, f0: number, o: FallOpts = {}): Clip {
  const {style = 'drop', frames = 75, sway = 0.35, swings = 2, hang = 7, antic: _a, hard = style === 'leaf' ? 0.35 : 1, hold = style === 'leaf' ? 0 : 3, exprAir, exprHit, ...rest} = o;
  const meta: MotionOpts = {view: 'front', ...rest}, side = meta.view === 'side', L: LandO = {hard, hold, side};
  const c = arc(y0, y0, y1, {hang}), T = style === 'leaf' ? frames : hang + c.down, hitF = f0 + T, H = y0 - y1, fx = impactFx(hitF, [at[0], y1, at[2]], hard);
  const ph = (t: number) => TAU * swings * t / T, amp = (t: number) => sway * sm(t / 14) * (1 - sm((t - T + 16) / 16));
  // a leaf is slow where it turns round and quick through the middle of each swing
  const leafY = (t: number) => { const u = cl(t / T); return y0 - H * (u - Math.sin(2 * ph(t)) / (4 * Math.PI * swings) * 0.8); };
  const xy = (t: number): [number, number] => (style === 'leaf' ? [amp(t) * Math.sin(ph(t)), leafY(t)] : [0, c.y(t)]);
  const airP = (t: number): LabPose => { const fl = Math.sin(t * (style === 'leaf' ? 0.35 : 1.3));
    if (style === 'leaf') { const w = amp(t) / Math.max(0.01, sway), s = Math.cos(ph(t)) * w, e = sm((t - T + 10) / 10);
      return P({hip: 0.39, roll: 0.42 * s, hd: -0.2 * s, fR: [0.06, 0.03 + 0.04 * Math.max(0, s), 0], fL: [0.06, 0.03 + 0.04 * Math.max(0, -s), 0], aR: [1.45 - 0.35 * s + 0.08 * fl - 0.6 * e, 0.15, 0.2], aL: [1.45 + 0.35 * s - 0.08 * fl - 0.6 * e, 0.15, 0.2], turn: 0.3 * s, look: 0.3 * s}); }
    const dn = sm((t - hang) / 5), vy = c.y(t + 0.5) - c.y(t - 0.5);
    return P({hip: 0.39, sq: 1 + cl(Math.abs(vy) * 0.8, 0, 0.18) - 0.05 * (1 - dn) * sm(t / 4), hd: 0.08 * fl, fR: [0.08, 0.02 + 0.08 * (0.5 + 0.5 * fl) * dn, 0], fL: [0.08, 0.02 + 0.08 * (0.5 - 0.5 * fl) * dn, 0], aR: [mix(0.9, 2.45, dn) + 0.3 * fl, 0.3, 0], aL: [mix(0.9, 2.45, dn) - 0.3 * fl, 0.3, 0], turn: side ? 1.15 : 0}); };
  return clip({who, f0, f1: hitF + hold + LAND, ground: y1, impact: hitF, air: (f) => f < hitF || hop(f - hitF, L) > 0.004, ...fx,
    meta: (f) => ({...meta, ...(f < hitF ? {act: 'cheer', ...(exprAir ? {expr: exprAir} : {})} : f < hitF + hold + 14 && exprHit ? {expr: exprHit} : {})}),
    pos: (f) => { const t = Math.max(0, f - f0); if (f >= hitF) return [at[0], y1 + hop(f - hitF, L), at[2]]; const [x, y] = xy(t); return [at[0] + x, y, at[2]]; },
    pose: (f) => (f < hitF ? airP(Math.max(0, f - f0)) : f < hitF + 1.5 ? mixPose(airP(T), landPose(f - hitF, L), sm((f - hitF) / 1.5)) : landPose(f - hitF, L))});
}
/** lifted against his will (a liar takes off): a small dip, a pop off the ground, slows into a hover that bobs until the next clip */
export function rise(who: PersonP['who'], at: V3, y0: number, y1: number, f0: number, f1: number, o: MotionOpts & {exprAir?: PersonP['expr']; bob?: number} = {}): Clip {
  const {exprAir, bob = 0.045, ...rest} = o, meta: MotionOpts = {view: 'front', ...rest}, A = 6, ft = f0 + A, T = Math.max(1, f1 - ft);
  const y = (f: number) => { const u = cl((f - ft) / T), out = 1 - (1 - u) ** 3; return mix(y0, y1, out) + bob * Math.sin((f - ft) * 0.11) * sm((f - ft) / T); };
  return clip({who, f0, f1, ground: y0, air: (f) => f > ft, events: [{kind: 'dust', f: ft, p: [at[0], y0, at[2]], s: 0.6, dir: 0, n: 6}],
    meta: (f) => ({...meta, ...(f > ft ? {act: 'cheer', ...(exprAir ? {expr: exprAir} : {})} : {})}), pos: (f) => [at[0], f <= ft ? y0 : y(f), at[2]],
    pose: (f) => { const u = sm((f - f0) / A), t = f - ft, w = sm(t / 6), calm = 1 - 0.75 * sm(t / Math.max(20, T)), k = Math.sin(t * 0.55) * calm, v = y(f + 0.5) - y(f - 0.5);
      const dip = P({hip: STAND - 0.09 * u, sq: 1 - 0.07 * u, fR: [0.06, 0, 0], fL: [0.06, 0, 0], aR: [0.15 + 0.3 * u, 0.2, 0], aL: [0.15 + 0.3 * u, 0.2, 0], turn: 0});
      const up = P({hip: 0.39, sq: 1 + cl(v * 0.9, 0, 0.16), roll: 0.07 * Math.sin(t * 0.09), hd: -0.05 * Math.sin(t * 0.09 - 0.6), fR: [0.1, 0.05 + 0.06 * k, 0], fL: [0.1, 0.05 - 0.06 * k, 0], aR: [1.25 + 0.45 * k, 0.3, 0.2], aL: [1.25 - 0.45 * k, 0.3, 0.2], turn: 0, look: 0});
      return t <= 0 ? dip : mixPose(dip, up, w); }});
}
