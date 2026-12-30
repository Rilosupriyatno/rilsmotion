// TEMPLATE staging: who / what is where, per frame. Copy this folder to src/videos/<id>/ (a name without a leading '_').
import {TOTAL, shotAt, T, SHOT_REAL} from '../../engine/core/clock';
import {autoGaze, type StageExtras, type StagePerson} from '../../engine/core/staging';
import {HERO} from '@cast/cast';
import {seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {KotaProps} from '../../engine/kits/kota/kota';
export {TOTAL, shotAt};
/** StageExtras: the optional fields the engine reads (movers, floaters, hud, ui). Fields of your own go in the braces */
export type Stage = StageExtras & {people: StagePerson[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: StagePerson[] = [];
  /** local frame at which the k-th `word` of this shot is spoken */
  const w = (word: string, k = 1) => Math.round((T(n, word, k) - SHOT_REAL[n]) * 30);
  const kota: KotaProps = {scene: 'gang', crowd: 'rig'};
  switch (n) {
    case 'intro': P.push({who: HERO, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'neutral'], [w('a'), 'lookSide', 'worried'], [w('test.'), 'present', 'proud']]), gaze: 'cam'}); break;
    case 'hello': P.push({who: HERO, p: [0, 0, 5], ...seq(lf, [[0, 'idle', 'happy'], [w('friendly'), 'wave', 'grin'], [w('hello.') + 10, 'cheer', 'happy']]), gaze: 'cam'}); break;
  }
  autoGaze(P, []);
  // Extras only when the story needs them (skill: references/extras.md). Nobody is here by default. For example, with kotaExtras imported from the kit:
  // if (n === 'hello') P.push(...kotaExtras(kota, f, P.map((p) => p.who), {why: 'the neighbours she says hello to', count: 2, mood: [[0, 'calm'], [T0 + w('hello.'), 'cheer']]}));
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota, clock: 9, nStoryCars: 0};
}
