import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {KotaSet} from '../../engine/kits/kota/kota';
import {MOOD} from './look';
import {shotAt} from '../../engine/core/clock';
import {LabFx} from '../../engine/lab/motion/fx';
import {FX_EVENTS, type Stage} from './stage';
import {SLAB, WALL} from './solids';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const useSetData = () => null;
export const FX_LAMPS: [number, number, number][] = [];
export const FX_SHAFTS = false;
type P = {d: any; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st, tod}) => <KotaSet k={st.kota} f={f} tod={tod} mood={MOOD(f)} />;
const box = new THREE.BoxGeometry(1, 1, 1), stone = new THREE.MeshStandardMaterial({color: '#8a8794'}), plaster = new THREE.MeshStandardMaterial({color: '#e2d9cf'});   // plaster: light, so soot and cracks read
// the EFFECTS of stage.ts are drawn by the renderer; the act only adds the slab for the frost
export const SetAfter: React.FC<P> = ({f, cam}) => <><LabFx events={FX_EVENTS} f={f} cam={cam} />{shotAt(f).name === 'frost' && <mesh geometry={box} material={stone} position={[SLAB.x, SLAB.h / 2, SLAB.z]} scale={[SLAB.w, SLAB.h, SLAB.d]} castShadow receiveShadow />}
  {['spell', 'keep', 'door', 'after'].includes(shotAt(f).name) && <mesh geometry={box} material={plaster} position={[WALL.x + WALL.w / 2, WALL.h / 2, WALL.z]} scale={[WALL.w, WALL.h, WALL.d]} castShadow receiveShadow />}</>;
// gate LIVELOOK (required in every real act): contact shadows on the real surface, soft background, motion blur on fast frames.
export const GROUND_AT = (_x: number, z: number) => (z < 2.2 ? 0.12 : 0);
export const DOF_MIN = 20;
export const MOTION_BLUR = {samples: 4, speed: 0.05, shutter: 0.5};
