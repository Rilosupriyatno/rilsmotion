// Gate EFFECT: experimental effects (engine/lab/effect). Silent for an act without EFFECTS.
//   EFFECT (hard)  a cue that ends before it starts; more decals / hazes / shock rings at once than the pass can show (the extra ones would silently
//                  vanish); impact frames less than 10 frames apart (more than 3 flashes a second is a photosensitivity risk)
//   effect (soft)  an opaque effect in front of a framed face for >= 12 frames; lights that add up to a washed-out face for >= 12 frames
//                  a camera cut that breaks an effect: a flame or a gathering power that ends at the cut although the person is still there, or anything that stays
//                  behind at the old place while he is somewhere else after the cut. `cut: 'ok'` on the cue = meant; an extra behind a thick aura for >= 12 frames
//                  an aura or a power move in a shot without any sound (sound.json has no `power`; lab/sound/README.md)
//                  a blow (punchCombo, hitReact, punchMove, a ring at a fist) in a shot without any sound: sound.json has no `hits`
//                  somebody with his power on (aura, power > 1) who walks for >= 12 frames: he should run or flash-step (lab/motion/README.md, "Powered up"); a flash step
//                  of a gait without its afterimages (stepCues)
//   MOVE   (hard)  a beam or charge of a power move that starts away from every hand (> 0.35 m at body scale 1)
//   move   (soft)  a framed person in a power move whose head, hand or stretched fist is outside the picture for >= 6 frames. The other gates and the
//                  a hand of a posed person inside a box of SOLIDS for >= 3 frames, with or without EFFECTS. The other gates and the
//                  camera see the act's own pose, not the lab pose; this one asks the skeleton the picture is drawn with (lab/motion/joints.ts)
import {existsSync, readFileSync} from 'fs';
import * as THREE from 'three';
import * as SOL from '@story/solids';
import * as STAGE from '@story/stage';
import {applyCam, ASPECT, camAt, charPts, findPerson, framedWho, setupAt, storyF} from '../camera/camera';
import {TOTAL} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {effectOn} from '../lab/effect/flag';
import {type Cue, env, lightsAt, live, MAX, pos} from '../lab/effect/cues';
import {LOOKS} from '../chars/charparts';
import {same} from '../chars/costume';
import {viewOf} from '../camera/camera';
import type {LabPerson} from '../lab/motion/clips';
import {labOn} from '../lab/motion/flag';
import {labPts} from '../lab/motion/joints';

import {meantToWalk} from '../lab/motion/alight';
import {madeSteps} from '../lab/motion/clips';
import {blowsIn} from '../lab/motion/blows';
import {audible, hitSounds} from '../lab/sound/cues';
import {actId} from './check_livelook';

