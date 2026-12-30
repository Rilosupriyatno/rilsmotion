// LAB motion: anime acting. Strong poses, dead holds and fast snaps instead of a body that sways all the time. See README.md "Moves".
//   keyframed pose clip   pose(who, at, f0, beats, opts)            beats = named poses with anime timing (snap / ease / cut, hold, overshoot, smear, tremble)
//   pose library          POSES (side view, facing +x; most have a drawn front view too)
//   ready moves           beamMove, powerUp, punchCombo, sealsCast, slashDash, stretchPunch, hitReact, casting  -> MoveClip (marks + hit frame)
//   talking gestures      gesture(who, at, f0, 'point' | 'shrug' | 'hips' | 'facepalm' | 'cross' | 'beckon' | 'rub', opts)
// Every result is a Clip: chain() it with gaits and leaps, put clip.at(f) in stage().people, clip.events in LabFx, labKicks(clip) in KICKS.
import {LOOKS, SK} from '../../chars/charparts';
import type {HandK} from '../../chars/charparts';
import type {ActName, PersonP} from '../../chars/rig';
import type {V3} from '../../core/clock';
import {labPts} from './joints';
import {type Blow, STAND, type Clip, type FxEvent, type KickE, type LabPerson, type LabPose, type MotionOpts} from './clips';

// ---------- math ----------
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- pose shapes ----------
export type Shape = Partial<LabPose>;
export type PoseDef = {side: Shape; front?: Shape; expr?: PersonP['expr']};   // expr: the face it reads best with (a beat's own expr wins)
const NEUTRAL: LabPose = {k: 1, hip: STAND, fL: [0.05, 0, 0], fR: [-0.05, 0, 0], aL: [-0.08, 0.15, 0], aR: [0.06, 0.18, 0], lean: 0, hd: 0, hy: 0, sq: 1, roll: 0, turn: 1.15, look: 0,
  hL: 'fist', hR: 'fist', stL: 1, stR: 1, blade: 0, front: false, seal: '', hide: false};
const NEUTRAL_FRONT: LabPose = {...NEUTRAL, fL: [0.04, 0, 0], fR: [0.04, 0, 0], aL: [0.09, 0.08, 0], aR: [0.09, 0.08, 0], turn: 0};

/** arm angles that put the wrist at (x, y): metres from the hips in the torso's own frame (side: x forward; front: x outward from the middle).
 *  Side view bends the elbow forward/down like a real arm, front view bends it out. A target out of reach is clamped. */
export function hand(x: number, y: number, view: 'side' | 'front' = 'side', wrist = 0): [number, number, number] {
  const sx = view === 'side' ? 0 : SK.SX, sy = SK.SY, L1 = SK.UA, L2 = SK.FA, dx = x - sx, dy = y - sy;
  const d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3), base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return view === 'side' ? [base - A, Math.PI - B, wrist] : [base + A, -(Math.PI - B), wrist];
}
/** the same, with the target given upright (world axes from the hips) for a torso leaning by `lean` */
export const handW = (x: number, y: number, lean: number, wrist = 0): [number, number, number] =>
  hand(x * Math.cos(lean) - y * Math.sin(lean), x * Math.sin(lean) + y * Math.cos(lean), 'side', wrist);

/** front view guessed from a side pose, for the poses without a drawn front: forward reach reads as a smaller raise, lean as nothing */
function autoFront(s: Shape): Shape {
  const ft = (f?: [number, number, number]): [number, number, number] | undefined => (f ? [Math.max(0.035, Math.abs(f[0]) * 0.6 + 0.02), f[1], 0] : undefined);
  const ar = (a?: [number, number, number]): [number, number, number] | undefined => (a ? [a[0] <= 1.57 ? Math.max(0.12, a[0] * 0.42) : mix(0.66, 2.75, cl((a[0] - 1.57) / 1.4)), -Math.abs(a[1]) * 0.6, 0] : undefined);
  const o: Shape = {...s, lean: 0, hd: 0, roll: (s.roll ?? 0) * 0.5, turn: 0, front: false};
  if (s.fL) o.fL = ft(s.fL); if (s.fR) o.fR = ft(s.fR); if (s.aL) o.aL = ar(s.aL); if (s.aR) o.aR = ar(s.aR);
  return o;
}

