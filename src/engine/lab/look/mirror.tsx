// LAB02 technique 7: planar reflection. Every puddle / polished slab of an act lies on ONE plane, is one mesh and costs one extra
// scene render. The surface writes no depth and sits on the NOINK layer: no z-fighting, no ink line around it, no second ink render.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {NOINK} from '../../look/ink';
import type {LookLabConf} from './config';

const VERT = /* glsl */ `
attribute vec4 patchUv; attribute vec2 kind; varying vec4 vUvw; varying vec2 vKind; varying vec3 vW; uniform mat4 mirrorVP; varying vec4 vClip;
void main() { vUvw = patchUv; vKind = kind; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; vClip = mirrorVP * w; }`;
const FRAG = /* glsl */ `
uniform sampler2D tMirror; uniform sampler2D tNoise; uniform vec2 px; varying vec4 vUvw; varying vec2 vKind; varying vec3 vW; varying vec4 vClip;
void main() {
  vec2 q = vUvw.xy, hs = vUvw.zw;                         // metres from the centre, half size
  float n = texture2D(tNoise, vW.xz / 3.1).g, d;           // d: 0 centre .. 1 shore
  if (vKind.y > 0.5) d = length(max(abs(q) - hs + 0.25, 0.0)) / 0.25; else d = length(q / hs) + (n - 0.5) * 0.45 + 0.1;
  float a = 1.0 - smoothstep(0.955, 0.975, d); if (a < 0.004) discard;
  vec3 V = normalize(cameraPosition - vW); float fr = 0.45 + 0.45 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.0);
  vec2 uv = vClip.xy / vClip.w * 0.5 + 0.5, o = (texture2D(tNoise, vW.xz / 1.7).gb - 0.5) * 0.006;   // still water: fixed, barely wavy
  vec3 c = vec3(0.0); float w = 0.0;                      // soft, mostly vertical smear like wet ground
  for (int i = -4; i <= 4; i++) for (int j = -1; j <= 1; j++) { float k = exp(-float(i * i) * 0.12); c += k * min(texture2D(tMirror, uv + o + vec2(float(j) * 1.5, float(i) * 3.0) * px).rgb, vec3(1.5)); w += k; }
  c /= w; c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.75);
  vec3 col = mix(vKind.y > 0.5 ? vec3(0.10, 0.07, 0.06) : vec3(0.05, 0.10, 0.16), c * vec3(0.78, 0.90, 1.05), fr);
  if (vKind.y < 0.5) col += vec3(0.30, 0.36, 0.42) * smoothstep(0.88, 0.91, d) * (0.4 + 0.6 * step(0.0, q.y));   // drawn shore line
  gl_FragColor = vec4(col, a * vKind.x * (vKind.y > 0.5 ? 0.45 * fr + 0.1 : 0.88));
}`;

export const Mirror: React.FC<{c: NonNullable<LookLabConf['mirror']>; shot: string; noise: THREE.Texture; width: number; height: number}> = ({c, shot, noise, width, height}) => {
  const items = c.items.filter((i) => !i.shots || i.shots.includes(shot)), key = JSON.stringify(items), y = c.y ?? 0.013, res = c.res ?? 0.5;
  const rt = useMemo(() => new THREE.WebGLRenderTarget(Math.round(width * res), Math.round(height * res), {type: THREE.HalfFloatType, samples: 2}), [width, height, res]);
  const mat = useMemo(() => new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false,
    uniforms: {mirrorVP: {value: new THREE.Matrix4()}, tMirror: {value: rt.texture}, tNoise: {value: noise}, px: {value: new THREE.Vector2(1 / rt.width, 1 / rt.height)}}}), [rt, noise]);
  const geo = useMemo(() => { const P: number[] = [], Q: number[] = [], K: number[] = [], I: number[] = [];
    items.forEach((it, n) => { const [hx, hz] = [it.s[0] / 2, it.s[1] / 2];
      for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { P.push(it.p[0] + a * hx, 0, it.p[1] + b * hz); Q.push(a * hx, b * hz, hx, hz); K.push(it.k ?? 1, it.slab ? 1 : 0); }
      I.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('patchUv', new THREE.Float32BufferAttribute(Q, 4)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeBoundingSphere(); return g; }, [key]);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => { rt.dispose(); mat.dispose(); }, [rt, mat]);
  const draw = useMemo(() => { const cam = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), dir = new THREE.Vector3(), up = new THREE.Vector3();
    return (gl: THREE.WebGLRenderer, scene: THREE.Scene, main: THREE.Camera, mesh: THREE.Object3D) => {
      const m = main as THREE.PerspectiveCamera; if (scene.overrideMaterial || m.matrixWorld.elements[13] <= y) return;
      // the camera mirrored in the plane, looking at the mirrored target; the surface looks itself up in that camera's picture (mirrorVP)
      m.getWorldDirection(dir); up.set(0, 1, 0).transformDirection(m.matrixWorld);
      cam.position.setFromMatrixPosition(m.matrixWorld); cam.position.y = 2 * y - cam.position.y; cam.up.set(up.x, -up.y, up.z);
      cam.lookAt(cam.position.x + dir.x, cam.position.y - dir.y, cam.position.z + dir.z); cam.layers.mask = m.layers.mask; cam.near = m.near; cam.far = m.far; cam.updateMatrixWorld();
      cam.projectionMatrix.copy(m.projectionMatrix); (mat.uniforms.mirrorVP.value as THREE.Matrix4).multiplyMatrices(m.projectionMatrix, cam.matrixWorldInverse);
      // oblique near plane: nothing below the floor gets into the reflection
      plane.set(up.set(0, 1, 0), -y).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const old = gl.getRenderTarget(), auto = gl.shadowMap.autoUpdate, ac = gl.autoClear; mesh.visible = false; gl.shadowMap.autoUpdate = false; gl.autoClear = true;
      gl.setRenderTarget(rt); gl.render(scene, cam); gl.setRenderTarget(old); gl.shadowMap.autoUpdate = auto; gl.autoClear = ac; mesh.visible = true; }; }, [rt, mat, y]);
  if (!items.length) return null;
  return <mesh geometry={geo} material={mat} position={[0, y, 0]} renderOrder={2} layers={NOINK} onBeforeRender={function (this: THREE.Object3D, gl: any, sc: any, cm: any) { draw(gl, sc, cm, this ?? sc.getObjectByName('labMirror')); }} name="labMirror" />;
};