type Issue = {kind: string; key: string; f: number; msg: string};
/** what is drawn round somebody for as long as his power is on: it belongs to him, so a cut may not end it */
const HIS = ['aura', 'charge', 'flow', 'circle', 'debris'], GOES = [...HIS, 'light', 'haze', 'beam'];   // a scorch, a burst of smoke and the dark stay where they are
/** effects that a camera cut breaks: the flame goes out, or stays where he was */
function brokenByCuts(E: Cue[]): Issue[] {
  const out: Issue[] = [], gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]), near = (c: Cue, f: number) => { const q = pos(c.at, f), l = stage(f).people.filter((p) => !p.extra).map((p) => ({p, d: gap(p.p, q)})).sort((x, y) => x.d - y.d)[0]; return l && l.d < 1 ? l : null; };
  for (let fr = 1; fr < TOTAL; fr++) {
    const A = setupAt((fr - 1) / 30), B = setupAt(fr / 30); if (B.moving || A.shot === B.shot && (A.k === B.k || B.s.smooth !== 0)) continue;   // hard cuts only
    const a = Math.round(storyF((fr - 1) / 30)), b = Math.round(storyF(fr / 30)), where = A.shot === B.shot ? `the cut inside '${B.shot}'` : `the cut to '${B.shot}'`, gone = new Map<string, string[]>(), left = new Map<string, string[]>();
    for (const c of E) { if (c.cut === 'ok' || !live(c, a) && !(c.kind === 'aura' && c.f1 <= a && c.f1 > a - 12)) continue; const own = near(c, Math.min(a, Math.ceil(c.f1) - 1));   // a flame that fades out in the last moments before the cut is the same mistake
      if (!own) continue; const who = own.p.who, then = stage(b).people.find((p) => same(p.who, who)), put = (m: Map<string, string[]>) => m.set(who, [...new Set([...(m.get(who) ?? []), c.kind])]);
      if (live(c, b) && (c.f1 - b > 8 || !HIS.includes(c.kind))) { if (GOES.includes(c.kind) && c.f1 - b > 2 && (!then || gap(then.p, own.p.p) > 0.6) && !(then && Math.abs(gap(then.p, pos(c.at, b)) - own.d) < 0.5)) put(left); }   // he is somewhere else now, the effect is not
      else if (HIS.includes(c.kind) && then && (c.kind !== 'aura' || (c.power ?? 1) > 0.5) && c.f1 - c.f0 > 6 && !E.some((d) => d !== c && live(d, b) && d.f1 - b > 8 && (d.kind === c.kind || c.kind === 'charge') && same(near(d, b)?.p.who ?? '', who))) put(gone); }
    const fix = 'Better no cut here: one take, and the camera moves (a key with move: dolly / arc, truck, pushIn; leave the next beat out of TAKES)';
    for (const [who, k] of gone) out.push({kind: 'effect', key: B.shot, f: fr, msg: `${where} puts out the ${k.join(' + ')} of ${who}, who is still in the picture. ${fix}; or let it run on: powerMove / sealMove {keep: <frame>}, own cues at: onWho('${who}')`});
    for (const [who, k] of left) if (!gone.has(who)) out.push({kind: 'effect', key: B.shot, f: fr, msg: `after ${where} the ${k.join(' + ')} of ${who} stay${k.length > 1 ? '' : 's'} behind at the old place. ${fix}; or let it go with him (keep, onWho), or end it before the cut`});
  }
  return out;
}
const STROLL = [0.012, 0.095];   // metres per frame: slower is a shift of the feet, faster is a run
/** somebody burns like a torch and strolls; or is gone and there again without a trace */
function poweredWalk(E: Cue[]): Issue[] {
  const out: Issue[] = [], runs = new Map<string, {n: number; m: number; i: Issue}>(), told = new Set<string>(), F = (fr: number) => Math.round(storyF(fr / 30));
  const done = (k: string) => { const r = runs.get(k)!; runs.delete(k); if (r.n >= 12 && r.m >= 0.4) out.push({...r.i, msg: `${r.i.msg} (${r.m.toFixed(1)} m in ${r.n} frames): he should run or flash-step. A gait does it by itself with POWERED_MOVE = 'fast' in format.ts (make the power move before the gait), or powered: 'run' | 'flash' on it; a walk on purpose: powered: false, or travel: 'walk' on the power move (lab/motion/README.md)`}); };
  for (let fr = 0; fr < TOTAL; fr++) { const f = F(fr), now = new Set<string>(), on = E.filter((c) => c.kind === 'aura' && (c.power ?? 1) > 1 && !c.walk && live(c, f)); if (on.length) { const st = stage(f), vel = velocities(f, st);
    for (const c of on) { const q = pos(c.at, f); let i = -1, d = 0.6; st.people.forEach((p, k) => { const x = Math.hypot(p.p[0] - q[0], p.p[2] - q[2]); if (!p.extra && !p.inCar && x < d) { d = x; i = k; } }); if (i < 0) continue;
      const p = st.people[i], v = vel[i]?.length() ?? 0; if (v < STROLL[0] || v > STROLL[1] || (p as {lift?: unknown}).lift || meantToWalk(p.who, f) || now.has(p.who)) continue;
      now.add(p.who); const r = runs.get(p.who); if (r) { r.n++; r.m += v; } else runs.set(p.who, {n: 1, m: v, i: {kind: 'effect', key: setupAt(fr / 30).shot, f: fr, msg: `${p.who} walks with the power on`}}); } }
    for (const k of [...runs.keys()]) if (!now.has(k)) done(k); }
  for (const k of [...runs.keys()]) done(k);
  for (const s of madeSteps()) { if (s.go < 0 || s.go >= TOTAL || E.some((c) => c.kind === 'ghost' && Math.abs(c.f0 - s.go) <= 3) || told.has(s.who)) continue; const p = stage(s.go).people.find((q) => same(q.who, s.who)) as LabPerson | undefined; if (!p?.lab?.hide) continue;
    told.add(s.who); let fr = 0; while (fr < TOTAL - 1 && F(fr) < s.go) fr++; out.push({kind: 'effect', key: setupAt(fr / 30).shot, f: fr, msg: `${s.who} is gone in a flash step and leaves nothing behind: ...stepCues(<the clip>) in EFFECTS (lab/effect/README.md) gives the afterimages and the streaks`}); }
  return out;
}
/** a power nobody hears: the act has a sound.json, it says nothing about `power`, and nothing sounds in the shot of the release */
function silentPower(E: Cue[]): Issue[] {
  const p = `src/videos/${actId()}/sound.json`; if (!existsSync(p)) return [];
  const J = JSON.parse(readFileSync(p, 'utf8')) as {power?: unknown; sfx?: [string, ...unknown[]][]}; if (J.power !== undefined) return [];
  const heard = new Set((J.sfx ?? []).map((s) => s[0])), mute = new Map<string, {f: number; kinds: Set<string>}>(), quiet = audible(E);
  for (let fr = 0; fr < TOTAL; fr++) { const f = storyF(fr / 30), shot = setupAt(fr / 30).shot; if (heard.has(shot)) continue;
    for (const c of quiet) if (f >= c.f0 && f < c.f0 + 1) { const m = mute.get(shot) ?? {f: fr, kinds: new Set<string>()}; m.kinds.add(c.kind); mute.set(shot, m); } }
  if (!mute.size) return []; const [first] = mute.values(), list = [...mute].map(([shot, m]) => `'${shot}' (${[...m.kinds].join(', ')})`);
  return [{kind: 'effect', key: [...mute.keys()][0], f: first.f, msg: `powers without a sound in ${list.slice(0, 4).join(', ')}${list.length > 4 ? ` and ${list.length - 4} more shots` : ''}: "power": true in sound.json lets them sound on their own frames ("power": false = meant)`}];
}
/** the blows of the act with what they land on */
export const actBlows = () => blowsIn((f) => stage(f).people, () => (SOL as unknown as {SOLIDS?: [number, number, number, number, number, number, string][]}).SOLIDS ?? [], TOTAL);
/** a blow nobody hears: the same for `hits` */
export function silentHits(): Issue[] {
  const p = `src/videos/${actId()}/sound.json`; if (!existsSync(p)) return [];
  const J = JSON.parse(readFileSync(p, 'utf8')) as {hits?: unknown; sfx?: [string, ...unknown[]][]}; if (J.hits !== undefined) return [];
  const heard = new Set((J.sfx ?? []).map((s) => s[0])), at = hitSounds(effectOn() ? (STAGE as {EFFECTS?: Cue[]}).EFFECTS ?? [] : [], actBlows()).filter((s) => s.kind === 'impact'), mute = new Map<string, number>(); let i = 0;
  for (let fr = 0; fr < TOTAL && i < at.length; fr++) while (i < at.length && storyF(fr / 30) >= at[i].f0) { const shot = setupAt(fr / 30).shot; if (!heard.has(shot) && !mute.has(shot)) mute.set(shot, fr); i++; }
  const list = [...mute.keys()]; if (!list.length) return [];
  return [{kind: 'effect', key: list[0], f: mute.get(list[0])!, msg: `blows without a sound in ${list.slice(0, 5).map((s) => `'${s}'`).join(', ')}${list.length > 5 ? ` and ${list.length - 5} more shots` : ''}: "hits": true in sound.json gives each its whoosh and its contact ("hits": false = meant; lab/sound/README.md)`}];
}
/** the other gates see a posed person upright, with his arms down. Here with the body he is drawn with: a hand inside something solid; a framed head that ducks or leans out of the picture (while no effect runs; effectIssues has those) */
export function handIssues(): Issue[] {
  const S = (SOL as {SOLIDS?: [number, number, number, number, number, number, string][]}).SOLIDS ?? [], out: Issue[] = [], runs = new Map<string, {n: number; deep: number; i: Issue}>(); const heads = new Map<string, Issue[]>(), cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), fx = effectOn() ? (STAGE as {EFFECTS?: Cue[]}).EFFECTS ?? [] : []; if (!labOn()) return out;
  const done = (k: string) => { const r = runs.get(k)!; if (r.n >= 3) out.push({...r.i, msg: `${r.i.msg} (${r.deep.toFixed(2)} m, ${r.n} frames): stop it there (target: on punchCombo), or let him stand further back`}); runs.delete(k); };
  for (let fr = 0; fr < TOTAL; fr++) { const f = Math.round(storyF(fr / 30)), now = new Set<string>();
    for (const p of stage(f).people) { const l = (p as LabPerson).lab; if (p.extra || !l || l.k < 0.5 || l.hide) continue; const c = camAt(fr / 30), v = viewOf(p, c.p), q = labPts(p.who, l, p.p, v.view, v.dir, v.yaw);
      if (!c.key.endsWith('~') && !c.setup.ecu && framedWho(c.setup.sub).some((w) => same(w, p.who)) && !fx.some((e) => live(e, f))) { applyCam(cam, c); cam.updateMatrixWorld(); const far = (['top', 'chin', 'cheekL', 'cheekR'] as const).some((k) => { const n = new THREE.Vector3(...q[k]).project(cam); return Math.abs(n.x) > 1 || Math.abs(n.y) > 1; });
        if (far) { const k = c.key + p.who; if (!heads.has(k)) heads.set(k, []); heads.get(k)!.push({kind: 'move', key: c.key, f: fr, msg: `the head of ${p.who} leaves the picture in a lab pose (the camera and gate CROP see an upright person): ${c.setup.posed ? 'frame wider, or raise the distance to the fast part of the move' : 'posed: true on the camera key (lab/camera/README.md), or frame wider'}`}); } }
      for (const [name, h] of [['right', q.handR], ['left', q.handL]] as const) for (const b of S) { const d = Math.min(h[0] - b[0], b[1] - h[0], h[1] - b[2], b[3] - h[1], h[2] - b[4], b[5] - h[2]); if (d < 0.02) continue;
        const k = `${p.who}|${name}|${b[6]}`, r = runs.get(k); now.add(k); if (r) { r.n++; r.deep = Math.max(r.deep, d); } else runs.set(k, {n: 1, deep: d, i: {kind: 'move', key: c.key, f: fr, msg: `the ${name} hand of ${p.who} goes into '${b[6]}'`}}); } }
    for (const k of [...runs.keys()]) if (!now.has(k)) done(k); }
  for (const k of [...runs.keys()]) done(k);
  for (const l of heads.values()) if (l.length >= 6) out.push(...l);
  return out;
}
const WASH = 2.6;   // summed light strength on a face above which its drawing turns to flat colour
export function effectIssues(): Issue[] {
  const E = (STAGE as {EFFECTS?: Cue[]}).EFFECTS, out: Issue[] = []; if (!E?.length || !effectOn()) return out;
  const hard = (f: number, msg: string) => out.push({kind: 'EFFECT', key: 'cue', f: Math.round(f), msg});
  for (const c of E) if (!(c.f1 > c.f0)) hard(c.f0, `${c.kind} ends (${c.f1}) before it starts (${c.f0})`);
  const hits = E.filter((c) => c.kind === 'shock' && c.impact).map((c) => c.f0).sort((a, b) => a - b);
  hits.forEach((f, i) => { if (i && f - hits[i - 1] < 10) hard(f, `impact frames ${Math.round(f - hits[i - 1])} frames apart (min 10): that strobes`); });
  out.push(...brokenByCuts(E), ...silentPower(E), ...poweredWalk(E));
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
    for (const m of movers) if (framedWho(c.setup.sub).some((w) => same(w, m.who)) || st.people.filter((p) => !p.extra).length === 1) for (const [name, ks] of [['head', ['top', 'chin', 'cheekL', 'cheekR']], ['right hand', ['handR']], ['left hand', ['handL']]] as [string, (keyof typeof m.pts)[]][])
      if (ks.some((k) => { const n = eye.set(...m.pts[k]).project(cam); return Math.abs(n.x) > 1 || Math.abs(n.y) > 1; })) soft(c.key, fr, 'move' + m.who + name, `${name} of ${m.who} outside the picture in a power move: ${c.setup.posed ? 'frame wider, or the ground it covers' : 'posed: true on the camera key frames the body as it is drawn (lab/camera/README.md); or frame the ground it covers'}`, 'move');
    if (movers.length) for (const e of on) if (e.body && (e.kind === 'charge' || (e.kind === 'beam' && f < e.f0 + 4))) {
      const a = new THREE.Vector3(...pos(e.at, f)), near = Math.min(...movers.flatMap((m) => [m.pts.handR, m.pts.handL].map((h) => a.distanceTo(new THREE.Vector3(...h)) / m.S)));
      if (near > 0.35 && !full.has('hand' + e.f0)) { full.add('hand' + e.f0); out.push({kind: 'MOVE', key: c.key, f, msg: `${e.kind} starts ${near.toFixed(2)} m from the nearest hand (max 0.35)`}); } }
    // an extra behind a thick flame: he is there for his reaction, and nobody sees it
    for (const e of on) if (e.kind === 'aura' && (e.power ?? 1) > 1.2 && !(e.clear && e.clear >= 0.6)) { const q = pos(e.at, f), W = (e.w ?? 1.7) * 0.42, H = (e.h ?? 2.3) * 0.8, L = eye.set(...q).project(cam).z, k = env(e, f); if (L > 1 || k < 0.6) continue;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), P = (v: THREE.Vector3) => v.project(cam), lo = P(new THREE.Vector3(...q).addScaledVector(right, -W)), hi = P(new THREE.Vector3(...q).addScaledVector(right, W)), top = P(new THREE.Vector3(q[0], q[1] + H, q[2])).y, z = new THREE.Vector3(...q).distanceTo(c.p);
      for (const p of st.people) { if (!p.extra) continue; const h = charPts(p, f, c.p); if (h.head.distanceTo(c.p) < z) continue; const v = P(h.head.clone()); if (v.z < 1 && Math.abs(v.x) < 1 && v.x > lo.x && v.x < hi.x && v.y < top && v.y > lo.y) soft(c.key, fr, 'behind' + p.who, `${p.who} stands behind the flame of a thick aura: move him beside it (at: / named p), frame wider, or let him show through (clear: 0.7 on the move)`); } }
    for (const who of framedWho(c.setup.sub)) { const p = st.people[findPerson(st, who)]; if (!p) continue;
      const q = charPts(p, f, c.p), m = posed.find((x) => x.who === p.who); if (m) for (const k of ['eyes', 'cheekL', 'cheekR'] as const) q[k].set(...m.pts[k]);
      const z = q.eyes.distanceTo(c.p), r = q.cheekL.distanceTo(q.cheekR) / 2, ray = eye.copy(q.eyes).sub(c.p).normalize();
      for (const e of on) { const R = e.kind === 'sheet' ? (e.size ?? 2) * 0.3 : e.kind === 'charge' ? (e.core ?? 0.09) * 1.9 : e.kind === 'beam' ? (e.width ?? 0.2) * 1.3 : 0; if (!R) continue;
        const v = new THREE.Vector3(...pos(e.at, f)).sub(c.p), d = v.dot(ray); if (d < z && d > 0 && v.addScaledVector(ray, -d).length() * z / d < R * z / d + r * 0.5) soft(c.key, fr, who + e.kind, `${e.kind} in front of the face of ${who}`); }
      const sum = lights.reduce((a, l) => { const x = 1 - q.eyes.distanceTo(new THREE.Vector3(...l.p)) / l.range; return a + (x > 0 ? l.i * (x > 0.62 ? 1 : x > 0.33 ? 0.67 : 0.34) * (l.back ? 0.55 : 1) : 0); }, 0);
      if (sum > WASH) soft(c.key, fr, who + 'light', `light ${sum.toFixed(1)} on the face of ${who} (max ${WASH}): lower i or move it away`); }
  }
  for (const l of runs.values()) if (l.length >= (l[0].kind === 'move' ? 6 : 12)) out.push(...l);
  return out;
}
