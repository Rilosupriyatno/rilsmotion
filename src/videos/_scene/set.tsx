import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {KotaSet} from '../../engine/kits/kota/kota';
import {MOOD} from './look';
import {DRAWING, type Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
/** captions in the colours of the speakers (SPEAK in timeline.ts); `speakers: {lead: '#7fd8ff'}` would choose them */
export const SHORTS_UI = {};
export const useSetData = () => null;
export const FX_LAMPS: [number, number, number][] = [];
export const FX_SHAFTS = false;
type P = {d: any; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st, tod}) => <KotaSet k={st.kota} f={f} tod={tod} mood={MOOD(f)} />;
/** a sun in chalk on the road: flat strokes, 2 cm above the ground */
const chalk = new THREE.MeshStandardMaterial({color: '#fbf4dc', roughness: 1}), bar = new THREE.BoxGeometry(1, 0.006, 1), ring = new THREE.TorusGeometry(0.17, 0.014, 6, 40);
export const SetAfter: React.FC<P> = () => <group position={[DRAWING[0], 0.022, DRAWING[2]]}>
  <mesh geometry={ring} material={chalk} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.3]} />
  {Array.from({length: 9}, (_, i) => { const a = i / 9 * Math.PI * 2; return <mesh key={i} geometry={bar} material={chalk} position={[Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27]} rotation={[0, -a, 0]} scale={[0.1, 1, 0.026]} />; })}
  {[-1, 1].map((s) => <mesh key={s} geometry={bar} material={chalk} position={[s * 0.06, 0, -0.04]} scale={[0.03, 1, 0.03]} />)}
  <mesh geometry={bar} material={chalk} position={[0, 0, 0.07]} scale={[0.13, 1, 0.024]} />
</group>;
// gate LIVELOOK (required in every real act): contact shadows on the real surface, soft background, motion blur on fast frames.
export const GROUND_AT = (_x: number, z: number) => (z < 2.2 ? 0.12 : 0);
export const DOF_MIN = 20;
export const MOTION_BLUR = {samples: 4, speed: 0.05, shutter: 0.5};
