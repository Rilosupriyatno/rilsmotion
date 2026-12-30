// LINEUP: the whole cast in a row, front / side / back. Review a new character here before building acts with it:
//   VIDEO=_lineup REMOTION_LOOK=full ./node_modules/.bin/remotion still src/index.ts Video out/lineup_front.png --frame=30      (90 = side, 150 = back)
import {TOTAL, shotAt} from '../../engine/core/clock';
import {LOOKS, type Who} from '@cast/cast';
import {COSTUMES} from '../../engine/chars/costume';
import type {Expr} from '../../engine/chars/charparts';
import type {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {KotaProps} from '../../engine/kits/kota/kota';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
export const CAST: Who[] = [...Object.keys(LOOKS), ...Object.keys(COSTUMES)] as Who[];   // costumes stand at the end of the row
const FACES: Expr[] = ['neutral', 'happy', 'worried', 'angry', 'surprised', 'smug'];
export function stage(f: number): Stage {
  const view = shotAt(f).name as 'front' | 'side' | 'back', n = CAST.length;
  const people = CAST.map((who, i): PersonP => ({who, p: [(i - (n - 1) / 2) * 1.25, 0, 5], act: 'idle', expr: FACES[i % FACES.length], view}));
  return {people, carts: [], extra: [], cars: [], meters: [], things: {}, kota: {scene: 'gang', crowd: 'rig'}, clock: 9, nStoryCars: 0};
}
