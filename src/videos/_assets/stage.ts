// Ships with the engine: update_engine.py keeps it current. Don't edit it in a project. To see pieces of your own like this: copy the folder under another
// name and put your list in the place of CATALOGUE (here, in timeline.ts and in takes.ts).
// ASSET CATALOGUE: every piece of engine/kits/assets, one per second, beside somebody of the cast and a post that is 1.45 m high.
import {TOTAL, shotAt} from '../../engine/core/clock';
import {LEAD} from '../../engine/core/showcase';
import type {PersonP} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {AssetP} from '../../engine/kits/assets';
import {CATALOGUE, type Entry} from '../../engine/kits/assets/catalogue';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number; assets: AssetP[]};
export const entryAt = (f: number): Entry => CATALOGUE.find((e) => e.id === shotAt(f).name)!;
/** where the person and the post stand: left of the piece, a little in front */
export const sideX = (e: Entry) => -e.size[0] / 2 - 0.45;
export function stage(f: number): Stage {
  const e = entryAt(f), wall: AssetP[] = e.wall ? [{kind: 'wall', w: e.size[0], h: 2.5, wall: '#c8bca8', wainscot: null, trim: '#a89880'}] : [];
  return {people: e.far ? [] : [{who: LEAD, p: [sideX(e), 0, 0.5], act: 'idle', expr: 'happy', gaze: 'cam'}], carts: [], extra: [], cars: [], meters: [], things: {}, clock: 9, nStoryCars: 0, assets: [...wall, ...(e.far ? e.items.map((i) => ({...i, haze: false}) as AssetP) : e.items)]};
}
