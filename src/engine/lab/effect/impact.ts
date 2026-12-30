// LAB effects: a blow that lands. One call gives the layers of a heavy anime hit as plain cues (flash, double ring, sparks and chips, streaks, burst, light), all scaled by `force`, and the mark it leaves.
//   impact({f, at, n, force, on, decal})     one contact
//   impactOf(clip, {...})                    every blow of a move of lab/motion/moves.ts: where, when and how hard come from the clip
//   impactKicks(EFFECTS)                     the camera bump of each, for KICKS in takes.ts
// Numbers and pictures: README.md "A blow that lands".
import type {Solid} from '../../check/solid';
import {realOf, type V3} from '../../core/clock';
import type {Blow, Clip} from '../motion/clips';
import {labOn} from '../motion/flag';
import {cl, type Cue} from './cues';
import {effectOn} from './flag';

export type ImpactO = {
  f: number; at: V3;
  force?: number;                                   // 0.5 a jab, 1 a heavy blow (default), 1.5 the last one of the story
  n?: V3;                                           // the way the surface faces (default: from `on`, else to the camera)
  on?: Solid | Solid[] | 'ground';                  // what is hit: a box of solids.ts (or its slices), or the ground under `at`
  decal?: 'burn' | 'crack' | 'scorch' | false;      // the mark that stays: glowing cracks that cool to soot, a crater of cracks, blown soot (default with `on`: crack)
  stay?: number;                                    // story frame until which the mark stays as it is (default: 6 s after the blow; TOTAL = for good). Then it goes in `fade` frames (60)
  fade?: number; radius?: number;                   // of the mark; radius in m
  color?: string; seed?: number;
  streaks?: boolean;                                // lines from the edge of the picture (default from force 0.7 on)
  freeze?: boolean;                                 // the 2 two-tone frames: once per scene
};
/** the side of a solid nearest to a point: the point on it, and the way it faces. A blow comes along x, so its sides count before top and front (`n` = say it yourself) */
export function faceNear(on: Solid | Solid[], at: V3, n?: V3): {p: V3; n: V3} {
  const L = typeof on[0] === 'number' ? [on as Solid] : on as Solid[], C: {p: V3; n: V3; d: number}[] = [];
  for (const b of L) for (const k of [0, 1, 2]) for (const s of [-1, 1]) { const q = at.map((v, i) => Math.min(b[i * 2 + 1] as number, Math.max(b[i * 2] as number, v))) as V3, m: V3 = [0, 0, 0]; q[k] = b[k * 2 + (s > 0 ? 1 : 0)] as number; m[k] = s;
    if (n && m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0.5) continue; C.push({p: q, n: m, d: Math.hypot(q[0] - at[0], q[1] - at[1], q[2] - at[2]) + (k ? 0.12 : 0)}); }
  if (!C.length) throw new Error(`impact: '${L[0]?.[6]}' has no side that faces ${JSON.stringify(n)}`); return C.sort((a, b) => a.d - b.d)[0];
}
export function impact(o: ImpactO): Cue[] {
  const k = o.force ?? 1, f = Math.round(o.f), color = o.color ?? '#ff7a1f', seed = o.seed ?? f % 97, face = o.on === 'ground' ? {p: [o.at[0], 0, o.at[2]] as V3, n: [0, 1, 0] as V3} : o.on ? faceNear(o.on, o.at, o.n) : undefined;
  const n = face?.n ?? o.n ?? [0, 0, 1], p = face?.p ?? o.at, up = Math.abs(n[1]) > 0.7, open: V3 = up ? n : [n[0], n[1], n[2] + 0.45], out = (d: number): V3 => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];   // open: a little to the camera, or a ring in profile is a line
  const C: Cue[] = [
    {kind: 'hit', f0: f, f1: f + 8 + Math.round(4 * k), at: out(0.04), n: open, color, size: 0.34 + 0.42 * k, seed},
    {kind: 'shock', f0: f, f1: f + 14 + Math.round(6 * k), at: out(0.02), n: open, color, radius: 0.6 + 0.9 * k, amp: 14 + 22 * k, force: k, seed, ...(o.freeze ? {impact: true} : {})},
    {kind: 'sparks', f0: f, f1: f + 18 + Math.round(10 * k), at: out(0.05), n, color, count: Math.round(8 + 14 * k), chips: o.on ? Math.round(4 + 10 * k) : 0, reach: 0.7 + 0.9 * k, width: 0.016 + 0.016 * k, seed},
    {kind: 'light', f0: f, f1: f + 10 + Math.round(8 * k), at: [out(0.2)[0], out(0.2)[1] + (up ? 0.2 : 0), out(0.2)[2] + 0.35], color, i: 0.7 + 0.8 * k, range: 1.8 + 1.4 * k, attack: 1, release: 8 + Math.round(6 * k)}];
  if (k >= 0.8) C.push({kind: 'sheet', f0: f + 2, f1: f + 26, at: [out(0.1)[0], Math.max(0.45 * k, p[1] + 0.05), out(0.1)[2] - 0.3], color, size: 1.15 * k, seed, sound: false},   // behind the fist
    {kind: 'sheet', f0: f + 7, f1: f + 55, at: [out(0.2)[0], Math.max(0.5 * k, p[1] - 0.1), out(0.2)[2] - 0.35], color: '#cfc6d6', size: 1.0 * k, sheet: 'smoke', on: 3, seed: seed + 5, sound: false});
  if (o.streaks ?? k >= 0.7) C.push({kind: 'streaks', f0: f, f1: f + 5 + Math.round(3 * k), at: out(0), color, hole: 0.75 + 0.25 * k, seed});
  const fade = Math.max(1, o.fade ?? 60), mark = o.decal ?? (o.on ? 'crack' : false);
  if (mark) C.push({kind: mark, f0: f + 1, f1: Math.max(f + 20, o.stay ?? f + 180) + (fade > 1 ? fade : 0), at: p, n, radius: o.radius ?? (mark === 'crack' ? 0.3 + 0.45 * k : 0.25 + 0.4 * k), grow: mark === 'crack' ? 5 : 3, hot: mark === 'scorch' ? 40 + 30 * k : 50 + 40 * k, fade, color, seed: seed + 1, cut: 'ok', ...(o.on && o.on !== 'ground' ? {solid: o.on} : {})});
  return C;
}
/** every blow of a move, as impacts. `each` changes or drops (false) one of them. Gone when the motion lab is off, like the move */
export function impactOf(clip: Clip | Clip[], o: Partial<ImpactO> & {each?: (b: Blow, i: number) => Partial<ImpactO> | false} = {}): Cue[] {
  const {each, ...all} = o; return (Array.isArray(clip) ? clip : [clip]).flatMap((c) => c.blows ?? []).flatMap((b, i) => { const x = each?.(b, i); if (x === false) return [];
    return impact({f: b.f, at: b.at, force: b.force, ...(all.on ? {} : {n: [b.taken ? b.dir : -b.dir, 0, 0] as V3}), ...all, ...x}); }).map((c) => ({...c, body: true}));
}
/** camera bumps of the impacts, for KICKS. A move whose own labKicks are in there too needs only one of the two */
export const impactKicks = (cues: Cue[]) => (effectOn() ? cues : []).filter((c) => c.kind === 'shock' && c.force !== undefined && (!c.body || labOn())).map((c) => ({t: realOf(c.f0 / 30), a: 6 + 16 * cl(c.force!, 0, 1.6), z: 0.008 + 0.018 * cl(c.force!, 0, 1.6)}));
