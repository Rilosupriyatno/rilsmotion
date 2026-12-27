// THE PROJECT'S CAST. The engine knows no character: everything about who appears is in this file (alias @cast).
// To make your own: replace the entries below. Guide: skill/rilsmotion/references/new-hero.md. Ids: lower case letters and digits only
// (the face light reads them out of texture keys). Every id needs a LOOKS row and a SHAPES row.
import type {ExtraPaint, HatSize, Look, PaintKit, Shape} from '../engine/chars/types';

/** the demo cast: Nara (a town courier) and Tomo (a gardener), plus three townspeople for backgrounds */
export type Who = 'nara' | 'tomo' | 'towna' | 'townb' | 'townc';
/** the project's hero: the STYLE lock fingerprints this character's rows once you approve them */
export const HERO: Who = 'nara';
/** who fills the background of a kit scene (kotaExtras), in order. Never list somebody the act itself uses */
export const EXTRAS: Who[] = ['towna', 'townb', 'townc'];

export const LOOKS: Record<Who, Look> = {
  nara: {skin: '#e8bf98', hair: '#3a2430', hairStyle: 'bob', hat: 'courier', hatCol: '#1f8a86', hatBand: '#f4e6c8', outfit: 'vest', main: '#1f8a86', second: '#f4e6c8', accent: '#f08a3c', pants: '#34466e', shoe: '#6a3a24'},
  tomo: {skin: '#d8a878', hair: '#c9c2bc', hairStyle: 'part', hat: 'boater', hatCol: '#e8c878', hatBand: '#4a7a3a', outfit: 'overalls', main: '#e8dcc0', second: '#5a8a4a', accent: '#f2b234', mustache: true, wide: 1.16, shoe: '#4a3020'},
  towna: {skin: '#f2d6bd', hair: '#6a3a22', hairStyle: 'bun', outfit: 'dress', main: '#c8785a', second: '#f4ead6', accent: '#7a3b22', scale: 0.97, shoe: '#3a2620'},
  townb: {skin: '#c9946a', hair: '#1e1612', hairStyle: 'part', outfit: 'suit', main: '#5a6a8a', second: '#f4ead6', accent: '#d8a23c', pants: '#3a3a48', shoe: '#2a1d1a'},
  townc: {skin: '#f0cfae', hair: '#2a1f1a', hairStyle: 'kid', outfit: 'kid', main: '#f2b234', second: '#3f7a8a', accent: '#f4ead6', scale: 0.66, headK: 1.1, shoe: '#3a2620'},
};
export const SHAPES: Record<Who, Shape> = {
  nara: {w: 1.0, h: 0.99, jaw: -0.05, sq: 2.1, sk: 0.03, lean: -0.014, tilt: -0.1},   // round egg, cap a little askew
  tomo: {w: 1.05, h: 0.96, jaw: 0.12, sq: 2.35, sk: -0.02, lean: 0.016, tilt: 0.08},  // wide, solid
  towna: {w: 1.0, h: 0.98, jaw: -0.03, sq: 2.05, sk: 0.02, lean: 0.01, tilt: 0},
  townb: {w: 0.99, h: 1.0, jaw: 0.02, sq: 2.3, sk: -0.02, lean: -0.01, tilt: 0},
  townc: {w: 1.02, h: 0.98, jaw: 0.02, sq: 2.1, sk: 0, lean: 0, tilt: 0},
};

/** sizes of hats the engine does not have (built-in kinds: engine/chars/types.ts BuiltinHat). `courier` is painted below */
export const HATS: Record<string, HatSize> = {
  courier: {top: 0.35, w: 1.22, brim: {y: 0.4, R: 1.1}},
};

/** narration names -> cast id (lower case); the ACTION gate uses them to know who a narrated verb belongs to */
export const NAMES: [string, Who][] = [['nara', 'nara'], ['tomo', 'tomo']];

/** YOUR OWN PAINTERS. Runs after the engine painted a part, once per part; return null to leave it alone.
 *  key: 'hat:<who>:<view>', 'head:<who>:<view>', 'body:<who>:<view>', 'acc2:<who>' (view = front | side | back).
 *  Frame: metres, y DOWN; hat / head / acc2 origin = head centre, body origin = hips. `H` = the engine's ink helpers. */
