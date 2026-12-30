// Gate EXTRA: the extras of a story (core/crowd.ts). They are characters: LOGIC FLOOR CAMFACE OCCL FGBLOCK EDGE FLICKER STILL STIFF check them like
// anybody. This gate holds them to their part. The rules and the reasons: skill/rilsmotion/references/extras.md
//   EXTRA (hard)  no story reason (`why`); more in the picture than it bears; one as big as the cast; in front of somebody of the cast; people of a take that change without a cut
//   extra (soft)  a row like an audience; a reaction that goes on too long; staged but never seen; background people without a reason in an older act
//   SCRIPT / ACTION for what the narrator says about people: check_story.ts (PEOPLE, DOES in lexicon.ts)
import * as THREE from 'three';
import {applyCam, ASPECT, camAt, charPts, setupAt, storyF} from '../camera/camera';
import {TOTAL} from '../core/clock';
import {mostExtras} from '../core/crowd';
import {stage} from '../core/staging';
import type {LabPerson} from '../lab/motion/clips';
import type {PersonP} from '../chars/rig';

type Issue = {kind: string; key: string; f: number; msg: string};
export const SIZE_MAX = 0.85, SHARE_MAX = 0.15, REACT_MAX = 75;   // face height against the biggest face of the cast; share of the frame they cover together; frames of one reaction
type Box = [number, number, number, number];
const hit = (a: Box, b: Box) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2])), size = (a: Box) => (a[1] - a[0]) * (a[3] - a[2]), clip = (a: Box): Box => a.map((x) => Math.max(-1, Math.min(1, x))) as Box;
export const extraStats: Record<string, number> = {people: 0, size: 0, share: 0};
export function extraIssues(): Issue[] {
  const out: Issue[] = [], runs = new Map<string, Issue[]>(), once = new Set<string>(), cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), wide = ASPECT > 1;
  const run = (kind: string, key: string, f: number, id: string, msg: string) => { const k = `${kind}|${key}|${id}`; if (!runs.has(k)) runs.set(k, []); runs.get(k)!.push({kind, key, f, msg}); };
  const staged = new Map<string, {n: number; seen: number; f: number}>();
  let last: {shot: string; at: Map<string, {x: number; z: number; mood: string}>} | null = null; const busy = new Map<string, number>();
  for (let fr = 0; fr < TOTAL; fr += 2) {
    const rt = fr / 30, f = storyF(rt), st = stage(f), all = st.people as PersonP[], X = all.filter((p) => p.extra), S = setupAt(rt) as ReturnType<typeof setupAt> & {moving?: boolean};
    if (!X.length) { last = null; continue; }
    const c = camAt(rt); applyCam(cam, c); cam.updateMatrixWorld(); const fw = cam.getWorldDirection(new THREE.Vector3()), shot = c.shot;
    for (const p of X) if ((p.extra!.why ?? '').trim().length < 12 && !once.has(shot + p.who)) { once.add(shot + p.who); out.push({kind: 'EXTRA', key: shot, f: fr, msg: `${p.extra!.role ?? p.who} has no story reason: say in \`why\` what the story needs him for, or leave him out`}); }
    const see = (p: PersonP) => { const q = charPts(p, f, c.p), P = (v: THREE.Vector3) => v.clone().project(cam), h = P(q.head), l = P(q.cheekL).x, r = P(q.cheekR).x, z = q.head.clone().sub(c.p).dot(fw), hw = Math.abs(r - l) / 2, t = P(q.top).y, ch = P(q.chin).y, ft = P(q.feet).y;
      return {p, z, eye: q.eyes, face: [h.x - hw, h.x + hw, ch, t] as Box, body: [h.x - hw * 0.75, h.x + hw * 0.75, ft, ch] as Box, on: z > 0.2 && Math.abs(h.x) < 1 && Math.abs(h.y) < 1}; };
    const cast = all.filter((p) => !p.extra && !p.bg && !p.inCar).map(see), ex = X.map(see), on = ex.filter((e) => e.on), seen = cast.filter((e) => e.on);
    for (const e of ex) { const k = `${shot}|${e.p.extra!.role ?? e.p.who}`, s = staged.get(k) ?? {n: 0, seen: 0, f: fr}; s.n++; if (e.on) s.seen++; staged.set(k, s); }
    // one crowd per take: nobody appears, vanishes or changes his place inside it
    const now = new Map(X.map((p) => [p.who as string, {x: p.p[0], z: p.p[2], mood: p.extra!.mood}]));
    if (last && last.shot === shot) for (const [who, a] of last.at) { const b = now.get(who); if (!(b ? Math.hypot(a.x - b.x, a.z - b.z) > 0.8 : a.mood !== 'flee')) continue; const v = new THREE.Vector3(a.x, 1, a.z).project(cam);
      if (v.z < 1 && Math.abs(v.x) < 1 && !once.has(shot + who + 'gone')) { once.add(shot + who + 'gone'); out.push({kind: 'EXTRA', key: shot, f: fr, msg: `${who} ${b ? 'is suddenly somewhere else' : 'vanishes'} inside one take: give all beats of a take the same extras (a cut may change them, 'flee' lets them run off)`}); } }
    last = {shot, at: now};
    // one reaction does not go on for ever
    for (const p of X) { const l = (p as LabPerson).lab, n = l && l.k > 0.5 && p.extra!.mood !== 'flee' ? (busy.get(p.who) ?? 0) + 2 : 0; busy.set(p.who, n); if (n > REACT_MAX && !once.has(shot + p.who + 'long')) { once.add(shot + p.who + 'long'); out.push({kind: 'extra', key: shot, f: fr, msg: `${p.who} covers up for more than ${(REACT_MAX / 30).toFixed(1)} s: a reaction is short, then he watches`}); } }
    if (S.moving || !on.length) continue;
    const tall = Math.max(0, ...seen.map((e) => (e.face[3] - e.body[2]) / 2)), times = Math.max(...X.map((p) => p.extra!.times)), most = Math.round(times * mostExtras(tall, wide, S.s.size));
    extraStats.people = Math.max(extraStats.people, on.length);
    if (on.length > most) run('EXTRA', c.key, fr, 'many', `${on.length} extras in the picture, it bears ${most} (${tall ? `the cast stands ${Math.round(tall * 100)} % of the frame high` : S.s.size}): fewer, or a wider shot`);
    const big = Math.max(0, ...seen.map((e) => e.face[3] - e.face[2]));
    if (big) for (const e of on) { const k = (e.face[3] - e.face[2]) / big; extraStats.size = Math.max(extraStats.size, k); if (k > SIZE_MAX) run('EXTRA', c.key, fr, e.p.who + 'big', `${e.p.who} is ${Math.round(k * 100)} % as big as the cast (max ${SIZE_MAX * 100} %): move him back`); }
    const share = on.reduce((a, e) => a + size(clip(e.face)) + size(clip(e.body)), 0) / 4; extraStats.share = Math.max(extraStats.share, share);
    if (share > SHARE_MAX * Math.max(1, times)) run('EXTRA', c.key, fr, 'share', `the extras cover ${Math.round(share * 100)} % of the frame (max ${SHARE_MAX * 100} %)`);
    for (const e of on) for (const q of seen) if (e.z < q.z && (hit(e.face, q.face) + hit(e.body, q.face) > 0.03 * size(q.face) || hit(e.face, q.body) + hit(e.body, q.body) > 0.1 * size(q.body))) run('EXTRA', c.key, fr, e.p.who + q.p.who, `${e.p.who} stands in front of ${q.p.who}`);
    if (on.length > 3) for (const a of on) { const row = on.filter((b) => Math.abs(b.p.p[2] - a.p.p[2]) < 0.25).length; if (row > 3) { run('extra', c.key, fr, 'row', `${row} extras in one row: that reads as an audience, spread them in depth`); break; } }
  }
  for (const [k, s] of staged) if (!s.seen && s.n > 5) { const [shot, who] = k.split('|'); out.push({kind: 'extra', key: shot, f: s.f, msg: `${who} is staged but never in the picture`}); }
  for (const l of runs.values()) if (l.length >= 5) out.push(...l);
  return out;
}
