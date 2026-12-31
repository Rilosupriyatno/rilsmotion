// Ships with the engine: update_engine.py keeps it current. Don't edit it in a project; copy it under another name.
// MOVE LAB showcase staging: anime acting from engine/lab/motion/moves.ts. A lookbook of the poses (side, then front),
// the talking gestures, then one beat per ready move. Effect cues and camera shakes are lined up on the moves' marks.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {LEAD, LEAD_K, PARTNER} from '../../engine/core/showcase';
import {autoGaze} from '../../engine/core/staging';
import type {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {KotaProps} from '../../engine/kits/kota/kota';
import type {Cue} from '../../engine/lab/effect/cues';
import {impactOf} from '../../engine/lab/effect/impact';
import {stepCues} from '../../engine/lab/effect/moves';
import {flash, gait, type Clip, type FxEvent} from '../../engine/lab/motion/clips';
import {beamMove, powerUp, punchCombo, sealsCast, slashDash, stretchPunch, handAt, hitReact, casting, gesture, lookbook, type Gesture, type MoveClip, type PoseName} from '../../engine/lab/motion/moves';
import {SHOT_START as S} from './timeline';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
type V = [number, number, number];
const BLUE = '#3f9dff', GOLD = '#ffc63a', VIOLET = '#a45cff';
const C: V = [0, 0, 5];

export const SIDE_POSES: PoseName[] = ['stance', 'gather', 'beam', 'punch', 'punch2', 'chamber', 'uppercut', 'kickChamber', 'kick', 'guard', 'dodge', 'draw', 'slash', 'sheathe',
  'slamUp', 'slamDown', 'crouch', 'scream', 'cast', 'seal1', 'seal2', 'seal3', 'seal4', 'seal5', 'land', 'winded', 'victory', 'recoil', 'rest'];
export const FRONT_POSES: PoseName[] = ['stance', 'gather', 'beam', 'punch', 'guard', 'crouch', 'scream', 'cast', 'seal1', 'seal2', 'seal3', 'seal4', 'seal5', 'land', 'winded', 'victory', 'recoil'];
export const GESTURES: Gesture[] = ['point', 'shrug', 'hips', 'facepalm', 'cross', 'beckon', 'rub'];
const talk = (): MoveClip[] => { const out: MoveClip[] = []; let f = S.talk + 8;
  for (const g of GESTURES) { const c = gesture(LEAD, C, f, g, {freeze: 26}); out.push(c); f = c.f1 + 6; } return out; };

/** what he points at: up on the right, low on the left, into the picture */
export const AIM: V[] = [[1.0, 1.55, 5], [-0.95, 0.25, 5], [0.75, 0.75, 3.6]];
export const M = {
  poses: lookbook(LEAD, [-0.3, 0, 5], S.poses + 6, SIDE_POSES, {freeze: 14}),
  front: lookbook(LEAD, C, S.front + 6, FRONT_POSES, {freeze: 14, view: 'front'}),
  talk: talk(),
  beam: beamMove(LEAD, [-0.5, 0, 5], S.beam + 6),
  power: powerUp(LEAD, C, S.power + 6, {view: 'front'}),
  combo: punchCombo(LEAD, [-0.4, 0, 5], S.combo + 6),
  seals: sealsCast(LEAD, C, S.seals + 6, {view: 'front'}),
  slash: slashDash(LEAD, [-0.95, 0, 5], S.slash + 6, {dist: 1.4}),
  stretch: stretchPunch(LEAD, [-0.75, 0, 5], S.stretch + 6),
  duelA: punchCombo(PARTNER, [-0.75, 0, 5], S.duel + 6, {recover: false}),
  swift: [gait(LEAD, 'walk', [-2.4, 0, 5], [1.0, 0, 5], S.swift + 4, S.swift + 58, {powered: 'run', expr: 'angry'}), flash(LEAD, [1.0, 0, 5], [-1.0, 0, 5], S.swift + 64, S.swift + 100, {hop: 1.1})],   // what a powered-up person does instead of walking
  duelB: undefined as unknown as MoveClip,
  cast: casting(LEAD, [-0.2, 0, 5], S.cast + 6, {chant: 54}),
  stop: punchCombo(LEAD, [-0.5, 0, 5], S.stop + 6, {target: [0.23, 0.62, 5], tempo: 1.3}),          // the apron of the partner is the solid thing: no fist goes past it
  aim: AIM.map((q, i) => gesture(LEAD, C, S.aim + 8 + i * 56, 'point', {target: q, freeze: 34, expr: 'neutral'})),
};
M.duelB = hitReact(LEAD, [0.0, 0, 5], M.duelA.marks.hit1, {dir: -1, force: 0.8});
export const CLIPS: Clip[] = [M.poses, M.front, ...M.talk, M.beam, M.power, M.combo, M.seals, M.slash, M.stretch, M.duelA, M.duelB, M.cast, M.stop, ...M.aim, ...M.swift];
export const FX_EVENTS: FxEvent[] = CLIPS.flatMap((c) => c.events);
/** release / impact frames, for the camera shakes in takes.ts */
export const GO = {beam: M.beam.hit, power: M.power.hit, combo: M.combo.hit, seals: M.seals.hit, slash: M.slash.marks.slash, stretch: M.stretch.hit, duel: M.duelA.marks.hit1, cast: M.cast.hit};

// effect cues hang on the marks and on the hands (handAt): the act never counts frames or measures arms. `body` = the light half of a move: gone when the motion lab is off
const K = LEAD_K, at = (c: MoveClip): V => { const p = c.pos(c.f0); return [p[0], 0, p[2]]; };
export const EFFECTS: Cue[] = ([
  {kind: 'dim', f0: M.beam.marks.charge - 10, f1: M.beam.f1 - 6, at: C, k: 0.7, attack: 20, release: 8},
  {kind: 'charge', f0: M.beam.marks.charge, f1: GO.beam, at: handAt(M.beam, 'both', [-0.04 * K, 0, 0.12]), color: BLUE, still: 8, radius: 0.9 * K, core: 0.08 * K},
  {kind: 'beam', f0: GO.beam + 1, f1: GO.beam + 40, at: (f) => handAt(M.beam, 'both', [0.2 * K, 0, 0.04])(Math.max(f, GO.beam + 3)), to: (f) => { const h = handAt(M.beam, 'both')(Math.max(f, GO.beam + 3)); return [h[0] + 4, h[1], h[2]]; }, color: BLUE, width: 0.16 * K, by: LEAD},   // it stops at the partner (BEAM_HITS in format.ts)
  {kind: 'shock', f0: GO.beam, f1: GO.beam + 24, at: handAt(M.beam, 'both'), color: BLUE, radius: 3 * K, amp: 30, impact: true},
  {kind: 'dim', f0: M.power.marks.gather, f1: M.power.f1 - 4, at: C, k: 0.72, attack: 24, release: 8},
  {kind: 'aura', f0: M.power.marks.gather + 10, f1: M.power.f1 - 6, at: C, color: GOLD, w: 1.9 * K, h: 2.6 * K, attack: 30, strands: 7},
  {kind: 'shock', f0: GO.power, f1: GO.power + 26, at: [0, 0.5 * K, 5], color: GOLD, radius: 4 * K, amp: 36, impact: true},
  {kind: 'light', f0: GO.seals, f1: GO.seals + 30, at: handAt(M.seals, 'R', [0, 0, 0.3]), color: VIOLET, i: 1.6, orb: 0.06 * K, attack: 1, release: 14},
  {kind: 'shock', f0: GO.slash, f1: GO.slash + 20, at: (f) => M.slash.pos(f), color: '#e8f4ff', radius: 2.5 * K, amp: 22, ground: false},
  {kind: 'flow', f0: M.cast.marks.chant + 6, f1: GO.cast + 20, at: [at(M.cast)[0], 0.2, 5], color: VIOLET, n: 10, radius: 0.9 * K},
  {kind: 'light', f0: GO.cast, f1: GO.cast + 26, at: handAt(M.cast, 'R', [0.1 * K, 0, 0.1]), color: VIOLET, i: 1.9, orb: 0.08 * K, attack: 1, release: 14},
  ...AIM.map((q, i): Cue => ({kind: 'light', f0: S.aim + 4 + i * 56, f1: S.aim + 56 + i * 56, at: q, color: GOLD, i: 0.8, range: 1.2, orb: 0.07, attack: 4, release: 6})),
  ...impactOf(M.duelB, {color: GOLD}), ...impactOf(M.stop, {color: GOLD, streaks: false}),   // blows that land, on a body: no mark
  ...stepCues(M.swift, {color: VIOLET}),
] as Cue[]).map((c) => ({...c, body: true}));

const live = (c: Clip, f: number, a: number, b: number) => (f >= a && f < b ? [c.at(f) as PersonP] : []);
export function stage(f: number): Stage {
  const s = shotAt(f), P: PersonP[] = [], kota: KotaProps = {scene: 'gang', crowd: 'rig'}, end = (n: string) => S[n] + 9999;
  switch (s.name) {
    case 'poses': P.push(...live(M.poses, f, 0, end('poses'))); break;
    case 'front': P.push(...live(M.front, f, 0, end('front'))); break;
    case 'talk': { const c = M.talk.find((g, i) => f < (M.talk[i + 1]?.f0 ?? 1e9)) ?? M.talk[0]; P.push({...(c.at(f) as PersonP), gaze: 'cam'}); break; }
    case 'beam': P.push(M.beam.at(f), {who: PARTNER, p: [0.7, 0, 5], view: 'side', dir: -1, act: 'cross', expr: f < GO.beam ? 'smirk' : 'surprised'}); break;
    case 'power': P.push(M.power.at(f)); break;
    case 'combo': P.push(M.combo.at(f)); break;
    case 'seals': P.push(M.seals.at(f)); break;
    case 'slash': P.push(M.slash.at(f)); break;
    case 'stretch': P.push(M.stretch.at(f)); break;
    case 'duel': P.push(M.duelA.at(f), M.duelB.at(f)); break;
    case 'stop': P.push(M.stop.at(f), {who: PARTNER, p: [0.42, 0, 5], view: 'side', dir: -1, act: 'cross', expr: 'neutral'}); break;
    case 'aim': P.push((M.aim.find((g, i) => f < (M.aim[i + 1]?.f0 ?? 1e9)) ?? M.aim[0]).at(f) as PersonP); break;
    case 'swift': P.push(M.swift[f < M.swift[1].f0 ? 0 : 1].at(f) as PersonP); break;
    default: P.push(M.cast.at(f));
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota, clock: 9, nStoryCars: 0};
}
