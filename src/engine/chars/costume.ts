// Costumes: the same person looking different (a hat knocked askew, a wet coat, pyjamas). Rows in src/cast/cast.ts, guide: skill/rilsmotion/references/new-hero.md section 4:
//   export const COSTUMES = {narahat: {of: 'nara', shape: {tilt: 0.45}}, narawet: {of: 'nara', look: {main: '#14524f'}}};
// A costume is an id of its own for the staging and the painters, and the same person for everybody who asks who that is: the camera, the story gates, effects that follow him.
// Without COSTUMES in the cast nothing here does anything.
import * as CAST from '@cast/cast';
import type {ExtraPaint, Look, PaintKit, Shape} from './types';

type Row = {of: string; look?: Partial<Look>; shape?: Partial<Shape>};
export const COSTUMES: Record<string, Row> = (CAST as {COSTUMES?: Record<string, Row>}).COSTUMES ?? {};
const BASE = CAST as unknown as {LOOKS: Record<string, Look>; SHAPES: Record<string, Shape>};
for (const [id, c] of Object.entries(COSTUMES)) {
  if (/[^a-z0-9]/.test(id)) throw new Error(`cast.ts COSTUMES: '${id}': lower case letters and digits only (the face light reads the id)`);
  if (!BASE.LOOKS[c.of] || COSTUMES[c.of]) throw new Error(`cast.ts COSTUMES: '${id}' is of '${c.of}', and that is nobody with a row in LOOKS`);
}
const rows = <T,>(base: Record<string, T>, part: 'look' | 'shape'): Record<string, T> => Object.fromEntries(Object.entries(COSTUMES).map(([id, c]) => [id, {...base[c.of], ...(c[part] as Partial<T> | undefined)}]));
export const COSTUME_LOOKS = rows(BASE.LOOKS, 'look'), COSTUME_SHAPES = rows(BASE.SHAPES, 'shape');
/** the person behind an id: 'narawet' -> 'nara', everybody else himself */
export const personOf = (who: string): string => COSTUMES[who]?.of ?? who;
/** is that the same person, whatever they wear? */
export const same = (a: string, b: string) => a === b || personOf(a) === personOf(b);
/** the cast's painters: a costume is painted like its person (with the colours of the costume), unless paintExtra knows the costume itself */
export function paintCast(key: string, H: PaintKit): ExtraPaint | null {
  const own = CAST.paintExtra(key, H); if (own) return own; const m = /^([a-z0-9]+:)([a-z0-9]+)(.*)$/.exec(key), c = m && COSTUMES[m[2]]; if (!c) return null;
  const id = m![2], as = (w: string) => (w === c.of ? id : w); return CAST.paintExtra(m![1] + c.of + m![3], {...H, look: (w) => H.look(as(w)), sack: (w, v) => H.sack(as(w), v)});
}
