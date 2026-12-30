// The people in the street: a generated pool of plain townsfolk for backgrounds, drawn by the same rig and the same painters as the cast.
// Nobody here is a character. charparts.ts puts them under the cast's rows, so a row with the same id in src/cast/cast.ts replaces one.
import type {HairStyle, Look, Outfit, Shape} from './types';

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const SKIN = ['#f2d6bd', '#e8bf98', '#d8a878', '#c9946a', '#a8744c', '#7e5236'];
const HAIR = ['#1e1612', '#2a1f1a', '#3a2430', '#5a3420', '#7a4a28', '#a8743a'], GREY = ['#c9c2bc', '#a8a29e', '#e2ddd6'];
const CLOTH = ['#b8553f', '#d08a3c', '#c9a23a', '#6f8f4a', '#3f7f72', '#3f6f96', '#5a5f92', '#86567c', '#a86a52', '#7c8288', '#4f7a56', '#b06a7c', '#8a6a48', '#5a86a0'];
const SOFT = ['#f4ead6', '#e8dcc0', '#dfe6e4', '#f0e2d0'], PANTS = ['#34466e', '#3a3a48', '#5a4636', '#465240', '#54505e'], SHOE = ['#3a2620', '#2a1d1a', '#5a3a24', '#33333c'];
const HATS = ['cap', 'boater', 'fedora', 'cloche'];
/** what each one is, so that any ten in a row already differ: k = child, o = old, m = man, w = woman */
const KINDS = 'wmkwomwmkmwowmkmwowmkwmmokwm';
export const FOLK_N = KINDS.length;
const cap = (a: string[], n: number) => a[Math.floor(hash(n) * a.length) % a.length];

function person(i: number): [Look, Shape] {
  const k = KINDS[i], h = (n: number) => hash(i * 17.3 + n), man = k === 'm' || (k === 'o' && h(1) > 0.5), child = k === 'k', old = k === 'o';
  const outfit: Outfit = child ? 'kid' : man ? (['suit', 'vest', 'overalls', 'vest'] as Outfit[])[i % 4] : h(2) > 0.3 ? 'dress' : 'vest';
  const hairStyle: HairStyle = child ? (h(3) > 0.45 ? 'kid' : 'bob') : man ? (h(3) > 0.6 ? 'slick' : 'part') : (['bob', 'wave', 'bun', 'part'] as HairStyle[])[Math.floor(h(3) * 4)];
  const hat = !child && h(4) < (old ? 0.6 : 0.45) ? (man ? HATS[Math.floor(h(5) * 3)] : h(5) > 0.5 ? 'cloche' : 'boater') : child && h(4) < 0.35 ? 'cap' : undefined;
  const main = CLOTH[(i * 5 + 2) % CLOTH.length], second = outfit === 'overalls' || child ? CLOTH[(i * 3 + 7) % CLOTH.length] : cap(SOFT, i + 0.4);
  return [{skin: SKIN[(i * 7 + 1) % SKIN.length], hair: old ? GREY[i % 3] : HAIR[(i * 5) % HAIR.length], hairStyle, outfit, main: outfit === 'overalls' ? cap(SOFT, i) : main, second,
    accent: CLOTH[(i * 9 + 4) % CLOTH.length], pants: PANTS[i % PANTS.length], shoe: SHOE[i % SHOE.length], ...(hat ? {hat, hatCol: CLOTH[(i * 11 + 6) % CLOTH.length], hatBand: cap(SOFT, i + 0.7)} : {}),
    ...(old && h(6) > 0.35 || h(6) > 0.86 ? {glasses: true} : {}), ...(man && h(7) > 0.6 ? {mustache: true} : {}), ...(outfit === 'dress' && h(8) > 0.6 ? {dots: cap(SOFT, i + 0.2)} : {}),
    ...(outfit === 'suit' && h(8) > 0.6 ? {apron: true} : {}), wide: child ? 1 : +(0.94 + 0.26 * h(9) * h(10)).toFixed(3), scale: +(child ? 0.62 + 0.16 * h(11) : (old ? 0.9 : 0.95) + 0.1 * h(11)).toFixed(3), ...(child ? {headK: 1.1} : {})},
  {w: +(0.96 + 0.09 * h(12)).toFixed(3), h: +(0.95 + 0.06 * h(13)).toFixed(3), jaw: +(-0.06 + 0.17 * h(14)).toFixed(3), sq: +(2.02 + 0.36 * h(15)).toFixed(3), sk: +(-0.03 + 0.06 * h(16)).toFixed(3), lean: +(-0.016 + 0.032 * h(17)).toFixed(3), tilt: +(-0.1 + 0.2 * h(18)).toFixed(3)}];
}
const ALL = Array.from({length: FOLK_N}, (_, i) => person(i));
export const FOLK: string[] = ALL.map((_, i) => 'folk' + i);
export const FOLK_LOOKS: Record<string, Look> = Object.fromEntries(ALL.map((p, i) => [FOLK[i], p[0]]));
export const FOLK_SHAPES: Record<string, Shape> = Object.fromEntries(ALL.map((p, i) => [FOLK[i], p[1]]));
