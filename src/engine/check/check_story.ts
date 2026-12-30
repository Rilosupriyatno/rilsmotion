// ENGINE story gates, run by gates.ts:
//   ACTION   a narrated action ("Nara points at the cat") is played by that character in the act the lexicon expects,
//            within -0.3 s .. +1.5 s of the word (lexicon.ts VERBS)
//   SCRIPT   a narrated thing / person ("cat", "letter", "Tomo") is on screen within 2 s of the word
//            (lexicon.ts NOUNS; in the camera's view when the noun has `at`, else only staged: rain, a scene, the fridge, puddles)
//   SAFE     moving things never pass through each other: people, cats, the motorbike, cars (>= 4 frames)
//   MOTION   things in contact move together: a person walking on while a touching cat stays put (it slides through him)
//   FLICKER  a pose/expression that flips A -> B -> A within 4 frames, a person or cat that jumps > 0.4 m in one frame (not while a flash step hides him)
//            inside a shot, a set layer (0..1) that jumps > 0.5 in one frame (pops instead of animating)
//   FLOAT    a prop that hangs in the air: it must rest on the floor, on a surface of the kit ('top' / 'seat', kits/registry.ts), against a
//            'wall', sit in a hand (a person within reach), or hang from the balloon line
//   SEAT     a sitting person whose hips are not on a seat top (sinks into / floats above the sofa)
//            Both also check what the act itself declares: OWN_PROPS / OWN_SUPPORTS in solids.ts (own.ts), with or without a registered kit
//   HANG     a person in the air (lift 'air') while the camera frames them but not what holds them up (the balloon) (>= 15 frames)
//            FLIGHT: a story whose people fly on purpose declares it in solids.ts:
//            FLIGHT = [{who, shots, why}]. Only that person in those shots is excused, and only if staged as a flyer (rig `float`:
//            legs hanging, framed at his own height). A declared flight is then held to its own rules: it must happen (a stale or
//            blanket entry fails), it may not jump > 0.4 m up or down in one frame, and flyers may not pass through each other.
//   CROWD    painted people the viewer reads as people: a painted crowd row (a kit's `crowds`) with somebody inside the frame at >= half the
//            TINY size (7.5 % of the frame height in 9:16, 5 % in 16:9) for 10 frames of a shot. Smaller = skyline, allowed. Use rig
//            extras: `crowd: 'rig'` on the kota props + kotaExtras. Own kit: export its rows as CROWDS from solids.ts
//   PULSE    the retention method, measured: a new camera key / beat at least every 12 s (Pattern interrupt), the
//            hook sentence done within 6 s (Urgency), a pause before the reveal - a music break in sound.json or >= 0.6 s
//            of silence in the voice (Layered pacing), the reveal at 60-88 % of the runtime and the last sentence echoing
//            the first (End-payoff). The story names its reveal shot: solids.ts PULSE = {reveal: '<shot>'}.
//            Required in every act (not in `_` folders); a long-form (16:9) act without the reveal says `PULSE = false`.
//   PACE     (soft: warns, never blocks; needs PULSE) words per second first word -> last word, pauses included, outside
//            2.2-3.6; a late first word (> 0.5 s); a silence > 1.6 s that is not the pause before the reveal; in 9:16 more
//            than 6 s without a new camera key. Another language or a slow story: solids.ts PACE = {wps: [min, max]}.
//            A SCENE act (SPEAK in timeline.ts): 0.8-1.6 words/s, written silences are fine, no echo of the first sentence needed (PULSE), and the SCENE script test.
//            Also the script test on the recorded voice (check_script.ts): facts only for > 8 s, repeats, filler, length. PACE = {design:
//            '<path>/DESIGN.md'} lets it read the tags and the reason for the length; without it turns are guessed from words like "but".
import {same} from '../chars/costume';
import {TOTAL, shotAt} from '../core/clock';
import {stage} from '../core/staging';
import {storyF, storySpeed, camAt, applyCam, ASPECT} from '../camera/camera';
import * as THREE from 'three';
import {WORDS_REAL, SHOT_REAL} from '@story/timeline';
import * as TIMELINE from '@story/timeline';
import {NAMES, VERBS, NOUNS, phraseAt, PEOPLE, DOES} from './lexicon';
import {kitsOn, type CrowdRow, type KitProp, type Support} from '../kits';
import {hasOwnProps, hasOwnSupports, held, ownProps, ownSupports, rests, there} from './own';
import {SIT_HIP} from '../core/seat';
import {LOOKS} from '../chars/charparts';
import {TAKES} from '../camera/camera';
import * as SOL from '@story/solids';
import {FORMAT} from '@story/format';
import {actId} from './check_livelook';
import {modeOf, sceneTest, scriptTest} from './check_script';
declare const require: any;   // node at check time (no @types/node in this project)
const fs = require('fs');

