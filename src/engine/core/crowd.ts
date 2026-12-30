// ENGINE core/crowd: where the people in the background stand. For every beat of the story it looks through the real camera of that beat and
// puts a few of them where they add life and nothing more: behind the action and smaller than the cast, beside it with air in between, whole faces
// (never cut by the edge), clear of the props and of the path of a beam or a slash. How many depends on how close the camera is (`few`): the bigger
// the cast in the picture, the fewer. The answer is worked out once per take and is the same in renders and gates.
// The camera asks the staging where people are and the staging asks here: while a beat is being worked out, stage() returns the cast alone.
import * as THREE from 'three';
import * as STAGE from '@story/stage';
import * as SOL from '@story/solids';
import {cl, SH, shotAt, span, TOTAL, type V3} from './clock';
import {LOOKS} from '../chars/charparts';
import {hatSize} from '../chars/hats';
import type {PersonP} from '../chars/rig';
import type * as CAMERA from '../camera/camera';

type Api = Pick<typeof CAMERA, 'camAt' | 'applyCam' | 'charPts' | 'storyF' | 'setupAt' | 'propBox' | 'ASPECT'>;
let CAM: Api | null = null, busy = false;
/** camera.ts hands itself over when it loads (an import here would be a circle that breaks on load) */
export const crowdCamera = (api: Api) => { CAM = api; };
export const placing = () => busy;

/** ground people may stand on; y = its height; share = how much of the crowd it should take */
export type Zone = {x: [number, number]; z: [number, number]; y?: number; share?: number};
export type Spot = {who: string; p: V3};
export type Crowd = {spots: Spot[]; focus: V3; start: number};
const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
type R = [number, number, number, number];   // x0 x1 y0 y1 on screen
const over = (a: R, b: R) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2]));
const area = (a: R) => (a[1] - a[0]) * (a[3] - a[2]);
type View = {m: THREE.Matrix4; at: THREE.Vector3; fw: THREE.Vector3; kx: number; ky: number; subj: number; hold: boolean; cast: {face: R; body: R; z: number}[]; act: [number, number]; max: number};
/** how many extras a picture bears, from the height of the biggest cast member in it (share of the frame height). The takes' own size labels are not
 *  used: an 'FS' of one person is closer than an 'MS'. Nobody of the cast in the picture (an insert of a prop): the label decides */
const few = (h: number, wide: boolean, size: string, dice: number) => { const t = h > 0 ? h : ({ECU: 1.2, CU: 1.1, MCU: 0.8, MS: 0.6, FS: 0.45, WS: 0.36, EWS: 0.2} as Record<string, number>)[size] ?? 0.45;
  return wide ? (t > 0.95 ? 1 : t > 0.6 ? 3 : t > 0.42 ? 5 : t > 0.25 ? 8 : 11) : t > 0.95 ? 0 : t > 0.7 ? 1 : t > 0.5 ? (dice > 0.5 ? 2 : 1) : t > 0.42 ? 3 : t > 0.25 ? 5 : 7; };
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

