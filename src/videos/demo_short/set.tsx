// Set of the demo: the kota kit's lane ('gang'), drawn from the stage's kota props. The motion lab and look lab are on by default;
// `export const MOTION_LAB = false` / `export const LOOK_LAB = false` here would switch them off for this act.
import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {KotaSet} from '../../engine/kits/kota/kota';
import {LabFx} from '../../engine/lab/motion/fx';
import {MOOD} from './look';
import {RUN, type Stage} from './stage';
/** no voice in the demo: a real act sets voice: '<id>/voice.wav' (under public/) */
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const useSetData = () => null;
export const FX_LAMPS: [number, number, number][] = [];
export const FX_SHAFTS = false;
type P = {d: any; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
export const SetBefore: React.FC<P> = ({f, st, tod}) => <KotaSet k={st.kota} f={f} tod={tod} mood={MOOD(f)} />;
export const SetAfter: React.FC<P> = ({f, cam}) => <LabFx events={RUN.events} f={f} cam={cam} />;
// gate LIVELOOK: contact shadows on the real surface, soft background, motion blur on fast frames
export const GROUND_AT = (_x: number, z: number) => (z < 2.2 ? 0.12 : 0);   // the pavement is 12 cm high
export const DOF_MIN = 20;
export const MOTION_BLUR = {samples: 4, speed: 0.05, shutter: 0.5};
