// ENGINE GATES: a version may only be rendered / sent when every gate is 0 (or explicitly waived by the story with a reason).
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/gates.ts
// Gates
//   LOGIC     people through people / cars / buildings / meters / tables (check_logic: PP PCAR CC PS PM PT)
//   FLOOR     a standing person, cart or car not on the floor (sunk or floating); a carried basket below the floor
//   CAMIN     camera inside set geometry, a car or a cart, or under the floor (check_framing)
//   CAMFACE   camera closer than 0.5 m to any character's head that is in view (camera inside / grazing a face)
//   MISS      a setup's subject (person, cart, car, meter) is not in the staging: the camera frames nobody
//   CROP      the subject's face cut by the frame (unless the setup is marked ecu)
//   OCCL      the subject hidden behind set geometry / a car / a person for >= 5 frames
//   FGBLOCK   a non-subject in the foreground covering the subject
//   STILL     a character the camera frames holds the same act/expr/gaze/spot > 20 s (check_life)
//   STIFF     > 30 % of the framed screen time is spent in holds > 8 s: stiff acting (check_life)
//   BUBBLE    a comic balloon / label partly outside the frame (cut by the edge) for >= 10 frames of a camera key
//   TINY      a framed subject (a person in the setup's sub) shorter than 15 % (9:16) / 10 % (16:9) of the frame height
//             for >= 1 s of a key (people unreadable on a phone); `tinyOk: true` on a setup exempts a deliberate reveal
//   PROP      a key prop the story lists in solids.ts KEY_PROPS ({name: <PROPS key or OWN_PROPS name>, shot?, min?}) never shown at >= min
//             (default 20 %) of the frame height for >= 15 frames (in its shot, if given): the signature element unseen
//   CARD      a framed person seen from > 28 deg above or > 26 deg below their head (>= 15 frames): the flat 2D rig shows
//; a deliberate far reveal sets tinyOk on the setup
//   CAMLAB    experimental camera options: a rack focus that cannot read, a ramp off a whip, a shake that loses the head
//   EFFECT    experimental effects: a cue that cannot run, too many at once, impact frames that strobe (check_effect.ts)
//   MOVE      a beam or charge of a power move that starts away from every hand; soft `move`: head or hand of a posed person off screen (check_effect.ts)
//   EXTRA     extras without a story reason, too many, too big, in front of the cast, in the path of an effect, brighter than the hero (check_extras.ts)
//   STYLE     locked look/motion code (ink, skeleton, hero, expressions, part painters, poses + acts, look pipeline, 2D layer)
//             differs from references/style_lock.json
//   DEPTH     a 2D card (a kit's `cards`, kits/registry.ts) on screen within 8 m of the camera for >= 15 frames. The engine's kits have none: sets are 3D
//   ACTION SCRIPT SAFE MOTION FLICKER PULSE: see check_story.ts (narration <-> picture, collisions, flicker, PULSE)
// The report: what to fix first, then every flaw once (kind, key, frames), the longest first; more than 5 warnings of a kind are summed up. GATES_ALL=1 = all of them.
// Soft warnings (printed, never block): EDGE, OFFC, SIZE, HANDS, FEET, HEADROOM, CAPT, PACE (check_story.ts), effect (a face covered or washed out by an effect),
//   cast (an id with upper-case letters: no face light in the full look),
//   flat2d (the set is still built with the painted cards of layer2d: check_flat2d.ts)
import * as THREE from 'three';
import {TOTAL} from '../core/clock';
import {stage, velocities} from '../core/staging';
import {camAt, applyCam, storyF, charPts, findPerson, framedWho, ASPECT} from '../camera/camera';
import {check} from './check_framing';
import {logic} from './check_logic';
import {life} from './check_life';
import {GATE_WAIVERS} from '@story/solids';
import * as SOL from '@story/solids';
import {PROPS} from '../camera/camera';
import {FORMAT} from '@story/format';
import {bubble} from '../kits/layer2d/paint2d';
import {storyIssues} from './check_story';
import {styleIssues} from './check_style';
import {castIdIssues, liveLookIssues} from './check_livelook';
import {camLabIssues} from './check_camlab';
import {effectIssues, handIssues, silentHits} from './check_effect';
import {flat2dIssues} from './check_flat2d';
import {extraIssues} from './check_extras';
import {kitsOn} from '../kits';
import {hasOwnProps, hasOwnSupports, ownProps, ownSupports, standsOn, there} from './own';

