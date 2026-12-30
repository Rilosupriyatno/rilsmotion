// ENGINE kit "kota", part "rumah": a living room with an open kitchen corner, all 3D near the lens, plus small
// props: a retro fridge whose door opens, iced tea glass, ice-cream bowl, mosquito, puddles, plate and tray.
//   KotaProps.rumah = {ruang: true, ...}    with scene 'home'    -> this room replaces the plain Home set (sofa, door, window...)
//   KotaProps.rumah = {halaman: true, ...}  with scene 'terrace' -> closes the yard behind the camera (fence, gate, the houses across the street), so a
//                                              shot from the front door towards the gate (az 180) has a background
// Same origin as kota: action zone z 2.5..6, camera at +z, ground y = 0. Back wall front face z = 1.2, right wall x = 4.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../../look/look';
import type {V3} from '../../core/clock';
import {Row} from '../assets';
import {Me, DOC, paint, rnd, box, cyl, sph, cone, plane, ico} from './prims';

export type KulkasP = {p: V3; ry?: number; buka?: number; s?: number; magnet?: V3; hidung?: boolean};
export type RumahProps = {
  ruang?: boolean; halaman?: boolean; malam?: boolean;
  kulkas?: KulkasP;                                   // buka 0..1 = door angle 0..KULKAS_MAX; magnet = door-local card centre; hidung = a carrot tip in the gap
  pintu?: number;                                     // front door 0 shut .. 1 open
  jendela?: number;                                   // window sash 0 shut .. 1 open (curtains blow)
  teh?: {p: V3; es?: number; isi?: number};           // iced tea; es 0..1 = the cubes (0 = gone)
  mangkuk?: {p: V3; s?: number; tangan?: boolean};    // ice-cream bowl; tangan = held: the act draws it on the hands (MangkukEs + Sendok)
  genangan?: {p: V3; r: number}[];                    // puddles: p on the surface, r = half width
  jejak?: {p: V3; s?: number}[];                      // small lumps of snow
  piring?: V3; nampan?: V3;                           // scale gags beside the puddles
  tetes?: {p: V3; y1: number; n?: number}[];          // drops falling from p down to y1
};
export const RUMAH = {sofa: [-0.9, 0, 2.2] as V3, sofaTop: 0.5, meja: [0.95, 0, 2.15] as V3, mejaTop: 0.58, kulkas: [2.9, 0, 3.4] as V3, kulkasRy: -0.9,
  pintu: [-4.3, 0, 1.24] as V3, jendela: [-1.3, 1.98, 1.22] as V3, lampu: [0.08, 2.5, 1.2] as V3};
export const KULKAS_MAX = 2.2;
const FW = 1.15, FH = 2.0, FD = 0.9;

/** door-local point (x 0 at the hinge .. -1.1 at the handle, y from the floor, z outward from the closed door plane) -> world + yaw of the door face */
export function pintuKulkas(k: KulkasP, q: V3): {p: V3; ry: number} {
  const s = k.s ?? 1, th = KULKAS_MAX * (k.buka ?? 0), v = new THREE.Vector3(...q).applyAxisAngle(new THREE.Vector3(0, 1, 0), th);
  v.add(new THREE.Vector3(FW / 2 - 0.02, 0, FD / 2)).multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), k.ry ?? 0);
  return {p: [k.p[0] + v.x, k.p[1] + v.y, k.p[2] + v.z], ry: (k.ry ?? 0) + th};
}

