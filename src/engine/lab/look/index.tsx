// LAB02 look: the bridge used by render/Video.tsx. <LookLab> patches the mounted scene right before it is drawn, labPost adds the
// screen-space parts. Options: config.ts.
import React, {useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {BlendFunction, Effect, type BloomEffect} from 'postprocessing';
import * as THREE from 'three';
import {shotAt} from '../../core/clock';
import {AOPass, PREM, type ColourEffect} from '../../look/premium';
import {LOOK_COLOUR, LOOK_SKY, type Tod} from '../../look/look';
import type {LookLabConf} from './config';
import {installFog, labNoiseTexture, patchLab, patchRig, setMaterialLab, setRigRim} from './material';
import {Mirror} from './mirror';
export {resolveLookLab, type LookLabConf} from './config';

let fogOn = false;
const isRig = (m: THREE.Material) => { const b = m as THREE.MeshBasicMaterial; return b.isMeshBasicMaterial && b.alphaToCoverage && !!b.map; };   // chars/rig.tsx parts
const X = new THREE.Vector3(), Y = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), size = new THREE.Vector2();

export const LookLab: React.FC<{c: LookLabConf; f: number; tod: Tod; k: number; width: number; height: number}> = ({c, f, tod, k, width, height}) => {
  const {scene, camera, gl} = useThree();
  if (c.fog && !fogOn) { installFog(c.fog); fogOn = true; }
  setMaterialLab(c);
  // layout effect: after every sibling mounted, before Remotion's frame renderer (a plain effect) draws
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { for (const x of Array.isArray(m.material) ? m.material : [m.material]) { patchLab(x, c); if (c.rim?.people && isRig(x)) patchRig(x as THREE.MeshBasicMaterial); if (c.sun && c.sun.people !== false && isRig(x)) m.castShadow = true; } }
      const l = o as THREE.DirectionalLight;
      if (c.sun && l.isDirectionalLight && l.castShadow) sunLight(l, c.sun);
      if (c.sun && (o as THREE.HemisphereLight).isHemisphereLight) scaleOnce(o as THREE.HemisphereLight, c.sun.fill ?? 1);
    });
    if (c.rim?.people) { camera.updateMatrixWorld(); const v = X.copy(PREM.premSunDir.value).transformDirection(camera.matrixWorldInverse), n = Math.hypot(v.x, v.y) || 1, w = (c.rim.width ?? 0.055) * camera.projectionMatrix.elements[5] * gl.getDrawingBufferSize(size).y / 2;   // metres -> pixels at depth 1
      setRigRim(v.x / n * w, v.y / n * w, c.rim.people); }
    if (c.fog && scene.fog) { const g = scene.fog as THREE.Fog; g.near = c.fog.start ?? 9; g.far = c.fog.scale ?? 34;
      g.color.set(c.fog.color ?? horizon(tod)).lerp(new THREE.Color('#1a2350'), tod === 'workshop' ? 0.85 : k); }
  });
  return c.mirror ? <Mirror c={c.mirror} shot={shotAt(f).name} noise={labNoiseTexture()} width={width} height={height} /> : null;
};
const horizon = (tod: Tod) => LOOK_SKY[tod].stops.find(([a]) => a > 0.68)![1];
/** React only writes an intensity when it changes, so remember the authored value instead of multiplying twice */
function scaleOnce(l: THREE.Light, k: number) { const u = l.userData; if (l.intensity !== u.labSet) u.labBase = l.intensity; l.intensity = u.labSet = u.labBase * k; }

/** the shadow camera moves in whole shadow texels, so edges do not crawl while the camera follows somebody */
function sunLight(l: THREE.DirectionalLight, c: NonNullable<LookLabConf['sun']>) {
  scaleOnce(l, c.gain ?? 1);
  const E = c.extent ?? 18, cam = l.shadow.camera, t = l.target.position, d = PREM.premSunDir.value, dist = 60, texel = 2 * E / l.shadow.mapSize.x;
  X.crossVectors(UP, d).normalize(); Y.crossVectors(d, X);
  const a = t.dot(X), b = t.dot(Y); t.addScaledVector(X, Math.round(a / texel) * texel - a).addScaledVector(Y, Math.round(b / texel) * texel - b);
  l.position.copy(t).addScaledVector(d, dist); l.updateMatrixWorld(); l.target.updateMatrixWorld();
  if (cam.right !== E) { cam.left = cam.bottom = -E; cam.right = cam.top = E; cam.updateProjectionMatrix(); }
  l.shadow.radius = c.radius ?? 5;
}

/** ACES fitted curve (three's RRT+ODT fit) on the brightest channel, so hues stay put; `hue` blends in the true per-channel ACES (its
 *  highlights drift orange -> yellow and wash out). Normalised at `white`, or paper-white faces come out grey. */
class LabAces extends Effect {
  constructor(c: NonNullable<LookLabConf['aces']>) {
    super('LabAces', /* glsl */ `
uniform vec3 p;   // exposure, hue, white
vec3 fit(vec3 v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0); float lo = min(c.r, min(c.g, c.b)); c -= 0.75 * (lo < 0.08 ? lo - 6.25 * lo * lo : 0.04);   // most of the neutral curve's black toe (ACES has its own)
  c *= p.x / 0.6; float m = max(max(c.r, c.g), max(c.b, 1e-4)), w = fit(vec3(p.z * p.x / 0.6)).x;
  vec3 keep = c * fit(vec3(m)).x / m;
  const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  outputColor = vec4(clamp(mix(keep, B * fit(A * c), p.y) / w, 0.0, 1.0), inputColor.a);
}`, {blendFunction: BlendFunction.NORMAL, uniforms: new Map([['p', new THREE.Uniform(new THREE.Vector3(c.exposure ?? 1, c.hue ?? 0.1, c.white ?? 2.2))]])});
  }
}
export const labTone = (c: LookLabConf): Effect | null => (c.aces ? new LabAces(c.aces) : null);

export type LabPost = {ao: AOPass | null};
export const labPostInit = (c: LookLabConf, camera: THREE.PerspectiveCamera): LabPost => ({
  ao: c.ao ? new AOPass(camera, {radius: c.ao.radius ?? 0.28, strength: c.ao.strength ?? 0.7, bias: 0.004, color: '#2a2440', scale: 1, gain: c.ao.gain ?? 4}) : null,
});
/** once per frame, after Video.tsx has set the authored values */
export function labPostFrame(c: LookLabConf, fx: {bloom: BloomEffect; cv: ColourEffect | null}, tod: Tod) {
  if (c.emissive) { fx.bloom.luminanceMaterial.threshold = c.emissive.threshold ?? 2.4; fx.bloom.intensity = c.emissive.bloom ?? 0.6; }
  if (c.aces && fx.cv && LOOK_COLOUR) { const L = LOOK_COLOUR[tod]; fx.cv.set({...L, vib: [L.vib[0] + (c.aces.sat ?? 0), L.vib[1], L.vib[2], L.vib[3]]}); }
}
export const labPostDispose = (p: LabPost | null) => { p?.ao?.dispose(); };
