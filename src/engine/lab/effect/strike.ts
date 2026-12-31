// LAB effects: a beam stops at what it hits. In an act with `export const BEAM_HITS = 'stop'` (format.ts; the template has it) every beam cue ends at the body of the first person of the cast, at the first
// box of SOLIDS or at the ground on its way, makes an impact there, and whoever it hits is knocked back (or braces himself). `pierce: true` on the cue: it goes through on purpose.
//   actCues()             the EFFECTS of the act as they are drawn, heard and checked: beams cut to length, their impacts added
//   struck(people, f)     the people of a story frame with what the beams do to them: core/staging.ts puts everybody through it
// Everything is read from the act's own staging (castAt: before any reaction), so the answer does not depend on who asks first. Numbers and pictures: README.md "What a beam hits".
import * as FORMAT from '@story/format';
import * as STAGE from '@story/stage';
import {same} from '../../chars/costume';
import {LOOKS} from '../../chars/charparts';
import type {PersonP} from '../../chars/rig';
import type {Solid} from '../../check/solid';
import {TOTAL, type V3} from '../../core/clock';
import {castAt, crowdSince} from '../../core/crowd';
import {logicSolidsAt, solidsAt} from '../../core/solids';
import type {LabPerson} from '../motion/clips';
import {labOn} from '../motion/flag';
import {type Beat, type MoveClip, pose, POSES} from '../motion/moves';
import {type Beam, type Cue, cl, pos, sm} from './cues';
import {effectOn} from './flag';
import {impact} from './impact';