const SL = 0.12;   // lean of the fighting stance
/** The pose library. Side view faces +x (near arm = R, near leg = R). Arms [shoulder, elbow, wrist]: + = forward / up; feet [ahead, lift, toe-up]. */
export const POSES = {
  rest: {expr: 'neutral', side: {}, front: {}},
  // ---- combat
  stance: {expr: 'angry', side: {front: true, hip: 0.315, fL: [0.19, 0, 0.12], fR: [-0.2, 0, -0.15], lean: SL, hd: 0.06, aL: handW(0.34, 0.4, SL), aR: handW(0.3, 0.27, SL)},
    front: {hip: 0.325, fL: [0.17, 0, 0], fR: [0.17, 0, 0], aL: hand(0.04, 0.5, 'front'), aR: hand(0.1, 0.38, 'front'), roll: -0.04, turn: 0.2, look: 0.15}},
  gather: {expr: 'rage', side: {hip: 0.27, fL: [0.25, 0, 0.18], fR: [-0.23, 0, -0.3], lean: 0.05, hd: 0.0, aL: handW(-0.2, 0.08, 0.05, 1.1), aR: handW(-0.17, 0.1, 0.05, 1.0), hL: 'open', hR: 'open', sq: 0.97},
    front: {hip: 0.27, fL: [0.24, 0, 0], fR: [0.24, 0, 0], roll: 0.1, aL: hand(-0.2, 0.08, 'front', 0.4), aR: hand(0.21, 0.08, 'front', -0.2), hL: 'open', hR: 'open', turn: -0.3, look: -0.2, sq: 0.97}},
  beam: {expr: 'rage', side: {hip: 0.29, fL: [0.28, 0, 0.2], fR: [-0.28, 0, -0.3], lean: 0.26, hd: 0.2, aL: [1.6, 0.03, 1.25], aR: [1.5, 0.05, 1.35], hL: 'open', hR: 'open', sq: 0.96},
    front: {hip: 0.29, fL: [0.24, 0, 0], fR: [0.24, 0, 0], aL: hand(0.02, 0.33, 'front', 1.2), aR: hand(0.06, 0.3, 'front', -1.2), hL: 'open', hR: 'open', sq: 0.96, hy: -0.01}},
  punch: {expr: 'rage', side: {hip: 0.285, fL: [0.31, 0, 0.2], fR: [-0.27, 0, -0.35], lean: 0.34, hd: 0.26, aR: [1.68, 0.0, 0], aL: handW(-0.12, 0.16, 0.34), stR: 1.06},
    front: {hip: 0.3, fL: [0.2, 0, 0], fR: [0.22, 0, 0], aR: [1.5, 0.02, 0], aL: hand(0.05, 0.3, 'front'), roll: -0.06}},
  punch2: {expr: 'angry', side: {hip: 0.285, fL: [0.31, 0, 0.2], fR: [-0.25, 0, -0.35], lean: 0.3, hd: 0.24, aL: [1.65, 0.0, 0], aR: handW(-0.08, 0.2, 0.3), stL: 1.06}},
  chamber: {expr: 'angry', side: {hip: 0.28, fL: [0.22, 0, 0.1], fR: [-0.22, 0, -0.2], lean: 0.2, hd: 0.14, aR: handW(-0.14, 0.12, 0.2), aL: handW(0.22, 0.4, 0.2), sq: 0.95}},
  uppercut: {expr: 'rage', side: {front: true, hip: 0.39, fL: [0.06, 0, 0], fR: [-0.16, 0.12, -0.6], lean: -0.14, hd: 0.3, aR: [2.6, 0.2, 0.2], aL: [-0.55, 0.45, 0], sq: 1.07, stR: 1.3}},
  kick: {expr: 'rage', side: {hip: 0.37, fL: [0.3, 0.42, 0.6], fR: [-0.04, 0, 0], lean: -0.38, hd: 0.34, aL: [1.2, 0.6, 0], aR: [-1.05, 0.4, 0], sq: 1.02}},
  kickChamber: {expr: 'angry', side: {hip: 0.35, fL: [0.1, 0.2, 0], fR: [-0.04, 0, 0], lean: -0.05, hd: 0.08, aL: [0.9, 1.2, 0], aR: [-0.5, 0.6, 0]}},
  guard: {expr: 'worried', side: {front: true, hip: 0.31, fL: [0.17, 0, 0.1], fR: [-0.21, 0, -0.15], lean: 0.12, hd: -0.12, aL: [1.05, 1.7, 0], aR: [1.25, 1.55, 0], sq: 0.95, hy: -0.02},
    front: {hip: 0.31, fL: [0.17, 0, 0], fR: [0.17, 0, 0], aL: hand(-0.08, 0.6, 'front'), aR: hand(-0.06, 0.52, 'front'), front: true, sq: 0.95, hy: -0.03}},
  dodge: {expr: 'surprised', side: {front: true, hip: 0.32, fL: [0.25, 0, 0.3], fR: [-0.16, 0, -0.1], lean: -0.55, hd: 0.15, aL: [1.4, 0.4, 0], aR: [2.0, 0.5, 0.3], hL: 'open', hR: 'open'}},
  draw: {expr: 'angry', side: {hip: 0.235, fL: [0.29, 0, 0.2], fR: [-0.25, 0, -0.5], lean: 0.42, hd: 0.36, aR: handW(0.1, 0.06, 0.42), aL: handW(0.02, 0.02, 0.42), sq: 0.95, blade: 0.08}},
  slash: {expr: 'smug', side: {hip: 0.265, fL: [0.33, 0, 0.25], fR: [-0.3, 0, -0.5], lean: 0.42, hd: 0.3, aR: [2.25, 0.08, -0.2], aL: [-1.15, 0.25, 0], blade: 1}},
  sheathe: {expr: 'closed', side: {hip: 0.36, fL: [0.1, 0, 0], fR: [-0.1, 0, 0], lean: 0.05, hd: -0.12, aR: handW(0.1, 0.1, 0.05), aL: handW(0.02, 0.04, 0.05), blade: 0.1}},
  slamUp: {expr: 'rage', side: {front: true, hip: 0.38, fL: [0.2, 0, 0.1], fR: [-0.18, 0, -0.1], lean: -0.32, hd: 0.25, aL: [2.6, 0.35, 0], aR: [2.55, 0.4, 0], sq: 1.08, stL: 1.3, stR: 1.3}},
  slamDown: {expr: 'rage', side: {hip: 0.23, fL: [0.27, 0, 0.2], fR: [-0.25, 0, -0.4], lean: 0.62, hd: 0.45, aL: [0.95, 0.12, 0], aR: [0.85, 0.1, 0], sq: 0.92}},
  crouch: {expr: 'angry', side: {hip: 0.26, fL: [0.18, 0, 0.12], fR: [-0.18, 0, -0.2], lean: 0.32, hd: -0.05, aL: handW(0.05, 0.07, 0.32), aR: handW(0.08, 0.1, 0.32), sq: 0.93},
    front: {hip: 0.26, fL: [0.24, 0, 0], fR: [0.24, 0, 0], aL: hand(0.21, 0.13, 'front'), aR: hand(0.21, 0.13, 'front'), sq: 0.93, hy: -0.03}},
  scream: {expr: 'rage', side: {hip: 0.34, fL: [0.18, 0, 0.1], fR: [-0.18, 0, -0.1], lean: -0.2, hd: 0.38, aL: [-0.55, 0.5, 0], aR: [-0.2, 0.75, 0], sq: 1.07},
    front: {hip: 0.33, fL: [0.26, 0, 0], fR: [0.26, 0, 0], aL: [0.62, -0.42, 0.1], aR: [0.62, -0.42, 0.1], sq: 1.07, hy: 0.02}},
  cast: {expr: 'angry', side: {hip: 0.33, fL: [0.16, 0, 0.1], fR: [-0.18, 0, -0.12], lean: 0.06, hd: 0.08, aR: [1.78, 0.04, 1.3], aL: handW(0.13, 0.42, 0.06, 0.9), hR: 'open', hL: 'point'},
    front: {hip: 0.34, fL: [0.12, 0, 0], fR: [0.12, 0, 0], aR: [1.62, 0.04, 1.35], aL: hand(-0.02, 0.5, 'front'), hR: 'open', hL: 'point', turn: 0.15}},
  // hand seals: both hands in front of the chest, drawn as one sign (hands.ts)
  seal1: {expr: 'angry', side: {seal: 'ball', hip: 0.33, fL: [0.12, 0, 0], fR: [-0.14, 0, 0], lean: 0.04, hd: -0.04, aL: hand(0.2, 0.3), aR: hand(0.21, 0.3)},
    front: {hip: 0.33, fL: [0.12, 0, 0], fR: [0.12, 0, 0], aL: hand(0.0, 0.3, 'front'), aR: hand(0.02, 0.3, 'front'), seal: 'ball', hy: -0.01}},
  seal2: {expr: 'angry', side: {seal: 'spire', hip: 0.33, fL: [0.12, 0, 0], fR: [-0.14, 0, 0], lean: 0.04, hd: -0.04, aL: hand(0.19, 0.36, 'side', 1.0), aR: hand(0.22, 0.36, 'side', 1.5)},
    front: {hip: 0.33, fL: [0.12, 0, 0], fR: [0.12, 0, 0], aL: hand(0.0, 0.38, 'front', -1.2), aR: hand(0.03, 0.36, 'front', 1.6), seal: 'spire', hy: -0.01}},
  seal3: {expr: 'closed', side: {seal: 'fan', hip: 0.33, fL: [0.12, 0, 0], fR: [-0.14, 0, 0], lean: 0.04, hd: -0.04, aL: hand(0.17, 0.4, 'side', -0.7), aR: hand(0.24, 0.24, 'side', 1.1)},
    front: {hip: 0.33, fL: [0.12, 0, 0], fR: [0.12, 0, 0], aL: hand(-0.04, 0.42, 'front', 0.6), aR: hand(0.05, 0.26, 'front', -0.8), seal: 'fan', hy: -0.01}},
  seal4: {expr: 'angry', side: {seal: 'horns', hip: 0.33, fL: [0.12, 0, 0], fR: [-0.14, 0, 0], lean: 0.04, hd: -0.04, aL: hand(0.22, 0.34, 'side', 1.6), aR: hand(0.23, 0.32, 'side', 1.6)},
    front: {hip: 0.33, fL: [0.12, 0, 0], fR: [0.12, 0, 0], aL: hand(0.0, 0.33, 'front', 0.2), aR: hand(0.02, 0.31, 'front', -0.2), seal: 'horns', hy: -0.01}},
  seal5: {expr: 'closed', side: {seal: 'claws', hip: 0.33, fL: [0.12, 0, 0], fR: [-0.14, 0, 0], lean: 0.04, hd: -0.04, aL: hand(0.16, 0.22, 'side', 0.4), aR: hand(0.23, 0.33, 'side', -0.9)},
    front: {hip: 0.33, fL: [0.12, 0, 0], fR: [0.12, 0, 0], aL: hand(-0.03, 0.24, 'front', 1.4), aR: hand(0.04, 0.34, 'front', -1.4), seal: 'claws', hy: -0.01}},
  land: {expr: 'angry', side: {hip: 0.17, fL: [0.22, 0, 0.3], fR: [-0.25, 0.02, -1.0], lean: 0.55, hd: 0.48, aR: [0.75, 0.15, 0.5], aL: [-1.3, 0.3, 0], sq: 0.93},
    front: {hip: 0.19, fL: [0.3, 0, 0], fR: [0.18, 0.05, 0], aR: hand(0.2, -0.12, 'front'), aL: [1.1, -0.2, 0], sq: 0.93, hy: -0.02, roll: 0.06}},
  winded: {expr: 'tired', side: {hip: 0.34, fL: [0.13, 0, 0], fR: [-0.13, 0, 0], lean: 0.72, hd: 0.5, aL: handW(0.15, -0.15, 0.72, 0.4), aR: handW(0.18, -0.15, 0.72, 0.4), hL: 'open', hR: 'open', hy: -0.02},
    front: {hip: 0.33, fL: [0.18, 0, 0], fR: [0.18, 0, 0], aL: hand(0.12, 0.08, 'front'), aR: hand(0.12, 0.08, 'front'), hL: 'open', hR: 'open', hy: -0.06, sq: 0.94}},
  victory: {expr: 'grin', side: {front: true, hip: 0.39, fL: [0.06, 0, 0], fR: [-0.08, 0, 0], lean: -0.1, hd: 0.22, aR: [2.75, 0.1, 0], aL: handW(-0.02, 0.12, -0.1), sq: 1.05, stR: 1.3},
    front: {hip: 0.39, fL: [0.08, 0, 0], fR: [0.08, 0, 0], aR: [2.72, 0.12, 0], aL: hand(0.2, 0.03, 'front'), sq: 1.05, stR: 1.15, hy: 0.01, turn: 0.1}},
  recoil: {expr: 'shock', side: {front: true, hip: 0.35, fL: [0.13, 0.08, 0.35], fR: [-0.2, 0, -0.1], lean: -0.48, hd: -0.25, aL: [1.0, 0.5, 0.2], aR: [1.35, 0.7, 0.4], hL: 'open', hR: 'open', sq: 0.95},
    front: {hip: 0.35, fL: [0.15, 0.05, 0], fR: [0.12, 0, 0], aL: [1.2, 0.4, 0], aR: [1.0, 0.5, 0], hL: 'open', hR: 'open', roll: 0.12, hy: -0.03, sq: 0.95}},
  // ---- talking gestures (front view first)
  point: {expr: 'angry', side: {aR: [1.55, 0.0, 0], aL: handW(0.0, 0.04, 0), hR: 'point', lean: 0.04, hd: -0.03},
    front: {aR: [1.48, 0.04, 0], aL: hand(0.2, 0.03, 'front'), hR: 'point', turn: 0.3, look: 0.8, roll: -0.03}},
  shrug: {expr: 'smirk', side: {aL: hand(0.14, 0.12, 'side', 0.6), aR: hand(0.2, 0.12, 'side', 0.6), hL: 'open', hR: 'open', hd: 0.08, hy: -0.02},
    front: {aL: [0.32, 1.25, 0.4], aR: [0.32, 1.25, 0.4], hL: 'open', hR: 'open', hy: -0.025, roll: 0.05}},
  hips: {expr: 'proud', side: {aL: hand(0.0, 0.02), aR: hand(0.03, 0.04), lean: -0.06, hd: 0.06, sq: 1.02},
    front: {aL: hand(0.2, 0.03, 'front'), aR: hand(0.2, 0.03, 'front'), fL: [0.1, 0, 0], fR: [0.1, 0, 0], sq: 1.02, hy: 0.01}},
  facepalm: {expr: 'closed', side: {aR: hand(0.27, 0.62, 'side', 1.2), aL: hand(0.02, 0.04), hR: 'open', front: true, lean: 0.12, hd: -0.22},
    front: {aR: hand(-0.03, 0.66, 'front', 0.2), aL: hand(0.2, 0.03, 'front'), hR: 'open', front: true, hy: -0.03, roll: 0.05, turn: -0.1}},
  cross: {expr: 'smug', side: {aL: hand(0.16, 0.24), aR: hand(0.18, 0.22), lean: -0.05, hd: 0.1},
    front: {aL: hand(-0.12, 0.25, 'front'), aR: hand(-0.09, 0.21, 'front'), hy: 0.01, roll: 0.03}},
  beckon: {expr: 'smirk', side: {aR: [0.75, 1.35, 0.9], aL: handW(0.0, 0.04, 0), hR: 'open', lean: -0.04},
    front: {aR: [0.42, 1.45, 0.9], aL: hand(0.2, 0.03, 'front'), hR: 'open', turn: 0.15, look: 0.3}},
  beckon2: {expr: 'smirk', side: {aR: [0.7, 1.95, 1.4], aL: handW(0.0, 0.04, 0), hR: 'fist', lean: -0.06},
    front: {aR: [0.4, 1.95, 1.5], aL: hand(0.2, 0.03, 'front'), hR: 'fist', turn: 0.15, look: 0.3}},
  rub: {expr: 'worried', side: {aL: hand(0.17, 0.2, 'side', 0.5), aR: hand(0.2, 0.18, 'side', 0.5), hL: 'open', hR: 'open', lean: 0.08, hd: -0.12, sq: 0.97},
    front: {aL: hand(0.0, 0.17, 'front', -0.6), aR: hand(0.02, 0.17, 'front', 0.6), hL: 'open', hR: 'open', front: true, hy: -0.03, sq: 0.97, look: -0.4}},
  rub2: {expr: 'worried', side: {aL: hand(0.2, 0.18, 'side', 0.3), aR: hand(0.17, 0.21, 'side', 0.7), hL: 'open', hR: 'open', lean: 0.08, hd: -0.12, sq: 0.97},
    front: {aL: hand(0.04, 0.2, 'front', -0.9), aR: hand(-0.02, 0.15, 'front', 0.3), hL: 'open', hR: 'open', front: true, hy: -0.03, sq: 0.97, look: -0.4}},
} satisfies Record<string, PoseDef>;
export type PoseName = keyof typeof POSES;
export const POSE_NAMES = Object.keys(POSES) as PoseName[];

