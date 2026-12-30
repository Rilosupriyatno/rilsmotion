// A PROJECT'S OWN PROPS AND SURFACES for the gates: what the act draws itself (set.tsx, an own kit) and the engine cannot know. Exported from the act's solids.ts:
//   export const OWN_PROPS: OwnProps = (st, f) => [{name: 'plate', p: PLATE(f), h: [-0.02, 0.03]}, {name: 'score board', p: [1.6, 0, 4], h: [0, 1.5], r: 0.4}];
//   export const OWN_SUPPORTS: OwnSupports = (st, f) => [{kind: 'top', x: [-0.6, 0.6], z: [4.2, 4.8], y: 0.75}];
// Use the function that places the prop in set.tsx, so the gate sees what the picture shows. Guide: gates.md in the skill, "Your own props".
// FLOAT every own prop; SAFE / MOTION those with `r`; PROP a KEY_PROPS name found here (else in takes.ts PROPS); SEAT and FLOOR the surfaces.
import * as SOL from '@story/solids';
import {LOOKS} from '../chars/charparts';
import type {V3} from '../core/clock';
import type {Support} from '../kits/registry';
import {holds} from '../core/solids';

export type OwnProp = {
  name: string;
  p: V3;                 // where the act draws it, in this frame
  h: [number, number];   // its lowest and highest point, metres from p: [0, 1.5] stands on p, [-0.1, 0.1] is centred on it
  r?: number;            // footprint radius of something people must walk round. Leave it out for what lies on a table or is carried
  k?: number;            // how visible it is, 0..1 (popping in): under 0.3 it is not checked
  hangs?: string;        // it is in the air on purpose, and by what: 'on two ropes from the gate'. Not checked by FLOAT then
};
export type OwnProps = (st: any, f: number) => OwnProp[];
/** 'top' = props rest and people stand on it, 'seat' = people sit on it (and props rest), 'wall' = props hang on it between y and y1 */
export type OwnSupports = (st: any, f: number) => Support[];

const O = SOL as {OWN_PROPS?: OwnProps; OWN_SUPPORTS?: OwnSupports};
export const hasOwnProps = !!O.OWN_PROPS, hasOwnSupports = !!O.OWN_SUPPORTS;
/** the surfaces that are there in frame f (`when`: check/solid.ts) */
export const there = (sup: Support[], f: number): Support[] => sup.filter((u) => holds(u.when, f));
export const ownProps = (st: any, f: number): OwnProp[] => (O.OWN_PROPS?.(st, f) ?? []).filter((o) => (o.k ?? 1) >= 0.3);
export const ownSupports = (st: any, f: number): Support[] => there(O.OWN_SUPPORTS?.(st, f) ?? [], f);
/** within arm's reach of somebody (arm + prop size), at hand height */
export const held = (people: any[], x: number, y: number, z: number) => people.some((p) => { const sc = (LOOKS as any)[p.who]?.scale ?? 1; return Math.hypot(p.p[0] - x, p.p[2] - z) < 0.3 + 0.5 * sc && y > p.p[1] + 0.4 * sc && y < p.p[1] + 1.45 * sc; });
/** resting on the floor, on a surface or against a wall */
export const rests = (sup: Support[], x: number, z: number, bottom: number) => Math.abs(bottom) < 0.05 ||
  sup.some((u) => (u.kind === 'wall' ? x >= u.x[0] && x <= u.x[1] && z >= u.z[0] - 0.15 && z <= u.z[1] + 0.15 && bottom >= u.y - 0.05 && bottom <= (u.y1 ?? 9)
    : x >= u.x[0] && x <= u.x[1] && z >= u.z[0] && z <= u.z[1] && Math.abs(bottom - u.y) < 0.05));
export const standsOn = (sup: Support[], p: V3) => sup.some((u) => u.kind === 'top' && Math.abs(p[1] - u.y) < 0.02 && p[0] >= u.x[0] && p[0] <= u.x[1] && p[2] >= u.z[0] && p[2] <= u.z[1]);
