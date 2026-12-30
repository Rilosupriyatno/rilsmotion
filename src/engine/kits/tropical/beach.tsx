// Tropical beach & coastal coconut grove kit (flat toon materials, procedural textures, dark ink aesthetic).
// Reusable for any coastal story.
import React from 'react';
import * as THREE from 'three';
import {LOOK_RAMP as ramp, lookToon, type Tod} from '../../look/look';
import {type Build, buildBush, buildPalm, Clouds, FarGround, G, Hills, Merged, mixCol, rng, SkyDome} from '../assets';
import type {V3} from '../../core/clock';

export type TreeState = {
  p: V3;
  h?: number;          // height scale (default 1 = ~6.2 m; 1.7 = ~10.5 m tall hero)
  lean?: number;       // natural trunk curve/lean x (m)
  tilt?: number;       // extra falling tilt (rad)
  charred?: number;    // 0..1 scorched state + smoke
  sapGlow?: number;    // 0..1 cutaway conductive water/sap pulse inside trunk
  corona?: number;     // 0..1 electric streamers at frond tips
  bolt?: number;       // 0..1 lightning bolt strike intensity
};

export type BeachProps = {
  trees: TreeState[];
  rod?: {p: V3; spark?: number};
  magnifier?: {p: V3; ry?: number; s?: number};
  card?: {p: V3; ry?: number; k?: number};
  clouds?: number;     // 0..1 storminess
  umbrella?: {p: V3; tilt?: number};                 // striped beach umbrella
  iceCart?: {p: V3; ry?: number};                    // "ES KELAPA" coconut-ice cart
  boat?: {p: V3; ry?: number; charred?: number};     // fisherman's outrigger boat (jukung)
  poof?: {p: V3; k: number};                         // disguise-swap smoke puff, k 0..1
};

const INK = '#241726';
const FONT = '"Archivo Black", Impact, sans-serif';
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement, rep = false) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// ---------- procedural textures ----------
function drawSand() {
  const c = cv(256, 256), g = c.getContext('2d')!;
  g.fillStyle = '#ebd4a2';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = ((i * 73) % 256), y = ((i * 137) % 256), r = 1.5 + (i % 3);
    g.fillStyle = i % 2 ? 'rgba(184,142,84,0.18)' : 'rgba(255,248,224,0.22)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(184,142,84,0.14)'; g.lineWidth = 3;
  for (let y = 18; y < 256; y += 36) {
    g.beginPath();
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 5);
    g.stroke();
  }
  return tex(c, true);
}

function drawOcean() {
  const c = cv(256, 256), g = c.getContext('2d')!;
  g.fillStyle = '#2d8fa0';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 28) {
    g.fillStyle = y % 56 === 0 ? 'rgba(110,210,220,0.25)' : 'rgba(20,75,105,0.2)';
    g.fillRect(0, y, 256, 10);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let x = (y * 3) % 64; x < 256; x += 72) g.fillRect(x, y + 2, 26, 4);
  }
  return tex(c, true);
}

function drawBoardwalk() {
  const c = cv(256, 256), g = c.getContext('2d')!;
  g.fillStyle = '#a87444';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = x % 64 === 0 ? '#9c6a3c' : '#b27d4b';
    g.fillRect(x, 0, 30, 256);
    g.fillStyle = 'rgba(36,23,38,0.35)';
    g.fillRect(x + 30, 0, 2, 256);
  }
  return tex(c, true);
}

