import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {KotaSet} from '../../engine/kits/kota/kota';
import {MOOD} from './look';
import {LabFx} from '../../engine/lab/motion/fx';
import {shotAt} from '../../engine/core/clock';
import {RUN, type Stage} from './stage';
import {PLANTS} from './solids';
import {LEAD_K} from '../../engine/core/showcase';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const useSetData = () => null;
export const FX_LAMPS: [number, number, number][] = [];
export const FX_SHAFTS = false;
type P = {d: any; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st, tod}) => <KotaSet k={st.kota} f={f} tod={tod} mood={MOOD(f)} />;
/** the near layer of the parallax beat: real 3D at real depth, low enough to never cross a face */
const G = {pot: new THREE.CylinderGeometry(0.13, 0.1, 0.24, 20), ball: new THREE.SphereGeometry(0.5, 20, 14)};
const M = {pot: new THREE.MeshStandardMaterial({color: '#b5563a'}), a: new THREE.MeshStandardMaterial({color: '#3f8a4a'}), b: new THREE.MeshStandardMaterial({color: '#6aa84f'})};
export const SetAfter: React.FC<P> = ({f, cam}) => <>
  <LabFx events={RUN.events} f={f} cam={cam} />
  {shotAt(f).name === 'parallax' && PLANTS.map(([x, z], i) => <group key={i} position={[x, 0, z]} scale={Math.min(1, LEAD_K)}>
    <mesh geometry={G.pot} material={M.pot} position={[0, 0.24, 0]} scale={[1, 2, 1]} castShadow />
    <mesh geometry={G.ball} material={i % 2 ? M.a : M.b} position={[0, 0.59, 0]} scale={[0.36, 0.34, 0.36]} castShadow />
  </group>)}
</>;
// gate LIVELOOK (required in every real act): contact shadows on the real surface, soft background, motion blur on fast frames.
// The motion lab and look lab are on by default; `export const MOTION_LAB = false` / `export const LOOK_LAB = false` turns one off.
export const GROUND_AT = (_x: number, z: number) => (z < 2.2 ? 0.12 : 0);
export const DOF_MIN = 20;
export const MOTION_BLUR = {samples: 4, speed: 0.05, shutter: 0.5};
