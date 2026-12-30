// ENGINE kit layer2d: flat 2D cut-outs ("paper theatre" cards) placed inside the 3D world.
// Why: a full 3D set is expensive to model, and few objects makes a scene look empty. A painted card costs one draw
// function and gives a lot of detail: skylines, hills, crowds, clutter, trees, banners. The rule of thumb:
//   foreground + everything characters touch  -> 3D (they cast shadows, the camera can move around them)
//   midground / background dressing          -> 2D cards (Card, or Ring for a curved panorama behind everything)
// Cards use the same toon material as the 3D set, so the scene's light, MOOD (eclipse/night) and fog darken them too, and the camera's depth of
// field blurs the far ones. The ink pass skips them: their outlines are painted. How they are tied into the 3D world (shadows, ink, air, ground): blend.tsx
//
//   <Card p={[x, 0, z]} h={3} draw={paint2d.cypress()} />                 painted in code (see paint2d.ts)
//   <Card p={[x, 0, z]} h={3} img="art/house.png" />                       a PNG with alpha in public/ (hand-made art)
//   <Ring c={[0, 0, 0]} r={60} h={14} a0={-1} a1={1} draw={paint2d.skyline({...})} />   curved backdrop, faces the centre
import React, {useMemo, useRef, useState} from 'react';
import * as THREE from 'three';
import {staticFile, delayRender, continueRender} from 'remotion';
import {lookToon} from '../../look/look';
import {bubble} from './paint2d';
import {BLEND, Contact, patchPainted, readBackground} from './blend';
import type {V3} from '../../core/clock';

/** a painter: draws into a canvas of size w x h (transparent background); px = canvas size */
export type Painter = {id: string; px: [number, number]; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void};

const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);   // origin at the bottom centre: p = where it stands
const cache = new Map<string, THREE.Texture>();
function paintTex(pt: Painter, repeatX = 1) {
  const key = `${pt.id}@${pt.px.join('x')}`;
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement('canvas'); c.width = pt.px[0]; c.height = pt.px[1];
    pt.draw(c.getContext('2d')!, c.width, c.height);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    cache.set(key, t);
  }
  if (repeatX !== 1) { const r = t.clone(); r.wrapS = THREE.RepeatWrapping; r.repeat.set(repeatX, 1); r.needsUpdate = true; return r; }
  return t;
}
function useImgTex(src?: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(() => (src ? cache.get('img:' + src) ?? null : null));
  React.useEffect(() => {
    if (!src || tex) return;
    const h = delayRender('layer2d ' + src);
    new THREE.TextureLoader().load(staticFile(src), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; cache.set('img:' + src, t); setTex(t); continueRender(h); },
      undefined, () => { console.error('layer2d: cannot load ' + src); continueRender(h); });
  }, [src]);
  return tex;
}
const matCache = new Map<string, THREE.Material>();
const matOf = (t: THREE.Texture, unlit = false) => {
  const key = t.uuid + (unlit ? ':u' : '');
  let m = matCache.get(key);
  if (!m) {
    m = unlit ? new THREE.MeshBasicMaterial({map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, fog: false})
      : lookToon({map: t, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide});
    if (BLEND && !unlit) patchPainted(m);
    matCache.set(key, m);
  }
  return m;
};
/** billboard: turn the mesh to the camera around the vertical axis. Runs right before the mesh is drawn (three computes the
 *  model-view matrix after onBeforeRender), so it is exact for every frame and for every pass that draws with this camera. */
const _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const faceCam = (o: THREE.Object3D, cam: THREE.Camera) => {
  o.getWorldPosition(_w);
  const parentYaw = o.parent ? _e.setFromQuaternion(o.parent.getWorldQuaternion(_q), 'YXZ').y : 0;
  o.rotation.y = Math.atan2(cam.position.x - _w.x, cam.position.z - _w.z) - parentYaw;
  o.updateMatrix(); if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix);
};

