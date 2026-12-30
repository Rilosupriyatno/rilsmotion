// ENGINE kit "kota" (part 2): small-town Indonesia for Shorts and episodes.
// Scenes (same world origin as kota.tsx: action zone x -5..5, z 4..9, camera at +z, ground y = 0):
//   pasar    - traditional market: tin-awning stalls (Ring), a fruit stall and a perfume kiosk in 3D
//   stasiun  - small station platform: yellow safety line, a bench, the canopy and a carriage behind (Ring)
//   kereta   - inside a carriage: one row of seats against the windows (nothing between camera and faces), landscape (Ring)
//   gang     - kampung street: asphalt lane, houses and a warung (Ring), an ojek motorbike
// Cats: <Cat> is one cat (walk / sit / flee / puff), and `cats` on KotaProps draws any number of them.
// Rule: 3D for what characters touch (stalls, kiosk, bench, seats, motorbike, cats); the rest is 2D.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import type {V3} from '../../core/clock';
import {Card, Ring} from '../layer2d/layer2d';
import * as P2 from '../layer2d/paint2d';
import * as PK from '../layer2d/paintKota';

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 14), sph = new THREE.SphereGeometry(0.5, 14, 10);
const cone = new THREE.ConeGeometry(0.5, 1, 4);

// seeded canvas textures for the grounds (no flat colour floors: they read as empty and wash out in daylight)
const tex = (w: number, h: number, rep: [number, number], draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
};
const rng = (seed: number) => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const paving = (base: string, alt: string, seed: number) => (g: CanvasRenderingContext2D) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -32 : 0; x < 512; x += 64) {
    g.fillStyle = r() > 0.6 ? alt : base; g.fillRect(x + 3, y + 3, 58, 58);
    if (r() > 0.85) { g.fillStyle = 'rgba(60,40,30,.12)'; g.beginPath(); g.ellipse(x + 20 + r() * 20, y + 20 + r() * 20, 10 + r() * 14, 6 + r() * 8, r(), 0, 7); g.fill(); }
  }
  g.strokeStyle = 'rgba(50,34,30,.35)'; g.lineWidth = 4;
  for (let y = 0; y <= 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -32 : 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); }
};
const asphaltTex = (seed: number) => (g: CanvasRenderingContext2D) => {
  const r = rng(seed); g.fillStyle = '#5e5c66'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.08)'; g.fillRect(r() * 512, r() * 512, 3, 3); }
  for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(40,36,44,.35)'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 50, 14 + r() * 20, r() * 3, 0, 7); g.fill(); }   // patches
  g.strokeStyle = 'rgba(30,26,34,.45)'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += r() * 30; g.lineTo(x, y); } g.stroke(); }   // cracks
};
const MAT = (() => {
  if (typeof document === 'undefined') return null as any;
  const t = (color: string, gloss = 0) => lookToon({color}, gloss);
  return {
    paveMarket: lookToon({map: tex(512, 512, [14, 9], paving('#c9a47a', '#b88f66', 3))}), paveWalk: lookToon({map: tex(512, 512, [24, 2], paving('#b8b0a0', '#a8a090', 5))}),
    asphaltT: lookToon({map: tex(512, 512, [8, 5], asphaltTex(7))}), platformT: lookToon({map: tex(512, 512, [16, 4], paving('#b8b2a4', '#aaa496', 9))}),
    curb: t('#d8d0c0'), gutter: t('#4a4650'), pole: t('#7a7a84'), wire: t('#241726'), fence: t('#e8e0cc'), fenceDark: t('#2f6f73'),
    flagR: t('#d8382c'), flagW: t('#f6f0e4'), pot: t('#b8602e'), leaf: t('#3f8a3a'), leafB: t('#5aa04a'), crate: t('#a87a48'), crateD: t('#7a5432'),
    sack: t('#d8c8a0'), chili: t('#d8382c'), carrot: t('#f08a2a'), cabbage: t('#8ac05a'), banana: t('#f2c84a'),
    carriage: t('#2f4a8a'), carriageB: t('#e8e0cc'), window: t('#cfe6f2', 1.2), canopy: t('#c8352c'), clockFace: t('#f6f0e4'), roofTile: t('#c8603a'), wallW: t('#f1e8d6'),
    asphalt: t('#6a6a72'), lane: t('#f4ead6'), platform: t('#c8c0b0'), yellow: t('#f2c040'), tile: t('#d8ccb4'),
    wood: t('#8a5a32'), woodDark: t('#5a3a22'), tin: t('#9aa4ae', 0.8), cloth: t('#c8352c'), clothB: t('#2f6f73'), white: t('#f4ead6'),
    melon: t('#3f8a3a'), melonIn: t('#e8403a'), orange: t('#f29a2a'), peel: t('#f2b234'), glass: t('#f2d880', 1.4), cap: t('#c8a040', 1.2),
    seat: t('#2f4a8a'), seatDark: t('#24386a'), metal: t('#8a8e98', 1.2), floor: t('#a8a49c'), red: t('#c8352c'), black: t('#26242c'), tire: t('#2a2a30'),
    eye: new THREE.MeshBasicMaterial({color: '#241726'}), nose: t('#e88a9a'),
  };
})();

