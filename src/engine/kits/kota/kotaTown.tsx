// ENGINE kit "kota" (part 2): small-town Indonesia for Shorts and episodes.
// Scenes (same world origin as kota.tsx: action zone x -5..5, z 4..9, camera at +z, ground y = 0):
//   pasar    - traditional market: rows of stalls with striped awnings, shops round the square, a fruit stall and a perfume kiosk
//   stasiun  - small station platform: yellow safety line, a bench, the canopy, a carriage and the station building behind
//   kereta   - inside a carriage: one row of seats against the windows (nothing between camera and faces), rice fields outside the windows
//   gang     - kampung street: asphalt lane, houses on both sides of a lane, an ojek motorbike
// Cats: <Cat> is one cat (walk / sit / flee / puff), and `cats` on KotaProps draws any number of them.
// Everything is 3D: this file has what is special to these scenes, the rest comes from the asset library (../assets).
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import type {V3} from '../../core/clock';
import type {Tod} from '../../look/look';
import {type Build, buildHouse, Bush, Clouds, Crates as Boxes, FarGround, Fence as FenceA, G, Grove, Hills, Merged, Palm, Pole, Room, Row, SkyDome, type SkyKind, Skyline, Stall, buildStall, pick, Wires, windowOn, Arch} from '../assets';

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
/** its back wall: shelves of little bottles under a painted name board */
const kioskBack = (empty: boolean) => (b: Build) => { b.box('#f2e6c8', [0, 1.62, -0.36], [1.76, 1.3, 0.05]); b.sign('PARFUM', [0, 2.12, -0.32], 1.5, 0.24, {bg: '#e2a640', fg: '#241726'});
  for (let l = 0; l < 3; l++) { const y = 1.1 + l * 0.3; b.box('#8a5a32', [0, y, -0.27], [1.66, 0.03, 0.14]); if (!empty) for (let i = 0; i < 11; i++) { const x = -0.75 + i * 0.15; b.box(['#f2c040', '#e2a640', '#f4e0a0', '#c8e07a'][(i * 3 + l) % 4], [x, y + 0.085, -0.27], [0.085, 0.14, 0.08], undefined, 'gloss'); b.geo('gloss', G.sph, '#c8a040', [x, y + 0.18, -0.27], 0.05); } } };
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
    <Merged id={`kioskBack${!!empty}`} build={kioskBack(!!empty)} />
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

// ---------- dressing ----------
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

const ground = (mat: THREE.Material, w = 40, d = 26, z = 6) => <mesh geometry={box} material={mat} position={[0, -0.06, z]} scale={[w, 0.12, d]} receiveShadow />;

/** @deprecated painted crowd rows: the kit has none any more, people are kotaExtras. Kept so that acts which import it compile */
export type CrowdCard = {p: V3; h: number; draw: string; n: number; ry?: number; flip?: boolean; sway: number; seed?: number};
export const TOWN_CROWDS: Partial<Record<TownScene, CrowdCard[]>> = {};

