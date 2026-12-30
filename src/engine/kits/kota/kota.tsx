// ENGINE kit "kota": a modern Indonesian city, reusable for any present-day story. Scenes share one world origin: the action zone is x -5..5, z 4..9 (camera at +z), ground y = 0.
//   mall    - atrium with shop fronts (Ring), a big plastic Christmas tree under fake snow
//   office  - a flat with a desk: desk, door with a letter slot
//   home    - a family living room: sofa, coffee table (nastar box), small tree, window to the city (night variant)
//   terrace - the front terrace under a tin eave (rain, hail)
//   roof    - an office rooftop: parapet, water tank, antenna, the skyline
//   harbor  - the old harbour: wooden quay, bollards, one 3D pinisi, painted schooners behind
//   sky     - the balloon climb: no ground, cloud Ring + cloud cards; `alt` (km) cools the sky and grows ice crystals
//   field   - a city field in the rain, skyline behind
//   pasar / stasiun / kereta / gang - small-town scenes and cats, in kotaTown.tsx
// Rule: 3D only for what characters touch; walls, skylines and clutter are layer2d. People are rigs (kotaExtras), never painted rows near the camera.
import React from 'react';
import * as THREE from 'three';
import {lookToon, type Tod} from '../../look/look';
import type {V3} from '../../core/clock';
import {Card, Ring, Bubble} from '../layer2d/layer2d';
import * as P2 from '../layer2d/paint2d';
import {TownSet, TOWN_CROWDS, type CrowdCard, type TownScene, type CatP} from './kotaTown';
import {RumahSet, rumahSupports, type RumahProps} from './kotaRumah';
import {AlunSet, Fireworks, type AlunScene, type AlunProps} from './kotaAlun';
import type {PersonP} from '../../chars/rig';
import {EXTRAS} from '@cast/cast';
import {FORMAT} from '@story/format';
import {FOLK} from '../../chars/folk';
import {crowdLife, crowdSince, placeCrowd, type Zone} from '../../core/crowd';

export type KotaScene = 'mall' | 'office' | 'home' | 'terrace' | 'roof' | 'harbor' | 'sky' | 'field' | TownScene | AlunScene;   // TownScene: kotaTown.tsx; AlunScene: kotaAlun.tsx
export type KotaProps = {
  scene: KotaScene;
  crowd?: 'painted' | 'rig';                           // town scenes: 'rig' = no painted people, stage kotaExtras instead (new work: always). Absent = painted rows, as old acts have them
  dusk?: boolean;                                      // town scenes: evening sky
  kioskEmpty?: boolean;                                // pasar: the perfume kiosk stripped bare
  motor?: {p: V3; ry?: number; lean?: number; wheel?: number};   // the ojek motorbike
  cats?: CatP[];                                       // any number of cats (kotaTown catTrail / catSea)
  rumah?: RumahProps;                                  // living room + kitchen corner (kotaRumah.tsx), the yard behind the terrace, fridge and small props
  alun?: AlunProps;                                    // scenes 'alun' | 'warung' | 'menara' (kotaAlun.tsx)
  night?: boolean;
  letter?: {p: V3; ry?: number; k?: number; lines?: string[]};   // a handwritten letter, open = readable sheet; lines = your text
  nastar?: {p: V3; k?: number};                        // a box of nastar cookies
  thermo?: {p: V3; t: number; s?: number};             // a big thermometer showing t degrees C
  balloon?: {p: V3; k?: number};                       // weather balloon; p = the payload hook (a person can hang below it)
  alt?: number;                                        // sky: altitude in km (0..5): the city below shrinks away, the cloud deck comes down, fog inside the cloud
  crystals?: {c: V3; k: number; r?: number};           // ice crystals growing around c: k 0..1 = size, r = spread radius
  crystal?: {p: V3; s?: number; melt?: number};        // one big six-armed crystal (melt 0..1 -> a water drop)
  rain?: number;                                       // 0..1
  steam?: number;                                      // 0..1 water vapour puffs rising off the sea (harbor) and growing into cloud
  umbrella?: {p: V3; flip?: number; tilt?: number; grey?: boolean; shut?: number};    // an umbrella; p = the hand; flip 0..1 = blown inside out
  pellet?: {p: V3; melt?: number};                     // one hailstone on a palm; melt 0..1 -> a small water drop
  hail?: number;                                       // 0..1 white pellets bouncing on the ground
  tower?: {p: V3; ice?: number; sticker?: boolean};    // the cardboard 'atmosphere' tower; ice 0..1 = the cube's height (1 top, 0 floor)
  map?: {p: V3; k?: number; pin?: number};            // Indonesia map board; pin 0..1 = Puncak Jaya marker
  thermos?: {p: V3; open?: number};
  paperSnow?: number;                                  // 0..1 paper snowflakes falling over the yard
  fakeSnow?: number;                                   // 0..1 styrofoam flakes in the mall
  card?: {p: V3; ry?: number; k?: number; lines?: string[]; red?: boolean; style?: 'cream' | 'red' | 'grey'; title?: string};   // a calling / visiting card: title + lines are yours (nothing is printed by default)
  card2?: {p: V3; ry?: number; k?: number; lines?: string[]; red?: boolean; style?: 'cream' | 'red' | 'grey'; title?: string};   // a second card on screen
  tree?: boolean;
  /** comic balloons and sound effects (layer2d Bubble): k pops each in */
  bubbles?: {p: V3; text: string; kind?: 'say' | 'think' | 'sfx'; h?: number; k?: number}[];
  calendar?: {p: V3; ry?: number; circle?: number; s?: number};    // DESEMBER wall calendar; circle 0..1 draws the red ring round the 24th
  note?: {p: V3; ry?: number; k?: number; n?: number; title?: string; lines?: string[]};   // an open notebook; n = how many of its (up to 3) lines are written
};

const INK = '#241726';
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement, rep = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function paint(w: number, h: number, f: (g: CanvasRenderingContext2D) => void, rep = false) { const c = cv(w, h); f(c.getContext('2d')!); return tex(c, rep); }
const FONT = '"Archivo Black", Impact, sans-serif';

