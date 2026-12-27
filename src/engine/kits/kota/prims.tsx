// Small shared geometry + canvas-texture helpers for the kota kit's prop files.
import React from 'react';
import * as THREE from 'three';
export const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), sph = new THREE.SphereGeometry(0.5, 20, 14);
export const cone = new THREE.ConeGeometry(0.5, 1, 20), plane = new THREE.PlaneGeometry(1, 1), cone6 = new THREE.ConeGeometry(0.5, 1, 6), hex = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), ico = new THREE.IcosahedronGeometry(0.5, 0);
export const DOC = typeof document !== 'undefined';
export const paint = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
};
export const rnd = (seed: number) => { let s = seed * 7919 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
type M3 = THREE.Material;
type V3 = [number, number, number];
export const Me: React.FC<{g: THREE.BufferGeometry; m: M3; p?: V3; s?: V3 | number; r?: V3; sh?: boolean}> = ({g, m, p = [0, 0, 0], s = 1, r = [0, 0, 0], sh}) => <mesh geometry={g} material={m} position={p} scale={s} rotation={r} castShadow={sh} receiveShadow={sh} />;