// ---------- cats ----------
export type CatCol = 'oyen' | 'hitam' | 'putih' | 'belang' | 'abu' | 'calico';
const CAT_COL: Record<CatCol, [string, string]> = {   // [fur, second (belly / patches)]
  oyen: ['#f29a3a', '#f8dcb0'], hitam: ['#2e2a34', '#4a4452'], putih: ['#f4f0e8', '#e0d8cc'], belang: ['#9a8a7a', '#5a4a3e'], abu: ['#8a8e98', '#c8ccd4'], calico: ['#f4f0e8', '#e28a3a'],
};
const catMats = new Map<string, THREE.Material>();
const catMat = (c: string) => { let m = catMats.get(c); if (!m && typeof document !== 'undefined') { m = lookToon({color: c}); catMats.set(c, m); } return m!; };

export type CatP = {
  p: V3; ry?: number;            // feet on the ground at p; ry = facing (0 = toward +z, the camera)
  col?: CatCol; s?: number;      // size (1 = a house cat, ~0.3 m tall at the shoulder)
  pose?: 'walk' | 'sit' | 'flee' | 'puff';   // puff = back arched, fur up, tail like a bottle brush
  ph?: number;                   // walk cycle phase (advance it with distance walked)
  puff?: number;                 // 0..1 extra fur volume
  look?: number;                 // head turn in rad
};
export const Cat: React.FC<CatP> = ({p, ry = 0, col = 'oyen', s = 1, pose = 'walk', ph = 0, puff = 0, look = 0}) => {
  const [a, b] = CAT_COL[col], fur = catMat(a), sec = catMat(b);
  const sit = pose === 'sit', run = pose === 'flee', arch = pose === 'puff' ? 1 : 0;
  const k = s * (1 + 0.6 * puff + 0.25 * arch);
  const sw = sit ? 0 : Math.sin(ph) * (run ? 0.9 : 0.5), bob = sit ? 0 : Math.abs(Math.sin(ph)) * (run ? 0.03 : 0.012);
  const legs: [number, number, number][] = [[0.07, 0.1, 1], [-0.07, 0.1, -1], [0.07, -0.12, -1], [-0.07, -0.12, 1]];   // x, z, phase sign
  return (
    <group position={p} rotation={[0, ry, 0]} scale={k}>
      <group position={[0, bob, 0]}>
        {/* body: sits upright, walks level, arches in puff */}
        <mesh geometry={sph} material={fur} position={[0, sit ? 0.2 : 0.2 + arch * 0.06, sit ? -0.02 : 0]} rotation={[sit ? -1.0 : 0, 0, 0]} scale={[0.2, 0.18 + arch * 0.05, 0.36]} castShadow />
        <mesh geometry={sph} material={sec} position={[0, sit ? 0.18 : 0.15, sit ? 0.06 : 0.02]} rotation={[sit ? -1.0 : 0, 0, 0]} scale={[0.15, 0.1, 0.26]} />
        {/* head */}
        <group position={[0, sit ? 0.42 : 0.32, sit ? 0.08 : 0.2]} rotation={[0, look, 0]}>
          <mesh geometry={sph} material={fur} scale={[0.2, 0.17, 0.17]} castShadow />
          <mesh geometry={cone} material={fur} position={[0.06, 0.1, 0]} rotation={[0, Math.PI / 4, -0.2]} scale={[0.07, 0.09, 0.05]} />
          <mesh geometry={cone} material={fur} position={[-0.06, 0.1, 0]} rotation={[0, Math.PI / 4, 0.2]} scale={[0.07, 0.09, 0.05]} />
          <mesh geometry={sph} material={MAT.eye} position={[0.045, 0.015, 0.075]} scale={[0.028, run || arch ? 0.04 : 0.03, 0.02]} />
          <mesh geometry={sph} material={MAT.eye} position={[-0.045, 0.015, 0.075]} scale={[0.028, run || arch ? 0.04 : 0.03, 0.02]} />
          <mesh geometry={sph} material={MAT.nose} position={[0, -0.02, 0.085]} scale={[0.02, 0.014, 0.012]} />
        </group>
        {/* tail: up and curled when walking, wrapped when sitting, straight up and fat in puff */}
        <mesh geometry={cyl} material={fur} position={sit ? [0.1, 0.04, 0.05] : [0, 0.32 + arch * 0.08, -0.2]}
          rotation={sit ? [Math.PI / 2, 0, 1.2] : [-0.35 + arch * 0.35 + Math.sin(ph * 0.5) * 0.15, 0, Math.sin(ph * 0.5 + 1) * 0.2]}
          scale={[0.045 + arch * 0.06 + puff * 0.03, 0.28, 0.045 + arch * 0.06 + puff * 0.03]} />
        {/* legs */}
        {!sit && legs.map(([x, z, sg], i) => (
          <mesh key={i} geometry={cyl} material={i < 2 ? fur : sec} position={[x, 0.07, z + Math.sin(ph) * sg * 0.035 * (run ? 1.6 : 1)]} rotation={[sw * sg * 0.6, 0, 0]} scale={[0.045, 0.15 + arch * 0.06, 0.045]} />
        ))}
        {sit && [0.05, -0.05].map((x) => <mesh key={x} geometry={cyl} material={sec} position={[x, 0.08, 0.12]} scale={[0.04, 0.16, 0.04]} />)}
      </group>
    </group>
  );
};