const tiles = (a: string, b: string) => paint(256, 256, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.fillStyle = (x + y) % 128 ? b : a; g.fillRect(x + 2, y + 2, 60, 60); }
  g.strokeStyle = 'rgba(36,23,38,.18)'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
}, true);
/** v2: brick courses with mortar and colour variation; corrugated tin with highlights */
const bricks = () => paint(256, 256, (g) => {
  g.fillStyle = '#e8d8c0'; g.fillRect(0, 0, 256, 256);
  let s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32 % 2) * -32; x < 256; x += 64) { g.fillStyle = ['#c8653e', '#b85a36', '#d07448', '#a8502e'][Math.floor(r() * 4)]; g.fillRect(x + 3, y + 3, 58, 26); }
}, true);
const tinTex = () => paint(256, 256, (g) => {
  for (let x = 0; x < 256; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#7a8492'); gr.addColorStop(0.5, '#c8d0da'); gr.addColorStop(1, '#7a8492'); g.fillStyle = gr; g.fillRect(x, 0, 16, 256); }
  g.fillStyle = 'rgba(150,80,40,.25)'; for (let i = 0; i < 12; i++) g.fillRect((i * 53) % 256, (i * 97) % 256, 10, 30);
}, true);
const planks = () => paint(256, 256, (g) => {
  g.fillStyle = '#5a3c26'; g.fillRect(0, 0, 256, 256);   // v2: darker, weathered dock planks (B2 lacked darks)
  for (let y = 0; y < 256; y += 32) { g.fillStyle = (y / 32) % 2 ? '#4a2e1c' : '#6e4a2e'; g.fillRect(0, y + 2, 256, 28); g.fillStyle = 'rgba(36,23,38,.3)'; g.fillRect(0, y, 256, 3); }
}, true);
const grass = () => paint(256, 256, (g) => {
  g.fillStyle = '#6a9a4a'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 400; i++) { g.fillStyle = i % 2 ? '#5a8a3e' : '#7aaa56'; g.fillRect((i * 37) % 256, (i * 91) % 256, 3, 9); }
}, true);
const letterTex = (lines: string[]) => paint(512, 640, (g) => {
  g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 512, 640); g.strokeStyle = '#b8c8e0'; g.lineWidth = 2;
  for (let y = 80; y < 640; y += 44) { g.beginPath(); g.moveTo(20, y); g.lineTo(492, y); g.stroke(); }
  g.fillStyle = '#3a6ad8'; g.font = '700 58px "Comic Sans MS", "Marker Felt", sans-serif'; g.textAlign = 'left';
  lines.forEach((l, i) => g.fillText(l, 40 + (i % 2) * 8, 190 + i * 88));
});
const calTex = (circle: boolean) => paint(512, 640, (g) => {
  g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 512, 640); g.fillStyle = '#c8352c'; g.fillRect(0, 0, 512, 120);
  g.fillStyle = '#fff'; g.font = `900 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DESEMBER', 256, 62);
  g.font = '700 40px sans-serif'; g.fillStyle = INK;
  for (let d = 1; d <= 31; d++) { const i = d + 0, c = i % 7, row = Math.floor(i / 7); g.fillText(String(d), 40 + c * 72, 175 + row * 90); }
  if (circle) { g.strokeStyle = '#c8352c'; g.lineWidth = 12; g.beginPath(); g.ellipse(40 + 3 * 72, 175 + 3 * 90, 48, 38, -0.1, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, 502, 630);
});
const noteTex = (n: number, title: string, lines: string[]) => paint(640, 420, (g) => {
  g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 640, 420); g.fillStyle = 'rgba(36,23,38,.25)'; g.fillRect(316, 0, 8, 420);
  g.strokeStyle = '#b8c8e0'; g.lineWidth = 2; for (let y = 70; y < 420; y += 50) { g.beginPath(); g.moveTo(10, y); g.lineTo(630, y); g.stroke(); }
  g.fillStyle = INK; g.font = '700 38px "Marker Felt", "Comic Sans MS", sans-serif'; g.textAlign = 'left';
  g.fillText(title, 30, 55);
  lines.slice(0, n).forEach((l, i) => g.fillText(l, 30 + (i > 1 ? 320 : 0), 160 + (i > 1 ? -50 : i * 100)));
  g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, 632, 412);
});
const calMat = new Map<number, THREE.Material>(), textMat = new Map<string, THREE.Material>();
/** one material per written text */
const byText = (kind: string, lines: string[], mk: (l: string[]) => THREE.Texture) => { const key = kind + '|' + lines.join('|'); let x = textMat.get(key); if (!x) { x = new THREE.MeshBasicMaterial({map: mk(lines), side: THREE.DoubleSide}); textMat.set(key, x); } return x; };
const cached = (m: Map<number, THREE.Material>, k: number, mk: () => THREE.Texture) => { let x = m.get(k); if (!x) { x = new THREE.MeshBasicMaterial({map: mk(), side: THREE.DoubleSide}); m.set(k, x); } return x; };
const nastarTex = () => paint(512, 256, (g) => {
  g.fillStyle = '#c8352c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#f2c060'; g.font = `900 70px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NASTAR', 256, 128);
  g.strokeStyle = INK; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246);
});
const thermoCache = new Map<number, THREE.Material>();
const thermoMat = (t: number) => {
  const k = Math.round(t); if (thermoCache.has(k)) return thermoCache.get(k)!;
  const m = new THREE.MeshBasicMaterial({map: paint(256, 128, (g) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, 256, 128); g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120);
    g.fillStyle = k <= 0 ? '#2f5fb0' : k >= 30 ? '#c8352c' : INK; g.font = `900 72px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${k}°C`, 128, 68); })});
  thermoCache.set(k, m); return m;
};
const mapTex = () => paint(1024, 512, (g) => {
  g.fillStyle = '#9cc8e4'; g.fillRect(0, 0, 1024, 512);
  const isl = (pts: number[], col = '#7aaa56') => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); };
  isl([60, 120, 200, 210, 290, 330, 250, 350, 150, 250, 70, 170]);            // Sumatra
  isl([300, 370, 470, 380, 520, 400, 330, 405]);                              // Jawa
  isl([340, 120, 470, 100, 520, 200, 470, 300, 380, 290, 330, 200]);          // Kalimantan
  isl([560, 160, 610, 150, 600, 230, 650, 300, 590, 290, 570, 230]);          // Sulawesi
  isl([760, 210, 990, 230, 1000, 360, 860, 380, 780, 300]);                   // Papua
  g.fillStyle = INK; g.font = `900 40px ${FONT}`; g.fillText('INDONESIA', 40, 470);
  g.beginPath(); g.arc(400, 385, 9, 0, Math.PI * 2); g.fillStyle = '#c8352c'; g.fill(); g.font = `700 26px ${FONT}`; g.fillText('Jakarta', 370, 440);
});
/** calling cards: cream, red or grey; `title` big, `lines` under it (both yours, empty by default) */
type CardStyle = 'cream' | 'red' | 'grey';
const cardTex = (lines: string[] = [], style: CardStyle = 'cream', title = '') => paint(512, 320, (g) => {
  const C = {cream: ['#fbf6e8', '#e8c040', '#c8352c', INK], red: ['#c8352c', '#e8c040', '#fbf3e0', '#f2d060'], grey: ['#8a8890', '#d8d6de', '#f4f2f6', '#f4f2f6']}[style];
  g.fillStyle = C[0]; g.fillRect(0, 0, 512, 320); g.strokeStyle = C[1]; g.lineWidth = 12; g.strokeRect(10, 10, 492, 300);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(28, 28, 456, 264);
  g.textAlign = 'center';
  if (title) { g.fillStyle = C[2]; g.font = `900 ${title.length > 3 ? 64 : 92}px ${FONT}`; g.fillText(title, 256, 120); }
  g.fillStyle = C[3]; g.font = `700 ${lines.some((l) => l.length > 24) ? 24 : 30}px ${FONT}`; lines.forEach((l, i) => g.fillText(l, 256, (title ? 190 : 120) + i * 44));
});
const cardMats = new Map<string, THREE.Material>();
const cardMat = (lines?: string[], red?: boolean, style?: CardStyle, title?: string) => {
  const st: CardStyle = style ?? (red ? 'red' : 'cream');
  const key = `${st}|${title ?? ''}|${(lines ?? []).join('|')}`; let m = cardMats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({map: cardTex(lines, st, title ?? ''), side: THREE.DoubleSide}); cardMats.set(key, m); }
  return m;
};

const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18), sph = new THREE.SphereGeometry(0.5, 16, 12);
const cone = new THREE.ConeGeometry(0.5, 1, 18), plane = new THREE.PlaneGeometry(1, 1);