const HARD = ['LOGIC', 'FLOOR', 'CAMIN', 'CAMFACE', 'CROP', 'OCCL', 'FGBLOCK', 'STILL', 'STIFF', 'BUBBLE', 'TINY', 'PROP', 'ACTION', 'SCRIPT', 'SAFE', 'MOTION', 'FLICKER', 'PULSE', 'FLOAT', 'SEAT', 'HANG', 'CARD', 'CROWD', 'EXTRA', 'DEPTH', 'STYLE', 'LIVELOOK', 'CAMLAB', 'EFFECT', 'MOVE', 'MISS'];
type G = {kind: string; key: string; f: number; msg: string};
const out: G[] = [];

// ---- LOGIC ----
for (const i of logic()) out.push({kind: 'LOGIC', key: i.shot, f: i.f, msg: i.msg});

// ---- LIFE: stiff acting ----
const LIFE = life();
for (const i of LIFE.issues) out.push({kind: i.kind, key: i.key, f: i.f, msg: i.msg});

// ---- FLOOR + CAMFACE (every real frame) ----
const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
const TINY_MIN = FORMAT === '9x16' ? 0.15 : 0.10;
const KEY_PROPS: {name: string; shot?: string; min?: number}[] = (SOL as any).KEY_PROPS ?? [];
const depthHits = new Map<string, G[]>(), cardHits = new Map<string, G[]>(), tinyHits = new Map<string, G[]>(), bubbleHits = new Map<string, G[]>(), propSeen = new Map<string, number>();
const push = (m: Map<string, G[]>, g: G) => { if (!m.has(g.key + '|' + g.msg.split(' ')[0])) m.set(g.key + '|' + g.msg.split(' ')[0], []); m.get(g.key + '|' + g.msg.split(' ')[0])!.push(g); };
const noKit = new Set<string>();   // shots staged without a registered kit: some gates cannot see their set
const ndc = (v: THREE.Vector3) => v.clone().project(cam);
const _r = new THREE.Vector3(), _u = new THREE.Vector3();
for (let fr = 0; fr < TOTAL; fr++) {
  const rt = fr / 30, f = storyF(rt), st = stage(f), vel = velocities(f, st), c = camAt(rt); applyCam(cam, c);
  cam.updateMatrixWorld(); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
  const kits = kitsOn(st); if (!kits.some(({kit}) => !kit.partial)) noKit.add(c.shot);
  // DEPTH: 2D cards near the lens
  for (const cd of kits.flatMap(({kit, k}) => kit.cards?.(k) ?? [])) {
    const ctr = new THREE.Vector3(cd.p[0], cd.p[1] + cd.h / 2, cd.p[2]), v = ndc(ctr), d = ctr.distanceTo(c.p);
    if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && d < 8) push(depthHits, {kind: 'DEPTH', key: c.key, f: fr, msg: `2D card '${cd.draw}' only ${d.toFixed(1)} m from the camera (min 8): make it 3D (kits/assets)`});
  }
  // CARD: the camera's elevation over each framed person's head
  if (!c.setup.tinyOk) for (const who of framedWho(c.setup.sub)) {
    const p = st.people[findPerson(st, who)]; if (!p) continue;
    const q = charPts(p, f, c.p, vel[st.people.indexOf(p)]), d = c.p.clone().sub(q.head), el = Math.atan2(d.y, Math.hypot(d.x, d.z)) * 180 / Math.PI;
    if (el > 28 || el < -26) push(cardHits, {kind: 'CARD', key: c.key, f: fr, msg: `${who} seen from ${el > 0 ? 'above' : 'below'} at ${Math.round(el)} deg (max +28 / -26): the flat rig shows`});
  }
  // TINY: every framed person in this setup's sub
  if (!c.setup.tinyOk) for (const who of framedWho(c.setup.sub)) {
    const p = st.people[findPerson(st, who)]; if (!p) continue;
    const i = st.people.indexOf(p), q = charPts(p, f, c.p, vel[i]), a = ndc(q.top), b = ndc(q.feet);
    if (a.z > 1 || Math.abs(a.x) > 1.1) continue;
    const frac = (a.y - b.y) / 2;
    if (frac > 0 && frac < TINY_MIN) push(tinyHits, {kind: 'TINY', key: c.key, f: fr, msg: `${who} ${Math.round(frac * 100)} % of the frame height (min ${Math.round(TINY_MIN * 100)} %)`});
  }
  // BUBBLE: any bubbles list in the stage's kit props, partly inside the frame
  for (const kit of Object.values(st as any)) {
    const bl = (kit as any)?.bubbles as {p: [number, number, number]; text: string; kind?: 'say' | 'think' | 'sfx'; h?: number; k?: number}[] | undefined;
    if (!Array.isArray(bl)) continue;
    for (const bb of bl) {
      if ((bb.k ?? 1) < 0.6) continue;
      const pt = bubble(bb.text, bb.kind ?? 'say'), H = bb.h ?? 0.5, W = H * pt.px[0] / pt.px[1], base = new THREE.Vector3(...bb.p);
      const cs = [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]].map(([x, y]) => ndc(base.clone().addScaledVector(_r, x * W).addScaledVector(_u, y * H)));
      if (cs.some((v) => v.z > 1)) continue;
      const inside = cs.filter((v) => Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1).length;
      if (inside > 0 && inside < 4) push(bubbleHits, {kind: 'BUBBLE', key: c.key, f: fr, msg: `"${bb.text}" cut by the frame edge`});
    }
  }
  // PROP: how big each key prop's box reads on screen this frame
  for (const kp of KEY_PROPS) {
    if (kp.shot && c.shot !== kp.shot) continue;
    const own = PROPS[kp.name] ? undefined : ownProps(st, f).find((o) => o.name === kp.name), box: (typeof PROPS)[string] | undefined = PROPS[kp.name] ?? (own && [[own.p[0], own.p[1] + (own.h[0] + own.h[1]) / 2, own.p[2]], [own.r ?? (own.h[1] - own.h[0]) / 2, (own.h[1] - own.h[0]) / 2, own.r ?? (own.h[1] - own.h[0]) / 2]]);
    if (!box) continue;
    const [ctr, r] = box, e = Array.isArray(r) ? r : [r, r, r];
    const cs = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => ndc(new THREE.Vector3(ctr[0] + x * e[0], ctr[1] + y * e[1], ctr[2] + z * e[2])))));
    if (cs.some((v) => v.z > 1)) continue;
    const cx = cs.reduce((a, v) => a + v.x, 0) / 8, cy = cs.reduce((a, v) => a + v.y, 0) / 8;
    if (Math.abs(cx) > 0.9 || Math.abs(cy) > 0.9) continue;
    const ys = cs.map((v) => Math.max(-1, Math.min(1, v.y))), frac = (Math.max(...ys) - Math.min(...ys)) / 2;
    if (frac >= (kp.min ?? 0.2)) propSeen.set(kp.name, (propSeen.get(kp.name) ?? 0) + 1);
  }
  const mine = ownSupports(st, f);
  st.people.forEach((p, i) => {
    const step = standsOn(mine, p.p) || (!!p.extra && kits.some(({kit, k}) => standsOn(there(kit.supports?.(k, st) ?? [], f), p.p)));   // an extra on the pavement stands on something the kit knows
    if (!p.inCar && !p.sit && !p.lift && !step && Math.abs(p.p[1]) > 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `${p.who} ${p.p[1] > 0 ? 'floating' : 'sunk'} y=${p.p[1].toFixed(2)}`});
    if (p.bg && Math.abs(p.p[0] - c.p.x) > 32) return;
    const q = charPts(p, f, c.p, vel[i]);
    if (q.basket && q.basket.y < -0.04) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `${p.who} basket sinks into the floor (bottom y=${q.basket.y.toFixed(2)})`});   // q.basket = basket bottom; <= 4 cm graze is invisible
    const d = q.head.distanceTo(c.p), n = q.head.clone().project(cam);
    if (d < 0.5 && n.z < 1 && Math.abs(n.x) < 1.3 && Math.abs(n.y) < 1.3) out.push({kind: 'CAMFACE', key: c.key, f: fr, msg: `camera ${d.toFixed(2)} m from ${p.who}'s head`});
  });
  st.carts.forEach((k, j) => { if (Math.abs(k.p[1]) > 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `cart ${j} y=${k.p[1].toFixed(2)}`}); });
  st.cars.forEach((k, j) => { if (Math.abs(k.p[1]) > 0.02) out.push({kind: 'FLOOR', key: c.key, f: fr, msg: `car ${j} y=${k.p[1].toFixed(2)}`}); });
}

