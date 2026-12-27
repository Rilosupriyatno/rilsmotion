// Types shared by the engine and the project's cast module (src/cast/cast.ts). Types only: no cast, no runtime code.
export type View = 'front' | 'side' | 'back';
export type HairStyle = 'part' | 'bob' | 'bun' | 'slick' | 'kid' | 'wave';
/** hats the engine can paint (hatTex in charparts.ts) */
export type BuiltinHat = 'fedora' | 'cloche' | 'cap' | 'boater' | 'laurel' | 'helmet' | 'diadem' | 'crown' | 'wingcap' | 'feather' | 'toque' | 'santa';
/** any other name = your own hat: size it in cast HATS and paint it in cast paintExtra() */
export type HatKind = BuiltinHat | (string & {});
export type Outfit = 'suit' | 'vest' | 'overalls' | 'dress' | 'kid' | 'toga';
export type Look = {
  skin: string; hair: string; hairStyle: HairStyle; hat?: HatKind; hatCol?: string; hatBand?: string; plume?: string;
  outfit: Outfit; main: string; second: string; accent: string; pants?: string; apron?: boolean; dots?: string; lace?: boolean;
  glasses?: boolean; monocle?: boolean; monocleBoth?: boolean; mustache?: boolean; mustacheK?: number; beard?: boolean; bigArms?: boolean; scale?: number; headK?: number; wide?: number; shoe?: string;
};
/** SHAPE language per character. head: w/h = width/height factor, jaw = widening toward the chin (+) or egg-narrowing (-),
 *  sq = superellipse exponent (2 = ellipse, > 2 = squarer jaw), sk = shear (the head leans, asymmetry).
 *  body: lean = top shift (front view). hat: tilt (rad, front view; + = clockwise on screen). */
export type Shape = {w: number; h: number; jaw: number; sq: number; sk: number; lean: number; tilt: number};
/** a hat's size in head units: top = metres above the head centre, w = half width / head radius (framing);
 *  brim = where its shadow falls on the face in the full look (y = brim height / head radius, R = brim half width / head radius) */
export type HatSize = {top: number; w: number; brim?: {y: number; R: number}};

type G = CanvasRenderingContext2D;
type Pt = [number, number];
/** drawing helpers handed to the cast's own painters */
export type PaintKit = {INK: string; RX: number; RY: number; FACE: string;
  inkS: (g: G, w?: number, col?: string) => void; fillInk: (g: G, col: string, w?: number) => void;
  inkUnder: (g: G, path: () => void) => void; cel: (g: G, path: () => void, dx: number, dy: number, col?: string) => void;
  poly: (g: G, pts: Pt[]) => void; sack: (who: string, view: string) => Pt[]; look: (who: string) => Look};
/** an extra layer painted over a part; up / down / side = extra canvas (m) so nothing is clipped */
export type ExtraPaint = {up?: number; down?: number; side?: number; draw: (g: G) => void};
