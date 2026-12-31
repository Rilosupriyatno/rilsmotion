// The renderer: one act (@story) -> picture + captions. Cast = @cast, look = @style.
import '@fontsource/archivo-black/400.css';
import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig, Audio, staticFile, delayRender, continueRender, getInputProps} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import {Shutter} from './shutter';
import {EffectComposer} from '@react-three/postprocessing';
import {BlendFunction, BloomEffect, Effect, ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import * as THREE from 'three';
import {InkPass, GradeEffect, GradeParams, LensBlur} from '../look/ink';
import {LOOK_LIGHT, LOOK_FOG, LOOK_CHAR_TINT, LOOK_HALO, LOOK_GRADE, LOOK_BLACK, LOOK_BLOOM, LOOK_NOISE, LOOK_DOF, LOOK_BG, LOOK_PREM, LOOK_COLOUR, todAt, X, XV} from '../look/look';
import {AOPass, PREM, ColourEffect} from '../look/premium';
import {TOTAL, shotAt, type V3, warp} from '../core/clock';
import {type Mover, stage, velocities} from '../core/staging';
import {camAt, applyCam, flashAt, storyF, storySpeed, Cam} from '../camera/camera';
import {Character, setCharTint} from '../chars/rig';
import {setFaceLight, sunOffset} from '../chars/faceLight';   // engine v2: face light (no-op in the lite tier)
import {WORDS, CAPS} from '@story/timeline';
import * as TIMELINE from '@story/timeline';
import {INTERIOR} from '@story/look';
import {AUDIO, SetBefore, SetAfter, useSetData} from '@story/set';
import * as STORY_SET from '@story/set';
import {Hud} from './hud';
import {PopCaption, Pills, type ShortsUIConf} from './shortsui';
/** opt-in Shorts overlay (an act exports SHORTS_UI from its set.tsx); undefined = the classic caption, nothing else changes */
const SUI = (STORY_SET as {SHORTS_UI?: ShortsUIConf}).SHORTS_UI;
/** SCENE mode: who says which words (timeline.py) */
const SPEAK = (TIMELINE as {SPEAK?: [string, number, number][]}).SPEAK;
/** LIVE LOOK. All opt-in per act via its set.tsx:
 *  GROUND_AT(x, z) = height of the walkable surface (rug, stage) so contact shadows sit on it, not under it;
 *  DOF_MIN = minimum background blur (camera cInf) in every shot; MOTION_BLUR = sub-frame accumulation on fast frames. */
const SX = STORY_SET as {GROUND_AT?: (x: number, z: number) => number; DOF_MIN?: number; MOTION_BLUR?: {samples?: number; speed?: number; shutter?: number}};
/** MOTION LAB (engine/lab/motion): ON by default. An act may export its own MOTION_LAB, or `false` = the plain rig; --props='{"motionlab":false}' = off for one render */
type MotionLab = {Character: typeof Character; fast: (people: any[]) => boolean; shutter?: (people: any[], shutter: number, speed: number) => number};
const ML = (STORY_SET as {MOTION_LAB?: MotionLab | false}).MOTION_LAB;
const LAB: MotionLab | undefined = ML === false || !labOn() ? undefined : ML ?? motionLab(), Person = LAB?.Character ?? Character;
/** LOOK LAB (engine/lab/look): ON by default with the config in src/style/style.ts. An act may export its own LOOK_LAB, or `false`; --props='{"looklab":false}' = off for one render */
const LL = (STORY_SET as {LOOK_LAB?: LookLabConf | false}).LOOK_LAB;
const LK = resolveLookLab(LL === false ? undefined : LL ?? LOOK_LAB_DEFAULT);
/** contact darkness (ambient occlusion) of this act, over PREMIUM.ao of the style file: `export const AO = {strength: 0.5, radius: 0.16}` in its set.tsx, or a function of the story frame
 *  (one shot against a wall). Left out = the style's values (engine/lab/look/README.md) */
type Ao = {strength?: number; radius?: number};
const AO = (STORY_SET as {AO?: Ao | ((f: number) => Ao)}).AO, aoAt = (f: number): Ao => ({...LOOK_PREM.ao, ...(typeof AO === 'function' ? AO(f) : AO)});
/** EFFECT LAB (engine/lab/effect): only for an act whose stage.ts exports EFFECTS; --props='{"effectlab":false}' = off for one render */
const EF = effectOn() && (STORY_STAGE as {EFFECTS?: Cue[]}).EFFECTS ? actCues() : undefined;
const groundAt = (x: number, z: number) => SX.GROUND_AT ? SX.GROUND_AT(x, z) : 0;
import {FORMAT} from '@story/format';
import {LookLab, labPostDispose, labPostFrame, labPostInit, labTone, resolveLookLab, type LookLabConf} from '../lab/look';
import {motionLab} from '../lab/motion/LabCharacter';
import {labOn} from '../lab/motion/flag';
import {rampShutter} from '../lab/camera/shutter';
import {EffectLabPass} from '../lab/effect/pass';
import {effectOn} from '../lab/effect/flag';
import {actCues} from '../lab/effect/strike';
import type {Cue} from '../lab/effect/cues';
import * as STORY_STAGE from '@story/stage';
import {glMeter, glMeterLog} from './glmeter';
import {LOOK_LAB as LOOK_LAB_DEFAULT} from '@style/style';
import {MOOD as moodAt} from '@story/look';
export {TOTAL};
const plane = new THREE.PlaneGeometry(1, 1);

// <CAM>  camera v3 lives in ./camera.ts (subject-driven framing solver, real-time clock, shot list in SHOTLIST.md)
const Rig: React.FC<{c: Cam}> = ({c}) => {
  const {camera} = useThree(); applyCam(camera as THREE.PerspectiveCamera, c);
  return null;
};
// </CAM>

// ---------- mood: 0 = warm store, 1 = blue night (day 3 + dust) ----------

// ---------- lights ----------
const col = (h: string) => new THREE.Color(h);
const mix = (a: string, b: string, k: number) => col(a).lerp(col(b), k);
const glowTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const shaftTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,255,255,0.9)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
// lamp glows + light shafts were tuned for the grocery interior; a video's set.tsx may export FX_LAMPS (V3[]) / FX_SHAFTS (boolean) to override
// FX_LAMPS may also be a function of the staging frame, for acts that change location (e.g. an interior then a street)
const LAMPS_RAW: V3[] | ((f: number) => V3[]) = (STORY_SET as any).FX_LAMPS ?? [[0, 2.95, -10], [0, 2.95, -6], [0, 2.95, -2], [0, 2.95, 1.5]];
const lampsAt = (f: number): V3[] => (typeof LAMPS_RAW === 'function' ? LAMPS_RAW(f) : LAMPS_RAW);
const SHAFTS: boolean = (STORY_SET as any).FX_SHAFTS ?? true;