// sustained only: TINY >= 1 s and BUBBLE >= 10 frames within one key (a single transition frame is not a defect)
for (const l of depthHits.values()) for (const g of l) out.push(l.length >= 15 ? g : {...g, kind: 'depth'});
for (const l of cardHits.values()) for (const g of l) out.push(l.length >= 15 ? g : {...g, kind: 'card'});
for (const l of tinyHits.values()) for (const g of l) out.push(l.length >= 30 ? g : {...g, kind: 'tiny'});
for (const l of bubbleHits.values()) for (const g of l) out.push(l.length >= 10 ? g : {...g, kind: 'bubble'});
for (const kp of KEY_PROPS) if ((propSeen.get(kp.name) ?? 0) < 15)
  out.push({kind: 'PROP', key: kp.shot ?? 'all', f: 0, msg: `key prop "${kp.name}" never reads at >= ${Math.round((kp.min ?? 0.2) * 100)} % of the frame for 15 frames (${propSeen.get(kp.name) ?? 0} frames)`});

// ---- story gates: ACTION SCRIPT SAFE MOTION FLICKER PULSE (check_story.ts) ----
for (const i of storyIssues()) out.push(i);
for (const i of liveLookIssues()) out.push(i);   // LIVELOOK: shadows, background blur, motion blur (check_livelook.ts)
for (const i of camLabIssues()) out.push(i);   // CAMLAB: experimental camera options (check_camlab.ts)
for (const i of [...effectIssues(), ...handIssues(), ...silentHits()]) out.push(i);   // EFFECT: experimental effects (check_effect.ts)
for (const i of extraIssues()) out.push(i);   // EXTRA: the extras of the story (check_extras.ts)
for (const i of flat2dIssues()) out.push(i);   // warning: painted 2D cards in the set (check_flat2d.ts)
for (const i of castIdIssues()) out.push(i);   // warning: ids the face light cannot read (check_livelook.ts)
for (const i of styleIssues()) out.push(i);   // STYLE lock: locked look/motion code unchanged (check_style.ts)

