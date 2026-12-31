// ENGINE core/crowd: the extras of a story. Rules and reasons: skill/rilsmotion/references/extras.md. Nobody is here by default: an act asks for
// them beat by beat and says why. This file finds where they stand and gives them their small life in the mood of the beat.
// Where: behind the action and smaller than the cast, beside it with air in between, whole faces, clear of the props and of the path of a beam
// or a slash, through the real camera of the take. The closer the camera, the fewer fit (`mostExtras`). Worked out once per take, the same in
// renders and gates. The camera asks the staging where people are and the staging asks here: meanwhile stage() returns the cast alone.
import * as THREE from 'three';
import * as FORMAT from '@story/format';
import * as STAGE from '@story/stage';
import type {Solid} from '../check/solid';
import {blocksIn, segHits, solidsAt} from './solids';
import {cl, SH, shotAt, span, TOTAL, type V3} from './clock';
import {LOOKS} from '../chars/charparts';
import {hatSize} from '../chars/hats';
import type {PersonP} from '../chars/rig';
import {gait} from '../lab/motion/clips';
import type * as CAMERA from '../camera/camera';

type Api = Pick<typeof CAMERA, 'camAt' | 'applyCam' | 'charPts' | 'storyF' | 'setupAt' | 'propBox' | 'ASPECT'>;
let CAM: Api | null = null, busy = false;
/** camera.ts hands itself over when it loads (an import here would be a circle that breaks on load) */
export const crowdCamera = (api: Api) => { CAM = api; };
export const placing = () => busy;

/** the cast of a story frame, without the crowd: for whoever is asked by stage() itself where somebody is (an effect that follows a person, lab/effect/follow.ts).
 *  The answer never depends on who asks first */
const CAST = new Map<number, PersonP[]>();
export function castAt(f: number): PersonP[] {
  let P = CAST.get(f); if (P) return P; const was = busy; busy = true;
  try { P = ((STAGE.stage(f) as {people: PersonP[]}).people ?? []).filter((p) => !p.extra); } finally { busy = was; }
  if (CAST.size > 9000) CAST.clear(); CAST.set(f, P); return P;
}

/** ground people may stand on; y = its height; share = how much of the crowd it should take */
export type Zone = {x: [number, number]; z: [number, number]; y?: number; share?: number};
export type Spot = {who: string; p: V3};
export type Crowd = {spots: Spot[]; focus: V3; start: number};
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
type R = [number, number, number, number];   // x0 x1 y0 y1 on screen
const over = (a: R, b: R) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2]));
const area = (a: R) => (a[1] - a[0]) * (a[3] - a[2]);
type View = {m: THREE.Matrix4; at: THREE.Vector3; fw: THREE.Vector3; kx: number; ky: number; subj: number; hold: boolean; walls: Solid[]; cast: {face: R; body: R; z: number}[]; act: [number, number]; max: number};
/** the MOST extras a picture bears, from the height of the biggest cast member in it (share of the frame height). The takes' own size labels are
 *  not used: an 'FS' of one person is closer than an 'MS'. Nobody of the cast in the picture (an insert of a prop): the label decides */
export const mostExtras = (h: number, wide: boolean, size: string) => { const t = h > 0 ? h : ({ECU: 1.2, CU: 1.1, MCU: 0.8, MS: 0.6, FS: 0.45, WS: 0.36, EWS: 0.2} as Record<string, number>)[size] ?? 0.45;
  return wide ? (t > 0.95 ? 1 : t > 0.6 ? 3 : t > 0.42 ? 5 : t > 0.25 ? 8 : 11) : t > 0.95 ? 0 : t > 0.7 ? 1 : t > 0.5 ? 2 : t > 0.42 ? 3 : t > 0.25 ? 5 : 7; };