/** n cats in a loose double file walking behind a leader (). `lead` = where the leader's feet are,
 *  `ry` = the leader's facing, `t` = walk phase (grows with distance), `gap` = spacing in metres. */
export function catTrail(lead: V3, ry: number, n: number, t: number, gap = 0.45, seed = 1): CatP[] {
  const cols: CatCol[] = ['oyen', 'hitam', 'putih', 'belang', 'abu', 'calico'];
  const back: V3 = [-Math.sin(ry), 0, -Math.cos(ry)], side: V3 = [Math.cos(ry), 0, -Math.sin(ry)];
  return Array.from({length: n}, (_, i) => {
    const row = Math.floor(i / 2) + 1, lr = i % 2 ? 1 : -1, j = ((i * 37 + seed * 11) % 10) / 10 - 0.5;
    const d = row * gap + j * 0.12, o = lr * (0.22 + j * 0.08);
    return {p: [lead[0] + back[0] * d + side[0] * o, 0, lead[2] + back[2] * d + side[2] * o] as V3, ry: ry + j * 0.2,
      col: cols[(i * 7 + seed) % cols.length], s: 0.85 + ((i * 13) % 5) * 0.06, pose: 'walk', ph: t * 9 + i * 1.3, look: Math.sin(t * 1.7 + i * 0.9) * 0.45};
  });
}

/** a sea of cats filling a rectangle (x0..x1, z0..z1), milling about (the market gag) */
export function catSea(n: number, x0: number, x1: number, z0: number, z1: number, f: number, seed = 1): CatP[] {
  const cols: CatCol[] = ['oyen', 'hitam', 'putih', 'belang', 'abu', 'calico'];
  return Array.from({length: n}, (_, i) => {
    const u = ((i * 0.618 + seed * 0.13) % 1), v = ((i * 0.381 + seed * 0.29) % 1), sitting = i % 3 === 0;
    return {p: [x0 + u * (x1 - x0) + (sitting ? 0 : Math.sin(f * 0.02 + i) * 0.15), 0, z0 + v * (z1 - z0)] as V3,
      ry: Math.sin(i * 2.3 + f * 0.01) * 1.4, col: cols[(i * 5 + seed) % cols.length], s: 0.8 + (i % 5) * 0.07,
      pose: sitting ? 'sit' : 'walk', ph: f * 0.15 + i};
  });
}

