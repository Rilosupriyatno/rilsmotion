// LIFE CHECKER: does the acting move? Stiff staging is the most common failure of a new build (the cast stands in a row and
// holds one pose for a whole shot), and none of the framing/logic gates catch it.
// For every real frame it takes each character the camera is framing (the setup's `sub`, not bg, not in a car). Their
// The story's extras in view are held to the same limits, on their own account (their share does not water down the cast's). Their
// "beat" is act + expression + gaze target + position rounded to 10 cm; it measures how long a beat stays unchanged in view.
//   STILL  (hard) a framed character keeps the same beat longer than STILL_MAX seconds
//   STIFF  (hard) more than STIFF_MAX of the framed screen time is spent in holds longer than STIFF_AT seconds
// Calibrated on an approved long video. Run alone for the numbers:
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/check_life.ts
import {same} from '../chars/costume';
import * as THREE from 'three';
import {camAt, applyCam, storyF, ASPECT, setupAt, framedWho} from '../camera/camera';
import {TOTAL, shotAt} from '../core/clock';
import {stage} from '../core/staging';
import type {PersonP} from '../chars/rig';

export const STILL_MAX = 20;    // hard: seconds one framed character may hold exactly the same beat (approved work: up to 16.5 s)
export const STIFF_AT = 8;      // a hold longer than this counts as stiff time
export const STIFF_MAX = 0.30;  // hard: share of framed screen time in stiff holds (approved acts 14-29 %, a rejected stiff build 43-92 %)

export type LifeIssue = {kind: 'STILL' | 'STIFF'; key: string; f: number; f1: number; msg: string};
const r1 = (x: number) => Math.round(x * 10) / 10;
const gazeKey = (g: PersonP['gaze']) => (g === undefined ? '-' : g === 'cam' ? 'cam' : g.map(r1).join(','));
const beat = (p: PersonP) => `${p.act ?? 'idle'}|${p.expr ?? '-'}|${gazeKey(p.gaze)}|${r1(p.p[0])},${r1(p.p[2])}`;

export function life() {
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), v = new THREE.Vector3();
  const hold = new Map<string, {sig: string; f0: number; shot: string}>();
  const issues: LifeIssue[] = [];
  let changes = 0, longest = 0, longestWho = '', framed = 0, stiff = 0, xFramed = 0, xStiff = 0; const extras = new Set<string>();
  const close = (who: string, f: number) => {
    const h = hold.get(who); if (!h) return;
    const sec = (f - h.f0) / 30;
    if (extras.has(who)) { xFramed += sec; if (sec > STIFF_AT) xStiff += sec; } else { framed += sec; if (sec > STIFF_AT) stiff += sec; }
    if (sec > longest && !extras.has(who)) { longest = sec; longestWho = `${who} @${h.shot}`; }
    if (sec > STILL_MAX) issues.push({kind: 'STILL', key: `${h.shot}:${who}`, f: h.f0, f1: f, msg: `${who} holds the same act/expr/gaze/spot for ${sec.toFixed(1)} s (max ${STILL_MAX})`});
    hold.delete(who);
  };
  for (let fr = 0; fr < TOTAL; fr++) {
    const rt = fr / 30, f = storyF(rt), st = stage(f), c = camAt(rt); applyCam(cam, c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const seen = new Set<string>(), sub = new Set(framedWho(setupAt(rt).s.sub));
    for (const p of st.people as PersonP[]) {
      if (p.extra) extras.add(p.who); else if (p.bg || p.inCar || ![...sub].some((w) => same(w, p.who))) continue;   // who the camera is framing, and the story's extras; other listeners in the back may hold
      v.set(p.p[0], p.p[1] + 1.1, p.p[2]).project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;   // not in view: no stiffness to see
      seen.add(p.who);
      const sig = beat(p), h = hold.get(p.who);
      if (!h) { hold.set(p.who, {sig, f0: fr, shot: shotAt(f).name}); continue; }
      if (h.sig !== sig) { changes++; close(p.who, fr); hold.set(p.who, {sig, f0: fr, shot: shotAt(f).name}); }
    }
    for (const who of [...hold.keys()]) if (!seen.has(who)) close(who, fr);
  }
  for (const who of [...hold.keys()]) close(who, TOTAL);
  const rate = changes / (TOTAL / 30), share = framed > 0 ? stiff / framed : 0;
  if (share > STIFF_MAX) issues.push({kind: 'STIFF', key: 'act', f: 0, f1: TOTAL, msg: `${Math.round(share * 100)} % of framed time is in holds > ${STIFF_AT} s (max ${Math.round(STIFF_MAX * 100)} %)`});
  if (xFramed > 0 && xStiff / xFramed > STIFF_MAX) issues.push({kind: 'STIFF', key: 'extras', f: 0, f1: TOTAL, msg: `the extras hold still > ${STIFF_AT} s for ${Math.round(xStiff / xFramed * 100)} % of their time in view (max ${Math.round(STIFF_MAX * 100)} %)`});
  return {issues, rate, share, longest, longestWho};
}

if (process.argv[1]?.endsWith('check_life.ts')) {
  const r = life();
  for (const i of r.issues) console.log(`${i.kind.padEnd(5)} ${i.key.padEnd(26)} f${i.f}-${i.f1}  ${i.msg}`);
  console.log(`\nLIFE: stiff ${Math.round(r.share * 100)} % · ${r.rate.toFixed(2)} beat changes/s · longest hold ${r.longest.toFixed(1)} s (${r.longestWho}) · STILL=${r.issues.filter((i) => i.kind === 'STILL').length}`);
}