const t = (color: string, gloss = 0) => DOC ? lookToon({color}, gloss) : (null as any);
const b = (o: THREE.MeshBasicMaterialParameters) => DOC ? new THREE.MeshBasicMaterial(o) : (null as any);
const M = {
  body: t('#6da6b6', 0.3), bodyDark: t('#4f8798'), chrome: t('#c4ccd6', 1.8), dingin: b({color: '#a9cfe0'}), dinginSisi: b({color: '#8dbbd2'}), lampu: b({color: '#fff6d8'}), liner: t('#cfe2ee'), karet: t('#4a4650'),
  susu: t('#f4efe2'), biru: t('#2f6fb8'), merah: t('#c0322a', 0.6), hijau: t('#3c8a4c'), telur: t('#f0d8b4'), jingga: t('#ee7d22'),
  kayu: t('#7a4a28'), kayuTua: t('#4c2a18'), kayuMuda: t('#a06a3a'), sofa: t('#a83a34'), sofaTua: t('#7e2826'), bantal: t('#e0a83a'), krem: t('#efe0c0'), emas: t('#d9a63a', 1.2),
  batu: t('#a8a094', 0.4), kabinet: t('#2f6a6c'), kabinetTua: t('#224e52'), besi: t('#3a3842', 0.8), tirai: t('#d8b45a'), tiraiTua: t('#b48c38'), daun: t('#3a8248'), pot: t('#b85a34'),
  air: DOC ? lookToon({color: '#7fb0c8', transparent: true, opacity: 0.72}, 1.8) : (null as any), kilau: b({color: '#ffffff'}), salju: t('#e6eefa'),
  kaca: b({color: '#e4f4ff', transparent: true, opacity: 0.13, depthWrite: false}), kacaTepi: b({color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false}), teh: b({color: '#c4691a'}), es: b({color: '#e2f5ff'}), esSisi: b({color: '#a9dcf5'}),
  stro: t('#e8657a'), vanili: t('#f8ecc8'), strobe: t('#f08aa0'), cokelat: t('#6a3a20'), wafer: t('#d09a50'), nyamuk: t('#2a2430'), sayap: b({color: '#ffffff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false}),
  pagar: t('#efe6d4'), semak: t('#3f8a45'), semakTua: t('#2f6e3a'), jalan: t('#6a6870'),
};
const X = DOC ? (() => {
  const damask = paint(512, 512, (g) => {
    g.fillStyle = '#1f5548'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#286556'; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 64, 512);
    g.fillStyle = 'rgba(226,190,110,.34)';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = 32 + x * 128 + (y % 2) * 64, cy = 64 + y * 128; g.beginPath(); g.ellipse(cx, cy, 11, 30, 0, 0, 7); g.fill(); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(cx + d * 17, cy + 10, 7, 19, d * 0.6, 0, 7); g.fill(); } g.beginPath(); g.arc(cx, cy - 38, 6, 0, 7); g.fill(); }
  }, [5, 1.6]);
  const ubin = paint(256, 256, (g) => { const r = rnd(5); g.fillStyle = '#b9a98c'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) { g.fillStyle = ['#e9dcc0', '#dfcfae', '#5a9a98', '#e4d5b6'][Math.floor(r() * 4)]; g.fillRect(x + 3, y + 3, 58, 58); } }, [4, 2.2]);
  const lantai = paint(512, 512, (g) => { const r = rnd(9); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { const c = 66 + r() * 26; g.fillStyle = `rgb(${c + 28},${c * 0.74},${c * 0.5})`; g.fillRect(x * 170 + (y % 2) * 85, y * 64, 168, 62); g.strokeStyle = 'rgba(40,18,10,.28)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const yy = y * 64 + 12 + i * 18; g.beginPath(); g.moveTo(x * 170 + (y % 2) * 85 + 8, yy); g.lineTo(x * 170 + (y % 2) * 85 + 150, yy + (r() - 0.5) * 8); g.stroke(); } } }, [6, 5]);
  const karpet = paint(512, 512, (g) => { g.fillStyle = '#efe0c0'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill(); [['#8a2a2a', 240], ['#d9a63a', 200], ['#8a2a2a', 188], ['#22505a', 120], ['#d9a63a', 74], ['#8a2a2a', 62]].forEach(([c, r]) => { g.fillStyle = c as string; g.beginPath(); g.arc(256, 256, r as number, 0, 7); g.fill(); }); g.fillStyle = '#efe0c0'; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; g.beginPath(); g.arc(256 + Math.cos(a) * 154, 256 + Math.sin(a) * 154, 11, 0, 7); g.fill(); } });
  const langit = (malam: boolean) => paint(512, 512, (g) => { const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, malam ? '#141c46' : '#5aa8dc'); s.addColorStop(1, malam ? '#3a3f80' : '#d6ecf4'); g.fillStyle = s; g.fillRect(0, 0, 512, 512); const r = rnd(3);
    if (malam) { g.fillStyle = '#fff4cc'; g.beginPath(); g.arc(370, 110, 44, 0, 7); g.fill(); for (let i = 0; i < 40; i++) g.fillRect(r() * 512, r() * 260, 4, 4); }
    for (let i = 0; i < 9; i++) { const h = 130 + r() * 190, x = i * 60 - 10; g.fillStyle = malam ? ['#1c2350', '#252c60'][i % 2] : ['#8fa8b8', '#a8bcc8'][i % 2]; g.fillRect(x, 512 - h, 56, h); g.fillStyle = malam ? '#ffd070' : '#dfeaf0'; for (let y = 512 - h + 14; y < 500; y += 30) for (let k = 0; k < 3; k++) if (r() > 0.35) g.fillRect(x + 8 + k * 16, y, 9, 14); } });
  const lukis = paint(256, 320, (g) => { g.fillStyle = '#e8c878'; g.fillRect(0, 0, 256, 320); g.fillStyle = '#c8653e'; g.beginPath(); g.arc(128, 120, 50, 0, 7); g.fill(); g.fillStyle = '#2f6a6c'; g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 210); g.lineTo(80, 150); g.lineTo(150, 220); g.lineTo(210, 170); g.lineTo(256, 215); g.lineTo(256, 320); g.fill(); });
  return {dinding: lookToon({map: damask}), ubin: lookToon({map: ubin}, 0.6), lantai: lookToon({map: lantai}), karpet: lookToon({map: karpet}), siang: new THREE.MeshBasicMaterial({map: langit(false)}), malam: new THREE.MeshBasicMaterial({map: langit(true)}), lukis: lookToon({map: lukis})};
})() : (null as any);

