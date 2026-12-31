// Ships with the engine: update_engine.py keeps it current. Don't edit it in a project; copy it under another name.
// EFFECT LAB showcase staging: one beat per effect (engine/lab/effect/README.md), then all nine in one power move, then seven power moves with their own bodies (moves.ts), first from the side,
// then turned to the camera by somebody else. Last: a run into a flash step, and an aura that goes with her through a flash step, cuts and a run; what blows leave behind.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {CHILD, LEAD, LEAD_K, PARTNER, PARTNER_K} from '../../engine/core/showcase';
import {type PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {kotaExtras, type KotaProps} from '../../engine/kits/kota/kota';
import {type Cue, windUp} from '../../engine/lab/effect/cues';
import {beamMove, flashMove, powerMove, punchMove, sealMove, slashMove, spellMove, stepCues} from '../../engine/lab/effect/moves';
import {impact, impactOf} from '../../engine/lab/effect/impact';
import type {Extras} from '../../engine/core/crowd';
import {reactTo} from '../../engine/lab/effect/react';
import {chain, flash, type FxEvent, gait} from '../../engine/lab/motion/clips';
import {pose, punchCombo} from '../../engine/lab/motion/moves';
import {SHOT_START as S} from './timeline';
import {SLAB, WALL, WALL_BOX} from './solids';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
type V = [number, number, number];
const BLUE = '#3f9dff', VIOLET = '#a45cff', FIRE = '#ff7a1f', ICE = '#9fd8ff';
/** release frames: the wind-up ends and the power goes off here */
export const GO = {antic: S.antic + 76, shock: S.shock + 24, flip: S.flip + 14, burn: S.burn + 16, bolt: S.bolt + 16, all: S.all + 66,
  beam: S.beam + 52, slash: S.slash + 30, power: S.power + 58, spell: S.spell + 66, punch: S.punch + 32, flash: S.flash + 32,
  beam2: S.beam2 + 46, slash2: S.slash2 + 30, power2: S.power2 + 50, spell2: S.spell2 + 56, punch2: S.punch2 + 32, flash2: S.flash2 + 32, seals: S.seals + 92, seals2: S.seals2 + 78, dash: S.dash + 44, keep: S.keep + 46};
// the power moves: one call gives the body of the person and the light round him. First view, then the other view with the other person
const B = LEAD, A = PARTNER;
const M = {
  beam: beamMove({who: B, p: [-0.75, 0, 5], f0: S.beam + 8, go: GO.beam, color: BLUE}), slash: slashMove({who: B, p: [-0.5, 0, 5], f0: S.slash + 6, go: GO.slash, color: VIOLET}),
  power: powerMove({who: B, p: [0, 0, 5], f0: S.power + 8, go: GO.power, end: S.spell - 20, color: FIRE}), spell: spellMove({who: B, p: [-0.6, 0, 5], f0: S.spell + 6, go: GO.spell, color: ICE, hit: {decal: 'burn', stay: S.punch}}),
  punch: punchMove({who: B, p: [-0.6, 0, 5], f0: S.punch + 6, go: GO.punch, color: FIRE, impact: {}}), flash: flashMove({who: B, from: [-0.65, 0, 5], to: [0.6, 0, 5], go: GO.flash, color: VIOLET}),
  beam2: beamMove({who: A, view: 'front', p: [-0.3, 0, 5], f0: S.beam2 + 6, go: GO.beam2, color: FIRE}), slash2: slashMove({who: A, view: 'front', p: [-0.2, 0, 5], f0: S.slash2 + 6, go: GO.slash2, color: ICE}),
  power2: powerMove({who: A, view: 'side', p: [0, 0, 5], f0: S.power2 + 6, go: GO.power2, end: S.spell2 - 20, clear: 0.8, color: BLUE}), spell2: spellMove({who: A, view: 'front', p: [-0.2, 0, 5], f0: S.spell2 + 6, go: GO.spell2, color: VIOLET, shot: '#8a3cff'}),
  punch2: punchMove({who: A, view: 'front', p: [-0.15, 0, 5], f0: S.punch2 + 6, go: GO.punch2, color: FIRE}), flash2: flashMove({who: A, view: 'front', from: [-0.6, 0, 3.6], to: [0.3, 0, 5.4], go: GO.flash2, color: BLUE}),
  seals: sealMove({who: B, p: [0, 0, 5], f0: S.seals + 6, go: GO.seals, color: FIRE}), seals2: sealMove({who: A, view: 'side', p: [0, 0, 5], f0: S.seals2 + 6, go: GO.seals2, color: VIOLET, seals: ['spire', 'fan', 'cross', 'window', 'horns', 'claws']}),
};
type MoveName = keyof typeof M;
// a run that ends in a flash step: it stops where the step begins, at full speed (stop: false), `ante` frames before `go`, and hands its last pose over (lead)
const FROM: V = [-0.2, 0, 5], RUN = gait(LEAD, 'run', [-2.6, 0, 5], FROM, S.dash + 2, GO.dash - 4, {start: false, stop: false, expr: 'angry'}), STEP = flashMove({who: LEAD, from: FROM, to: [0.75, 0, 5], go: GO.dash, ante: 4, lead: RUN, color: VIOLET});
// she powers up, is at the wall in a flash step and hits it, alight all the way: `keep` names the end, and one take holds both beats. Then a hard cut: same flame, same phase. The gaits say 'walk':
// somebody who burns does not stroll, so it becomes a flash step (short way), a run (room for one) or a row of flash steps (asked for)
const UP: V = [-0.85, 0, 5], GOAL: V = [WALL.x - 0.62 * LEAD_K, 0, 5], ALIGHT = powerMove({who: LEAD, p: UP, f0: S.keep + 6, go: GO.keep, end: S.door - 16, keep: S.marks, color: FIRE});
const HIT = chain(gait(LEAD, 'walk', UP, GOAL, S.door + 14, S.door + 46, {expr: 'angry'}), pose(LEAD, GOAL, S.door + 46, [{to: 'chamber', ease: 'ease', in: 8, hold: 5}, {to: 'punch', in: 2, hold: 60, mark: 'hit', dust: 0.6, blow: 1.2}], {dir: 1})),
  COMBO = punchCombo(LEAD, GOAL, S.after + 4, {target: [WALL.x, 0.62 * LEAD_K, 5]});   // three more blows after the cut: every one leaves its mark on the wall
export const BACK = flash(LEAD, COMBO.pos(COMBO.f1), [-1.9, 0, 5], COMBO.f1, COMBO.f1 + 30, {dir: 1, view: 'side'});   // and she steps back, so they can be seen
const HUNT = gait(LEAD, 'walk', [-2.6, 0, 5], [2.0, 0, 5], S.hunt, S.hunt + 66, {expr: 'angry', start: false}), BLINK = gait(LEAD, 'walk', [-1.4, 0, 4.4], [1.05, 0, 5.1], S.blink + 8, S.blink + 60, {powered: 'flash', hop: 1.5});
const MARKS = [[S.marks + 12, -0.85, 0.6, 'scorch', BLUE], [S.marks + 34, 0.75, 1, 'burn', FIRE], [S.marks + 58, 0.05, 1.4, 'crack', VIOLET]] as const;
export const FX_EVENTS: FxEvent[] = [...HUNT.events, ...BLINK.events];   // dust and streaks of the gaits (LabFx in set.tsx)
const PLACE: Partial<Record<MoveName, V>> = {beam: [-0.75, 0, 5], slash: [-0.5, 0, 5], spell: [-0.6, 0, 5], punch: [-0.6, 0, 5], beam2: [-0.3, 0, 5], slash2: [-0.2, 0, 5], spell2: [-0.2, 0, 5], punch2: [-0.15, 0, 5]};
/** why anybody else is here: a move is as strong as the people who see it think it is */
const SEEN: Extras = {why: 'witnesses: their fright shows how strong the move is', count: 3};
const WITNESS: Partial<Record<MoveName, Extras>> = {
  beam2: {why: 'witnesses: this one is too much for them, they run for it', count: 3, mood: [[S.beam2, 'curious'], [S.beam2 + 30, 'tense'], [GO.beam2 + 3, 'flee']]},
  seals2: {why: 'the neighbours who hoped he could do it: he can', count: 3, mood: [[S.seals2, 'curious'], [GO.seals2 + 44, 'cheer']]},
  punch: {why: 'witnesses, and a boy who saw it coming', count: 2, named: [{role: 'boy', who: CHILD}]},
};
const orb = (f: number): V => { const a = (f - S.light) / 105 * Math.PI * 2.2 - 0.6; return [Math.sin(a) * 0.72, 1.0 + 0.45 * Math.sin(a * 1.7), 5 + Math.cos(a) * 0.7]; };
export const EFFECTS: Cue[] = [
  // 1 anticipation
  {kind: 'dim', f0: S.antic + 8, f1: GO.antic + 4, at: [0, 0, 5], k: 0.75, attack: 40, release: 4},
  {kind: 'charge', f0: S.antic + 12, f1: GO.antic, at: [0, 0.5 * LEAD_K, 5.35], color: BLUE, still: 9, radius: 0.9 * LEAD_K, core: 0.09 * LEAD_K},
  {kind: 'shock', f0: GO.antic, f1: GO.antic + 22, at: [0, 0.6, 5], color: BLUE, radius: 3, amp: 22},
  {kind: 'light', f0: GO.antic, f1: GO.antic + 20, at: [0, 0.7, 5.5], color: BLUE, i: 2, attack: 1, release: 18},
  // 2 shockwave
  {kind: 'shock', f0: GO.shock, f1: GO.shock + 28, at: [0, 0.5, 5], color: VIOLET, radius: 4.5, amp: 40, impact: true},
  {kind: 'light', f0: GO.shock, f1: GO.shock + 16, at: [0, 0.4, 5.4], color: VIOLET, i: 1.8, attack: 1, release: 14},
  // 3 flipbook, on threes
  {kind: 'sheet', f0: GO.flip, f1: GO.flip + 48, at: [0.25, 1.0, 4.5], color: FIRE, size: 2.1, on: 3},
  // 4 dynamic light: one small orb carries all the light of the scene
  {kind: 'dim', f0: S.light, f1: S.burn, at: [0, 0, 5], k: 0.95, attack: 8, release: 6},
  {kind: 'light', f0: S.light, f1: S.burn, at: orb, color: FIRE, orb: 0.07, i: 1.9, range: 3.2, flicker: 0.12, attack: 6, release: 6},
  // 5 burn decal
  {kind: 'sheet', f0: GO.burn, f1: GO.burn + 24, at: [0.3, 0.6, 5.3], color: FIRE, size: 1.3},
  {kind: 'burn', f0: GO.burn + 2, f1: S.bolt, at: [0.3, 0, 5.35], radius: 0.8, hot: 55, fade: 26, seed: 3},
  // 6 branching bolts
  {kind: 'dim', f0: S.bolt, f1: S.curl, at: [0, 0, 5], k: 0.8},
  ...[0, 26, 40].map((d, i): Cue => ({kind: 'bolt', f0: GO.bolt + d, f1: GO.bolt + d + (i === 1 ? 9 : 18), at: [0.5 + 0.3 * i, 4.6, 4.2], to: [0.55 - 0.2 * i, 0, 4.7], color: VIOLET, seed: 2 + i, branches: 6})),
  {kind: 'burn', f0: GO.bolt + 2, f1: S.curl, at: [0.55, 0, 4.7], radius: 0.5, hot: 50, color: VIOLET, seed: 5},
  // 7 curl noise: aura, then free ribbons
  {kind: 'dim', f0: S.curl, f1: S.haze, at: [0, 0, 5], k: 0.6},
  {kind: 'aura', f0: S.curl + 8, f1: S.haze, at: [0, 0, 5], color: BLUE, cut: 'ok'},
  {kind: 'flow', f0: S.curl + 40, f1: S.haze, at: [0, 0.1, 5], color: VIOLET, n: 12, radius: 1.1, cut: 'ok'},
  // 8 refraction
  {kind: 'haze', f0: S.haze + 10, f1: S.frost, at: [0, 1.0, 4.6], radius: 1.3, amp: 46},
  // 9 frost spread, ground and slab
  {kind: 'frost', f0: S.frost + 14, f1: S.all, at: [0.1, 0, 5.35], radius: 1.5, grow: 60, fade: 1},
  {kind: 'frost', f0: S.frost + 40, f1: S.all, at: [SLAB.x, 0.35, SLAB.z + SLAB.d / 2], n: [0, 0, 1], radius: 1.2, grow: 60, fade: 1, seed: 2},
  // together
  {kind: 'dim', f0: S.all + 6, f1: S.all + 140, at: [0, 0, 5], k: 0.75, attack: 40, release: 20},
  {kind: 'charge', f0: S.all + 8, f1: GO.all, at: [0, 0.5 * LEAD_K, 5.35], color: BLUE, still: 9, radius: 0.9 * LEAD_K, core: 0.09 * LEAD_K},
  {kind: 'haze', f0: S.all + 20, f1: S.all + 140, at: [0, 0.9, 4.7], radius: 1.1, amp: 34},
  {kind: 'shock', f0: GO.all, f1: GO.all + 26, at: [0, 0.5, 5], color: BLUE, radius: 4.5, amp: 40, impact: true},
  {kind: 'aura', f0: GO.all, f1: S.all + 140, at: [0, 0, 5], color: BLUE, w: 1.9, h: 2.6, attack: 3, strands: 7, cut: 'ok'},
  ...[0, 14, 30].map((d, i): Cue => ({kind: 'bolt', f0: GO.all + 4 + d, f1: GO.all + 16 + d, at: [[-1.2, 1.4, -0.4][i], 4.8, 4], to: [[-1.1, 1.15, -0.75][i], 0, 4.6], color: BLUE, seed: 11 + i})),
  {kind: 'sheet', f0: GO.all + 4, f1: GO.all + 36, at: [0.85, 0.6, 4.5], color: BLUE, size: 1.2, seed: 4},
  {kind: 'burn', f0: GO.all + 4, f1: S.all + 150, at: [0.85, 0, 4.6], radius: 0.5, color: BLUE, seed: 8},
  {kind: 'frost', f0: GO.all + 8, f1: S.all + 150, at: [0, 0, 5.2], radius: 1.9, grow: 50, fade: 24, color: ICE},
  // the power moves
  ...Object.values(M).flatMap((m) => m.cues).map((c): Cue => ({...c, cut: 'ok'})), ...STEP.cues, ...ALIGHT.cues.map((c): Cue => ({...c, cut: 'ok'})), ...stepCues([HIT, BACK, HUNT, BLINK]),   // cut: 'ok' = the beats are separate demonstrations, a story keeps its flame (see ALIGHT, which burns until the last demonstration begins)
  // a blow that lands: flash, rings, sparks, chips, streaks and the mark it leaves, all from the clip. The marks are on the wall for as long as the wall is there
  ...impactOf(HIT, {on: WALL_BOX, decal: 'crack', color: FIRE, stay: S.hunt, fade: 1}), ...impactOf(COMBO, {on: WALL_BOX, color: FIRE, stay: S.hunt, fade: 1, each: (b, i) => ({decal: (['scorch', 'burn', 'crack'] as const)[i], at: [b.at[0], b.at[1] + [0.2, -0.22, 0.02][i], 5 - [0.2, 0.12, 0][i]]})}),
  // the three marks side by side on the ground, light to heavy
  ...MARKS.flatMap(([f, x, force, decal, color]) => impact({f, at: [x, 0.02, 5.1], on: 'ground', force, decal, color, stay: TOTAL})),
];
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], kota: KotaProps = {scene: 'gang', crowd: 'rig'}, C: V = [0, 0, 5];
  const power = (who: PersonP['who'], go: number, from: number, p: V = C): PersonP => ({who, p, ...seq(lf, [[0, 'idle', 'neutral'], [Math.max(1, from), 'flex', 'worried'], [go - f + lf, 'cheer', 'happy']]), gaze: 'cam', over: windUp(f, f - lf + from, go)} as PersonP);
  const move = M[s.name as MoveName] as (typeof M)[MoveName] | undefined, side = !/2$/.test(s.name);
  if (s.name === 'beam') P.push({who: A, p: [0.62, 0, 5], view: 'side', dir: -1, act: 'cross', expr: f < GO.beam - 14 ? 'smirk' : 'surprised'});   // the one it is meant for: the shaft ends at him and throws him back, all by itself (BEAM_HITS in format.ts)
  if (move) P.push({who: side ? B : A, p: PLACE[s.name as MoveName] ?? C, act: 'idle', ...(/^(power|seals)/.test(s.name) ? {view: side ? 'front' : 'side'} : {view: side ? 'side' : 'front'}), dir: 1, ...move.body(f)} as PersonP);
  else switch (s.name) {
    case 'dash': P.push(f < RUN.f1 ? (RUN.at(f) as PersonP) : ({who: LEAD, act: 'idle', view: 'side', dir: 1, ...STEP.body(f)} as PersonP)); break;
    case 'keep': P.push({who: LEAD, p: UP, act: 'idle', view: 'front', dir: 1, ...ALIGHT.body(f)} as PersonP); break;
    case 'door': case 'after': P.push((s.name === 'door' ? HIT : f < BACK.f0 ? COMBO : BACK).at(f) as PersonP); break;
    case 'hunt': P.push(HUNT.at(f) as PersonP); break;
    case 'blink': P.push(BLINK.at(f) as PersonP); break;
    case 'marks': P.push({who: LEAD, p: [0, 0, 3.7], ...seq(lf, [[0, 'idle', 'neutral'], [13, 'lookSide', 'surprised'], [36, 'lookSide', 'worried'], [60, 'idle', 'shock']])}); break;
    case 'antic': P.push(power(LEAD, GO.antic, 12)); break;
    case 'shock': P.push(power(LEAD, GO.shock, 2)); break;
    case 'flip': P.push({who: LEAD, p: [-0.75, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [16, 'lookSide', 'worried']])}); break;
    case 'light': P.push({who: LEAD, p: [-0.42, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [40, 'idle', 'happy']])}, {who: PARTNER, p: [0.42, 0, 4.9], ...seq(lf, [[0, 'idle', 'neutral'], [55, 'lookSide', 'happy']])}); break;
    case 'burn': P.push({who: LEAD, p: [-0.7, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [18, 'lookSide', 'worried'], [70, 'shrug', 'worried']])}); break;
    case 'bolt': P.push({who: LEAD, p: [-0.55, 0, 5.2], ...seq(lf, [[0, 'idle', 'neutral'], [17, 'lookSide', 'worried']])}); break;
    case 'curl': P.push({who: LEAD, p: C, ...seq(lf, [[0, 'idle', 'neutral'], [12, 'flex', 'neutral'], [60, 'proud', 'happy']]), gaze: 'cam'}); break;
    case 'haze': P.push({who: LEAD, p: C, ...seq(lf, [[0, 'idle', 'neutral'], [45, 'tired', 'worried']]), gaze: 'cam'}); break;
    case 'frost': P.push({who: LEAD, p: [-0.4, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [30, 'lookSide', 'worried'], [80, 'shrug', 'worried']])}); break;
    default: P.push(power(LEAD, GO.all, 8));
  }
  autoGaze(P, []);
  if (move && (side ? LEAD_K : PARTNER_K) >= 0.85) P.push(...reactTo(kotaExtras(kota, f, P.map((p) => p.who), WITNESS[s.name as MoveName] ?? SEEN), EFFECTS, f));   // the power moves have witnesses; the single effects need nobody, and beside a small child grown-ups would be too big (gate EXTRA)
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota, clock: 9, nStoryCars: 0};
}