const Lights: React.FC<{f: number; extra: string[]; at: THREE.Vector3}> = ({f, extra, at}) => {
  const k = moodAt(f), spotT = useMemo(() => new THREE.Object3D(), []), keyT = useMemo(() => new THREE.Object3D(), []), poolT = useMemo(() => new THREE.Object3D(), []);
  const sh = shotAt(f), wk = !!INTERIOR && INTERIOR.shots.includes(sh.name), ox = wk ? INTERIOR.centre[0] : Math.max(-40, Math.min(40, at.x)), oz = wk ? INTERIOR.centre[1] : Math.max(2, Math.min(16, at.z));
  const sw = extra.includes('sunsweep') ? (sh.t - 0.5) * 2 : 0;   // time-lapse: the sun swings across the street
  const P = LOOK_PREM, IN = wk ? P.interior : null;   // PREMIUM: the workshop is an interior lit by its practical lamp
  keyT.position.set(ox, 0, oz); poolT.position.set(...(IN ? INTERIOR.pool : [2.6, 0, 2.7]) as V3);
  const L0 = LOOK_LIGHT[todAt(f)];   // LOOK rig
  const L = {...L0, hemiI: L0.hemiI * XV('fill', 1), ambI: L0.ambI * XV('fill', 1), sunI: L0.sunI * XV('sun', 1)};   // XV: A/B overrides only
  { const ev = XV('ev', 1); L.sunI *= ev; L.hemiI *= ev; L.ambI *= ev; L.rimI *= ev; L.bounceI *= ev; }
  if (IN) { L.sunI *= IN.sun; L.hemiI *= IN.sky; L.ambI *= IN.amb; L.rimI *= IN.rim; }
  // PREMIUM shadows: the light sits P.shadow.dist m away along the sun direction and its shadow camera covers +-extent m, so
  // off-screen buildings / awnings / cars throw their shadows into the frame (v4: dist 0 = 13 m, +-11 m)
  const SH = P.shadow.extent, SM = P.shadow.mapSize;
  const sunD = sunOffset(L.sunOff, sw); PREM.premSunDir.value.copy(sunD).normalize();
  const sd = PREM.premSunDir.value, sunP: V3 = P.shadow.dist > 0 ? [ox + sd.x * P.shadow.dist, sd.y * P.shadow.dist, oz + sd.z * P.shadow.dist] : [ox + sunD.x, sunD.y, oz + sunD.z];
  const sun = mix(L.sun, '#6d86e8', k), amb = mix(L.amb, '#4a62c8', k);
  const spot = extra.includes('spot') || extra.includes('spot2');
  spotT.position.set(...(extra.includes('spot2') ? [1.2, 0, 1.2] as V3 : [0, 0, 1.2] as V3));
  return (<>
    <primitive object={spotT} /><primitive object={keyT} /><primitive object={poolT} />
    <ambientLight intensity={L.ambI + 0.3 * k} color={amb} />
    {/* sky = warm, floor bounce = teal tile / blue at night */}
    <hemisphereLight args={[mix(L.skyFill, '#4a62c0', k), mix(L.groundFill, '#141c40', k), L.hemiI + 0.1 * k]} />
    {/* key: high warm sun (open roof, so the facade only shades the front strip) */}
    <directionalLight position={sunP} target={keyT} intensity={L.sunI - 1.8 * k} color={sun} castShadow shadow-mapSize={[SM, SM]}
      shadow-camera-left={-SH} shadow-camera-right={SH} shadow-camera-top={SH} shadow-camera-bottom={-SH} shadow-camera-near={1} shadow-camera-far={P.shadow.far} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={L.shadowRadius} />
    {/* rim / back light: cool in the day, ice-blue at night */}
    <directionalLight position={[ox - 4, 4, oz - 9]} intensity={L.rimI + 0.35 * k} color={mix(L.rim, '#7fa0ff', k)} />
    {/* warm bounce from the floor side facing the camera */}
    <directionalLight position={[0, -2, 6]} intensity={L.bounceI * (1 - k)} color={L.bounce} />
    {spot && <spotLight position={[0.3, 3.4, 1.6]} target={spotT} angle={0.38} penumbra={0.9} intensity={70} color={'#fff0d4'} castShadow shadow-bias={-0.0004} />}
    {/* practical lamp pool for the blue evening */}
    {k > 0.02 && <spotLight position={[2.6, 3.0, 2.3]} target={poolT} angle={0.62} penumbra={1} decay={1.6} distance={9} intensity={22 * k} color={'#ffb35e'} />}
    {k > 0.02 && <pointLight position={[2.6, 2.6, 4.6]} intensity={4 * k} distance={7} color={'#7f9cff'} />}
    {k < 0.98 && <pointLight position={[0, 2.8, 1.5]} intensity={5 * (1 - k)} distance={9} color={'#ffcf8a'} />}
    {wk && !IN && <pointLight position={INTERIOR.warm} intensity={14} distance={9} decay={1.4} color={'#ffd9a0'} />}
    {IN && <spotLight position={INTERIOR.lamp} target={poolT} angle={0.95} penumbra={0.85} intensity={IN.lamp} distance={8} decay={1.5} color={'#ffcf8a'} castShadow shadow-bias={-0.0004} shadow-radius={4} />}
    {IN && <pointLight position={INTERIOR.lampPt} intensity={4} distance={5} decay={1.6} color={'#ffcf8a'} />}
    {/* COLOUR v2: cool daylight from the street side of the workshop (complementary to the warm lamp pool) */}
    {IN && IN.cool > 0 && <pointLight position={INTERIOR.cool} intensity={IN.cool} distance={8} decay={1.4} color={'#8eaaf0'} />}
  </>);
};