const memo = new Map<string, Crowd>();
/** the beats one crowd lasts: a new take may move everybody (the cut hides it), a take that runs on into the next beat keeps them where they are */
type Run = {from: number; to: number; f0: number; f1: number};
const runs = new Map<string, Run>();
function runOf(f: number): Run {
  const name = shotAt(f).name, old = runs.get(name); if (old) return old;
  const joined = (i: number) => { const a = span(SH[i - 1][0]), b = span(SH[i][0]); return !!(a && b && CAM) && CAM.setupAt(a[1]).shot === CAM.setupAt(b[0]).shot; };
  const i = SH.findIndex((s) => s[0] === name); let from = i, to = i; while (from > 0 && joined(from)) from--; while (to + 1 < SH.length && joined(to + 1)) to++;
  const r = {from, to, f0: SH[from][1], f1: SH[to + 1]?.[1] ?? Math.max(TOTAL, SH[to][1] + 1)}; if (CAM) runs.set(name, r); return r;
}
/** the story frame since which the people of frame f stand where they stand */
export const crowdSince = (f: number) => runOf(f).f0;

/** `want` people out of `who` (in order), as far as the picture bears them; `times` = times the usual most; `fixed` = extras the act placed itself;
 *  flee = they will run off sideways: only where the way is free. avoid = [x, z, radius] of props */