export type TownScene = 'pasar' | 'stasiun' | 'kereta' | 'gang';
export type TownProps = {
  scene: TownScene; dusk?: boolean;
  crowd?: 'painted' | 'rig';     // see KotaProps: nobody is painted either way
  kioskEmpty?: boolean;          // the kiosk without its bottles
  motor?: {p: V3; ry?: number; lean?: number; wheel?: number};
  cats?: CatP[];
};
// ---------- what stands around the scenes ----------
/** the lane of the kampung: front gardens, houses left and right of it, their yards */
const kampung = (dusk: boolean) => (b: Build) => {
  for (const s of [-1, 1]) { b.box('#7fae58', [s * 17.4, -0.03, -2.2], [29.6, 0.12, 4.6], undefined, 'pat:grass'); b.box('#b8b0a0', [s * 2.75, 0.02, -8], [0.24, 0.14, 16]); }
  const r = rng(5), H = (x: number, z: number, ry: number, i: number, o: object = {}) => b.at([x, 0, z], ry, () => buildHouse(b, {w: 4.6 + r() * 1.2, d: 4.6, h: 2.65 + r() * 0.3, wall: pick(r, ['#f1e8d6', '#e8d0a0', '#bcd8c8', '#f0c8b0', '#d8e0f0']), roof: pick(r, ['#c8603a', '#b8502e', '#a04a38']), ridge: r() < 0.5 ? 'x' : 'z', door: pick(r, ['#8a5a32', '#2f6f73', '#6a4526']), shutters: r() < 0.5 ? pick(r, ['#2f6f73', '#8a5a32', '#3f8a5a']) : undefined, night: dusk, seed: i, ...o}));
  const signs = ['WARUNG', 'JAHIT', 'BENGKEL', 'PULSA'];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const k = i * 2 + (s > 0 ? 1 : 0); H(s * (6.1 + i * 6.3), -3.4 - r() * 0.8, 0, k, {porch: i % 2 === 0, sign: i % 2 === 1 ? signs[(k >> 1) % 4] : i === 0 && s > 0 ? 'WARUNG' : undefined, signBg: ['#c8352c', '#2f6f73', '#e2a640'][k % 3]}); }
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) H(s * 3.5, -12.6 - i * 6.2, -s * Math.PI / 2, 20 + i * 2 + (s > 0 ? 1 : 0), {ridge: 'z'});   // along the lane, behind the arch
  H(0, -40, 0, 40, {w: 7, porch: true});
};
const stationHouse = (b: Build) => {   // the building at the far platform, with arched windows, and the tracks
  b.box('#c8c0b0', [0, -0.35, -6.2], [70, 0.7, 3.4], undefined, 'pat:paving'); b.box('#e8c040', [0, 0.01, -4.7], [70, 0.03, 0.25]);
  b.box('#e8ddc4', [0, 2.2, -10.4], [34, 4.4, 5], undefined, 'pat:plaster'); b.box('#c8b898', [0, 0.45, -7.88], [34.1, 0.9, 0.1]); b.box('#f4ead6', [0, 4.45, -10.4], [34.6, 0.24, 5.6]);
  b.at([0, 4.5, -10.4], Math.PI / 2, () => { b.geo('pat:plaster', G.gable, '#e8ddc4', [0, 0, 0], [5, 1.5, 34]); for (const s of [-1, 1]) b.box('#c8603a', [s * 1.45, 0.72, 0], [3.4, 0.12, 35], [0, 0, -s * 0.54], 'pat:tiles'); });
  for (let x = -15.6; x < 16; x += 2.6) { if (Math.abs(x) < 1.5) continue; b.geo('col', G.cyl, '#f4ead6', [x, 2.75, -7.87], [1.36, 0.06, 1.36], [Math.PI / 2, 0, 0]); windowOn(b, x, 1.95, -7.9, 1.1, 1.6); b.geo('col', G.cyl, '#8ab4cc', [x, 2.75, -7.85], [1.1, 0.07, 1.1], [Math.PI / 2, 0, 0]); }
  b.box('#5a3a2a', [0, 1.35, -7.86], [2.2, 2.7, 0.08]); b.sign('STASIUN KOTA', [0, 3.72, -7.8], 5.4, 0.7, {bg: '#2f4a6a'}); b.sign('JALUR 1', [7.5, 2.85, -5.1], 1.7, 0.4, {bg: '#f4ead6', fg: '#241726'}); b.sign('JALUR 2', [-7.5, 2.85, -5.1], 1.7, 0.4, {bg: '#f4ead6', fg: '#241726'});
  for (let x = -15; x <= 15; x += 5) b.cyl('#8a8e98', [x, 1.65, -5.6], 0.16, 3.3); b.box('#c8352c', [0, 3.32, -6.4], [33, 0.12, 2.6], [0.1, 0, 0]);
  for (const z of [-1.35, 0.15, -3.9, -2.9]) b.box('#8a8e98', [0, -0.74, z], [90, 0.1, 0.08], undefined, 'gloss'); for (let x = -44; x < 44; x += 0.7) for (const z of [-0.6]) b.box('#6a5040', [x, -0.82, z], [0.24, 0.08, 2.2]);
  b.box('#4a4650', [0, -0.5, 1.42], [70, 0.9, 0.1]);
};
const ricefields = (b: Build) => { for (let i = 0; i < 9; i++) { b.box(['#7ab04a', '#9ac05a', '#6aa048'][i % 3], [0, -1.4 + i * 0.045, -4.5 - i * 4.4], [150, 0.1, 4.1], undefined, 'pat:grass'); b.box('#8a6a42', [0, -1.36 + i * 0.045, -2.35 - i * 4.4], [150, 0.16, 0.3]); } };
const carriageInside = (b: Build) => {   // racks, handles, lamps, number plates
  for (const y of [2.28, 2.36]) b.bar('#a8aeb8', [-8.8, y, 1.0 + (y - 2.28) * 1.4], [8.8, y, 1.0 + (y - 2.28) * 1.4], 0.03, 'gloss'); for (let x = -8.4; x < 8.6; x += 1.2) b.bar('#a8aeb8', [x, 2.3, 0.72], [x, 2.36, 1.14], 0.025);
  for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) { b.sign('KA', [x, 2.5, 0.76], 0.4, 0.16, {bg: '#c8352c', d: 0.02}); }
  b.bar('#a8aeb8', [-8.8, 2.42, 2.4], [8.8, 2.42, 2.4], 0.035, 'gloss'); for (let x = -8; x <= 8; x += 0.8) { b.bar('#5a5a64', [x, 2.42, 2.4], [x, 2.24, 2.4], 0.02); b.geo('col', G.torus, '#f4ead6', [x, 2.17, 2.4], [0.13, 0.13, 0.2]); }
  for (let x = -6; x <= 6; x += 3) b.box('#fff2d0', [x, 2.66, 3.4], [1.3, 0.04, 0.22], undefined, 'glow');
};
const marketRows = (b: Build) => { const r = rng(4), A = ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a'] as const; let n = 0;
  for (const [z, x0] of [[-7.4, 4.2], [-11, 2.4]]) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.at([s * (x0 + i * 3 + r() * 0.3), 0, z + r() * 0.4], (r() - 0.5) * 0.12, () => buildStall(b, {w: 2.2, awning: A[n % 4], seed: n++}));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.at([s * (11.6 + r() * 0.4), 0, -3 + i * 3.1], -s * Math.PI / 2, () => buildStall(b, {w: 2.3, awning: A[n % 4], seed: n++})); };

