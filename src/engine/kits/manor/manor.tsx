// ENGINE kit "manor": the 1920s Baron von Krim house for "Siapa yang Bikin Tamu Pesta Kentut".
// Two locations, same world origin : 'dining' = the long dinner table, vitrine,
// double door, chandelier; 'kitchen' = the work table with the cheese board, the range and plate stacks.
// Everything is 3D. Walls with real windows, the street, the museum pieces and the shelves come from the asset library (../assets).
// Staff and guests are people: the act stages them as extras (extras.md), the kit paints none.
import React from 'react';
import * as THREE from 'three';
import {lookToon, type Tod} from '../../look/look';
import type {V3} from '../../core/clock';
import {Bubble} from '../layer2d/layer2d';   // comic text only
import {type Build, buildCypress, buildTownHouse, Clouds, Crates, Cypress, FarGround, Fireplace, G, Gate, Grove, Hall as Museum, Merged, Pedestal, Picture, Room, Rope, Row, Sconce, Shelf, SkyDome, Table, Tree} from '../assets';

export type ManorScene = 'dining' | 'kitchen' | 'hall' | 'street' | 'gallery' | 'cafe';
export type ManorProps = {
  scene: ManorScene;
  door?: {open?: number; locked?: number};                 // double door swing 0..1, key/bolt glint 0..1
  chandelier?: number;                                      // sway amplitude (rad), 0 = still
  diamond?: {glow?: number; lid?: number};                  // the Bintang Susu in its vitrine
  table?: {pudding?: number; plates?: number; spill?: number};   // dining table dressing
  cheese?: {board?: number; cut?: number};                  // cheese board on the kitchen table
  steam?: number;                                           // pot steam 0..1
  servants?: number;                                        // no effect any more: the painted staff is gone, stage people as extras
  chairs?: boolean;                                     // all dining chairs (false = the guests stand and no chair is in frame)
  /** act 4 demo: lactose = a chain of bead pairs (glucose + galactose); `cut` 0..1 = share of pairs the lactase scissors snipped */
  beads?: {p: V3; n?: number; cut?: number; k?: number};
  scissors?: {p: V3; open?: number; ry?: number; rz?: number; s?: number};   // giant lactase scissors (open 0..1)
  card?: {p: V3; ry?: number; k?: number; name?: string; lines?: [string, string]};   // a calling card; name = the big title, lines = the two-line message (all yours)
  wedge?: {p: V3; bite?: number};                           // a wedge of parmesan in a hand; bite 0..1
  // --- museum gallery + café ---
  teapot?: {glow?: number};                                 // the Emperor's Golden Teapot in the gallery vitrine
  /** suit of armour on a plinth; visor 0..1 lifts; shake 0..1 rattles it (somebody trembling inside); eyes 0..1 shows eyes in the slit */
  armour?: {p?: V3; ry?: number; visor?: number; shake?: number; eyes?: number; empty?: boolean; nod?: number; arm?: number};   // arm 0..1 lifts the right arm (counting on its fingers)   // nod 0..1 tips the helm forward (the armour 'agrees')
  /** exhibit board "THE HUMAN BODY": balloon fill 0..1, tap drip 0..1 (kidneys), gate 0..1 (1 = shut tight) */
  board?: {p?: V3; ry?: number; fill?: number; drip?: number; gate?: number; k?: number; eyes?: number; sag?: number};   // eyes 0..1: the balloon stares back; sag 0..1: tired, droops
  /** two toilet doors at the end of the corridor; sign glow 0..1 (torch on it); open = [left, right] swing 0..1 */
  toilet?: {glow?: number; open?: [number, number]};
  /** grandfather clock against the back wall of the gallery: hour (hands), swing = pendulum amplitude, bong 0..1 = strike (the case jolts) */
  grandClock?: {hour: number; swing?: number; bong?: number};
  torch?: {p: V3; ry?: number; rx?: number; on?: number};     // a torch (in hand), light cone along local +z
  thermos?: {p: V3; tilt?: number; cup?: V3};               // a tea thermos; tilt 0..1 = pouring into the cup
  cafe?: {tea?: [number, number]; map?: number; empty?: boolean; one?: {x: number; z: number; level?: number}};   // café table: tea level per glass, map 0..1; `one` = a single glass at table offset (x, z) instead of the pair
  /** comic balloons and sound effects in the world (layer2d Bubble): k pops each in */
  bubbles?: {p: V3; text: string; kind?: 'say' | 'think' | 'sfx'; h?: number; k?: number}[];
};

const INK = '#241726';
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement, rep = false) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
function paint(w: number, h: number, f: (g: CanvasRenderingContext2D) => void, rep = false) { const c = cv(w, h); f(c.getContext('2d')!); return tex(c, rep); }

/** parquet: staggered oak boards with a warm sheen (night interior floor) */
const parquet = () => paint(256, 256, (g) => {
  g.fillStyle = '#6a4526'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? -64 : 0; x < 256; x += 128) {
    const k = ((x + y) / 32) % 3;
    g.fillStyle = k === 0 ? '#7a5230' : k === 1 ? '#6f4a2a' : '#835a34'; g.fillRect(x + 2, y + 2, 124, 28);
    g.strokeStyle = 'rgba(36,23,38,.30)'; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, 124, 28);
    g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 4, y + 4, 120, 4);
  }
}, true);
/** kitchen floor: black-and-white chequer with grout */
const tile = () => paint(256, 256, (g) => {
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#d9cdb4' : '#3f3a3c'; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  g.strokeStyle = 'rgba(36,23,38,.35)'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
}, true);
/** cream damask tablecloth with a woven hint */
const cloth = () => paint(256, 256, (g) => {
  g.fillStyle = '#c9b48e'; g.fillRect(0, 0, 256, 256);   // a darker linen: the warm candle light blew the white cloth out
  g.strokeStyle = 'rgba(36,23,38,.07)'; g.lineWidth = 2;
  for (let i = 0; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  for (let y = 16; y < 256; y += 64) for (let x = 16; x < 256; x += 64) { g.strokeStyle = 'rgba(201,162,58,.18)'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.stroke(); }
}, true);
const marbleTop = () => paint(256, 256, (g) => {
  g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9; i++) { g.strokeStyle = i % 3 ? 'rgba(120,110,105,.28)' : 'rgba(90,80,80,.40)'; g.lineWidth = i % 3 ? 2 : 3;
    g.beginPath(); let y = (i * 37) % 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x * 0.04 + i) * 14); g.stroke(); }
}, true);

