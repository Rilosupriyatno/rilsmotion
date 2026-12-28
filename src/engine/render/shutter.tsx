// MOTION BLUR in ONE WebGL context: the N shutter pictures of a frame are drawn one after another into the same canvas and averaged
// on the GPU. (N canvases, averaged with CSS opacity, held N x shadow maps, composer and post-fx targets: context lost on a small GPU.)
//   <Scene> owns the picture index i. Remotion's frame renderer draws picture 0; <Shutter> adds what the canvas shows to the sum and
//   asks for the next picture; after React committed it, it draws again, ... The last one leaves the average on the canvas.
// The sum holds the finished 8-bit pictures (after tone curve, grade and grain) at equal weights.
// (The stacked canvases let the layers below through where the canvas alpha is < 1, along the ink lines: a slightly light edge, gone here.)
import React, {useEffect, useMemo, useRef} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {continueRender, delayRender} from 'remotion';
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FRAG = 'varying vec2 vUv; uniform highp sampler2D tSrc; uniform float k; void main() { gl_FragColor = textureLod(tSrc, vUv, 0.0) * k; }';

/** GPU memory (8-bit copy + half-float sum) is allocated on the first blurred frame and kept: nothing is allocated per frame */
class Accumulator {
  private pic: THREE.FramebufferTexture | null = null; private sum: THREE.WebGLRenderTarget | null = null;
  private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private size = new THREE.Vector2(); private cc = new THREE.Color();
  private mat = new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, uniforms: {tSrc: {value: null}, k: {value: 1}}, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor});
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
  constructor() { this.quad.frustumCulled = false; this.scene.add(this.quad); }
  /** clear `to`, or add to it */
  private draw(r: THREE.WebGLRenderer, src: THREE.Texture, to: THREE.WebGLRenderTarget | null, k: number, clear: boolean) {
    const auto = r.autoClear, al = r.getClearAlpha(); r.getClearColor(this.cc); r.autoClear = false;
    r.setRenderTarget(to); if (clear) { r.setClearColor(0x000000, 0); r.clear(true, false, false); r.setClearColor(this.cc, al); }
    this.mat.uniforms.tSrc.value = src; this.mat.uniforms.k.value = k; r.render(this.scene, this.cam);
    r.setRenderTarget(null); r.autoClear = auto;
  }
  /** add the picture on the canvas to the sum (i = 0 starts a new sum). Call in the same task that drew it */
  add(r: THREE.WebGLRenderer, i: number, n: number) {
    const {x: w, y: h} = r.getDrawingBufferSize(this.size);
    if (this.sum?.width !== w || this.sum.height !== h) { this.free();
      this.pic = new THREE.FramebufferTexture(w, h);
      this.sum = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false}); }
    r.setRenderTarget(null); r.copyFramebufferToTexture(this.pic!);
    this.draw(r, this.pic!, this.sum, 1 / n, i === 0);
  }
  /** put the average of the first `count` of n pictures on the canvas */
  show(r: THREE.WebGLRenderer, count: number, n: number) { if (this.sum) this.draw(r, this.sum.texture, null, n / count, true); }
  private free() { this.pic?.dispose(); this.sum?.dispose(); this.pic = this.sum = null; }
  dispose() { this.free(); this.mat.dispose(); this.quad.geometry.dispose(); }
}

/** last child of the canvas. i = the shutter picture mounted now, n = how many (1 = a slow frame: the canvas is left alone),
 *  visit = changes with every new frame, next = mount picture i + 1 */
export const Shutter: React.FC<{i: number; n: number; visit: number; next: () => void}> = ({i, n, visit, next}) => {
  const gl = useThree((s) => s.gl), advance = useThree((s) => s.advance), acc = useMemo(() => new Accumulator(), []);
  const hold = useRef<number | null>(null), added = useRef('');
  const release = () => { if (hold.current !== null) { continueRender(hold.current); hold.current = null; } };
  useFrame(() => {
    if (n < 2) { release(); return; }
    // picture 0 may be drawn twice (canvas created, then the frame renderer): the last one counts. Studio redraws all the time: later ones count once
    const key = `${visit}:${i}`;
    if (i === 0 || added.current !== key) { added.current = key; acc.add(gl, i, n);
      if (i < n - 1) { hold.current ??= delayRender('motion blur: shutter pictures'); next(); } }
    acc.show(gl, i + 1, n);
    if (i === n - 1) release();
  }, 5);   // after the composer (1), before the GL meter (9)
  useEffect(() => { if (i > 0) advance(performance.now()); }, [visit, i, advance]);
  useEffect(() => () => { release(); acc.dispose(); }, [acc]);
  return null;
};