// ---------- the fridge ----------
export const Kulkas: React.FC<KulkasP & {f?: number}> = ({p, ry = 0, buka = 0, s = 1, magnet, hidung}) => {
  const W = FW, D = FD, H = FH, th = KULKAS_MAX * buka, open = buka > 0.015;
  return <group position={p} rotation={[0, ry, 0]} scale={s}>
    {[-1, 1].map((d) => <Me key={d} g={box} m={M.body} p={[d * (W / 2 - 0.05), H / 2 + 0.04, -0.03]} s={[0.1, H - 0.08, D - 0.06]} sh />)}
    <Me g={box} m={M.body} p={[0, H - 0.05, -0.03]} s={[W - 0.2, 0.1, D - 0.06]} sh /><Me g={box} m={M.body} p={[0, 0.14, -0.03]} s={[W - 0.2, 0.12, D - 0.06]} sh /><Me g={box} m={M.bodyDark} p={[0, H / 2, -D / 2 + 0.02]} s={[W - 0.01, H - 0.1, 0.05]} sh />
    <Me g={cyl} m={M.body} p={[0, H - 0.02, -0.03]} r={[0, 0, Math.PI / 2]} s={[0.12, W - 0.02, D - 0.08]} sh />
    {[-0.42, 0.42].map((x) => [-0.3, 0.3].map((z) => <Me key={x + '' + z} g={cyl} m={M.karet} p={[x, 0.04, z]} s={[0.09, 0.08, 0.09]} />))}
    {open && <><Me g={box} m={M.dingin} p={[0, H / 2 + 0.02, -D / 2 + 0.07]} s={[W - 0.2, H - 0.3, 0.02]} />{[-1, 1].map((d) => <Me key={d} g={box} m={M.dinginSisi} p={[d * (W / 2 - 0.11), H / 2 + 0.02, -0.03]} s={[0.02, H - 0.3, D - 0.1]} />)}
      <Me g={box} m={M.dinginSisi} p={[0, 0.21, -0.03]} s={[W - 0.24, 0.02, D - 0.1]} /><Me g={box} m={M.lampu} p={[0, H - 0.14, 0.1]} s={[0.5, 0.05, 0.16]} />
      {[0, 1, 2, 3, 4, 5].map((i) => <Me key={i} g={sph} m={M.salju} p={[-0.38 + i * 0.15, 0.22, -0.2 + (i % 2) * 0.12]} s={[0.24, 0.1, 0.26]} />)}</>}
    <group position={[W / 2 - 0.02, 0, D / 2]} rotation={[0, th, 0]}>
      <Me g={box} m={M.body} p={[-0.555, H / 2 + 0.05, -0.02]} s={[1.09, H - 0.14, 0.09]} sh /><Me g={box} m={M.bodyDark} p={[-0.555, 1.42, 0.03]} s={[1.05, 0.025, 0.012]} />
      <Me g={box} m={M.chrome} p={[-1.0, 1.14, 0.075]} s={[0.05, 0.42, 0.05]} sh />{[0.97, 1.31].map((y) => <Me key={y} g={box} m={M.chrome} p={[-1.0, y, 0.045]} s={[0.05, 0.05, 0.05]} />)}
      <Me g={box} m={M.chrome} p={[-0.32, 1.72, 0.03]} s={[0.34, 0.07, 0.015]} />
      {open && <><Me g={box} m={M.liner} p={[-0.555, H / 2 + 0.05, -0.078]} s={[0.96, H - 0.28, 0.02]} />{[0.5, 1.0, 1.45].map((y, i) => <group key={y}><Me g={box} m={M.chrome} p={[-0.555, y, -0.15]} s={[0.88, 0.03, 0.13]} /><Me g={box} m={M.chrome} p={[-0.555, y + 0.08, -0.21]} s={[0.88, 0.02, 0.015]} />
        {i === 0 && [-0.85, -0.68, -0.4].map((x, j) => <group key={x}><Me g={cyl} m={[M.susu, M.hijau, M.merah][j]} p={[x, y + 0.15, -0.15]} s={[0.1, 0.27, 0.1]} sh /><Me g={cyl} m={M.biru} p={[x, y + 0.31, -0.15]} s={[0.055, 0.07, 0.055]} /></group>)}
        {i === 1 && [0, 1, 2, 3, 4].map((j) => <Me key={j} g={sph} m={M.telur} p={[-0.88 + j * 0.15, y + 0.06, -0.15]} s={[0.09, 0.12, 0.09]} />)}
        {i === 2 && [-0.8, -0.55, -0.32].map((x, j) => <Me key={x} g={cyl} m={[M.merah, M.jingga, M.susu][j]} p={[x, y + 0.095, -0.15]} s={[0.13, 0.16, 0.13]} sh />)}</group>)}</>}
      {/* lived-in door: a shopping note and a few fruit magnets */}
      <Me g={box} m={M.krem} p={[-0.66, 0.8, 0.032]} r={[0, 0, 0.06]} s={[0.24, 0.32, 0.008]} />{[0, 1, 2, 3].map((i) => <Me key={'n' + i} g={box} m={M.bodyDark} p={[-0.68 + (i % 2) * 0.012, 0.88 - i * 0.055, 0.038]} r={[0, 0, 0.06]} s={[0.15 - (i % 3) * 0.02, 0.012, 0.004]} />)}<Me g={sph} m={M.merah} p={[-0.65, 0.945, 0.045]} s={[0.05, 0.05, 0.035]} />
      {[[-0.3, 0.98, 0], [-0.24, 0.72, 1], [-0.42, 0.62, 2]].map(([x, y, j]) => <Me key={'m' + j} g={sph} m={[M.jingga, M.merah, M.hijau][j]} p={[x, y, 0.04]} s={[0.09, 0.08, 0.035]} />)}
      {magnet && [-1, 1].map((d) => <Me key={d} g={sph} m={d > 0 ? M.merah : M.biru} p={[magnet[0] + d * 0.17, magnet[1] + 0.12 - d * 0.012, 0.05]} s={[0.055, 0.055, 0.04]} />)}
    </group>
    {hidung && <><Me g={cone} m={M.jingga} p={[-0.52, 1.02, D / 2 + 0.17]} r={[Math.PI / 2, 0, 0.25]} s={[0.1, 0.32, 0.1]} sh /></>}
  </group>; };

