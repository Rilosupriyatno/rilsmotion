// KIT REGISTRY: what a kit tells the gates about its set. The gates ask here and know no kit by name; the picture never uses it.
// A kit describes itself in a file `surfaces.ts` next to its set and registers it there:
//   registerKit<WarungP>({id: 'warung', key: 'warung', supports: (k) => [{kind: 'seat', x: [-1, 1], z: [3, 3.4], y: 0.45}]});
// Engine kits: listed in kits/index.ts. A project's own kit: the act imports it in solids.ts, `import '../../kits/warung/surfaces';`
// Guide: README.md in this folder.
import type {When} from '../check/solid';
import type {V3} from '../core/clock';

/** 'top' = props rest and people stand on it, 'seat' = people sit on it (and props rest), 'wall' = props hang on it between y and y1. `when` = only there then (left out: always; check/solid.ts) */
export type Support = {kind: 'top' | 'seat' | 'wall'; x: [number, number]; z: [number, number]; y: number; y1?: number; when?: When[]};
/** a row of n painted people on one card, bottom centre p, h metres high (gate CROWD) */
export type CrowdRow = {p: V3; h: number; n: number; ry?: number};
/** a painted card of the set (gate DEPTH) */
export type SetCard = {p: V3; h: number; draw: string};
/** a loose prop of the set (gate FLOAT): `below` = its lowest point under p, `vis` = how visible (under 0.3 not checked), `tied` = it hangs on something */
export type KitProp = {name: string; p?: V3; below: number; vis: number; tied?: boolean};
export type Kit<K = any> = {
  id: string;
  key: string;                            // the field of what stage(f) returns that holds this kit's props: 'kota' for {people, ..., kota: {...}}
  supports?: (k: K, st: any) => Support[];   // st = all that stage(f) returned. FLOAT, SEAT, and FLOOR for extras
  crowds?: (k: K) => CrowdRow[];          // CROWD
  cards?: (k: K) => SetCard[];            // DEPTH
  props?: (k: K, st: any) => KitProp[];   // FLOAT
  carries?: (k: K) => boolean;            // HANG: something in the set holds up people who are in the air (a balloon)
  partial?: boolean;                      // it describes some pieces, not the set (the asset list): without another kit the shot still counts as NOT CHECKED
};

const KITS = new Map<string, Kit>();
/** registering an id again replaces it */
export const registerKit = <K,>(kit: Kit<K>): void => { KITS.set(kit.id, kit); };
/** the registered kits this staging uses, each with its props */
export const kitsOn = (st: any): {kit: Kit; k: any}[] => [...KITS.values()].filter((kit) => st[kit.key]).map((kit) => ({kit, k: st[kit.key]}));
