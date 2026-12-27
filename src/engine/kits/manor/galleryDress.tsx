// ENGINE kit "manor", add-on: rich 3D dressing for the toilet-door end of the night gallery (9:16 Shorts look close at the
// doors, where the slate Ring read as a flat dark wall: LOOK flat area 60 %). Near the camera = 3D (AGENTS: near 3D, far 2D).
// Everything is placed in the door wall's frame (ToiletDoors: [4.6, 0, 1.6], ry -0.35), behind or beside the doors,
// never where the cast stands (local x -0.3..0.9, z 1.5). Opt-in: an act renders <GalleryDress/>.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';

const paint = (w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
// crimson damask wallpaper with gold diamonds
const damask = () => paint(256, 256, (g) => {
  g.fillStyle = '#8a1e2c'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const cx = x * 64 + (y % 2 ? 32 : 0), cy = y * 64 + 32;
    g.fillStyle = '#a8303c'; g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 18, cy); g.lineTo(cx, cy + 26); g.lineTo(cx - 18, cy); g.fill();
    g.fillStyle = '#d8a848'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
    g.strokeStyle = '#c89040'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 18, cy); g.lineTo(cx, cy + 26); g.lineTo(cx - 18, cy); g.closePath(); g.stroke();
  }
});
// paintings: a sunset sea, a portrait, a mountain, a bowl of fruit (bright, saturated, simple shapes)
const canvasArt = (kind: number) => paint(256, 320, (g) => {
  const grd = (a: string, b: string) => { const l = g.createLinearGradient(0, 0, 0, 320); l.addColorStop(0, a); l.addColorStop(1, b); return l; };
  if (kind === 0) {
    g.fillStyle = grd('#ff9a3c', '#ffd27a'); g.fillRect(0, 0, 256, 200); g.fillStyle = '#ffef9a'; g.beginPath(); g.arc(128, 180, 46, 0, 7); g.fill();
    g.fillStyle = grd('#1f6fa8', '#0f3f6a'); g.fillRect(0, 190, 256, 130); g.fillStyle = '#ffd27a'; for (let i = 0; i < 6; i++) g.fillRect(70 + i * 6, 210 + i * 16, 116 - i * 12, 5);
  } else if (kind === 1) {
    g.fillStyle = grd('#2f6a4a', '#183a2a'); g.fillRect(0, 0, 256, 320); g.fillStyle = '#f1d2b4'; g.beginPath(); g.ellipse(128, 130, 52, 64, 0, 0, 7); g.fill();
    g.fillStyle = '#c8352c'; g.fillRect(56, 210, 144, 110); g.fillStyle = '#20141e'; g.fillRect(70, 52, 116, 26); g.fillRect(90, 18, 76, 40);
    g.fillStyle = '#20141e'; g.beginPath(); g.arc(108, 128, 6, 0, 7); g.arc(150, 128, 6, 0, 7); g.fill(); g.fillRect(100, 160, 56, 8);
  } else if (kind === 2) {
    g.fillStyle = grd('#6ac0ea', '#cdeefa'); g.fillRect(0, 0, 256, 320); g.fillStyle = '#5a6aa8'; g.beginPath(); g.moveTo(0, 250); g.lineTo(110, 90); g.lineTo(256, 260); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(84, 128); g.lineTo(110, 90); g.lineTo(138, 124); g.fill(); g.fillStyle = '#3c9a4a'; g.fillRect(0, 250, 256, 70);
  } else {
    g.fillStyle = grd('#f0d890', '#c89a50'); g.fillRect(0, 0, 256, 320); g.fillStyle = '#7a3a1e'; g.beginPath(); g.ellipse(128, 250, 100, 34, 0, 0, 7); g.fill();
    ([['#e83a3a', 90, 200], ['#ffb02a', 140, 190], ['#5ab83a', 180, 212], ['#8a3ac8', 120, 222], ['#ffe040', 70, 226]] as const).forEach(([c, x, y]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 30, 0, 7); g.fill(); });
  }
});

const geo = {box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 18), sph: new THREE.SphereGeometry(1, 18, 14), plane: new THREE.PlaneGeometry(1, 1),
  leaf: new THREE.SphereGeometry(1, 10, 6)};