// ---------- fx: contact shadows, character halos, lamp glows, light shafts ----------
const addMat = (c: string, o: number, map: THREE.Texture) => new THREE.MeshBasicMaterial({color: c, map, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
const FX: React.FC<{f: number; people: {p: V3; lift?: string; float?: unknown}[]; carts: {p: V3}[]; cam: THREE.Vector3}> = ({f, people, carts, cam}) => {
  const k = moodAt(f);
  const mats = useMemo(() => ({
    contact: new THREE.MeshBasicMaterial({color: '#0a0818', map: glowTex, transparent: true, opacity: 0.6, depthWrite: false, fog: false}),
    halo: addMat('#ffffff', 0.2, glowTex), lamp: addMat('#ffffff', 0.8, glowTex), shaft: addMat('#ffffff', 0.1, shaftTex),
  }), []);
  const H = LOOK_HALO[todAt(f)]; mats.halo.color.set(mix(H.color, '#7f9cff', k)); mats.halo.opacity = H.opacity + 0.1 * k;   // LOOK
  mats.lamp.color.set(mix('#ffd490', '#ffb060', k)); mats.lamp.opacity = 0.5 + 0.2 * k;
  mats.shaft.color.set(mix('#ffe0a8', '#6f8cff', k)); mats.shaft.opacity = 0.11 * (1 - k);
  mats.contact.opacity = 0.55 + 0.1 * k;
  const ry = (p: V3) => Math.atan2(cam.x - p[0], cam.z - p[2]);
  return (<>
    {carts.map((c, i) => <mesh key={'c' + i} geometry={plane} material={mats.contact} rotation={[-Math.PI / 2, 0, 0]} position={[c.p[0], 0.008, c.p[2]]} scale={[1.0, 0.7, 1]} renderOrder={1} />)}
    {people.map((p, i) => (p as {lab?: {hide?: boolean}}).lab?.hide ? null : <group key={'p' + i}>
      {(() => {   // on the surface under the feet (a person standing on a prop keeps it at the feet); in the air it shrinks with height
        const g = groundAt(p.p[0], p.p[2]), surf = p.lift === 'air' ? g : Math.max(g, p.p[1]), sh = 1 / (1 + Math.max(0, p.p[1] - surf) * 1.2);
        return <mesh geometry={plane} material={mats.contact} rotation={[-Math.PI / 2, 0, 0]} position={[p.p[0], surf + 0.009, p.p[2]]} scale={[0.95 * sh, 0.55 * sh, 1]} renderOrder={1} />;
      })()}
      <mesh geometry={plane} material={mats.halo} rotation={[0, ry(p.p), 0]} position={[p.p[0] - Math.sin(ry(p.p)) * 0.12, 0.95 + (p.float || (p as {extra?: unknown}).extra ? p.p[1] : 0), p.p[2] - Math.cos(ry(p.p)) * 0.12]} scale={[1.7, 2.3, 1]} renderOrder={-1} />
    </group>)}
    {lampsAt(f).map((l, i) => <mesh key={'l' + i} geometry={plane} material={mats.lamp} position={[l[0], l[1] - 0.12, l[2] + 0.2]} rotation={[0, ry(l), 0]} scale={1.3} />)}
    {SHAFTS && [[-0.9, -3], [0.7, -7], [0.2, 0]].map(([x, z], i) => <mesh key={'s' + i} geometry={plane} material={mats.shaft} position={[x, 1.8, z]} rotation={[0, 0.5, 0.28]} scale={[0.9, 4, 1]} />)}
  </>);
};

// ---------- post ----------
const GRADE_DAY: GradeParams = {ky: [0.02, 0.11, 0.25, 0.52, 0.8, 0.94, 1], sat: [1.05, 1.16, 1.0], tintS: [0.022, -0.012], tintM: [0.0, 0.006], tintH: [-0.012, 0.014], vig: [0.3, 0.42]};
const GRADE_NIGHT: GradeParams = {ky: [0.02, 0.1, 0.25, 0.5, 0.78, 0.93, 1], sat: [1.1, 1.0, 0.85], tintS: [0.05, -0.02], tintM: [0.045, -0.02], tintH: [0.015, 0.0], vig: [0.42, 0.36]};
const GRADE = GRADE_DAY;
// DOF (v3): LensBlur from src/v3 after the ink pass; focus = view distance to the current camera subject, blur at
// infinity by shot size (CU 28 px .. WS 7 px @1080), so subjects are sharp and background signs go soft.
const _sv = new THREE.Vector3();
/** film grain = postprocessing's NoiseEffect (premultiplied), seeded by the frame: its own clock is wall time, so no two renders matched */
class GrainEffect extends Effect {
  constructor() {
    super('GrainEffect', 'uniform float seed; void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(min(inputColor.rgb * vec3(rand(uv * (1.0 + seed))), vec3(1.0)), inputColor.a); }',
      {blendFunction: BlendFunction.OVERLAY, uniforms: new Map([['seed', new THREE.Uniform(0)]])});
  }
  set rt(t: number) { this.uniforms.get('seed')!.value = t % 60; }
}
/** GL METER (debug, render/glmeter.ts): --props='{"glmeter":true}'. First child of the canvas, so it sees every allocation */
//   --props='{"glmeter":"remount"}' also mounts a fresh Post (all passes) every frame: a leak test for what dispose() frees
const GLMV = typeof window !== 'undefined' ? (getInputProps() as {glmeter?: boolean | 'remount'}).glmeter : undefined, GLM = GLMV === true || GLMV === 'remount', GLM_REMOUNT = GLMV === 'remount';
const GlMeter: React.FC<{f: number}> = ({f}) => { const gl = useThree((s) => s.gl); glMeter(gl); useFrame(() => glMeterLog(gl, f), 9); return null; };
/** three gives every shadow map an RGBA8 colour plane next to the depth texture that is really read (64 MB at 4096²): one 8-bit channel is enough */
const LeanShadows: React.FC = () => { const scene = useThree((s) => s.scene);
  useLayoutEffect(() => { scene.traverse((o) => { const l = o as THREE.DirectionalLight, sh = l.shadow;
    if (!(l.isDirectionalLight || (o as THREE.SpotLight).isSpotLight) || !l.castShadow || sh.map) return;
    const {x: w, y: h} = sh.mapSize, d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;   // = WebGLShadowMap, PCF
    sh.map = new THREE.WebGLRenderTarget(w, h, {format: THREE.RedFormat, depthTexture: d}); sh.camera.updateProjectionMatrix(); }); });   // three applies shadow-camera-left/right/.. only when it makes the map itself
  return null; };
const Post: React.FC<{k: number; focus: number; cInf: number; tod: ReturnType<typeof todAt>; anchor: THREE.Vector3; rt: number; f: number}> = ({k, focus, cInf, tod, anchor, rt, f}) => {
  const {camera, scene} = useThree();
  const fx = useMemo(() => {
    const b = new BloomEffect({blendFunction: BlendFunction.ADD, intensity: LOOK_BLOOM.intensity, luminanceThreshold: LOOK_BLOOM.threshold, luminanceSmoothing: LOOK_BLOOM.smoothing, mipmapBlur: true, levels: 6, radius: LOOK_BLOOM.radius});   // LOOK
    const g = new GradeEffect(LOOK_GRADE.day, 1); g.black = LOOK_BLACK;
    const n = new GrainEffect(); n.blendMode.opacity.value = LOOK_NOISE;
    const tm = X('agx') ? ToneMappingMode.AGX : X('aces') ? ToneMappingMode.ACES_FILMIC : X('reinhard') ? ToneMappingMode.REINHARD2 : ToneMappingMode.NEUTRAL;
    const A = LOOK_PREM.ao, ao = new AOPass(camera as THREE.PerspectiveCamera, {radius: XV('aor', A.radius), strength: XV('ao', A.strength), bias: 0.004, color: A.color, scale: A.scale, gain: XV('aog', A.gain)});
    const cv = LOOK_COLOUR ? new ColourEffect(LOOK_COLOUR.day) : null;   // COLOUR v2 hue-aware vibrance (null = v5)
    return {ao, ink: new InkPass(scene, camera as THREE.PerspectiveCamera), bloom: b, tone: (LK && labTone(LK)) ?? new ToneMappingEffect({mode: tm}), grade: g, noise: n, lens: new LensBlur({maxCoC: 18, nearScale: 1.1}), cv, lab: LK ? labPostInit(LK, camera as THREE.PerspectiveCamera) : null, magic: EF?.length ? new EffectLabPass(camera as THREE.PerspectiveCamera, EF) : null};
  }, [camera, scene]);
  fx.noise.rt = rt;
  fx.lens.focus = Math.max(0.3, focus); fx.lens.cInf = cInf * LOOK_DOF.cInfScale; fx.lens.farDim = 0.08;
  { const G = LOOK_GRADE[tod]; fx.grade.set({...G, sat: [G.sat[0], G.sat[1], XV('hsat', G.sat[2])]}, GRADE_NIGHT, k); } fx.bloom.intensity = LOOK_BLOOM.intensity + 0.25 * k;   // LOOK
  // PREMIUM experiments (values move to look.ts once chosen)
  const P = LOOK_PREM;
  PREM.premCookie.value.x = XV('cookie', P.cookie.strength); PREM.premCookie.value.y = XV('ck', P.cookie.tile); PREM.premMacro.value.x = XV('macro', P.macro); PREM.premMacro.value.w = XV('macroh', P.macroGround); PREM.premGround.value.x = XV('ground', P.ground);
  if (AO) { const a = aoAt(f); fx.ao.enabledAO = XV('ao', a.strength!) > 0; fx.ao.set({strength: XV('ao', a.strength!), radius: XV('aor', a.radius!)}); } else fx.ao.enabledAO = XV('ao', P.ao.strength) > 0; fx.ao.debug = XV('aodbg', 0);
  { camera.updateMatrixWorld(); _sv.copy(anchor).project(camera); }   // subject light pool follows the camera subject on screen
  fx.ao.set({subj: new THREE.Vector2(_sv.x * 0.5 + 0.5, _sv.y * 0.5 + 0.5), pool: [XV('pool', P.pool.gain), XV('edge', P.pool.edge), XV('poolr', P.pool.radius)], fg: [XV('fg', 0), 0.35, 0.85], focus});
  fx.bloom.luminanceMaterial.threshold = XV('bt', LOOK_BLOOM.threshold); fx.bloom.intensity *= XV('bi', 1);
  fx.ink.set(P.ink);
  if (fx.cv && LOOK_COLOUR) fx.cv.set(LOOK_COLOUR[tod]);
  if (LK && fx.lab) labPostFrame(LK, fx, tod);
  fx.magic?.set(f);
  if (X('nograde')) fx.grade.amount = 0; if (X('nolens')) fx.lens.cInf = 0; if (X('nonoise')) fx.noise.blendMode.opacity.value = 0; if (X('nobloom')) fx.bloom.intensity = 0;
  // unmount frees the GPU: @react-three/postprocessing never disposes its composer, and R3F's dispose={null} on a primitive
  // nulls the object's dispose(), so every pass here would leak (~440 MB per remount at 1080x1920)
  const comp = useRef<any>(null);
  // the world is only ever drawn into the composer's input buffer (RenderPass); the output buffer gets full-screen quads without a depth test, so
  // it needs no depth planes (~41 MB at 1080x1920, same pixels). Runs before the first draw: nothing was allocated yet.
  // Its MSAA stays: without it (-66 MB) a stray pixel moves by 1/255 in one frame out of four
  useLayoutEffect(() => { const o = comp.current?.outputBuffer as THREE.WebGLRenderTarget | undefined; if (!o) return; o.depthTexture?.dispose(); o.depthTexture = null; o.depthBuffer = false; o.dispose(); }, [fx]);
  useEffect(() => { const c = comp.current; return () => { for (const o of [fx.ao, fx.ink, fx.bloom, fx.tone, fx.grade, fx.noise, fx.lens, fx.cv, fx.magic, c] as any[]) o?.dispose(); labPostDispose(fx.lab); }; }, [fx]);   // ref is null by cleanup time
  return useMemo(() => (
    <EffectComposer ref={comp} multisampling={4}>
      <primitive object={fx.ao} />{fx.lab?.ao && <primitive object={fx.lab.ao} />}<primitive object={fx.bloom} />{!X('noink') && <primitive object={fx.ink} />}
      <primitive object={fx.lens.pre} /><primitive object={fx.lens.main} />{fx.magic && <primitive object={fx.magic} />}
      {!X('notone') && <primitive object={fx.tone} />}{fx.cv && !X('nocolour') && <primitive object={fx.cv} />}<primitive object={fx.grade} /><primitive object={fx.noise} />
    </EffectComposer>), [fx]);
};

// ---------- captions (matched to reference: 1-3 words, lowercase, white heavy + black outline, ~74px@1080 ascender 54px, centre 70 % height, hard swap) ----------
const Caption: React.FC<{f: number; width: number; height: number}> = ({f, width, height}) => {
  const t = f / 30; let ci = -1;
  for (let i = 0; i < CAPS.length; i++) if (WORDS[CAPS[i][0]][1] <= t) ci = i;
  if (ci < 0) return null;
  const [a, b] = CAPS[ci], end = WORDS[b][2] + 0.6, next = CAPS[ci + 1] ? WORDS[CAPS[ci + 1][0]][1] : 1e9;
  if (t > Math.min(end, next)) return null;
  const txt = WORDS.slice(a, b + 1).map((w) => w[0]).join(' ').replace(/["\u201d\u201c]/g, '').toLowerCase();
  const k = Math.min(width, height) / 1080;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.703, transform: 'translateY(-50%)', textAlign: 'center',
      fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: 74 * k, lineHeight: 1.1, color: '#fff', letterSpacing: 0.5 * k,
      WebkitTextStroke: `${11 * k}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${4 * k}px 0 rgba(0,0,0,.5)`, padding: `0 ${50 * k}px`}}>{txt}</div>
  );
};

// ---------- main ----------
const fontsReady = typeof document !== 'undefined' ? document.fonts.load('400 80px "Archivo Black"').then(() => document.fonts.ready) : Promise.resolve();
/** the composition every video renders (story = @story) */
export const Video: React.FC = () => {
  const f = useCurrentFrame(), {width, height} = useVideoConfig();
  const [ready, setReady] = useState(false);
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => { fontsReady.then(() => { setReady(true); continueRender(h); }); }, [h]);
  if (!ready) return null;
  return <Inner f={warp(f / 30) * 30} rt={f / 30} width={width} height={height} />;
};
/** a flyer (rig `float`, ) has no floor under his feet: hide the rig's own foot shadow (his contact shadow stays on GROUND_AT) */
const Flyer: React.FC<{children: React.ReactNode}> = ({children}) => { const g = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { g.current?.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.position.y === 0.006 && o.rotation.x === -Math.PI / 2) o.visible = false; }); });
  return <group ref={g}>{children}</group>; };