const MAT = (() => {
  if (typeof document === 'undefined') return null as any;
  const toon = (o: THREE.MeshToonMaterialParameters, gloss = 0) => lookToon(o, gloss);
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o);
  const mallFloor = tiles('#efe6d2', '#d8ccb4'); mallFloor.repeat.set(10, 8);
  const homeFloor = tiles('#9a5a32', '#7e4626');   // warm dark wood (v2: the pale floor read flat) homeFloor.repeat.set(8, 6);
  const roof = tiles('#6e6862', '#8a8278');   // v2: darker, two-tone rooftop tiles (the pale roof failed LOOK contrast) roof.repeat.set(10, 8);
  const pl = planks(); pl.repeat.set(4, 8);
  const gr = grass(); gr.repeat.set(20, 14);
  const br = bricks(); br.repeat.set(10, 6); const tn = tinTex(); tn.repeat.set(14, 4);
  return {
    mallFloor: toon({map: mallFloor}), homeFloor: toon({map: homeFloor}), roof: toon({map: roof}), planks: toon({map: pl}), grass: toon({map: gr}),
    concrete: toon({color: '#7e766c'}), parapet: toon({map: br}), metal: toon({color: '#8a8e98'}, 1.2), tank: toon({color: '#3a6a9a'}, 1.1),
    pine: toon({color: '#2f7a4a'}), pineDark: toon({color: '#21603a'}), trunk: toon({color: '#6a4526'}), star: toon({color: '#f2c040', emissive: '#4a3008'}, 1.4),
    bauble: [toon({color: '#d8352c'}, 1.4), toon({color: '#f2c040'}, 1.4), toon({color: '#3a7ad8'}, 1.4), toon({color: '#f4ead6'}, 1.4)],
    snow: toon({color: '#ffffff'}), wood: toon({color: '#7a5230'}), woodDark: toon({color: '#4a2e1c'}), sofa: toon({color: '#2f6f73'}), sofaDark: toon({color: '#245a5e'}),
    tin: toon({map: tn}, 1.3), brick: toon({map: br}), hull: toon({color: '#2f6f73'}), hullTrim: toon({color: '#e2a640'}), sail: toon({color: '#f4ead6'}),
    umbrellaGrey: toon({color: '#8a8896'}), balloon: toon({color: '#f4f2ee'}, 1.5), payload: toon({color: '#e2a640'}), string: toon({color: '#3a3a40'}),
    ice: basic({color: '#e8f6ff'}), iceEdge: basic({color: '#9ad0f0'}), drop: toon({color: '#7ab8e8'}, 1.3),
    rain: basic({color: '#cfe4f4', transparent: true, opacity: 0.55, depthWrite: false}), cloud: toon({color: '#fbf2e2'}), steam: basic({color: '#f4f8fc', transparent: true, opacity: 0.45, depthWrite: false}),
    cardboard: toon({color: '#c8a070'}), cardboardDark: toon({color: '#a8804e'}), sticker: toon({color: '#3a7ad8'}),
    thermos: toon({color: '#c8352c'}, 1.2), paper: basic({color: '#ffffff', side: THREE.DoubleSide}), styro: basic({color: '#ffffff'}),
    nastar: toon({map: nastarTex()}), map: basic({map: mapTex(), side: THREE.DoubleSide}),
    card: basic({map: cardTex(), side: THREE.DoubleSide}), glass: basic({color: '#cfe8f8', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false}),
    pin: basic({color: '#c8352c'}), red: toon({color: '#c8352c'}),
  };
})();

const D = {
  mall: P2.mallAtrium(3), city: P2.jakartaSkyline(5), cityNight: P2.jakartaSkyline(5, true),
  home: P2.homeWall(2), homeNight: P2.homeWall(2, true), office: P2.homeWall(9, true), harbor: P2.harborKelapa(4),
  skyLow: P2.cloudSky(6, 0), skyHigh: P2.cloudSky(6, 1),
  officeStuff: P2.officeStuff(4), pots: P2.potPlants(5, 5), potsB: P2.potPlants(11, 3),
  palm: P2.palm(3), palmB: P2.palm(8), shelf: P2.shelf(2), shelfB: P2.shelf(7),
};

// ---------- props ----------
const XmasTree: React.FC<{p: V3; s?: number; snow?: boolean}> = ({p, s = 1, snow = true}) => (
  <group position={p} scale={s}>
    <mesh geometry={cyl} material={MAT.trunk} position={[0, 0.3, 0]} scale={[0.25, 0.6, 0.25]} />
    {[[0.9, 1.9, 1.6], [1.6, 1.5, 1.25], [2.3, 1.2, 0.9]].map(([y, h, r], i) => (
      <group key={i}><mesh geometry={cone} material={i % 2 ? MAT.pineDark : MAT.pine} position={[0, y, 0]} scale={[r * 2, h, r * 2]} castShadow />
        {snow && <mesh geometry={cone} material={MAT.snow} position={[0, y + h * 0.36, 0]} scale={[r * 0.7, h * 0.3, r * 0.7]} />}</group>
    ))}
    {Array.from({length: 14}, (_, i) => { const a = i * 2.4, y = 0.6 + (i % 7) * 0.32, r = 0.95 - (i % 7) * 0.12;
      return <mesh key={'b' + i} geometry={sph} material={MAT.bauble[i % 4]} position={[Math.cos(a) * r, y, Math.sin(a) * r]} scale={0.16} />; })}
    <mesh geometry={sph} material={MAT.star} position={[0, 3.05, 0]} scale={[0.28, 0.32, 0.12]} />
    {snow && <mesh geometry={sph} material={MAT.snow} position={[0, 0.02, 0]} scale={[2.6, 0.18, 2.6]} />}
  </group>
);
/** one six-armed snow crystal (flat, facing the camera), melt 0..1 shrinks the arms into a blue water drop */
const Crystal: React.FC<{p: V3; s?: number; rot?: number; melt?: number}> = ({p, s = 1, rot = 0, melt = 0}) => {
  const arm = 1 - melt;
  return (
    <group position={p} rotation={[0, 0, rot]} scale={s}>
      {arm > 0.02 && Array.from({length: 6}, (_, i) => (
        <group key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]}>
          <mesh geometry={box} material={MAT.ice} position={[0, 0.5 * arm, 0]} scale={[0.09, 1.0 * arm, 0.02]} />
          <mesh geometry={box} material={MAT.iceEdge} position={[0.12 * arm, 0.62 * arm, 0]} rotation={[0, 0, -0.9]} scale={[0.06, 0.32 * arm, 0.02]} />
          <mesh geometry={box} material={MAT.iceEdge} position={[-0.12 * arm, 0.62 * arm, 0]} rotation={[0, 0, 0.9]} scale={[0.06, 0.32 * arm, 0.02]} />
        </group>
      ))}
      <mesh geometry={sph} material={melt > 0.5 ? MAT.drop : MAT.ice} scale={[0.22 + 0.25 * melt, 0.22 + 0.32 * melt, 0.1 + 0.2 * melt]} />
    </group>
  );
};
/** `crowd: 'rig'`: where people can stand in the town scenes (near to far; the far ones on the steps kotaTown draws) and what stands there already [x, z, radius] */
const CROWD_AT: Partial<Record<KotaScene, {zones: Zone[]; avoid: [number, number, number][]}>> = {
  gang: {zones: [{x: [-5, 5], z: [2.8, 4.3], share: 4}, {x: [-2.4, 2.6], z: [0.45, 2.0], y: 0.12, share: 5}, {x: [-2.3, 2.5], z: [-1.3, -0.5], y: 0.25, share: 4}, {x: [-7, 7], z: [-2.8, -2.0], y: 0.5, share: 4}, {x: [-7, 7], z: [-4.6, -3.5], y: 0.75, share: 4}, {x: [-3, 3], z: [4.4, 5.6], share: 1}], avoid: [[-2.2, 1.2, 0.3], [2.4, 1.3, 0.3]]},
  pasar: {zones: [{x: [-5, 5], z: [2.4, 4.3], share: 4}, {x: [-6, 6], z: [0.4, 2.0], share: 5}, {x: [-6, 6], z: [-1.3, -0.5], y: 0.25, share: 4}, {x: [-7, 7], z: [-2.8, -2.0], y: 0.5, share: 4}, {x: [-7, 7], z: [-4.0, -3.5], y: 0.75, share: 3}, {x: [-3, 3], z: [4.4, 5.6], share: 1}], avoid: [[-3.6, 2.6, 1.1], [-7.4, 1.4, 1.1], [3.4, 2.8, 1.1], [7.6, 1.6, 1.1], [-5.6, 4.4, 0.5], [5.6, 4.6, 0.5], [-1.4, 0.6, 0.5]]},
  stasiun: {zones: [{x: [-5, 5], z: [3.1, 4.3], share: 4}, {x: [-6, 6], z: [1.9, 2.9], share: 5}, {x: [-3, 3], z: [4.4, 5.6], share: 1}], avoid: [[-3.6, 3.4, 0.95], [4.2, 3.4, 0.95], [-5.6, 4.2, 0.3], [6, 4.4, 0.3], [-6, 2.6, 0.1], [-2, 2.6, 0.1], [2, 2.6, 0.1], [6, 2.6, 0.1]]},
};
export type ExtrasO = {count?: number; density?: number; at?: V3[]};   // count = people per beat (7 in 9:16, 11 in 16:9: an ordinary street) as far as they fit; density multiplies it (0.5 quiet, 2 a festival or market rush); at = your own spots
/** Background people as real rig characters, for every gate to check: P.push(...kotaExtras(k, f, P.map((p) => p.who))).
 *  Town scenes with `crowd: 'rig'`: a crowd placed through the camera of the beat (core/crowd.ts), the cast's EXTRAS first, then the generated
 *  townsfolk (chars/folk.ts). Everywhere else: a few of EXTRAS at the edges of the set, as before. They react to power moves through reactTo. */
