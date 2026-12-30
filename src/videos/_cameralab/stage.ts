// Ships with the engine: update_engine.py keeps it current. Don't edit it in a project; copy it under another name.
// CAMERA LAB showcase staging: simple acting, so the camera is what you judge.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {LEAD, PARTNER} from '../../engine/core/showcase';
import {type PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {KotaProps} from '../../engine/kits/kota/kota';
import {gait} from '../../engine/lab/motion/clips';
import {pose} from '../../engine/lab/motion/moves';
import {SHOT_START} from './timeline';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
/** her sprint in the whip beat */
export const RUN = gait(LEAD, 'run', [-4.6, 0, 5], [-1.0, 0, 5], SHOT_START.whip, SHOT_START.whip + 66, {expr: 'worried'});
/** she lies in wait, low: the whip has to find her where she is drawn */
export const DUCK = pose(LEAD, [1.4, 0, 5], SHOT_START.duck, [{to: 'gather', ease: 'ease', in: 10, hold: 70, tremble: 0.008, expr: 'angry'}, {to: 'crouch', ease: 'ease', in: 10, hold: 60}]);
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [];
  const kota: KotaProps = {scene: 'gang', crowd: 'rig'};
  switch (s.name) {
    case 'shake': P.push({who: LEAD, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [18, 'lookSide', 'worried'], [54, 'shrug', 'worried']]), gaze: 'cam'}); break;
    case 'handheld': P.push({who: LEAD, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'worried'], [35, 'lookSide', 'worried'], [75, 'idle', 'neutral']])}); break;
    case 'parallax': P.push({who: LEAD, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'happy'], [45, 'wave', 'happy']]), gaze: 'cam'}); break;
    case 'whip': P.push(RUN.at(f), {who: PARTNER, p: [1.6, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [44, 'cheer', 'happy']])}); break;
    case 'push': P.push({who: LEAD, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [40, 'idle', 'worried']]), gaze: 'cam'}); break;
    case 'dolly': P.push({who: LEAD, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [30, 'idle', 'worried']]), gaze: 'cam'}); break;
    case 'rack': P.push({who: LEAD, p: [-0.42, 0, 5.9], ...seq(lf, [[0, 'idle', 'happy'], [90, 'lookSide', 'worried']])},
      {who: PARTNER, p: [0.6, 0, 3.2], ...seq(lf, [[0, 'idle', 'neutral'], [36, 'wave', 'happy']])}); break;
    case 'vertigo2': P.push({who: LEAD, p: [-0.35, 0, 5.4], ...seq(lf, [[0, 'idle', 'neutral'], [40, 'lookSide', 'worried'], [80, 'idle', 'worried']]), gaze: 'cam'},
      {who: PARTNER, p: [0.42, 0, 2.6], ...seq(lf, [[0, 'cross', 'smirk'], [60, 'cross', 'smug']]), gaze: 'cam'}); break;
    case 'duck': P.push({who: PARTNER, p: [-1.9, 0, 5], ...seq(lf, [[0, 'point', 'neutral'], [40, 'idle', 'surprised']])}, DUCK.at(f)); break;
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota, clock: 9, nStoryCars: 0};
}