// ---- framing (every 2nd real frame) ----
for (const i of check(2, 0, TOTAL)) out.push({kind: i.kind, key: i.key, f: i.f, msg: i.msg});

// ---- report ----
const waived = (g: G) => GATE_WAIVERS.some((w) => w.key === g.key && w.kind === g.kind && !!w.why?.trim());   // no reason = no waiver
const groups = new Map<string, G[]>();
for (const g of out) { const k = `${g.kind} ${g.key}`; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(g); }
let hard = 0, soft = 0, wv = 0, softFrames = 0;
/** one flaw = one row: the same sentence in the same key, whatever the numbers in it */
type Row = {kind: string; key: string; shot: string; n: number; f0: number; f1: number; msg: string};
const rows: {fail: Row[]; waived: Row[]; warn: Row[]} = {fail: [], waived: [], warn: []}, bare = (m: string) => m.replace(/(?<![A-Za-z\d])-?\d[\d.]*/g, '#');
for (const l of groups.values()) {
  const g = l[0], isHard = HARD.includes(g.kind), w = isHard && waived(g), same = new Map<string, G[]>();
  for (const x of l) { const k = bare(x.msg); if (!same.has(k)) same.set(k, []); same.get(k)!.push(x); }
  if (isHard && !w) hard += l.length; else if (w) wv += l.length; else softFrames += l.length;
  const R = [...same.values()].map((m): Row => ({kind: g.kind, key: g.key, shot: g.key.replace(/\d*~?$/, ''), n: m.length, f0: m[0].f, f1: m[m.length - 1].f, msg: m[0].msg})).sort((a, b) => b.n - a.n);
  if (!isHard) soft += R.length; rows[isHard ? (w ? 'waived' : 'fail') : 'warn'].push(...R);
}
const byKind = (R: Row[]) => { const m = new Map<string, Row[]>(); for (const r of R) { if (!m.has(r.kind)) m.set(r.kind, []); m.get(r.kind)!.push(r); } return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); };
const where = (R: Row[]) => [...new Set(R.map((r) => r.shot))].join(' '), text = (tag: string, r: Row) => `${tag} ${`${r.kind} ${r.key}`.padEnd(22)} x${String(r.n).padStart(3)}  f${r.f0}-${r.f1}  ${r.msg}`;
/** the first lines say what there is to do; GATES_ALL=1 = every row */
const ALL = process.env.GATES_ALL === '1', PER_KIND = 4, PER_KEY = 3;
if (rows.fail.length) console.log(`TO FIX   ${byKind(rows.fail).map(([k, R]) => `${k} (${where(R)})`).join(' · ')}`);
if (rows.warn.length) console.log(`TO LOOK AT   ${byKind(rows.warn).map(([k, R]) => `${k} ${R.length}`).join(' · ')}`);
if (rows.fail.length || rows.warn.length) console.log('');
for (const [, R] of byKind(rows.fail)) for (const key of new Set(R.map((r) => r.key))) { const Q = R.filter((r) => r.key === key), cut = ALL ? Q.length : PER_KEY; for (const r of Q.slice(0, cut)) console.log(text('FAIL  ', r)); if (Q.length > cut) console.log(`       ${key}: ${Q.length - cut} more of this kind`); }
for (const r of rows.waived) console.log(text('WAIVED', r));
for (const [k, R] of byKind(rows.warn)) { const Q = [...R].sort((a, b) => b.n - a.n), cut = ALL || Q.length <= PER_KIND + 1 ? Q.length : PER_KIND; for (const r of Q.slice(0, cut)) console.log(text('warn  ', r));
  if (Q.length > cut) console.log(`       ${k}: ${Q.length - cut} more, shorter or as long, in: ${where(Q.slice(cut))}   (GATES_ALL=1 lists them)`); }