/** a full pose of the library (or an inline shape) for a view */
export function shapeOf(p: PoseName | Shape | PoseDef, view: 'side' | 'front' | 'back'): LabPose {
  const side = view === 'side', def: PoseDef = typeof p === 'string' ? POSES[p] : 'side' in p && typeof (p as PoseDef).side === 'object' && !Array.isArray((p as PoseDef).side) ? p as PoseDef : {side: p as Shape};
  const s = side ? def.side : def.front ?? autoFront(def.side);
  return {...(side ? NEUTRAL : NEUTRAL_FRONT), ...s, ...(side ? {turn: 1.15} : {})};
}

// ---------- the keyframed clip ----------
export type Ease = 'snap' | 'ease' | 'slow' | 'cut' | 'linear';
export type Beat = {
  to: PoseName | Shape | PoseDef;
  ease?: Ease;        // snap: 2-4 frames, fast in and eased out (default); ease: smooth; slow: long smooth; cut: the next frame is the pose
  in?: number;        // frames to arrive (default snap 3, ease 8, slow 18, cut 0, linear 6)
  hold?: number;      // frames held dead still after the arrival
  over?: number;      // overshoot past the pose, then settle (default 0.12 for snap, else 0)
  smear?: number;     // 0..1 stretch along the travel on the fast frames (default 1 for snap, 0.6 for cut)
  tremble?: number;   // power held: a stepped shake on the hold (0.006 small, 0.015 strong)
  breath?: number;    // a slow heavy breath on the hold (0.02-0.04)
  go?: number;        // root position, metres along the facing from the clip's start (side: dir * x, front: towards the camera)
  up?: number;        // root height above the ground at this beat (a hop, a float)
  expr?: PersonP['expr']; talk?: boolean; look?: number;
  mark?: string;      // name the arrival frame: clip.marks[mark]
  dust?: number;      // a dust puff at the feet on arrival (size 0.5-1.5)
  kick?: number;      // camera kick on arrival (amplitude, 10-25)
  blow?: number | false;   // a blow lands on arrival, this hard (0.5 jab, 1 heavy). Default: by the pose (STRIKE below); false = the pose only, nothing is hit
  arm?: 'R' | 'L';    // the hand of the blow (default: right)
  stops?: boolean;    // the blow stops on something (a target)
  taken?: boolean;    // the blow is taken, not given: it lands on this person's chest
};
export type MoveOpts = MotionOpts & {
  /** step the drawing like anime on twos / threes (1 = every frame) */
  on?: 1 | 2 | 3;
  /** the pose before the first beat (default: a neutral stand) */
  from?: PoseName | Shape;
  /** off the ground on purpose (a spell float): airborne frames carry `float` so the HANG gate accepts a FLIGHT entry in solids.ts */
  levitate?: boolean;
  /** what this move is for the story gates, which read `act` and not the pose (gate ACTION): 'push' for blows on a door, 'point' for a pointing arm. Changes nothing in the picture */
  act?: ActName;
  /** what the blows of this move land on, for their sound and their marks. Left out = found out: a box of SOLIDS, somebody who stands there, else the air */
  against?: Blow['against'];
  /** false: the blows of this move are not heard (lab/sound, "hits") */
  sound?: false;
};
/** poses that are a blow when they snap in, and how hard it is */
const STRIKE: Partial<Record<PoseName, number>> = {punch: 0.7, punch2: 0.7, uppercut: 1, kick: 1, slamDown: 1.1};
const MADE = new Map<string, Blow>();
/** every blow of every move the act has made so far, exported or not. A clip that is made and never played is in here too: lab/motion/blows.ts sorts those out */
export const madeBlows = (): Blow[] => [...MADE.values()];
export type MoveClip = Clip & {
  /** absolute frames of the named beats (release, hit, ...) to line up effect cues, camera shake and sound */
  marks: Record<string, number>;
  /** the main release / impact frame of the move */
  hit: number;
  /** the fists and feet that land */
  blows: Blow[];
};
type B2 = Required<Pick<Beat, 'in' | 'hold' | 'over' | 'smear' | 'tremble' | 'breath' | 'go' | 'up'>> & Beat & {s: number; a: number; e: number; P: LabPose};
const IN: Record<Ease, number> = {snap: 3, ease: 8, slow: 18, cut: 0, linear: 6};
const curve = (e: Ease, u: number) => (u >= 1 ? 1 : u <= 0 ? 0 : e === 'snap' ? 1 - (1 - u) ** 3 : e === 'linear' ? u : e === 'cut' ? 1 : sm(u));
/** blend that may go past b (overshoot); hands / flags switch at the middle */
function blend(a: LabPose, b: LabPose, k: number): LabPose {
  const o = {...a} as any;
  for (const n of Object.keys(b) as (keyof LabPose)[]) {
    const x = a[n], y = b[n];
    o[n] = Array.isArray(y) ? (y as number[]).map((v, i) => mix((x as number[])[i], v, k)) : typeof y === 'number' ? mix(x as number, y, k) : k < 0.5 ? x : y;
  }
  return o;
}
/** step the shake between frames: motion blur samples f +- 0.25 and must not average both sides */
const stepSign = (f: number, n = 2) => (Math.floor((f + 0.5) / n) % 2 ? 1 : -1);