/** `who` in order of preference, `scale` = times the usual number, zones near to far, `avoid` = [x, z, radius] of props */
export function placeCrowd(f: number, key: string, who: string[], scale: number, zones: Zone[], avoid: [number, number, number][]): Crowd {
  const run = runOf(f), none: Crowd = {spots: [], focus: [0, 1, 5], start: run.f0}; if (!CAM || busy || scale <= 0) return none;
  const id = `${run.f0}|${key}|${scale}`, old = memo.get(id); if (old) return old;
  busy = true;
  try {
    const {camAt, applyCam, charPts, storyF, setupAt, propBox, ASPECT} = CAM, [a, b] = [span(SH[run.from][0])?.[0] ?? 0, span(SH[run.to][0])?.[1] ?? 0], dice = hash(run.f0 * 0.37 + 2), N = Math.max(3, Math.min(24, Math.ceil((b - a) / 0.3))), cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), v = new THREE.Vector3();
    const cues = ((STAGE as {EFFECTS?: {kind: string; f0: number; f1: number; at: unknown; to?: unknown; radius?: number}[]}).EFFECTS ?? []).filter((c) => c.f0 >= none.start - 1 && c.f0 < run.f1 && !['dim', 'light', 'haze'].includes(c.kind));
    const at = (p: unknown, t: number): V3 => (typeof p === 'function' ? p(t) : p) as V3, paths = cues.map((c) => { const p = at(c.at, c.f0); return [p, c.to ? at(c.to, c.f0) : p] as [V3, V3]; });
    const pad = (z: number) => (cues.length ? 0.3 - 0.2 * cl((foc[1] / Math.max(1, nf) - z - 2) / 4) : 0.05);   // people who react lean and step: leave them room to the edge of the picture, the near ones more
    const views: View[] = [], foc = [0, 0], names = new Set<string>(), feet: [number, number][] = []; let nf = 0;
    for (let i = 0; i <= N; i++) { const rt = a + (b - a) * i / N, c = camAt(rt, false), s = setupAt(rt), st = STAGE.stage(storyF(rt)) as {people: PersonP[]; kota?: {cats?: {p: V3; s?: number}[]}};
      applyCam(cam, c); const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), fw = cam.getWorldDirection(new THREE.Vector3()), ky = 1 / Math.tan(c.fov * Math.PI / 360), at0 = c.p.clone();
      const P = (q: THREE.Vector3) => v.copy(q).applyMatrix4(m).clone(), act: [number, number] = [9, -9], grow = (x: number) => { act[0] = Math.min(act[0], x); act[1] = Math.max(act[1], x); };
      const cast = st.people.filter((p) => !p.bg).map((p) => { const q = charPts(p, storyF(rt), c.p), z = q.head.clone().sub(at0).dot(fw), hc = P(q.head), hw = q.rx * ky / ASPECT / z, t = P(q.top).y, ch = P(q.chin).y, ft = P(q.feet).y;
        names.add(p.who); feet.push([p.p[0], p.p[2]]); foc[0] += p.p[0]; foc[1] += p.p[2]; nf++; grow(hc.x - hw * 1.3); grow(hc.x + hw * 1.3);
        return {face: [hc.x - hw, hc.x + hw, ch, t] as R, body: [hc.x - hw * 0.75, hc.x + hw * 0.75, ft, ch] as R, z}; });
      for (const sub of s.s.sub) if (/^(prop|pos):/.test(sub)) { const [k, arg] = sub.split(':'), [p, h] = propBox(k, arg); for (const d of [-1, 1]) grow(P(new THREE.Vector3(p[0] + d * h[0], p[1], p[2])).x); }
      for (const [p, q] of paths) { grow(cl(P(new THREE.Vector3(...p)).x, -1, 1)); grow(cl(P(new THREE.Vector3(...q)).x, -1, 1)); }
      for (const ct of st.kota?.cats ?? []) feet.push([ct.p[0], ct.p[2]]);
      views.push({m, at: at0, fw, kx: ky / ASPECT, ky, subj: c.anchor.clone().sub(c.p).dot(fw), hold: !s.moving, cast, act, max: s.moving ? 99 : Math.round(scale * few(Math.max(0, ...cast.filter((q) => q.face[1] > -1 && q.face[0] < 1 && q.face[3] > -1 && q.face[2] < 1).map((q) => (q.face[3] - q.body[2]) / 2)), ASPECT > 1, s.s.size, dice))}); }
    const n = Math.max(0, ...views.filter((V) => V.hold).map((V) => V.max)), room = views.map((V) => V.max);   // room = how many more each sampled frame bears
    const SOLID = ((SOL as {LOGIC_SOLIDS?: [number, number, number, number, number, number, string][]}).LOGIC_SOLIDS ?? []);
    const clear = (x: number, z: number) => !avoid.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.28) && !feet.some((o) => Math.hypot(o[0] - x, o[1] - z) < 0.95) && !SOLID.some((o) => x > o[0] - 0.3 && x < o[1] + 0.3 && z > o[4] - 0.3 && z < o[5] + 0.3)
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
        const F: R = [x - wx, x + wx, c, t], B: R = [x - wx * 0.8, x + wx * 0.8, y - hy * V.ky / z, c];
        if (!gone && z < V.subj + 0.35 && x + wx * 1.5 > V.act[0] && x - wx * 1.5 < V.act[1]) return null;   // in front of what we came to see
        if (!ins) { face.push(null); body.push(null); on.push(0); continue; }
        let hid = 0; for (const q of V.cast) { const air = (q.face[1] - q.face[0]) * 0.18, Q: R = [q.face[0] - air, q.face[1] + air, q.face[2] - 0.02, q.face[3] + 0.12]; const o = over(F, ease ? q.face : Q) / area(F); if (V.hold && o > (ease ? 0.3 : 0)) return null; hid = Math.max(hid, (ease ? o : 0) + over(F, q.body) / area(F)); }   // air round every face of the cast
        const o = hid < 0.12 ? 1 : hid < 0.35 ? 0.6 : 0; face.push(F); body.push(B); on.push(o); vis += o; busy += x > V.act[0] && x < V.act[1] ? 1 : 0; }
      return {face, body, on, vis: vis / views.length, busy: busy / views.length}; };
    const seen = views.map(() => 0), gain = (on: number[]) => { let a = 0, b = 0; on.forEach((o, j) => { const w = 1 / (1 + seen[j]); a += o * w; b += w; }); return a / b; };   // an angle that still shows few people counts more
    type Put = Spot & {on: number[]; face: (R | null)[]; body: (R | null)[]; zone: number; z: number};
    const put: Put[] = [], pool = who.filter((w) => !names.has(w)), share = zones.map((z) => z.share ?? 1), got = zones.map(() => 0);
    const empty = (on?: number[]) => views.some((V, j) => V.hold && V.max > 0 && seen[j] < 0.5 && (!on || on[j] > 0));   // an angle with nobody in it yet: only for those the rules ease
    for (const ease of [0, 1, 2]) for (let i = 0; i < pool.length && (ease ? n > 0 && put.length < n + 2 && empty() : put.length < n); i++) { if (ease === 1 && !i && ASPECT < 1) room.forEach((r, j) => { if (views[j].max === Math.round(scale) && r < 1) room[j] = r + 1; });   // one more in a medium shot, if another angle of the take would stay empty
      const w = pool[i]; if (put.some((q) => q.who === w)) continue;
      const order = zones.map((_, z) => z).sort((x, y) => (got[x] + 1) / share[x] - (got[y] + 1) / share[y]);
      for (const zi of order) { let best: Put | null = null, bs = 0.05;
        for (let k = 0; k < cand[zi].length; k++) { const p = cand[zi][k]; if (put.some((q) => Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < 0.7)) continue;
          const l = look(w, p, ease); if (!l || l.vis < (ease ? 0.1 : 0.2) || ease && !empty(l.on)) continue;
          let bad = false, near = 0; for (const q of put) { let hid = 0, m = 0, dx = 9; l.face.forEach((F, j) => { const G = q.face[j]; if (!F || !G) return; m++; dx = Math.min(dx, Math.abs(F[0] + F[1] - G[0] - G[1]) / 2); const o = over(F, G) / Math.min(area(F), area(G)), bo = p[2] < q.p[2] ? over(F, q.body[j]!) / area(F) : over(G, l.body[j]!) / area(G); hid += o + bo; });
            if (m && hid / m > 0.08) { bad = true; break; } if (m) near += (Math.exp(-((dx / 0.3) ** 2)) + hid / m) * (q.zone === zi ? 1 : 0.7); }
          if (bad) continue; const sc = gain(l.on) - 0.35 * l.busy - 0.2 * near + 0.2 * hash(k * 3.7 + i * 11 + seed); if (sc > bs || !best && sc > 0) { bs = sc; best = {who: w, p, face: l.face, body: l.body, on: l.on, zone: zi, z: p[2]}; } }
        if (best) { put.push(best); best.on.forEach((o, j) => { seen[j] += o; if (best!.face[j]) room[j]--; }); got[zi]++; break; } } }
    const out: Crowd = {spots: put.map(({who: w, p}) => ({who: w, p})), focus: nf ? [foc[0] / nf, 1, foc[1] / nf] : none.focus, start: none.start}; memo.set(id, out); return out;
  } finally { busy = false; }
}