// ---------- props ----------
const FruitStall: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.wood} position={[0, 0.4, 0]} scale={[1.8, 0.8, 0.8]} castShadow />
    {[-0.6, 0, 0.6].map((x) => <mesh key={x} geometry={sph} material={MAT.melon} position={[x, 0.95, 0]} scale={[0.42, 0.34, 0.34]} castShadow />)}
    <mesh geometry={sph} material={MAT.melonIn} position={[0.3, 0.9, 0.32]} scale={[0.3, 0.2, 0.06]} />
    {[-0.85, 0.85].map((x) => <mesh key={x} geometry={cyl} material={MAT.woodDark} position={[x, 1.1, -0.35]} scale={[0.06, 2.2, 0.06]} />)}
    <mesh geometry={box} material={MAT.clothB} position={[0, 2.2, 0]} rotation={[0.25, 0, 0]} scale={[2.1, 0.06, 1.2]} castShadow />
  </group>
);
/** the perfume kiosk: counter with bottles, orange peels on the counter, the PARFUM board behind */
const Kiosk: React.FC<{p: V3; ry?: number; empty?: boolean; peels?: boolean}> = ({p, ry = 0, empty, peels = true}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.white} position={[0, 0.5, 0]} scale={[1.8, 1.0, 0.7]} castShadow />
    <mesh geometry={box} material={MAT.red} position={[0, 0.98, 0.0]} scale={[1.84, 0.06, 0.74]} />
    {!empty && Array.from({length: 7}, (_, i) => (
      <group key={i} position={[-0.72 + i * 0.24, 1.1, -0.18]}>
        <mesh geometry={cyl} material={MAT.glass} scale={[0.1, 0.18, 0.1]} />
        <mesh geometry={sph} material={MAT.cap} position={[0, 0.12, 0]} scale={0.07} />
      </group>
    ))}
    {peels && Array.from({length: 6}, (_, i) => <mesh key={'p' + i} geometry={sph} material={MAT.peel} position={[-0.7 + i * 0.28, 1.03, 0.16 + (i % 2) * 0.1]} rotation={[0, i, 0]} scale={[0.16, 0.05, 0.12]} />)}
    <Card p={[0, 1.0, -0.36]} h={1.3} draw={PK.kioskBoard(1)} />
    {[-0.9, 0.9].map((x) => <mesh key={x} geometry={cyl} material={MAT.woodDark} position={[x, 1.2, -0.35]} scale={[0.06, 2.4, 0.06]} />)}
    <mesh geometry={box} material={MAT.cloth} position={[0, 2.4, 0.05]} rotation={[0.3, 0, 0]} scale={[2.1, 0.06, 1.1]} castShadow />
  </group>
);
const Bench: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.wood} position={[0, 0.45, 0]} scale={[1.8, 0.08, 0.45]} castShadow />
    <mesh geometry={box} material={MAT.wood} position={[0, 0.8, -0.2]} scale={[1.8, 0.35, 0.06]} />
    {[-0.8, 0.8].map((x) => <mesh key={x} geometry={box} material={MAT.metal} position={[x, 0.22, 0]} scale={[0.06, 0.45, 0.4]} />)}
  </group>
);
/** the ojek: a step-through motorbike; `lean` tilts it, `wheel` spins the wheels (rad) */
export const Motor: React.FC<{p: V3; ry?: number; lean?: number; wheel?: number}> = ({p, ry = 0, lean = 0, wheel = 0}) => (
  <group position={p} rotation={[0, ry, lean]}>
    {[0.62, -0.58].map((z) => <mesh key={z} geometry={cyl} material={MAT.tire} position={[0, 0.3, z]} rotation={[wheel, 0, Math.PI / 2]} scale={[0.6, 0.12, 0.6]} castShadow />)}
    <mesh geometry={box} material={MAT.red} position={[0, 0.55, 0.05]} scale={[0.32, 0.3, 1.0]} castShadow />
    <mesh geometry={box} material={MAT.black} position={[0, 0.78, -0.25]} scale={[0.32, 0.12, 0.7]} />
    <mesh geometry={box} material={MAT.red} position={[0, 0.9, 0.55]} rotation={[-0.35, 0, 0]} scale={[0.34, 0.6, 0.14]} />
    <mesh geometry={cyl} material={MAT.metal} position={[0, 1.2, 0.62]} rotation={[0, 0, Math.PI / 2]} scale={[0.04, 0.7, 0.04]} />
  </group>
);
const SeatRow: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.seat} position={[0, 0.45, 0]} scale={[1.4, 0.16, 0.5]} castShadow />
    <mesh geometry={box} material={MAT.seatDark} position={[0, 0.85, -0.25]} scale={[1.4, 0.8, 0.12]} castShadow />
    <mesh geometry={box} material={MAT.metal} position={[0, 0.2, 0]} scale={[1.2, 0.4, 0.06]} />
  </group>
);

