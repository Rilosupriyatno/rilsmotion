// LOOK: turns the project's style values (src/style/style.ts, alias @style) into what the renderer uses: toon ramp, materials,
// palette harmonisation, time of day. No colours live here; edit the style file.
import * as THREE from 'three';
import {getInputProps} from 'remotion';
import {patchToon} from './premium';
import {TOD} from '@story/look';
import * as ST from '@style/style';

/** A/B switch for look experiments: render with --props='{"exp":"noink+nobloom"}'. X('noink') is true for that render only. */
const _exp = (() => { try { return String((getInputProps() as any)?.exp ?? ''); } catch { return ''; } })().split('+');
export const X = (k: string) => _exp.includes(k);
/** a numeric override for one render: --props='{"exp":"ao=0.5"}' */
export const XV = (k: string, def: number) => { const e = _exp.find((s) => s.startsWith(k + '=')); return e ? +e.slice(k.length + 1) : def; };

/** light setup per story beat (todAt): day and golden-hour exteriors, 'workshop' = a lamp-lit interior, 'indoor' = a daylight interior */
export type Tod = 'day' | 'golden' | 'workshop' | 'indoor';

/** soft 5-step toon ramp (linear filtered) */
export const LOOK_RAMP = (() => {
  const t = new THREE.DataTexture(new Uint8Array(ST.RAMP.flatMap((c) => [...c, 255])), ST.RAMP.length, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
export const LOOK_LIGHT = ST.LIGHT, LOOK_FOG = ST.FOG, LOOK_SKY = ST.SKY, LOOK_CHAR_TINT = ST.CHAR_TINT, LOOK_HALO = ST.HALO, LOOK_BG = ST.BACKGROUND;
export const LOOK_GRADE = ST.GRADE, LOOK_COLOUR = ST.VIBRANCE, LOOK_BLACK = ST.BLACK, LOOK_BLOOM = ST.BLOOM, LOOK_NOISE = ST.GRAIN, LOOK_PREM = ST.PREMIUM;
export const LOOK_DOF = {cInfScale: XV('dof', ST.DOF_SCALE)};

export const lookPal = (c: string) => ST.PALETTE[c.toLowerCase()] ?? c;
const _h = {h: 0, s: 0, l: 0};
/** palette harmonisation of an authored colour: cleans muddy browns / olives, lifts very dark values, keeps accents punchy */
export function lookColor(c: THREE.ColorRepresentation): THREE.Color {
  const col = new THREE.Color(typeof c === 'string' ? lookPal(c) : c); col.getHSL(_h); let {h, s, l} = _h; const deg = h * 360;
  if (l > 0.82) s *= 0.55;                                              // creams -> clean warm white
  else if (deg > 15 && deg < 60 && s < 0.6 && l < 0.6) { s *= 0.82; l = Math.max(l, 0.3); }   // muddy browns/khaki
  else if (deg >= 60 && deg < 100 && s < 0.5) { h += 20 / 360; s *= 0.8; }  // olive -> fresher green
  else if (s > 0.45) s = Math.min(1, s * ST.ACCENT_GAIN);
  if (l < 0.16) l = 0.16 + (l - 0.16) * 0.4;                            // value floor (ink is drawn by the ink pass)
  return col.setHSL(h, s, l);
}
export const lookHex = (c: string) => '#' + lookColor(c).getHexString();

/** toon factory for the look: soft ramp + harmonised colour + premium world-space terms (premium.ts). gloss: 0 matte, 1 car paint, 1.5 chrome */
export const lookToon = (o: THREE.MeshToonMaterialParameters, gloss = 0): THREE.MeshToonMaterial => {
  const col = o.color !== undefined ? {color: lookColor(o.color as THREE.ColorRepresentation)} : {};
  return patchToon(new THREE.MeshToonMaterial({...o, gradientMap: LOOK_RAMP, ...col}), gloss);
};

/** time of day: the story lists [start seconds, tod] in its look.ts TOD (the change always happens on a cut). X('allday') / X('allgold') override */
export const todAt = (f: number): Tod => {
  if (X('allday')) return 'day';
  const t = f / 30 + 1e-6; let r: Tod = 'day';
  for (const [a, k] of TOD) if (t >= a) r = k;
  if (r === 'workshop') return r;
  return X('allgold') ? 'golden' : r;
};
