// Gate EFFECT: experimental effects (engine/lab/effect). Silent for an act without EFFECTS.
//   EFFECT (hard)  a cue that ends before it starts; more decals / hazes / shock rings at once than the pass can show (the extra ones would silently
//                  vanish); impact frames less than 10 frames apart (more than 3 flashes a second is a photosensitivity risk)
//   effect (soft)  an opaque effect in front of a framed face for >= 12 frames; lights that add up to a washed-out face for >= 12 frames
//   MOVE   (hard)  a beam or charge of a power move that starts away from every hand (> 0.35 m at body scale 1)
//   move   (soft)  a framed person in a power move whose head, hand or stretched fist is outside the picture for >= 6 frames. The other gates and the
//                  camera see the act's own pose, not the lab pose; this one asks the skeleton the picture is drawn with (lab/motion/joints.ts)
import * as THREE from 'three';
import * as STAGE from '@story/stage';
import {applyCam, ASPECT, camAt, charPts, framedWho, storyF} from '../camera/camera';
import {TOTAL} from '../core/clock';
import {stage} from '../core/staging';
import {effectOn} from '../lab/effect/flag';
import {type Cue, lightsAt, live, MAX, pos} from '../lab/effect/cues';
import {LOOKS} from '../chars/charparts';
import {viewOf} from '../camera/camera';
import type {LabPerson} from '../lab/motion/clips';
import {labOn} from '../lab/motion/flag';
import {labPts} from '../lab/motion/joints';

type Issue = {kind: string; key: string; f: number; msg: string};
const WASH = 2.6;   // summed light strength on a face above which its drawing turns to flat colour
export function effectIssues(): Issue[] {
  const E = (STAGE as {EFFECTS?: Cue[]}).EFFECTS, out: Issue[] = []; if (!E?.length || !effectOn()) return out;
  const hard = (f: number, msg: string) => out.push({kind: 'EFFECT', key: 'cue', f: Math.round(f), msg});
  for (const c of E) if (!(c.f1 > c.f0)) hard(c.f0, `${c.kind} ends (${c.f1}) before it starts (${c.f0})`);
  const hits = E.filter((c) => c.kind === 'shock' && c.impact).map((c) => c.f0).sort((a, b) => a - b);
  hits.forEach((f, i) => { if (i && f - hits[i - 1] < 10) hard(f, `impact frames ${Math.round(f - hits[i - 1])} frames apart (min 10): that strobes`); });
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), runs = new Map<string, Issue[]>(), full = new Set<string>(), eye = new THREE.Vector3();
  const soft = (key: string, f: number, id: string, msg: string, kind = 'effect') => { const k = key + id; if (!runs.has(k)) runs.set(k, []); runs.get(k)!.push({kind, key, f, msg}); };
  for (let fr = 0; fr < TOTAL; fr++) {
    const f = Math.round(storyF(fr / 30)), on = E.filter((c) => live(c, f)); if (!on.length) continue;
    for (const [name, kinds, n] of [['decals', ['burn', 'frost', 'crack'], MAX.decal], ['hazes', ['haze'], MAX.haze], ['shock rings', ['shock'], MAX.ring]] as [string, string[], number][]) {
      const k = on.filter((c) => kinds.includes(c.kind)).length; if (k > n && !full.has(name)) { full.add(name); hard(f, `${k} ${name} at once, only ${n} are drawn`); } }
    const c = camAt(fr / 30), st = stage(f), lights = lightsAt(E, f); applyCam(cam, c); cam.updateMatrixWorld();
    // people in a lab pose: the points of the pose they are drawn in
    const posed = labOn() ? st.people.filter((p) => { const l = (p as LabPerson).lab; return !!l && l.k > 0.5 && !l.hide; }).map((p) => { const v = viewOf(p, c.p); return {who: p.who, S: LOOKS[p.who].scale ?? 1, pts: labPts(p.who, (p as LabPerson).lab, p.p, v.view, v.dir, v.yaw)}; }) : [];
    const movers = posed.filter((m) => !st.people.some((p) => p.who === m.who && p.extra));   // an extra who throws his hands up is not the one who makes the move
    for (const m of movers) if (framedWho(c.setup.sub).includes(m.who) || st.people.filter((p) => !p.extra).length === 1) for (const [name, ks] of [['head', ['top', 'chin', 'cheekL', 'cheekR']], ['right hand', ['handR']], ['left hand', ['handL']]] as [string, (keyof typeof m.pts)[]][])
      if (ks.some((k) => { const n = eye.set(...m.pts[k]).project(cam); return Math.abs(n.x) > 1 || Math.abs(n.y) > 1; })) soft(c.key, fr, 'move' + m.who + name, `${name} of ${m.who} outside the picture in a power move: frame the ground it covers`, 'move');
    if (movers.length) for (const e of on) if (e.body && (e.kind === 'charge' || (e.kind === 'beam' && f < e.f0 + 4))) {
      const a = new THREE.Vector3(...pos(e.at, f)), near = Math.min(...movers.flatMap((m) => [m.pts.handR, m.pts.handL].map((h) => a.distanceTo(new THREE.Vector3(...h)) / m.S)));
      if (near > 0.35 && !full.has('hand' + e.f0)) { full.add('hand' + e.f0); out.push({kind: 'MOVE', key: c.key, f, msg: `${e.kind} starts ${near.toFixed(2)} m from the nearest hand (max 0.35)`}); } }
    for (const who of framedWho(c.setup.sub)) { const p = st.people.find((q) => q.who === who); if (!p) continue;
      const q = charPts(p, f, c.p), m = posed.find((x) => x.who === who); if (m) for (const k of ['eyes', 'cheekL', 'cheekR'] as const) q[k].set(...m.pts[k]);
      const z = q.eyes.distanceTo(c.p), r = q.cheekL.distanceTo(q.cheekR) / 2, ray = eye.copy(q.eyes).sub(c.p).normalize();
      for (const e of on) { const R = e.kind === 'sheet' ? (e.size ?? 2) * 0.3 : e.kind === 'charge' ? (e.core ?? 0.09) * 1.9 : e.kind === 'beam' ? (e.width ?? 0.2) * 1.3 : 0; if (!R) continue;
        const v = new THREE.Vector3(...pos(e.at, f)).sub(c.p), d = v.dot(ray); if (d < z && d > 0 && v.addScaledVector(ray, -d).length() * z / d < R * z / d + r * 0.5) soft(c.key, fr, who + e.kind, `${e.kind} in front of the face of ${who}`); }
      const sum = lights.reduce((a, l) => { const x = 1 - q.eyes.distanceTo(new THREE.Vector3(...l.p)) / l.range; return a + (x > 0 ? l.i * (x > 0.62 ? 1 : x > 0.33 ? 0.67 : 0.34) * (l.back ? 0.55 : 1) : 0); }, 0);
      if (sum > WASH) soft(c.key, fr, who + 'light', `light ${sum.toFixed(1)} on the face of ${who} (max ${WASH}): lower i or move it away`); }
  }
  for (const l of runs.values()) if (l.length >= (l[0].kind === 'move' ? 6 : 12)) out.push(...l);
  return out;
}