/** strong poses with anime timing: each beat arrives (snap / ease / cut), overshoots and settles, then holds dead still.
 *  Beats play one after another from f0. Facing comes from opts {view, dir} (default side, dir 1). */
export function pose(who: PersonP['who'], at: V3, f0: number, beats: Beat[], o: MoveOpts = {}): MoveClip {
  const {on = 1, from = 'rest', levitate = false, act = 'idle', against, sound, ...rest} = o, meta: MotionOpts = {view: 'side', dir: 1, ...rest}, view = (meta.view === 'auto' ? 'front' : meta.view) as 'side' | 'front' | 'back';
  const dir = meta.dir ?? 1, fwd: V3 = view === 'side' ? [dir, 0, 0] : [0, 0, view === 'front' ? 1 : -1];
  const start = shapeOf(from, view);
  let t = f0; const B: B2[] = [];
  for (const b of beats) {
    const ease = b.ease ?? 'snap', d = b.in ?? IN[ease], q: B2 = {...b, ease, in: d, hold: b.hold ?? 0, over: b.over ?? (ease === 'snap' ? 0.12 : 0), smear: b.smear ?? (ease === 'snap' ? 1 : ease === 'cut' ? 0.6 : 0),
      tremble: b.tremble ?? 0, breath: b.breath ?? 0, go: b.go ?? (B.length ? B[B.length - 1].go : 0), up: b.up ?? 0, s: t, a: t + d, e: t + d + (b.hold ?? 0), P: shapeOf(b.to, view)};
    B.push(q); t = q.e;
  }
  const f1 = t, marks: Record<string, number> = {};
  for (const b of B) if (b.mark) marks[b.mark] = b.a;
  const idx = (f: number) => { let i = -1; while (i + 1 < B.length && B[i + 1].s <= f) i++; return i; };
  // progress of beat i at frame f: 0..1+over in, then a fast settle back to 1
  const prog = (b: B2, f: number) => {
    if (f < b.a) return (1 + b.over) * curve(b.ease, (f - b.s) / Math.max(1e-3, b.in));
    const tau = f - b.a; return 1 + b.over * Math.exp(-tau / 1.8) * Math.cos(tau * 0.8);
  };
  const fromP: LabPose[] = [];
  const raw = (f: number): LabPose => {
    const i = idx(f); if (i < 0) return start;
    const b = B[i], a = i === 0 ? start : (fromP[i] ??= raw(b.s - 1e-4));
    return blend(a, b.P, prog(b, f));
  };
  const root = (f: number): V3 => {
    const i = idx(f), g0 = i <= 0 ? 0 : B[i - 1].go, u0 = i <= 0 ? 0 : B[i - 1].up; if (i < 0) return at;
    const b = B[i], k = cl(curve(b.ease, (f - b.s) / Math.max(1e-3, b.in))), g = mix(g0, b.go, k), y = mix(u0, b.up, k);
    return [at[0] + fwd[0] * g, at[1] + y, at[2] + fwd[2] * g];
  };
  const stepF = (f: number) => (on > 1 ? Math.floor((f + 0.5) / on) * on : f);
  const shake = (f: number) => { const i = idx(f); if (i < 0) return 0; const b = B[i], tau = f - b.a; return b.tremble > 0 && tau >= 0 && (tau < b.hold || i === B.length - 1) ? b.tremble : 0; };
  /** a cut that covers ground: nobody is drawn while he is between the two places (whole frames, like a flash step) */
  const blink = (b: B2, i: number) => b.ease === 'cut' && b.in >= 2 && Math.abs(b.go - (i ? B[i - 1].go : 0)) > 0.4;
  const poseAt = (f0_: number): LabPose => {
    const f = stepF(f0_), p = raw(f), i = idx(f); if (i < 0) return p;
    const b = B[i], a = i === 0 ? start : fromP[i] ?? raw(b.s - 1e-4);
    // smear: 1-2 fast frames stretch along the travel, a fast arm grows a little
    if (b.smear > 0 && f < b.a + 0.5 && b.in > 0) {
      const r = prog(b, Math.min(b.a, f + 0.5)) - prog(b, Math.max(b.s, f - 0.5)), w = b.smear * cl((r - 0.25) / 0.45);
      if (w > 0) {
        const g0 = i ? B[i - 1].go : 0, dx = Math.abs(b.go - g0) / Math.max(1, b.in), dy = (b.up - (i ? B[i - 1].up : 0)) + (b.P.hip - a.hip);
        const armS = (x: number[], y: number[]) => cl((Math.abs(y[0] - x[0]) + 0.5 * Math.abs(y[1] - x[1])) / 1.6);
        p.stL = (p.stL ?? 1) + 0.28 * w * armS(a.aL, b.P.aL); p.stR = (p.stR ?? 1) + 0.28 * w * armS(a.aR, b.P.aR);
        p.sq *= dy > 0.06 ? 1 + 0.13 * w : dx > 0.03 ? 1 - 0.09 * w : 1;
      }
    }
    if (blink(b, i)) { const F = Math.floor(f + 0.5); p.hide = F >= b.s && F < b.a; }
    const tr = shake(f);
    if (tr) { const s = stepSign(f), s2 = hash(Math.floor((f + 0.5) / 2) + 3.1) - 0.5;
      p.sq += tr * 0.8 * s; p.hd += tr * 1.5 * s2; p.roll += tr * 0.6 * s;
      p.aL = [p.aL[0] + tr * 2 * s, p.aL[1] - tr * 1.5 * s2, p.aL[2]]; p.aR = [p.aR[0] - tr * 2 * s, p.aR[1] + tr * 1.5 * s2, p.aR[2]]; }
    if (b.breath && f >= b.a) { const br = Math.sin((f - b.a) * 0.21); p.sq += b.breath * 0.5 * br; p.hy += b.breath * 0.25 * br; p.hd += b.breath * 0.6 * br; }
    return p;
  };
  const posAt = (f0_: number): V3 => {
    const f = stepF(f0_), p = root(f), tr = shake(f);
    return tr ? [p[0] + tr * 0.5 * stepSign(f + 1), p[1], p[2]] : p;
  };
  const metaAt = (f: number): Partial<PersonP> => {
    const i = idx(f); let expr: PersonP['expr'] | undefined, talk: boolean | undefined, look: number | undefined;
    for (let j = 0; j <= i; j++) { const d = typeof B[j].to === 'string' ? POSES[B[j].to as PoseName] as PoseDef : undefined; if (B[j].expr ?? d?.expr) expr = B[j].expr ?? d?.expr; if (B[j].talk !== undefined) talk = B[j].talk; if (B[j].look !== undefined) look = B[j].look; }
    return {act, ...meta, ...(expr ? {expr} : {}), ...(talk !== undefined ? {talk} : {}), ...(look !== undefined ? {look} : {})};
  };
  // dust, speed lines, kicks
  const events: FxEvent[] = [], kicks: KickE[] = [];
  B.forEach((b, i) => {
    const p = root(b.a + 0.01), back = -Math.sign(b.go - (i ? B[i - 1].go : 0)) * (view === 'side' ? dir : 0);
    const travel = Math.abs(b.go - (i ? B[i - 1].go : 0));
    if (b.dust) events.push({kind: 'dust', f: b.a, p: [p[0], at[1], p[2]], s: b.dust, dir: travel > 0.3 ? back : 0, n: Math.round(5 + 4 * b.dust)});
    if (travel > 0.3 && travel / Math.max(1, b.in) > 0.08) {
      const p0 = root(b.s); events.push({kind: 'dust', f: b.s, p: [p0[0], at[1], p0[2]], s: 0.8, dir: back, n: 5});
      events.push({kind: 'lines', f0: b.s, f1: b.a + 1, at: (f) => root(Math.min(f, b.a)), dir: [fwd[0] * Math.sign(b.go - (i ? B[i - 1].go : 0)), 0, fwd[2] * Math.sign(b.go - (i ? B[i - 1].go : 0))], s: 1.2});
    }
    if (b.kick) kicks.push({f: b.a, a: b.kick, z: 0.015 + b.kick / 1200});
  });
  const air = (f: number) => root(f)[1] > at[1] + 0.005;
  const c: Omit<Clip, 'at'> = {who, f0, f1, pos: posAt, pose: poseAt, air, ground: at[1], meta: levitate ? (f) => ({...metaAt(f), ...(air(f) ? {float: {k: 0}} : {})}) : metaAt, events, kicks};
  const hit = marks.hit ?? marks.release ?? Object.values(marks)[0] ?? f1;
  const blows = B.flatMap((b): Blow[] => { const force = b.blow ?? (b.ease === 'snap' && typeof b.to === 'string' ? STRIKE[b.to as PoseName] : undefined); if (!force) return [];
    const p = posAt(b.a), q = labPts(who, poseAt(b.a), p, view === 'side' ? 'side' : 'front', dir), arm = b.to === 'punch2' || b.arm === 'L' ? q.handL : q.handR;
    const w: Blow = {who, f: b.a, force, dir, at: b.taken ? [p[0], p[1] + 0.62 * (LOOKS[who].scale ?? 1), p[2]] : arm, pos: p, ...(against ? {against} : {}), ...(b.stops ? {stops: true} : {}), ...(b.taken ? {taken: true} : {}), ...(sound === false ? {sound} : {})};
    MADE.set(`${who}|${b.a}|${p.map((x) => x.toFixed(2))}`, w); return [w]; });
  return {...c, impact: hit, marks, hit, blows, at: (f) => person(c, f)};
}
const person = (c: Omit<Clip, 'at'>, f: number): LabPerson => {
  const p = c.pos(f), vy = c.air(f) ? c.pos(f + 0.5)[1] - c.pos(f - 0.5)[1] : 0;
  return {who: c.who, act: 'idle', ...c.meta(f), p, ...(c.air(f) ? {lift: 'air' as const} : {}), lab: {...c.pose(f), ground: c.ground, vy}};
};