const MAT = (() => {
  if (typeof document === 'undefined') return null as any;
  const dm = damask(); dm.wrapS = dm.wrapT = THREE.RepeatWrapping; dm.repeat.set(5, 2.5);
  const basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial(o);
  return {
    wall: lookToon({map: dm}), trim: lookToon({color: '#3a1c14'}), gold: lookToon({color: '#e2b84a', emissive: '#3a2a08'}, 1.4),
    art: [0, 1, 2, 3].map((k) => lookToon({map: canvasArt(k)})), velvet: lookToon({color: '#c41e3a'}), brass: lookToon({color: '#d8a040'}, 1.3),
    pot: lookToon({color: '#c86a3a'}), soil: lookToon({color: '#3a2418'}), leaf: lookToon({color: '#2f9a4a'}), leafDark: lookToon({color: '#1f7a3a'}),
    rug: lookToon({color: '#b0202e'}), rugEdge: lookToon({color: '#e0b040'}),
    lamp: basic({color: new THREE.Color(2.4, 1.9, 1.1)}), shade: lookToon({color: '#f4e2b0'}),
  };
})();

const Frame: React.FC<{x: number; y: number; w: number; h: number; art: number}> = ({x, y, w, h, art}) => (
  <group position={[x, y, 0.06]}>
    <mesh geometry={geo.box} material={MAT.gold} scale={[w + 0.16, h + 0.16, 0.06]} castShadow />
    <mesh geometry={geo.plane} material={MAT.art[art]} position={[0, 0, 0.035]} scale={[w, h, 1]} />
  </group>
);
const Sconce: React.FC<{x: number}> = ({x}) => (
  <group position={[x, 2.25, 0.1]}>
    <mesh geometry={geo.box} material={MAT.brass} scale={[0.08, 0.22, 0.06]} />
    <mesh geometry={geo.cyl} material={MAT.shade} position={[0, 0.2, 0.1]} scale={[0.1, 0.16, 0.1]} />
    <mesh geometry={geo.sph} material={MAT.lamp} position={[0, 0.16, 0.1]} scale={0.05} />
  </group>
);
const Palm: React.FC<{x: number; z: number; s?: number}> = ({x, z, s = 1}) => (
  <group position={[x, 0, z]} scale={s}>
    <mesh geometry={geo.cyl} material={MAT.pot} position={[0, 0.25, 0]} scale={[0.24, 0.5, 0.24]} castShadow />
    <mesh geometry={geo.cyl} material={MAT.soil} position={[0, 0.505, 0]} scale={[0.21, 0.02, 0.21]} />
    <mesh geometry={geo.cyl} material={MAT.trim} position={[0, 0.9, 0]} scale={[0.035, 0.8, 0.035]} />
    {Array.from({length: 7}, (_, i) => {
      const a = (i / 7) * Math.PI * 2, tilt = 0.9 + (i % 2) * 0.25;
      return <mesh key={i} geometry={geo.leaf} material={i % 2 ? MAT.leaf : MAT.leafDark} position={[Math.cos(a) * 0.3, 1.32 - (i % 2) * 0.08, Math.sin(a) * 0.3]}
        rotation={[0, -a, tilt]} scale={[0.4, 0.05, 0.12]} castShadow />;
    })}
  </group>
);
const Post: React.FC<{x: number; z: number}> = ({x, z}) => (
  <group position={[x, 0, z]}>
    <mesh geometry={geo.cyl} material={MAT.brass} position={[0, 0.03, 0]} scale={[0.14, 0.06, 0.14]} />
    <mesh geometry={geo.cyl} material={MAT.brass} position={[0, 0.48, 0]} scale={[0.035, 0.9, 0.035]} castShadow />
    <mesh geometry={geo.sph} material={MAT.brass} position={[0, 0.96, 0]} scale={0.06} />
  </group>
);
// a velvet rope sagging between two posts (a chain of small segments)
const Rope: React.FC<{a: [number, number]; b: [number, number]}> = ({a, b}) => (
  <group>{Array.from({length: 10}, (_, i) => {
    const t = (i + 0.5) / 10, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = 0.9 - Math.sin(t * Math.PI) * 0.18;
    return <mesh key={i} geometry={geo.sph} material={MAT.velvet} position={[x, y, z]} scale={[0.07, 0.035, 0.035]}
      rotation={[0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]} />;
  })}</group>
);