/** one 3D picture of the world at story frame f / real time rt (the camera solver runs on real time) */
const Scene: React.FC<{f: number; rt: number; width: number; height: number; velAt?: number; subs?: {f: number; rt: number}[]}> = ({f: f0, rt: rt0, width, height, velAt, subs}) => {
  // subs = the shutter pictures of a fast frame (render/shutter.tsx draws and averages them one by one in this canvas), i = the one mounted now
  const [at, setAt] = useState({visit: 0, i: 0}), seen = useRef({rt: rt0, visit: 1}), n = subs?.length ?? 1;
  if (seen.current.rt !== rt0) seen.current = {rt: rt0, visit: seen.current.visit + 1};
  const visit = seen.current.visit, i = n > 1 && at.visit === visit ? at.i : 0, {f, rt} = subs ? subs[i] : {f: f0, rt: rt0};
  // the whip blur is CSS on the canvas: over a shutter, the blur with the same variance as the average of the pictures' own blurs
  const bl = (subs ?? [{rt: rt0}]).map((s) => { const b = camAt(s.rt).blur; return b > 0.5 ? b : 0; }), blur = n > 1 ? Math.sqrt(bl.reduce((a, b) => a + b * b, 0) / n) : bl[0], grow = 1 + bl.reduce((a, b) => a + b, 0) / n * 0.004;
  // velAt: the shutter pictures share the centre frame's velocities, so a 2.5D rig keeps one facing across the shutter (no ghost faces)
  const d = useSetData(), st = stage(f), cc = camAt(rt), cam = cc.p, k = moodAt(f), vel = velocities(velAt ?? f, velAt === undefined ? st : stage(velAt));
  const tod = todAt(f), FG = LOOK_FOG[tod];   // LOOK
  setCharTint(new THREE.Color(LOOK_CHAR_TINT[tod]).lerp(new THREE.Color('#a3aedb'), k));
  { const sh = shotAt(f), sw = st.extra.includes('sunsweep') ? (sh.t - 0.5) * 2 : 0; setFaceLight(tod, k, sunOffset(LOOK_LIGHT[tod].sunOff, sw)); }   // engine v2
  const bg = new THREE.Color(LOOK_BG[tod]).lerp(new THREE.Color('#1a2350'), k), fogC = new THREE.Color(FG.color).lerp(new THREE.Color('#1a2350'), k);
  return (
      <div style={{position: 'absolute', inset: 0, filter: blur > 0 ? `blur(${blur}px)` : undefined, transform: blur > 0 ? `scale(${grow})` : undefined}}>
      <ThreeCanvas width={width} height={height} shadows="percentage" gl={{antialias: false}} camera={{fov: 38, near: 0.05, far: 450}}>
        {GLM && <GlMeter f={f} />}
        <color attach="background" args={[bg]} />
        {!X('nofog') && <fog attach="fog" args={[fogC, FG.near, FG.far]} />}
        <Rig c={cc} />
        <Lights f={f} extra={st.extra} at={cc.anchor} />
        <SetBefore d={d} f={f} st={st} cam={cam} vel={vel} tod={tod} />
        {st.people.map((p, i) => (!p.bg || Math.abs(p.p[0] - cam.x) < 32) && (p.float ? <Flyer key={i}><Person c={p} f={f} cam={cam} vel={vel[i]} /></Flyer> : <Person key={i} c={p} f={f} cam={cam} vel={vel[i]} />))}
        <SetAfter d={d} f={f} st={st} cam={cam} vel={vel} tod={tod} />
        <FX f={f} people={st.people} carts={st.carts} cam={cam} />
        {LK && <LookLab c={LK} f={f} tod={tod} k={k} width={width} height={height} />}
        <Post key={GLM_REMOUNT ? Math.round(f * 100) : 0} k={k} focus={cc.focus} cInf={Math.max(cc.cInf, SX.DOF_MIN ?? 0)} tod={tod} anchor={cc.anchor} rt={rt} f={velAt ?? f} />
        <LeanShadows />
        {velAt !== undefined && <Shutter i={i} n={n} visit={visit} next={() => setAt({visit, i: i + 1})} />}
      </ThreeCanvas>
      </div>
  );
};