export const TownSet: React.FC<{k: TownProps; f: number; tod?: Tod; mood?: number}> = ({k, f, tod = 'day', mood = 0}) => {
  const night = mood > 0.5, sky: SkyKind = night ? 'night' : k.dusk ? 'dusk' : tod === 'indoor' ? 'day' : tod, lit = night || !!k.dusk;
  const air = (col: string, pattern?: 'grass' | 'paving' | 'plaster', y?: number) => <><SkyDome kind={sky} mood={mood} /><FarGround col={col} pattern={pattern} y={y} />{!night && <Clouds {...(sky === 'dusk' || sky === 'golden' ? {col: '#ffdcc4', belly: '#c89aa8'} : {})} />}</>;
  return (
  <group>
    {k.scene === 'pasar' && <group>
      {ground(MAT.paveMarket, 60, 40)}{air('#c0a078', 'paving')}
      <Merged id="marketRows" build={marketRows} />
      <Row p={[0, 0, -16]} of="shop" x0={-34} x1={34} night={lit} seed={4} signs={['PASAR RAYA', 'TOKO KAIN', 'KUE & ROTI', 'SEPATU', 'BUKU']} cast={false} />
      {[-1, 1].map((s) => <Row key={s} p={[s * 19, 0, -1]} ry={-s * Math.PI / 2} of="shop" x0={-14} x1={14} night={lit} seed={6 + s} signs={['TOKO MAINAN', 'BUSANA', 'KOPI']} cast={false} />)}
      <Skyline r0={52} r1={90} n={26} h={[9, 20]} night={lit} seed={8} /><Grove r0={26} r1={36} n={26} night={night} seed={4} palms={0.4} />
      <Arch p={[0, 0, -4.5]} sign="PASAR RAYA" />
      <FruitStall p={[-3.6, 0, 2.6]} ry={0.25} />
      <FruitStall p={[-7.4, 0, 1.4]} ry={0.45} />
      <Kiosk p={[3.4, 0, 2.8]} ry={-0.3} empty={k.kioskEmpty} />
      <FruitStall p={[7.6, 0, 1.6]} ry={-0.5} />
      <Crates p={[-5.6, 0, 4.4]} ry={0.3} goods="chili" />
      <Crates p={[5.6, 0, 4.6]} ry={-0.4} goods="cabbage" />
      <Crates p={[-1.4, 0, 0.6]} goods="banana" />
      <Boxes p={[7.0, 0, 4.0]} ry={-0.7} goods="mixed" seed={12} /><Boxes p={[-7.2, 0, 5.2]} ry={0.6} goods="orange" seed={19} />
      <Pennants a={[-8, 3.6, 3.2]} b={[8, 3.6, 3.2]} n={22} f={f} />
      <Pennants a={[-8, 3.9, -0.6]} b={[8, 3.9, -0.6]} n={22} f={f} />
      {[-8, 8].map((x) => <React.Fragment key={x}><mesh geometry={cyl} material={MAT.pole} position={[x, 1.85, 3.2]} scale={[0.09, 3.7, 0.09]} castShadow /><mesh geometry={cyl} material={MAT.pole} position={[x, 2, -0.6]} scale={[0.09, 4, 0.09]} castShadow /></React.Fragment>)}
    </group>}
    {k.scene === 'stasiun' && <group>
      {ground(MAT.platformT, 60, 12, 7.6)}{air('#a09888', 'plaster', -0.72)}
      <mesh geometry={box} material={MAT.yellow} position={[0, 0.005, 1.9]} scale={[60, 0.02, 0.3]} />
      <Merged id="stationHouse" build={stationHouse} />
      <Row p={[0, -0.7, -22]} of="house" x0={-46} x1={46} night={lit} seed={12} cast={false} />
      <Grove r0={26} r1={40} n={40} night={night} seed={5} palms={0.3} /><Hills r0={75} night={night} /><Skyline r0={70} r1={110} n={16} a0={-1.2} a1={1.2} h={[10, 22]} night={lit} seed={3} />
      <Carriage p={[0, -0.6, -0.6]} />
      <Canopy z={2.6} />
      <Bench p={[-3.6, 0, 3.4]} />
      <Bench p={[4.2, 0, 3.4]} />
      <PotPlant p={[-5.6, 0, 4.2]} /> <PotPlant p={[6.0, 0, 4.4]} s={0.9} />
    </group>}
    {k.scene === 'kereta' && <group>
      {ground(MAT.floor, 18, 6.2, 3.7)}{air('#8aba5a', 'grass', -1.4)}
      <Merged id="ricefields" build={ricefields} cast={false} /><Grove r0={26} r1={44} n={34} a0={-1.5} a1={1.5} night={night} seed={7} palms={0.5} /><Hills r0={62} night={night} />
      <Room w={18} h={2.72} z0={0.7} z1={6.7} wall="#e8e0cc" pattern="plaster" wainscot={{h: 0.98, col: '#2f6f73', panels: false}} trim="#b8b2a6" ceiling="#f2ecdc"
        back={{windows: [-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map((x) => ({x, y: 1.66, w: 1.7, h: 0.98, frame: '#c8ccd4', bars: false}))}} front={{windows: [-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map((x) => ({x, y: 1.66, w: 1.7, h: 0.98, frame: '#c8ccd4', bars: false}))}} />
      <Merged id="carriageInside" build={carriageInside} cast={false} />
      {[-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map((x) => <SeatRow key={x} p={[x, 0, 1.2]} />)}
    </group>}
    {k.scene === 'gang' && <group>
      {ground(MAT.asphaltT, 60, 40)}{air('#86a860', 'grass')}
      <mesh geometry={box} material={MAT.paveWalk} position={[0, 0.06, 1.2]} scale={[60, 0.12, 2.0]} receiveShadow />
      <mesh geometry={box} material={MAT.curb} position={[0, 0.07, 2.25]} scale={[60, 0.14, 0.12]} />
      <mesh geometry={box} material={MAT.lane} position={[0, 0.005, 7.4]} scale={[60, 0.02, 0.12]} />
      <Merged id={'kampung' + lit} build={kampung(lit)} />
      <Row p={[0, 0, 24]} ry={Math.PI} of="house" x0={-34} x1={34} night={lit} seed={15} cast={false} />
      <Grove r0={19} r1={34} n={44} night={night} seed={2} palms={0.45} h={[4, 7]} /><Hills r0={72} night={night} />
      <Arch p={[0, 0, -6]} />
      <FenceA p={[-4.6, 0, 0.6]} w={4} /> <FenceA p={[4.8, 0, 0.6]} w={4} /> <FenceA p={[-12.6, 0, 0.6]} w={8} /> <FenceA p={[12.8, 0, 0.6]} w={8} />
      <PotPlant p={[-2.2, 0.12, 1.2]} /> <PotPlant p={[2.4, 0.12, 1.3]} s={1.1} /> <PotPlant p={[-7.0, 0.12, 1.4]} s={0.9} />
      {[-11, 11].map((x) => <Bush key={x} p={[x, 0, -0.6]} w={2.2} h={0.8} flowers="#e8657a" seed={x} />)}
      <Pole p={[-6.2, 0, 2.0]} /> <Pole p={[6.4, 0, 2.0]} /> <Pole p={[-20, 0, 2.0]} /> <Pole p={[20, 0, 2.0]} />
      <Wires a={[-20, 5.75, 2]} b={[-6.2, 5.75, 2]} /> <Wires a={[-6.2, 5.75, 2]} b={[6.4, 5.75, 2]} /> <Wires a={[6.4, 5.75, 2]} b={[20, 5.75, 2]} />
      <Pennants a={[-6.2, 5.2, 2.0]} b={[6.4, 5.2, 2.0]} n={26} f={f} />
      <Pennants a={[-9, 4.4, -1.4]} b={[9, 4.4, -1.4]} n={26} f={f} />
      <Palm p={[-8.7, 0, -0.3]} h={4.6} f={f} seed={2} />
      <Palm p={[8.9, 0, -0.5]} h={4.2} lean={-0.5} f={f} seed={5} />
    </group>}
    {k.motor && <Motor {...k.motor} />}
    {k.cats?.map((c, i) => <Cat key={i} {...c} />)}
  </group>
); };
