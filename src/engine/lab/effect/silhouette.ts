// LAB effects: one person in one pose as a single flat texture, put together from the drawings the rig itself uses (body, head, hat, limbs),
// so an afterimage has the hat, hair and clothes of whoever moves. No face. Any cast; one canvas per person and pose, kept for the page.
import * as THREE from 'three';
import {bodyTex, FACE, footTex, handTex, hatTex, headTex, type InkFill, limbTex, LOOKS, type PartTex, SK} from '../../chars/charparts';
import type {PersonP} from '../../chars/rig';
import type {LabPose} from '../motion/clips';
import {legTo} from '../motion/joints';

export type Silhouette = {tex: THREE.CanvasTexture; w: number; h: number; under: number};   // metres at body scale 1; under = room below the ground line
const W = 2, H = 2.1, UNDER = 0.15, PPM = 320, done = new Map<string, Silhouette>();
export function silhouette(who: PersonP['who'], l: LabPose, view: 'side' | 'front'): Silhouette {
  const key = `${who}|${view}|${JSON.stringify(l)}`, hit = done.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = W * PPM; c.height = H * PPM; const g = c.getContext('2d')!; g.scale(PPM, PPM); g.translate(W / 2, H - UNDER);
  const L = LOOKS[who], hk = L.headK ?? 1, side = view === 'side', sg = side ? 1 : -1, big = !!L.bigArms;
  // the rig counts y up and turns counter-clockwise, a canvas the other way round
  const at = (x: number, y: number, a: number, draw: () => void) => { g.save(); g.translate(x, -y); g.rotate(-a); draw(); g.restore(); };
  const part = (p: PartTex, sy = 1) => { g.save(); g.scale(1, sy); g.drawImage(p.tex.image as HTMLCanvasElement, -p.ax, -p.ay, p.w, p.h); g.restore(); }, limb = (t: InkFill, sy = 1) => { part(t.ink, sy); part(t.fill, sy); };
  const leg = (f: LabPose['fL'], s: number, x: number) => { const q = legTo(f, l.hip, side), th = SK.T * (1 - q[3]); at(x, 0, s * q[0], () => { limb(limbTex('leg', SK.T), 1 - q[3]); at(0, -th, s * q[1], () => { limb(limbTex('shin', SK.S)); at(0, -SK.S, -s * (q[0] + q[1]) + s * q[2], () => limb(footTex(side ? 'side' : 'front', L.shoe ?? '#2a1d1a', L.outfit === 'dress'))); }); }); };
  const arm = (a: LabPose['aL'], s: number, x: number, st = 1, fist = 1) => at(x, SK.SY, s * a[0], () => { limb(limbTex(big ? 'bigU' : 'arm', SK.UA, FACE), st); at(0, -SK.UA * st, s * a[1], () => { limb(limbTex(big ? 'bigF' : 'fore', SK.FA, FACE), st); at(0, -SK.FA * st, s * a[2], () => { g.scale(fist, fist); limb(handTex('fist', big, FACE)); }); }); });
  g.scale(1 / Math.sqrt(l.sq), l.sq);
  at(0, l.hip, 0, () => {
    leg(l.fL, sg, side ? -0.012 : -SK.HX); leg(l.fR, 1, side ? 0.012 : SK.HX);
    at(0, 0, -l.lean, () => {
      const L_ = () => arm(l.aL, sg, side ? -0.025 : -SK.SX, l.stL, l.fistL); if (side) L_(); part(bodyTex(who, view)); if (!side) L_(); arm(l.aR, 1, side ? 0.02 : SK.SX, l.stR, l.fist);
      at(0, SK.NECK + l.hy, l.hd, () => at(0, SK.HC * hk, 0, () => { part(headTex(who, view)); const h = hatTex(who, view); if (h) at(side ? 0.01 : 0, 0, 0, () => part(h)); }));
    });
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; const r = {tex, w: W, h: H, under: UNDER}; done.set(key, r); return r;
}