/** where a hand of the clip is, as the `at` of an effect cue (engine/lab/effect/cues.ts): the skeleton the picture is drawn with. `both` = between the hands.
 *  off = metres added, already turned to where he faces. Camera near azimuth 0 */
export const handAt = (c: Clip, arm: 'R' | 'L' | 'both' = 'R', off: V3 = [0, 0, 0]) => (f: number): V3 => {
  const m = c.meta(f), d = m.dir ?? 1, q = labPts(c.who, c.pose(f), c.pos(f), m.view === 'front' ? 'front' : 'side', d), a = arm === 'L' ? q.handL : q.handR, b = arm === 'both' ? q.handL : a;
  return [(a[0] + b[0]) / 2 + off[0] * d, (a[1] + b[1]) / 2 + off[1], (a[2] + b[2]) / 2 + off[2]];
};

// ---------- ready moves ----------
type MO = MoveOpts & {
  /** stretch every timing (1 = as tuned; 1.3 = slower, heavier) */
  tempo?: number;
  /** frames the release / last pose is held (PersonP already has a `hold`) */
  freeze?: number;
  /** end in the fighting stance (default) or keep the last pose */
  recover?: boolean;
};
const T = (o: MO, n: number) => Math.max(0, Math.round(n * (o.tempo ?? 1)));
const end = (o: MO, b: Beat[]): Beat[] => (o.recover === false ? b : [...b, {to: 'stance', ease: 'ease', in: T(o, 10), hold: 4, expr: 'neutral'}]);
const opts = (o: MO): MoveOpts => { const {tempo: _t, freeze: _h, recover: _r, ...r} = o; return r; };

