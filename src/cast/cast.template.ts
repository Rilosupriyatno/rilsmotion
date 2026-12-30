// THE PROJECT'S CAST (starter: one plain placeholder). The engine knows no character: everything about who appears is here (alias @cast).
// Guide: skill/rilsmotion/references/new-hero.md. Ids: lower case letters and digits. Every id needs a LOOKS row and a SHAPES row.
import type {ExtraPaint, HatSize, Look, PaintKit, Shape} from '../engine/chars/types';

export type Who = 'hero';
/** your hero's id: the STYLE lock fingerprints this character's rows once you approve them */
export const HERO: Who = 'hero';
/** background people for kit scenes (kotaExtras), in order; leave out anybody the act itself uses */
export const EXTRAS: Who[] = [];

export const LOOKS: Record<Who, Look> = {
  hero: {skin: '#e8c4a0', hair: '#4a3a34', hairStyle: 'part', outfit: 'vest', main: '#8a93a0', second: '#e8e8e4', accent: '#c0c4cc', pants: '#5a606c', shoe: '#3a3a40'},
};
export const SHAPES: Record<Who, Shape> = {
  hero: {w: 1.0, h: 0.98, jaw: 0, sq: 2.2, sk: 0, lean: 0, tilt: 0},
};
/** one of the cast looking different (hat askew, wet, pyjamas): still the same person for the camera and the gates. Row: herowet: {of: 'hero', look: {main: '#4a5560'}, shape: {tilt: 0.3}}.
 *  Then `type Person = 'hero'; export type Who = Person | 'herowet';` and LOOKS / SHAPES are Record<Person, ...> (new-hero.md, section 4) */
export const COSTUMES = {};
/** sizes of your own hats (built-in kinds need nothing: engine/chars/types.ts BuiltinHat) */
export const HATS: Record<string, HatSize> = {};
/** narration names (lower case) -> cast id, for the ACTION gate */
export const NAMES: [string, Who][] = [];
/** your own painters, drawn over a finished part (hat, head, body, acc2). See the guide */
export function paintExtra(_key: string, _H: PaintKit): ExtraPaint | null { return null; }