type Act = [NonNullable<PersonP['act']>, NonNullable<PersonP['expr']>, 'focus' | 'near' | 'away', number];   // what, face, where he looks, how often
const MOODS: Act[][] = [   // small acting: they are there, they do not perform. A talk is the mouth and the head, no waving arms
  [['idle', 'neutral', 'away', 3], ['idle', 'happy', 'focus', 2], ['lookSide', 'neutral', 'away', 2], ['cross', 'smirk', 'away', 1], ['idle', 'smirk', 'near', 2]],   // calm
  [['talk', 'happy', 'near', 4], ['idle', 'happy', 'near', 4], ['idle', 'neutral', 'away', 2], ['shrug', 'happy', 'near', 1]],   // chatty
  [['idle', 'happy', 'focus', 3], ['lookSide', 'happy', 'away', 2], ['think', 'neutral', 'away', 1], ['idle', 'neutral', 'near', 2]],   // curious
];
/** the small life of everybody: own seed (breath, blink, glances), own mood, own rhythm. No two share a phase */
export function crowdLife(c: Crowd, f: number): PersonP[] {
  return c.spots.map((q, i): PersonP => { const s = [...q.who].reduce((a, x) => (a * 31 + x.charCodeAt(0)) % 9973, 7) + c.start * 0.013, M = MOODS[Math.floor(hash(s) * 3)], sum = M.reduce((a, m) => a + m[3], 0);
    const pick = (j: number) => { let r = hash(s * 1.3 + j * 7.7) * sum; for (const m of M) if ((r -= m[3]) < 0) return m; return M[0]; }, len = (j: number) => 70 + Math.floor(hash(s * 2.1 + j * 3.3) * 130);
    let j = 0, t = f - c.start + Math.floor(hash(s + 5) * 140); while (t >= len(j)) t -= len(j++);
    const m = pick(j), b = pick(j + 999 * (j ? 0 : 1) - (j ? 1 : 0)), n = c.spots.reduce((a, o) => (o !== q && Math.hypot(o.p[0] - q.p[0], o.p[2] - q.p[2]) < Math.hypot(a[0] - q.p[0], a[2] - q.p[2]) ? o.p : a), [99, 0, 99] as V3), side = hash(s + j) > 0.5 ? 1 : -1;
    const to = (g: Act[2], d: number): V3 => (g === 'near' && n[0] < 90 ? [n[0], 1, n[2]] : g === 'away' ? [q.p[0] + 2 * d, 1, q.p[2] + 1] : c.focus), g0 = to(b[2], hash(s + j - 1) > 0.5 ? 1 : -1), g1 = to(m[2], side), k = cl(t / 14), e = k * k * (3 - 2 * k);
    return {who: q.who as PersonP['who'], p: q.p, act: m[0] === 'talk' ? 'idle' : m[0], expr: (k < 0.5 ? b : m)[1], lf: t, k, from: {act: b[0] === 'talk' ? 'idle' : b[0]}, seed: s % 61 + i * 0.37, talk: m[0] === 'talk', view: 'front', dir: side, gaze: [0, 1, 2].map((x) => g0[x] + (g1[x] - g0[x]) * e) as V3, bg: true, ...(q.p[1] > 0.02 ? {lift: 'prop' as const} : {})}; });
}