/** gather energy at the hip, hold it, then a two-hand thrust forward (the beam). marks: charge, release */
export const beamMove = (who: PersonP['who'], at: V3, f0: number, o: MO = {}) => pose(who, at, f0, end(o, [
  {to: 'stance', ease: 'ease', in: T(o, 6), hold: T(o, 6), expr: 'angry'},
  {to: 'gather', ease: 'ease', in: T(o, 9), hold: T(o, 34), tremble: 0.012, over: 0.06, expr: 'rage', mark: 'charge', dust: 0.6},
  {to: 'beam', ease: 'snap', in: 2, over: 0.16, hold: o.freeze ?? T(o, 40), tremble: 0.006, go: 0.08, mark: 'release', dust: 1.2, kick: 20},
]), opts(o));

/** crouch and tremble while the power gathers, then the arms-out scream. marks: gather, burst */
export const powerUp = (who: PersonP['who'], at: V3, f0: number, o: MO = {}) => pose(who, at, f0, end(o, [
  {to: 'crouch', ease: 'ease', in: T(o, 8), hold: T(o, 36), tremble: 0.014, expr: 'angry', mark: 'gather'},
  {to: 'scream', ease: 'snap', in: 3, over: 0.2, hold: o.freeze ?? T(o, 50), tremble: 0.01, expr: 'rage', mark: 'burst', dust: 1.4, kick: 16},
]), opts(o));

/** the point of a fist, metres from `at` in the direction of the blow and above the ground */
const fistOf = (who: PersonP['who'], s: Shape, arm: 'handR' | 'handL'): [number, number] => { const q = labPts(who, {...NEUTRAL, ...s}, [0, 0, 0], 'side', 1)[arm]; return [q[0] + 0.045 * (LOOKS[who].scale ?? 1), q[1]]; };
/** a straight blow (side view) that stops dead with the fist on a surface `dist` ahead, at the height `y` when given. No overshoot: the fist never goes in */
function blowOn(who: PersonP['who'], name: 'punch' | 'punch2', dist: number, y: number | undefined, b: Partial<Beat>): Beat {
  const arm = name === 'punch' ? 'aR' : 'aL', side: Shape = {...POSES[name].side}; let a = (side[arm] as number[])[0];
  if (y !== undefined) { let lo = 0.6, hi = 2.6; for (let i = 0; i < 24; i++) { a = (lo + hi) / 2; if (fistOf(who, {...side, [arm]: [a, 0, 0]}, arm === 'aR' ? 'handR' : 'handL')[1] < y) lo = a; else hi = a; } }
  side[arm] = [a, 0, 0]; return {...b, stops: true, to: {side, expr: POSES[name].expr}, over: 0, smear: 0, go: Math.min(0.5, dist - fistOf(who, side, arm === 'aR' ? 'handR' : 'handL')[0])};
}
/** jab, cross, a crouch and a rising uppercut with a late hold. marks: hit1, hit2, hit (the uppercut).
 *  `target` (side view): something solid is hit, a door, a wall, a person: its surface as a point in the world, or as metres ahead of `at`. Every fist stops on it, and the last blow is a heavy straight one instead of the uppercut */