const FONT = '"Archivo Black", Impact, sans-serif';
const cardTex = (l1 = '', l2 = '', name = '') => paint(256, 360, (g) => {
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 256, 360); g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, 246, 350);
  g.fillStyle = '#8a2a3a'; g.fillRect(16, 16, 224, 150); g.strokeStyle = '#d8b040'; g.lineWidth = 6; g.strokeRect(22, 22, 212, 138);
  g.fillStyle = '#fbf3e0'; g.font = `900 96px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 94, 200);
  g.fillStyle = INK; g.font = `900 24px ${FONT}`; g.fillText(l1, 128, 222);
  g.fillStyle = '#8a2a3a'; g.font = `900 24px ${FONT}`; g.fillText(l2, 128, 264);
});
/** clock face: cream dial, 12 ticks, roman-ish numerals at 12/3/6/9 */
const clockTex = () => paint(256, 256, (g) => {
  g.fillStyle = '#f4ead6'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; for (let i = 0; i < 12; i++) { g.save(); g.translate(128, 128); g.rotate((i / 12) * Math.PI * 2); g.fillRect(-4, -112, 8, i % 3 ? 14 : 24); g.restore(); }
  g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [['XII', 128, 58], ['III', 200, 128], ['VI', 128, 200], ['IX', 56, 128]].forEach(([t, x, y]) => g.fillText(t as string, x as number, y as number));
});
/** calling cards with an episode's own message, one material per message */
const CARD_MATS = new Map<string, THREE.Material>();
const cardMat = (l: [string, string], name = '') => { const k = [...l, name].join('|'); if (!CARD_MATS.has(k)) CARD_MATS.set(k, new THREE.MeshBasicMaterial({map: cardTex(l[0], l[1], name), side: THREE.DoubleSide})); return CARD_MATS.get(k)!; };
/** exhibit board: title, a body outline with kidneys, and arrows (the balloon itself is 3D in front of it) */
const boardTex = () => paint(360, 480, (g) => {
  g.fillStyle = '#f4ead6'; g.fillRect(0, 0, 360, 480); g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 348, 468);
  g.fillStyle = '#2f4a6a'; g.fillRect(18, 18, 324, 70);
  g.fillStyle = '#f4ead6'; g.font = `900 38px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE HUMAN BODY', 180, 54);
  g.fillStyle = INK; g.font = `900 22px ${FONT}`; g.fillText('GINJAL', 90, 128); g.fillText('KANDUNG KEMIH', 180, 452);
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(90, 142); g.lineTo(150, 200); g.stroke();
  g.fillStyle = '#c8603a'; for (const x of [130, 230]) { g.beginPath(); g.ellipse(x, 190, 26, 40, 0, 0, 7); g.fill(); g.stroke(); }
  g.beginPath(); g.moveTo(140, 225); g.quadraticCurveTo(160, 290, 172, 330); g.moveTo(220, 225); g.quadraticCurveTo(200, 290, 188, 330); g.lineWidth = 6; g.stroke();
});
/** the toilet sign: big friendly letters, a little figure (it stares, the running gag) */
const signTex = () => paint(256, 96, (g) => {
  g.fillStyle = '#f4ead6'; g.fillRect(0, 0, 256, 96); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(4, 4, 248, 88);
  g.fillStyle = '#2f6f73'; g.font = `900 48px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TOILET', 150, 50);
  g.fillStyle = INK; g.beginPath(); g.arc(38, 30, 11, 0, 7); g.fill(); g.fillRect(29, 44, 18, 34);
  g.fillStyle = '#fdf9f6'; g.beginPath(); g.arc(34, 29, 3, 0, 7); g.arc(42, 29, 3, 0, 7); g.fill();
});
/** a heist map: museum floor plan, the East Gallery circled, a red X, a dotted route */
const mapTex = () => paint(360, 260, (g) => {
  g.fillStyle = '#efe0b8'; g.fillRect(0, 0, 360, 260); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(3, 3, 354, 254);
  g.lineWidth = 4; for (const [x, y, w, h] of [[30, 30, 120, 90], [150, 30, 180, 90], [30, 120, 300, 110]]) g.strokeRect(x, y, w, h);
  g.setLineDash([10, 8]); g.strokeStyle = '#2f4a6a'; g.beginPath(); g.moveTo(60, 220); g.lineTo(60, 160); g.lineTo(240, 160); g.lineTo(240, 80); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#c8352c'; g.lineWidth = 8; g.beginPath(); g.moveTo(222, 62); g.lineTo(258, 98); g.moveTo(258, 62); g.lineTo(222, 98); g.stroke();
  g.beginPath(); g.ellipse(240, 75, 70, 40, 0, 0, 7); g.lineWidth = 4; g.stroke();
  g.fillStyle = INK; g.font = `900 20px ${FONT}`; g.textAlign = 'center'; g.fillText('GALERI TIMUR', 240, 112);
});
const box = new THREE.BoxGeometry(1, 1, 1);
const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const sph = new THREE.SphereGeometry(0.5, 14, 10);
const plane = new THREE.PlaneGeometry(1, 1);
const disc = new THREE.CircleGeometry(0.5, 28);   // soft halo behind a lit sign
const ringGeo = new THREE.TorusGeometry(0.5, 0.045, 8, 32);
const tri = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.55); s.closePath(); return new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); })();
const diamondGeo = new THREE.OctahedronGeometry(0.5, 0);
const coneGeo = new THREE.ConeGeometry(0.5, 1, 20, 1, true);

const MAT = (() => {
  if (typeof document === 'undefined') return null as any;
  const pq = parquet(); pq.repeat.set(9, 7);
  const tl = tile(); tl.repeat.set(12, 8);
  const cl = cloth(); cl.repeat.set(4, 2);
  const mb = marbleTop(); mb.repeat.set(2, 2);
  const toon = (o: THREE.MeshToonMaterialParameters, gloss = 0) => lookToon(o, gloss);
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o);
  return {
    floor: toon({map: pq}), tile: toon({map: tl}), cloth: toon({map: cl}), marble: toon({map: mb}),
    wood: toon({color: '#5a3a2a'}), woodDark: toon({color: '#3a2418'}), woodLight: toon({color: '#7a5230'}),
    gold: toon({color: '#d8b040', emissive: '#3a2a08'}, 1.4), brass: toon({color: '#c8903a'}, 1.2),
    velvet: toon({color: '#6a2636'}), velvetDark: toon({color: '#4a1a26'}),
    candle: toon({color: '#f4ead6'}), plate: toon({color: '#efe4cc'}), serve: toon({color: '#d8ccb0'}),
    iron: toon({color: '#2a2a30'}), steel: toon({color: '#8a8898'}), copper: toon({color: '#c8703a'}, 1.15),
    stone: toon({color: '#8d8578'}),
    cheeseY: toon({color: '#f0c860'}), cheeseW: toon({color: '#f4ead6'}), cheeseR: toon({color: '#d8804a'}),
    glass: basic({color: '#cfe8f8', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false}),
    cobble: toon({color: '#4a4658'}),
    beadG: toon({color: '#f08aa8'}, 1.2), beadL: toon({color: '#7ab8e8'}, 1.2), bond: toon({color: '#f4ead6'}), handle: toon({color: '#c8352c'}, 1.2),
    card: basic({map: cardTex(), side: THREE.DoubleSide}), clockFace: basic({map: clockTex()}),
    armour: toon({color: '#a8acb8'}, 1.5), armourDark: toon({color: '#5a5e6a'}), slit: basic({color: '#0e0c12'}), eye: basic({color: '#fdf9f6'}),
    balloon: toon({color: '#e87a8a'}, 1.3), drop: toon({color: '#7ab8e8'}, 1.2), tea: toon({color: '#b8642a'}), ice: basic({color: '#eef6fa', transparent: true, opacity: 0.8}),
    board: basic({map: boardTex(), side: THREE.DoubleSide}), sign: basic({map: signTex()}), map: basic({map: mapTex(), side: THREE.DoubleSide}),
    beam: basic({color: '#fff2c8', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending}),
    halo: basic({color: '#ffe08a', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending}),
    thermos: toon({color: '#2f6f73'}, 1.2), pave: toon({color: '#c8b896'}), tableTop: toon({color: '#efe4cc'}), cafeChair: toon({color: '#2f4a6a'}),
    glow: basic({color: new THREE.Color(1.9, 2.3, 2.7)}), flame: basic({color: new THREE.Color(2.3, 1.4, 0.45)}),
    ember: basic({color: new THREE.Color(1.9, 0.8, 0.3)}), moon: new THREE.MeshBasicMaterial({color: '#f4ecd0', fog: false}),
    steam: basic({color: '#e8eef4', transparent: true, opacity: 0.28, depthWrite: false}),
  };
})();

// ---------- pieces ----------
/** small round dining chair: seat, four legs, padded back (back at local -z, sitter faces +z) */
const Chair: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={box} material={MAT.wood} position={[0, 0.45, 0]} scale={[0.5, 0.06, 0.48]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.velvet} position={[0, 0.49, 0]} scale={[0.43, 0.05, 0.4]} />
    {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z], i) => (
      <mesh key={i} geometry={box} material={MAT.woodDark} position={[x, 0.22, z]} scale={[0.05, 0.45, 0.05]} castShadow />
    ))}
    {[-0.21, 0.21].map((x) => <mesh key={'u' + x} geometry={box} material={MAT.woodDark} position={[x, 0.78, -0.21]} scale={[0.05, 0.72, 0.05]} castShadow />)}
    <mesh geometry={box} material={MAT.velvet} position={[0, 0.92, -0.21]} scale={[0.42, 0.44, 0.06]} castShadow />
    <mesh geometry={box} material={MAT.gold} position={[0, 1.15, -0.21]} scale={[0.44, 0.03, 0.07]} />
  </group>
);

/** three-branch brass candelabra with lit candles (flames are unlit so they stay bright at night) */
const Candelabra: React.FC<{s?: number}> = ({s = 1}) => (
  <group scale={s}>
    <mesh geometry={cyl} material={MAT.brass} position={[0, 0.1, 0]} scale={[0.16, 0.06, 0.16]} castShadow />
    <mesh geometry={cyl} material={MAT.brass} position={[0, 0.27, 0]} scale={[0.035, 0.42, 0.035]} castShadow />
    {[-0.2, 0, 0.2].map((x) => (
      <group key={x} position={[x, 0.5, 0]}>
        <mesh geometry={cyl} material={MAT.brass} position={[0, 0.04, 0]} scale={[0.028, 0.08, 0.028]} />
        <mesh geometry={cyl} material={MAT.candle} position={[0, 0.16, 0]} scale={[0.036, 0.24, 0.036]} castShadow />
        <mesh geometry={sph} material={MAT.flame} position={[0, 0.33, 0]} scale={[0.035, 0.09, 0.035]} />
        <mesh geometry={sph} material={MAT.ember} position={[0, 0.3, 0]} scale={[0.05, 0.12, 0.05]} />
      </group>
    ))}
    <mesh geometry={box} material={MAT.brass} position={[0, 0.36, 0]} scale={[0.48, 0.025, 0.03]} />
  </group>
);

/** crystal chandelier: brass ring, eight candles, glass drops, chains up out of frame. Sway pivots at the ceiling. */
const Chandelier: React.FC<{f: number; sway?: number}> = ({f, sway = 0}) => (
  <group position={[0, 4.5, 7.2]} rotation={[0, 0, sway * 0.05 * Math.sin(f * 0.045)]}>
    {[-1, 1].map((x) => <mesh key={x} geometry={box} material={MAT.brass} position={[x * 0.22, -0.35, 0]} scale={[0.02, 0.7, 0.02]} />)}
    <mesh geometry={cyl} material={MAT.brass} position={[0, -0.72, 0]} scale={[0.05, 0.12, 0.05]} />
    <mesh geometry={ringGeo} material={MAT.brass} position={[0, -0.86, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 1.15, 1.15]} />
    {Array.from({length: 8}, (_, i) => { const a = (i / 8) * Math.PI * 2, x = Math.cos(a) * 0.575, z = Math.sin(a) * 0.575;
      return (<group key={i} position={[x, -0.84, z]}>
        <mesh geometry={cyl} material={MAT.candle} position={[0, 0.08, 0]} scale={[0.026, 0.16, 0.026]} />
        <mesh geometry={sph} material={MAT.flame} position={[0, 0.19, 0]} scale={[0.028, 0.07, 0.028]} />
        <mesh geometry={sph} material={MAT.glass} position={[0, -0.12, 0]} scale={[0.05, 0.12, 0.05]} />
      </group>);
    })}
    {Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={'d' + i} geometry={sph} material={MAT.glass} position={[Math.cos(a) * 0.42, -1.02 - (i % 3) * 0.05, Math.sin(a) * 0.42]} scale={[0.05, 0.1, 0.05]} />; })}
  </group>
);

/** the Bintang Susu in its vitrine: wood plinth, glass case, velvet cushion, cut stone */
const Vitrine: React.FC<{glow?: number; f: number; teapot?: boolean}> = ({glow = 1, f, teapot}) => (
  <group position={[-4.0, 0, 5.0]}>
    <mesh geometry={box} material={MAT.wood} position={[0, 0.48, 0]} scale={[0.95, 0.96, 0.78]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.gold} position={[0, 0.98, 0]} scale={[1.02, 0.05, 0.84]} />
    <mesh geometry={box} material={MAT.velvetDark} position={[0, 1.02, 0]} scale={[0.7, 0.03, 0.55]} />
    <mesh geometry={box} material={MAT.glass} position={[0, 1.42, 0]} scale={[0.82, 0.8, 0.66]} />
    <mesh geometry={box} material={MAT.gold} position={[0, 1.83, 0]} scale={[0.86, 0.04, 0.7]} />
    {teapot ? <group position={[0, 1.04, 0]} rotation={[0, 0.5 + f * 0.006, 0]}><Teapot glow={glow} /></group> : <group position={[0, 1.18, 0]} rotation={[0, f * 0.012, 0]}>
      <mesh geometry={diamondGeo} material={MAT.glow} scale={[0.15 * (0.8 + 0.2 * glow), 0.22 * (0.8 + 0.2 * glow), 0.15 * (0.8 + 0.2 * glow)]} />
    </group>}
    <mesh geometry={plane} material={MAT.gold} position={[0, 0.7, 0.395]} scale={[0.6, 0.16, 1]} />
  </group>
);

/** the big double door: two panelled leaves hinged at the outside posts (open 0..1 swings into the room) */
const DoubleDoor: React.FC<{open?: number; locked?: number}> = ({open = 0, locked = 0}) => {
  const W = 0.82, H = 3.1;
  const leaf = (s: -1 | 1) => (
    <group position={[s * W, 0, 0]} rotation={[0, -s * open * 1.55, 0]}>
      <mesh geometry={box} material={MAT.woodDark} position={[-s * W / 2, H / 2, 0]} scale={[W, H, 0.09]} castShadow receiveShadow />
      {[0.7, 1.55, 2.4].map((y) => <mesh key={y} geometry={box} material={MAT.woodLight} position={[-s * W / 2, y, 0.055]} scale={[W * 0.66, y === 2.4 ? 0.7 : 0.6, 0.02]} />)}
      <mesh geometry={sph} material={MAT.gold} position={[-s * (W - 0.12), 1.5, 0.075]} scale={0.06} />
    </group>
  );
  return (
    <group position={[4.9, 0, -1.5]}>
      {[-1, 1].map((s) => <mesh key={'p' + s} geometry={box} material={MAT.wood} position={[s * (W + 0.1), H / 2 + 0.1, 0]} scale={[0.2, H + 0.2, 0.18]} castShadow />)}
      <mesh geometry={box} material={MAT.wood} position={[0, H + 0.2, 0]} scale={[2 * W + 0.4, 0.24, 0.2]} castShadow />
      <mesh geometry={box} material={MAT.gold} position={[0, H + 0.05, 0.02]} scale={[2 * W + 0.44, 0.05, 0.22]} />
      {leaf(-1)}{leaf(1)}
      {locked > 0.02 && <mesh geometry={sph} material={MAT.gold} position={[0, 1.5, 0.1]} scale={0.055 * (0.7 + 0.3 * locked)} />}
    </group>
  );
};

/** a plate with cutlery and a glass, one place setting */
const Setting: React.FC<{x: number; z: number; pudding?: boolean}> = ({x, z, pudding}) => (
  <group position={[x, 0.8, z]}>
    <mesh geometry={cyl} material={MAT.plate} position={[0, 0.012, 0]} scale={[0.3, 0.024, 0.3]} />
    <mesh geometry={cyl} material={MAT.serve} position={[0, 0.026, 0]} scale={[0.19, 0.012, 0.19]} />
    <mesh geometry={box} material={MAT.steel} position={[-0.2, 0.014, 0]} scale={[0.016, 0.012, 0.2]} />
    <mesh geometry={box} material={MAT.steel} position={[0.2, 0.014, 0.02]} scale={[0.016, 0.012, 0.21]} />
    <mesh geometry={cyl} material={MAT.glass} position={[0.26, 0.06, -0.16]} scale={[0.06, 0.12, 0.06]} />
    {pudding && (
      <group position={[0, 0.02, 0]}>
        {[['#f4ead6', 0.05], ['#f0c860', 0.115], ['#d8804a', 0.18]].map(([c, y], i) => (
          <mesh key={i} geometry={cyl} material={[MAT.cheeseW, MAT.cheeseY, MAT.cheeseR][i]} position={[0, y as number, 0]} scale={[0.17 - i * 0.018, 0.07, 0.17 - i * 0.018]} castShadow />
        ))}
        <mesh geometry={sph} material={MAT.flame} position={[0, 0.24, 0]} scale={[0.03, 0.05, 0.03]} />
      </group>
    )}
  </group>
);

/** the long dinner table: cloth, plates, candelabra, pudding at the host's place */
const DiningTable: React.FC<{t?: ManorProps['table']}> = ({t = {}}) => (
  // sunk 0.24 so the top sits at ~0.57 m: waist height for the cast (legs end under the floor), guests read above it
  <group position={[0, -0.24, 7.2]}>
    <mesh geometry={box} material={MAT.cloth} position={[0, 0.63, 0]} scale={[3.5, 0.34, 1.12]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.cloth} position={[0, 0.79, 0]} scale={[3.56, 0.045, 1.18]} receiveShadow />
    {[[-1.5, -0.42], [1.5, -0.42], [-1.5, 0.42], [1.5, 0.42]].map(([x, z], i) => (
      <mesh key={i} geometry={box} material={MAT.woodDark} position={[x, 0.32, z]} scale={[0.09, 0.64, 0.09]} castShadow />
    ))}
    {[-1.5, 0, 1.5].map((x) => <mesh key={'t' + x} geometry={box} material={MAT.cloth} position={[x, 0.5, 0]} scale={[0.2, 0.3, 1.1]} />)}
    {[[-2.3, -0.16], [-2.3, 0.16], [-0.95, -0.16], [-0.95, 0.16], [0.4, -0.16], [0.4, 0.16], [1.65, -0.16], [1.65, 0.16]].map(([x, z], i) => (
      <Setting key={i} x={x} z={z - 0.52} pudding={i === 4 && (t.pudding ?? 1) > 0.5} />
    ))}
    <group position={[-1.75, 0.81, -0.1]}><Candelabra s={1.15} /></group>
    <group position={[1.85, 0.81, -0.1]}><Candelabra s={0.9} /></group>
    <mesh geometry={cyl} material={MAT.brass} position={[0, 0.88, 0]} scale={[0.22, 0.12, 0.22]} castShadow />
    {[[-0.06, 0.03], [0.05, -0.04], [0.02, 0.06]].map(([x, z], i) => <mesh key={'f' + i} geometry={sph} material={[MAT.cheeseR, MAT.cheeseY, MAT.cheeseR][i]} position={[x, 0.97, z]} scale={0.1} />)}
  </group>
);

/** chef's work table with the cheese board; everything on it is 3D because hands touch it */
const KitchenTable: React.FC<{cheese?: ManorProps['cheese']; f: number}> = ({cheese, f}) => (
  // sunk 0.24 like the dining table: the work top sits at ~0.7 m, waist height for the cast
  <group position={[0, -0.24, 7.4]}>
    <mesh geometry={box} material={MAT.marble} position={[0, 0.9, 0]} scale={[2.4, 0.09, 1.2]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.wood} position={[0, 0.845, 0]} scale={[2.3, 0.08, 1.1]} />
    {[[-1.05, -0.46], [1.05, -0.46], [-1.05, 0.46], [1.05, 0.46]].map(([x, z], i) => (
      <mesh key={i} geometry={box} material={MAT.woodDark} position={[x, 0.4, z]} scale={[0.11, 0.8, 0.11]} castShadow />
    ))}
    <mesh geometry={box} material={MAT.wood} position={[0, 0.2, 0]} scale={[2.1, 0.06, 1.0]} />
    {[[-0.6, '#d8c49a'], [-0.25, '#a8c0a0'], [0.15, '#e2a640']].map(([x, c], i) => (
      <mesh key={'b' + i} geometry={cyl} material={i === 0 ? MAT.serve : i === 1 ? MAT.stone : MAT.copper} position={[x as number, 0.29, 0]} scale={[0.3, 0.16, 0.3]} castShadow />
    ))}
    {cheese && (cheese.board ?? 1) > 0.02 && (
      <group position={[0.45, 0.96, 0.12]} rotation={[0, -0.22, 0]} scale={cheese.board ?? 1}>
        <mesh geometry={box} material={MAT.woodLight} position={[0, 0.03, 0]} scale={[0.72, 0.05, 0.44]} castShadow />
        {[-0.18, 0.02, 0.2].map((x, i) => (
          <group key={'c' + i} position={[x, 0.06, (i - 1) * 0.05]} rotation={[0, (i - 1) * 0.4, 0]}>
            <mesh geometry={tri} material={[MAT.cheeseY, MAT.cheeseW, MAT.cheeseR][i]} scale={[0.24, 0.2, 0.14 * (1 - (cheese.cut ?? 0) * 0.6)]} castShadow />
          </group>
        ))}
        <mesh geometry={box} material={MAT.steel} position={[0.1, 0.09, 0.2]} rotation={[0, 0.4, 0]} scale={[0.03, 0.013, 0.4]} />
        <mesh geometry={sph} material={MAT.velvetDark} position={[-0.26, 0.08, 0.12]} scale={[0.1, 0.07, 0.1]} />
      </group>
    )}
    <mesh geometry={box} material={MAT.woodLight} position={[-0.75, 0.97, 0.05]} scale={[1.0, 0.04, 0.62]} />
    {[[-1.05, -0.1], [-0.78, 0.12], [-0.46, -0.05]].map(([x, z], i) => (
      <group key={'v' + i} position={[x, 1.0, z]}>{[[0, 0], [0.07, 0.02], [0.03, -0.07]].map(([dx, dz], j) => <mesh key={j} geometry={cyl} material={MAT.copper} position={[dx, 0.03, dz]} scale={[0.16, 0.14 + j * 0.02, 0.16]} castShadow />)}</group>
    ))}
    <mesh geometry={cyl} material={MAT.iron} position={[1.05, 1.0, -0.28]} scale={[0.26, 0.2, 0.26]} castShadow />
    <mesh geometry={cyl} material={MAT.steel} position={[1.05, 1.11, -0.28]} scale={[0.28, 0.02, 0.28]} />
    <mesh geometry={box} material={MAT.woodLight} position={[1.05, 1.14, -0.28]} scale={[0.5, 0.03, 0.04]} rotation={[0, 0.6, 0]} />
  </group>
);

/** pot steam: three soft puffs rising, deterministic per frame */
const Steam: React.FC<{x: number; y: number; z: number; f: number; k?: number}> = ({x, y, z, f, k = 1}) => (
  <group position={[x, y, z]}>
    {[0, 1, 2].map((i) => { const t = ((f / 30) * 0.35 + i / 3) % 1; const s = 0.1 + t * 0.26;
      return <mesh key={i} geometry={sph} material={MAT.steam} position={[Math.sin(t * 6.3 + i) * 0.05, t * 0.55, Math.cos(t * 5.1 + i) * 0.04]} scale={[s, s * 0.8, s]} />; })}
    <mesh geometry={sph} material={MAT.steam} position={[0, 0.02, 0]} scale={[0.2 * k, 0.08, 0.2 * k]} />
  </group>
);

/** cast-iron range with a copper pot and two burners */
const Range: React.FC<{f: number; steam?: number}> = ({f, steam = 1}) => (
  <group position={[-2.9, 0, 6.3]}>
    <mesh geometry={box} material={MAT.iron} position={[0, 0.48, 0]} scale={[1.8, 0.96, 0.8]} castShadow receiveShadow />
    <mesh geometry={box} material={MAT.steel} position={[0, 0.97, 0]} scale={[1.86, 0.05, 0.86]} />
    {[-0.45, 0.45].map((x) => <mesh key={x} geometry={cyl} material={MAT.iron} position={[x, 1.0, 0]} scale={[0.42, 0.03, 0.42]} />)}
    <mesh geometry={cyl} material={MAT.copper} position={[-0.45, 1.12, 0]} scale={[0.44, 0.24, 0.44]} castShadow />
    <mesh geometry={cyl} material={MAT.copper} position={[0.45, 1.08, 0]} scale={[0.3, 0.16, 0.3]} castShadow />
    {steam > 0.02 && <Steam x={-0.45} y={1.25} z={0} f={f} k={steam} />}
    {[-0.5, 0, 0.5].map((x) => <mesh key={'k' + x} geometry={sph} material={MAT.brass} position={[x, 0.75, 0.42]} scale={0.06} />)}
  </group>
);

/** lactose chain: n pairs of beads (pink glucose + blue galactose) joined by a bond; snipped pairs drift apart */
const Beads: React.FC<{b: NonNullable<ManorProps['beads']>}> = ({b}) => {
  const n = b.n ?? 6, cut = b.cut ?? 0, k = b.k ?? 1, step = 0.2;
  return (
    <group position={b.p} scale={k}>
      {Array.from({length: n}, (_, i) => {
        const c = Math.max(0, Math.min(1, cut * n - i)), x = (i - (n - 1) / 2) * step;
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh geometry={sph} material={MAT.beadG} position={[-0.045 - 0.05 * c, 0.05, 0.03 * c]} scale={0.08} castShadow />
            <mesh geometry={sph} material={MAT.beadL} position={[0.045 + 0.05 * c, 0.05, -0.03 * c]} scale={0.08} castShadow />
            {c < 0.5 && <mesh geometry={box} material={MAT.bond} position={[0, 0.05, 0]} scale={[0.06, 0.018, 0.018]} />}
            {i < n - 1 && <mesh geometry={box} material={MAT.bond} position={[step / 2, 0.05, 0]} scale={[step - 0.17, 0.014, 0.014]} />}
          </group>
        );
      })}
    </group>
  );
};

/** giant scissors: two steel blades on a pivot with red ring handles; `open` swings the blades apart */
const Scissors: React.FC<{sc: NonNullable<ManorProps['scissors']>}> = ({sc}) => {
  const a = (sc.open ?? 0) * 0.45;
  const half = (sgn: 1 | -1) => (
    <group rotation={[0, 0, sgn * a]}>
      <mesh geometry={box} material={MAT.steel} position={[0, 0.34, 0]} scale={[0.07, 0.62, 0.02]} castShadow />
      <mesh geometry={ringGeo} material={MAT.handle} position={[sgn * 0.09, -0.16, 0]} scale={0.22} />
      <mesh geometry={box} material={MAT.handle} position={[sgn * 0.04, -0.03, 0]} scale={[0.05, 0.12, 0.03]} />
    </group>
  );
  return (
    <group position={sc.p} rotation={[0, sc.ry ?? 0, sc.rz ?? 0]} scale={sc.s ?? 1}>
      {half(1)}{half(-1)}
      <mesh geometry={cyl} material={MAT.brass} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.05, 0.05]} />
    </group>
  );
};

// ---------- museum pieces ----------
/** the Emperor's Golden Teapot: squat gold body, lid with knob, spout and handle (sits on y = 0) */
const Teapot: React.FC<{glow?: number}> = ({glow = 1}) => (
  <group scale={0.9 + 0.1 * glow}>
    <mesh geometry={sph} material={MAT.gold} position={[0, 0.12, 0]} scale={[0.3, 0.22, 0.3]} castShadow />
    <mesh geometry={cyl} material={MAT.gold} position={[0, 0.24, 0]} scale={[0.16, 0.04, 0.16]} />
    <mesh geometry={sph} material={MAT.velvet} position={[0, 0.28, 0]} scale={0.05} />
    <mesh geometry={cyl} material={MAT.gold} position={[0.17, 0.15, 0]} rotation={[0, 0, -0.9]} scale={[0.035, 0.2, 0.035]} />
    <mesh geometry={ringGeo} material={MAT.gold} position={[-0.16, 0.14, 0]} scale={[0.16, 0.16, 0.5]} />
  </group>
);

/** suit of armour on a stone plinth. Somebody can hide inside: shake rattles it, visor lifts, eyes show in the slit */
const Armour: React.FC<{a: NonNullable<ManorProps['armour']>; f: number}> = ({a, f}) => {
  const sh = a.shake ?? 0, jx = sh * 0.018 * Math.sin(f * 1.9), jr = sh * 0.04 * Math.sin(f * 2.3 + 1);
  return (
    <group position={a.p ?? [2.4, 0, 4.9]} rotation={[0, a.ry ?? -0.25, 0]}>
      <mesh geometry={box} material={MAT.stone} position={[0, 0.12, 0]} scale={[0.9, 0.24, 0.7]} castShadow receiveShadow />
      <group position={[jx, 0.24, 0]} rotation={[0, 0, jr]}>
        {[-0.13, 0.13].map((x) => <group key={x}>
          <mesh geometry={cyl} material={MAT.armour} position={[x, 0.42, 0]} scale={[0.13, 0.8, 0.13]} castShadow />
          <mesh geometry={sph} material={MAT.armour} position={[x, 0.45, 0.04]} scale={[0.15, 0.13, 0.15]} />
          <mesh geometry={box} material={MAT.armourDark} position={[x, 0.04, 0.05]} scale={[0.17, 0.08, 0.28]} />
        </group>)}
        <mesh geometry={cyl} material={MAT.armour} position={[0, 1.15, 0]} scale={[0.46, 0.7, 0.34]} castShadow />
        <mesh geometry={sph} material={MAT.armour} position={[0, 0.84, 0]} scale={[0.46, 0.26, 0.34]} />
        <mesh geometry={box} material={MAT.armourDark} position={[0, 0.82, 0]} scale={[0.48, 0.06, 0.36]} />
        {[-1, 1].map((s) => <group key={s} position={[s * 0.3, 1.42, 0]} rotation={[s > 0 ? -(a.arm ?? 0) * 1.3 : 0, 0, s * (0.12 + jr * 3)]}>
          <mesh geometry={sph} material={MAT.armour} scale={[0.2, 0.16, 0.2]} castShadow />
          <mesh geometry={cyl} material={MAT.armour} position={[s * 0.04, -0.36, 0]} scale={[0.1, 0.6, 0.1]} castShadow />
          <mesh geometry={sph} material={MAT.armourDark} position={[s * 0.04, -0.7, 0.02]} scale={0.1} />
        </group>)}
        <group position={[0, 1.78, 0]} rotation={[(a.nod ?? 0) * 0.32, 0, 0]}>
          <mesh geometry={sph} material={MAT.armour} scale={[0.4, 0.44, 0.4]} castShadow />
          <mesh geometry={box} material={MAT.velvet} position={[0, 0.25, 0]} scale={[0.04, 0.12, 0.34]} />
          <mesh geometry={box} material={MAT.slit} position={[0, 0.02, 0.19]} scale={[0.26, 0.05, 0.02]} />
          {(a.eyes ?? 0) > 0.02 && [-0.06, 0.06].map((x) => <mesh key={x} geometry={sph} material={MAT.eye} position={[x, 0.02, 0.2]} scale={[0.03, 0.03 * (a.eyes ?? 0), 0.01]} />)}
          {/* visor plate slides up over the brow (a hinge rotation read as a propeller hat) */}
          <mesh geometry={sph} material={MAT.armourDark} position={[0, -0.1 + (a.visor ?? 0) * 0.2, 0.15 + (a.visor ?? 0) * 0.03]} scale={[0.34, 0.2, 0.12]} />
        </group>
      </group>
    </group>
  );
};

/** easel board with the body chart; a rubber balloon (the bladder) fills, a brass tap (the kidneys) drips into it, a red ring (the gate) pinches its neck */
const Board: React.FC<{b: NonNullable<ManorProps['board']>; f: number}> = ({b, f}) => {
  const fill = b.fill ?? 0.3, r = 0.14 + 0.2 * fill, drip = b.drip ?? 0, gate = b.gate ?? 1;
  return (
    <group position={b.p ?? [-1.5, 0, 4.4]} rotation={[0, b.ry ?? 0.2, 0]} scale={b.k ?? 1}>
      {[-0.45, 0.45].map((x) => <mesh key={x} geometry={box} material={MAT.woodDark} position={[x, 0.9, -0.05]} rotation={[0.08, 0, 0]} scale={[0.06, 1.8, 0.06]} castShadow />)}
      <mesh geometry={box} material={MAT.wood} position={[0, 1.35, -0.02]} scale={[1.0, 1.32, 0.04]} castShadow />
      <mesh geometry={plane} material={MAT.board} position={[0, 1.35, 0.005]} scale={[0.94, 1.25, 1]} />
      <mesh geometry={box} material={MAT.wood} position={[0, 0.66, 0.12]} scale={[1.0, 0.04, 0.3]} />
      <group position={[0, 0.68 + r, 0.3]}>   {/* off the board face: closer, the screen-space shading drew a dark ring on it */}
        <mesh geometry={sph} material={MAT.balloon} scale={[r * 2 * (1 + 0.12 * (b.sag ?? 0)), r * 2.1 * (1 - 0.18 * (b.sag ?? 0)), r * 2]} />   {/* no cast shadow: it drew a dark ring on the board */}
        {(b.eyes ?? 0) > 0.02 && [-1, 1].map((e) => <group key={e} position={[e * r * 0.38, r * 0.25, r * 0.95]}>
          <mesh geometry={sph} material={MAT.eye} scale={[r * 0.36, r * 0.42 * (b.eyes ?? 0), r * 0.1]} />
          <mesh geometry={sph} material={MAT.slit} position={[0, 0, r * 0.05]} scale={[r * 0.16, r * 0.2 * (b.eyes ?? 0), r * 0.06]} />
        </group>)}
        <mesh geometry={cyl} material={MAT.balloon} position={[0, -r - 0.02, 0]} scale={[0.04, 0.06, 0.04]} />
        <mesh geometry={ringGeo} material={MAT.handle} position={[0, -r - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.12 + 0.04 * (1 - gate)} />
      </group>
      <group position={[0, 1.42, 0.16]}>
        <mesh geometry={cyl} material={MAT.brass} rotation={[Math.PI / 2, 0, 0]} scale={[0.04, 0.2, 0.04]} />
        <mesh geometry={cyl} material={MAT.brass} position={[0, -0.06, 0.1]} scale={[0.035, 0.12, 0.035]} />
        <mesh geometry={box} material={MAT.brass} position={[0, 0.06, 0.02]} scale={[0.12, 0.03, 0.03]} />
        {drip > 0.02 && [0, 1, 2].map((i) => { const t = ((f * 0.04 + i / 3) % 1); const y = -0.14 - t * (0.6 - r); return <mesh key={i} geometry={sph} material={MAT.drop} position={[0, y, 0.1]} scale={[0.03 * drip, 0.045 * drip, 0.03 * drip]} />; })}
      </group>
    </group>
  );
};

/** two toilet doors with signs at the end of the corridor (back wall, facing +z) */
const ToiletDoors: React.FC<{t: NonNullable<ManorProps['toilet']>}> = ({t}) => {
  const W = 0.9, H = 2.3, glow = t.glow ?? 0;
  return (
    <group position={[4.6, 0, 1.6]} rotation={[0, -0.35, 0]}>
      <mesh geometry={box} material={MAT.stone} position={[0, H / 2 + 0.2, -0.12]} scale={[2 * W + 1.0, H + 0.8, 0.14]} receiveShadow />
      {[-1, 1].map((s, i) => (
        <group key={s} position={[s * (W / 2 + 0.15), 0, 0]}>
          <mesh geometry={box} material={MAT.wood} position={[0, H / 2 + 0.05, -0.02]} scale={[W + 0.16, H + 0.12, 0.08]} />
          <group position={[-W / 2, 0, 0.02]} rotation={[0, -(t.open?.[i] ?? 0) * 1.4, 0]}>
            <mesh geometry={box} material={MAT.woodLight} position={[W / 2, H / 2, 0]} scale={[W, H, 0.06]} castShadow />
            <mesh geometry={sph} material={MAT.brass} position={[W - 0.12, 1.05, 0.05]} scale={0.05} />
            {glow > 0.3 && <mesh geometry={disc} material={MAT.halo} position={[W / 2, 1.7, 0.042]} scale={[0.95 * glow, 0.5 * glow, 1]} />}
            <mesh geometry={plane} material={MAT.sign} position={[W / 2, 1.7, 0.05]} scale={[0.62 * (1 + 0.06 * glow), 0.23 * (1 + 0.06 * glow), 1]} />
          </group>
        </group>
      ))}
    </group>
  );
};

/** a torch: body + head along local +z; `on` shows a soft additive light cone */
const Torch: React.FC<{t: NonNullable<ManorProps['torch']>}> = ({t}) => (
  <group position={t.p} rotation={[t.rx ?? 0, t.ry ?? 0, 0]}>
    <mesh geometry={cyl} material={MAT.iron} rotation={[Math.PI / 2, 0, 0]} scale={[0.05, 0.24, 0.05]} castShadow />
    <mesh geometry={cyl} material={MAT.steel} position={[0, 0, 0.15]} rotation={[Math.PI / 2, 0, 0]} scale={[0.08, 0.08, 0.08]} />
    {(t.on ?? 1) > 0.02 && <>
      <mesh geometry={sph} material={MAT.glow} position={[0, 0, 0.19]} scale={[0.07, 0.07, 0.02]} />
      <mesh geometry={coneGeo} material={MAT.beam} position={[0, 0, 0.19 + 1.4]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.9 * (t.on ?? 1), 2.8, 0.9 * (t.on ?? 1)]} />
    </>}
  </group>
);

/** tea thermos with its cup-lid; tilt pours toward local +x into the cup */
const Thermos: React.FC<{t: NonNullable<ManorProps['thermos']>; f: number}> = ({t, f}) => (
  <group>
    <group position={t.p} rotation={[0, 0, -(t.tilt ?? 0) * 1.6]}>
      <mesh geometry={cyl} material={MAT.thermos} position={[0, 0.16, 0]} scale={[0.11, 0.32, 0.11]} castShadow />
      <mesh geometry={cyl} material={MAT.steel} position={[0, 0.34, 0]} scale={[0.08, 0.05, 0.08]} />
      <mesh geometry={box} material={MAT.steel} position={[0, 0.2, 0]} scale={[0.115, 0.02, 0.115]} />
    </group>
    {t.cup && <group position={t.cup}>
      <mesh geometry={cyl} material={MAT.steel} position={[0, 0.05, 0]} scale={[0.1, 0.1, 0.1]} />
      {(t.tilt ?? 0) > 0.5 && <Steam x={0} y={0.12} z={0} f={f} k={0.3} />}
    </group>}
  </group>
);

/** a tall iced-tea glass: glass sleeve, tea column at `level`, ice cubes floating on top, a straw */
const TeaGlass: React.FC<{p: V3; level: number}> = ({p, level}) => (
  <group position={p}>
    <mesh geometry={cyl} material={MAT.glass} position={[0, 0.16, 0]} scale={[0.13, 0.32, 0.13]} />
    {level > 0.02 && <mesh geometry={cyl} material={MAT.tea} position={[0, 0.01 + 0.15 * level, 0]} scale={[0.115, 0.3 * level, 0.115]} />}
    {[[-0.03, 0.02], [0.03, -0.02], [0.0, 0.035]].map(([x, z], i) => <mesh key={i} geometry={box} material={MAT.ice} position={[x, 0.04 + 0.28 * level + i * 0.01, z]} rotation={[0.3 * i, 0.5 * i, 0]} scale={0.05} />)}
    <mesh geometry={cyl} material={MAT.handle} position={[0.04, 0.3, 0]} rotation={[0, 0, -0.2]} scale={[0.012, 0.36, 0.012]} />
  </group>
);

/** round café table on the pavement with the map and the two big iced teas */
// top at 0.6 m: waist height for the cast, like the dining table
const CafeTable: React.FC<{c: NonNullable<ManorProps['cafe']>}> = ({c}) => (
  <group position={[0, 0, 7.2]}>
    <mesh geometry={cyl} material={MAT.tableTop} position={[0, 0.6, 0]} scale={[1.2, 0.05, 1.2]} castShadow receiveShadow />
    <mesh geometry={cyl} material={MAT.iron} position={[0, 0.3, 0]} scale={[0.07, 0.6, 0.07]} />
    <mesh geometry={cyl} material={MAT.iron} position={[0, 0.02, 0]} scale={[0.5, 0.04, 0.5]} />
    {(c.map ?? 1) > 0.02 && <mesh geometry={plane} material={MAT.map} position={[-0.12, 0.632, 0.05]} rotation={[-Math.PI / 2, 0, 0.15]} scale={[0.62 * (c.map ?? 1), 0.45, 1]} />}
    {c.one && <TeaGlass p={[c.one.x, 0.625, c.one.z]} level={c.one.level ?? 1} />}
    {!c.empty && !c.one && <>
      <TeaGlass p={[0.3, 0.625, -0.18]} level={c.tea?.[0] ?? 1} />
      <TeaGlass p={[0.42, 0.625, 0.12]} level={c.tea?.[1] ?? 1} />
    </>}
  </group>
);
const CafeChair: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh geometry={cyl} material={MAT.cafeChair} position={[0, 0.45, 0]} scale={[0.42, 0.05, 0.42]} castShadow />
    {[[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].map(([x, z], i) => <mesh key={i} geometry={cyl} material={MAT.iron} position={[x, 0.22, z]} scale={[0.025, 0.45, 0.025]} />)}
    <mesh geometry={box} material={MAT.cafeChair} position={[0, 0.75, -0.19]} scale={[0.4, 0.5, 0.04]} castShadow />
  </group>
);

// ---------- scenes ----------
const HALL = {wall: '#3e5849', wains: '#2c4034', curtain: '#6a2636'}, MUSEUM = {wall: '#34465a', wains: '#263444', curtain: '#5a2a3a'};
const tall = (x: number, curtain: string) => ({x, y: 2.35, w: 1.25, h: 2.2, curtain, frame: '#d8c8a0'});
/** the garden at night, seen through the windows */
const NightGarden: React.FC = () => <><SkyDome kind="night" /><FarGround haze={false} col="#141e38" /><Merged id="nightGarden" cast={false} haze={false} build={(b) => { for (let i = -8; i <= 8; i++) b.at([i * 2.3, 0, -6 - Math.abs(i % 3)], 0, () => buildCypress(b, {h: 3.4 + ((i * i) % 4) * 0.5, leaf: '#14263c'})); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.at([s * (13 + i % 2), 0, i * 2.6], 0, () => buildCypress(b, {h: 3.6 + (i % 3) * 0.5, leaf: '#14263c'})); b.box('#121e34', [0, 0.5, -4.6], [44, 1, 0.8]); }} /></>;
/** a high panelled room: damask, wainscot, tall windows with curtains, pictures and candle brackets between them. The back wall is at z = -1.65 */
const GrandRoom: React.FC<{c: typeof HALL; back: number[]; pics: [number, number][]}> = ({c, back, pics}) => <>
  <NightGarden />
  <Room w={17.4} h={4.55} z0={-1.65} z1={15.5} wall={c.wall} pattern="damask" wainscot={{h: 1.1, col: c.wains, panels: true}} trim="#c9a23a" ceiling="#8a7a68" beams="#5a3a2a" back={{windows: back.map((x) => tall(x, c.curtain))}} left={{windows: [-3.4, 1.4].map((x) => tall(x, c.curtain))}} right={{windows: [-1.4, 3.4].map((x) => tall(x, c.curtain))}} />
  {pics.map(([x, art]) => <React.Fragment key={x}><Picture p={[x, 2.75, -1.63]} w={0.86} h={1.1} art={art} frame="#c9a23a" /><Sconce p={[x, 1.62, -1.62]} /></React.Fragment>)}
  {([[-8.68, 1], [8.68, -1]] as const).map(([x, s]) => [4.0, 9].map((z, i) => <React.Fragment key={x + '' + z}><Picture p={[x, 2.75, z]} ry={s * Math.PI / 2} w={0.86} h={1.1} art={1 + i} frame="#c9a23a" /><Sconce p={[x, 1.62, z]} ry={s * Math.PI / 2} /></React.Fragment>))}
</>;
const GrandHall: React.FC = () => <><GrandRoom c={HALL} back={[-2.2, 1.9, 7.3]} pics={[[-3.9, 1], [-0.15, 0], [3.4, 1]]} /><Fireplace p={[-6.2, 0, -1.63]} w={2.2} h={1.5} /></>;
const Dining: React.FC<{m: ManorProps; f: number}> = ({m, f}) => (
  <group>
    <mesh geometry={box} material={MAT.floor} position={[0, -0.06, 6]} scale={[26, 0.12, 22]} receiveShadow />
    <GrandHall />
    <Chandelier f={f} sway={m.chandelier ?? 0.4} />
    <DiningTable t={m.table} />
    {m.chairs !== false && [[-2.25, 6.45], [1.25, 6.45], [-2.25, 6.45 + 1.5]].map(([x, z], i) => <Chair key={i} p={[x, 0, z]} ry={0} />)}
    {m.chairs !== false && <>
      <Chair p={[-2.55, 0, 7.85]} ry={-Math.PI / 2} />
      <Chair p={[2.55, 0, 7.85]} ry={Math.PI / 2} />
      <Chair p={[-1.15, 0, 8.05]} ry={Math.PI} />
      <Chair p={[1.15, 0, 8.05]} ry={Math.PI} />
    </>}
    <Vitrine glow={m.diamond?.glow ?? 1} f={f} />
    <DoubleDoor open={m.door?.open ?? 0} locked={m.door?.locked ?? 0} />
  </group>
);

/** copper pans and herbs on a rail */
const panRail = (b: Build) => { b.bar('#3a3038', [-4.4, 3.25, 0.12], [3.0, 3.25, 0.12], 0.04); for (let i = 0; i < 12; i++) { const x = -4.2 + i * 0.6; if (i % 3 === 2) { b.geo('col', G.lowSph, i % 2 ? '#6f8f45' : '#8aa04a', [x, 2.98, 0.14], [0.2, 0.46, 0.16]); continue; } const r = 0.3 - (i % 4) * 0.03; b.bar('#8a6a3a', [x, 3.23, 0.13], [x, 2.98, 0.13], 0.025); b.geo('gloss', G.cyl, '#c8703a', [x, 2.98 - r / 2, 0.13], [r, 0.07, r], [Math.PI / 2, 0, 0]); } };
/** piles of plates and bowls */
const plates = (b: Build) => { for (const [x, z, n, d] of [[-0.55, 0, 9, 0.28], [-0.2, 0.12, 5, 0.34], [0.2, -0.05, 12, 0.24], [0.56, 0.1, 6, 0.3]] as const) for (let i = 0; i < n; i++) b.cyl(i % 3 ? '#efe4cc' : '#9ab4c4', [x, 0.015 + i * 0.026, z], d, 0.02); b.geo('gloss', G.pot, '#c8703a', [0.56, 0.24, 0.1], [0.3, 0.15, 0.3]); };
const Kitchen: React.FC<{m: ManorProps; f: number}> = ({m, f}) => (
  <group>
    <mesh geometry={box} material={MAT.tile} position={[0, -0.06, 6]} scale={[26, 0.12, 22]} receiveShadow />
    <NightGarden />
    <Room w={16} h={4.35} z0={0.4} z1={15} wall="#e2d3b4" pattern="wallTile" wainscot={null} trim="#b98a4a" ceiling="#d8c8a8" beams="#7a5230" back={{windows: [{x: 2.6, y: 2.2, w: 1.5, h: 1.5, frame: '#f4ead6'}]}} left={{windows: [{x: -1, y: 2.2, w: 1.4, h: 1.4, frame: '#f4ead6'}]}} />
    <Shelf p={[-2.9, 1.25, 0.42]} w={3} h={1.25} levels={2} d={0.3} goods="pots" back={false} /><Shelf p={[0.2, 0, 0.42]} w={2} h={2.3} levels={5} goods="pots" /><Shelf p={[5.6, 0, 0.42]} w={2.4} h={2.2} levels={4} goods="bottles" />
    <group position={[-0.9, 0, 0.5]}><Merged id="kitchenRail" cast={false} build={panRail} /></group>
    <KitchenTable cheese={m.cheese} f={f} />
    <Range f={f} steam={m.steam ?? 1} />
    <Table p={[2.9, 0, 2.6]} w={1.6} d={0.7} h={0.66} col="#7a5230" /><group position={[2.9, 0.66, 2.6]}><Merged id="kitchenPlates" build={plates} /></group>
    <Crates p={[4.6, 0, 3.4]} ry={-0.5} goods="cabbage" /><Crates p={[-6.0, 0, 1.6]} ry={0.4} goods="carrot" seed={3} />
    {/* pendant lamp: the practical light the interior rig is centred on */}
    <group position={[0, 4.4, 7.2]}>
      <mesh geometry={cyl} material={MAT.woodDark} position={[0, -0.6, 0]} scale={[0.03, 1.1, 0.03]} />
      <mesh geometry={cyl} material={MAT.copper} position={[0, -1.2, 0]} scale={[0.6, 0.22, 0.6]} />
      <mesh geometry={sph} material={MAT.flame} position={[0, -1.32, 0]} scale={[0.16, 0.16, 0.16]} />
    </group>
  </group>
);

/** a cast-iron street lamp with a warm glowing lantern */
const StreetLamp: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    <mesh geometry={cyl} material={MAT.iron} position={[0, 1.4, 0]} scale={[0.09, 2.8, 0.09]} castShadow />
    <mesh geometry={cyl} material={MAT.iron} position={[0, 0.08, 0]} scale={[0.3, 0.16, 0.3]} />
    <mesh geometry={box} material={MAT.iron} position={[0, 2.86, 0]} scale={[0.34, 0.06, 0.34]} />
    <mesh geometry={sph} material={MAT.flame} position={[0, 2.68, 0]} scale={[0.24, 0.3, 0.24]} />
    <mesh geometry={cyl} material={MAT.iron} position={[0, 2.95, 0]} scale={[0.16, 0.12, 0.16]} />
  </group>
);

/** night street outside the manor: cobbles, old town houses with lit windows, the iron gate with the big house behind it, cypresses, two lamps */
const Street: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh geometry={box} material={MAT.cobble} position={[0, -0.06, 6]} scale={[30, 0.12, 24]} receiveShadow />
    <SkyDome kind="night" /><FarGround col="#4a4658" pattern="paving" /><mesh geometry={sph} material={MAT.moon} position={[34, 62, -150]} scale={13} />
    <Merged id="kerbs" build={(b) => { b.box('#6a6678', [0, 0.05, -2.6], [80, 0.14, 3], undefined, 'pat:paving'); }} />
    <Row p={[0, 0, -4.2]} of="townhouse" x0={-40} x1={40} skip={[-3.1, 3.1]} gap={0.15} night seed={7} cast={false} pal={{walls: ['#5a4a62', '#4a5870', '#64485a', '#465268'], roofs: ['#3a3648']}} />
    <Row p={[0, 0, 26]} ry={Math.PI} of="townhouse" x0={-36} x1={36} gap={0.15} night seed={9} cast={false} pal={{walls: ['#5a4a62', '#4a5870', '#64485a', '#465268'], roofs: ['#3a3648']}} />
    <Gate p={[0, 0, -4.0]} w={3.6} h={2.6} /><Merged id="manorHouse" cast={false} build={(b) => b.at([0, 0, -17], 0, () => buildTownHouse(b, {w: 12, d: 7, floors: 3, wall: '#5a5a74', roof: '#343248', night: true, seed: 4}))} />
    <Grove r0={18} r1={30} n={26} a0={-1.4} a1={1.4} night seed={6} />
    <Cypress p={[-5.2, 0, -1.8]} h={3.4} leaf="#2f4a3a" /><Cypress p={[5.0, 0, -1.9]} h={3.1} leaf="#36523e" /><Cypress p={[-9.4, 0, -1.8]} h={3.0} leaf="#36523e" /><Cypress p={[9.8, 0, -1.8]} h={3.3} leaf="#2f4a3a" />
    <StreetLamp p={[1.6, 0, 5.6]} />
    <StreetLamp p={[-4.2, 0, 4.0]} />
  </group>
);

/** grandfather clock (back wall of the gallery): face with hands, a swinging brass pendulum behind glass; bong jolts the case */
const GrandClock: React.FC<{c: NonNullable<ManorProps['grandClock']>; f: number}> = ({c, f}) => {
  const hr = c.hour, sw = (c.swing ?? 0.25) * Math.sin(f * 0.21), jolt = (c.bong ?? 0) * 0.03;
  return (
    <group position={[0.9, 0, 1.6]} rotation={[0, -0.1, 0]} scale={[1 + jolt, 1 + jolt, 1]}>
      <mesh geometry={box} material={MAT.woodDark} position={[0, 0.15, 0]} scale={[0.95, 0.3, 0.55]} castShadow />
      <mesh geometry={box} material={MAT.wood} position={[0, 1.25, 0]} scale={[0.7, 2.0, 0.45]} castShadow receiveShadow />
      <mesh geometry={box} material={MAT.woodDark} position={[0, 2.55, 0]} scale={[0.95, 0.7, 0.55]} castShadow />
      <mesh geometry={box} material={MAT.gold} position={[0, 2.95, 0]} scale={[1.0, 0.08, 0.6]} />
      <mesh geometry={disc} material={MAT.clockFace} position={[0, 2.55, 0.28]} scale={0.56} />
      <group position={[0, 2.55, 0.29]}>
        <group rotation={[0, 0, -((hr % 12) / 12) * Math.PI * 2]}><mesh geometry={box} material={MAT.iron} position={[0, 0.09, 0]} scale={[0.035, 0.18, 0.01]} /></group>
        <group rotation={[0, 0, -((hr % 1)) * Math.PI * 2]}><mesh geometry={box} material={MAT.iron} position={[0, 0.12, 0.005]} scale={[0.022, 0.25, 0.01]} /></group>
        <mesh geometry={sph} material={MAT.brass} scale={[0.05, 0.05, 0.02]} />
      </group>
      <mesh geometry={box} material={MAT.glass} position={[0, 1.25, 0.23]} scale={[0.5, 1.5, 0.02]} />
      <group position={[0, 2.0, 0.17]} rotation={[0, 0, sw]}>
        <mesh geometry={box} material={MAT.brass} position={[0, -0.55, 0]} scale={[0.025, 1.1, 0.02]} />
        <mesh geometry={cyl} material={MAT.brass} position={[0, -1.15, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.2, 0.03, 0.2]} />
      </group>
    </group>
  );
};

/** night museum, East Gallery: slate hall, busts and vases behind ropes, teapot vitrine, armour, exhibit board, toilet corridor */
const Gallery: React.FC<{m: ManorProps; f: number}> = ({m, f}) => (
  <group>
    <mesh geometry={box} material={MAT.floor} position={[0, -0.06, 6]} scale={[26, 0.12, 22]} receiveShadow />
    <GrandRoom c={MUSEUM} back={[-5.2, -1.3, 2.6]} pics={[[-7.4, 1], [-3.25, 0], [0.65, 1]]} />
    <Pedestal p={[-3.25, 0, -1.0]} h={0.95} /><Pedestal p={[0.65, 0, -1.0]} h={0.95} on="vase" col="#2f6f73" /><Pedestal p={[-7.3, 0, -0.9]} h={1} on="vase" />
    <Rope p={[-3.25, 0, -0.25]} w={2} posts={2} /><Rope p={[0.65, 0, -0.25]} w={2} posts={2} />
    {[1.2, 4.0].map((z, i) => <React.Fragment key={z}><Pedestal p={[-8.0, 0, z]} ry={Math.PI / 2} h={1} on={i ? 'bust' : 'vase'} col="#d8b040" /><Rope p={[-7.3, 0, z]} ry={Math.PI / 2} w={2} posts={2} /></React.Fragment>)}
    <Pedestal p={[7.9, 0, 5.6]} ry={-Math.PI / 2} h={1} /><Rope p={[7.2, 0, 5.6]} ry={Math.PI / 2} w={2} posts={2} />
    <Chandelier f={f} sway={0.1} />
    <Vitrine glow={m.teapot?.glow ?? 1} f={f} teapot />
    <Armour a={m.armour ?? {}} f={f} />
    {(m.board?.k ?? 1) > 0.02 && <Board b={m.board ?? {}} f={f} />}   {/* the exhibit stands in every gallery shot (act 4 animates it) */}
    <ToiletDoors t={m.toilet ?? {}} />
    {m.grandClock && <GrandClock c={m.grandClock} f={f} />}
  </group>
);

/** afternoon café across from the museum: pavement, a street of old houses with the museum in the middle, the table and chairs */
const Cafe: React.FC<{m: ManorProps; f: number; mood: number}> = ({m, f, mood}) => (
  <group>
    <mesh geometry={box} material={MAT.pave} position={[0, -0.06, 6]} scale={[30, 0.12, 24]} receiveShadow />
    <SkyDome kind={mood > 0.5 ? 'night' : 'golden'} mood={mood} /><FarGround col="#c8b896" pattern="paving" />{mood < 0.5 && <Clouds col="#ffe4cc" belly="#d8a8a8" />}
    <Merged id="cafeStreet" build={(b) => { b.box('#8a7a74', [0, -0.02, -3.5], [90, 0.08, 2.8], undefined, 'pat:plaster'); for (const z of [-2.0, -5.0]) b.box('#e0d4bc', [0, 0.03, z], [90, 0.16, 0.24]); }} />
    <Row p={[0, 0, -5.8]} of="townhouse" x0={-44} x1={44} skip={[-7.6, 7.6]} gap={0.12} seed={2} night={mood > 0.5} cast={false} /><Museum p={[0, 0, -8]} w={13} sign="MUSEUM KOTA" cast={false} />
    <Row p={[0, 0, 26]} ry={Math.PI} of="townhouse" x0={-36} x1={36} gap={0.12} seed={5} night={mood > 0.5} cast={false} />
    <Grove r0={24} r1={36} n={22} a0={-1.5} a1={1.5} seed={6} /><Cypress p={[-5.4, 0, -0.9]} h={3.2} leaf="#4f7a3a" /><Tree p={[5.8, 0, -1.0]} h={3.4} leaf="#7a9a4a" /><Cypress p={[10.5, 0, -0.9]} h={3} leaf="#4f7a3a" /><Tree p={[-11, 0, -1]} h={3.8} leaf="#7a9a4a" />
    <CafeTable c={m.cafe ?? {}} />
    {/* chairs sit behind the table (the cast stands at it, like the dining table) and at a second table for the regulars */}
    <CafeChair p={[-0.75, 0, 6.3]} ry={0.4} />
    <CafeChair p={[0.8, 0, 6.3]} ry={-0.4} />
    <group position={[3.7, 0, -1.9]}><CafeTable c={{empty: true, map: 0}} /></group>
    <StreetLamp p={[-3.4, 0, 5.2]} />
  </group>
);

/** bare hall dressing (no table): a lineup / empty-room backdrop for review sheets */
const Hall: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh geometry={box} material={MAT.floor} position={[0, -0.06, 6]} scale={[26, 0.12, 22]} receiveShadow />
    <GrandHall />
    <Chandelier f={f} sway={0.25} />
    <Vitrine glow={1} f={f} />
    <DoubleDoor open={0} />
  </group>
);

export const ManorSet: React.FC<{m: ManorProps; f: number; tod: Tod; mood: number}> = ({m, f, mood}) => (
  <group>
    {m.scene === 'dining' && <Dining m={m} f={f} />}
    {m.scene === 'kitchen' && <Kitchen m={m} f={f} />}
    {m.scene === 'hall' && <Hall f={f} />}
    {m.scene === 'street' && <Street f={f} />}
    {m.scene === 'gallery' && <Gallery m={m} f={f} />}
    {m.scene === 'cafe' && <Cafe m={m} f={f} mood={mood} />}
    {m.torch && <Torch t={m.torch} />}
    {m.thermos && <Thermos t={m.thermos} f={f} />}
    {m.bubbles?.map((b) => <Bubble key={b.text} {...b} />)}
    {m.beads && (m.beads.k ?? 1) > 0.02 && <Beads b={m.beads} />}
    {m.scissors && (m.scissors.s ?? 1) > 0.02 && <Scissors sc={m.scissors} />}
    {m.wedge && <group position={m.wedge.p} rotation={[0.3, 0.6, 0]}><mesh geometry={tri} material={MAT.cheeseY} scale={[0.2, 0.17 * (1 - 0.35 * (m.wedge.bite ?? 0)), 0.12]} castShadow /></group>}
    {m.card && (m.card.k ?? 1) > 0.02 && (
      <group position={m.card.p} rotation={[0, m.card.ry ?? 0, -0.08]} scale={m.card.k ?? 1}>
        <mesh geometry={plane} material={m.card.lines || m.card.name ? cardMat(m.card.lines ?? ['', ''], m.card.name) : MAT.card} scale={[0.28, 0.4, 1]} />
      </group>
    )}
  </group>
);

/** named points the stage / camera can reuse, so code never drifts from the art */
export const MANOR = {
  table: [0, 0, 7.2] as V3,
  kitchenTable: [0, 0, 7.4] as V3,
  vitrine: [-4.0, 0, 5.0] as V3,
  door: [4.9, 0, -1.5] as V3,
  chandelier: [0, 3.4, 7.2] as V3,
  armour: [2.4, 0, 4.9] as V3,
  board: [-1.5, 0, 4.4] as V3,
  toilet: [4.6, 0, 1.6] as V3,
  cafeTable: [0, 0, 7.2] as V3,
};
/** wide light positions for Video.tsx (FX_LAMPS): chandelier, kitchen pendant */
// (no low hearth glow: at 1.2 m it sat on a standing character's face and blew it out)
export const MANOR_LAMPS: V3[] = [[0, 3.55, 7.2], [0, 3.0, 7.2]];
/** lantern glow positions of the two street lamps (scene 'street') */
export const MANOR_STREET_LAMPS: V3[] = [[1.6, 2.8, 5.6], [-4.2, 2.8, 4.0]];
