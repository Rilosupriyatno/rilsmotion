// ASSET LIBRARY, the base: a set piece is a function build(b, options) that puts solids into a Build; every solid with the same material ends up in one
// mesh, so a street of twenty houses is a handful of draw calls. asset(build) turns the function into a React component with p, ry, s and the options.
// All materials are the look's toon materials (vertex colours), so light, night mood, fog, ink and shadows treat a piece like the rest of the set.
// Lengths in metres; origin = middle of the front edge or of the foot, on the ground; the front looks at +z. Guide: ../README.md, "Assets".
import React from 'react';
import * as THREE from 'three';
import {lookColor, lookToon} from '../../look/look';
import type {V3} from '../../core/clock';

export const INK = '#241726';
/** the display font of the engine (loaded before the first frame) */
const FONT = '"Archivo Black", Impact, sans-serif';
export const rng = (seed: number) => { let s = (Math.abs(Math.round(seed * 7919)) % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const pick = <T,>(r: () => number, a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
export const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
export const mixCol = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// ---------- shapes (unit size, centred, unless it says otherwise) ----------
const extrude = (pts: [number, number][], depth = 1) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach((q) => s.lineTo(...q)); s.closePath(); return new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false}).translate(0, 0, -depth / 2); };
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), pole: new THREE.CylinderGeometry(0.5, 0.5, 1, 8), taper: new THREE.CylinderGeometry(0.32, 0.5, 1, 12), pot: new THREE.CylinderGeometry(0.5, 0.36, 1, 14),
  cone: new THREE.ConeGeometry(0.5, 1, 14), pyramid: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), sph: new THREE.SphereGeometry(0.5, 14, 10), lowSph: new THREE.SphereGeometry(0.5, 9, 6),
  leaf: new THREE.IcosahedronGeometry(0.5, 1), quad: new THREE.PlaneGeometry(1, 1), disc: new THREE.CircleGeometry(0.5, 20), dome: new THREE.SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  torus: new THREE.TorusGeometry(0.5, 0.06, 8, 22), obelisk: new THREE.CylinderGeometry(0.4, 0.7, 1, 4).rotateY(Math.PI / 4),
  /** a gable: triangle in xy (base 1 wide at y 0, tip at y 1), 1 deep in z */
  gable: extrude([[-0.5, 0], [0.5, 0], [0, 1]]),
  /** right-angled triangle: 1 wide at y 0, 1 high along x = 0 */
  sail: extrude([[0, 0], [1, 0], [0, 1]]),
};

// ---------- materials, one per bucket ----------
const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, rep = false) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** surface patterns, near-white so the vertex colour gives the hue; `m` = metres one tile covers */
const PATTERN: Record<string, {m: number; draw: (g: CanvasRenderingContext2D) => void}> = {
  tiles: {m: 1.2, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const k = (x * 7 + y * 5) % 4; g.fillStyle = `rgba(36,23,38,${0.03 + k * 0.035})`; g.fillRect(x * 32 + (y % 2) * 16, y * 32, 31, 32); }
    g.fillStyle = 'rgba(36,23,38,.3)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 32 + 28, 256, 4); } },
  brick: {m: 1.3, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const k = (x * 5 + y * 3 + 20) % 4; g.fillStyle = `rgba(60,20,20,${0.12 + k * 0.05})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } } },
  plaster: {m: 3, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); const r = rng(4); for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(60,40,50,${0.02 + r() * 0.035})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 26, 5 + r() * 12, r() * 3, 0, 7); g.fill(); } } },
  planks: {m: 1.2, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(36,23,38,${0.04 + (x * 3) % 4 * 0.04})`; g.fillRect(x * 32, 0, 30, 256); g.fillStyle = 'rgba(36,23,38,.4)'; g.fillRect(x * 32 + 30, 0, 2, 256); } } },
  damask: {m: 1.5, draw: (g) => { g.fillStyle = '#d2d2d6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { const cx = x * 64 + (y % 2) * 32, cy = 32 + y * 64; g.beginPath(); g.ellipse(cx, cy, 11, 20, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy, 20, 8, 0, 0, 7); g.fill(); } } },
  wallTile: {m: 1.0, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(36,23,38,.24)'; for (let y = 0; y < 8; y++) { g.fillRect(0, y * 32, 256, 2); for (let x = 0; x < 4; x++) g.fillRect(x * 64 + (y % 2) * 32, y * 32, 2, 32); } } },
  grass: {m: 5, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); const r = rng(8); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(20,60,20,${0.05 + r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 3, 8); } } },
  paving: {m: 2.4, draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); const r = rng(3); for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { g.fillStyle = `rgba(60,44,40,${r() * 0.12})`; g.fillRect(x * 64 + (y % 2) * 32, y * 64, 62, 62); } g.fillStyle = 'rgba(50,34,30,.34)'; for (let y = 0; y < 4; y++) { g.fillRect(0, y * 64 + 61, 256, 3); for (let x = 0; x < 4; x++) g.fillRect(x * 64 + (y % 2) * 32 + 61, y * 64, 3, 64); } } },
};
const signTex = (text: string, bg: string, fg: string, W: number, H: number) => canvas(W, H, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, W, H); const m = Math.min(W, H); g.lineWidth = m * 0.05; g.strokeStyle = fg; g.strokeRect(m * 0.09, m * 0.09, W - m * 0.18, H - m * 0.18);
  const L = text.split('\n'); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = Math.round(H * 0.62 / L.length);
  const font = () => { g.font = `900 ${fs}px ${FONT}`; }; font(); while (fs > 8 && Math.max(...L.map((l) => g.measureText(l).width)) > W * 0.82) { fs -= 2; font(); }
  L.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * fs * 1.12 + fs * 0.04)); });