function drawBeachSign() {
  const c = cv(512, 256), g = c.getContext('2d')!;
  g.fillStyle = '#f2e3c0'; g.fillRect(0, 0, 512, 256);
  g.lineWidth = 14; g.strokeStyle = '#2f6f73'; g.strokeRect(10, 10, 492, 236);
  g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(3, 3, 506, 250);
  g.fillStyle = '#2f6f73'; g.fillRect(24, 24, 464, 54);
  g.fillStyle = '#fbf3e0'; g.font = `900 32px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('SELAMAT DATANG', 256, 52);
  g.fillStyle = '#b8382c'; g.font = `900 62px ${FONT}`;
  g.fillText('PANTAI KELAPA', 256, 138);
  g.fillStyle = INK; g.font = `900 24px ${FONT}`;
  g.fillText('AWAS PETIR SAAT BADAI', 256, 204);
  return tex(c);
}

function drawCardTex() {
  const c = cv(256, 360), g = c.getContext('2d')!;
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 256, 360);
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, 246, 350);
  g.fillStyle = '#b8382c'; g.fillRect(16, 16, 224, 150);
  g.strokeStyle = '#f2c234'; g.lineWidth = 6; g.strokeRect(22, 22, 212, 138);
  g.fillStyle = '#fbf3e0'; g.font = `900 96px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = INK; g.font = `900 30px ${FONT}`;
  g.fillStyle = '#b8382c'; g.font = `900 34px ${FONT}`;
  g.fillStyle = '#2f6f73'; g.font = `900 18px ${FONT}`;
  return tex(c);
}

function drawStripes() {
  const c = cv(256, 64), g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbf3e0' : '#d0532f'; g.fillRect(i * 32, 0, 32, 64); }
  return tex(c);
}

