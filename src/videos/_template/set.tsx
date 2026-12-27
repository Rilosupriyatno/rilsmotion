import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {KotaSet} from '../../engine/kits/kota/kota';
import {MOOD} from './look';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const useSetData = () => null;
export const FX_LAMPS: [number, number, number][] = [];
export const FX_SHAFTS = false;
type P = {d: any; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st, tod}) => <KotaSet k={st.kota} f={f} tod={tod} mood={MOOD(f)} />;
export const SetAfter: React.FC<P> = () => null;
// gate LIVELOOK (required in every real act): contact shadows on the real surface, soft background, motion blur on fast frames.
// The motion lab and look lab are on by default; `export const MOTION_LAB = false` / `export const LOOK_LAB = false` turns one off.
export const GROUND_AT = (_x: number, z: number) => (z < 2.2 ? 0.12 : 0);
export const DOF_MIN = 20;
export const MOTION_BLUR = {samples: 4, speed: 0.05, shutter: 0.5};