export function kotaExtras(k: KotaProps, f: number, taken: string[] = [], o: ExtrasO = {}): PersonP[] {   // taken: cast already on stage (no duplicates)
  const C = k.crowd === 'rig' ? CROWD_AT[k.scene] : undefined, ids = [...EXTRAS, ...FOLK] as string[];
  if (k.crowd === 'rig' && o.at) return crowdLife({spots: ids.filter((w) => !taken.includes(w)).slice(0, o.at.length).map((who, i) => ({who, p: o.at![i]})), focus: [0, 1, 5], start: crowdSince(f)}, f);
  if (C) return crowdLife(placeCrowd(f, k.scene, ids, Math.round((o.count ?? (FORMAT === '16x9' ? 11 : 7)) * (o.density ?? 1)), C.zones, C.avoid), f).filter((p) => !taken.includes(p.who));
  const spots: Record<string, V3[]> = {
    mall: [[-5.4, 0, 3.6], [-4.6, 0, 3.1], [-3.9, 0, 3.8], [5.2, 0, 3.4], [5.9, 0, 2.9], [4.5, 0, 3.0]],
    terrace: [[5.4, 0, 3.8], [6.0, 0, 3.3]],
    roof: [[-6.0, 0, 4.2]],
    harbor: [[4.4, 0, 3.2], [5.1, 0, 3.6]],
    gang: [[-3.0, 0, 3.0], [3.1, 0, 3.1], [-3.9, 0, 3.6]],
    alun: [[-6.0, 0, 6.5], [-5.2, 0, 7.4], [-4.4, 0, 6.8], [5.4, 0, 6.6], [6.1, 0, 7.5], [4.6, 0, 7.8], [5.0, 0, 5.8]],
    field: [[-4.8, 0, 3.6], [-5.4, 0, 3.2], [4.6, 0, 3.4], [5.3, 0, 3.0]],
  };
  const acts: [string, string][] = [['idle', 'neutral'], ['lookSide', 'happy'], ['wave', 'happy'], ['talk', 'smirk'], ['idle', 'happy'], ['shrug', 'neutral']];
  return EXTRAS.filter((who) => !taken.includes(who)).slice(0, (spots[k.scene] ?? []).length).map((who, i) => {
    const p = spots[k.scene][i];
    const per = 95 + i * 17, ph = Math.floor((f + i * 41) / per), a = acts[(ph + i) % acts.length];
    const lf = (f + i * 41) % per;
    return {who, p, act: a[0] as any, expr: a[1] as any, lf, k: Math.min(1, lf / 8), from: {act: acts[(ph + i + acts.length - 1) % acts.length][0] as any}, gaze: [0, 1.4, 5.5] as V3, talk: a[0] === 'talk'};
  });
}

/** What props and sitters may rest on, per scene (the FLOAT and SEAT gates read this): 'top' = a horizontal surface, 'seat' =
 *  a seat top, 'wall' = a vertical face at z (props hang on it within y0..y1). Keep in step with the geometry below. */
export type Support = {kind: 'top' | 'seat' | 'wall'; x: [number, number]; z: [number, number]; y: number; y1?: number};
/** the painted crowd rows this scene really draws (gate CROWD measures them on screen). `crowd: 'rig'` = none. The tiny figures painted
 *  into the Ring backdrops (24 m and more away) are part of the backdrop and not in the list */
export const kotaCrowdCards = (k: KotaProps): CrowdCard[] => (k.crowd === 'rig' ? [] : TOWN_CROWDS[k.scene as TownScene] ?? []);
export function kotaSupports(k: KotaProps): Support[] {
  if (k.rumah) { const {rumah, ...rest} = k; return [...rumahSupports(rumah), ...(rumah.ruang ? [] : kotaSupports(rest))]; }
  switch (k.scene) {
    case 'home': return [
      {kind: 'seat', x: [-1.05, 1.05], z: [2.6, 3.45], y: 0.5},          // Sofa p [0,0,3.0]
      {kind: 'top', x: [-0.75, 0.75], z: [4.2, 5.0], y: 0.485},          // Table p [0,0,4.6] w 1.5 d 0.8 h 0.45
      {kind: 'wall', x: [-9, 9], z: [-3.2, -2.4], y: 0, y1: 4},          // the back wall (Ring r 10 about z 7)
    ];
    case 'roof': return [
      {kind: 'top', x: [-7, 7], z: [0.85, 1.15], y: 1.0},               // the parapet
      {kind: 'wall', x: [-7, 7], z: [1.1, 1.35], y: 0, y1: 2.2},
    ];
    case 'alun': return [{kind: 'top', x: [-5.3, -3.5], z: [1.75, 2.65], y: 0.45}, {kind: 'top', x: [-5.5, 0.5], z: [-3.0, 0.0], y: 0.845}];   // the shell table; the stage
    case 'warung': return [{kind: 'top', x: [0.1, 0.7], z: [1.38, 1.82], y: 1.19}, {kind: 'top', x: [-1.35, 1.35], z: [1.05, 2.15], y: 1.05}, {kind: 'seat', x: [-1.1, 1.1], z: [2.8, 3.2], y: 0.29}];   // the stove top, the cart counter, the bench
    case 'menara': return [{kind: 'seat', x: [1.5, 2.7], z: [1.95, 2.45], y: 0.45}, {kind: 'top', x: [2.8, 3.3], z: [2.05, 2.55], y: 0.4}];   // the bench; the crate with the thermos
    case 'terrace': return [{kind: 'wall', x: [-6, 6], z: [1.3, 1.5], y: 0, y1: 3.2}];
    case 'office': return [{kind: 'wall', x: [2.0, 3.2], z: [2.1, 2.4], y: 0, y1: 2.2}, {kind: 'top', x: [-3.6, -1.6], z: [3.15, 4.05], y: 0.815}];   // the door; the desk (Table p [-2.6,0,3.6] w 2.0 d 0.9 h 0.78)
    default: return [];
  }
}
const Sofa: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.sofa} position={[0, 0.25, 0]} scale={[2.4, 0.5, 0.9]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.sofaDark} position={[0, 0.65, -0.38]} scale={[2.4, 0.8, 0.22]} castShadow />
    {[-1.15, 1.15].map((x) => <mesh key={x} geometry={box} material={MAT.sofaDark} position={[x, 0.45, 0]} scale={[0.2, 0.55, 0.9]} castShadow />)}
  </group>
);
const Table: React.FC<{p: V3; w?: number; d?: number; h?: number}> = ({p, w = 1.6, d = 0.8, h = 0.45}) => (
  <group position={p}>
    <mesh geometry={box} material={MAT.wood} position={[0, h, 0]} scale={[w, 0.07, d]} castShadow receiveShadow />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => <mesh key={`${a}${b}`} geometry={box} material={MAT.woodDark} position={[a * (w / 2 - 0.08), h / 2, b * (d / 2 - 0.08)]} scale={[0.07, h, 0.07]} />)}
  </group>
);
const Pinisi: React.FC<{p: V3; ry?: number; f: number}> = ({p, ry = 0, f}) => (
  <group position={[p[0], 0.04 * Math.sin(f * 0.05), p[2]]} rotation={[0, ry, 0.01 * Math.sin(f * 0.04)]}>
    <mesh geometry={box} material={MAT.hull} position={[0, 0.5, 0]} scale={[5.0, 1.0, 1.6]} castShadow />
    <mesh geometry={cone} material={MAT.hull} position={[2.9, 0.6, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1.6, 1.0, 1.0]} castShadow />
    <mesh geometry={box} material={MAT.hullTrim} position={[0, 1.04, 0]} scale={[5.2, 0.12, 1.7]} />
    {[-0.8, 1.0].map((x) => <group key={x}><mesh geometry={cyl} material={MAT.woodDark} position={[x, 3.0, 0]} scale={[0.1, 4.0, 0.1]} />
      <mesh geometry={plane} material={MAT.sail} position={[x + 0.7, 3.0, 0]} rotation={[0, 0.25, 0]} scale={[1.3, 2.6, 1]} /></group>)}
  </group>
);