export function paintExtra(key: string, H: PaintKit): ExtraPaint | null {
  const m = /^(hat|head|body|acc2):([a-z0-9]+)(?::(front|side|back))?/.exec(key); if (!m) return null;
  const [, part, who, view = 'front'] = m;
  if (part === 'hat' && H.look(who).hat === 'courier') return courierCap(view, H, H.look(who));
  if (part === 'body' && who === 'nara') return satchel(view, H);
  return null;
}
type G = CanvasRenderingContext2D;
/** a soft round cap with a folded band, a short peak and a paper-plane badge */
function courierCap(view: string, H: PaintKit, L: Look): ExtraPaint {
  const {RX: rx, RY: ry} = H, by = -ry * 0.5, col = L.hatCol!, band = L.hatBand!, tilt = view === 'side' ? 0.05 : view === 'back' ? 0.1 : -0.1;
  return {up: 0.05, draw: (g: G) => {
    g.translate(0, by); g.rotate(tilt); g.translate(0, -by);
    const dome = () => { g.moveTo(-rx * 1.02, by); g.bezierCurveTo(-rx * 1.24, by - 0.17, -rx * 0.62, by - 0.235, rx * 0.08, by - 0.225); g.bezierCurveTo(rx * 0.86, by - 0.215, rx * 1.2, by - 0.12, rx * 1.02, by); g.quadraticCurveTo(0, by - 0.05, -rx * 1.02, by); g.closePath(); };
    H.inkUnder(g, dome); g.beginPath(); dome(); g.fillStyle = col; g.fill(); H.cel(g, dome, 0.04, 0.02, '#c8bccf'); g.beginPath(); dome(); H.inkS(g);
    const strip = () => { g.moveTo(-rx * 1.04, by - 0.03); g.quadraticCurveTo(0, by - 0.085, rx * 1.04, by - 0.03); g.lineTo(rx * 1.0, by + 0.03); g.quadraticCurveTo(0, by - 0.025, -rx * 1.0, by + 0.03); g.closePath(); };
    g.beginPath(); strip(); H.fillInk(g, band, 0.009);
    if (view !== 'back') {   // the peak, toward the face
      const s = view === 'side' ? 1 : 0;
      g.beginPath(); g.moveTo(s ? rx * 0.35 : -rx * 0.62, by + (s ? 0.0 : 0.005)); g.quadraticCurveTo(s ? rx * 1.1 : 0, by - (s ? 0.03 : 0.04), s ? rx * 1.42 : rx * 0.62, by + (s ? 0.045 : 0.005));
      g.quadraticCurveTo(s ? rx * 1.0 : 0, by + (s ? 0.055 : 0.075), s ? rx * 0.35 : -rx * 0.62, by + (s ? 0.03 : 0.005)); g.closePath(); H.fillInk(g, col, 0.01);
      const bx = s ? rx * 0.2 : rx * 0.05, y = by - 0.135;   // badge
      H.poly(g, [[bx - 0.05, y + 0.005], [bx + 0.055, y - 0.04], [bx + 0.02, y + 0.04], [bx + 0.0, y + 0.012]]); H.fillInk(g, band, 0.006);
    }
  }};
}
/** the courier's bag: a strap across the chest and a flap at the hip */
function satchel(view: string, H: PaintKit): ExtraPaint {
  const f = view === 'back' ? -1 : 1, side = view === 'side';
  return {side: 0.08, draw: (g: G) => {
    const strap = () => { g.beginPath(); g.moveTo(side ? -0.02 : -0.1 * f, -0.44); g.quadraticCurveTo(side ? 0.02 : 0.03 * f, -0.28, side ? -0.04 : 0.15 * f, -0.08); };
    strap(); g.lineWidth = 0.044; g.strokeStyle = H.INK; g.stroke(); strap(); g.lineWidth = 0.029; g.strokeStyle = '#a8683a'; g.stroke();
    const x = side ? -0.05 : 0.16 * f, w = 0.085, y0 = -0.1, y1 = 0.045;
    H.poly(g, [[x - w, y0], [x + w, y0], [x + w * 0.94, y1], [x - w * 0.94, y1]]); H.fillInk(g, '#a8683a', 0.01);
    H.poly(g, [[x - w * 1.05, y0 - 0.006], [x + w * 1.05, y0 - 0.006], [x + w * 0.8, y0 + 0.07], [x, y0 + 0.088], [x - w * 0.8, y0 + 0.07]]); H.fillInk(g, '#c98a4c', 0.008);
    g.beginPath(); g.arc(x, y0 + 0.07, 0.011, 0, 7); H.fillInk(g, '#f2c234', 0.005);
  }};
}