/** MOTION BLUR (opt-in): how fast the fastest thing on screen moves this frame, in metres per frame (people, thrown floaters, camera) */
export const frameSpeed = (f: number, rt: number): number => {
  const st = stage(f), vel = velocities(f, st);
  let v = 0;
  vel.forEach((x) => { if (x) v = Math.max(v, x.length()); });
  const fl = st.floaters, f0 = stage(Math.max(0, f - 1));
  if (fl && f0.floaters && f0.floaters.length === fl.length) fl.forEach((x, i) => { if (x.tau !== f0.floaters![i].tau) v = Math.max(v, Math.hypot(x.v[0], x.v[2], x.v[1] - 9.8 * x.tau) / 30); });
  // the camera is NOT counted: camera moves get their own whip blur (camera.ts), and averaging a moving camera smeared whole frames
  return v;
};

/** speed of the fastest rim in metres per frame: movers, and the body roll of a flying person (`float.roll`). A spin on the spot counts.
 *  Both half frames must agree: a jump, a snap to a new pose or a cut is not a move and gives 0 */
export const rimSpeed = (f: number): number => {
  if (f < 0.5 || f >= TOTAL - 1 || shotAt(f - 0.5).name !== shotAt(f + 0.5).name) return 0;
  const at = (t: number) => { const s = stage(t); return new Map<string, Mover>([...(s.movers ?? []).map((m, i): [string, Mover] => [`#${i}`, m]),
    ...s.people.filter((q) => q.float?.roll !== undefined).map((q): [string, Mover] => [q.who, {p: q.p, rz: q.float!.roll! * q.float!.k, r: 1.1}])]); };
  const B = at(f); if (!B.size) return 0;
  const A = at(f - 0.5), C = at(f + 0.5), turn = (a = 0, b = 0) => Math.atan2(Math.sin(b - a), Math.cos(b - a));   // -2 pi -> 0 is no turn
  const half = (a: Mover, b: Mover) => Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]) + Math.hypot(turn(a.rx, b.rx), turn(a.ry, b.ry), turn(a.rz, b.rz)) * (b.r ?? 0.5);
  let v = 0;
  for (const [id, b] of B) { const a = A.get(id), c = C.get(id); if (!a || !c) return 0;
    const x = half(a, b), y = half(b, c); if (Math.max(x, y) > 0.05 + 3 * Math.min(x, y)) return 0; v = Math.max(v, x + y); }
  return v;
};
/** pictures and shutter for a rim that fast: the pictures stay GAP metres apart, or thin parts (arms, spokes) show as separate copies */
const GAP = 0.01, MAX_PICS = 12;
export const rimShutter = (v: number, n: number, sh: number): [number, number] => { const m = Math.max(n, Math.min(MAX_PICS, Math.ceil(v * sh / GAP) + 1)); return [m, Math.min(sh, GAP * (m - 1) / v)]; };