/** format.ts of the act: `export const BEAM_HITS = 'stop'`. Left out = a beam is as long as it says, through everybody: an act made before this keeps its picture */
export const beamsStop = (): boolean => (FORMAT as {BEAM_HITS?: string}).BEAM_HITS === 'stop';

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V3, b: V3): V3 => add(a, b, -1), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** half the width of a body at height y above his feet (0 = nothing there): legs and body, head, hat */
export function halfAt(who: PersonP['who'], y: number): number {
  const L = LOOKS[who], S = L.scale ?? 1, hk = L.headK ?? 1, head = S * (0.885 + 0.205 * hk), r = 0.26 * hk * S; if (y < 0 || y > head + r * 1.15) return 0;
  return y > head - r ? 0.258 * hk * S : 0.2 * Math.max(1, (L.wide ?? 1) * 0.84) * S;
}
/** along the ray a + u * s (u of length 1): where a beam of radius R meets the body of somebody who stands at p, and where the middle of him is. Only its core counts, a glow that brushes him does not */
export function meets(a: V3, u: V3, who: PersonP['who'], p: V3, R: number): {s: number; mid: number} | null {
  const h2 = u[0] ** 2 + u[2] ** 2; if (h2 < 0.02) return null;
  const mid = ((p[0] - a[0]) * u[0] + (p[2] - a[2]) * u[2]) / h2; if (mid <= 0) return null;
  const y = a[1] + u[1] * mid - p[1], r = Math.max(halfAt(who, y), halfAt(who, y - R * 0.6), halfAt(who, y + R * 0.6)); if (!r) return null;
  const q = Math.hypot(a[0] + u[0] * mid - p[0], a[2] + u[2] * mid - p[2]); if (q > r + R * 0.5) return null;
  return {s: Math.max(0, mid - Math.sqrt(Math.max(0, r * r - Math.min(q, r * 0.9) ** 2) / h2)), mid};
}
/** where the ray enters a box, and the side it enters by. Null when it misses, or starts inside */
export function enters(a: V3, u: V3, b: Solid): {s: number; n: V3} | null {
  let t0 = 0, t1 = 1e9, n: V3 = [0, 0, 0];
  for (const i of [0, 1, 2]) { const lo = b[i * 2] as number, hi = b[i * 2 + 1] as number; if (Math.abs(u[i]) < 1e-9) { if (a[i] < lo || a[i] > hi) return null; continue; }
    const x = (lo - a[i]) / u[i], y = (hi - a[i]) / u[i]; if (Math.min(x, y) > t0) { t0 = Math.min(x, y); n = [0, 0, 0]; n[i] = -Math.sign(u[i]); } t1 = Math.min(t1, Math.max(x, y)); if (t0 > t1) return null; }
  return t0 > 0 ? {s: t0, n} : null;
}
/** the line of a beam in frame f: from, direction, full length */
export const lineOf = (c: Beam, f: number): {a: V3; u: V3; L: number} => { const a = pos(c.at, f), d = sub(pos(c.to, f), a), L = Math.hypot(...d) || 1e-6; return {a, u: [d[0] / L, d[1] / L, d[2] / L], L}; };
/** who throws it: `by`, or whoever stands at its start */
export function casterOf(c: Beam, people: PersonP[], f = c.f0): PersonP | undefined {
  if (c.by) return people.find((p) => same(p.who, c.by!)); const a = pos(c.at, f);
  return people.filter((p) => Math.hypot(p.p[0] - a[0], p.p[2] - a[2]) < 0.75).sort((p, q) => Math.hypot(p.p[0] - a[0], p.p[2] - a[2]) - Math.hypot(q.p[0] - a[0], q.p[2] - a[2]))[0];
}
type Contact = {c: Beam; f: number; at: V3; n: V3; u: V3; force: number; who?: PersonP['who']; solid?: Solid | 'ground'; until: number};
type Reaction = {who: PersonP['who']; f0: number; end: number; until: number; run: number; clip?: MoveClip; p: V3; hold: boolean};
const there = (p: PersonP) => !p.inCar && !p.bg && !(p as LabPerson).lab?.hide;
/** the first frame in which the head of a beam reaches something, and what */
function contact(c: Beam): Contact | null {
  const R = c.width ?? 0.2, reach = c.reach ?? 6, force = c.hit?.force ?? cl((c.tail === undefined ? 6.5 : 5) * R, 0.45, 1.4);
  for (let f = Math.max(0, Math.ceil(c.f0)); f < Math.min(c.f1, TOTAL); f++) { const {a, u, L} = lineOf(c, f), H = L * cl((f - c.f0 + 1) / reach), P = castAt(f), me = casterOf(c, P, f); let s = H, hit: Omit<Contact, 'c' | 'f' | 'at' | 'u' | 'force' | 'until'> | null = null;
    for (const p of P) { if (p === me || !there(p)) continue; const m = meets(a, u, p.who, p.p, R); if (m && m.s <= s) { s = m.s; hit = {who: p.who, n: [-u[0], -u[1], -u[2]]}; } }
    for (const b of solidsAt(f)) { const m = enters(a, u, b); if (m && m.s <= s) { s = m.s; hit = {solid: b, n: m.n}; } }
    if (u[1] < -0.02 && a[1] > 0 && a[1] / -u[1] <= s) { s = a[1] / -u[1]; hit = {solid: 'ground', n: [0, 1, 0]}; }
    if (hit) return {...hit, c, f, at: add(a, u, s), u, force, until: c.tail === undefined ? c.f1 : f + 1}; }
  return null;
}
/** how far he can be pushed before he stands in a wall or in somebody else */
function room(who: PersonP['who'], p: V3, d: V3, want: number, f: number): number {
  const S = logicSolidsAt(f), O = castAt(f).filter((q) => !same(q.who, who) && there(q)); let m = 0;
  for (; m < want; m += 0.05) { const x = p[0] + d[0] * (m + 0.05), z = p[2] + d[2] * (m + 0.05); if (S.some((b) => x > b[0] - 0.25 && x < b[1] + 0.25 && z > b[4] - 0.25 && z < b[5] + 0.25 && b[2] < p[1] + 1 && b[3] > p[1] + 0.1) || O.some((q) => Math.hypot(q.p[0] - x, q.p[2] - z) < 0.5)) break; }
  return Math.min(m, want);
}
const BRACED = {side: {...POSES.guard.side, lean: 0.24, fL: [0.24, 0, 0.1] as V3, fR: [-0.3, 0, -0.2] as V3, hip: 0.29}}, GIVES = {side: {...POSES.guard.side, lean: -0.16, fL: [0.24, 0, 0.3] as V3, fR: [-0.26, 0, -0.2] as V3, hd: 0.05}};
/** what a row of contacts does to one person: shots shortly after each other are one reaction that jolts again */
function reaction(L: Contact[]): Reaction {
  const k0 = L[0], base = castAt(k0.f).find((p) => same(p.who, k0.who!))! as LabPerson, hold = L.every((k) => k.c.hit?.react === 'hold'), until = Math.max(...L.map((k) => k.until)), r = {who: base.who, f0: k0.f, until, run: crowdSince(k0.f), p: base.p, hold};
  if (L.every((k) => k.c.hit?.react === false) || !labOn() || (base.lab && base.lab.k > 0.5)) return {...r, end: k0.f};   // the act plays it itself
  const side = Math.abs(k0.u[0]) >= Math.abs(k0.u[2]), dir = (k0.u[0] > 0 ? -1 : 1) as 1 | -1, view = side ? 'side' as const : k0.u[2] > 0 ? 'back' as const : 'front' as const, away: V3 = side ? [-dir, 0, 0] : [0, 0, Math.sign(k0.u[2])];
  const want = L.reduce((a, k) => a + (k.c.tail === undefined ? 0.5 : 0.18) * k.force, 0), far = hold ? 0 : room(base.who, base.p, away, want, k0.f), B: Beat[] = []; let gone = 0;
  if (hold) B.push({to: BRACED, ease: 'snap', in: 3, over: 0.15, hold: Math.max(6, until - k0.f - 3), tremble: 0.007});
  else L.forEach((k, i) => { const next = L[i + 1]?.f ?? 1e9, share = far * (k.c.tail === undefined ? 0.5 : 0.18) * k.force / (want || 1), D = Math.min(next, k.until) - k.f;
    B.push({to: 'recoil', ease: 'snap', in: 2, over: 0.2, hold: Math.max(0, Math.min(4, next - k.f - 2)), go: -(gone + share * 0.4), expr: 'shock', blow: false});
    if (D > 16) { B.push({to: GIVES, ease: 'ease', in: 5, go: -(gone + share * 0.5), expr: 'closed'}, {to: GIVES, ease: 'ease', in: D - 13, hold: 2, go: -(gone + share)}); }   // the beam keeps pushing: he slides
    else if (next > 1e8) B.push({to: GIVES, ease: 'ease', in: 7, hold: 4, go: -(gone + share)}); gone += share; });
  B.push({to: 'rest', ease: 'ease', in: 10, hold: 2, go: hold ? 0 : -far, ...(hold ? {} : {expr: 'worried'})});
  const clip = pose(base.who, base.p, k0.f, B, {view, dir, from: 'rest'}); return {...r, clip, end: clip.f1};
}
type Solved = {cues: Cue[]; contacts: Contact[]; reactions: Reaction[]};
let solved: Solved | undefined, solving = false;
const raw = (): Cue[] => (STAGE as {EFFECTS?: Cue[]}).EFFECTS ?? [];
function solve(): Solved {
  if (solved) return solved; const none: Solved = {cues: raw(), contacts: [], reactions: []}; if (solving) return none; if (!effectOn() || !beamsStop()) return solved = none;
  solving = true;
  try {
    const hits = new Map<Cue, Contact>(); for (const c of raw()) if (c.kind === 'beam' && !c.pierce && !(c.body && !labOn())) { const k = contact(c); if (k) hits.set(c, k); }
    const rows: Contact[][] = []; for (const k of [...hits.values()].filter((k) => k.who).sort((a, b) => a.f - b.f)) { const r = rows.find((r) => same(r[0].who!, k.who!) && k.f - Math.max(...r.map((x) => x.until)) < 14); if (r) r.push(k); else rows.push([k]); }
    const reactions = rows.map(reaction);
    /** how far the one it hit has gone since then: the end of the beam stays on him */
    const drift = (k: Contact, f: number): V3 => { if (!k.who || f <= k.f) return [0, 0, 0]; const p0 = castAt(k.f).find((p) => same(p.who, k.who!)), p1 = castAt(f).find((p) => same(p.who, k.who!)); if (!p0 || !p1) return [0, 0, 0]; const a = move(reactions, k.who, k.f), b = move(reactions, k.who, f); return add(sub(p1.p, p0.p), sub(b, a)); };
    const cues = raw().flatMap((c): Cue[] => { const k = hits.get(c); if (!k || c.kind !== 'beam') return [c]; const fly = c.tail !== undefined, h = c.hit ?? {}, solid = k.solid, color = c.color, own = c.body ? {body: true} : {};
      const to = (f: number): V3 => { const l = lineOf(c, f); return add(l.a, l.u, Math.max(0.05, dot(sub(add(k.at, drift(k, f)), l.a), l.u))); };
      const cut: Beam = {...c, to, reach: Math.max(1, k.f - c.f0 + 1), stop: k.f, ...(fly ? {f1: k.f + 1, release: 1} : {})};
      const land = impact({f: k.f, at: solid ? k.at : add(k.at, k.u, -0.08), force: k.force, color, seed: (c.seed ?? 0) + 3, ...(solid ? {on: solid, n: k.n, decal: h.decal ?? 'burn', stay: h.stay} : {n: k.n, decal: false})})
        .map((x): Cue => ({...x, ...own, ...(c.cut ? {cut: c.cut} : {}), ...(x.force !== undefined ? {landed: solid ? 'solid' as const : 'body' as const} : {}), ...(c.sound === false ? {sound: false as const} : {})}));
      // while it stands on him it keeps splashing: sparks thrown back along the shaft, a smaller flash now and then
      const at = (f: number) => to(f), splash: Cue[] = []; if (!fly) for (let f = k.f + 8, i = 0; f < c.f1 - 8; f += 7, i++) splash.push({kind: 'sparks', f0: f, f1: f + 12, at, n: k.n, color, count: Math.round(5 + 4 * k.force), reach: 0.5 + 0.35 * k.force, width: 0.02, seed: i * 3 + 1, sound: false, ...own}, ...(i % 2 ? [] : [{kind: 'hit' as const, f0: f, f1: f + 6, at, n: add(k.n, [0, 0, 0.45]), color, size: 0.3 + 0.2 * k.force, seed: i, sound: false as const, ...own}]));
      return [cut, ...land, ...splash]; });
    return solved = {cues, contacts: [...hits.values()], reactions};
  } finally { solving = false; }
}
/** the metres somebody has been pushed by frame f. He stays there until the next take: a cut may put him back, a picture that runs on may not */
function move(R: Reaction[], who: PersonP['who'], f: number): V3 { let d: V3 = [0, 0, 0]; for (const r of R) if (r.clip && f > r.f0 && same(r.who, who) && crowdSince(f) === r.run) d = add(d, sub(r.clip.pos(Math.min(f, r.clip.f1)), r.p)); return d; }
export const pushedBy = (who: PersonP['who'], f: number): V3 => (effectOn() && beamsStop() ? move(solve().reactions, who, f) : [0, 0, 0]);
export const actCues = (): Cue[] => solve().cues;
export const contacts = (): readonly Contact[] => solve().contacts;

