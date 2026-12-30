// BLEND 2D: what makes a painted card or Ring sit in the 3D world instead of standing in front of it like a cut-out.
//   ground   the floor runs on until it meets the Ring (Ground), no strip of empty background between the two
//   shadow   a card throws the sun's shadow and has a soft contact shadow at its foot, like people and 3D props
//   ink      painted outlines thin out with distance like the ink pass does on 3D things (they kept full strength at 25 m)
//   air      a far outdoor Ring pales and loses colour with distance, and its painted sky melts into the real one (`air` on Ring)
// On by default. An act that has to keep its approved picture: `export const BLEND_2D = false;` in its look.ts. One render: --props='{"blend2d":false}'.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {getInputProps} from 'remotion';
import * as LOOK from '@story/look';

export const BLEND = (() => { let p: unknown; try { p = (getInputProps() as {blend2d?: boolean}).blend2d; } catch { /* no input props outside a render */ }
  return typeof p === 'boolean' ? p : (LOOK as {BLEND_2D?: boolean}).BLEND_2D !== false; })();

const AIR = {near: 9, far: 32, haze: 0.3, grey: 0.2};       // metres from the camera; share of background colour / of grey at `far` with air = 1
const BG = {value: new THREE.Color('#c3d6ec')};
/** the colour behind everything, read right before a Ring is drawn (it changes with the time of day) */
export const readBackground = (scene: THREE.Scene) => { if ((scene.background as THREE.Color | null)?.isColor) BG.value.copy(scene.background as THREE.Color); };

/** ink that fades with distance and, with air > 0, haze and a melting upper edge. Chained after look.ts lookToon; call once per material */
export function patchPainted<T extends THREE.Material>(m: T, air = 0): T {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, {paintBg: BG, paintAir: {value: air}});
    const put = (find: string, by: string) => { if (!sh.fragmentShader.includes(find)) throw new Error(`layer2d: shader anchor missing: ${find}`); sh.fragmentShader = sh.fragmentShader.replace(find, () => by); };
    // the outline colour of the painters (#241726) is swapped for the paint around it: a small mip level, where thin lines are averaged away
    put('#include <map_fragment>', `#include <map_fragment>
  { float ink = 1.0 - smoothstep(0.015, 0.05, distance(sampledDiffuseColor.rgb, vec3(0.0176, 0.0086, 0.0194)));
    diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv, 4.0).rgb, ink * 0.75 * smoothstep(${AIR.near.toFixed(1)}, 26.0, length(vViewPosition))); }`);
    put('#include <fog_fragment>', `if (paintAir > 0.0) {
    float k = paintAir * smoothstep(${AIR.near.toFixed(1)}, ${AIR.far.toFixed(1)}, length(vViewPosition)), l = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, vec3(l), k * ${AIR.grey}), paintBg, k * ${AIR.haze});
    gl_FragColor.rgb = mix(gl_FragColor.rgb, paintBg, smoothstep(0.87, 0.99, vMapUv.y)); }
#include <fog_fragment>`);
    sh.fragmentShader = 'uniform vec3 paintBg; uniform float paintAir;\n' + sh.fragmentShader;
  };
  m.customProgramCacheKey = () => key + '+painted'; m.needsUpdate = true;
  return m;
}

// ---------- contact shadow ----------
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
let contactMat: THREE.MeshBasicMaterial | null = null;
const contact = () => { if (contactMat) return contactMat;
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d')!, d = g.createImageData(256, 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const u = Math.min(1, (1 - Math.abs(x / 127.5 - 1)) / 0.2), v = 1 - Math.abs(y / 31.5 - 1), s = (t: number) => t * t * (3 - 2 * t); d.data[(y * 256 + x) * 4 + 3] = 255 * s(Math.max(0, u)) * s(v); }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c);
  return (contactMat = new THREE.MeshBasicMaterial({color: '#0a0818', map: t, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); };
/** the soft dark strip under something w metres wide that stands at p */
export const Contact: React.FC<{p: [number, number, number]; w: number; ry?: number}> = ({p, w, ry = 0}) =>
  <mesh geometry={flat} material={contact()} position={[p[0], p[1] + 0.008, p[2]]} rotation={[0, ry, 0]} scale={[w, 1, Math.min(0.5, 0.18 + w * 0.12)]} renderOrder={1} />;

// ---------- ground ----------
const unit = new THREE.BoxGeometry(1, 1, 1);
/** a floor slab w x d metres around [0, z], top at y = 0. `to` = the z it has to reach at the back (where the Ring stands): the slab grows, its tiles keep size and place */
export const Ground: React.FC<{m: THREE.Material; w?: number; d?: number; z?: number; to?: number}> = ({m, w = 40, d = 26, z = 6, to}) => {
  const D = BLEND && to !== undefined ? Math.max(d, 2 * (z - to)) : d;
  const geo = useMemo(() => { if (D === d) return unit; const g = unit.clone(), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.5 + (uv.getY(i) - 0.5) * (D / d)); return g; }, [D, d]);
  return <mesh geometry={geo} material={m} position={[0, -0.06, z]} scale={[w, 0.12, D]} receiveShadow />;
};
