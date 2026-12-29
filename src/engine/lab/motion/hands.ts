// LAB motion: hands that are big enough to have fingers. The rig's own hand is a ball of 6 cm; a pair of them folded in front of the chest
// always looks the same. Each seal here is ONE drawing of both hands, 0.3 m across, with an outline of its own (spire, fan, cross, window,
// horns, slab, claws, ball), so it reads at a medium shot. Drawn like the big hands of the rig: face colour, ink line. Any cast.
import * as THREE from 'three';
import {FACE, INK, type PartTex} from '../../chars/charparts';

export type Seal = 'ball' | 'spire' | 'fan' | 'cross' | 'window' | 'horns' | 'slab' | 'claws';
export const SEALS: Seal[] = ['ball', 'spire', 'fan', 'cross', 'window', 'horns', 'slab', 'claws'];
type G = CanvasRenderingContext2D; type Pt = [number, number];
const LINE = 0.011, FOLD = 0.0065;
/** a finger: a thick stroke with an ink edge; drawn one after the other, so each keeps its line against the next */
const finger = (g: G, w0: number, ...p: Pt[]) => { const w = w0 + 0.007; for (const [lw, c] of [[w + 2 * LINE, INK], [w, FACE]] as [number, string][]) { g.beginPath(); g.moveTo(...p[0]); for (const q of p.slice(1)) g.lineTo(...q); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); } };
const palm = (g: G, x: number, y: number, rx: number, ry: number, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.lineWidth = 2 * LINE; g.strokeStyle = INK; g.stroke(); g.fillStyle = FACE; g.fill(); };
const fold = (g: G, a: Pt, b: Pt) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineWidth = FOLD; g.strokeStyle = INK; g.stroke(); };
const both = (draw: (s: 1 | -1) => void) => { draw(-1); draw(1); };
// y down, origin = where the two hands meet
const ART: Record<Seal | 'fist', (g: G) => void> = {
  ball: (g) => { both((s) => palm(g, 0.035 * s, 0.01, 0.07, 0.075, 0.25 * s)); for (let i = 0; i < 4; i++) finger(g, 0.03, [-0.055 + i * 0.037, -0.045 + 0.012 * (i % 2)], [-0.05 + i * 0.037, 0.02]); finger(g, 0.034, [-0.05, 0.062], [0.035, 0.055]); },
  spire: (g) => { both((s) => palm(g, 0.034 * s, 0.075, 0.056, 0.06)); both((s) => finger(g, 0.034, [0.021 * s, 0.05], [0.018 * s, -0.175])); for (let i = 0; i < 3; i++) finger(g, 0.028, [-0.052, 0.05 + i * 0.03], [0.05, 0.056 + i * 0.03]); },
  fan: (g) => { for (const a of [84, 60, 37, 13]) both((s) => { const r = a * Math.PI / 180 * s; finger(g, 0.032, [0.02 * s, 0.07], [Math.sin(r) * 0.185, 0.06 - Math.cos(r) * 0.215]); }); both((s) => palm(g, 0.036 * s, 0.075, 0.055, 0.052, -0.4 * s)); fold(g, [0, 0.03], [0, 0.12]); },
  cross: (g) => { palm(g, -0.13, 0.025, 0.05, 0.056); finger(g, 0.036, [-0.12, 0.0], [0.17, 0.0]); finger(g, 0.036, [-0.12, 0.042], [0.165, 0.042]); palm(g, 0.0, 0.13, 0.058, 0.048); finger(g, 0.036, [-0.021, 0.12], [-0.021, -0.175]); finger(g, 0.036, [0.021, 0.12], [0.021, -0.165]); finger(g, 0.03, [-0.035, 0.115], [0.03, 0.125]); },
  window: (g) => { both((s) => { palm(g, 0.145 * s, 0.075, 0.042, 0.05, 0.3 * s); finger(g, 0.036, [0.135 * s, 0.05], [0.085 * s, -0.08], [0.008 * s, -0.16]); finger(g, 0.036, [0.14 * s, 0.1], [0.012 * s, 0.105]); }); },
  horns: (g) => { both((s) => finger(g, 0.036, [0.09 * s, 0.05], [0.155 * s, -0.165])); both((s) => palm(g, 0.06 * s, 0.065, 0.075, 0.056)); for (let i = 0; i < 4; i++) finger(g, 0.032, [-0.057 + i * 0.038, 0.02], [-0.057 + i * 0.038, 0.07]); },
  slab: (g) => { palm(g, 0, 0.09, 0.066, 0.06); for (let i = 0; i < 4; i++) finger(g, 0.028, [-0.045 + i * 0.03, 0.06], [-0.045 + i * 0.03, 0.105]); finger(g, 0.062, [-0.17, -0.005], [0.165, -0.005]); fold(g, [0.0, -0.016], [0.17, -0.016]); fold(g, [0.0, 0.004], [0.17, 0.004]); finger(g, 0.03, [-0.1, -0.03], [-0.05, -0.085]); },
  claws: (g) => { for (const x of [0.15, 0.092, 0.034]) both((s) => finger(g, 0.034, [0.6 * x * s, -0.06], [x * 1.02 * s, 0.03], [x * 0.78 * s, 0.165 - x * 0.3])); both((s) => palm(g, 0.052 * s, -0.075, 0.072, 0.05, 0.2 * s)); fold(g, [0, -0.12], [0, -0.035]); },
  fist: (g) => { palm(g, 0, 0.012, 0.142, 0.115); for (let i = 0; i < 4; i++) finger(g, 0.062, [-0.102 + i * 0.068, -0.052 + 0.012 * Math.abs(i - 1.5)], [-0.099 + i * 0.066, 0.012]); finger(g, 0.054, [-0.125, 0.03], [-0.085, 0.082], [0.05, 0.075]); for (let i = 0; i < 4; i++) fold(g, [-0.122 + i * 0.068, -0.048], [-0.084 + i * 0.068, -0.05]); },
};
const done = new Map<string, PartTex>(), W = 0.44, PPM = 1100;
export function handArt(k: Seal | 'fist'): PartTex {
  const hit = done.get(k); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = c.height = W * PPM; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round'; g.translate(c.width / 2, c.height / 2); g.scale(PPM, PPM); ART[k](g);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const p = {key: `pair:${k}`, tex, w: W, h: W, ax: W / 2, ay: W / 2}; done.set(k, p); return p;
}