const OUT = 0.95, AHEAD = 16;   // metres an extra keeps from the line of a beam; frames before the release in which he gets out of its way
export function struck<T extends PersonP>(people: T[], f: number): T[] {
  if (!effectOn() || !beamsStop() || !labOn()) return people; const {cues, reactions} = solve(); if (solving) return people; const run = crowdSince(f);
  const beams = cues.filter((c): c is Beam => c.kind === 'beam' && f > c.f0 - AHEAD && c.f0 >= run - 1), hit = reactions.filter((r) => r.clip && f >= r.f0 && r.run === run); if (!beams.length && !hit.length) return people;
  return people.map((p): T => {
    if (p.extra) { let q = p.p, k = 0; for (const c of beams) { const g = Math.min(c.f1 - 1, c.f0 + (c.reach ?? 6)), l = lineOf(c, g), t = cl(((q[0] - l.a[0]) * l.u[0] + (q[2] - l.a[2]) * l.u[2]) / (l.u[0] ** 2 + l.u[2] ** 2 || 1), 0, l.L), dx = q[0] - l.a[0] - l.u[0] * t, dz = q[2] - l.a[2] - l.u[2] * t, D = Math.hypot(dx, dz); if (D >= OUT || !halfAt(p.who, l.a[1] + l.u[1] * t - q[1])) continue;
        const w = sm((f - c.f0 + AHEAD) / (AHEAD - 2)), n: V3 = D > 0.05 ? [dx / D, 0, dz / D] : [Math.abs(l.u[2]), 0, -Math.abs(l.u[0])]; q = add(q, n, (OUT - D) * w); k = Math.max(k, Math.sin(Math.PI * w)); }
      if (q === p.p) return p; const gone = {...p, p: [q[0], q[1], q[2]] as V3}; return k > 0.02 && !(p as unknown as LabPerson).lab ? {...gone, view: 'front', expr: 'shock', talk: false, over: {sq: 1 + 0.05 * k, dip: 0, piv: 0, vy: 0}} as T : gone; }   // he jumps out of the way; what he does then is reactTo's business
    const R = hit.filter((r) => same(r.who, p.who)); if (!R.length) return p; const d = move(reactions, p.who, f), at = add(p.p, d), r = R[R.length - 1], c = r.clip!, own = (p as unknown as LabPerson).lab, w = 1 - sm((f - c.f1) / 8);
    if (w < 0.01 || f > r.until + 2 && own && own.k > 0.5) return {...p, p: at};   // over, or the act has its next move
    const l = c.at(f), sh = !r.hold && f < r.until ? 0.007 * (Math.floor((f + 0.5) / 2) % 2 ? 1 : -1) : 0, m = l.lab; return {...p, ...l, ...(r.hold ? {expr: p.expr} : {}), talk: false, act: p.act, p: at, lab: {...m, sq: m.sq + sh, k: Math.min(w, cl((f - r.f0 + 1) / 2)) * m.k}} as unknown as T; });
}