/** pictures for frames: simple shapes, no real person or place */
const ART: ((g: CanvasRenderingContext2D) => void)[] = [
  (g) => { g.fillStyle = '#f2c878'; g.fillRect(0, 0, 200, 240); g.fillStyle = '#e8703a'; g.beginPath(); g.arc(120, 90, 34, 0, 7); g.fill(); g.fillStyle = '#2f6f73'; g.beginPath(); g.moveTo(0, 240); g.lineTo(0, 170); g.lineTo(70, 100); g.lineTo(130, 170); g.lineTo(170, 130); g.lineTo(200, 165); g.lineTo(200, 240); g.fill(); },
  (g) => { g.fillStyle = '#2b3a34'; g.fillRect(0, 0, 200, 240); g.fillStyle = '#5a2f4a'; g.beginPath(); g.ellipse(100, 235, 74, 90, 0, 0, 7); g.fill(); g.fillStyle = '#fdf9f6'; g.beginPath(); g.ellipse(100, 98, 40, 46, 0, 0, 7); g.fill(); g.fillStyle = '#6a4a3a'; g.beginPath(); g.ellipse(100, 76, 44, 30, 0, Math.PI, 0); g.fill(); g.fillStyle = INK; for (const x of [87, 113]) { g.beginPath(); g.arc(x, 100, 4, 0, 7); g.fill(); } },
  (g) => { g.fillStyle = '#8cc4e8'; g.fillRect(0, 0, 200, 240); g.fillStyle = '#2f7a9a'; g.fillRect(0, 150, 200, 90); g.fillStyle = '#c8352c'; g.beginPath(); g.moveTo(50, 160); g.lineTo(150, 160); g.lineTo(130, 188); g.lineTo(68, 188); g.fill(); g.fillStyle = '#f4ead6'; g.beginPath(); g.moveTo(100, 50); g.lineTo(100, 152); g.lineTo(152, 152); g.fill(); },
];
const MATS = new Map<string, THREE.Material>();
/** 'col' matte, 'gloss' enamel and metal, 'glow' lit by itself (lamps, night windows), 'glass', 'cloud' (no fog), 'pat:<pattern>', 'sign:...', 'art:<n>'.
 *  haze = false: the fog leaves it alone (what stands outside the window of a lamp-lit room while the scene has day fog) */
export function materialOf(k: string, haze = true): THREE.Material {
  const key = haze ? k : k + '|clear'; let m = MATS.get(key); if (m) return m;
  const [kind, ...rest] = k.split(':');
  if (kind === 'pat') m = lookToon({map: canvas(256, 256, PATTERN[rest[0]].draw, true), vertexColors: true});
  else if (kind === 'sign') { const [w, h, bg, fg, ...t] = rest; m = lookToon({map: signTex(t.join(':'), bg, fg, +w, +h)}); }
  else if (kind === 'art') m = lookToon({map: canvas(200, 240, ART[+rest[0] % ART.length])});
  else if (kind === 'glow') m = new THREE.MeshBasicMaterial({vertexColors: true});
  else if (kind === 'glass') m = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide});
  else if (kind === 'cloud') m = lookToon({vertexColors: true, fog: false} as THREE.MeshToonMaterialParameters);
  else m = lookToon({vertexColors: true}, kind === 'gloss' ? 1.1 : 0);
  if (!haze) (m as THREE.MeshToonMaterial).fog = false; MATS.set(key, m); return m;
}