// ---------- scenes ----------
const ground = (mat: THREE.Material, w = 40, d = 26) => <mesh geometry={box} material={mat} position={[0, -0.06, 6]} scale={[w, 0.12, d]} receiveShadow />;
/** Every 2D card a kota scene draws (one source of truth: the scenes render from it, the DEPTH gate reads it). Rule: near the camera = 3D, far = 2D - a card inside ~8 m of a camera that frames it fails DEPTH. */
export type CardSpec = {p: V3; h: number; draw: keyof typeof D; ry?: number; flip?: boolean; sway?: number; seed?: number};
export const KOTA_CARDS: Partial<Record<KotaScene, CardSpec[]>> = {};   // near dressing is 3D now (NEAR3D); add a card here only for far dressing
/** 3D stand-ins for the dressing that used to be 2D cards near the lens */
const Shelf3D: React.FC<{p: V3; ry?: number; h?: number}> = ({p, ry = 0, h = 2.2}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.woodDark} position={[0, h / 2, 0]} scale={[1.2, h, 0.38]} castShadow receiveShadow />
    {[0.35, 0.8, 1.25, 1.7].filter((y) => y < h - 0.2).map((y, i) => <group key={y}>
      <mesh geometry={box} material={MAT.wood} position={[0, y, 0.05]} scale={[1.1, 0.04, 0.32]} />
      {[0, 1, 2, 3, 4, 5].map((j) => <mesh key={j} geometry={box} material={MAT.bauble[(i + j) % 4]} position={[-0.45 + j * 0.17, y + 0.15, 0.08]} scale={[0.12, 0.26 - (j % 3) * 0.03, 0.22]} />)}
    </group>)}
  </group>
);
const Pot3D: React.FC<{p: V3; s?: number}> = ({p, s = 1}) => (
  <group position={p} scale={s}>
    <mesh geometry={cyl} material={MAT.brick} position={[0, 0.18, 0]} scale={[0.32, 0.36, 0.32]} castShadow />
    {[[0, 0.55, 0, 0.3], [0.15, 0.48, 0.08, 0.22], [-0.14, 0.5, -0.05, 0.24], [0.02, 0.7, -0.08, 0.2]].map(([x, y, z, r], i) => <mesh key={i} geometry={sph} material={i % 2 ? MAT.pine : MAT.pineDark} position={[x, y, z]} scale={r} castShadow />)}
  </group>
);
const Palm3D: React.FC<{p: V3; h?: number; f: number}> = ({p, h = 3.4, f}) => (
  <group position={p} rotation={[0, 0, 0.03 * Math.sin(f * 0.03 + p[0])]}>
    <mesh geometry={cyl} material={MAT.trunk} position={[0, h / 2, 0]} scale={[0.14, h, 0.14]} castShadow />
    {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} geometry={box} material={i % 2 ? MAT.pine : MAT.pineDark} position={[Math.cos(i * 1.05) * 0.6, h - 0.05, Math.sin(i * 1.05) * 0.6]} rotation={[Math.sin(i * 1.05) * 0.5, -i * 1.05, -0.45]} scale={[1.4, 0.05, 0.3]} castShadow />)}
  </group>
);
const Cabinet3D: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.metal} position={[0, 0.65, 0]} scale={[0.9, 1.3, 0.55]} castShadow receiveShadow />
    {[0.35, 0.75, 1.1].map((y) => <mesh key={y} geometry={box} material={MAT.woodDark} position={[0, y, 0.28]} scale={[0.5, 0.05, 0.02]} />)}
    <mesh geometry={box} material={MAT.cardboard} position={[0.1, 1.45, 0]} scale={[0.6, 0.3, 0.45]} castShadow />
  </group>
);
/** the near dressing per scene, now in 3D */
const NEAR3D: Partial<Record<KotaScene, (f: number) => React.ReactNode>> = {
  office: () => <><Shelf3D p={[-5.0, 0, 2.6]} ry={0.4} /><Cabinet3D p={[-0.4, 0, 1.4]} /><Pot3D p={[5.2, 0, 3.2]} /></>,
  home: () => <Shelf3D p={[4.8, 0, 2.6]} ry={-0.5} />,
  terrace: (f) => <><Palm3D p={[-6.0, 0, 3.4]} h={3.0} f={f} /><Pot3D p={[-1.6, 0.1, 1.7]} s={0.8} /><Pot3D p={[-0.9, 0.1, 1.7]} s={0.7} /><Pot3D p={[-6.5, 0, 6.5]} /></>,
  roof: () => <><Pot3D p={[0.7, 1.05, 1.0]} s={0.7} /><Pot3D p={[1.3, 1.05, 1.0]} s={0.6} /></>,
  field: (f) => <><Palm3D p={[-7, 0, 2]} h={3.6} f={f} /><Palm3D p={[7.5, 0, 2.5]} h={3.2} f={f} /></>,
};
const cards = (scene: KotaScene, f: number) => [NEAR3D[scene]?.(f), ...(KOTA_CARDS[scene] ?? []).map((c, i) => <Card key={scene + i} p={c.p} h={c.h} draw={D[c.draw] as any} ry={c.ry} flip={c.flip} sway={c.sway} f={c.sway ? f : undefined} seed={c.seed} />)];