// ---------- small props ----------
/** iced tea, 0.22 m; es 0..1 shrinks the cubes, isi = tea level */
export const GelasTeh: React.FC<{p: V3; es?: number; isi?: number}> = ({p, es = 1, isi = 0.8}) => <group position={p}>
  <Me g={cyl} m={M.krem} p={[0, 0.008, 0]} s={[0.24, 0.016, 0.24]} sh /><Me g={cyl} m={M.teh} p={[0, 0.02 + 0.1 * isi, 0]} s={[0.115, 0.2 * isi, 0.115]} sh />
  {es > 0.03 && [[-0.022, 0.012, 0.3], [0.024, -0.012, 0.9], [0.002, 0.02, 1.7]].map(([x, z, r], i) => <group key={i} position={[x, 0.025 + 0.2 * isi + (i === 2 ? 0.035 : 0.004) * es, z]} rotation={[0.3 * i, r, 0.35]} scale={es}><Me g={box} m={M.es} s={0.044} /><Me g={box} m={M.esSisi} p={[0, -0.004, 0]} s={[0.046, 0.032, 0.046]} /></group>)}
  <Me g={cyl} m={M.stro} p={[0.03, 0.18, -0.02]} r={[0, 0, -0.22]} s={[0.014, 0.28, 0.014]} /><Me g={cyl} m={M.kaca} p={[0, 0.125, 0]} s={[0.135, 0.22, 0.135]} /><Me g={box} m={M.kacaTepi} p={[-0.045, 0.13, 0.055]} s={[0.012, 0.15, 0.004]} /></group>;
export const MangkukEs: React.FC<{p: V3; s?: number; ry?: number; sendok?: boolean}> = ({p, s = 1, ry = 0, sendok = true}) => <group position={p} rotation={[0, ry, 0]} scale={s}>
  <Me g={cyl} m={M.biru} p={[0, 0.012, 0]} s={[0.12, 0.024, 0.12]} /><Me g={sph} m={M.biru} p={[0, 0.075, 0]} s={[0.26, 0.13, 0.26]} sh /><Me g={cyl} m={M.susu} p={[0, 0.115, 0]} s={[0.262, 0.024, 0.262]} />
  <Me g={sph} m={M.vanili} p={[-0.05, 0.16, 0.02]} s={0.135} sh /><Me g={sph} m={M.strobe} p={[0.055, 0.16, 0.025]} s={0.13} sh /><Me g={sph} m={M.cokelat} p={[0, 0.225, -0.01]} s={0.125} sh /><Me g={sph} m={M.merah} p={[0, 0.3, 0]} s={0.04} />
  <Me g={box} m={M.wafer} p={[0.08, 0.26, -0.04]} r={[0, 0, -0.35]} s={[0.05, 0.19, 0.018]} sh />{sendok && <Me g={cyl} m={M.chrome} p={[-0.12, 0.2, 0.02]} r={[0, 0, 0.6]} s={[0.014, 0.2, 0.014]} />}</group>;
/** a spoon from the hand p to its tip q; isi = a bite of ice cream on it */
export const Sendok: React.FC<{p: V3; q: V3; isi?: boolean}> = ({p, q, isi}) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), r = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return <group position={p} quaternion={r}><Me g={cyl} m={M.chrome} p={[0, l / 2 - 0.02, 0]} s={[0.018, l, 0.018]} sh /><Me g={sph} m={M.chrome} p={[0, l, 0]} s={[0.062, 0.08, 0.03]} sh />{isi && <Me g={sph} m={M.strobe} p={[0, l + 0.008, 0.012]} s={[0.066, 0.066, 0.05]} sh />}</group>; };
/** mosquito, about 0.09 m at s 1; nose toward -x; kepak = wing angle */
export const Nyamuk: React.FC<{p: V3; ry?: number; s?: number; kepak?: number}> = ({p, ry = 0, s = 1, kepak = 0}) => <group position={p} rotation={[0, ry, 0]} scale={s}>
  <Me g={sph} m={M.nyamuk} p={[-0.012, 0.03, 0]} s={0.024} /><Me g={sph} m={M.nyamuk} p={[-0.032, 0.026, 0]} s={0.018} /><Me g={sph} m={M.nyamuk} p={[0.02, 0.022, 0]} r={[0, 0, -0.3]} s={[0.052, 0.015, 0.015]} /><Me g={cyl} m={M.nyamuk} p={[-0.05, 0.013, 0]} r={[0, 0, -0.75]} s={[0.003, 0.034, 0.003]} />
  {[-1, 1].map((d) => <Me key={d} g={sph} m={M.sayap} p={[0.012, 0.045, d * 0.014]} r={[d * (0.5 + kepak), 0, -0.5]} s={[0.056, 0.02, 0.004]} />)}
  {[-1, 1].map((d) => [-0.022, 0, 0.018].map((x) => <Me key={d + '' + x} g={cyl} m={M.nyamuk} p={[x, 0.008, d * 0.012]} r={[d * 0.5, 0, x * 14]} s={[0.0025, 0.036, 0.0025]} />))}</group>;
