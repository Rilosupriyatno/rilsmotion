// LAB motion: draws a LabPerson with the LOCKED rig, from the outside. `Character` has no hooks, so it can be called as a function;
// the element tree it returns (root > blob + squash group > hips > legs, torso > body, arms, neck) is re-posed with cloneElement.
// chars*/rig.tsx is not edited and people without `lab` go straight to the original component.
import React from 'react';
import * as THREE from 'three';
import {Character, computePose, Part} from '../../chars/rig';
import {FACE, type HandK, handTex, LOOKS, SK} from '../../chars/charparts';
import {viewOf} from '../../camera/camera';
import type {LabPerson} from './clips';
import {handArt} from './hands';
import {legTo, type Leg, pairAt} from './joints';
import type {Over} from './flight';

type El = React.ReactElement<any>;
const kids = (e: El): any[] => React.Children.toArray(e.props.children) as any[];
const set = (e: El, props: any, children?: any[]) => (children ? React.cloneElement(e, props, ...children) : React.cloneElement(e, props));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type CP = React.ComponentProps<typeof Character>;
/** the rig's own pose (reach, float) kept as it is, squashed about `piv`, hips lowered by `dip` with the legs shortened to match */
const Overlay: React.FC<CP & {o: Over}> = ({o, ...props}) => {
  const {c} = props, q = 1 / Math.sqrt(o.sq), S = LOOKS[c.who].scale ?? 1; let el: El = Character(props) as El;
  if (o.dip > 1e-4) { const [blob, body] = kids(el) as El[], hips = kids(body)[0] as El, [l, r, tor] = kids(hips) as El[], h = hips.props.position[1] as number, d = Math.min(o.dip / S, h * 0.6), k = (h - d) / h;
    el = set(el, {}, [blob, set(body, {}, [set(hips, {position: [0, h - d, 0]}, [set(l, {scale: [1, k, 1]}), set(r, {scale: [1, k, 1]}), tor])])]); }
  return <group position={[c.p[0], c.p[1] + o.piv, c.p[2]]} scale={[q, o.sq, q]}><group position={[-c.p[0], -c.p[1] - o.piv, -c.p[2]]}>{el}</group></group>;
};
export const LabCharacter: React.FC<CP> = (props) => {
  const {c, f, cam, vel} = props, lab = (c as LabPerson).lab, over = (c as {over?: Over}).over;
  if (over && !lab) return <Overlay {...props} o={over} />;
  if (!lab) return <Character {...props} />;
  if (lab.hide) return null;
  const {view, dir} = viewOf(c, cam, vel), side = view === 'side', sg = side ? 1 : -1, k = lab.k, S = LOOKS[c.who].scale ?? 1, hk = LOOKS[c.who].headK ?? 1;
  // explicit look: pupils are chosen inside the rig (at k = 0 the act keeps its own)
  const c2 = {...c, view, dir, ...(k > 0.5 && c.look === undefined ? {look: lab.look} : {})}, b = computePose(c2, f, view, dir, cam);
  const root = Character({...props, c: c2}) as El;
  const drop = (l: number[]) => SK.T * (1 - l[3]) * Math.cos(l[0]) + SK.S * Math.cos(l[0] + l[1]) + SK.FH;
  const mixA = <T extends number[]>(a: T, q: number[]) => a.map((v, i) => lerp(v, q[i], k)) as T;
  const lL = mixA(b.lL, legTo(lab.fL, lab.hip, side)), lR = mixA(b.lR, legTo(lab.fR, lab.hip, side)), aL = mixA(b.aL, lab.aL), aR = mixA(b.aR, lab.aR);
  const hip = lerp(Math.max(drop(b.lL), drop(b.lR)) + b.y, lab.hip, k), torso = lerp(-b.lean + b.tilt, -lab.lean, k), sq = lerp(1, lab.sq, k), roll = lab.roll * k;

  const [blob, body] = kids(root) as El[], hips = kids(body)[0] as El, [legL, legR, tor] = kids(hips) as El[], [bodyPart, armL, armR, neck] = kids(tor) as El[];
  const leg = (e: El, l: Leg, s: number) => { const [th, kn] = kids(e) as El[], [sh, ft] = kids(kn) as El[];
    return set(e, {rotation: [0, 0, s * l[0]]}, [set(th, {sy: 1 - l[3]}), set(kn, {position: [0, -SK.T * (1 - l[3]), 0], rotation: [0, 0, s * l[1]]}, [sh, set(ft, {rotation: [0, 0, -s * (l[0] + l[1]) + s * l[2]]})])]); };
  // what the hand holds: the rig's own ball, unless the pose asks for a shape (hL, hR), a blade, or the big fist of an arm over the head
  const inHand = (ha: El, z?: number, hand?: HandK, blade = 0): any[] | undefined => {
    const [ball, ...rest] = kids(ha) as El[], own = k > 0.5 ? hand : undefined, b = blade * k; if (!own && b < 0.02) return z !== undefined ? [<Part key="fist" p={handArt('fist')} sx={0.24} sy={0.24} z={0.004} />] : undefined;
    return [own ? set(ball, {t: handTex(own, !!LOOKS[c.who].bigArms, FACE)}) : ball, ...rest, ...(b < 0.02 ? [] : [<Blade key="blade" k={b} />])]; };
  const arm = (e: El, a: number[], s: number, st = 1, fist = 1, z?: number, hand?: HandK, blade?: number) => { const [up, el] = kids(e) as El[], [fo, ha] = kids(el) as El[], n = lerp(1, st, k), big = lerp(1, fist, k), wide = z !== undefined ? 1 : 1 + 0.45 * (big - 1), long = (x: El) => (n === 1 ? x : set(x, {sy: (x.props.sy ?? 1) * n})), at = (x: El) => (n === 1 ? {} : {position: [0, x.props.position[1] * n, 0]});
    return set(e, {rotation: [0, 0, s * a[0]], ...(z === undefined ? {} : {position: [e.props.position[0], e.props.position[1], z]}), ...(big === 1 ? {} : {scale: [wide, 1, 1]})}, [long(up), set(el, {...at(el), rotation: [0, 0, s * a[1]]}, [long(fo), lab.seal ? set(ha, {visible: false}) : set(ha, {...at(ha), rotation: [0, 0, s * a[2]], ...(big === 1 ? {} : {scale: [big / wide, big, 1]})}, inHand(ha, z, hand, blade))])]); };
  const head = kids(neck)[0] as El, parts = kids(head), t0 = side ? 1.15 : b.turn, turn = lerp(t0, lab.turn, side || lab.turn !== 0 ? k : 0);
  const parts2 = view === 'back' ? parts : parts.map((e: El, i: number) => (i === 1 && e.type === 'group'   // the face group slides round the ball head
    ? set(e, {position: [(side ? 0.12 : 0.16) * turn * hk, e.props.position[1], 0.002], scale: [hk * (1 - 0.22 * Math.min(1, Math.abs(turn))), hk, 1]}) : e));
  const np = neck.props.position as number[];
  const neck2 = set(neck, {position: [0, np[1] + (lab.hy - b.hy) * k, np[2]], rotation: [0, 0, lerp(b.hd, lab.hd, k)]}, [set(head, {}, parts2)]);
  const tor2 = set(tor, {position: [lerp(b.x, 0, k), 0, 0], rotation: [0, 0, torso]}, [bodyPart, arm(armL, aL, sg, lab.stL, lab.fistL, undefined, lab.hL), arm(armR, aR, 1, lab.stR, lab.fist, lab.front ? (np[2] as number) + 0.02 : undefined, lab.hR, lab.blade), ...(lab.seal ? [<Part key="seal" p={handArt(lab.seal)} x={pairAt(lab, side)[0]} y={pairAt(lab, side)[1]} z={0.034} />] : []), neck2]);
  const bs = body.props.scale as number[], q = Math.sqrt(sq), mid = 0.55 * S;
  const body2 = set(body, {scale: [bs[0] / q, bs[1] * sq, bs[2]]}, [set(hips, {position: [0, hip, 0]}, [leg(legL, lL, sg), leg(legR, lR, 1), tor2])]);
  // the rig's own floor blob stays on the ground and shrinks while the person is in the air
  const h = Math.max(0, c.p[1] - lab.ground), z = 1 / (1 + 1.2 * h), be = blob.props.scale as number[];
  const blob2 = set(blob, {position: [0, 0.006 - h, 0], scale: [be[0] * z, be[1] * z, 1]});
  return set(root, {}, [blob2, roll ? <group key="roll" position={[0, mid, 0]} rotation={[0, 0, roll]}><group position={[0, -mid, 0]}>{body2}</group></group> : body2]);
};
/** a straight blade held in the fist (moves.ts slash), half way between along the arm and up from it; `k` = how much of it is out */
const BLADE = {geo: new THREE.BoxGeometry(1, 1, 1), steel: new THREE.MeshBasicMaterial({color: '#eef3f8'}), grip: new THREE.MeshBasicMaterial({color: '#2b2230'})};
const Blade: React.FC<{k: number}> = ({k}) => (<group position={[0, 0.005, 0.0008]} rotation={[0, 0, -0.75 * Math.PI]}>
  <mesh geometry={BLADE.geo} material={BLADE.grip} position={[0, -0.02, 0]} scale={[0.026, 0.1, 0.004]} />
  <mesh geometry={BLADE.geo} material={BLADE.grip} position={[0, 0.035, 0]} scale={[0.07, 0.014, 0.004]} />
  <mesh geometry={BLADE.geo} material={BLADE.steel} position={[0, 0.04 + 0.27 * k, 0]} scale={[0.024, 0.54 * k, 0.003]} /></group>);
/** falls and lift-offs count as fast for the act's MOTION_BLUR (the engine only measures ground speed) */
const vyOf = (p: unknown) => Math.abs((p as Partial<LabPerson>).lab?.vy ?? (p as {over?: Over}).over?.vy ?? 0);
const fastest = (people: unknown[]) => people.reduce<number>((m, p) => Math.max(m, vyOf(p)), 0);
export const labFast = (people: unknown[]) => fastest(people) > 0.09;
/** shorter shutter on the fastest frames: 4 pictures spread over more than SMEAR metres read as double lines on a face */
const SMEAR = 0.03;
export const labShutter = (people: unknown[], shutter: number, ground: number) => { const v = Math.max(fastest(people), ground); return v > 0 ? Math.min(shutter, SMEAR / v) : shutter; };
export const motionLab = () => ({Character: LabCharacter, fast: labFast, shutter: labShutter});