export type CardP = {
  p: V3; h: number;              // where it stands (bottom centre) and its height in metres; width follows the art's aspect
  draw?: Painter; img?: string;  // one of the two: a painter (paint2d.ts) or a PNG in public/
  ry?: number;                   // fixed yaw (ignored when face = true)
  face?: boolean;                // billboard: always turned to the camera (use for things the camera arcs around)
  flip?: boolean;                // mirror horizontally (reuse one painter for variety)
  sway?: number; f?: number;     // gentle wind sway in degrees (trees, banners, crowds); needs the frame f
  seed?: number;                 // phase offset for the sway
  unlit?: boolean;               // ignore scene light, MOOD and fog (comic text that must read at night)
  shadow?: boolean;              // false = no sun shadow and no contact shadow (a picture on a wall, a cloud). Default: both; the contact only for what stands lower than 0.3 m
};
export const Card: React.FC<CardP> = ({p, h, draw, img, ry = 0, face, flip, sway = 0, f = 0, seed = 0, unlit, shadow = !unlit}) => {
  const painted = useMemo(() => (draw && typeof document !== 'undefined' ? paintTex(draw) : null), [draw?.id]);
  const loaded = useImgTex(img), ref = useRef<THREE.Mesh>(null);
  const t = painted ?? loaded;
  if (!t) return null;
  const img0 = t.image as {width: number; height: number}, aspect = img0.width / img0.height;
  const rz = sway ? (Math.sin(f * 0.05 + seed * 1.7) * sway * Math.PI) / 180 : 0;
  const card = (
    <mesh ref={ref} geometry={plane} material={matOf(t, unlit)} position={p} rotation={[0, ry, rz]} scale={[h * aspect * (flip ? -1 : 1), h, 1]} castShadow={BLEND && shadow}
      onBeforeRender={face ? (_r, _s, cam) => ref.current && faceCam(ref.current, cam) : undefined} />
  );
  return BLEND && shadow && !face && p[1] < 0.3 ? <>{card}<Contact p={p} w={h * aspect} ry={ry} /></> : card;
};

/** a comic balloon / sound effect (paint2d.bubble) standing at p (bottom centre), turned to the camera, unlit.
 *  k 0..1 pops it in (scale); h = height in metres at k = 1. Keep it beside a face, never in front of one. */
export const Bubble: React.FC<{p: V3; text: string; kind?: 'say' | 'think' | 'sfx'; h?: number; k?: number}> = ({p, text, kind = 'say', h = 0.5, k = 1}) => {
  if (k <= 0.02) return null;
  const pop = k < 1 ? k * (1 + 0.25 * Math.sin(k * Math.PI)) : 1;
  return <Card p={p} h={h * pop} draw={bubble(text, kind)} face unlit />;
};

/** a curved painted backdrop: a cylinder segment (angles a0..a1 rad, 0 = toward -z) around c, seen from inside. air 0..1 = haze on a far outdoor
 *  backdrop by day; its top edge melts into the sky (blend.tsx). Leave it out indoors and at night. Let the floor reach it: <Ground to={c[2] - r} /> */
export const Ring: React.FC<{c?: V3; r: number; h: number; y0?: number; a0: number; a1: number; draw: Painter; repeat?: number; air?: number}> = ({c = [0, 0, 0], r, h, y0 = 0, a0, a1, draw, repeat = 1, air = 0}) => {
  const geo = useMemo(() => {
    // three's cylinder: theta 0 = +z, growing toward +x. Angle 0 here = straight ahead of a camera looking down -z.
    const g = new THREE.CylinderGeometry(r, r, h, 64, 1, true, Math.PI + a0, a1 - a0).translate(0, h / 2, 0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));   // seen from inside: un-mirror
    return g;
  }, [r, h, a0, a1]);
  const mat = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const t = paintTex(draw, repeat);
    const m = lookToon({map: t, transparent: true, alphaTest: 0.5, side: THREE.BackSide}); return BLEND ? patchPainted(m, air) : m;
  }, [draw.id, repeat, air]);
  if (!mat) return null;
  return <mesh geometry={geo} material={mat} position={[c[0], c[1] + y0, c[2]]} onBeforeRender={air ? (_r, scene) => readBackground(scene as THREE.Scene) : undefined} />;
};
