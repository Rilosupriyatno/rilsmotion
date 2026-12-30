// LAB motion: the blows an act really shows. Moves note their blows when they are made (moves.ts); here the ones nobody plays are left out and what each fist lands on is found out.
// Pure functions: the act's staging and its solids are handed in, so the sounds (tools/power_cues.ts), the gates and the effects all get the same list.
import {same} from '../../chars/costume';
import type {PersonP} from '../../chars/rig';
import type {Blow, LabPerson} from './clips';
import {labOn} from './flag';
import {madeBlows} from './moves';

type Box = readonly [number, number, number, number, number, number, ...unknown[]];
export type Landed = Blow & {against: 'air' | 'body' | 'solid'};
const NEAR = 0.16, REACH = 0.45;   // metres: fist to wall, fist to the middle of a body
/** people: who is on stage in a story frame; solids: what is solid in it */
export function blowsIn(people: (f: number) => PersonP[], solids: (f: number) => readonly Box[], total: number, made: Blow[] = madeBlows()): Landed[] {
  if (!labOn()) return [];
  const out: Landed[] = [];
  for (const b of made) { const f = Math.round(b.f); if (f < 0 || f >= total) continue;
    const P = people(f), me = P.find((p) => same(p.who, b.who)) as LabPerson | undefined; if (!me?.lab || Math.hypot(me.p[0] - b.pos[0], me.p[2] - b.pos[2]) > 0.2) continue;   // the clip is not what plays here
    const at = b.at, gap = (s: Box) => Math.hypot(Math.max(s[0] - at[0], 0, at[0] - s[1]), Math.max(s[2] - at[1], 0, at[1] - s[3]), Math.max(s[4] - at[2], 0, at[2] - s[5]));
    const against = b.taken ? 'body' : b.against ?? (solids(f).some((s) => gap(s) < NEAR) ? 'solid' : P.some((p) => p !== me && !p.extra && Math.hypot(p.p[0] - at[0], p.p[2] - at[2]) < REACH) ? 'body' : b.stops ? 'solid' : 'air');
    out.push({...b, against}); }
  // given and taken are one blow: the one who takes it knows that it landed
  return out.sort((a, b) => a.f - b.f).filter((b, i, L) => { const o = L.find((c, j) => j !== i && c.taken && !b.taken && Math.abs(c.f - b.f) <= 5); if (!o) return true; if (b.sound !== false) o.force = Math.max(o.force, b.force); o.f = Math.min(o.f, b.f); if (b.sound === false) o.sound = false; return false; });
}
