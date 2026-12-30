// DEMO SHORT staging: who and what is where, per frame. Nara the courier has a letter "to the one who never says thank you"; Tomo is
// too polite to be it; the orange cat that sat there all along is. Every action is cued on its narration word with w('word').
import {TOTAL, shotAt, T, SHOT_REAL, ease, pop, type V3} from '../../engine/core/clock';
import {autoGaze, type StageExtras, type StagePerson} from '../../engine/core/staging';
import {seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import {kotaExtras, type KotaProps} from '../../engine/kits/kota/kota';
import {gait} from '../../engine/lab/motion/clips';
export {TOTAL, shotAt};
/** StageExtras: the optional fields the engine reads (movers, floaters, hud, ui). Fields of your own go in the braces */
export type Stage = StageExtras & {people: StagePerson[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};

const NARA: V3 = [-0.5, 0, 4.8], TOMO: V3 = [0.55, 0, 4.6], CAT: V3 = [1.5, 0, 3.6];
const LINES = ['To the one', 'who never says', 'thank you.'];
const mix = (a: V3, b: V3, k: number): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as V3;
/** motion lab: she sprints in and skids to a stop (frames are absolute story frames) */
export const RUN = gait('nara', 'run', [-3.6, 0, 4.8], NARA, 0, 44, {expr: 'worried', start: false});

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: StagePerson[] = [];
  const w = (word: string, k = 1) => Math.round((T(n, word, k) - SHOT_REAL[n]) * 30);
  const k: KotaProps = {scene: 'gang', crowd: 'rig', cats: [{p: CAT, ry: -0.3, col: 'oyen', s: 1.5, pose: 'sit', look: Math.sin(f * 0.04) * 0.3}]};
  const hand: V3 = [NARA[0] + 0.36, 0.76, NARA[2] + 0.24];   // where she holds the letter
  const hold = {reach: {R: [0.31, 0.27, 1] as V3}};             // her hand goes to the letter's edge ([outward, above the hips, weight])
  switch (n) {
    case 'hook':
      if (f < RUN.f1) P.push({...RUN.at(f), act: 'walk'});   // act: what the ACTION gate sees; the clip draws the body
      else P.push({who: 'nara', p: NARA, ...hold, ...seq(lf, [[RUN.f1, 'present', 'proud'], [w('strangest'), 'lookSide', 'worried'], [w('town.'), 'shrug', 'smirk']]), gaze: 'cam'});
      k.letter = {p: hand, k: 0.55 * pop((f - RUN.f1 + 6) / 8), lines: LINES};
      break;
    case 'address':
      P.push({who: 'nara', p: NARA, ...hold, ...seq(lf, [[0, 'present', 'neutral'], [w('one'), 'think', 'worried'], [w('never'), 'lookSide', 'surprised'], [w('thank'), 'shrug', 'worried']]), gaze: 'cam'});
      k.letter = {p: hand, k: 0.55, lines: LINES};
      break;
    case 'tomo':
      P.push({who: 'nara', p: NARA, ...hold, ...seq(lf, [[0, 'present', 'happy'], [w('twice.'), 'idle', 'smirk'], [w('always'), 'slump', 'sad']]), gaze: [TOMO[0], 1, TOMO[2]]});
      P.push({who: 'tomo', p: TOMO, ...seq(lf, [[0, 'think', 'neutral'], [w('twice.'), 'lookSide', 'worried'], [w('always'), 'proud', 'happy'], [w('thank'), 'wave', 'grin']]), gaze: lf < w('twice.') ? hand : [NARA[0], 1, NARA[2]]});
      k.letter = {p: hand, k: 0.55, lines: LINES};
      break;
    case 'reveal':
      P.push({who: 'nara', p: NARA, ...hold, ...seq(lf, [[0, 'lookSide', 'surprised'], [w('for'), 'point', 'shock'], [w('cat.') + 10, 'eureka', 'happy']]), gaze: [CAT[0], 0.4, CAT[2]]});
      k.letter = {p: hand, k: 0.55, lines: LINES};
      break;
    case 'end': {
      const by: V3 = [CAT[0] - 0.95, 0, CAT[2] + 0.35], down = ease((lf - w('takes')) / 12);   // she sets it down against the cat's paws
      P.push({who: 'nara', p: by, reach: {R: [0.31, 0.27 - 0.2 * down, 1 - ease((lf - w('takes') - 10) / 8)]}, ...seq(lf, [[0, 'present', 'happy'], [w('strangest'), 'wave', 'grin'], [w('says'), 'idle', 'neutral'], [w('nothing.'), 'shrug', 'smirk']]), gaze: lf < w('nothing.') ? [CAT[0], 0.4, CAT[2]] : 'cam'});
      k.letter = {p: mix([by[0] + 0.36, 0.76, by[2] + 0.24], [CAT[0] - 0.36, 0.13, CAT[2] + 0.42], down), k: 0.5, ry: 0.15, lines: LINES};
      break;
    }
  }
  P.push(...kotaExtras(k, f, P.map((p) => p.who)));
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota: k, clock: 9 + f / 3600, nStoryCars: 0};
}