const Genangan: React.FC<{p: V3; r: number}> = ({p, r}) => r < 0.02 ? null : <group position={p}>
  {[[0, 0, 1, 0.012], [0.62, 0.28, 0.5, 0.009], [-0.58, 0.32, 0.42, 0.007], [-0.4, -0.4, 0.45, 0.005]].map(([x, z, k, y], i) => <Me key={i} g={cyl} m={M.air} p={[x * r, y, z * r * 0.75]} s={[2 * r * k, 0.012, 1.5 * r * k]} />)}
  <Me g={sph} m={M.kilau} p={[-0.35 * r, 0.02, 0.2 * r]} r={[0, 0.5, 0]} s={[0.42 * r, 0.006, 0.09 * r]} /></group>;

/** a wall lamp: it gives the engine's warm practical light at (0, 2.8, 1.5) a visible source */
const LampuDinding: React.FC<{p: V3}> = ({p}) => <group position={p}><Me g={box} m={M.emas} p={[0, 0, 0.03]} s={[0.12, 0.3, 0.05]} sh /><Me g={cyl} m={M.emas} p={[0, 0.02, 0.12]} r={[Math.PI / 2, 0, 0]} s={[0.035, 0.18, 0.035]} /><Me g={cyl} m={M.lampu} p={[0, 0.16, 0.2]} s={[0.17, 0.2, 0.17]} /><Me g={cyl} m={M.emas} p={[0, 0.05, 0.2]} s={[0.19, 0.03, 0.19]} /></group>;

// ---------- the room ----------
const Sofa: React.FC = () => <group position={RUMAH.sofa}>
  <Me g={box} m={M.sofa} p={[0, 0.28, 0]} s={[2.0, 0.44, 0.9]} sh /><Me g={box} m={M.sofaTua} p={[0, 0.72, -0.36]} s={[2.36, 0.82, 0.22]} sh /><Me g={cyl} m={M.sofaTua} p={[0, 1.12, -0.36]} r={[0, 0, Math.PI / 2]} s={[0.22, 2.36, 0.22]} sh />
  {[-1, 1].map((d) => <group key={d}><Me g={box} m={M.sofaTua} p={[d * 1.1, 0.42, 0.02]} s={[0.22, 0.6, 0.94]} sh /><Me g={cyl} m={M.sofaTua} p={[d * 1.1, 0.72, 0.02]} r={[Math.PI / 2, 0, 0]} s={[0.24, 0.96, 0.24]} sh /></group>)}
  <Me g={box} m={M.sofaTua} p={[0, 0.42, 0.452]} s={[0.02, 0.16, 0.01]} />{[-0.95, 0.95].map((x) => <Me key={x} g={cyl} m={M.kayuTua} p={[x, 0.03, 0.3]} s={[0.08, 0.06, 0.08]} />)}
  <Me g={box} m={M.bantal} p={[-0.76, 0.7, -0.14]} r={[-0.25, 0.25, 0.1]} s={[0.38, 0.36, 0.13]} sh /></group>;