// ---------- dressing (3D where the camera gets close; cards behind) ----------
const Pole: React.FC<{p: V3; h?: number}> = ({p, h = 6}) => (
  <group position={p}>
    <mesh geometry={cyl} material={MAT.pole} position={[0, h / 2, 0]} scale={[0.14, h, 0.14]} castShadow />
    <mesh geometry={box} material={MAT.pole} position={[0, h - 0.4, 0]} scale={[1.2, 0.08, 0.08]} />
    {[-0.5, 0, 0.5].map((x) => <mesh key={x} geometry={cyl} material={MAT.white} position={[x, h - 0.3, 0]} scale={[0.06, 0.14, 0.06]} />)}
  </group>
);
/** a string of red-white pennants between two points (17 Agustus bunting, also the market's) */
const Pennants: React.FC<{a: V3; b: V3; n?: number; f: number}> = ({a, b, n = 14, f}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const t = (i + 0.5) / n, sag = Math.sin(t * Math.PI) * 0.5;
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag, z = a[2] + (b[2] - a[2]) * t;
      return <mesh key={i} geometry={cone} material={i % 2 ? MAT.flagW : MAT.flagR} position={[x, y - 0.14, z]} rotation={[Math.PI + Math.sin(f * 0.06 + i) * 0.12, Math.PI / 4, 0]} scale={[0.26, 0.3, 0.02]} />;
    })}
    <mesh geometry={cyl} material={MAT.wire} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.25, (a[2] + b[2]) / 2]} rotation={[0, 0, Math.PI / 2 + Math.atan2(b[1] - a[1], b[0] - a[0])]} scale={[0.015, Math.hypot(b[0] - a[0], b[1] - a[1]), 0.015]} />
  </group>
);
const Fence: React.FC<{p: V3; w: number; ry?: number}> = ({p, w, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.wallW} position={[0, 0.3, 0]} scale={[w, 0.6, 0.18]} castShadow receiveShadow />
    {Array.from({length: Math.round(w / 0.3)}, (_, i) => <mesh key={i} geometry={box} material={MAT.fenceDark} position={[-w / 2 + 0.15 + i * 0.3, 0.95, 0]} scale={[0.05, 0.7, 0.05]} />)}
    <mesh geometry={box} material={MAT.fenceDark} position={[0, 1.3, 0]} scale={[w, 0.06, 0.08]} />
  </group>
);
const PotPlant: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <mesh geometry={cyl} material={MAT.pot} position={[0, 0.18, 0]} scale={[0.32, 0.36, 0.32]} castShadow />
    <mesh geometry={sph} material={MAT.leaf} position={[0, 0.55, 0]} scale={[0.6, 0.55, 0.6]} castShadow />
    <mesh geometry={sph} material={MAT.leafB} position={[0.12, 0.72, 0.08]} scale={[0.36, 0.34, 0.36]} />
  </group>
);
const Crates: React.FC<{p: V3; ry?: number; goods?: 'chili' | 'carrot' | 'cabbage' | 'banana'}> = ({p, ry = 0, goods = 'carrot'}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[[0, 0], [0.62, 0], [0.3, 0.42]].map(([x, y], i) => (
      <group key={i} position={[x, y, 0]}>
        <mesh geometry={box} material={i % 2 ? MAT.crateD : MAT.crate} position={[0, 0.2, 0]} scale={[0.56, 0.4, 0.42]} castShadow receiveShadow />
        {Array.from({length: 6}, (_, j) => <mesh key={j} geometry={sph} material={MAT[goods]} position={[-0.18 + (j % 3) * 0.18, 0.42, -0.08 + Math.floor(j / 3) * 0.16]} scale={goods === 'cabbage' ? 0.2 : [0.12, 0.09, 0.2]} />)}
      </group>
    ))}
    <mesh geometry={sph} material={MAT.sack} position={[-0.55, 0.28, 0.1]} scale={[0.5, 0.56, 0.42]} castShadow />
  </group>
);
/** a red-white gateway arch with a name board: the town's landmark */
const Gapura: React.FC<{p: V3; ry?: number; name?: string}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[-2.2, 2.2].map((x) => <group key={x}>
      <mesh geometry={box} material={MAT.flagR} position={[x, 1.8, 0]} scale={[0.5, 3.6, 0.5]} castShadow />
      <mesh geometry={box} material={MAT.flagW} position={[x, 3.7, 0]} scale={[0.6, 0.25, 0.6]} castShadow />
      <mesh geometry={cone} material={MAT.flagR} position={[x, 4.15, 0]} scale={[0.5, 0.7, 0.5]} />
    </group>)}
    <mesh geometry={box} material={MAT.flagW} position={[0, 3.4, 0]} scale={[4.9, 0.6, 0.3]} castShadow />
    <mesh geometry={box} material={MAT.flagR} position={[0, 3.4, 0.16]} scale={[4.5, 0.4, 0.02]} />
  </group>
);
const Carriage: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <mesh geometry={box} material={MAT.carriage} position={[0, 1.5, 0]} scale={[14, 2.4, 2.6]} castShadow />
    <mesh geometry={box} material={MAT.carriageB} position={[0, 2.85, 0]} scale={[14, 0.3, 2.5]} />
    {Array.from({length: 10}, (_, i) => <mesh key={i} geometry={box} material={MAT.window} position={[-6.3 + i * 1.4, 1.85, 1.31]} scale={[1.0, 0.8, 0.02]} />)}
    <mesh geometry={box} material={MAT.flagR} position={[0, 0.85, 1.31]} scale={[14, 0.14, 0.02]} />
  </group>
);
const Canopy: React.FC<{z: number}> = ({z}) => (
  <group>
    {[-6, -2, 2, 6].map((x) => <mesh key={x} geometry={cyl} material={MAT.pole} position={[x, 1.8, z]} scale={[0.16, 3.6, 0.16]} castShadow />)}
    <mesh geometry={box} material={MAT.canopy} position={[0, 3.7, z + 0.4]} rotation={[0.12, 0, 0]} scale={[16, 0.14, 3.4]} castShadow />
    <group position={[-2, 3.1, z + 1.4]}>
      <mesh geometry={cyl} material={MAT.black} rotation={[Math.PI / 2, 0, 0]} scale={[0.62, 0.08, 0.62]} />
      <mesh geometry={cyl} material={MAT.clockFace} position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[0.52, 0.02, 0.52]} />
    </group>
  </group>
);