console.log(`\nLIFE: stiff ${Math.round(LIFE.share * 100)} % (max 30) · longest hold ${LIFE.longest.toFixed(1)} s (${LIFE.longestWho})`);
for (const w of GATE_WAIVERS) if (!w.why?.trim()) console.log(`waiver ignored, it has no reason (why): ${w.kind} ${w.key}`);
if (noKit.size) console.log(`NOT CHECKED, no registered kit on stage (kits/registry.ts): ${[!hasOwnProps && 'FLOAT', !hasOwnSupports && 'SEAT', 'HANG', 'CROWD', 'DEPTH'].filter(Boolean).join(' ')} and the SCRIPT nouns, in shots: ${[...noKit].join(', ')}. Look at those shots yourself.${hasOwnProps && hasOwnSupports ? '' : ' Your own props and seats: declare them in solids.ts as OWN_PROPS / OWN_SUPPORTS (gates.md).'}`);
if ((SOL as any).SUPPORTS && !(SOL as any).CROWDS) console.log('NOT CHECKED for your own version of the kota kit: CROWD (painted people). Look yourself, or export its rows as CROWDS from solids.ts.');
console.log(`\nGATES: ${hard === 0 ? 'PASS' : 'FAIL'}  hard=${hard}  waived=${wv}  warnings=${soft}${softFrames > soft ? ` (${softFrames} frames)` : ''}`);
process.exit(hard === 0 ? 0 : 1);
