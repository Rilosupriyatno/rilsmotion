// EFFECT LAB showcase staging: one beat per effect (engine/lab/effect/README.md), then all nine in one power move, then six power moves with their own bodies (moves.ts).
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {type PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {KotaProps} from '../../engine/kits/kota/kota';
import {type Cue, windUp} from '../../engine/lab/effect/cues';
import {castBeam, castSlash, castSpell, flashStep, handOf, powerUp, stretchPunch} from '../../engine/lab/effect/moves';
import {SHOT_START as S} from './timeline';
import {SLAB} from './solids';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
type V = [number, number, number];
const BLUE = '#3f9dff', VIOLET = '#a45cff', FIRE = '#ff7a1f', ICE = '#9fd8ff';
/** release frames: the wind-up ends and the power goes off here */
export const GO = {antic: S.antic + 76, shock: S.shock + 24, flip: S.flip + 14, burn: S.burn + 16, bolt: S.bolt + 16, all: S.all + 66,
  beam: S.beam + 52, slash: S.slash + 30, power: S.power + 58, spell: S.spell + 66, punch: S.punch + 32, flash: S.flash + 32};
// the six moves: where she stands, and the body of each move as a function of the frame (the cues ask it where the hand is)
const AT = {beam: [-0.75, 0, 5] as V, slash: [-0.5, 0, 5] as V, spell: [-0.6, 0, 5] as V, punch: [-0.7, 0, 5] as V, f1: [-0.65, 0, 5] as V, f2: [0.6, 0, 5] as V};
const beamB = (f: number) => castBeam(f, S.beam + 8, GO.beam, GO.beam + 46), spellB = (f: number) => castSpell(f, S.spell + 6, GO.spell), punchB = (f: number) => stretchPunch(f, S.punch + 6, GO.punch, {len: 2.7, hold: 14});
const palm = handOf(beamB(GO.beam + 6), AT.beam), cast = handOf(spellB(GO.spell + 1), AT.spell), fist = handOf(punchB(GO.punch + 5), AT.punch);
const orb = (f: number): V => { const a = (f - S.light) / 105 * Math.PI * 2.2 - 0.6; return [Math.sin(a) * 0.72, 1.0 + 0.45 * Math.sin(a * 1.7), 5 + Math.cos(a) * 0.7]; };
const C0: V = [0, 0, 5];
export const EFFECTS: Cue[] = [
  // 1 anticipation
  {kind: 'dim', f0: S.antic + 8, f1: GO.antic + 4, at: [0, 0, 5], k: 0.75, attack: 40, release: 4},
  {kind: 'charge', f0: S.antic + 12, f1: GO.antic, at: [0, 0.5, 5.35], color: BLUE, still: 9},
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
  {kind: 'aura', f0: S.curl + 8, f1: S.haze, at: [0, 0, 5], color: BLUE},
  {kind: 'flow', f0: S.curl + 40, f1: S.haze, at: [0, 0.1, 5], color: VIOLET, n: 12, radius: 1.1},
  // 8 refraction
  {kind: 'haze', f0: S.haze + 10, f1: S.frost, at: [0, 1.0, 4.6], radius: 1.3, amp: 46},
  // 9 frost spread, ground and slab
  {kind: 'frost', f0: S.frost + 14, f1: S.all, at: [0.1, 0, 5.35], radius: 1.5, grow: 60, fade: 1},
  {kind: 'frost', f0: S.frost + 40, f1: S.all, at: [SLAB.x, 0.35, SLAB.z + SLAB.d / 2], n: [0, 0, 1], radius: 1.2, grow: 60, fade: 1, seed: 2},
  // together
  {kind: 'dim', f0: S.all + 6, f1: S.all + 140, at: [0, 0, 5], k: 0.75, attack: 40, release: 20},
  {kind: 'charge', f0: S.all + 8, f1: GO.all, at: [0, 0.5, 5.35], color: BLUE, still: 9},
  {kind: 'haze', f0: S.all + 20, f1: S.all + 140, at: [0, 0.9, 4.7], radius: 1.1, amp: 34},
  {kind: 'shock', f0: GO.all, f1: GO.all + 26, at: [0, 0.5, 5], color: BLUE, radius: 4.5, amp: 40, impact: true},
  {kind: 'aura', f0: GO.all, f1: S.all + 140, at: [0, 0, 5], color: BLUE, w: 1.9, h: 2.6, attack: 3, strands: 7},
  ...[0, 14, 30].map((d, i): Cue => ({kind: 'bolt', f0: GO.all + 4 + d, f1: GO.all + 16 + d, at: [[-1.2, 1.4, -0.4][i], 4.8, 4], to: [[-1.1, 1.15, -0.75][i], 0, 4.6], color: BLUE, seed: 11 + i})),
  {kind: 'sheet', f0: GO.all + 4, f1: GO.all + 36, at: [0.85, 0.6, 4.5], color: BLUE, size: 1.2, seed: 4},
  {kind: 'burn', f0: GO.all + 4, f1: S.all + 150, at: [0.85, 0, 4.6], radius: 0.5, color: BLUE, seed: 8},
  {kind: 'frost', f0: GO.all + 8, f1: S.all + 150, at: [0, 0, 5.2], radius: 1.9, grow: 50, fade: 24, color: ICE},
  // MOVE beam: a ball grows in the drawn-back hands, then one straight shaft
  {kind: 'dim', f0: S.beam + 8, f1: S.slash, at: AT.beam, k: 0.75, attack: 36},
  {kind: 'charge', f0: S.beam + 14, f1: GO.beam, at: (f) => handOf(beamB(f), AT.beam), color: BLUE, still: 8, radius: 0.9, core: 0.085},
  {kind: 'beam', f0: GO.beam + 2, f1: GO.beam + 48, at: [palm[0] + 0.08, palm[1], 5.05], to: [4.2, palm[1] + 0.05, 5.05], color: BLUE, width: 0.2},
  {kind: 'shock', f0: GO.beam + 2, f1: GO.beam + 24, at: [palm[0], palm[1], 5], color: BLUE, radius: 2.6, amp: 24},
  // MOVE slash: the smear of the swing, then the crescent flies
  {kind: 'dim', f0: S.slash + 6, f1: S.power, at: AT.slash, k: 0.6, attack: 20},
  {kind: 'slash', f0: GO.slash + 1, f1: GO.slash + 10, at: [AT.slash[0] + 0.12, 0.72, 5.1], color: VIOLET, radius: 0.8, thick: 0.26},
  {kind: 'slash', f0: GO.slash + 3, f1: GO.slash + 33, at: [AT.slash[0] + 0.3, 0.8, 5.05], to: [2.6, 0.85, 5.05], color: VIOLET, radius: 0.85, thick: 0.36, tilt: -0.2},
  // MOVE power up: stones, cracks, then the thick aura bursts out
  {kind: 'dim', f0: S.power + 8, f1: S.spell, at: C0, k: 0.8, attack: 40},
  {kind: 'debris', f0: S.power + 26, f1: S.spell - 6, at: C0, color: FIRE, n: 18, radius: 1.15, rise: 1.5},
  {kind: 'crack', f0: S.power + 30, f1: S.spell, at: [0, 0, 5.1], radius: 1.6, grow: 34, fade: 1, hot: 200, color: FIRE},
  {kind: 'aura', f0: S.power + 18, f1: GO.power, at: C0, color: FIRE, power: 0.8, w: 1.8, h: 2.1, attack: 24, release: 2},
  {kind: 'aura', f0: GO.power, f1: S.spell, at: C0, color: FIRE, power: 2, w: 1.9, h: 2.5, attack: 3, release: 10},
  {kind: 'shock', f0: GO.power, f1: GO.power + 26, at: [0, 0.5, 5], color: FIRE, radius: 4, amp: 36, impact: true},
  // MOVE spell: a circle under the feet while chanting, a second one at the palm, and the shot goes through it
  {kind: 'dim', f0: S.spell + 6, f1: S.punch, at: AT.spell, k: 0.8, attack: 30},
  {kind: 'circle', f0: S.spell + 14, f1: GO.spell + 26, at: [AT.spell[0], 0.03, 5], color: ICE, radius: 0.95, grow: 34},
  {kind: 'circle', f0: GO.spell - 12, f1: GO.spell + 22, at: [cast[0] + 0.16, cast[1], 5.05], n: [0.75, 0, 0.66], color: ICE, radius: 0.45, grow: 12, spin: 0.09},
  ...[0, 7, 14].map((d): Cue => ({kind: 'beam', f0: GO.spell + 2 + d, f1: GO.spell + 24 + d, at: [cast[0] + 0.2, cast[1], 5.05], to: [3, cast[1] + 0.12 - 0.012 * d, 5.05], color: '#4fb0ff', width: 0.11, reach: 22, tail: 0.6, attack: 1, release: 2, seed: d})),
  // MOVE stretch punch: lines along the arm, a burst at the fist
  {kind: 'dim', f0: S.punch + 6, f1: S.flash, at: AT.punch, k: 0.45, attack: 24},
  {kind: 'rush', f0: GO.punch + 2, f1: GO.punch + 10, at: [AT.punch[0] + 0.45, fist[1], 5.05], to: [fist[0], fist[1], 5.05], color: FIRE, n: 16, radius: 0.2},
  {kind: 'sheet', f0: GO.punch + 3, f1: GO.punch + 27, at: [fist[0] + 0.2, fist[1], 4.75], color: FIRE, size: 1.5},
  {kind: 'shock', f0: GO.punch + 3, f1: GO.punch + 21, at: [fist[0], fist[1], 5], color: FIRE, radius: 2, amp: 26, ground: false},
  // MOVE flash step: silhouettes between the two places
  {kind: 'dim', f0: S.flash + 10, f1: GO.flash + 34, at: C0, k: 0.6, attack: 20, release: 14},
  {kind: 'ghost', f0: GO.flash, f1: GO.flash + 20, at: AT.f1, to: AT.f2, color: VIOLET, n: 3},
  {kind: 'rush', f0: GO.flash, f1: GO.flash + 7, at: [AT.f1[0], 0.65, 5], to: [AT.f2[0], 0.65, 5], color: VIOLET, n: 18, radius: 0.5},
];
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], kota: KotaProps = {scene: 'gang'}, C: V = [0, 0, 5];
  const power = (who: PersonP['who'], go: number, from: number, p: V = C): PersonP => ({who, p, ...seq(lf, [[0, 'idle', 'neutral'], [Math.max(1, from), 'flex', 'worried'], [go - f + lf, 'cheer', 'happy']]), gaze: 'cam', over: windUp(f, f - lf + from, go)} as PersonP);
  switch (s.name) {
    case 'antic': P.push(power('nara', GO.antic, 12)); break;
    case 'shock': P.push(power('nara', GO.shock, 2)); break;
    case 'flip': P.push({who: 'nara', p: [-0.75, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [16, 'lookSide', 'worried']])}); break;
    case 'light': P.push({who: 'nara', p: [-0.42, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [40, 'idle', 'happy']])}, {who: 'tomo', p: [0.42, 0, 4.9], ...seq(lf, [[0, 'idle', 'neutral'], [55, 'lookSide', 'happy']])}); break;
    case 'burn': P.push({who: 'nara', p: [-0.7, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [18, 'lookSide', 'worried'], [70, 'shrug', 'worried']])}); break;
    case 'bolt': P.push({who: 'nara', p: [-0.55, 0, 5.2], ...seq(lf, [[0, 'idle', 'neutral'], [17, 'lookSide', 'worried']])}); break;
    case 'curl': P.push({who: 'nara', p: C, ...seq(lf, [[0, 'idle', 'neutral'], [12, 'flex', 'neutral'], [60, 'proud', 'happy']]), gaze: 'cam'}); break;
    case 'haze': P.push({who: 'nara', p: C, ...seq(lf, [[0, 'idle', 'neutral'], [45, 'tired', 'worried']]), gaze: 'cam'}); break;
    case 'frost': P.push({who: 'nara', p: [-0.4, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [30, 'lookSide', 'worried'], [80, 'shrug', 'worried']])}); break;
    case 'beam': P.push({who: 'nara', p: AT.beam, view: 'side', dir: 1, act: 'idle', ...beamB(f)}); break;
    case 'slash': P.push({who: 'nara', p: AT.slash, view: 'side', dir: 1, act: 'idle', ...castSlash(f, S.slash + 6, GO.slash)}); break;
    case 'power': P.push({who: 'nara', p: C, ...seq(lf, [[0, 'idle', 'neutral']]), gaze: 'cam', ...powerUp(f, S.power + 8, GO.power, S.spell - 20)}); break;
    case 'spell': P.push({who: 'nara', p: AT.spell, view: 'side', dir: 1, act: 'idle', ...spellB(f)}); break;
    case 'punch': P.push({who: 'nara', p: AT.punch, view: 'side', dir: 1, act: 'idle', ...punchB(f)}); break;
    case 'flash': P.push({who: 'nara', act: 'idle', ...flashStep(f, AT.f1, AT.f2, GO.flash)}); break;
    default: P.push(power('nara', GO.all, 8));
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota, clock: 9, nStoryCars: 0};
}
