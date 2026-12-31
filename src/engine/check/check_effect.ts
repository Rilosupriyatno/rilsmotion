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
//                  EFFECT when the mark of a blow (burn, crack, scorch, frost with `solid`) is not on that solid; a warning when a mark is on nothing the gates know (the ground, a
//                  box of SOLIDS, a surface of the kit or of the act), or the camera never sees the side it is on
//   EFFECT         a beam that goes through somebody of the cast or through a solid for more than 2 frames and does not say `pierce: true` (a warning in an act without BEAM_HITS: it may be approved as it is);
//   effect (soft)  a beam that starts inside the one who throws it; a beam drawn across an extra far behind it for >= 12 frames: it looks as if it went through him
//   MOVE   (hard)  a beam or charge of a power move that starts away from every hand (> 0.35 m at body scale 1)
//   move   (soft)  a framed person in a power move whose head, hand or stretched fist is outside the picture for >= 6 frames. The other gates and the
//                  a hand of a posed person inside a box of SOLIDS for >= 3 frames, with or without EFFECTS. The other gates and the
//                  camera see the act's own pose, not the lab pose; this one asks the skeleton the picture is drawn with (lab/motion/joints.ts)
import {existsSync, readFileSync} from 'fs';
import * as THREE from 'three';
import * as SET from '@story/set';
import {holds, solidsAt} from '../core/solids';
import {kitsOn} from '../kits';
import {ownSupports, there as inTime} from './own';
import {type Solid, whens} from './solid';
import * as STAGE from '@story/stage';
import {applyCam, ASPECT, camAt, charPts, findPerson, framedWho, setupAt, storyF} from '../camera/camera';
import {TOTAL} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {effectOn} from '../lab/effect/flag';
import {type Beam, type Cue, env, lightsAt, live, MAX, pos} from '../lab/effect/cues';
import {actCues, beamsStop, casterOf, enters, lineOf, meets} from '../lab/effect/strike';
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
const MARKS = ['burn', 'frost', 'crack', 'scorch'], AXIS = ['x', 'y', 'z'];
/** a scorch, a crack, ice: on a real surface, and on a side somebody sees */
function decalSeats(E: Cue[]): Issue[] {
  const out: Issue[] = [], G = (SET as {GROUND_AT?: (x: number, z: number) => number}).GROUND_AT, real = (f: number) => { let i = 0; while (i < TOTAL - 1 && storyF(i / 30) < f) i++; return i; };
  /** the distance to the side of the box that faces n, or null when p is not in front of that side */
  const side = (b: Solid, p: number[], n: number[]) => { const k = [0, 1, 2].reduce((a, i) => (Math.abs(n[i]) > Math.abs(n[a]) ? i : a), 0); if (Math.abs(n[k]) < 0.7 || [0, 1, 2].some((i) => i !== k && (p[i] < (b[i * 2] as number) - 0.02 || p[i] > (b[i * 2 + 1] as number) + 0.02))) return null; return Math.abs(p[k] - (b[k * 2 + (n[k] > 0 ? 1 : 0)] as number)); };
  for (const c of E) { if (!MARKS.includes(c.kind) || c.f0 >= TOTAL || c.f1 <= 0) continue; const d = c as Extract<Cue, {kind: 'burn' | 'frost' | 'crack' | 'scorch'}>, f = Math.max(0, Math.round(c.f0)), p = pos(c.at, f), n = d.n ?? [0, 1, 0], fr = real(f), key = setupAt(fr / 30).shot, where = `(${p.map((x) => x.toFixed(2)).join(', ')})`;
    if (d.solid) { const L = (typeof d.solid[0] === 'number' ? [d.solid as Solid] : d.solid as Solid[]), there = L.filter((b) => holds(whens(b), f)), best = Math.min(9, ...there.map((b) => side(b, p, n) ?? 9));
      if (!there.length) out.push({kind: 'EFFECT', key, f: fr, msg: `the ${c.kind} is on '${L[0][6]}', and that is not there in this frame (during): nothing is drawn`});
      else if (best > 0.06) out.push({kind: 'EFFECT', key, f: fr, msg: `the ${c.kind} at ${where} is not on the side of '${L[0][6]}' that faces ${AXIS[[0, 1, 2].reduce((a, i) => (Math.abs(n[i]) > Math.abs(n[a]) ? i : a), 0)]}: faceNear(solid, at) (lab/effect/impact.ts) gives the point and n, impact({on}) does it by itself`}); }
    else { const st = stage(f), sup = [...ownSupports(st, f), ...kitsOn(st).flatMap(({kit, k}) => inTime(kit.supports?.(k, st) ?? [], f))], up = n[1] > 0.7, inX = (u: {x: number[]; z: number[]}, e = 0.02) => p[0] >= u.x[0] - e && p[0] <= u.x[1] + e && p[2] >= u.z[0] - e && p[2] <= u.z[1] + e;
      const ok = up ? Math.abs(p[1]) < 0.08 || !!G && Math.abs(p[1] - G(p[0], p[2])) < 0.08 || sup.some((u) => u.kind !== 'wall' && inX(u) && Math.abs(p[1] - u.y) < 0.08) : sup.some((u) => u.kind === 'wall' && inX(u, 0.2) && p[1] >= u.y && p[1] <= (u.y1 ?? 9));
      if (!ok && !solidsAt(f).some((b) => (side(b, p, n) ?? 9) < 0.08)) out.push({kind: 'effect', key, f: fr, msg: `the ${c.kind} at ${where} is on no surface the gates know: there may be nothing to paint it on. On the ground: y 0. On a wall or a door: its box in SOLIDS, then solid: that box on the cue, or impact({on: that box})`}); }
    if (Math.abs(n[1]) < 0.5) { let seen = false; const last = Math.min(TOTAL - 1, real(Math.min(c.f1, TOTAL) - 1)), r = d.radius ?? 1, L = d.solid ? (typeof d.solid[0] === 'number' ? [d.solid as Solid] : d.solid as Solid[]) : [], round = L.some((b) => [0, 2].some((i) => Math.abs(n[i]) < 0.5 && Math.min(p[i] - (b[i * 2] as number), (b[i * 2 + 1] as number) - p[i]) < r * 0.6));
      for (let i = fr; i <= last && !seen; i += 3) { const e = camAt(i / 30).p, v = [e.x - p[0], e.y - p[1], e.z - p[2]], l = Math.hypot(...v); seen = (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) / l > 0.2; }
      if (!seen && !round) out.push({kind: 'effect', key, f: fr, msg: `nobody sees the ${c.kind} at ${where}: the camera looks along that side of the wall for as long as it is there. Turn the camera at least 25 degrees toward it (az), afterwards is enough; or strike nearer to the edge, the mark goes round the corner`}); } }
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
export const actBlows = () => blowsIn((f) => stage(f).people, solidsAt, TOTAL);
/** a blow nobody hears: the same for `hits` */
export function silentHits(): Issue[] {
  const p = `src/videos/${actId()}/sound.json`; if (!existsSync(p)) return [];
  const J = JSON.parse(readFileSync(p, 'utf8')) as {hits?: unknown; sfx?: [string, ...unknown[]][]}; if (J.hits !== undefined) return [];
  const heard = new Set((J.sfx ?? []).map((s) => s[0])), at = hitSounds(effectOn() ? actCues() : [], actBlows()).filter((s) => s.kind === 'impact'), mute = new Map<string, number>(); let i = 0;
  for (let fr = 0; fr < TOTAL && i < at.length; fr++) while (i < at.length && storyF(fr / 30) >= at[i].f0) { const shot = setupAt(fr / 30).shot; if (!heard.has(shot) && !mute.has(shot)) mute.set(shot, fr); i++; }
  const list = [...mute.keys()]; if (!list.length) return [];
  return [{kind: 'effect', key: list[0], f: mute.get(list[0])!, msg: `blows without a sound in ${list.slice(0, 5).map((s) => `'${s}'`).join(', ')}${list.length > 5 ? ` and ${list.length - 5} more shots` : ''}: "hits": true in sound.json gives each its whoosh and its contact ("hits": false = meant; lab/sound/README.md)`}];
}
/** the other gates see a posed person upright, with his arms down. Here with the body he is drawn with: a hand inside something solid; a framed head that ducks or leans out of the picture (while no effect runs; effectIssues has those) */
export function handIssues(): Issue[] {
  const out: Issue[] = [], runs = new Map<string, {n: number; deep: number; i: Issue}>(); const heads = new Map<string, Issue[]>(), cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), fx = effectOn() ? actCues() : []; if (!labOn()) return out;
  const done = (k: string) => { const r = runs.get(k)!; if (r.n >= 3) out.push({...r.i, msg: `${r.i.msg} (${r.deep.toFixed(2)} m, ${r.n} frames): stop it there (target: on punchCombo), or let him stand further back`}); runs.delete(k); };
  for (let fr = 0; fr < TOTAL; fr++) { const f = Math.round(storyF(fr / 30)), now = new Set<string>(), S = solidsAt(f);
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
const THROUGH = 2;   // frames a beam may be past the middle of a body: the contact itself
/** beams that go through people and walls, or come out of the body of the one who throws them */
function beamsThrough(E: Cue[]): Issue[] {
  const out: Issue[] = [], stop = beamsStop(), runs = new Map<string, {n: number; i: Issue}>(), cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), v = new THREE.Vector3(), scr = (p: number[]) => { v.set(p[0], p[1], p[2]).project(cam); return {x: v.x, y: v.y, on: v.z < 1}; };
  const beams = E.filter((c): c is Beam => c.kind === 'beam'); if (!beams.length) return out; const note = (id: string, i: Issue) => { const r = runs.get(id); if (r) r.n++; else runs.set(id, {n: 1, i}); };
  const fix = stop ? "somebody or something came into it after it had stopped further on: keep the way free, end it earlier, or pierce: true when it is meant" : "BEAM_HITS = 'stop' in format.ts lets every beam end at what it hits (lab/effect/README.md, \"What a beam hits\"); pierce: true on the move when it is meant";
  for (let fr = 0; fr < TOTAL; fr++) { const f = Math.round(storyF(fr / 30)), on = beams.filter((c) => live(c, f)); if (!on.length) continue; const P = stage(f).people, key = setupAt(fr / 30).shot, cc = camAt(fr / 30); applyCam(cam, cc); cam.updateMatrixWorld();
    for (const c of on) { const {a, u, L} = lineOf(c, f), H = L * Math.min(1, (f - c.f0 + 1) / (c.reach ?? 6)), T = c.tail === undefined ? 0 : Math.max(0, H - c.tail), R = c.width ?? 0.2, me = casterOf(c, P, f), id = `${E.indexOf(c)}|`;
      if (!c.pierce) { for (const p of P) { if (p === me || p.inCar || p.bg || p.extra || (p as LabPerson).lab?.hide) continue; const m = meets(a, u, p.who, p.p, R); if (m && H > m.mid && T < m.mid) note(id + p.who, {kind: stop ? 'EFFECT' : 'effect', key, f: fr, msg: `a beam goes through ${p.who}: ${fix}`}); }
        for (const b of solidsAt(f)) { const m = enters(a, u, b); if (m && H > m.s + 0.15 && T < m.s) note(id + b[6], {kind: stop ? 'EFFECT' : 'effect', key, f: fr, msg: `a beam goes through '${b[6]}': ${fix}`}); } }
      if (me && !me.inCar && c.tail === undefined && f === Math.max(0, Math.ceil(c.f0) + 2)) { const h = Math.hypot(u[0], u[2]) || 1, ahead = ((a[0] - me.p[0]) * u[0] + (a[2] - me.p[2]) * u[2]) / h, min = 0.12 * (LOOKS[me.who].scale ?? 1); if (ahead < min) out.push({kind: 'effect', key, f: fr, msg: `a beam starts inside ${me.who} (${ahead.toFixed(2)} m in front of the middle of the body, min ${min.toFixed(2)}): start it at the hands, at: handAt(clip, 'both', [0.2, 0, 0.04]); beamMove does`}); }
      if (stop && !c.pierce) for (const p of P) { if (!p.extra) continue; const q = charPts(p, f, cc.p), z = q.head.distanceTo(cc.p), l = scr(q.cheekL.toArray()), r = scr(q.cheekR.toArray()), w = Math.abs(r.x - l.x) * 0.35, x0 = (l.x + r.x) / 2, top = scr(q.top.toArray()).y, ft = scr(q.feet.toArray()).y; if (!l.on || Math.abs(x0) > 1) continue; let hit = false;
        for (let i = 0; i <= 24 && !hit; i++) { const s = T + (H - T) * i / 24, w3 = [a[0] + u[0] * s, a[1] + u[1] * s, a[2] + u[2] * s], e = Math.hypot(w3[0] - cc.p.x, w3[1] - cc.p.y, w3[2] - cc.p.z); if (e > z) continue; const m = scr(w3), h = R * cam.projectionMatrix.elements[5] / e * 0.6; hit = m.on && Math.abs(m.x - x0) < w && m.y + h > ft && m.y - h < top; }
        if (hit) note(id + p.who + '~', {kind: 'effect', key, f: fr, msg: `a beam is drawn across ${p.who}, who stands behind it: it looks as if it went through him. Let the crowd find his place (count instead of at), or put him on the side of the one who throws it`}); } } }
  for (const [k, r] of runs) if (r.n > (k.endsWith('~') ? 11 : THROUGH)) out.push({...r.i, msg: `${r.i.msg} (${r.n} frames)`});
  return out;
}
const WASH = 2.6;   // summed light strength on a face above which its drawing turns to flat colour
export function effectIssues(): Issue[] {
  const E = actCues(), out: Issue[] = []; if (!E?.length || !effectOn()) return out;
  const hard = (f: number, msg: string) => out.push({kind: 'EFFECT', key: 'cue', f: Math.round(f), msg});
  for (const c of E) if (!(c.f1 > c.f0)) hard(c.f0, `${c.kind} ends (${c.f1}) before it starts (${c.f0})`);
  const hits = E.filter((c) => c.kind === 'shock' && c.impact).map((c) => c.f0).sort((a, b) => a - b);
  hits.forEach((f, i) => { if (i && f - hits[i - 1] < 10) hard(f, `impact frames ${Math.round(f - hits[i - 1])} frames apart (min 10): that strobes`); });
  out.push(...brokenByCuts(E), ...silentPower(E), ...poweredWalk(E), ...decalSeats(E), ...beamsThrough(E));
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), runs = new Map<string, Issue[]>(), full = new Set<string>(), eye = new THREE.Vector3();
  const soft = (key: string, f: number, id: string, msg: string, kind = 'effect') => { const k = key + id; if (!runs.has(k)) runs.set(k, []); runs.get(k)!.push({kind, key, f, msg}); };
  for (let fr = 0; fr < TOTAL; fr++) {
    const f = Math.round(storyF(fr / 30)), on = E.filter((c) => live(c, f)); if (!on.length) continue;
    for (const [name, kinds, n] of [['decals', MARKS, MAX.decal], ['hazes', ['haze'], MAX.haze], ['shock rings', ['shock'], MAX.ring]] as [string, string[], number][]) {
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
