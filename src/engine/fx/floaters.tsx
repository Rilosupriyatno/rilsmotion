// ENGINE fx "floaters": small 3D things thrown into the air that can hang frozen ("WAKTU BERHENTI") and then fall and land
// (a hook: second 0 frozen mid-chaos). The act owns the clock: `tau` = seconds of RUNNING time since the throw
// (hold it still to freeze). Ballistic path p0 + v·tau + ½g·tau², then resting on the floor (y = size) - a falling prop keeps
// moving down (FLOAT rule) and lands. Opt-in: an act renders <Floaters items={...} /> from its set.
import React from 'react';
import * as THREE from 'three';
import {lookToon} from '../look/look';
import type {V3} from '../core/clock';

export type FloaterKind = 'drop' | 'cup' | 'lid' | 'coin' | 'leaf' | 'star';
export type Floater = {kind: FloaterKind; p0: V3; v: V3; tau: number; spin?: number; s?: number; color?: string; ground?: number};   // ground = surface height it lands on

const G = -9.8;
const geo = {sph: new THREE.SphereGeometry(1, 14, 10), cyl: new THREE.CylinderGeometry(1, 0.8, 1, 16), disc: new THREE.CylinderGeometry(1, 1, 1, 18),
  torus: new THREE.TorusGeometry(1, 0.22, 8, 16), oct: new THREE.OctahedronGeometry(1)};
const mats = new Map<string, THREE.Material>();
// soft round shadow on the surface below (lesson 1: without a shadow a thing floats); shrinks and fades with height
const shadowMat = (() => {
  if (typeof document === 'undefined') return null as any;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(10,8,24,0.75)'); r.addColorStop(1, 'rgba(10,8,24,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false});
})();
const plane = new THREE.PlaneGeometry(1, 1);
const Shadow: React.FC<{it: Floater}> = ({it}) => {
  const {p} = floaterAt(it), g = it.ground ?? 0, h = Math.max(0, p[1] - g), s = (it.s ?? 0.06) * 3.2 / (1 + h * 0.9);
  return <mesh geometry={plane} material={shadowMat} rotation={[-Math.PI / 2, 0, 0]} position={[p[0], g + 0.012, p[2]]} scale={[s, s, 1]} renderOrder={1} />;
};
const mat = (c: string, gloss = 1.2) => { if (!mats.has(c)) mats.set(c, lookToon({color: c}, gloss)); return mats.get(c)!; };

/** where a floater is at its tau, and whether it has landed */
export const floaterAt = (it: Floater): {p: V3; landed: boolean; since?: number} => {
  const s = (it.s ?? 0.06) + (it.ground ?? 0), t = Math.max(0, it.tau);
  const y = it.p0[1] + it.v[1] * t + 0.5 * G * t * t;
  if (y > s) return {p: [it.p0[0] + it.v[0] * t, y, it.p0[2] + it.v[2] * t], landed: false};
  // landing time (positive root), then rest there
  const a = 0.5 * G, b = it.v[1], c = it.p0[1] - s, tl = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
  return {p: [it.p0[0] + it.v[0] * tl, s, it.p0[2] + it.v[2] * tl], landed: true, since: t - tl};
};

const Shape: React.FC<{it: Floater}> = ({it}) => {
  const {p, landed, since = 0} = floaterAt(it), s = it.s ?? 0.06, sp = landed ? 0 : (it.spin ?? 2) * Math.min(it.tau, 3);
  // a landed lid / coin rocks and settles (decaying wobble) instead of freezing flat on impact
  const wob = landed && (it.kind === 'lid' || it.kind === 'coin') ? 0.35 * Math.exp(-2.2 * since) * Math.sin(since * 14) : 0;
  const rot: [number, number, number] = landed ? [wob, 0.6, wob * 0.7] : [sp * 0.7, sp, sp * 0.4];
  switch (it.kind) {
    case 'drop': return <mesh geometry={geo.sph} material={mat(it.color ?? '#b8642a')} position={p} scale={landed ? [s * 1.6, s * 0.3, s * 1.6] : [s * 0.8, s * 1.15, s * 0.8]} />;
    case 'cup': return (
      <group position={p} rotation={rot}>
        <mesh geometry={geo.cyl} material={mat(it.color ?? '#f4ead6')} scale={[s, s * 1.2, s]} castShadow />
        <mesh geometry={geo.torus} material={mat(it.color ?? '#f4ead6')} position={[s * 1.05, 0, 0]} scale={s * 0.45} />
      </group>);
    case 'lid': return <mesh geometry={geo.disc} material={mat(it.color ?? '#2f6f73')} position={p} rotation={rot} scale={[s, s * 0.6, s]} castShadow />;
    case 'coin': return <mesh geometry={geo.disc} material={mat(it.color ?? '#e2b84a', 1.5)} position={p} rotation={rot} scale={[s, s * 0.15, s]} />;
    case 'leaf': return <mesh geometry={geo.sph} material={mat(it.color ?? '#2f9a4a')} position={p} rotation={rot} scale={[s * 1.4, s * 0.15, s * 0.6]} />;
    case 'star': return <mesh geometry={geo.oct} material={mat(it.color ?? '#ffd23f', 1.6)} position={p} rotation={rot} scale={s} />;
  }
};

export const Floaters: React.FC<{items: Floater[]}> = ({items}) => <group>{items.map((it, i) => <group key={i}><Shape it={it} />{shadowMat && <Shadow it={it} />}</group>)}</group>;