const Ruang: React.FC<{k: RumahProps; f: number}> = ({k, f}) => { const buka = k.jendela ?? 0, w = Math.sin(f * 0.075), pin = k.pintu ?? 0; return <group>
  <Me g={box} m={X.lantai} p={[-1.2, -0.06, 7.5]} s={[11, 0.12, 13]} /><Me g={box} m={X.dinding} p={[-1.4, 2.35, 1.05]} s={[10.8, 2.9, 0.3]} sh /><Me g={box} m={X.dinding} p={[4.15, 2.35, 5]} s={[0.3, 2.9, 8]} sh />
  <Me g={box} m={M.kayuTua} p={[-1.2, 3.9, 5]} s={[11, 0.1, 8]} />{[2.4, 4.0, 5.6].map((z) => <Me key={z} g={box} m={M.kayu} p={[-1.2, 3.78, z]} s={[11, 0.18, 0.2]} />)}
  {/* wainscot, rails, cornice */}
  <Me g={box} m={M.kayu} p={[-1.4, 0.45, 1.08]} s={[10.8, 0.9, 0.3]} /><Me g={box} m={M.kayuTua} p={[-1.4, 0.93, 1.12]} s={[10.8, 0.07, 0.3]} /><Me g={box} m={M.kayuTua} p={[-1.4, 0.07, 1.12]} s={[10.8, 0.14, 0.3]} /><Me g={box} m={M.krem} p={[-1.4, 3.72, 1.12]} s={[10.8, 0.16, 0.4]} />
  <Me g={box} m={M.kayu} p={[4.12, 0.45, 5]} s={[0.3, 0.9, 8]} /><Me g={box} m={M.kayuTua} p={[4.08, 0.93, 5]} s={[0.3, 0.07, 8]} /><Me g={box} m={M.krem} p={[4.08, 3.72, 5]} s={[0.4, 0.16, 8]} />
  {Array.from({length: 13}, (_, i) => -6.4 + i * 0.62).filter((x) => x < 1.3 && Math.abs(x - RUMAH.pintu[0]) > 0.75).map((x) => <Me key={x} g={box} m={M.kayuTua} p={[x, 0.48, 1.235]} s={[0.04, 0.72, 0.02]} />)}
  <group position={[-0.35, 0.006, 4.25]}><Me g={cyl} m={X.karpet} s={[3.0, 0.012, 2.3]} /></group>
  <Sofa />
  {/* front door: hinge left, swings into the room; the bright yard behind it */}
  <group position={RUMAH.pintu}>{[-0.6, 0.6].map((x) => <Me key={x} g={box} m={M.krem} p={[x, 1.13, 0.02]} s={[0.12, 2.26, 0.16]} sh />)}<Me g={box} m={M.krem} p={[0, 2.31, 0.02]} s={[1.36, 0.14, 0.18]} sh />
    <Me g={box} m={k.malam ? X.malam : X.siang} p={[0, 1.12, -0.01]} s={[1.08, 2.24, 0.02]} />
    <group position={[-0.54, 0, 0.06]} rotation={[0, -1.5 * pin, 0]}><Me g={box} m={M.merah} p={[0.54, 1.12, 0]} s={[1.07, 2.22, 0.07]} sh />{[0.62, 1.62].map((y) => <Me key={y} g={box} m={M.sofaTua} p={[0.54, y, 0.04]} s={[0.76, 0.74, 0.02]} />)}<Me g={sph} m={M.emas} p={[0.97, 1.05, 0.08]} s={0.09} sh /><Me g={box} m={M.emas} p={[0.95, 1.3, 0.05]} s={[0.13, 0.1, 0.05]} /></group></group>
  {/* window over the sofa: the sash opens, both curtains blow in */}
  <group position={RUMAH.jendela}><Me g={plane} m={k.malam ? X.malam : X.siang} p={[0, 0, 0.0]} s={[1.3, 1.2, 1]} />{[-0.68, 0.68].map((x) => <Me key={x} g={box} m={M.krem} p={[x, 0, 0.03]} s={[0.1, 1.36, 0.12]} sh />)}{[-0.65, 0.65].map((y) => <Me key={y} g={box} m={M.krem} p={[0, y, 0.03]} s={[1.46, 0.1, 0.14]} sh />)}
    {[-1, 1].map((d) => <group key={d} position={[d * 0.63, 0, 0.05]} rotation={[0, d * 1.9 * buka, 0]}>{[-0.57, 0.57].map((y) => <Me key={y} g={box} m={M.krem} p={[-d * 0.31, y, 0]} s={[0.62, 0.06, 0.04]} />)}{[0.03, 0.59].map((x) => <Me key={x} g={box} m={M.krem} p={[-d * x, 0, 0]} s={[0.06, 1.18, 0.04]} />)}<Me g={plane} m={M.kaca} p={[-d * 0.31, 0, 0]} s={[0.56, 1.1, 1]} /></group>)}
    <Me g={cyl} m={M.emas} p={[0, 0.84, 0.2]} r={[0, 0, Math.PI / 2]} s={[0.045, 2.1, 0.045]} sh />
    {[-1, 1].map((d) => [0, 1, 2, 3].map((i) => { const a = buka * (0.2 + 0.1 * w + 0.045 * Math.sin(f * 0.11 + i * 0.8 + d)); return <group key={d + '' + i} position={[d * (0.98 - i * 0.1), 0.83, 0.2]} rotation={[-a, 0, d * a * -0.35]}><Me g={cyl} m={i % 2 ? M.tiraiTua : M.tirai} p={[0, -0.75, 0]} s={[0.13, 1.5, 0.09]} sh /></group>; }))}</group>
  {/* picture, clock */}
  <group position={[0.68, 2.05, 1.23]}><Me g={box} m={M.emas} s={[0.56, 0.7, 0.05]} sh /><Me g={plane} m={X.lukis} p={[0, 0, 0.03]} s={[0.46, 0.6, 1]} /></group>
  <LampuDinding p={RUMAH.lampu} />
  {/* side table */}
  <group position={RUMAH.meja}><Me g={cyl} m={M.kayuMuda} p={[0, RUMAH.mejaTop - 0.025, 0]} s={[0.62, 0.05, 0.62]} sh /><Me g={cyl} m={M.kayuTua} p={[0, 0.28, 0]} s={[0.07, 0.52, 0.07]} sh /><Me g={cyl} m={M.kayuTua} p={[0, 0.02, 0]} s={[0.4, 0.04, 0.4]} /></group>
  {/* kitchen: tiles, counter with drawers, stove + kettle, sink, wall cabinet, pans, plant */}
  <Me g={box} m={X.ubin} p={[2.7, 1.55, 1.13]} s={[2.5, 1.35, 0.2]} />
  <group position={[2.55, 0, 1.56]}><Me g={box} m={M.kabinet} p={[0, 0.45, 0]} s={[2.1, 0.78, 0.6]} sh /><Me g={box} m={M.batu} p={[0, 0.875, 0.01]} s={[2.18, 0.07, 0.68]} sh /><Me g={box} m={M.besi} p={[0, 0.04, -0.03]} s={[2.0, 0.08, 0.5]} />
    {[-0.79, -0.26, 0.27, 0.8].map((x) => <group key={x}><Me g={box} m={M.kabinetTua} p={[x, 0.43, 0.305]} s={[0.46, 0.64, 0.02]} /><Me g={box} m={M.emas} p={[x, 0.67, 0.325]} s={[0.16, 0.025, 0.02]} /></group>)}
    <Me g={box} m={M.besi} p={[-0.62, 0.925, 0.02]} s={[0.62, 0.035, 0.44]} />{[-0.77, -0.47].map((x) => <Me key={x} g={cyl} m={M.karet} p={[x, 0.95, 0.02]} s={[0.2, 0.02, 0.2]} />)}
    <group position={[-0.77, 0.96, 0.02]}><Me g={sph} m={M.merah} p={[0, 0.1, 0]} s={[0.26, 0.24, 0.26]} sh /><Me g={cyl} m={M.merah} p={[0.15, 0.12, 0]} r={[0, 0, -0.9]} s={[0.05, 0.14, 0.05]} /><Me g={sph} m={M.besi} p={[0, 0.23, 0]} s={0.05} /><Me g={box} m={M.besi} p={[0, 0.29, 0]} s={[0.2, 0.025, 0.03]} />{[-0.09, 0.09].map((x) => <Me key={x} g={box} m={M.besi} p={[x, 0.24, 0]} s={[0.02, 0.1, 0.03]} />)}</group>
    {[M.jingga, M.hijau, M.krem].map((m, i) => <group key={i}><Me g={cyl} m={m} p={[0.0 + i * 0.17, 1.0, -0.1]} s={[0.13, 0.19 - i * 0.02, 0.13]} sh /><Me g={cyl} m={M.kayuTua} p={[0.0 + i * 0.17, 1.105 - i * 0.01, -0.1]} s={[0.135, 0.03, 0.135]} /></group>)}
    <Me g={cyl} m={M.pot} p={[0.78, 0.99, 0]} s={[0.2, 0.16, 0.2]} sh />{[[0, 0.2, 0.2], [0.1, 0.15, 0.15], [-0.09, 0.16, 0.16]].map(([x, y, r], i) => <Me key={i} g={ico} m={M.daun} p={[0.78 + x, 0.99 + y, 0]} s={r} sh />)}</group>
  <group position={[2.75, 2.75, 1.4]}><Me g={box} m={M.kabinet} s={[1.7, 0.7, 0.36]} sh />{[-0.42, 0.42].map((x) => <group key={x}><Me g={box} m={M.kabinetTua} p={[x, 0, 0.185]} s={[0.76, 0.6, 0.02]} /><Me g={sph} m={M.emas} p={[x * 0.25, -0.18, 0.21]} s={0.05} /></group>)}</group>
  {[0, 1, 2].map((i) => <group key={i} position={[1.72 + i * 0.3, 1.98, 1.27]}><Me g={cyl} m={M.besi} p={[0, 0.13, 0]} s={[0.025, 0.24, 0.025]} /><Me g={cyl} m={i === 1 ? M.emas : M.besi} p={[0, -0.06, 0]} r={[Math.PI / 2, 0, 0]} s={[0.24 - i * 0.03, 0.05, 0.24 - i * 0.03]} sh /></group>)}
  {/* right wall: a plate shelf and a clock behind the fridge */}
  <group position={[3.93, 2.25, 4.6]}><Me g={box} m={M.kayuTua} p={[-0.06, 0, 0]} s={[0.22, 0.05, 1.5]} sh />{[-0.5, 0, 0.5].map((z, i) => <Me key={z} g={cyl} m={[M.biru, M.krem, M.merah][i]} p={[0, 0.2, z]} r={[0, 0, Math.PI / 2 - 0.12]} s={[0.36, 0.03, 0.36]} sh />)}</group>
  <group position={[3.98, 2.6, 2.7]} rotation={[0, -Math.PI / 2, 0]}><Me g={cyl} m={M.emas} r={[Math.PI / 2, 0, 0]} s={[0.5, 0.05, 0.5]} sh /><Me g={cyl} m={M.krem} p={[0, 0, 0.02]} r={[Math.PI / 2, 0, 0]} s={[0.42, 0.04, 0.42]} /><Me g={box} m={M.karet} p={[0, 0.07, 0.05]} s={[0.022, 0.15, 0.01]} /><Me g={box} m={M.karet} p={[0.05, 0, 0.05]} s={[0.11, 0.022, 0.01]} /></group>
</group>; };