/** the dressing, in the door wall's frame */
export const GalleryDress: React.FC = () => {
  if (!MAT) return null;
  return (
    <group position={[4.6, 0, 1.6]} rotation={[0, -0.35, 0]}>
      {/* damask wall behind and beside the doors (3 cm behind the stone surround's back face) */}
      <mesh geometry={geo.box} material={MAT.wall} position={[0, 2.0, -0.28]} scale={[9.0, 4.0, 0.1]} receiveShadow />
      <mesh geometry={geo.box} material={MAT.trim} position={[0, 0.45, -0.2]} scale={[9.0, 0.9, 0.06]} />
      <mesh geometry={geo.box} material={MAT.gold} position={[0, 0.92, -0.16]} scale={[9.0, 0.05, 0.04]} />
      <mesh geometry={geo.box} material={MAT.gold} position={[0, 3.6, -0.2]} scale={[9.0, 0.08, 0.06]} />
      {/* paintings: two each side of the doors */}
      <group position={[0, 0, -0.22]}>
        <Frame x={-2.35} y={1.9} w={0.9} h={1.15} art={1} />
        <Frame x={-3.55} y={1.75} w={0.8} h={0.95} art={2} />
        <Frame x={2.35} y={1.9} w={0.9} h={1.15} art={0} />
        <Frame x={3.55} y={1.75} w={0.8} h={0.95} art={3} />
      </group>
      <Sconce x={-1.7} /><Sconce x={1.7} />
      {/* potted palms flanking the doors, rope barriers in front of the paintings */}
      <Palm x={-1.85} z={0.35} /><Palm x={1.85} z={0.35} />
      <Post x={-2.0} z={0.95} /><Post x={-2.8} z={0.95} /><Rope a={[-2.0, 0.95]} b={[-2.8, 0.95]} />
      <Post x={2.0} z={0.95} /><Post x={3.6} z={0.95} /><Rope a={[2.0, 0.95]} b={[3.6, 0.95]} />
      {/* red runner on the floor in front of the doors (2 cm above the floor top) */}
      <mesh geometry={geo.box} material={MAT.rugEdge} position={[0.2, 0.0125, 1.4]} scale={[2.9, 0.025, 2.6]} receiveShadow />
      <mesh geometry={geo.box} material={MAT.rug} position={[0.2, 0.025, 1.4]} scale={[2.7, 0.01, 2.4]} receiveShadow />
      <pointLight position={[0, 2.4, 1.2]} intensity={6} distance={6} decay={1.6} color="#ffcf8a" />
    </group>
  );
};

/** walkable surface height at world (x, z): the rug top (0.03) inside it, else the floor (0) - for contact shadows (Video GROUND_AT) */
export const galleryDressGround = (x: number, z: number): number => {
  const c = Math.cos(-0.35), s = Math.sin(-0.35), dx = x - 4.6, dz = z - 1.6;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;   // world -> door-wall local (inverse of the group rotation)
  return Math.abs(lx - 0.2) < 1.45 && Math.abs(lz - 1.4) < 1.3 ? 0.03 : 0;
};

/** solids of the dressing for the LOGIC checker (world boxes, approximate) */
export const GALLERY_DRESS_SOLIDS: [number, number, number, number, number, number, string][] = (() => {
  const c = Math.cos(-0.35), s = Math.sin(-0.35);
  const w = (x: number, z: number): [number, number] => [4.6 + x * c + z * s, 1.6 - x * s + z * c];
  const box = (x: number, z: number, r: number, h: number, name: string): [number, number, number, number, number, number, string] => {
    const [X, Z] = w(x, z); return [X - r, X + r, 0, h, Z - r, Z + r, name];
  };
  return [box(-1.85, 0.35, 0.3, 1.5, 'palm L'), box(1.85, 0.35, 0.3, 1.5, 'palm R'), box(-2.0, 0.95, 0.12, 1.0, 'post'), box(-2.8, 0.95, 0.12, 1.0, 'post'),
    box(2.0, 0.95, 0.12, 1.0, 'post'), box(3.6, 0.95, 0.12, 1.0, 'post')];
})();
