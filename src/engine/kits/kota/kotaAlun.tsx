// ENGINE kit "kota": New Year's Eve sets: the town square at night ('alun'), a street-food stall ('warung'), the top of the
// clock tower ('menara'), and the fireworks themselves (Fireworks, any scene). Everything is 3D; the city around comes from the
// asset library (../assets).
//   alun:   paving, the committee stage with its banner, the 3D clock tower at the back, lamp posts, string lights, rows of
//           mortar tubes, a table of shells; shops and the city around the square
//   warung: the food cart and bench, a stove whose flame takes a colour (flame: 'plain' | 'yellow' | 'green'), jars
//   menara: the tower top deck with the big clock face, the bell, three labelled sacks; the city far below
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import type {V3} from '../../core/clock';
import {FarGround, Merged, Row, SkyDome, Skyline, StreetLamp, type Build, rng} from '../assets';

export type AlunScene = 'alun' | 'warung' | 'menara';
export type FireworkP = {p: V3; t: number; col?: 'white' | 'red' | 'green' | 'gold' | 'blue' | 'mixed'; shape?: 'ball' | 'heart'; s?: number};
export type AlunProps = {
  coin?: boolean;                           // a copper coin on the stove grate
  flame?: 'plain' | 'yellow' | 'green' | 'off';   // warung stove (coloured flames burn big: they are the clue)
  sacks?: number;                           // menara: 0..1 the three colour sacks on show
  shells?: number;                          // alun: 0..1 the shells laid out on the committee table
  fireworks?: FireworkP[];                  // bursts in the sky (t = 0..1 life of each burst)
  clock?: number;                           // the tower clock: minutes past 22:00 (0..120)
  shellOpen?: number;                       // alun: 0..1 a shell cut open on the table (paper bowl, star grains, the burst bag)
  layout?: [StarLayout, StarLayout, number];   // alun: the grains' arrangement, morphing from -> to by k (0..1)
};
export type StarLayout = 'packed' | 'ring' | 'heart';

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), sph = new THREE.SphereGeometry(0.5, 16, 12);
const plane = new THREE.PlaneGeometry(1, 1), cone = new THREE.ConeGeometry(0.5, 1, 20);
const paint = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const c = typeof document === 'undefined' ? null : document.createElement('canvas'); if (!c) return null as any;
  c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
};
const MAT = (() => {
  const t = (color: string, gloss = 0) => lookToon({color}, gloss);
  const paving = paint(256, 256, (g) => { g.fillStyle = '#5a5258'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = (y / 32 % 2) * 32; x < 256; x += 64) { g.fillStyle = ['#6e6470', '#62586a', '#7a6e76'][(x + y) % 3]; g.fillRect(x + 2, y + 2, 60, 28); } }, [16, 12]);
  const banner = paint(1024, 192, (g) => { g.fillStyle = '#c8252c'; g.fillRect(0, 0, 1024, 192); g.fillStyle = '#f2c040'; g.font = '700 92px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText('PESTA TAHUN BARU', 512, 128); g.strokeStyle = '#f2c040'; g.lineWidth = 10; g.strokeRect(12, 12, 1000, 168); });
  const clock = paint(512, 512, (g) => { g.fillStyle = '#f6ecd2'; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = '#3a2a1a'; g.stroke(); g.fillStyle = '#3a2a1a'; g.font = '700 52px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['XII', 'III', 'VI', 'IX'].forEach((n, i) => { const a = i * Math.PI / 2 - Math.PI / 2; g.fillText(n, 256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180); }); });
  const sack = (label: string, col: string) => paint(256, 256, (g) => { g.fillStyle = '#c8a878'; g.fillRect(0, 0, 256, 256); g.fillStyle = col; g.fillRect(40, 90, 176, 80); g.fillStyle = '#fff'; g.font = '700 34px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.fillText(label, 128, 145); });
  return {
    paving: lookToon({map: paving}), stage: t('#3a2a3a'), stageTop: t('#6a3a2a'), banner: new THREE.MeshBasicMaterial({map: banner}),
    tower: t('#d8c8a8'), towerDark: t('#a88a6a'), roofT: t('#8a2a2a'), clock: new THREE.MeshBasicMaterial({map: clock}), hand: t('#2a1a12'),
    lamp: t('#26242c', 1.2), bulb: new THREE.MeshBasicMaterial({color: '#ffd878'}), light: [new THREE.MeshBasicMaterial({color: '#ff5a4a'}), new THREE.MeshBasicMaterial({color: '#ffd860'}), new THREE.MeshBasicMaterial({color: '#6ae07a'}), new THREE.MeshBasicMaterial({color: '#6ab0ff'})],
    paper: t('#efe6cf'), paperEdge: t('#c9b78e'), grain: t('#4a4036'), grainRed: t('#e0302c', 1.2), bag: t('#8a5a3a'), thermos: t('#3a8aa8', 1.4), cup: t('#f2ece0', 1.2), crate: t('#9a7448'), tube: t('#4a4a54', 1.1), tubeTop: t('#1a1a20'), table: t('#7a5230'), cloth: t('#c8252c'), shell: t('#e8dcc0'),
    cart: t('#2f8a6a'), cartTop: t('#f2c040'), wood: t('#7a5230'), woodDark: t('#4a2e1c'), stove: t('#3a3a42', 1.2), pan: t('#26242c', 1.3), jar: t('#cfe8f8', 1.4),
    flamePlain: new THREE.MeshBasicMaterial({color: '#6aa8ff', transparent: true, opacity: 0.7, depthWrite: false}), flameCore: new THREE.MeshBasicMaterial({color: '#fff6dc', transparent: true, opacity: 0.85, depthWrite: false}), flameYellow: new THREE.MeshBasicMaterial({color: '#ffcc22', transparent: true, opacity: 0.72, depthWrite: false}), flameGreen: new THREE.MeshBasicMaterial({color: '#3ae0a8', transparent: true, opacity: 0.72, depthWrite: false}),
    copper: lookToon({color: '#b8653a'}, 1.6), deck: t('#8a7a68'), rail: t('#4a3a2a'), bell: t('#c8963a', 1.5), sackR: lookToon({map: sack('MERAH', '#d8352c')}), sackG: lookToon({map: sack('HIJAU', '#2f9a4a')}), sackB: lookToon({map: sack('BIRU', '#2f5ad8')}),
    spark: {white: new THREE.MeshBasicMaterial({color: '#e8e4dc'}), red: new THREE.MeshBasicMaterial({color: '#ff3a3a'}), green: new THREE.MeshBasicMaterial({color: '#3aff6a'}), gold: new THREE.MeshBasicMaterial({color: '#ffcc3a'}), blue: new THREE.MeshBasicMaterial({color: '#4a8aff'})} as Record<string, THREE.Material>,
  };
})();
/** the night sky with stars */
const NightSky = () => <SkyDome kind="night" p={[0, 0, 4]} />;
/** flame sprite texture: a teardrop with a white core, the flame colour, a fading tip */
const flameSprites = new Map<string, THREE.SpriteMaterial>();
const flameSprite = (kind: string) => {
  let m = flameSprites.get(kind); if (m) return m;
  const col = kind === 'yellow' ? [255, 204, 34] : kind === 'green' ? [58, 224, 168] : [106, 168, 255];
  const tx = paint(128, 256, (g) => {
    const shape = () => { g.beginPath(); g.moveTo(64, 6); g.bezierCurveTo(86, 70, 120, 140, 110, 196); g.bezierCurveTo(100, 246, 28, 246, 18, 196); g.bezierCurveTo(8, 140, 42, 70, 64, 6); g.closePath(); };
    const gr = g.createRadialGradient(64, 200, 4, 64, 170, 130); gr.addColorStop(0, 'rgba(255,252,236,1)'); gr.addColorStop(0.3, `rgba(${col},0.95)`); gr.addColorStop(0.8, `rgba(${col},0.55)`); gr.addColorStop(1, `rgba(${col},0)`);
    shape(); g.fillStyle = gr; g.fill();
  });
  m = new THREE.SpriteMaterial({map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}); flameSprites.set(kind, m); return m;
};
const SIGNS = ['SALE', 'DISKON', 'PROMO', '2027'];
/** street lamps seen from high up: dots of light along the streets */
const lampsBelow = (b: Build) => { const r = rng(3); for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) if (r() < 0.8) b.box('#d8a850', [i * 9 + (j % 2) * 2, -22.6, j * 9], [0.5, 0.5, 0.5], undefined, 'glow'); for (let i = -7; i <= 7; i += 2) { b.box('#3a3e58', [i * 9, -23.9, 0], [3, 0.1, 140]); b.box('#3a3e58', [0, -23.88, i * 9], [140, 0.1, 3]); } };

/** the star grains of an opened shell: 30 grains, packed in three rings round the burst bag, or set in a ring / a heart */
const GRAINS = 30;
const grainAt = (i: number, L: StarLayout): [number, number] => {
  if (L === 'ring') { const a = (i / GRAINS) * Math.PI * 2; return [0.27 * Math.cos(a), 0.27 * Math.sin(a)]; }
  if (L === 'heart') { const a = (i / GRAINS) * Math.PI * 2; return [0.285 * Math.sin(a) ** 3, -0.0175 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.95 - 0.03]; }
  const rings: [number, number][] = [[0.14, 8], [0.21, 10], [0.28, 12]]; let j = i;
  for (const [r, n] of rings) { if (j < n) { const a = (j / n) * Math.PI * 2 + r * 3; return [r * Math.cos(a), r * Math.sin(a)]; } j -= n; }
  return [0, 0];
};

const Lamp: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <mesh geometry={cyl} material={MAT.lamp} position={[0, 1.5, 0]} scale={[0.08, 3.0, 0.08]} castShadow />
    <mesh geometry={sph} material={MAT.bulb} position={[0, 3.05, 0]} scale={0.32} />
  </group>
);
const StringLights: React.FC<{a: V3; b: V3; n?: number}> = ({a, b, n = 18}) => (
  <group>{Array.from({length: n}, (_, i) => { const u = i / (n - 1); return <mesh key={i} geometry={sph} material={MAT.light[i % 4]} position={[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.35 * Math.sin(Math.PI * u), a[2] + (b[2] - a[2]) * u]} scale={0.09} />; })}</group>
);
/** the clock tower (3D): shaft, clock faces, a pointed roof; hands show minutes past 22:00 */
const ClockTower: React.FC<{p: V3; clock: number}> = ({p, clock}) => {
  const mins = clock % 60, hours = 22 + Math.floor(clock / 60);
  return <group position={p}>
    <mesh geometry={box} material={MAT.tower} position={[0, 5, 0]} scale={[2.2, 10, 2.2]} castShadow receiveShadow />
    {[1.5, 4, 6.5].map((y) => <mesh key={y} geometry={box} material={MAT.towerDark} position={[0, y, 0]} scale={[2.3, 0.18, 2.3]} />)}
    <mesh geometry={plane} material={MAT.clock} position={[0, 8.4, 1.11]} scale={[1.7, 1.7, 1]} />
    <mesh geometry={box} material={MAT.hand} position={[0, 8.4, 1.13]} rotation={[0, 0, -mins / 60 * Math.PI * 2]} scale={[0.05, 0.7, 0.02]} />
    <mesh geometry={box} material={MAT.hand} position={[0, 8.4, 1.14]} rotation={[0, 0, -((hours % 12) + mins / 60) / 12 * Math.PI * 2]} scale={[0.07, 0.45, 0.02]} />
    <mesh geometry={cone} material={MAT.roofT} position={[0, 11.1, 0]} scale={[3.0, 2.2, 3.0]} castShadow />
  </group>;
};
/** a firework burst: sparks on a sphere (or a heart outline), expanding and falling as t goes 0..1 */
export const Fireworks: React.FC<{list: FireworkP[]}> = ({list}) => (
  <group>{list.map((fw, j) => {
    const t = Math.max(0, Math.min(1, fw.t)), r = (fw.s ?? 1) * (0.3 + 2.6 * Math.sqrt(t)), fade = 1 - Math.max(0, (t - 0.65) / 0.35), N = fw.shape === 'heart' ? 40 : 46;
    if (fade <= 0.02) return null;
    const cols = fw.col === 'mixed' ? ['red', 'green', 'gold', 'blue'] : [fw.col ?? 'white'];
    return <group key={j} position={fw.p}>{Array.from({length: N}, (_, i) => {
      let x: number, y: number, z: number;
      if (fw.shape === 'heart') { const a = (i / N) * Math.PI * 2; x = 16 * Math.sin(a) ** 3 / 16; y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; z = 0; }
      else { const u = (i + 0.5) / N, ph = Math.acos(1 - 2 * u), th = i * 2.39996; x = Math.sin(ph) * Math.cos(th); y = Math.cos(ph); z = Math.sin(ph) * Math.sin(th) * 0.6; }
      return <mesh key={i} geometry={sph} material={MAT.spark[cols[i % cols.length]]} position={[x * r, y * r - 1.2 * t * t, z * r]} scale={0.09 * fade * (fw.s ?? 1)} />;
    })}</group>;
  })}</group>
);

export const AlunSet: React.FC<{scene: AlunScene; a: AlunProps; f: number; mood?: number}> = ({scene, a, f}) => {
  if (scene === 'alun') return <group>
    <NightSky />
    <mesh geometry={box} material={MAT.paving} position={[0, -0.06, 6]} scale={[44, 0.12, 30]} receiveShadow />
    <FarGround col="#4a4658" pattern="paving" />
    <Row p={[0, 0, -15]} of="shop" x0={-34} x1={34} floors={[2, 3]} night seed={7} signs={['TOKO KAIN', 'KOPI', 'BUKU', 'KUE & ROTI']} cast={false} />
    {[-1, 1].map((s) => <Row key={'r' + s} p={[s * 19, 0, 0]} ry={-s * Math.PI / 2} of="shop" x0={-14} x1={16} floors={[2, 3]} night seed={9 + s} signs={['ROTI', 'SEPATU', 'BUSANA']} cast={false} />)}
    <Skyline r0={36} r1={76} n={50} night signs={SIGNS} monument={-0.3} seed={7} />
    <ClockTower p={[5.5, 0, -6]} clock={a.clock ?? 0} />
    {/* the committee stage */}
    <mesh geometry={box} material={MAT.stage} position={[-2.5, 0.4, -1.5]} scale={[6, 0.8, 3]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.stageTop} position={[-2.5, 0.82, -1.5]} scale={[6.1, 0.05, 3.1]} />
    <mesh geometry={plane} material={MAT.banner} position={[-2.5, 3.3, -2.9]} scale={[5.4, 1.0, 1]} />
    {[-5.3, 0.3].map((x) => <mesh key={x} geometry={cyl} material={MAT.lamp} position={[x, 1.9, -2.95]} scale={[0.07, 3.8, 0.07]} />)}
    {/* lamp posts and string lights over the square */}
    {[[-6.5, 0, 3], [6.5, 0, 3], [-6.5, 0, 9], [6.5, 0, 9]].map((p, i) => <Lamp key={i} p={p as V3} />)}
    <StringLights a={[-6.5, 3.0, 3]} b={[6.5, 3.0, 3]} /><StringLights a={[-6.5, 3.0, 9]} b={[6.5, 3.0, 9]} />
    {/* the mortar tubes and the committee table of shells */}
    {Array.from({length: 10}, (_, i) => <group key={i} position={[1.8 + (i % 5) * 0.45, 0, -0.6 - Math.floor(i / 5) * 0.45]}>
      <mesh geometry={cyl} material={MAT.tube} position={[0, 0.35, 0]} scale={[0.22, 0.7, 0.22]} castShadow /><mesh geometry={cyl} material={MAT.tubeTop} position={[0, 0.71, 0]} scale={[0.17, 0.02, 0.17]} />
    </group>)}
    <mesh geometry={box} material={MAT.table} position={[-4.4, 0.42, 2.2]} scale={[1.8, 0.06, 0.9]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.cloth} position={[-4.4, 0.24, 2.2]} scale={[1.82, 0.36, 0.92]} />
    {(a.shells ?? 0) > 0.02 && (((a.shellOpen ?? 0) > 0.02) ? [0, 1] : [0, 1, 2, 3]).map((i) => <mesh key={i} geometry={sph} material={MAT.shell} position={[-5.0 + i * 0.4, 0.55, 2.2]} scale={0.22 * (a.shells ?? 0)} castShadow />)}
    {(a.shellOpen ?? 0) > 0.02 && (() => { const o = a.shellOpen ?? 0, [L0, L1, lk] = a.layout ?? ['packed', 'packed', 0], u = lk * lk * (3 - 2 * lk);
      return <group position={[-4.0, 0.7, 2.0]} rotation={[1.1, 0, 0]} scale={o}>
        <mesh geometry={cyl} material={MAT.paperEdge} position={[0, -0.01, 0]} scale={[0.7, 0.03, 0.7]} castShadow />
        <mesh geometry={cyl} material={MAT.paper} position={[0, 0.012, 0]} scale={[0.64, 0.03, 0.64]} />
        {Array.from({length: GRAINS}, (_, i) => { const A = grainAt(i, L0), B = grainAt(i, L1); return <mesh key={i} geometry={sph} material={L1 === 'heart' && u > 0.5 ? MAT.grainRed : MAT.grain} position={[A[0] + (B[0] - A[0]) * u, 0.05, A[1] + (B[1] - A[1]) * u]} scale={0.05} castShadow />; })}
        <mesh geometry={sph} material={MAT.bag} position={[0, 0.07, 0]} scale={[0.15, 0.1, 0.15]} castShadow />
      </group>; })()}
    {a.fireworks && <Fireworks list={a.fireworks} />}
  </group>;
  if (scene === 'warung') return <group>
    <NightSky />
    <mesh geometry={box} material={MAT.paving} position={[0, -0.06, 6]} scale={[30, 0.12, 22]} receiveShadow />
    <FarGround col="#4a4658" pattern="paving" />
    <Row p={[0, 0, -5.5]} of="shop" x0={-30} x1={30} floors={[2, 3]} night seed={11} signs={['KOPI', 'APOTEK', 'BUKU', 'JAHIT']} cast={false} />
    <Skyline r0={34} r1={74} n={46} night signs={SIGNS} seed={7} />
    {[-9, 9].map((x) => <StreetLamp key={x} p={[x, 0, -2.6]} />)}
    {/* the food cart: body, counter, roof, the stove with its flame, jars of salt and coins */}
    <mesh geometry={box} material={MAT.cart} position={[0, 0.5, 1.6]} scale={[2.6, 1.0, 1.0]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.wood} position={[0, 1.02, 1.6]} scale={[2.7, 0.06, 1.1]} receiveShadow />
    <mesh geometry={box} material={MAT.cartTop} position={[0, 2.5, 1.5]} scale={[3.0, 0.1, 1.5]} castShadow />
    {[-1.3, 1.3].map((x) => <mesh key={x} geometry={cyl} material={MAT.woodDark} position={[x, 1.75, 1.1]} scale={[0.06, 1.5, 0.06]} />)}
    <mesh geometry={box} material={MAT.stove} position={[0.4, 1.12, 1.6]} scale={[0.6, 0.14, 0.45]} />
    {a.flame !== 'off' && (() => { const big = a.flame === 'yellow' || a.flame === 'green' ? 1.8 : 1; return <group>
      {/* a flame: two camera-facing teardrop sprites (white core, coloured body, fading tip) that flicker */}
      {[0, 1].map((i) => { const ph = f * (0.7 + i * 0.23) + i * 1.7, sc = big * (1 + 0.08 * Math.sin(ph));
        return <sprite key={i} material={flameSprite(a.flame ?? 'plain')} position={[0.4 + 0.02 * Math.sin(ph * 1.3) * big, 1.17 + 0.19 * sc * (i ? 0.8 : 1), 1.6 + i * 0.01]} scale={[0.2 * sc * (i ? 0.7 : 1), 0.4 * sc * (i ? 0.8 : 1), 1]} />; })}
      {big > 1 && [0, 1, 2, 3].map((i) => { const u = ((f * 0.03 + i * 0.25) % 1); return <mesh key={'sp' + i} geometry={sph} material={a.flame === 'yellow' ? MAT.flameYellow : MAT.flameGreen} position={[0.4 + 0.12 * Math.sin(i * 2 + f * 0.1), 1.4 + u * 0.8, 1.6 + 0.08 * Math.cos(i * 3)]} scale={0.03 * (1 - u)} />; })}
      {a.coin && <mesh geometry={cyl} material={MAT.copper} position={[0.4, 1.205, 1.6]} scale={[0.12, 0.02, 0.12]} />}
    </group>; })()}
    {[-0.8, -0.5].map((x, i) => <mesh key={x} geometry={cyl} material={MAT.jar} position={[x, 1.2, 1.55]} scale={[0.16, 0.3, 0.16]} />)}
    <mesh geometry={box} material={MAT.woodDark} position={[0, 0.25, 3.0]} scale={[2.2, 0.08, 0.4]} castShadow />
    {[-0.9, 0.9].map((x) => <mesh key={x} geometry={box} material={MAT.woodDark} position={[x, 0.12, 3.0]} scale={[0.08, 0.24, 0.35]} />)}
    {[[-4, 0, 3], [4, 0, 3]].map((p, i) => <Lamp key={i} p={p as V3} />)}
    <StringLights a={[-1.5, 2.45, 2.25]} b={[1.5, 2.45, 2.25]} n={10} />
  </group>;
  // menara: the tower top deck; the city lies 24 m below
  return <group>
    <NightSky />
    <mesh geometry={box} material={MAT.deck} position={[0, -0.06, 3]} scale={[7, 0.12, 6]} receiveShadow />
    <FarGround col="#2a2c48" y={-24} /><Merged id="lampsBelow" build={lampsBelow} cast={false} />
    <mesh geometry={box} material={MAT.tower} position={[0, -12.2, 3]} scale={[6.6, 24, 5.6]} />
    <Skyline r0={24} r1={74} n={60} h={[12, 27]} y={-24} night signs={SIGNS} monument={0.35} seed={7} />
    {[[-3.5, 3], [3.5, 3]].map(([x, z], i) => <mesh key={i} geometry={box} material={MAT.rail} position={[x, 0.5, z]} scale={[0.1, 1.0, 6]} />)}
    {/* no rail on the camera side: the deck is open towards the lens (a cut-away), so nothing stands between the lens and the cast */}
    {/* low parapet at the back (the night city and sky stay in view), the clock face on its own pillar, the bell hung in a wooden yoke */}
    <mesh geometry={box} material={MAT.tower} position={[0, 0.5, 0.1]} scale={[7, 1.0, 0.3]} receiveShadow />
    <mesh geometry={box} material={MAT.towerDark} position={[-2.2, 1.4, 0.1]} scale={[1.4, 2.8, 0.5]} castShadow />
    <mesh geometry={plane} material={MAT.clock} position={[-2.2, 2.0, 0.37]} scale={[1.2, 1.2, 1]} />
    {[0.9, 2.3].map((x) => <mesh key={x} geometry={box} material={MAT.woodDark} position={[x, 1.4, 1.0]} scale={[0.14, 2.8, 0.14]} castShadow />)}
    <mesh geometry={box} material={MAT.woodDark} position={[1.6, 2.75, 1.0]} scale={[1.6, 0.16, 0.18]} />
    <mesh geometry={cone} material={MAT.bell} position={[1.6, 2.2, 1.0]} scale={[0.8, 0.9, 0.8]} castShadow />
    {/* a bench at the tower top, a crate beside it with a thermos and two cups: where the thief sits */}
    <mesh geometry={box} material={MAT.woodDark} position={[2.1, 0.4, 2.2]} scale={[1.3, 0.1, 0.5]} castShadow receiveShadow />
    {[1.55, 2.65].map((x) => <mesh key={x} geometry={box} material={MAT.woodDark} position={[x, 0.17, 2.2]} scale={[0.1, 0.34, 0.45]} />)}
    {/* backrest: two rails on posts, so the bench reads as a seat */}
    {[0.68, 0.9].map((y) => <mesh key={y} geometry={box} material={MAT.woodDark} position={[2.1, y, 1.98]} scale={[1.3, 0.12, 0.05]} castShadow />)}
    {[1.5, 2.7].map((x) => <mesh key={'b' + x} geometry={box} material={MAT.woodDark} position={[x, 0.72, 1.98]} scale={[0.07, 0.56, 0.06]} />)}
    <mesh geometry={box} material={MAT.crate} position={[3.05, 0.2, 2.3]} scale={[0.5, 0.4, 0.5]} castShadow receiveShadow />
    <mesh geometry={cyl} material={MAT.thermos} position={[3.0, 0.62, 2.3]} scale={[0.16, 0.44, 0.16]} castShadow />
    {[0, 1].map((i) => <mesh key={i} geometry={cyl} material={MAT.cup} position={[3.15 - i * 0.22, 0.44, 2.45 + i * 0.05]} scale={[0.1, 0.09, 0.1]} />)}
    {(a.sacks ?? 0) > 0.02 && [MAT.sackR, MAT.sackG, MAT.sackB].map((m, i) => <mesh key={i} geometry={box} material={m} position={[-0.2 + i * 0.65, 0.3 * (a.sacks ?? 0), 2.2]} scale={[0.55, 0.6 * (a.sacks ?? 0), 0.4]} castShadow />)}
    {a.fireworks && <Fireworks list={a.fireworks} />}
  </group>;
};