export const punchCombo = (who: PersonP['who'], at: V3, f0: number, o: MO & {target?: V3 | number} = {}) => {
  const {target: t, ...oo} = o; if (t !== undefined && (o.view ?? 'side') === 'side') {
    const d = typeof t === 'number' ? t : (t[0] - at[0]) * (o.dir ?? 1), y = typeof t === 'number' ? undefined : t[1] - at[1], j = blowOn(who, 'punch', d, y, {in: 2, hold: T(o, 3), mark: 'hit1', dust: 0.5, blow: 0.5}), c = blowOn(who, 'punch2', d, y, {in: 2, hold: T(o, 3), mark: 'hit2', dust: 0.5, blow: 0.6, arm: 'L'});
    return pose(who, at, f0, end(o, [
      {to: 'stance', ease: 'ease', in: T(o, 6), hold: T(o, 6), expr: 'angry'},
      j, {to: 'stance', ease: 'snap', in: 3, over: 0, smear: 0, hold: T(o, 1)}, c, {to: 'chamber', ease: 'snap', in: 3, over: 0.05, smear: 0, hold: T(o, 8), go: j.go},
      blowOn(who, 'punch', d, y, {in: 2, hold: o.freeze ?? T(o, 14), expr: 'rage', mark: 'hit', kick: 18, dust: 0.9, blow: 1}),
    ]), opts(oo)); }
  return pose(who, at, f0, end(o, [
  {to: 'stance', ease: 'ease', in: T(o, 6), hold: T(o, 6), expr: 'angry'},
  {to: 'punch', in: 2, hold: T(o, 3), go: 0.14, mark: 'hit1', dust: 0.5, blow: 0.5},
  {to: 'stance', ease: 'snap', in: 3, over: 0, hold: T(o, 1), go: 0.14},
  {to: 'punch2', in: 2, hold: T(o, 3), go: 0.26, mark: 'hit2', dust: 0.5, blow: 0.6},
  {to: 'chamber', ease: 'snap', in: 3, over: 0.05, hold: T(o, 4), go: 0.26},
  {to: 'uppercut', in: 3, over: 0.18, hold: 5, up: 0.16, go: 0.36, expr: 'rage', mark: 'hit', kick: 18},
  {to: {side: {...POSES.uppercut.side, hip: 0.36, fR: [-0.14, 0.02, -0.3], sq: 0.97}}, ease: 'snap', in: 3, over: 0.05, hold: o.freeze ?? T(o, 14), up: 0, go: 0.38, dust: 0.7},
  ]), opts(oo));
};

/** hand seals, 7 frames each (faster turns into flicker), then the palm forward. marks: seals, release */
export const sealsCast = (who: PersonP['who'], at: V3, f0: number, o: MO = {}) => {
  const n = Math.max(7, T(o, 7)), order: PoseName[] = ['seal1', 'seal2', 'seal3', 'seal4', 'seal5'];
  return pose(who, at, f0, end(o, [
    {to: 'stance', ease: 'ease', in: T(o, 6), hold: T(o, 4), expr: 'angry'},
    ...order.map((s, i): Beat => ({to: s, ease: 'snap', in: 1, over: 0, smear: 0, hold: n - 1 + (i === order.length - 1 ? T(o, 10) : 0), ...(i === 0 ? {mark: 'seals', expr: 'angry' as const} : {})})),
    {to: 'cast', ease: 'snap', in: 3, over: 0.15, hold: o.freeze ?? T(o, 36), tremble: 0.006, expr: 'rage', mark: 'release', dust: 0.9, kick: 14},
  ]), opts(o));
};

/** sword-draw crouch, a blink dash (the body is gone for 2 frames), follow-through freeze, sheathe. marks: ready, slash */
export const slashDash = (who: PersonP['who'], at: V3, f0: number, o: MO & {dist?: number} = {}) => {
  const dist = o.dist ?? 2.2, {dist: _d, ...oo} = o;
  return pose(who, at, f0, [
    {to: 'stance', ease: 'ease', in: T(o, 6), hold: T(o, 4), expr: 'angry'},
    {to: 'draw', ease: 'ease', in: T(o, 8), hold: T(o, 22), tremble: 0.006, expr: 'angry', mark: 'ready'},
    {to: 'slash', ease: 'cut', in: 2, go: dist, mark: 'slash', dust: 1.0, kick: 14, hold: o.freeze ?? T(o, 34), expr: 'smug'},
    ...(o.recover === false ? [] : [{to: 'sheathe', ease: 'ease', in: T(o, 10), hold: T(o, 8), go: dist, expr: 'neutral'} as Beat]),
  ], opts(oo));
};

/** a rubber-arm punch: the arm winds back, shoots out to `reach` times its length and snaps back. marks: hit */
export const stretchPunch = (who: PersonP['who'], at: V3, f0: number, o: MO & {reach?: number} = {}) => {
  const st = o.reach ?? 2.6, {reach: _r, ...oo} = o;
  return pose(who, at, f0, end(o, [
    {to: 'stance', ease: 'ease', in: T(o, 6), hold: T(o, 4), expr: 'angry'},
    {to: {side: {...POSES.chamber.side, lean: -0.1, hd: 0.0, aR: [-1.3, 0.9, 0], stR: 1.15}}, ease: 'ease', in: T(o, 7), hold: T(o, 8), tremble: 0.006, expr: 'grin'},
    {to: {side: {...POSES.punch.side, stR: st}}, ease: 'snap', in: 2, over: 0.08, hold: o.freeze ?? T(o, 8), go: 0.1, expr: 'rage', mark: 'hit', kick: 14, dust: 0.6, blow: 0.9},
    {to: {side: {...POSES.punch.side, stR: 1}}, ease: 'snap', in: 3, over: 0.25, hold: T(o, 4), go: 0.1},
  ]), opts(oo));
};

/** taken by a hit at f0: snaps back, stumbles a step, catches itself. marks: hit (= f0) */
export const hitReact = (who: PersonP['who'], at: V3, f0: number, o: MO & {force?: number} = {}) => {
  const k = o.force ?? 1, {force: _f, ...oo} = o;
  return pose(who, at, f0, end(o, [
    {to: 'recoil', ease: 'snap', in: 2, over: 0.2, hold: T(o, 4), go: -0.25 * k, expr: 'shock', mark: 'hit', blow: 0.8 * k, taken: true},
    {to: {side: {...POSES.recoil.side, lean: -0.22, fL: [0.2, 0, 0.1], fR: [-0.24, 0.06, -0.3], hd: 0.1}, front: POSES.recoil.front}, ease: 'ease', in: T(o, 7), hold: T(o, 3), go: -0.55 * k, dust: 0.6},
    {to: 'guard', ease: 'snap', in: 4, hold: T(o, 8), go: -0.6 * k, expr: 'angry'},
  ]), {from: 'stance', ...opts(oo)});
};

