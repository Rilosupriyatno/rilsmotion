// LAB motion effects: dust puffs (camera-facing paper-white discs: the AO pass leaves near-white alone, cream ones got purple smudges; that merge into a cloud, swell, drift and shrink away; no depth write, or the AO pass smears dark on the suit)
// and speed lines (thin tapering streaks left behind in world space). Render <LabFx events={HERO.events} f={f} cam={cam} /> in SetAfter.
import React from 'react';
import * as THREE from 'three';
import type {FxEvent} from './clips';
import {labOn} from './flag';

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const disc = new THREE.CircleGeometry(1, 28);
const NOINK = 3;
const streak = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 0, -0.5, 0, -1, 0, 0], 3)); g.setIndex([0, 1, 2]); return g; })();   // wide at the runner, a point behind
let M: {dust: THREE.Material[]; line: THREE.Material} | null = null;
const mats = () => (M ??= {dust: ['#fbf8f2', '#f3efe8'].map((color) => new THREE.MeshBasicMaterial({color, transparent: true, opacity: 1, depthWrite: false, fog: false})), line: new THREE.MeshBasicMaterial({color: '#fffaf0', transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, fog: false})});

const Dust: React.FC<{e: Extract<FxEvent, {kind: 'dust'}>; f: number; cam: THREE.Vector3}> = ({e, f, cam}) => {
  const n = (e.n ?? 8) * 2, s = e.s ?? 1, dir = e.dir ?? 0;
  return <>{Array.from({length: n}, (_, i) => {
    const h = hash(i * 3.7 + e.f), h2 = hash(i * 9.1 + e.f * 1.3), life = 12 + 9 * h, u = (f - e.f - (dir ? i * 0.2 : 0)) / life; if (u <= 0 || u >= 1) return null;
    const out = 1 - (1 - u) ** 3, a = (i + 0.5 * h) / n * Math.PI * 2, r = (dir ? 0.12 : 0.16) + out * s * (0.38 + 0.3 * h2);
    const x = dir ? dir * r * (0.5 + 0.8 * h) : Math.cos(a) * r, z = dir ? (h2 - 0.5) * 0.3 : Math.sin(a) * r * 0.55 + 0.06;
    const size = s * (0.06 + 0.08 * h2) * Math.min(1, u * 7) * (1 - u * u * u), y = size * 0.75 + out * s * (0.05 + 0.2 * h2) * (dir ? 1.1 : 0.75);
    return <mesh key={i} layers={NOINK} geometry={disc} material={mats().dust[i % 2]} rotation={[0, Math.atan2(cam.x - e.p[0], cam.z - e.p[2]), 0]} renderOrder={i % 2 ? 6 : 7} position={[e.p[0] + x, e.p[1] + y, e.p[2] + z]} scale={[size, size * 0.9, 1]} />;
  })}</>;
};
const Lines: React.FC<{e: Extract<FxEvent, {kind: 'lines'}>; f: number}> = ({e, f}) => {
  const out: React.ReactNode[] = [], every = 1.5, life = 7;
  for (let g = Math.max(Math.ceil(e.f0 / every), Math.floor((f - life) / every)); g * every <= Math.min(f, e.f1); g++) {   // each streak is born at the runner and stays where it was
    const b = g * every, u = (f - b) / life; if (u < 0 || u >= 1) continue;
    const p = e.at(b), now = e.at(Math.min(f, e.f1)), y = 0.16 + 0.95 * hash(g * 5.3), z = (hash(g * 2.9) - 0.5) * 0.5 - 0.12, back = 0.28 + 0.12 * hash(g);
    const head = [p[0] - e.dir[0] * back + (now[0] - p[0]) * 0.55, p[2] - e.dir[2] * back + (now[2] - p[2]) * 0.55], len = (0.6 + 0.6 * hash(g * 7.7)) * (e.s ?? 1) * Math.min(1, 0.4 + u * 2), w = 0.045 * (1 - u);
    const ry = Math.atan2(-e.dir[2], e.dir[0]);
    out.push(<mesh key={g} layers={NOINK} geometry={streak} material={mats().line} position={[head[0], p[1] + y, head[1] + z]} rotation={[0, ry, 0]} scale={[len, w, 1]} renderOrder={5} />);
  }
  return <>{out}</>;
};
export const LabFx: React.FC<{events: FxEvent[]; f: number; cam: THREE.Vector3}> = ({events, f, cam}) => (!labOn() ? null :   // motion lab off = the plain engine
  <group>{events.map((e, i) => (e.kind === 'dust' ? (f > e.f && f < e.f + 28 ? <Dust key={i} e={e} f={f} cam={cam} /> : null) : f >= e.f0 && f < e.f1 + 8 ? <Lines key={i} e={e} f={f} /> : null))}</group>
);