// ---------- the yard behind the camera ----------
const Halaman: React.FC<{night?: boolean}> = ({night}) => <group>
  <Me g={box} m={M.jalan} p={[0, -0.02, 16]} s={[80, 0.1, 5]} /><Row p={[0, 0, 21]} ry={Math.PI} of="house" x0={-34} x1={34} night={night} seed={9} cast={false} />
  {[-1, 1].map((d) => <group key={d}>{Array.from({length: 13}, (_, i) => <group key={i} position={[d * (1.25 + i * 0.36), 0, 11.2]}><Me g={box} m={M.pagar} p={[0, 0.48, 0]} s={[0.2, 0.96, 0.06]} sh /><Me g={cone} m={M.pagar} p={[0, 1.03, 0]} r={[0, Math.PI / 4, 0]} s={[0.2, 0.16, 0.08]} /></group>)}{[0.3, 0.72].map((y) => <Me key={y} g={box} m={M.pagar} p={[d * 3.4, y, 11.26]} s={[4.7, 0.09, 0.05]} />)}
    <Me g={box} m={M.pot} p={[d * 0.98, 0.65, 11.2]} s={[0.32, 1.3, 0.32]} sh /><Me g={box} m={M.pagar} p={[d * 0.98, 1.34, 11.2]} s={[0.4, 0.1, 0.4]} sh /><Me g={sph} m={M.bantal} p={[d * 0.98, 1.5, 11.2]} s={0.26} sh />
    {[0, 1, 2, 3, 4, 5].map((i) => <Me key={i} g={sph} m={i % 2 ? M.semak : M.semakTua} p={[d * (1.6 + i * 0.8), 0.32, 10.55 + (i % 2) * 0.12]} s={[0.95, 0.75 + (i % 3) * 0.12, 0.7]} sh />)}
    {[0, 1, 2, 3].map((i) => <Me key={'f' + i} g={sph} m={i % 2 ? M.merah : M.bantal} p={[d * (1.7 + i * 0.9), 0.5 + (i % 2) * 0.12, 10.12]} s={0.11} />)}</group>)}
  <LampuDinding p={[0, 2.5, 1.35]} />
  {/* stepping stones from the gate to the terrace */}
  {[4.1, 5.0, 5.9, 6.8, 7.7, 8.6, 9.5, 10.4].map((z, i) => <Me key={z} g={cyl} m={M.batu} p={[1.1 + (i % 2 ? 0.1 : -0.1), 0.006, z]} s={[0.78, 0.03, 0.6]} />)}