const D = typeof document === 'undefined' ? null as any : {
  pasar: PK.pasarRow(4), station: PK.stationHall(3), stationDusk: PK.stationHall(3, true), train: PK.trainWall(2), trainDusk: PK.trainWall(2, true),
  gang: PK.kampungStreet(5), gangDusk: PK.kampungStreet(5, true),
  shoppers: P2.crowd({seed: 41, n: 10, tunics: ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a', '#f4ead6', '#8a3a5a'], mood: 'calm'}),
  commuters: P2.crowd({seed: 9, n: 8, tunics: ['#3a5a9a', '#efe0c0', '#2f6f73', '#8a5a32'], mood: 'calm'}),
  pots: P2.potPlants(7, 5), palm: P2.palm(6), palmB: P2.palm(9), clutter: P2.clutter({seed: 12, n: 8}), clutterB: P2.clutter({seed: 19, n: 6}),
  shoppersB: P2.crowd({seed: 52, n: 8, tunics: ['#5aa05a', '#e2a640', '#c8352c', '#f4ead6'], mood: 'calm'}),
  kids: P2.crowd({seed: 17, n: 6, tunics: ['#e2a640', '#3a5a9a', '#c8352c', '#5aa05a'], mood: 'cheer'}),
  flags: P2.bunting({seed: 4, n: 16, cols: ['#d8382c', '#f6f0e4']}),
};
const ground = (mat: THREE.Material, w = 40, d = 26, z = 6) => <mesh geometry={box} material={mat} position={[0, -0.06, z]} scale={[w, 0.12, d]} receiveShadow />;

/** The painted crowd rows of the town scenes (n flat people each). One source of truth: the scene draws them from here and the CROWD gate reads it.
 *  Old look only: new work sets `crowd: 'rig'` on the kota props and stages kotaExtras instead. */
export type CrowdCard = {p: V3; h: number; draw: 'shoppers' | 'shoppersB' | 'commuters' | 'kids'; n: number; ry?: number; flip?: boolean; sway: number; seed?: number};
export const TOWN_CROWDS: Partial<Record<TownScene, CrowdCard[]>> = {
  pasar: [{p: [-6.2, 0, 3.2], h: 1.7, draw: 'shoppers', n: 10, ry: 0.4, sway: 0.6}, {p: [1.0, 0, -0.4], h: 1.65, draw: 'shoppersB', n: 8, sway: 0.5, seed: 2},
    {p: [6.6, 0, 0.2], h: 1.7, draw: 'shoppers', n: 10, flip: true, ry: -0.4, sway: 0.6, seed: 4}, {p: [-3.0, 0, -2.4], h: 1.6, draw: 'shoppersB', n: 8, flip: true, sway: 0.5, seed: 6}],
  stasiun: [{p: [2.6, 0, 2.8], h: 1.7, draw: 'commuters', n: 8, sway: 0.4}, {p: [-6.6, 0, 2.6], h: 1.7, draw: 'commuters', n: 8, flip: true, ry: 0.4, sway: 0.4, seed: 3}],
  gang: [{p: [-4.0, 0, -1.8], h: 1.4, draw: 'kids', n: 6, sway: 0.5}, {p: [4.4, 0, -2.2], h: 1.7, draw: 'shoppers', n: 10, flip: true, sway: 0.5, seed: 3}],
};
/** `crowd: 'rig'`: three wide steps behind the street, so that the people at the back are seen over the ones in front. Heights: CROWD_AT in kota.tsx */
const Steps: React.FC = () => <group>{[[-0.2, 0.25], [-1.7, 0.5], [-3.2, 0.75]].map(([z, y]) => <group key={y}>
  <mesh geometry={box} material={MAT.paveWalk} position={[0, y / 2, z / 2 - 4.5]} scale={[60, y, 9 + z]} receiveShadow />
  <mesh geometry={box} material={MAT.curb} position={[0, y - 0.03, z + 0.03]} scale={[60, 0.06, 0.08]} /></group>)}</group>;
const painted = (k: TownProps, f: number) => (k.crowd === 'rig' ? null : TOWN_CROWDS[k.scene]?.map((c, i) => <Card key={'crowd' + i} p={c.p} h={c.h} draw={D[c.draw]} ry={c.ry} flip={c.flip} sway={c.sway} f={f} seed={c.seed} />));

export type TownScene = 'pasar' | 'stasiun' | 'kereta' | 'gang';
export type TownProps = {
  scene: TownScene; dusk?: boolean;
  crowd?: 'painted' | 'rig';     // 'rig' = no painted crowd rows (the people are kotaExtras); absent = painted, as before
  kioskEmpty?: boolean;          // the kiosk without its bottles
  motor?: {p: V3; ry?: number; lean?: number; wheel?: number};
  cats?: CatP[];
};
export const TownSet: React.FC<{k: TownProps; f: number}> = ({k, f}) => (
  <group>
    {k.scene === 'pasar' && <group>
      {ground(MAT.paveMarket, 60, 40)}
      <Ring c={[0, 0, 6]} r={26} h={11} y0={-0.05} a0={-1.35} a1={1.35} draw={D.pasar} repeat={2} />
      <Gapura p={[0, 0, -4.5]} />
      {k.crowd === 'rig' && <Steps />}
      <FruitStall p={[-3.6, 0, 2.6]} ry={0.25} />
      <FruitStall p={[-7.4, 0, 1.4]} ry={0.45} />
      <Kiosk p={[3.4, 0, 2.8]} ry={-0.3} empty={k.kioskEmpty} />
      <FruitStall p={[7.6, 0, 1.6]} ry={-0.5} />
      <Crates p={[-5.6, 0, 4.4]} ry={0.3} goods="chili" />
      <Crates p={[5.6, 0, 4.6]} ry={-0.4} goods="cabbage" />
      <Crates p={[-1.4, 0, 0.6]} goods="banana" />
      <Pennants a={[-8, 3.6, 3.2]} b={[8, 3.6, 3.2]} n={22} f={f} />
      <Pennants a={[-8, 3.9, -0.6]} b={[8, 3.9, -0.6]} n={22} f={f} />
      {painted(k, f)}
      <Card p={[6.4, 0, 4.6]} h={0.8} draw={D.clutter} ry={-0.4} />
      <Card p={[-7.0, 0, 5.4]} h={0.8} draw={D.clutterB} ry={0.4} />
    </group>}
    {k.scene === 'stasiun' && <group>
      {ground(MAT.platformT, 40, 12, 7)}
      <mesh geometry={box} material={MAT.yellow} position={[0, 0.005, 1.6]} scale={[40, 0.02, 0.3]} />
      <mesh geometry={box} material={MAT.gutter} position={[0, -0.5, -0.6]} scale={[40, 0.6, 4]} />
      <Carriage p={[0, -0.6, -0.6]} />
      <Canopy z={2.6} />
      <Ring c={[0, 0, 6]} r={24} h={10} y0={-0.6} a0={-1.3} a1={1.3} draw={k.dusk ? D.stationDusk : D.station} repeat={2} />
      <Bench p={[-3.6, 0, 3.4]} />
      <Bench p={[4.2, 0, 3.4]} />
      <PotPlant p={[-5.6, 0, 4.2]} /> <PotPlant p={[6.0, 0, 4.4]} s={0.9} />
      {painted(k, f)}
    </group>}
    {k.scene === 'kereta' && <group>
      {ground(MAT.floor, 20, 10, 5)}
      <Ring c={[0, 0, 5]} r={6.5} h={4.2} y0={-0.05} a0={-1.2} a1={1.2} draw={k.dusk ? D.trainDusk : D.train} repeat={1} />
      {[-2.4, 0, 2.4].map((x) => <SeatRow key={x} p={[x, 0, 1.2]} />)}
    </group>}
    {k.scene === 'gang' && <group>
      {ground(MAT.asphaltT, 60, 40)}
      <mesh geometry={box} material={MAT.paveWalk} position={[0, 0.06, 1.2]} scale={[60, 0.12, 2.0]} receiveShadow />
      <mesh geometry={box} material={MAT.curb} position={[0, 0.07, 2.25]} scale={[60, 0.14, 0.12]} />
      <mesh geometry={box} material={MAT.lane} position={[0, 0.005, 7.4]} scale={[60, 0.02, 0.12]} />
      <Ring c={[0, 0, 6]} r={24} h={10} y0={-0.05} a0={-1.35} a1={1.35} draw={k.dusk ? D.gangDusk : D.gang} repeat={2} />
      <Gapura p={[0, 0, -6]} />
      {k.crowd === 'rig' && <Steps />}
      <Fence p={[-4.6, 0, 0.6]} w={4} /> <Fence p={[4.8, 0, 0.6]} w={4} />
      <PotPlant p={[-2.2, 0.12, 1.2]} /> <PotPlant p={[2.4, 0.12, 1.3]} s={1.1} /> <PotPlant p={[-7.0, 0.12, 1.4]} s={0.9} />
      <Pole p={[-6.2, 0, 2.0]} /> <Pole p={[6.4, 0, 2.0]} />
      <Pennants a={[-6.2, 5.2, 2.0]} b={[6.4, 5.2, 2.0]} n={26} f={f} />
      <Pennants a={[-9, 4.4, -1.4]} b={[9, 4.4, -1.4]} n={26} f={f} />
      <Card p={[-8.6, 0, 1.4]} h={3.8} draw={D.palm} sway={0.6} f={f} seed={2} />
      <Card p={[8.8, 0, 1.0]} h={3.4} draw={D.palmB} sway={0.6} f={f} seed={5} />
      {painted(k, f)}
    </group>}
    {k.motor && <Motor {...k.motor} />}
    {k.cats?.map((c, i) => <Cat key={i} {...c} />)}
  </group>
);