const Mall: React.FC<{k: KotaProps; f: number}> = ({k, f}) => (
  <group>
    {ground(MAT.mallFloor)}
    <Ring c={[0, 0, 7]} r={13} h={9} y0={-0.02} a0={-1.3} a1={1.3} draw={D.mall} repeat={2} />
    <XmasTree p={[0, 0, 2.6]} s={1.35} />
    {(k.fakeSnow ?? 0) > 0.02 && Array.from({length: 60}, (_, i) => {
      const fall = (f * (0.02 + (i % 5) * 0.004) + i * 0.37) % 1;
      return <mesh key={i} geometry={sph} material={MAT.styro} position={[((i * 37) % 13) - 6.5 + Math.sin(f * 0.03 + i) * 0.3, 5.5 - fall * 5.5, ((i * 53) % 9) + 1]} scale={0.05 + (i % 3) * 0.02} />;
    })}
  </group>
);
const Office: React.FC<{f: number}> = ({f}) => (
  <group>
    {ground(MAT.homeFloor, 26, 22)}
    <Ring c={[0, 0, 7]} r={10} h={8} y0={-0.02} a0={-1.3} a1={1.3} draw={D.office} repeat={1} />
    <Table p={[-2.6, 0, 3.6]} w={2.0} d={0.9} h={0.78} />
    <group position={[2.6, 0, 2.2]}>
      <mesh geometry={box} material={MAT.woodDark} position={[0, 1.1, 0]} scale={[1.1, 2.2, 0.12]} castShadow />
      <mesh geometry={box} material={MAT.metal} position={[0, 0.9, 0.07]} scale={[0.4, 0.05, 0.02]} />
      <mesh geometry={sph} material={MAT.hullTrim} position={[0.4, 1.05, 0.09]} scale={0.08} />
    </group>
    {cards('office', f)}
  </group>
);
const Home: React.FC<{k: KotaProps; f: number}> = ({k, f}) => (
  <group>
    {ground(MAT.homeFloor, 26, 22)}
    <Ring c={[0, 0, 7]} r={10} h={8} y0={-0.02} a0={-1.3} a1={1.3} draw={k.night ? D.homeNight : D.home} repeat={1} />
    <Sofa p={[0, 0, 3.0]} />
    <Table p={[0, 0, 4.6]} w={1.5} d={0.8} />
    {(k.tree ?? true) && <XmasTree p={[-3.6, 0, 3.2]} s={0.55} snow={false} />}
    {cards('home', f)}
  </group>
);
const Terrace: React.FC<{k: KotaProps; f: number}> = ({k, f}) => (
  <group>
    {ground(MAT.grass, 30, 22)}
    <Ring c={[0, 0, 8]} r={14} h={9} y0={-0.05} a0={-1.25} a1={1.25} draw={k.night || (k.rain ?? 0) > 0.3 ? D.cityNight : D.city} repeat={1} />
    <mesh geometry={box} material={MAT.brick} position={[0, 1.6, 1.2]} scale={[12, 3.2, 0.3]} receiveShadow />
    <mesh geometry={box} material={MAT.woodDark} position={[1.6, 1.1, 1.38]} scale={[1.1, 2.2, 0.06]} />
    {/* v2 dressing: a Christmas wreath on the door, a wall lamp, the house number, fairy lights along the tin roof edge */}
    <mesh geometry={new THREE.TorusGeometry(0.22, 0.07, 8, 24)} material={MAT.pine} position={[1.6, 1.65, 1.44]} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <mesh key={'wb' + i} geometry={sph} material={MAT.bauble[i % 4]} position={[1.6 + 0.22 * Math.cos(i * 0.785), 1.65 + 0.22 * Math.sin(i * 0.785), 1.5]} scale={0.035} />)}
    <mesh geometry={box} material={MAT.metal} position={[2.45, 2.0, 1.42]} scale={[0.12, 0.3, 0.08]} />
    <mesh geometry={sph} material={MAT.star} position={[2.45, 2.0, 1.5]} scale={0.08} />
    {Array.from({length: 24}, (_, i) => <mesh key={'fl' + i} geometry={sph} material={MAT.bauble[i % 3]} position={[-5.75 + i * 0.5, 2.72, 5.28]} scale={0.045} />)}
    {[-3.2, -1.2].map((x) => <group key={x}><mesh geometry={box} material={MAT.wood} position={[x, 1.7, 1.37]} scale={[1.3, 1.1, 0.05]} /><mesh geometry={plane} material={MAT.glass} position={[x, 1.7, 1.41]} scale={[1.1, 0.9, 1]} /></group>)}
    <mesh geometry={box} material={MAT.concrete} position={[0, 0.05, 2.4]} scale={[12, 0.1, 2.0]} receiveShadow />
    <mesh geometry={box} material={MAT.tin} position={[0, 3.3, 3.2]} rotation={[0.25, 0, 0]} scale={[12, 0.05, 4.2]} castShadow />
    {[-4.5, 4.5].map((x) => <mesh key={x} geometry={cyl} material={MAT.woodDark} position={[x, 1.6, 5.0]} scale={[0.12, 3.2, 0.12]} />)}
    {cards('terrace', f)}
  </group>
);
const Roof: React.FC<{k: KotaProps; f: number}> = ({k, f}) => (
  <group>
    {ground(MAT.roof)}
    <Ring c={[0, 0, 6]} r={20} h={11} y0={-3} a0={-1.4} a1={1.4} draw={k.night ? D.cityNight : D.city} repeat={1} />
    <mesh geometry={box} material={MAT.parapet} position={[0, 0.5, 1.0]} scale={[14, 1.0, 0.3]} castShadow />
    <mesh geometry={box} material={MAT.red} position={[0, 1.02, 1.0]} scale={[14.1, 0.07, 0.36]} />   {/* v2: a red tile cap on the parapet (the pale parapet filled half the roof shots) */}
    <group position={[-4.2, 0, 2.6]}>
      {[[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]].map(([a, b]) => <mesh key={`${a}${b}`} geometry={box} material={MAT.metal} position={[a, 0.6, b]} scale={[0.08, 1.2, 0.08]} />)}
      <mesh geometry={cyl} material={MAT.tank} position={[0, 1.8, 0]} scale={[1.6, 1.4, 1.6]} castShadow />
    </group>
    <mesh geometry={cyl} material={MAT.metal} position={[4.0, 1.8, 2.2]} scale={[0.06, 3.6, 0.06]} />
    <mesh geometry={box} material={MAT.metal} position={[4.0, 3.2, 2.2]} scale={[1.0, 0.05, 0.05]} />
    {cards('roof', f)}
  </group>
);
const Harbor: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh geometry={box} material={MAT.planks} position={[0, -0.06, 8]} scale={[30, 0.12, 12]} receiveShadow />
    <mesh geometry={box} material={MAT.drop} position={[0, -0.4, -6]} scale={[80, 0.2, 18]} />
    <Ring c={[0, 0, 4]} r={22} h={10} y0={-0.4} a0={-1.25} a1={1.25} draw={D.harbor} repeat={1} />
    <Pinisi p={[-1.5, 0, 0.0]} ry={0.15} f={f} />
    {[-4, -1, 2, 5].map((x) => <mesh key={x} geometry={cyl} material={MAT.woodDark} position={[x, 0.3, 2.4]} scale={[0.22, 0.6, 0.22]} castShadow />)}
  </group>
);
/** Jakarta seen from above: blocks, roads, green, the river (sky scene, drawn once) */
let CITY_TOP: THREE.Material | null = null;
const cityTop = () => {
  if (CITY_TOP) return CITY_TOP;
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!;
  g.fillStyle = '#8a9a7a'; g.fillRect(0, 0, 1024, 1024);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = 0; y < 1024; y += 64) for (let x = 0; x < 1024; x += 64) {
    for (let i = 0; i < 4; i++) { g.fillStyle = ['#c8603a', '#d8cfc0', '#e8e2d6', '#b05a40', '#9aa0a8', '#6f9a5a'][Math.floor(r() * 6)]; g.fillRect(x + 6 + (i % 2) * 26, y + 6 + Math.floor(i / 2) * 26, 22 + r() * 4, 22 + r() * 4); }
  }
  g.strokeStyle = '#5c5a58'; g.lineWidth = 9; for (let i = 0; i <= 1024; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
  g.strokeStyle = '#6a8aa0'; g.lineWidth = 22; g.beginPath(); g.moveTo(0, 300); g.bezierCurveTo(300, 420, 600, 200, 1024, 380); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  CITY_TOP = new THREE.MeshBasicMaterial({map: t}); return CITY_TOP;
};
const Sky: React.FC<{k: KotaProps; f: number}> = ({k, f}) => {
  const alt = k.alt ?? 0, deck = 4.2;   // the cloud base (km) where the deck sits
  const cityY = -8 - alt * 9, cityS = 90 / (1 + alt * 0.6);
  return (
    <group>
      <Ring c={[0, -10, 6]} r={30} h={40} y0={0} a0={-Math.PI} a1={Math.PI} draw={(k.crystals?.k ?? 0) > 0.3 || alt > 3 ? D.skyHigh : D.skyLow} repeat={2} />
      {/* the city below: farther and smaller as the balloon climbs; hidden once inside the cloud */}
      {alt < 4.6 && <mesh geometry={plane} material={cityTop()} position={[0, cityY, 4]} rotation={[-Math.PI / 2, 0, 0]} scale={[cityS, cityS, 1]} />}
      {/* scattered clouds passing down as the balloon rises, then the deck itself coming up */}
      {Array.from({length: 14}, (_, i) => {
        const a = (i / 14) * Math.PI * 2, r = 7 + (i % 4) * 2.2, band = (i % 5) * 0.9;   // r >= 7: clear of the action and the camera
        const y = (band + 0.6 - alt) * 5 + Math.sin(f * 0.01 + i) * 0.2;
        if (y < -30 || y > 25) return null;
        const cx = Math.cos(a) * r, cz = 3 + Math.sin(a) * r * 0.6 - (Math.abs(Math.cos(a) * r) < 4 ? 6 : 0);   // the ones in front of the action go behind it
        return <mesh key={i} geometry={sph} material={MAT.cloud} position={[cx, y, cz]} scale={[2.6, 1.1, 1.8]} />;
      })}
      {Array.from({length: 18}, (_, i) => {
        const a = (i / 18) * Math.PI * 2, r = 3 + (i % 3) * 3;
        const y = (deck - alt) * 5 - 1.5 + (i % 3) * 0.6;
        if (y < -30 || y > 20) return null;
        return <mesh key={'d' + i} geometry={sph} material={MAT.cloud} position={[Math.cos(a) * (r + 3), y, -1 - Math.abs(Math.sin(a)) * r * 0.7]} scale={[3.4, 1.4, 2.6]} />;   // the deck stays behind the action (z < -1)
      })}
      {/* inside the cloud: soft white fog puffs drifting past */}
      {alt > deck && Array.from({length: 16}, (_, i) => (
        <mesh key={'fg' + i} geometry={sph} material={MAT.steam} position={[((i * 37) % 13) - 6.5, ((i * 53) % 7) - 2 + ((f * 0.01 + i * 0.13) % 1) * 2, -2 + ((i * 29) % 4)]} scale={1.2 + (i % 3) * 0.5} />   /* fog behind the action (z < 2): never between the lens and a face */
      ))}
    </group>
  );
};
const Field: React.FC<{k: KotaProps; f: number}> = ({k, f}) => (
  <group>
    {ground(MAT.grass, 50, 30)}
    <Ring c={[0, 0, 6]} r={20} h={10} y0={-0.05} a0={-1.3} a1={1.3} draw={D.city} repeat={1} />
    {cards('field', f)}
  </group>
);