</group>;

export const RumahSet: React.FC<{k: RumahProps; f: number; night?: boolean}> = ({k, f, night}) => <group>
  {k.ruang && <Ruang k={k} f={f} />}{k.halaman && <Halaman night={night} />}
  {k.kulkas && <Kulkas {...k.kulkas} f={f} />}{k.teh && <GelasTeh {...k.teh} />}{k.mangkuk && !k.mangkuk.tangan && <MangkukEs {...k.mangkuk} />}
  {k.genangan?.map((g, i) => <Genangan key={i} {...g} />)}
  {k.jejak?.map((j, i) => <group key={i} position={j.p} scale={j.s ?? 1}><Me g={sph} m={M.salju} p={[0, 0.02, 0]} s={[0.17, 0.08, 0.14]} sh /><Me g={sph} m={M.salju} p={[0.09, 0.012, 0.05]} s={[0.08, 0.05, 0.07]} /></group>)}
  {k.piring && <group position={k.piring}><Me g={cyl} m={M.susu} p={[0, 0.014, 0]} s={[0.34, 0.028, 0.34]} sh /><Me g={cyl} m={M.biru} p={[0, 0.03, 0]} s={[0.28, 0.006, 0.28]} /><Me g={cyl} m={M.susu} p={[0, 0.036, 0]} s={[0.24, 0.006, 0.24]} /></group>}
  {k.nampan && <group position={k.nampan}><Me g={box} m={M.kayuMuda} p={[0, 0.02, 0]} s={[0.66, 0.03, 0.44]} sh />{[-1, 1].map((d) => <React.Fragment key={d}><Me g={box} m={M.kayuTua} p={[d * 0.33, 0.045, 0]} s={[0.03, 0.07, 0.46]} sh /><Me g={box} m={M.kayuTua} p={[0, 0.045, d * 0.22]} s={[0.66, 0.07, 0.03]} sh /></React.Fragment>)}</group>}
  {k.tetes?.map((q, j) => Array.from({length: q.n ?? 3}, (_, i) => { const u = (f * 0.028 + i / (q.n ?? 3) + j * 0.37) % 1, y = q.p[1] - (q.p[1] - q.y1) * u * u; return <Me key={j + '' + i} g={sph} m={M.air} p={[q.p[0] + ((i * 37) % 5 - 2) * 0.035, y, q.p[2]]} s={[0.032, 0.045, 0.032]} />; }))}
</group>;

type Sup = {kind: 'top' | 'seat' | 'wall'; x: [number, number]; z: [number, number]; y: number; y1?: number};
export function rumahSupports(k: RumahProps): Sup[] {
  if (!k.ruang) return [];
  const S: Sup[] = [{kind: 'seat', x: [-1.9, 0.1], z: [1.9, 2.65], y: RUMAH.sofaTop}, {kind: 'top', x: [-1.9, 0.1], z: [1.9, 2.65], y: RUMAH.sofaTop}, {kind: 'top', x: [0.64, 1.26], z: [1.84, 2.46], y: RUMAH.mejaTop}, {kind: 'wall', x: [-6.4, 4], z: [1.2, 1.3], y: 0, y1: 3.6}];
  if (k.kulkas) { const a = pintuKulkas(k.kulkas, [-0.1, 0, 0.05]).p, c = pintuKulkas(k.kulkas, [-1.05, 0, 0.05]).p; S.push({kind: 'wall', x: [Math.min(a[0], c[0]), Math.max(a[0], c[0])], z: [Math.min(a[2], c[2]), Math.max(a[2], c[2])], y: 0.15, y1: 1.95}); }
  return S;
}
/** solids for the checkers (room; the fridge at its home spot) */
export const RUMAH_SOLIDS: [number, number, number, number, number, number, string][] = [[-6.8, 4, 0, 3.8, 0.9, 1.2, 'dinding belakang'], [4, 4.3, 0, 3.8, 0.9, 9, 'dinding kanan'], [-2.1, 0.3, 0, 1.2, 1.75, 2.65, 'sofa'], [1.5, 3.6, 0, 0.95, 1.25, 1.9, 'meja dapur'], [2.35, 3.5, 0, 2.0, 2.85, 3.95, 'kulkas']];