type Issue = {kind: string; key: string; f: number; msg: string};
type Ent = {id: string; x: number; y: number; z: number; r: number; who?: string};
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9-]/g, '');
const shots = Object.entries(SHOT_REAL as Record<string, number>).sort((a, b) => a[1] - b[1]);
const shotOf = (t: number) => { let n = shots[0][0]; for (const [k, v] of shots) if (v <= t + 1e-6) n = k; return n; };

export function storyIssues(): Issue[] {
  const out: Issue[] = [];
  const S: any[] = [], F = TOTAL;
  for (let fr = 0; fr < F; fr++) S.push(stage(storyF(fr / 30)));
  const W = (WORDS_REAL as [string, number, number][]).map(([w, s, e]) => ({w: norm(w), raw: w, s, e}));
  const words = W.map((x) => x.w);
  const frames = (t0: number, t1: number) => { const a = Math.max(0, Math.floor(t0 * 30)), b = Math.min(F - 1, Math.ceil(t1 * 30)); const r: number[] = []; for (let i = a; i <= b; i++) r.push(i); return r; };

  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
  const sees = (fr: number, p: number[], up = 0) => { applyCam(cam, camAt(fr / 30)); cam.updateMatrixWorld(); const v = new THREE.Vector3(p[0], p[1] + up, p[2]).project(cam); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; };
  const onScreen = (fr: number, p: number[]) => sees(fr, p, 0.8);   // a person (chest); a jump nobody sees is no flicker

  // ---- ACTION: the subject of each narrated verb = the last named character in the same sentence (else the previous one)
  const names: [string, string][] = [...NAMES, ...new Map<string, string>(S.flatMap((s) => (s.people ?? []).filter((p: any) => p.extra?.role).map((p: any): [string, string] => [String(p.extra.role).toLowerCase(), p.who]))).entries()];   // an extra with a part answers to its name
  const posed = (frs: number[], who: string) => frs.some((fr) => S[fr].people.some((p: any) => same(p.who, who) && p.lab?.k > 0.5 && (p.act ?? 'idle') === 'idle'));
  let subject: string | undefined, skipTo = 0;
  for (let i = 0; i < W.length; i++) {
    if (i > 0 && /[.!?]["']?$/.test(W[i - 1].raw)) subject = undefined;   // a new sentence: the doer must be named in it
    if (i >= skipTo) {   // the longest name wins ("Tomo's sister" = the sister, not Tomo), and its inner words are not names again
      let best = 0; for (const [name, who] of names) { const n = phraseAt(words, i, name); if (n > best) { best = n; subject = who; } }
      if (best) skipTo = i + best;
    }
    for (const v of VERBS) {
      const n = phraseAt(words, i, v.say); if (!n || !subject) continue;
      if (i > 0 && ['tidak', 'bukan', 'belum', 'jangan', 'tak'].includes(words[i - 1]) || i > 1 && ['tidak', 'bukan', 'belum', 'jangan'].includes(words[i - 2])) continue;   // negated: nothing to act
      const t0 = W[i].s - 0.3, t1 = W[i + n - 1].e + 1.5, who = subject;
      const seen = frames(t0, t1).filter((fr) => S[fr].people?.some((p: any) => same(p.who, who) && onScreen(fr, p.p)));
      if (!seen.length) { out.push({kind: 'SCRIPT', key: shotOf(W[i].s), f: Math.round(W[i].s * 30), msg: `"${v.say}": ${who} is not on screen while it is said`}); continue; }
      const ok = seen.some((fr) => S[fr].people.some((p: any) => same(p.who, who) && onScreen(fr, p.p) && (v.acts.includes(p.act) || (v.expr ?? []).includes(p.expr)) && (!v.tool || p.tool === v.tool)));
      if (!ok) out.push({kind: 'ACTION', key: shotOf(W[i].s), f: Math.round(W[i].s * 30), msg: `"${W.slice(i, i + n).map((x) => x.raw).join(' ')}": ${who} should ${v.acts.join('/')}${v.tool ? ' with a ' + v.tool : ''}${posed(seen, who) ? `. ${who} is in a motion lab move, and those say act: 'idle' to the gates: if the move shows it, add {act: '${v.acts[0]}'} to its options (lab/motion/README.md, gate ACTION)` : ''}`});
    }
    if (/[.!?]["']?$/.test(W[i].raw)) { /* sentence end: the subject carries over to the next sentence ("Dia ...") */ }
  }

  // ---- SCRIPT: narrated things on screen (outside dialogue)
  const inQuote: boolean[] = []; { let q = false; for (const x of W) { const opens = /^["“]/.test(x.raw), closes = /["”][.,!?]*$/.test(x.raw); if (opens) q = true; inQuote.push(q); if (closes) q = false; } }
  for (let i = 0; i < W.length; i++) {
   if (inQuote[i]) continue;   // a thing a character talks about (dialogue) need not be on screen; the narrator's words must
   const longest = Math.max(0, ...NOUNS.map((x) => phraseAt(words, i, x.say)));   // 'stasiun cuaca' beats 'stasiun'
   for (const nn of NOUNS) {
    const n = phraseAt(words, i, nn.say); if (!n || n < longest) continue;
    if (nn.kit === 'kota' && !S[Math.min(F - 1, Math.round(W[i].s * 30))]?.kota) continue;   // the word means something else outside that kit
    const ok = frames(W[i].s - 0.3, W[i + n - 1].e + 2.0).some((fr) => nn.need(S[fr]) && (!nn.at || nn.at(S[fr]).some((p) => sees(fr, p))));
    if (!ok) out.push({kind: 'SCRIPT', key: shotOf(W[i].s), f: Math.round(W[i].s * 30), msg: `"${W.slice(i, i + n).map((x) => x.raw).join(' ')}" is said but ${nn.what} is not on screen`});
  }
  }

  // ---- EXTRAS in the script: people the narrator speaks of are there, and do what he says. A part ('vendor') is a name like any other, see ACTION
  const newWork = S.some((s) => s.kota?.crowd === 'rig' || s.people?.some((p: any) => p.extra));   // an older act is only warned
  /** nobody told him how to feel (no `mood`), a power gathers and he stares at it with a worried face: that is 'tense', too (lab/effect/react.ts) */
  const waits = (p: any, moods: string[]) => !!p.extra.auto && p.extra.mood === 'curious' && ['worried', 'surprised'].includes(p.expr) && moods.some((m) => m === 'tense' || m === 'curious');
  for (let i = 0; i < W.length; i++) { if (inQuote[i] || names.some(([n]) => phraseAt(words, i, n))) continue;
    const g = PEOPLE.find((x) => phraseAt(words, i, x.say)); if (!g) continue; const n = phraseAt(words, i, g.say), kind = newWork && !g.loose ? 'SCRIPT' : 'extra', F0 = frames(W[i].s - 0.3, W[i + n - 1].e + 2.0);
    const there = (fr: number) => (S[fr].people ?? []).filter((p: any) => p.extra && onScreen(fr, p.p)), painted = F0.some((fr) => !newWork && kitsOn(S[fr]).some(({kit, k}) => kit.crowds?.(k).length)), group = F0.some((fr) => (S[fr].people ?? []).filter((p: any) => onScreen(fr, p.p)).length >= 3);
    if (!F0.some((fr) => there(fr).length)) { if (!painted && !group) out.push({kind, key: shotOf(W[i].s), f: Math.round(W[i].s * 30), msg: `"${g.say}" is said but nobody is there: give the beat extras (kotaExtras with a \`why\`) or say it differently`}); continue; }
    let e = i + n; while (e < W.length && !/[.!?]["']?$/.test(W[e - 1].raw)) e++;   // the rest of the sentence
    for (let j = i + n; j < e; j++) for (const d of DOES) { const m = Math.max(0, ...d.say.map((x) => phraseAt(words, j, x))); if (!m || ['tidak', 'bukan', 'belum', 'jangan', 'tak', 'not', 'never', 'nobody'].includes(words[j - 1])) continue;
      if (!frames(W[j].s - 0.3, W[j + m - 1].e + 1.5).some((fr) => there(fr).some((p: any) => d.moods.includes(p.extra.mood) || d.acts?.includes(p.act) || waits(p, d.moods)))) out.push({kind: newWork ? 'ACTION' : 'extra', key: shotOf(W[j].s), f: Math.round(W[j].s * 30), msg: `"${g.say} ... ${W.slice(j, j + m).map((x) => x.raw).join(' ')}": the extras should be ${d.moods.join(' / ')}. He says how they feel, so write it down: mood: [[<frame>, '${d.moods[0]}']] in kotaExtras; with reactTo round it they still flinch at the effects`}); } }

  // ---- SAFE / MOTION / FLICKER over the frames
  const ents = (st: any, fr: number): Ent[] => {
    const e: Ent[] = [];
    for (const p of st.people ?? []) if (!p.inCar && p.lift !== 'air') e.push({id: p.who, who: p.who, x: p.p[0], y: p.p[1], z: p.p[2], r: 0.22});
    (st.kota?.cats ?? []).forEach((c: any, i: number) => e.push({id: 'cat' + i, x: c.p[0], y: c.p[1], z: c.p[2], r: 0.15 * (c.s ?? 1)}));
    if (st.kota?.motor) e.push({id: 'motor', x: st.kota.motor.p[0], y: st.kota.motor.p[1], z: st.kota.motor.p[2], r: 0.45});
    for (const o of ownProps(st, storyF(fr / 30))) if (o.r && !held(st.people ?? [], o.p[0], o.p[1], o.p[2])) e.push({id: o.name, x: o.p[0], y: o.p[1] + o.h[0], z: o.p[2], r: o.r});
    return e;
  };
  const E = S.map(ents);
  const safeHits = new Map<string, number[]>(), slide = new Map<string, number>();
  for (let fr = 0; fr < F; fr++) {
    const es = E[fr], shot = shotOf(fr / 30);
    for (let a = 0; a < es.length; a++) for (let b = a + 1; b < es.length; b++) {
      const A = es[a], B = es[b];
      if (A.who && B.who) continue;                                   // person-person: LOGIC already checks it
      if (A.id.startsWith('cat') && B.id.startsWith('cat')) continue; // cat crowds may brush each other
      if (Math.abs(A.y - B.y) > 0.5) continue;                        // a cat on a seat above a floor
      const d = Math.hypot(A.x - B.x, A.z - B.z), pair = `${shot}|${A.id}~${B.id}`;
      if (d < (A.r + B.r) * 0.75) { if (!safeHits.has(pair)) safeHits.set(pair, []); safeHits.get(pair)!.push(fr); }
      // MOTION: touching, and one of them moves on while the other stays (> 0.2 m/s apart along the contact)
      if (fr > 0 && d < A.r + B.r + 0.05) {
        const pa = E[fr - 1].find((x) => x.id === A.id), pb = E[fr - 1].find((x) => x.id === B.id);
        if (pa && pb) {
          const va = Math.hypot(A.x - pa.x, A.z - pa.z) * 30, vb = Math.hypot(B.x - pb.x, B.z - pb.z) * 30;
          const rel = Math.hypot((A.x - pa.x) - (B.x - pb.x), (A.z - pa.z) - (B.z - pb.z)) * 30;
          if (rel > 0.2 && Math.max(va, vb) > 0.2) slide.set(pair, (slide.get(pair) ?? 0) + 1);
        }
      }
    }
  }
  for (const [pair, l] of safeHits) if (l.length >= 4) { const [shot, ids] = pair.split('|'); out.push({kind: 'SAFE', key: shot, f: l[0], msg: `${ids.replace('~', ' passes through ')} (${l.length} frames)`}); }
  for (const [pair, n] of slide) if (n >= 10) { const [shot, ids] = pair.split('|'); const [a, b] = ids.split('~'); out.push({kind: 'MOTION', key: shot, f: 0, msg: `${a} and ${b} touch but do not move together (${n} frames): one slides past / through the other`}); }

  const KEYS = Array.from({length: F}, (_, fr) => camAt(fr / 30).key.replace('~', ''));
  const keyAt = (fr: number) => KEYS[Math.max(0, Math.min(F - 1, fr))];
  for (let fr = 1; fr < F; fr++) {
    if ([-2, -1, 0, 1, 2].some((d) => keyAt(fr + d - 1) !== keyAt(fr + d))) continue;   // a camera cut may hide a move
    const sn = (x: number) => shotAt(storyF(Math.max(0, Math.min(F - 1, x)) / 30)).name, shot = sn(fr);   // the staging clock (warped acts differ from real time)
    if ([-3, -2, -1, 1, 2].some((d) => sn(fr + d) !== shot)) continue;   // a cut (±2 frames of a beat edge) may move anything
    const far = 0.4 * Math.max(1, storySpeed(fr / 30));   // a speed ramp plays more than one story frame per picture (engine/lab/camera)
    // people: A->B->A flips and one-frame jumps
    for (const p of S[fr].people ?? []) {
      const q = S[fr - 1].people?.find((x: any) => same(x.who, p.who)); if (!q) continue;
      if (!(p.lab?.hide && q.lab?.hide) && Math.hypot(p.p[0] - q.p[0], p.p[2] - q.p[2]) > far && (onScreen(fr, p.p) || onScreen(fr - 1, q.p))) out.push({kind: 'FLICKER', key: shot, f: fr, msg: `${p.who} jumps ${Math.hypot(p.p[0] - q.p[0], p.p[2] - q.p[2]).toFixed(2)} m in one frame`});
      for (let k = 2; k <= 4 && fr - k >= 0; k++) {
        const r = S[fr - k].people?.find((x: any) => same(x.who, p.who)); if (!r) continue;
        const mid = S[fr - 1].people.find((x: any) => same(x.who, p.who));
        if (r.act === p.act && mid.act !== p.act && r.expr === p.expr) out.push({kind: 'FLICKER', key: shot, f: fr, msg: `${p.who} act flips ${p.act} -> ${mid.act} -> ${p.act} within ${k} frames`});
      }
    }
    // cats (same list length = same cats): one-frame jumps
    const c1 = S[fr].kota?.cats ?? [], c0 = S[fr - 1].kota?.cats ?? [];
    if (c1.length === c0.length) c1.forEach((c: any, i: number) => { const d = Math.hypot(c.p[0] - c0[i].p[0], c.p[2] - c0[i].p[2]); if (d > far) out.push({kind: 'FLICKER', key: shot, f: fr, msg: `cat ${i} jumps ${d.toFixed(2)} m in one frame`}); });
  }

  // ---- FLOAT / SEAT / HANG (the kits' props, and sitters)
  const floatHits = new Map<string, number[]>(), seatHits = new Map<string, number[]>(), hangHits = new Map<string, number[]>();
  const SUPPORTS: ((k: any) => Support[]) | undefined = (SOL as any).SUPPORTS;   // an act on a project's own version of the kota kit exports that kit's supports in solids.ts
  const FLIGHT: {who: string; shots: string[]; why: string}[] = (SOL as any).FLIGHT ?? [];
  const declared = (shot: string, who: string) => FLIGHT.some((x) => x.who === who && x.shots.includes(shot));
  const hit = (m: Map<string, number[]>, k: string, fr: number) => { if (!m.has(k)) m.set(k, []); m.get(k)!.push(fr); };
  for (let fr = 0; fr < F; fr += 2) {
    const st = S[fr], kits = kitsOn(st), sf = storyF(fr / 30); if (!kits.length && !hasOwnProps && !hasOwnSupports) continue;
    const sup = [...there(kits.flatMap(({kit, k}) => (kit.id === 'kota' && SUPPORTS ? SUPPORTS(k) : kit.supports?.(k, st) ?? [])), sf), ...ownSupports(st, sf)], shot = shotOf(fr / 30), people = st.people ?? [];
    if (hasOwnProps) { const was = fr >= 2 ? ownProps(S[fr - 2], storyF((fr - 2) / 30)) : [];
      for (const o of ownProps(st, sf)) { const q = was.find((x) => x.name === o.name); if (o.hangs?.trim() || (q && q.p[1] - o.p[1] > 0.01)) continue;   // hung on purpose, or falling
        if (!rests(sup, o.p[0], o.p[2], o.p[1] + o.h[0]) && !held(people, o.p[0], o.p[1], o.p[2])) hit(floatHits, `${shot}|${o.name}`, fr); } }
    const props = (s: any): KitProp[] => kitsOn(s).flatMap(({kit, k}) => kit.props?.(k, s) ?? []), before = fr >= 2 ? props(S[fr - 2]) : [];
    for (const {name, p, below, vis, tied} of props(st)) {
      if (!p || vis < 0.3) continue;
      const q = before.find((x) => x.name === name)?.p;
      if (q && q[1] - p[1] > 0.01) continue;   // falling (it dropped since 2 frames ago): in the air on purpose
      if (!rests(sup, p[0], p[2], p[1] - below) && !held(people, p[0], p[1], p[2]) && !tied) hit(floatHits, `${shot}|${name}`, fr);
    }
    for (const p of people) {
      if (p.sit && (kits.some(({kit}) => kit.supports && !kit.partial) || hasOwnSupports)) {
        const hip = p.p[1] + SIT_HIP * ((LOOKS as any)[p.who]?.scale ?? 1);
        const ok = sup.some((u) => u.kind === 'seat' && p.p[0] >= u.x[0] && p.p[0] <= u.x[1] && p.p[2] >= u.z[0] && p.p[2] <= u.z[1] + 0.3 && Math.abs(hip - u.y) < 0.06);
        if (!ok) hit(seatHits, `${shot}|${p.who}`, fr);
      }
      if (kits.some(({kit}) => !kit.partial) && p.lift === 'air' && !kits.some(({kit, k}) => kit.carries?.(k)) && !(p.float && declared(shot, p.who))) hit(hangHits, `${shot}|${p.who}`, fr);
    }
  }
  // ---- CROWD: painted people big enough to read as people
  const CROWDS: ((k: any) => CrowdRow[]) | undefined = (SOL as any).CROWDS;   // an act's own version of the kota kit (SUPPORTS): its rows are only known if it exports CROWDS
  const rowsOn = (s: any) => kitsOn(s).flatMap(({kit, k}) => (kit.id === 'kota' && (CROWDS || SUPPORTS) ? CROWDS?.(k) : kit.crowds?.(k))?.map((c) => ({...c, scene: k.scene ?? kit.id})) ?? []);
  { const seen = new Map<string, {n: number; f: number; big: number; scene: string}>(), min = FORMAT === '9x16' ? 0.075 : 0.05, v = new THREE.Vector3(), at = (x: number, y: number, z: number) => v.set(x, y, z).project(cam);
    for (let fr = 0; fr < F; fr++) { const rows = rowsOn(S[fr]); if (!rows.length) continue;
      applyCam(cam, camAt(fr / 30)); cam.updateMatrixWorld();
      rows.forEach((c, i) => { let big = 0; const step = c.h * 220 / 520, ry = c.ry ?? 0;   // paint2d crowd(): one person per 220 of 520 px, about 0.8 of the card high
        for (let j = 0; j < c.n; j++) { const u = (j - (c.n - 1) / 2) * step, x = c.p[0] + u * Math.cos(ry), z = c.p[2] - u * Math.sin(ry), a = at(x, c.p[1] + 0.8 * c.h, z), ay = a.y, inside = a.z < 1 && Math.abs(a.x) < 1 && a.y > -1, b = at(x, c.p[1], z).y;
          if (inside && b < 1) big = Math.max(big, (ay - b) / 2); }
        if (big < min) return; const k = `${shotOf(fr / 30)}|${i}`, h = seen.get(k) ?? {n: 0, f: fr, big: 0, scene: c.scene}; h.n++; h.big = Math.max(h.big, big); seen.set(k, h); }); }
    const shot = new Map<string, {rows: number; f: number; big: number; scene: string}>();
    for (const [k, h] of seen) if (h.n >= 10) { const s = k.split('|')[0], o = shot.get(s) ?? {rows: 0, f: h.f, big: 0, scene: h.scene}; shot.set(s, {...o, rows: o.rows + 1, f: Math.min(o.f, h.f), big: Math.max(o.big, h.big)}); }
    for (const [s, o] of shot) out.push({kind: 'CROWD', key: s, f: o.f, msg: `scene '${o.scene}': ${o.rows} painted crowd row${o.rows > 1 ? 's' : ''} in frame, people up to ${Math.round(o.big * 100)} % of its height (max ${min * 100} %): take the painted row out and stage extras (extras.md)`}); }
  for (const [k, l] of floatHits) if (l.length >= 5) { const [shot, name] = k.split('|'); out.push({kind: 'FLOAT', key: shot, f: l[0], msg: `${name} floats (not on the floor, a support, a wall or in a hand) for ${l.length * 2} frames`}); }
  for (const [k, l] of seatHits) if (l.length >= 5) { const [shot, who] = k.split('|'); out.push({kind: 'SEAT', key: shot, f: l[0], msg: `${who} sits but the hips are not on a seat (sinks in / floats) for ${l.length * 2} frames: use sitY()`}); }
  for (const [k, l] of hangHits) if (l.length >= 8) { const [shot, who] = k.split('|'); out.push({kind: 'HANG', key: shot, f: l[0], msg: `${who} is in the air with nothing holding them up for ${l.length * 2} frames`}); }

  // ---- FLIGHT: what a declared flight must still obey (reported as HANG)
  for (const x of FLIGHT) for (const shot of x.shots) {
    let air = 0, jump = -1; for (let fr = 0; fr < F; fr++) { if (shotOf(fr / 30) !== shot) continue;
      const p = S[fr].people?.find((q: any) => q.who === x.who && q.lift === 'air'); if (!p) continue; air++;
      const q = fr > 0 && S[fr - 1].people?.find((r: any) => r.who === x.who);
      if (jump < 0 && q && Math.abs(q.p[1] - p.p[1]) > 0.4 && ![-2, -1, 0, 1, 2].some((d) => keyAt(fr + d - 1) !== keyAt(fr + d)) && (onScreen(fr, p.p) || onScreen(fr - 1, q.p))) jump = fr; }
    if (air < 8) out.push({kind: 'HANG', key: shot, f: 0, msg: `FLIGHT declares ${x.who} here but he is airborne for ${air} frames: remove the entry`});
    if (!x.why) out.push({kind: 'HANG', key: shot, f: 0, msg: `FLIGHT of ${x.who} has no reason (why)`});
    if (jump >= 0) out.push({kind: 'HANG', key: shot, f: jump, msg: `${x.who} jumps > 0.4 m up or down in one frame`});
  }
  if (FLIGHT.length) { const near = new Map<string, number[]>(); for (let fr = 0; fr < F; fr += 2) { const A = (S[fr].people ?? []).filter((p: any) => !p.inCar);
    A.forEach((a: any, i: number) => A.slice(i + 1).forEach((b: any) => { if (a.lift !== 'air' && b.lift !== 'air') return; if (Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) < 0.4 && Math.abs(a.p[1] - b.p[1]) < 1.1) hit(near, `${shotOf(fr / 30)}|${a.who} and ${b.who}`, fr); })); }
    for (const [k, l] of near) if (l.length >= 3) { const [shot, who] = k.split('|'); out.push({kind: 'HANG', key: shot, f: l[0], msg: `${who} pass through each other in the air (${l.length * 2} frames)`}); } }

  // ---- PULSE
  const pulse = (SOL as any).PULSE as {reveal?: string; pause?: number} | false | undefined;
  if (!pulse && !actId().startsWith('_') && !(pulse === false && FORMAT === '16x9')) out.push({kind: 'PULSE', key: 'all', f: 0, msg: `solids.ts has no PULSE = {reveal: '<shot>'}: the retention method is not checked (only a 16:9 act without the reveal may say PULSE = false)`});
  if (pulse) {
    const end = W[W.length - 1].e;
    const cuts = TAKES.flatMap((t: any) => t.keys.map((k: any) => k.at)).sort((a: number, b: number) => a - b);
    cuts.push(end);
    for (let i = 1; i < cuts.length; i++) if (cuts[i] - cuts[i - 1] > 12) out.push({kind: 'PULSE', key: shotOf(cuts[i - 1]), f: Math.round(cuts[i - 1] * 30), msg: `P: ${(cuts[i] - cuts[i - 1]).toFixed(1)} s without a new camera key or beat (max 12)`});
    const firstEnd = W.findIndex((x) => /[.!?]["']?$/.test(x.raw));
    if (firstEnd >= 0 && W[firstEnd].e > 6) out.push({kind: 'PULSE', key: shots[0][0], f: 0, msg: `U: the hook sentence ends at ${W[firstEnd].e.toFixed(1)} s (max 6)`});
    if (pulse.reveal && (SHOT_REAL as any)[pulse.reveal] !== undefined) {
      const tr = (SHOT_REAL as any)[pulse.reveal], frac = tr / end;
      if (frac < 0.6 || frac > 0.88) out.push({kind: 'PULSE', key: pulse.reveal, f: Math.round(tr * 30), msg: `E: the reveal starts at ${Math.round(frac * 100)} % of the runtime (60-88 %)`});
      let brk = false;
      try { const sj = JSON.parse(fs.readFileSync(`src/videos/${actId()}/sound.json`, 'utf8')); brk = (sj.breaks ?? []).some((b: any) => b[0] === pulse.reveal); } catch { /* no sound.json yet */ }
      const wi = W.findIndex((x) => x.s >= tr - 0.01), gap = wi > 0 ? W[wi].s - W[wi - 1].e : 0;
      const how = `episode.py pause <voice.wav> <words.json> <marked.txt> ${pulse.reveal} opens it, then timeline.py again`;
      if (pulse.pause !== undefined) { if (gap < pulse.pause - 0.1) out.push({kind: 'PULSE', key: pulse.reveal, f: Math.round(tr * 30), msg: `L: ${gap.toFixed(2)} s of silence before the reveal, PULSE says ${pulse.pause} s: ${how}`}); }
      else if (brk && gap < 0.6) out.push({kind: 'pulse', key: pulse.reveal, f: Math.round(tr * 30), msg: `L: the music stops before the reveal, but the voice only for ${gap.toFixed(2)} s: nobody hears a pause under 0.6 s. ${how}; PULSE = {reveal, pause: 0.8} checks it`});
      else if (!brk && gap < 0.6) out.push({kind: 'PULSE', key: pulse.reveal, f: Math.round(tr * 30), msg: `L: no pause before the reveal (music break in sound.json, or >= 0.6 s of silence; gap ${gap.toFixed(2)} s)`});
    } else out.push({kind: 'PULSE', key: 'all', f: 0, msg: `E: solids.ts PULSE.reveal names no shot`});
    // ---- PACE (soft). SCENE mode (script.md, section 7): its own speed, planned silences, its own script test, and the echo is a picture. SPEAK / QUIET are written by timeline.py
    const {SPEAK, QUIET = []} = TIMELINE as {SPEAK?: [string, number, number][]; QUIET?: [number, number][]};
    const design = (SOL as any).PACE?.design as string | undefined, short = FORMAT === '9x16', plan = design && fs.existsSync(design) ? fs.readFileSync(design, 'utf8') : undefined, scene = !!SPEAK && modeOf(plan ?? 'Mode: SCENE') === 'SCENE';
    const [lo, hi] = ((SOL as any).PACE as {wps?: [number, number]} | undefined)?.wps ?? (scene ? [0.8, 1.6] : [2.2, 3.6]);
    const wps = W.length / (end - W[0].s), first = shots[0][0], tReveal = (SHOT_REAL as any)[pulse.reveal ?? ''] ?? -1;
    if (wps < lo || wps > hi) out.push({kind: 'PACE', key: 'all', f: 0, msg: `${wps.toFixed(2)} words/s (${lo}-${hi}): ${wps < lo ? 'trim pauses or read brisker, do not pad' : 'cut words, do not speed up the voice'}`});
    if (W[0].s > 0.5) out.push({kind: 'PACE', key: first, f: 0, msg: `the first word starts at ${W[0].s.toFixed(2)} s (max 0.5)`});
    for (let i = 1; i < W.length; i++) {
      const gap = W[i].s - W[i - 1].e, beforeReveal = W[i - 1].e <= tReveal + 0.01 && W[i].s >= tReveal - 0.01;
      if (gap > 1.6 && !beforeReveal && !(scene && QUIET.some(([a, b]) => a < W[i].s && b > W[i - 1].e))) out.push({kind: 'PACE', key: shotOf(W[i - 1].s), f: Math.round(W[i - 1].e * 30), msg: `${gap.toFixed(2)} s of silence after "${W[i - 1].raw}" (max 1.6 outside the reveal pause)`});
    }
    if (FORMAT === '9x16') for (let i = 1; i < cuts.length; i++) if (cuts[i] - cuts[i - 1] > 6) out.push({kind: 'PACE', key: shotOf(cuts[i - 1]), f: Math.round(cuts[i - 1] * 30), msg: `${(cuts[i] - cuts[i - 1]).toFixed(1)} s without a new camera key (9:16: max 6, aim for 2-4)`});
    if (design && !fs.existsSync(design)) out.push({kind: 'PACE', key: 'all', f: 0, msg: `solids.ts PACE.design: no file ${design} (path from the project root)`});
    // the voice is recorded and approved by now, so even a structural miss only warns here; it fails in check_script.ts, before the voice
    const opts = {short, act: !short, reveal: pulse.reveal, design: plan};
    const script = scene ? sceneTest(SPEAK!.map(([who, a, b]) => ({who: who || undefined, intent: '', text: W.slice(a, b + 1).map((x) => x.raw).join(' ').replace(/^["“]|["”]$/g, ''), words: W.slice(a, b + 1).map((x) => x.w), beat: shotOf(W[a].s), s: W[a].s, e: W[b].e})),
      QUIET.map(([s, e]) => ({beat: shotOf(s + 0.3), s, e})), {...opts, twist: (pulse as {twist?: string}).twist, recorded: true}) : scriptTest(W.map((x) => ({w: x.raw, s: x.s, e: x.e, beat: shotOf(x.s)})), opts);
    for (const i of script.issues)
      out.push({kind: 'PACE', key: i.beat, f: Math.round(i.t * 30), msg: i.msg});
    const lastStart = (() => { for (let i = W.length - 2; i >= 0; i--) if (/[.!?]["']?$/.test(W[i].raw)) return i + 1; return 0; })();
    const stop = new Set(['the', 'and', 'that', 'this', 'for', 'with', 'one', 'has', 'was', 'are', 'his', 'her', 'dan', 'di', 'ini', 'itu', 'yang', 'ke', 'dari', 'dengan', 'untuk', 'satu', 'dalam', 'lalu', 'tapi', 'karena', 'tanpa', 'tadi', 'dia', 'kata']);
    const key = (a: typeof W) => new Set(a.map((x) => x.w).filter((x) => x.length > 2 && !stop.has(x)));
    const A = key(W.slice(0, firstEnd + 1)), B = key(W.slice(lastStart));
    const shared = [...A].filter((x) => B.has(x));
    if (shared.length < 2 && !scene) out.push({kind: 'PULSE', key: shots[shots.length - 1][0], f: Math.round(W[lastStart].s * 30), msg: `E: the last sentence does not echo the first (shared key words: ${shared.join(', ') || 'none'})`});
  }
  return out;
}