/** somebody appears, leaves or is re-placed (> 0.3 m) inside the shutter: a cut in the staging. The camera key changes at the exact word time,
 *  the staging on the next whole frame, so the key test alone let one frame average the old and the new picture */
export const stagePops = (f0: number, f1: number): boolean => { const A = stage(Math.max(0, f0)).people, B = stage(f1).people;
  return A.length !== B.length || A.some((p) => { const q = B.find((x) => x.who === p.who); return !q || Math.hypot(q.p[0] - p.p[0], q.p[1] - p.p[1], q.p[2] - p.p[2]) > 0.3; }); };

const Inner: React.FC<{f: number; rt: number; width: number; height: number}> = ({f: f0, rt, width, height}) => {
  // f0 = the voice clock (captions), f = the story frame shown: the same number, except inside a speed ramp (engine/lab/camera)
  const f = storyF(rt, f0), speed = storySpeed(rt);
  const st = stage(f), fl = flashAt(rt);
  const voice = (getInputProps() as any).voice !== false;
  const ip = getInputProps() as any, captions = ip.captions ?? FORMAT === '9x16';   // long-form: CC .srt instead of burned-in captions   // --props='{"captions":false}' for clean stills (thumbnails, channel art)
  // motion blur: N sub-frame pictures across the shutter, averaged at equal weights; only on fast frames. One canvas for all of them
  // (render/shutter.tsx) and one fixed tree for the whole render. A slow frame draws one picture; a fast one costs ~samples x.
  const MB = SX.MOTION_BLUR && ip.motionblur !== false ? SX.MOTION_BLUR : undefined, n = MB ? Math.max(2, MB.samples ?? 4) : 1;
  // never average across a cut or a camera jump
  const cutInShutter = (() => { if (!MB) return false; const h = (MB.shutter ?? 0.5) / 2, a = camAt(Math.max(0, rt - h / 30)), b = camAt(rt + h / 30);
    return a.key.replace('~', '') !== b.key.replace('~', '') && a.p.distanceTo(b.p) > 0.15 || shotAt(Math.max(0, f - h)).name !== shotAt(f + h).name || a.p.distanceTo(b.p) > 0.3 || speed !== 1 && a.blur + b.blur > 1 || stagePops(f - h, f + h); })();
  const rim = MB && !cutInShutter ? rimSpeed(f) * speed : 0, spin = rim > (MB?.speed ?? 0.05);
  const fast = !!MB && !cutInShutter && (spin || frameSpeed(f, rt) * speed > (MB.speed ?? 0.05) || !!LAB?.fast(st.people));
  const sh0 = LAB?.shutter && fast ? LAB.shutter(st.people, MB?.shutter ?? 0.5, frameSpeed(f, rt)) : MB?.shutter ?? 0.5;
  const sh1 = fast && speed !== 1 ? rampShutter(rt, speed, sh0, n) : sh0;   // inside a speed ramp only
  const [pics, sh] = spin ? rimShutter(rim, n, sh1) : [n, sh1];
  const subs = fast ? Array.from({length: pics}, (_, i) => { const o = (i / (pics - 1) - 0.5) * sh; return {f: Math.max(0, f + o * speed), rt: Math.max(0, rt + o / 30)}; }) : undefined;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {voice && AUDIO.voice && <Audio src={staticFile(AUDIO.voice)} />}
      {AUDIO.bed && <Audio src={staticFile(AUDIO.bed)} />}
      <Scene f={f} rt={rt} width={width} height={height} velAt={MB ? f : undefined} subs={subs} />
      {fl > 0 && <AbsoluteFill style={{backgroundColor: '#fff', opacity: fl}} />}
      {st.hud && <Hud h={st.hud} f={f} width={width} height={height} />}
      {SUI && st.ui && <Pills ui={st.ui} width={width} height={height} />}
      {captions && (SUI ? <PopCaption f={f0} width={width} height={height} words={WORDS} caps={CAPS} conf={SUI} speak={SPEAK} /> : <Caption f={f0} width={width} height={height} />)}
    </AbsoluteFill>
  );
};