function drawCartSign() {
  const c = cv(512, 160), g = c.getContext('2d')!;
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 512, 160);
  g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 500, 148);
  g.fillStyle = '#2f6f73'; g.font = `900 78px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('ES KELAPA', 256, 84);
  return tex(c);
}

// ---------- shared geometries ----------
const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
const segGeo = new THREE.CylinderGeometry(0.86, 1.0, 1, 12);
const flare = new THREE.CylinderGeometry(0.45, 1.0, 1, 14);
const sph = new THREE.SphereGeometry(1, 14, 10);
const cone = new THREE.ConeGeometry(0.5, 1, 8);
const plane = new THREE.PlaneGeometry(1, 1);
const circ = new THREE.CircleGeometry(1, 24);
const torus = new THREE.TorusGeometry(1, 0.14, 8, 20);
const umbGeo = new THREE.ConeGeometry(1, 1, 8, 1, true);

const MAT = (() => {
  if (typeof document === 'undefined') return null as any;
  const sand = drawSand(); sand.repeat.set(16, 6);
  const ocean = drawOcean(); ocean.repeat.set(20, 14);
  const board = drawBoardwalk(); board.repeat.set(14, 2);
  return {
    sand: lookToon({map: sand}),
    ocean: lookToon({map: ocean}),
    foam: lookToon({color: '#f4f8fa'}),
    board: lookToon({map: board}),
    rail: lookToon({color: '#7a4b2a'}),
    barkA: lookToon({color: '#8a5a32'}),
    barkB: lookToon({color: '#724624'}),
    barkChar: lookToon({color: '#2c242b'}),
    frondA: lookToon({color: '#3f9a64'}),
    frondB: lookToon({color: '#2f7a58'}),
    frondChar: lookToon({color: '#3a343c'}),
    coconut: lookToon({color: '#5a321e'}),
    coconutGreen: lookToon({color: '#5f8a3e'}),
    sign: new THREE.MeshToonMaterial({gradientMap: ramp, map: drawBeachSign()}),
    card: new THREE.MeshBasicMaterial({map: drawCardTex(), side: THREE.DoubleSide}),
    sapCore: new THREE.MeshBasicMaterial({color: '#4de4ff', transparent: true, opacity: 0.92}),
    sapHalo: new THREE.MeshBasicMaterial({color: '#aaf4ff', transparent: true, opacity: 0.45}),
    bolt: new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 2.0, 1.1)}),
    boltInk: new THREE.MeshBasicMaterial({color: INK}),
    spark: new THREE.MeshBasicMaterial({color: new THREE.Color(1.4, 2.1, 2.4)}),
    cloud: lookToon({color: '#3c4668'}),
    cloudDark: lookToon({color: '#28304a'}),
    smoke: new THREE.MeshBasicMaterial({color: '#555264', transparent: true, opacity: 0.72}),
    chrome: lookToon({color: '#d8dde4', emissive: '#30343c'}, 1.5),
    copper: lookToon({color: '#d0743a', emissive: '#301408'}, 1.0),
    glass: new THREE.MeshBasicMaterial({color: '#aee4f8', transparent: true, opacity: 0.38, side: THREE.DoubleSide}),
    shadow: new THREE.MeshBasicMaterial({color: '#0c1020', transparent: true, opacity: 0.35, depthWrite: false}),
    stripes: lookToon({map: drawStripes(), side: THREE.DoubleSide}),
    cartSign: new THREE.MeshToonMaterial({gradientMap: ramp, map: drawCartSign()}),
    cartBody: lookToon({color: '#3f9a8c'}),
    hullA: lookToon({color: '#2a5f9a'}),
    hullB: lookToon({color: '#f2b234'}),
    hullChar: lookToon({color: '#5a4a46'}),
    wood: lookToon({color: '#8a5a32'}),
    poof: new THREE.MeshBasicMaterial({color: '#f4f0f6', transparent: true, opacity: 0.9}),
  };
})();

const CoconutTree: React.FC<{t: TreeState; f: number; idx: number}> = ({t, f, idx}) => {
  const h = t.h ?? 1, lean = t.lean ?? 0.35, ch = t.charred ?? 0, tilt = t.tilt ?? 0;
  const sap = t.sapGlow ?? 0, corona = t.corona ?? 0, bolt = t.bolt ?? 0;
  const segs = 7, segH = (5.4 * h) / segs;
  const sway = Math.sin(f * 0.08 + idx * 1.7) * 0.04;
  const barkMat = (i: number) => (ch > 0.5 ? MAT.barkChar : i % 2 ? MAT.barkA : MAT.barkB);
  const frondMat = (i: number) => (ch > 0.5 ? MAT.frondChar : i % 2 ? MAT.frondA : MAT.frondB);

  // Compute curved trunk points
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = lean * (u * u);
    const y = i * segH;
    pts.push([x, y, 0]);
  }
  const topPt = pts[segs];

  return (
    <group position={t.p} rotation={[0, 0, -tilt]}>
      <mesh geometry={circ} material={MAT.shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[1.1 * h, 0.7 * h, 1]} />
      {/* sandy root mound + flared base */}
      <mesh geometry={flare} material={MAT.sand} position={[0, 0.14 * h, 0]} scale={[0.55 * h, 0.28 * h, 0.55 * h]} receiveShadow />
      <mesh geometry={flare} material={barkMat(0)} position={[0, 0.28 * h, 0]} scale={[0.32 * h, 0.35 * h, 0.32 * h]} castShadow />

      {/* segmented curved trunk */}
      {pts.slice(0, segs).map((a, i) => {
        const b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
        const rad = (0.21 - (i / segs) * 0.09) * h;
        const ang = -Math.atan2(dx, dy);
        return (
          <group key={i} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]} rotation={[0, 0, ang]}>
            <mesh geometry={segGeo} material={barkMat(i)} scale={[rad, len * 1.06, rad]} castShadow receiveShadow />
            {sap > 0.05 && i >= 0 && i <= 5 && (
              <group position={[0, 0, rad * 0.55]}>
                <mesh geometry={cyl} material={MAT.sapCore} scale={[rad * 0.42, len * 0.95, rad * 0.42]} />
                <mesh geometry={cyl} material={MAT.sapHalo} scale={[rad * 0.72, len * 0.95, rad * 0.72]} />
              </group>
            )}
          </group>
        );
      })}

      {/* pulsing water/sap rings traveling up the trunk in clue2 */}
      {sap > 0.05 && [0, 1, 2, 3].map((k) => {
        const u = ((f * 0.035 + k * 0.25) % 1);
        const rx = lean * u * u, ry = u * 5.2 * h;
        return <mesh key={'sr' + k} geometry={torus} material={MAT.spark} position={[rx, ry, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.22 * h} />;
      })}

      {/* crown: coconuts + arched pointed fronds */}
      <group position={[topPt[0], topPt[1], 0]} rotation={[0, 0, sway]}>
        {/* coconuts */}
        {[[-0.22, -0.18, 0.14], [0.2, -0.2, 0.12], [0.0, -0.24, -0.18], [-0.08, -0.15, 0.22]].map(([cx, cy, cz], i) => (
          <mesh key={'c' + i} geometry={sph} material={i % 2 ? MAT.coconut : MAT.coconutGreen} position={[cx * h, cy * h, cz * h]} scale={0.17 * h} castShadow />
        ))}
        {/* 8 pointed palm fronds */}
        {Array.from({length: 8}, (_, i) => {
          const ry = (i / 8) * Math.PI * 2 + 0.25;
          const droop = i % 2 ? 0.35 : 0.52;
          const len = (1.65 + (i % 3) * 0.2) * h;
          return (
            <group key={'f' + i} rotation={[0, ry, 0]}>
              <group rotation={[0, 0, -droop]}>
                {/* inner frond rib + pointed blade */}
                <mesh geometry={box} material={frondMat(i)} position={[len * 0.45, 0.06 * h, 0]} scale={[len * 0.9, 0.055 * h, 0.32 * h]} castShadow />
                <mesh geometry={cone} material={frondMat(i)} position={[len * 1.05, 0.02 * h, 0]} rotation={[0, 0, -Math.PI / 2 - 0.18]} scale={[0.3 * h, len * 0.45, 0.12 * h]} castShadow />
                {/* corona discharge spark at sharp tip (clue3) */}
                {corona > 0.05 && (
                  <group position={[len * 1.24, 0.04 * h, 0]} scale={0.8 + 0.4 * Math.sin(f * 0.7 + i * 2.1)}>
                    <mesh geometry={cone} material={MAT.spark} position={[0, 0.22 * h, 0]} scale={[0.14 * h, 0.45 * h, 0.14 * h]} />
                    <mesh geometry={sph} material={MAT.bolt} scale={0.09 * h} />
                  </group>
                )}
              </group>
            </group>
          );
        })}
      </group>

      {/* smoke puffs when charred */}
      {ch > 0.3 && [0, 1, 2].map((k) => {
        const u = ((f * 0.03 + k * 0.33) % 1);
        return (
          <mesh key={'sm' + k} geometry={sph} material={MAT.smoke}
            position={[topPt[0] + Math.sin(f * 0.15 + k) * 0.25, topPt[1] + 0.4 + u * 2.2, Math.cos(k) * 0.2]}
            scale={(0.25 + u * 0.45) * h} />
        );
      })}

      {/* jagged lightning bolt hitting the crown */}
      {bolt > 0.05 && (() => {
        const segsB: [V3, V3][] = [
          [topPt[0] - 0.8, topPt[1] + 8.5, 0.2],
          [topPt[0] + 0.45, topPt[1] + 6.2, 0.1],
          [topPt[0] - 0.4, topPt[1] + 4.0, -0.1],
          [topPt[0] + 0.35, topPt[1] + 2.0, 0.15],
          [topPt[0], topPt[1] + 0.1, 0],
        ].reduce<[V3, V3][]>((acc, p, i, arr) => (i > 0 ? [...acc, [arr[i - 1] as V3, p as V3]] : acc), []);
        return (
          <group>
            {segsB.map(([a, b], i) => {
              const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), L = d.length();
              const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
              const r = (0.14 - i * 0.015) * bolt;
              return (
                <group key={'b' + i} position={va.clone().lerp(vb, 0.5)} quaternion={q}>
                  <mesh geometry={cyl} material={MAT.boltInk} scale={[r * 1.45, L * 1.03, r * 1.45]} />
                  <mesh geometry={cyl} material={MAT.bolt} scale={[r, L * 1.04, r]} />
                </group>
              );
            })}
            <mesh geometry={sph} material={MAT.bolt} position={[topPt[0], topPt[1] + 0.15, 0]} scale={0.45 * bolt} />
          </group>
        );
      })()}
    </group>
  );
};

/** inland: sand, grass and palms behind the camera, low dunes at the ends of the beach */
const coast = (b: Build) => { const r = rng(6); b.box('#ebd4a2', [0, -0.12, 20], [420, 0.2, 34], undefined, 'pat:plaster'); b.box('#8ab060', [0, -0.08, 130], [420, 0.24, 190], undefined, 'pat:grass');
  for (let i = 0; i < 46; i++) { const x = (i / 45 - 0.5) * 190 + r() * 3; b.at([x, 0, 36 + r() * 10], r() * 6, () => buildPalm(b, {h: 5 + r() * 3, lean: (r() - 0.5) * 2, seed: i})); if (i % 2) b.at([x + 1.5, 0, 35 + r() * 3], 0, () => buildBush(b, {w: 3, h: 1.4, seed: i})); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (24 + i * 6 + r() * 3); b.at([x, 0, 4.9 + r() * 5], r() * 6, () => buildPalm(b, {h: 4.6 + r() * 2.4, lean: (r() - 0.5) * 2, seed: 50 + i})); b.geo('col', G.dome, mixCol('#ebd4a2', '#a8b070', r() * 0.6), [x + 2, -0.1, 8 + r() * 6], [6 + r() * 4, 1.4 + r(), 4]); } };

export const BeachSet: React.FC<{b: BeachProps; f: number; tod: Tod; mood: number}> = ({b, f, tod, mood}) => {
  const storm = mood > 0.35;

  const waveZ = 3.8 + Math.sin(f * 0.08) * 0.22;
  const stormAmt = b.clouds ?? mood;

  return (
    <group>
      {/* sky, clouds, the sea to the horizon with islands in it, the grove behind the beach */}
      <SkyDome kind={storm ? 'storm' : tod === 'indoor' ? 'day' : tod} mood={mood > 0.8 ? mood : 0} p={[0, 0, 0]} />
      <Clouds n={18} seed={4} {...(storm ? {col: '#4a5274', belly: '#2e3552'} : tod === 'golden' ? {col: '#ffdcc4', belly: '#c89aa8'} : {})} />
      <FarGround col={storm ? '#2a6a80' : '#2d8fa0'} y={-0.3} />
      <Hills r0={105} n={11} h={6.5} a0={-1.45} a1={1.45} y={-1} seed={3} near={storm ? '#33506a' : '#5f9a90'} far={storm ? '#3a4a6e' : '#6f9ab8'} />
      <Merged id="coastBehind" build={coast} cast={false} />

      {/* sandy beach (y = 0 walkable) + coastal boardwalk strip + ocean */}
      <mesh geometry={box} material={MAT.sand} position={[0, -0.1, 13]} scale={[140, 0.2, 20]} receiveShadow />
      <mesh geometry={box} material={MAT.board} position={[0, 0.0, 10.6]} scale={[80, 0.05, 3.4]} receiveShadow />{/* top at y=0.025: above the sand top (y=0) -> no z-fighting blocks */}
      {/* boardwalk edge posts */}
      {[-12, -6, 0, 6, 12].map((x) => (
        <mesh key={'bp' + x} geometry={cyl} material={MAT.rail} position={[x, 0.25, 12.2]} scale={[0.07, 0.5, 0.07]} castShadow />
      ))}
      <mesh geometry={box} material={MAT.ocean} position={[0, -0.18, -32]} scale={[240, 0.2, 72]} receiveShadow />
      {/* animated shoreline foam */}
      <mesh geometry={box} material={MAT.foam} position={[0, -0.04, waveZ]} scale={[140, 0.04, 0.65]} />

      {/* beach signboard on right */}
      <group position={[9.6, 0, 6.2]} rotation={[0, -0.35, 0]}>
        <mesh geometry={box} material={MAT.rail} position={[-0.7, 1.0, 0]} scale={[0.1, 2.0, 0.1]} castShadow />
        <mesh geometry={box} material={MAT.rail} position={[0.7, 1.0, 0]} scale={[0.1, 2.0, 0.1]} castShadow />
        <mesh geometry={box} material={MAT.rail} position={[0, 1.65, -0.03]} scale={[1.8, 0.96, 0.08]} castShadow />
        <mesh geometry={plane} material={MAT.sign} position={[0, 1.65, 0.02]} scale={[1.72, 0.88, 1]} />
      </group>

      {/* coconut trees */}
      {b.trees.map((t, i) => <CoconutTree key={i} t={t} f={f} idx={i} />)}

      {/* background distant coconut trees along beach */}
      {[-15, -10.5, 13.5, 19].map((x, i) => (
        <CoconutTree key={'bg' + i} t={{p: [x, 0, 4.9], h: 0.9 + (i % 2) * 0.25, lean: i % 2 ? -0.4 : 0.45}} f={f} idx={i + 10} />
      ))}

      {/* storm clouds overhead */}
      {stormAmt > 0.05 && (
        <group position={[0, 11.8 + (1 - stormAmt) * 3.5, 5.0]} scale={0.7 + 0.35 * stormAmt}>
          {[[-3.4, 0.2, 0, 2.3], [-1.2, 0.7, 0.3, 2.8], [1.4, 0.5, -0.2, 2.6], [3.8, 0.1, 0.1, 2.2]].map(([cx, cy, cz, r], i) => (
            <mesh key={'cl' + i} geometry={sph} material={i % 2 ? MAT.cloud : MAT.cloudDark} position={[cx, cy, cz]} scale={[r, r * 0.62, r * 0.75]} />
          ))}
        </group>
      )}

      {/* lightning rod / metal umbrella prop in hook */}
      {b.rod && (
        <group position={b.rod.p}>
          <mesh geometry={circ} material={MAT.shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={0.28} />
          <mesh geometry={flare} material={MAT.copper} position={[0, 0.08, 0]} scale={[0.18, 0.16, 0.18]} castShadow />
          <mesh geometry={cyl} material={MAT.chrome} position={[0, 1.4, 0]} scale={[0.032, 2.8, 0.032]} castShadow />
          <mesh geometry={cone} material={MAT.copper} position={[0, 2.95, 0]} scale={[0.14, 0.35, 0.14]} />
          {(b.rod.spark ?? 0) > 0.1 && (
            <mesh geometry={sph} material={MAT.spark} position={[0, 3.15, 0]} scale={0.14 * (b.rod.spark ?? 1)} />
          )}
        </group>
      )}

      {/* striped beach umbrella  */}
      {b.umbrella && (
        <group position={b.umbrella.p} rotation={[0, 0, b.umbrella.tilt ?? 0.08]}>
          <mesh geometry={circ} material={MAT.shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[1.2, 0.8, 1]} />
          <mesh geometry={cyl} material={MAT.rail} position={[0, 1.25, 0]} scale={[0.04, 2.5, 0.04]} castShadow />
          <mesh geometry={umbGeo} material={MAT.stripes} position={[0, 2.55, 0]} scale={[1.35, 0.55, 1.35]} castShadow />
          <mesh geometry={sph} material={MAT.rail} position={[0, 2.86, 0]} scale={0.06} />
        </group>
      )}

      {/* coconut-ice cart: teal box, sign, two wheels, coconuts on top */}
      {b.iceCart && (
        <group position={b.iceCart.p} rotation={[0, b.iceCart.ry ?? 0, 0]}>
          <mesh geometry={circ} material={MAT.shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[0.95, 0.5, 1]} />
          <mesh geometry={box} material={MAT.cartBody} position={[0, 0.72, 0]} scale={[1.3, 0.7, 0.6]} castShadow receiveShadow />
          <mesh geometry={box} material={MAT.wood} position={[0, 1.1, 0]} scale={[1.42, 0.07, 0.7]} castShadow />
          <mesh geometry={plane} material={MAT.cartSign} position={[0, 0.74, 0.305]} scale={[1.1, 0.34, 1]} />
          {[-0.45, 0.45].map((x) => (
            <mesh key={'w' + x} geometry={cyl} material={MAT.rail} position={[x, 0.24, 0.33]} rotation={[Math.PI / 2, 0, 0]} scale={[0.24, 0.06, 0.24]} castShadow />
          ))}
          <mesh geometry={cyl} material={MAT.rail} position={[0.9, 0.95, 0]} rotation={[0, 0, 1.1]} scale={[0.025, 0.5, 0.025]} />
          {[[-0.4, 0.08], [-0.1, -0.12], [0.22, 0.1], [0.45, -0.1]].map(([x, z], i) => (
            <mesh key={'k' + i} geometry={sph} material={i % 2 ? MAT.coconutGreen : MAT.coconut} position={[x, 1.27, z]} scale={0.14} castShadow />
          ))}
        </group>
      )}

      {/* fisherman's boat on the sand */}
      {b.boat && (() => {
        const ch = (b.boat.charred ?? 0) > 0.5;
        return (
          <group position={b.boat.p} rotation={[0, b.boat.ry ?? 0, 0]}>
            <mesh geometry={circ} material={MAT.shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[1.9, 0.6, 1]} />
            <mesh geometry={box} material={ch ? MAT.hullChar : MAT.hullA} position={[0, 0.3, 0]} scale={[2.6, 0.46, 0.8]} castShadow receiveShadow />
            <mesh geometry={box} material={ch ? MAT.hullChar : MAT.hullB} position={[0, 0.56, 0]} scale={[2.62, 0.08, 0.82]} castShadow />
            {[-1, 1].map((sx) => (
              <mesh key={'pr' + sx} geometry={cone} material={ch ? MAT.hullChar : MAT.hullA} position={[sx * 1.55, 0.42, 0]} rotation={[0, 0, -sx * 1.25]} scale={[0.42, 0.75, 0.42]} castShadow />
            ))}
            <mesh geometry={box} material={MAT.wood} position={[0.2, 0.6, 0]} scale={[0.22, 0.05, 0.76]} />
            {[-0.8, 0.8].map((x) => (
              <mesh key={'ob' + x} geometry={cyl} material={MAT.wood} position={[x, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.035, 2.4, 0.035]} />
            ))}
            {[-1.2, 1.2].map((z) => (
              <mesh key={'og' + z} geometry={cyl} material={MAT.wood} position={[0, 0.14, z]} rotation={[0, 0, Math.PI / 2]} scale={[0.06, 2.3, 0.06]} castShadow />
            ))}
            {ch && [0, 1].map((k) => {
              const u = ((f * 0.02 + k * 0.5) % 1);
              return <mesh key={'bs' + k} geometry={sph} material={MAT.smoke} position={[0.2 * k, 0.9 + u * 1.8, 0]} scale={0.22 + u * 0.35} />;
            })}
          </group>
        );
      })()}

      {/* disguise-swap smoke puff */}
      {b.poof && b.poof.k > 0 && b.poof.k < 1 && (
        <group position={b.poof.p}>
          {[[0, 0.9, 0], [-0.35, 0.55, 0.1], [0.35, 0.6, 0.05], [0, 1.3, -0.05], [-0.25, 1.15, 0.15], [0.3, 1.2, 0.1]].map(([x, y, z], i) => {
            const k = b.poof!.k, r = (0.25 + 0.35 * Math.sin(Math.PI * k)) * (i % 2 ? 0.85 : 1);
            return <mesh key={'pf' + i} geometry={sph} material={MAT.poof} position={[x * (1 + k), y, z]} scale={r} />;
          })}
        </group>
      )}

      {/* a magnifying glass */}
      {b.magnifier && (
        <group position={b.magnifier.p} rotation={[0, b.magnifier.ry ?? 0, 0.35]} scale={b.magnifier.s ?? 1}>
          <mesh geometry={cyl} material={MAT.rail} position={[0, -0.18, 0]} scale={[0.026, 0.28, 0.026]} />
          <mesh geometry={torus} material={MAT.chrome} position={[0, 0.08, 0]} scale={0.16} />
          <mesh geometry={circ} material={MAT.glass} position={[0, 0.08, 0]} scale={0.15} />
        </group>
      )}

      {/* calling card */}
      {b.card && (b.card.k ?? 1) > 0.02 && (
        <group position={b.card.p} rotation={[0, b.card.ry ?? 0, -0.08]} scale={b.card.k ?? 1}>
          <mesh geometry={plane} material={MAT.card} scale={[0.36, 0.5, 1]} />
        </group>
      )}
    </group>
  );
};