/** arm out, palm forward, a slow float while the chant goes on, then the release. marks: chant, release */
export const casting = (who: PersonP['who'], at: V3, f0: number, o: MO & {chant?: number; float?: number} = {}) => {
  const ch = o.chant ?? 60, fl = o.float ?? 0.1, {chant: _c, float: _fl, ...oo} = o;
  return pose(who, at, f0, end(o, [
    {to: 'cast', ease: 'ease', in: T(o, 10), hold: 2, expr: 'closed', talk: true, mark: 'chant'},
    {to: {side: {...POSES.cast.side, hip: 0.37, fL: [0.06, 0.02, -0.3], fR: [-0.06, 0.0, -0.4], aR: [1.95, 0.04, 1.2]}, front: {...POSES.cast.front, fL: [0.06, 0.02, 0], fR: [0.06, 0, 0]}}, ease: 'slow', in: ch, up: fl, breath: 0.03, hold: 0},
    {to: {side: {...POSES.cast.side, aR: [1.62, 0.0, 1.45], lean: 0.14, stR: 1.05}, front: POSES.cast.front}, ease: 'snap', in: 2, over: 0.2, hold: o.freeze ?? T(o, 30), up: fl, tremble: 0.008, expr: 'rage', talk: false, mark: 'release', kick: 12},
    {to: 'cast', ease: 'ease', in: T(o, 12), hold: 2, up: 0, dust: 0.5},
  ]), {levitate: true, ...opts(oo)});
};

// ---------- talking gestures ----------
export type Gesture = 'point' | 'shrug' | 'hips' | 'facepalm' | 'cross' | 'beckon' | 'rub';
/** the pointing arm (a straight right arm) turned so that it points at `to`, a point in the world. Front view: an arm that points into the picture or out of it is drawn shorter. Camera near azimuth 0 */
function pointAt(who: PersonP['who'], at: V3, to: V3, view: string, dir: number, s: Shape): Shape {
  const S = LOOKS[who].scale ?? 1, front = view === 'front', L = {...(front ? NEUTRAL_FRONT : NEUTRAL), ...s}, r = front ? dir * L.roll : L.lean;
  const u = (to[0] - at[0]) * dir / S - (front ? SK.SX : 0.02 + SK.SY * Math.sin(L.lean)), v = (to[1] - at[1]) / S - L.hip - SK.SY * (front ? 1 : Math.cos(L.lean)), w = front ? (to[2] - at[2]) / S : 0, flat = Math.hypot(u, v);
  return {...s, aR: [Math.atan2(u, -v) + (front ? -r : r), 0, 0], stR: Math.max(0.4, flat / Math.max(1e-3, Math.hypot(flat, w)))};
}
/** a short gesture while talking (front view by default): snaps in, holds, lets go. `freeze` = frames held (default 30).
 *  `target` (only 'point'): the point in the world he points at; he turns to its side by himself unless `dir` is given */
export function gesture(who: PersonP['who'], at: V3, f0: number, g: Gesture, oo: MO & {expr?: PersonP['expr']; target?: V3} = {}): MoveClip {
  const {target, ...o0} = oo, aim = g === 'point' ? target : undefined, o: MO & {expr?: PersonP['expr']} = aim ? {dir: aim[0] < at[0] ? -1 : 1, ...o0} : o0;
  const h = o.freeze ?? 30, x = o.expr, base: MoveOpts = {view: 'front', ...opts(o)};
  if (aim) {
    const v = base.view === 'side' ? 'side' : 'front', s = pointAt(who, at, aim, v, base.dir ?? 1, (POSES.point as PoseDef)[v] ?? {}), a = s.aR as [number, number, number], low: Shape = {...s, aR: [a[0] - 0.05, 0.04, 0]};
    return pose(who, at, f0, [{to: {side: low, front: low}, ease: 'snap', in: 3, over: 0.18, hold: 5, expr: x ?? 'angry', mark: 'hit'}, {to: {side: s, front: s}, ease: 'snap', in: 2, over: 0, hold: h}, {to: 'rest', ease: 'ease', in: T(o, 9)}], base); }
  const back: Beat = {to: 'rest', ease: 'ease', in: T(o, 9)};
  const B: Record<Gesture, Beat[]> = {
    point: [{to: 'point', ease: 'snap', in: 3, over: 0.18, hold: 5, expr: x ?? 'angry', mark: 'hit'}, {to: {...POSES.point, side: {...POSES.point.side, aR: [1.6, 0.0, 0]}, front: {...POSES.point.front, aR: [1.53, 0.0, 0]}}, ease: 'snap', in: 2, hold: h}, back],
    shrug: [{to: 'shrug', ease: 'snap', in: 4, over: 0.2, hold: h, expr: x ?? 'smirk', mark: 'hit'}, back],
    hips: [{to: 'hips', ease: 'ease', in: 6, over: 0.1, hold: h, expr: x ?? 'proud', mark: 'hit'}, back],
    facepalm: [{to: {side: {...POSES.facepalm.side, aR: hand(0.32, 0.5, 'side', 1.2)}, front: {...POSES.facepalm.front, aR: hand(-0.05, 0.5, 'front', 0.2)}}, ease: 'ease', in: 5, expr: x ?? 'tired'},
      {to: 'facepalm', ease: 'snap', in: 2, over: 0.1, hold: h, mark: 'hit', breath: 0.02, expr: 'closed'}, back],
    cross: [{to: 'cross', ease: 'snap', in: 4, over: 0.12, hold: h, expr: x ?? 'smug', mark: 'hit'}, back],
    beckon: [{to: 'beckon', ease: 'ease', in: 5, hold: 2, expr: x ?? 'smirk', mark: 'hit'},
      ...Array.from({length: Math.max(2, Math.round(h / 10))}, (): Beat[] => [{to: 'beckon2', ease: 'snap', in: 2, hold: 2}, {to: 'beckon', ease: 'ease', in: 4, hold: 2}]).flat(), back],
    rub: [{to: 'rub', ease: 'ease', in: 5, hold: 1, expr: x ?? 'worried', mark: 'hit'},
      ...Array.from({length: Math.max(2, Math.round(h / 6))}, (): Beat[] => [{to: 'rub2', ease: 'linear', in: 3}, {to: 'rub', ease: 'linear', in: 3}]).flat(), back],
  };
  return pose(who, at, f0, B[g], base);
}

/** every pose of the library in turn, each snapped in and held `hold` frames (a lookbook; marks = pose names) */
export const lookbook = (who: PersonP['who'], at: V3, f0: number, names: PoseName[], o: MoveOpts & {freeze?: number} = {}) => {
  const {freeze = 14, ...r} = o; return pose(who, at, f0, names.map((n): Beat => ({to: n, ease: 'snap', in: 4, hold: freeze, mark: n, blow: false})), r);
};
