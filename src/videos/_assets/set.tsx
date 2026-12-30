import React from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {Assets, type Build, Merged} from '../../engine/kits/assets';
import {entryAt, sideX, type Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: null, bed: null};
export const useSetData = () => null;
export const FX_LAMPS: [number, number, number][] = [];
export const FX_SHAFTS = false;
type P = {d: any; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};
/** 1.45 m, a mark every 0.5 m */
const post = (b: Build) => { b.box('#f4ead6', [0, 0.725, 0], [0.07, 1.45, 0.07]); b.box('#c8352c', [0, 1.42, 0], [0.24, 0.06, 0.09]); for (const y of [0.5, 1]) b.box('#241726', [0, y, 0], [0.16, 0.025, 0.085]); };
export const SetBefore: React.FC<P> = ({f, st}) => { const e = entryAt(f); return <>
  <Merged id="catalogueFloor" cast={false} build={(b) => b.box('#b4b0aa', [0, -0.05, 0], [600, 0.1, 600])} />
  <Assets list={st.assets} f={f} />
  {!e.far && <group position={[sideX(e) - 0.8, 0, 0.5]}><Merged id="post145" build={post} /></group>}
</>; };
export const SetAfter: React.FC<P> = () => null;