function placeCrowd(f: number, key: string, who: string[], want: number, times: number, fixed: number, flee: boolean, zones: Zone[], avoid: [number, number, number][]): Crowd {
  const run = runOf(f), none: Crowd = {spots: [], focus: [0, 1, 5], start: run.f0}; if (!CAM || busy) return none;
  const id = `${run.f0}|${key}|${want}|${times}|${fixed}|${flee}|${who.slice(0, 4)}`, old = memo.get(id); if (old) return old;
  busy = true;
  try {
    const {camAt, applyCam, charPts, storyF, setupAt, propBox, ASPECT} = CAM, [a, b] = [span(SH[run.from][0])?.[0] ?? 0, span(SH[run.to][0])?.[1] ?? 0], N = Math.max(3, Math.min(24, Math.ceil((b - a) / 0.3))), cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), v = new THREE.Vector3(), eye = new THREE.Vector3();
    const cues = ((STAGE as {EFFECTS?: {kind: string; f0: number; f1: number; at: unknown; to?: unknown; radius?: number}[]}).EFFECTS ?? []).filter((c) => c.f0 >= none.start - 1 && c.f0 < run.f1 && !['dim', 'light', 'haze'].includes(c.kind));
    const at = (p: unknown, t: number): V3 => (typeof p === 'function' ? p(t) : p) as V3, paths = cues.map((c) => { const p = at(c.at, c.f0); return [p, c.to ? at(c.to, c.f0) : p] as [V3, V3]; });
    // in an act where beams stop (BEAM_HITS) nobody stands where the picture would draw a beam across him either: far behind it he is not hit, but it looks as if it went through him
    const shafts = (FORMAT as {BEAM_HITS?: string}).BEAM_HITS === 'stop' ? cues.flatMap((c, i) => (c.kind === 'beam' ? [{l: paths[i], r: ((c as {width?: number}).width ?? 0.2) * 1.2}] : [])) : [];
    const crossed = (V: View, B: R) => shafts.some(({l: [p, q], r}) => { for (let i = 0; i <= 24; i++) { v.set(p[0] + (q[0] - p[0]) * i / 24, p[1] + (q[1] - p[1]) * i / 24, p[2] + (q[2] - p[2]) * i / 24); const z = v.clone().sub(V.at).dot(V.fw); if (z < 0.3) continue; v.applyMatrix4(V.m); if (Math.abs(v.x) < 1.1 && v.x > B[0] - r * V.kx / z && v.x < B[1] + r * V.kx / z && v.y > B[2] - r * V.ky / z && v.y < B[3] + r * V.ky / z) return true; } return false; });
    const pad = (z: number) => (cues.length ? 0.3 - 0.2 * cl((foc[1] / Math.max(1, nf) - z - 2) / 4) : 0.05);   // people who react lean and step: leave them room to the edge of the picture, the near ones more
    const views: View[] = [], foc = [0, 0], names = new Set<string>(), feet: [number, number][] = []; let nf = 0;
    for (let i = 0; i <= N; i++) { const rt = a + (b - a) * i / N, c = camAt(rt, false), s = setupAt(rt), st = STAGE.stage(storyF(rt)) as {people: PersonP[]; kota?: {cats?: {p: V3; s?: number}[]}};
      applyCam(cam, c); const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), fw = cam.getWorldDirection(new THREE.Vector3()), ky = 1 / Math.tan(c.fov * Math.PI / 360), at0 = c.p.clone();
      const P = (q: THREE.Vector3) => v.copy(q).applyMatrix4(m).clone(), act: [number, number] = [9, -9], grow = (x: number) => { act[0] = Math.min(act[0], x); act[1] = Math.max(act[1], x); };
      const cast = st.people.filter((p) => !p.bg && !p.extra).map((p) => { const q = charPts(p, storyF(rt), c.p), z = q.head.clone().sub(at0).dot(fw), hc = P(q.head), hw = q.rx * ky / ASPECT / z, t = P(q.top).y, ch = P(q.chin).y, ft = P(q.feet).y;
        names.add(p.who); feet.push([p.p[0], p.p[2]]); foc[0] += p.p[0]; foc[1] += p.p[2]; nf++; grow(hc.x - hw * 1.3); grow(hc.x + hw * 1.3);
        return {face: [hc.x - hw, hc.x + hw, ch, t] as R, body: [hc.x - hw * 0.75, hc.x + hw * 0.75, ft, ch] as R, z}; });
      for (const sub of s.s.sub) if (/^(prop|pos):/.test(sub)) { const [k, arg] = sub.split(':'), [p, h] = propBox(k, arg); for (const d of [-1, 1]) grow(P(new THREE.Vector3(p[0] + d * h[0], p[1], p[2])).x); }
      for (const [p, q] of paths) { grow(cl(P(new THREE.Vector3(...p)).x, -1, 1)); grow(cl(P(new THREE.Vector3(...q)).x, -1, 1)); }
      for (const ct of st.kota?.cats ?? []) feet.push([ct.p[0], ct.p[2]]);
      views.push({m, at: at0, fw, kx: ky / ASPECT, ky, subj: c.anchor.clone().sub(c.p).dot(fw), hold: !s.moving, walls: solidsAt(storyF(rt)), cast, act, max: s.moving ? 99 : Math.round(times * mostExtras(Math.max(0, ...cast.filter((q) => q.face[1] > -1 && q.face[0] < 1 && q.face[3] > -1 && q.face[2] < 1).map((q) => (q.face[3] - q.body[2]) / 2)), ASPECT > 1, s.s.size))}); }
    const n = Math.min(want, Math.max(0, ...views.filter((V) => V.hold).map((V) => V.max)) - fixed), room = views.map((V) => V.max - fixed);   // room = how many more each sampled frame bears
    const SOLID = blocksIn(run.f0, run.f1);
    const free = (x: number, z: number) => { const d = x > foc[0] / Math.max(1, nf) ? 1 : -1; return !avoid.some((o) => (o[0] - x) * d > 0 && Math.abs(o[1] - z) < o[2] + 0.3) && !feet.some((o) => (o[0] - x) * d > 0 && Math.abs(o[1] - z) < 0.5) && !SOLID.some((o) => ((d > 0 ? o[1] : -o[0]) - x * d) > 0 && z > o[4] - 0.3 && z < o[5] + 0.3); };   // nothing in the way when he runs off
    const clear = (x: number, z: number) => (!flee || free(x, z)) && !avoid.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.28) && !feet.some((o) => Math.hypot(o[0] - x, o[1] - z) < 0.95) && !SOLID.some((o) => x > o[0] - 0.3 && x < o[1] + 0.3 && z > o[4] - 0.3 && z < o[5] + 0.3)
      && !paths.some(([p, q]) => { const dx = q[0] - p[0], dz = q[2] - p[2], k = cl(((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(p[0] + dx * k - x, p[2] + dz * k - z) < 1.25; });
    const seed = Math.round(none.start) % 97, cand = zones.map((Z, zi) => { const o: V3[] = [], sx = 0.3, sz = 0.36; let r = 0;
      for (let z = Z.z[1]; z >= Z.z[0] - 1e-6; z -= sz, r++) for (let x = Z.x[0] + (r % 2) * sx / 2; x <= Z.x[1]; x += sx) { const h = o.length + zi * 531 + seed, q: V3 = [x + (hash(h) - 0.5) * 0.16, Z.y ?? 0, cl(z + (hash(h + 0.5) - 0.5) * 0.2, Z.z[0], Z.z[1])]; if (clear(q[0], q[2])) o.push(q); }
      return o; });
    /** his face and body on every sampled frame, or null when he cannot stand there; vis = share of the take he is seen, busy = how much he stands in the action.
     *  ease 0 = all rules; 1 = he may be a little behind somebody of the cast; 2 = far off he may also be cut by the edge, more than half of his face in */
    const look = (w: string, p: V3, ease: number) => { const L = LOOKS[w as PersonP['who']], S = L.scale ?? 1, hk = L.headK ?? 1, hat = L.hat ? hatSize(L.hat) : null, hw = 0.258 * hk * S * Math.max(1.12, hat?.w ?? 1), hy = p[1] + S * (0.885 + 0.205 * hk), top = Math.max(0.29, hat?.top ?? 0) * hk * S, ch = 0.26 * hk * S;
      const face: (R | null)[] = [], body: (R | null)[] = [], on: number[] = []; let vis = 0, busy = 0;
      for (let j = 0; j < views.length; j++) { const V = views[j]; v.set(p[0], hy, p[2]); const z = v.sub(V.at).dot(V.fw); if (z < 0.6) { face.push(null); body.push(null); on.push(0); continue; }
        v.set(p[0], hy, p[2]).applyMatrix4(V.m); const x = v.x, y = v.y, wx = hw * V.kx / z, px = pad(p[2]) * (ease ? 0.4 : 1) * V.kx / z, t = y + top * V.ky / z, c = y - ch * V.ky / z;
        const ins = (Math.abs(x) + wx + px < 0.985 || ease > 1 && z > V.subj * 1.7 && Math.abs(x) + wx * 0.25 < 0.985) && t < 0.97 && c > -0.95, gone = Math.abs(x) - wx - px > 1.01 || c > 1.01 || t < -1;
        if (!ins && !gone && V.hold) return null;   // cut by the edge of the picture
        if (!gone && (room[j] < 1 || V.hold && z < V.subj * 1.3)) return null;   // this angle has enough people, or he would be as big as the cast
        // a building of the act between him and the lens: he is not seen from here; half behind its edge is no place for him
        const cover = V.walls.length && !gone ? [0, -hw * 0.8, hw * 0.8].filter((d) => { eye.set(p[0] - d * V.fw.z, hy, p[2] + d * V.fw.x); return V.walls.some((b) => segHits(V.at, eye, b)); }).length : 0;
        if (cover === 3) { face.push(null); body.push(null); on.push(0); continue; } if (cover && V.hold) return null;
        const F: R = [x - wx, x + wx, c, t], B: R = [x - wx * 0.8, x + wx * 0.8, y - hy * V.ky / z, c];
        if (!gone && shafts.length && V.hold && crossed(V, [B[0], B[1], B[2], t])) return null;
        if (!gone && z < V.subj + 0.35 && x + wx * 1.5 > V.act[0] && x - wx * 1.5 < V.act[1]) return null;   // in front of what we came to see
        if (!ins) { face.push(null); body.push(null); on.push(0); continue; }
        let hid = 0; for (const q of V.cast) { const air = (q.face[1] - q.face[0]) * 0.18, Q: R = [q.face[0] - air, q.face[1] + air, q.face[2] - 0.02, q.face[3] + 0.12]; const o = over(F, ease ? q.face : Q) / area(F); if (V.hold && o > (ease ? 0.3 : 0)) return null; hid = Math.max(hid, (ease ? o : 0) + over(F, q.body) / area(F)); }   // air round every face of the cast
        const o = hid < 0.12 ? 1 : hid < 0.35 ? 0.6 : 0; face.push(F); body.push(B); on.push(o); vis += o; busy += x > V.act[0] && x < V.act[1] ? 1 : 0; }
      return {face, body, on, vis: vis / views.length, busy: busy / views.length}; };
    const seen = views.map(() => 0), gain = (on: number[]) => { let a = 0, b = 0; on.forEach((o, j) => { const w = 1 / (1 + seen[j]); a += o * w; b += w; }); return a / b; };   // an angle that still shows few people counts more
    type Put = Spot & {on: number[]; face: (R | null)[]; body: (R | null)[]; zone: number; z: number};
    const put: Put[] = [], pool = who.filter((w) => !names.has(w)), share = zones.map((z) => z.share ?? 1), got = zones.map(() => 0);
    const empty = (on?: number[]) => views.some((V, j) => V.hold && V.max > 0 && seen[j] < 0.5 && (!on || on[j] > 0));   // an angle with nobody in it yet: only for those the rules ease
    for (const ease of [0, 1, 2]) for (let i = 0; i < pool.length && put.length < n && (!ease || empty()); i++) { const w = pool[i]; if (put.some((q) => q.who === w)) continue;
      const order = zones.map((_, z) => z).sort((x, y) => (got[x] + 1) / share[x] - (got[y] + 1) / share[y]);
      for (const zi of order) { if (flee && (zones[zi].y ?? 0) > 0.02) continue; let best: Put | null = null, bs = 0.05;
        for (let k = 0; k < cand[zi].length; k++) { const p = cand[zi][k]; if (put.some((q) => Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < 0.7)) continue;
          const l = look(w, p, ease); if (!l || l.vis < (ease ? 0.1 : 0.2) || ease && !empty(l.on)) continue;
          let bad = false, near = 0; for (const q of put) { let hid = 0, m = 0, dx = 9, stack = false; l.face.forEach((F, j) => { const G = q.face[j]; if (!F || !G) return; m++; dx = Math.min(dx, Math.abs(F[0] + F[1] - G[0] - G[1]) / 2); stack ||= Math.abs(F[0] + F[1] - G[0] - G[1]) < 0.8 * (F[1] - F[0] + G[1] - G[0]); const o = over(F, G) / Math.min(area(F), area(G)), bo = p[2] < q.p[2] ? over(F, q.body[j]!) / area(F) : over(G, l.body[j]!) / area(G); hid += o + bo; });
            if (stack || m && hid / m > 0.08) { bad = true; break; }   // one head on top of the other reads as a totem pole
            if (m) near += (1.6 * Math.exp(-((dx / 0.3) ** 2)) + hid / m) * (q.zone === zi ? 1 : 0.7) + (Math.abs(p[2] - q.p[2]) < 0.3 ? 0.6 : 0); }
          if (bad) continue; const sc = gain(l.on) - 0.35 * l.busy - 0.2 * near + 0.2 * hash(k * 3.7 + i * 11 + seed); if (sc > bs || !best && sc > 0) { bs = sc; best = {who: w, p, face: l.face, body: l.body, on: l.on, zone: zi, z: p[2]}; } }
        if (best) { put.push(best); best.on.forEach((o, j) => { seen[j] += o; if (best!.face[j]) room[j]--; }); got[zi]++; break; } } }
    const out: Crowd = {spots: put.map(({who: w, p}) => ({who: w, p})), focus: nf ? [foc[0] / nf, 1, foc[1] / nf] : none.focus, start: none.start}; memo.set(id, out); return out;
  } finally { busy = false; }
}

/** how the extras feel in a beat. 'flee': they run off to the side they stand on and are gone */
export type Mood = 'calm' | 'curious' | 'tense' | 'afraid' | 'flee' | 'awe' | 'cheer' | 'sad';
/** an extra with a part: `role` = the word the narrator uses for him ('vendor', 'pedagang'), so the ACTION gate can hold him to what is said.
 *  Any field of a person overrides his own small life (act, expr, gaze, reach, lab ...); without `p` he is placed like the others */
export type Named = Partial<PersonP> & {role: string};
/** who else is in this beat, and why. No `Extras`, no extras */
export type Extras = {
  why: string;                         // what the story needs them for: 'witnesses: their fright shows how strong it is'
  count?: number;                      // people without a part (2, or 0 when somebody is named). A wish: the picture may bear fewer (`mostExtras`)
  mood?: Mood | [number, Mood][];      // or changes at story frames: [[S.duel, 'curious'], [GO + 4, 'flee']]. Left out: calm, and what the effects do to them (reactTo)
  named?: Named[];
  at?: V3[];                           // exact places instead of `count`
  zones?: Zone[];                      // your own ground for them, instead of the kit's areas: a yard you built, a scene without areas. Clear of your solids either way
  avoid?: [number, number, number][];  // [x, z, radius] of things of yours they keep off that are no box in solids.ts
  times?: number;                      // times the usual most: 2 = a festival, a market rush. Say so in `why`
};
export function extrasFor(f: number, key: string, ids: string[], taken: string[], o: Extras, kitZones: Zone[], kitAvoid: [number, number, number][]): PersonP[] {
  if (busy) return []; const zones = o.zones ?? kitZones, avoid = o.avoid ? [...kitAvoid, ...o.avoid] : kitAvoid; if (o.zones || o.avoid) key += JSON.stringify([o.zones, o.avoid]);
  const named = o.named ?? [], line = typeof o.mood === 'string' ? [[-1e9, o.mood] as [number, Mood]] : o.mood ?? [[-1e9, 'calm'] as [number, Mood]], auto = o.mood === undefined, given = named.map((n) => n.who as string | undefined).filter(Boolean) as string[];
  const pool = ids.filter((w) => !taken.includes(w) && !given.includes(w)), names = named.map((n) => (n.who as string | undefined) ?? pool.shift()!), loose = named.map((n, i) => (n.p ? '' : names[i])).filter(Boolean);
  const exact: Spot[] = [...named.flatMap((n, i) => (n.p ? [{who: names[i], p: n.p}] : [])), ...(o.at ?? []).map((p) => ({who: pool.shift()!, p}))];
  const c = placeCrowd(f, key, [...loose, ...pool], loose.length + (o.at ? 0 : o.count ?? (named.length ? 0 : 2)), o.times ?? 1, exact.length, line.some((m) => m[1] === 'flee'), zones, avoid);
  return crowdLife({...c, spots: [...exact, ...c.spots]}, f, line).flatMap((p) => { if (taken.includes(p.who)) return []; const i = names.indexOf(p.who), n = i < 0 ? undefined : named[i], {role, who: _w, p: _p, ...own} = n ?? {role: undefined};
    return [{...p, ...(own.act ? {from: undefined, k: 1, lf: undefined, talk: false} : {}), ...own, extra: {why: o.why, role, mood: p.extra!.mood, times: o.times ?? 1, auto}} as PersonP]; });
}

type Act = [NonNullable<PersonP['act']>, NonNullable<PersonP['expr']>, 'focus' | 'near' | 'away', number];   // what, face, where he looks, how often
/** small acting: they live there, they do not perform. A talk is the mouth and the head, no waving arms */
const MOODS: Record<Exclude<Mood, 'flee'>, Act[]> = {
  calm: [['idle', 'neutral', 'away', 3], ['idle', 'happy', 'near', 3], ['talk', 'happy', 'near', 3], ['lookSide', 'neutral', 'away', 2], ['cross', 'smirk', 'away', 1], ['think', 'neutral', 'away', 1], ['shrug', 'happy', 'near', 1]],
  curious: [['idle', 'neutral', 'focus', 4], ['idle', 'surprised', 'focus', 2], ['talk', 'neutral', 'near', 2], ['think', 'neutral', 'focus', 1], ['idle', 'smirk', 'focus', 1]],
  tense: [['idle', 'worried', 'focus', 4], ['cross', 'worried', 'focus', 2], ['idle', 'worried', 'near', 1]],
  afraid: [['idle', 'worried', 'focus', 3], ['idle', 'shock', 'focus', 2], ['cross', 'worried', 'focus', 1]],
  awe: [['idle', 'surprised', 'focus', 4], ['idle', 'happy', 'focus', 1], ['talk', 'surprised', 'near', 1]],
  cheer: [['idle', 'grin', 'focus', 3], ['talk', 'happy', 'near', 2], ['idle', 'happy', 'near', 2]],
  sad: [['slump', 'sad', 'away', 2], ['idle', 'sad', 'focus', 2], ['idle', 'closed', 'focus', 1]],
};
const JOY: Act[] = [['cheer', 'grin', 'focus', 2], ['wave', 'happy', 'focus', 2], ['bounce', 'grin', 'focus', 1]];   // a cheer starts with one big gesture of about a second
const ease = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); };
/** the life of everybody: own seed (breath, blink, glances), own rhythm, own delay when the mood turns. No two share a phase */
function crowdLife(c: Crowd, f: number, line: [number, Mood][]): PersonP[] {
  return c.spots.flatMap((q, i): PersonP[] => { const s = [...q.who].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 9973, 7) + c.start * 0.013, lag = 2 + Math.floor(hash(s * 1.9) * 13);
    let at = 0; while (at + 1 < line.length && f >= line[at + 1][0] + lag) at++;
    const from = (n: number) => (n ? line[n][0] + lag : c.start - Math.floor(hash(s + 5) * 140)), len = (n: number, j: number) => (line[n][1] === 'cheer' && !j ? 28 + Math.floor(hash(s) * 16) : 70 + Math.floor(hash(s * 2.1 + j * 3.3 + n) * 130));
    const pick = (n: number, j: number): Act => { const mood = line[n][1], M = mood === 'cheer' && !j ? JOY : MOODS[mood === 'flee' ? 'afraid' : mood]; let r = hash(s * 1.3 + j * 7.7 + n * 3.1) * M.reduce((a, m) => a + m[3], 0); for (const m of M) if ((r -= m[3]) < 0) return m; return M[0]; };
    const seg = (n: number, f: number): [Act, number, number] => { let j = 0, t = f - from(n); while (t >= len(n, j)) t -= len(n, j++); return [pick(n, j), j, t]; };
    const [m, j, t] = seg(at, f), b = j ? pick(at, j - 1) : at ? seg(at - 1, from(at) - 1)[0] : m, mood = line[at][1];
    const n = c.spots.reduce((a, o) => (o !== q && Math.hypot(o.p[0] - q.p[0], o.p[2] - q.p[2]) < Math.hypot(a[0] - q.p[0], a[2] - q.p[2]) ? o.p : a), [99, 0, 99] as V3), side = hash(s + j) > 0.5 ? 1 : -1;
    const to = (g: Act[2], d: number): V3 => (g === 'near' && Math.hypot(n[0] - q.p[0], n[2] - q.p[2]) < 2.5 ? [n[0], 1, n[2]] : g === 'away' ? [q.p[0] + 2 * d, 1, q.p[2] + 1] : c.focus), g0 = to(b[2], hash(s + j - 1) > 0.5 ? 1 : -1), g1 = to(m[2], side), k = cl(t / 14), e = ease(k);
    const dx = q.p[0] - c.focus[0], dz = q.p[2] - c.focus[2], D = Math.hypot(dx, dz) || 1; let back = 0; line.forEach(([, md], x) => { if (md === 'afraid' && x <= at) back = Math.max(back, 0.4 * ease((f - from(x)) / 16)); });   // afraid: a step back, and he stays there
    const p: V3 = [q.p[0] + 0.5 * back * dx / D, q.p[1], q.p[2] + back * dz / D], extra = {why: '', mood, times: 1}, seed = s % 61 + i * 0.37;
    if (mood === 'flee') { const out = dx >= 0 ? 1 : -1, f0 = from(at), f1 = f0 + Math.round((11 + hash(s) * 3) / (0.085 + 0.025 * hash(s + 2)));   // he runs off to his own side
      return f >= f1 ? [] : [{...gait(q.who as PersonP['who'], 'run', p, [p[0] + out * (11 + hash(s) * 3), p[1], p[2]], f0, f1, {expr: hash(s + 3) > 0.5 ? 'shock' : 'worried', stop: false}).at(f), act: 'walk', seed, extra} as PersonP]; }
    return [{who: q.who as PersonP['who'], p, act: m[0] === 'talk' ? 'idle' : m[0], expr: (k < 0.5 ? b : m)[1], lf: t, k, from: {act: b[0] === 'talk' ? 'idle' : b[0]}, seed, talk: m[0] === 'talk', view: 'front', dir: side, gaze: [0, 1, 2].map((x) => g0[x] + (g1[x] - g0[x]) * e) as V3, extra}]; });
}