// ---------- the builder ----------
type Bucket = {pos: number[]; nor: number[]; uv: number[]; col: number[]; idx: number[]};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), COLS = new Map<string, THREE.Color>();
const colour = (c: string, raw: boolean) => { const k = c + raw; let x = COLS.get(k); if (!x) { x = raw ? new THREE.Color(c) : lookColor(c).clone(); COLS.set(k, x); } return x; };
export class Build {
  B: Record<string, Bucket> = {}; private base = new THREE.Matrix4();
  /** everything fn puts down stands at p, turned by ry, scaled by s, inside the current place */
  at(p: V3, ry: number, fn: () => void, s: number | V3 = 1) { const old = this.base; this.base = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s))); fn(); this.base = old; }
  /** one solid: bucket, shape, colour, centre, size, rotation. Pattern buckets get their texture in metres */
  geo(k: string, g: THREE.BufferGeometry, c: string, p: V3, s: V3 | number, r: V3 = [0, 0, 0]) {
    const b = (this.B[k] ??= {pos: [], nor: [], uv: [], col: [], idx: []}), S = Array.isArray(s) ? s : [s, s, s] as V3;
    _m.compose(_v.set(...p), _q.setFromEuler(_e.set(...r)), _w.set(...S)).premultiply(this.base); _n.getNormalMatrix(_m);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, o = b.pos.length / 3, C = colour(c, k === 'glow'), pat = k.startsWith('pat:') ? PATTERN[k.slice(4)].m : 0;
    for (let i = 0; i < P.count; i++) {
      if (pat) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), x = P.getX(i) * S[0], y = P.getY(i) * S[1], z = P.getZ(i) * S[2]; const [u, v] = ny > 0.7 ? [x + p[0], z + p[2]] : nx > 0.7 ? [z + p[2], y + p[1]] : [x + p[0], y + p[1]]; b.uv.push(u / pat, v / pat); }
      else b.uv.push(U.getX(i), U.getY(i));
      _v.fromBufferAttribute(P, i).applyMatrix4(_m); b.pos.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); b.nor.push(_v.x, _v.y, _v.z); b.col.push(C.r, C.g, C.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.idx.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) b.idx.push(o + i);
  }
  box(c: string, p: V3, s: V3, r?: V3, k = 'col') { this.geo(k, G.box, c, p, s, r); }
  cyl(c: string, p: V3, d: number, h: number, r?: V3, k = 'col') { this.geo(k, G.cyl, c, p, [d, h, d], r); }
  /** a straight bar from a to b, d thick */
  bar(c: string, a: V3, z: V3, d: number, k = 'col') { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...z).sub(A), L = D.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()));
    this.geo(k, G.pole, c, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (a[2] + z[2]) / 2], [d, L, d], [e.x, e.y, e.z]); }
  /** a board with text on its front face; p = its centre */
  sign(text: string, p: V3, w: number, h: number, o: {bg?: string; fg?: string; ry?: number; d?: number} = {}) { const {bg = '#2f6f73', fg = '#f4ead6', ry = 0, d = 0.05} = o, H = 128, W = Math.min(1024, Math.max(64, Math.round(H * w / h / 16) * 16));
    this.at(p, ry, () => { this.box(shade(bg, 0.7), [0, 0, 0], [w + 0.05, h + 0.05, d]); this.geo(`sign:${W}:${H}:${bg}:${fg}:${text}`, G.quad, '#ffffff', [0, 0, d / 2 + 0.006], [w, h, 1]); }); }
}

// ---------- components ----------
type Part = {k: string; g: THREE.BufferGeometry};
const CACHE = new Map<string, Part[]>();
const finish = (b: Build): Part[] => Object.entries(b.B).map(([k, x]) => { const g = new THREE.BufferGeometry(); const f = (n: string, a: number[], s: number) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), s));
  f('position', x.pos, 3); f('normal', x.nor, 3); f('uv', x.uv, 2); f('color', x.col, 3); g.setIndex(x.idx); g.computeBoundingSphere(); return {k, g}; });
const FLAT = /^(sign|art|glow|glass|cloud)/;
/** draws what `build` makes. id = one name per different result: it is built once and kept. cast = false: throws no shadow (far things, walls the sun has to pass); haze: see materialOf */
export const Merged: React.FC<{id: string; build: (b: Build) => void; cast?: boolean; receive?: boolean; haze?: boolean}> = ({id, build, cast = true, receive = true, haze}) => {
  if (typeof document === 'undefined') return null;
  let parts = CACHE.get(id); if (!parts) { const b = new Build(); build(b); parts = finish(b); CACHE.set(id, parts); }
  return <>{parts.map(({k, g}) => <mesh key={k} geometry={g} material={materialOf(k, haze)} castShadow={cast && !FLAT.test(k)} receiveShadow={receive && !/^(glow|glass|cloud)/.test(k)} dispose={null} />)}</>;
};
export type Place = {p?: V3; ry?: number; s?: number};
/** a component from a build function. Options must be plain data (they name the cached mesh); keep anything that changes per frame out of them.
 *  casts = false: a far piece, no shadow unless it is asked for (a low sun would lay a whole grove over the action) */
export const asset = <O extends object>(name: string, build: (b: Build, o: O) => void, casts = true): React.FC<Place & O & {cast?: boolean; haze?: boolean}> => ({p = [0, 0, 0], ry = 0, s = 1, cast = casts, haze, ...o}) =>
  <group position={p} rotation={[0, ry, 0]} scale={s}><Merged id={name + JSON.stringify(o)} build={(b) => build(b, o as unknown as O)} cast={cast} haze={haze} /></group>;