export const KotaSet: React.FC<{k: KotaProps; f: number; tod: Tod; mood: number}> = ({k, f}) => (
  <group>
    {k.scene === 'mall' && <Mall k={k} f={f} />}
    {k.scene === 'office' && <Office f={f} />}
    {k.scene === 'home' && !k.rumah?.ruang && <Home k={k} f={f} />}
    {k.rumah && <RumahSet k={k.rumah} f={f} />}
    {k.scene === 'terrace' && <Terrace k={k} f={f} />}
    {k.scene === 'roof' && <Roof k={k} f={f} />}
    {k.scene === 'harbor' && <Harbor f={f} />}
    {k.scene === 'sky' && <Sky k={k} f={f} />}
    {k.scene === 'field' && <Field k={k} f={f} />}
    {(k.scene === 'alun' || k.scene === 'warung' || k.scene === 'menara') && <AlunSet scene={k.scene} a={k.alun ?? {}} f={f} />}
    {(['pasar', 'stasiun', 'kereta', 'gang'] as KotaScene[]).includes(k.scene) ? <TownSet k={{...k, scene: k.scene as TownScene}} f={f} /> : (k.cats || k.motor) && <TownSet k={{scene: 'none' as any, cats: k.cats, motor: k.motor}} f={f} />}
    {k.letter && (k.letter.k ?? 1) > 0.02 && <mesh geometry={plane} material={byText('letter', k.letter.lines ?? [], letterTex)} position={k.letter.p} rotation={[0, k.letter.ry ?? 0, -0.05]} scale={[0.42 * (k.letter.k ?? 1), 0.52 * (k.letter.k ?? 1), 1]} />}
    {k.nastar && (k.nastar.k ?? 1) > 0.02 && <mesh geometry={box} material={MAT.nastar} position={k.nastar.p} scale={[0.45, 0.16, 0.3].map((v) => v * (k.nastar!.k ?? 1)) as V3} castShadow />}
    {k.thermo && <group position={k.thermo.p} scale={k.thermo.s ?? 1}>
      <mesh geometry={box} material={MAT.wood} position={[0, 0, -0.02]} scale={[0.3, 1.1, 0.04]} />
      <mesh geometry={cyl} material={MAT.glass} position={[0, 0.05, 0.02]} scale={[0.06, 0.8, 0.06]} />
      <mesh geometry={cyl} material={MAT.red} position={[0, -0.35 + 0.4 * Math.max(0, Math.min(1, (k.thermo.t + 10) / 45)) / 2, 0.02]} scale={[0.035, 0.8 * Math.max(0.05, Math.min(1, (k.thermo.t + 10) / 45)), 0.035]} />
      <mesh geometry={sph} material={MAT.red} position={[0, -0.42, 0.02]} scale={0.12} />
      <mesh geometry={plane} material={thermoMat(k.thermo.t)} position={[0, 0.72, 0.01]} scale={[0.5, 0.25, 1]} />
    </group>}
    {k.balloon && (k.balloon.k ?? 1) > 0.02 && <group position={k.balloon.p} scale={k.balloon.k ?? 1}>
      <mesh geometry={sph} material={MAT.balloon} position={[0, 3.2, 0]} scale={[2.0, 2.3, 2.0]} castShadow />
      <mesh geometry={cyl} material={MAT.string} position={[0, 1.6, 0]} scale={[0.015, 3.2, 0.015]} />
      <mesh geometry={box} material={MAT.payload} position={[0, 0.1, 0]} scale={[0.3, 0.22, 0.22]} />
    </group>}
    {k.crystals && k.crystals.k > 0.02 && Array.from({length: 22}, (_, i) => {
      const r = k.crystals!.r ?? 2.2, a = i * 2.39, rr = r * Math.sqrt((i + 0.5) / 22), c = k.crystals!.c;
      return <Crystal key={i} p={[c[0] + Math.cos(a) * rr, c[1] + Math.sin(a * 1.7) * 1.2 + Math.sin(f * 0.02 + i) * 0.15, c[2] + Math.sin(a) * rr * 0.5]} s={0.12 * k.crystals!.k * (0.7 + (i % 3) * 0.2)} rot={f * 0.01 + i} />;
    })}
    {k.crystal && <Crystal p={k.crystal.p} s={k.crystal.s ?? 0.3} rot={f * 0.004} melt={k.crystal.melt ?? 0} />}
    {(k.rain ?? 0) > 0.02 && Array.from({length: Math.round(90 * (k.rain ?? 0))}, (_, i) => {
      const fall = (f * 0.09 + i * 0.137) % 1;
      return <mesh key={'r' + i} geometry={box} material={MAT.rain} position={[((i * 37) % 17) - 8.5, 7 - fall * 7, ((i * 53) % 11) + 1]} scale={[0.02, 0.45, 0.02]} />;
    })}
    {(k.steam ?? 0) > 0.02 && Array.from({length: Math.round(18 * (k.steam ?? 0))}, (_, i) => {
      const t = (f * 0.004 + i * 0.211) % 1;
      return <mesh key={'s' + i} geometry={sph} material={MAT.steam} position={[((i * 37) % 15) - 7.5 + Math.sin(f * 0.01 + i) * 0.4, -0.2 + t * 7, -1.5 - ((i * 53) % 5)]} scale={0.25 + t * 1.1} />;
    })}
    {k.umbrella && <group position={k.umbrella.p} rotation={[0, 0, k.umbrella.tilt ?? 0.1]}>
      <mesh geometry={cyl} material={MAT.woodDark} position={[0, 0.5, 0]} scale={[0.025, 1.0, 0.025]} />
      <mesh geometry={cone} material={k.umbrella.grey ? MAT.umbrellaGrey : MAT.red} position={[0, 1.05 + 0.15 * (k.umbrella.flip ?? 0) + 0.2 * (k.umbrella.shut ?? 0), 0]} rotation={[Math.PI * (k.umbrella.flip ?? 0), 0, 0]} scale={[0.75 - 0.6 * (k.umbrella.shut ?? 0), 0.3 + 0.1 * (k.umbrella.flip ?? 0) + 0.5 * (k.umbrella.shut ?? 0), 0.75 - 0.6 * (k.umbrella.shut ?? 0)]} castShadow />
    </group>}
    {k.pellet && <group position={k.pellet.p}>
      {(k.pellet.melt ?? 0) < 0.98 && <mesh geometry={sph} material={MAT.ice} scale={0.06 * (1 - 0.7 * (k.pellet.melt ?? 0))} />}
      {(k.pellet.melt ?? 0) > 0.3 && <mesh geometry={sph} material={MAT.drop} position={[0, -0.02, 0]} scale={[0.07 * (k.pellet.melt ?? 0), 0.025, 0.07 * (k.pellet.melt ?? 0)]} />}
    </group>}
    {(k.hail ?? 0) > 0.02 && Array.from({length: Math.round(40 * (k.hail ?? 0))}, (_, i) => {
      const t = (f * 0.06 + i * 0.29) % 1, y = t < 0.8 ? 5 * (1 - t / 0.8) : Math.abs(Math.sin((t - 0.8) * 15)) * 0.25 * (1 - t);
      return <mesh key={'h' + i} geometry={sph} material={MAT.ice} position={[((i * 41) % 11) - 5.5, y + 0.04, ((i * 29) % 6) + 4]} scale={0.07} />;
    })}
    {k.tower && <group position={k.tower.p}>
      {[0, 1, 2, 3, 4].map((i) => <mesh key={i} geometry={box} material={i % 2 ? MAT.cardboardDark : MAT.cardboard} position={[0, 0.2 + i * 0.4, 0]} scale={[0.5 - i * 0.04, 0.38, 0.5 - i * 0.04]} castShadow />)}
      {k.tower.sticker && <mesh geometry={box} material={MAT.sticker} position={[0, 1.98, 0.17]} scale={[0.3, 0.12, 0.02]} />}
      {k.tower.ice !== undefined && <mesh geometry={box} material={MAT.ice} position={[0.0, 0.07 + 1.98 * k.tower.ice, k.tower.ice > 0.999 ? 0.0 : 0.32]} scale={0.14 * (0.4 + 0.6 * k.tower.ice)} castShadow />}   {/* the ice cube sits on the floor it has reached (it rode the 'lift' down the tower) */}
    </group>}
    {k.map && (k.map.k ?? 1) > 0.02 && <group position={k.map.p} scale={k.map.k ?? 1}>
      <mesh geometry={box} material={MAT.woodDark} position={[0, 0, -0.03]} scale={[1.7, 0.9, 0.04]} />
      <mesh geometry={plane} material={MAT.map} position={[0, 0, 0.0]} scale={[1.6, 0.8, 1]} />
      {k.map.p[1] > 0.6 && [-0.6, 0.6].map((x) => <mesh key={x} geometry={box} material={MAT.woodDark} position={[x, -k.map!.p[1] / 2 / (k.map!.k ?? 1), -0.06]} scale={[0.05, k.map!.p[1] / (k.map!.k ?? 1), 0.05]} />)}   {/* easel legs: the board stands on the floor */}
      {(k.map.pin ?? 0) > 0.02 && <mesh geometry={cone} material={MAT.pin} position={[0.44, 0.02 + 0.08 * (1 - (k.map.pin ?? 0)), 0.05]} rotation={[Math.PI, 0, 0]} scale={[0.06, 0.14, 0.06]} />}
    </group>}
    {k.thermos && <group position={k.thermos.p}>
      <mesh geometry={cyl} material={MAT.thermos} position={[0, 0.22, 0]} scale={[0.18, 0.44, 0.18]} castShadow />
      <mesh geometry={cyl} material={MAT.metal} position={[0.1 * (k.thermos.open ?? 0), 0.47 + 0.1 * (k.thermos.open ?? 0), 0]} rotation={[0, 0, 0.8 * (k.thermos.open ?? 0)]} scale={[0.17, 0.08, 0.17]} />
      {(k.thermos.open ?? 0) > 0.3 && <mesh geometry={cyl} material={MAT.drop} position={[0, 0.455, 0]} scale={[0.15, 0.01, 0.15]} />}   {/* the water at the brim, seen once the lid is off */}
    </group>}
    {(k.paperSnow ?? 0) > 0.02 && Array.from({length: Math.round(70 * (k.paperSnow ?? 0))}, (_, i) => {
      const fall = (f * (0.008 + (i % 4) * 0.002) + i * 0.173) % 1;
      return <mesh key={'p' + i} geometry={plane} material={MAT.paper} position={[((i * 37) % 13) - 6.5 + Math.sin(f * 0.02 + i) * 0.5, 6 - fall * 6, ((i * 53) % 8) + 2]} rotation={[f * 0.02 + i, f * 0.03, i]} scale={0.16} />;
    })}
    {k.bubbles?.map((b) => <Bubble key={b.text} {...b} />)}
    {k.calendar && <mesh geometry={plane} material={cached(calMat, (k.calendar.circle ?? 0) > 0.5 ? 1 : 0, () => calTex((k.calendar!.circle ?? 0) > 0.5))} position={k.calendar.p} rotation={[0, k.calendar.ry ?? 0, 0]} scale={[0.55 * (k.calendar.s ?? 1), 0.69 * (k.calendar.s ?? 1), 1]} />}
    {k.note && (k.note.k ?? 1) > 0.02 && <mesh geometry={plane} material={byText('note' + (k.note.n ?? 0), [k.note.title ?? '', ...(k.note.lines ?? [])], ([t, ...l]) => noteTex(k.note!.n ?? 0, t, l))} position={k.note.p} rotation={[-0.35, k.note.ry ?? 0, 0]} scale={[0.5 * (k.note.k ?? 1), 0.33 * (k.note.k ?? 1), 1]} />}
    {k.card && (k.card.k ?? 1) > 0.02 && <mesh geometry={plane} material={k.card.lines || k.card.red || k.card.style || k.card.title !== undefined ? cardMat(k.card.lines, k.card.red, k.card.style, k.card.title) : MAT.card} position={k.card.p} rotation={[0, k.card.ry ?? 0, -0.06]} scale={[0.36 * (k.card.k ?? 1), 0.22 * (k.card.k ?? 1), 1]} />}
    {k.card2 && (k.card2.k ?? 1) > 0.02 && <mesh geometry={plane} material={k.card2.lines || k.card2.red || k.card2.style || k.card2.title !== undefined ? cardMat(k.card2.lines, k.card2.red, k.card2.style, k.card2.title) : MAT.card} position={k.card2.p} rotation={[0, k.card2.ry ?? 0, -0.06]} scale={[0.36 * (k.card2.k ?? 1), 0.22 * (k.card2.k ?? 1), 1]} />}
  </group>
);

/** named points shared by stage and camera code */
export const KOTA = {
  mallTree: [0, 0, 2.6] as V3, sofa: [0, 0, 3.0] as V3, coffeeTable: [0, 0.5, 4.6] as V3, homeTree: [-3.6, 0, 3.2] as V3,
  officeDoor: [2.6, 0, 2.2] as V3, desk: [-2.6, 0.8, 3.6] as V3, tank: [-4.2, 1.8, 2.6] as V3, pinisi: [-1.5, 1, 0] as V3,
};
