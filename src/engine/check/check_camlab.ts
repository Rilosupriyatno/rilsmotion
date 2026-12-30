// Gate CAMLAB: experimental camera options (engine/lab/camera). Silent for an act that uses none of them.
//   rack    both ends of every pull (people, hands, props, carts, cars, meters) are staged, in the frame and far enough apart in depth for the blur to change hands
//           camlab (soft): the last pull lands less than 0.5 s before a hard cut
//   ramp    sits on a whip key (elsewhere it is ignored)
//   shake / handheld   with the operator on, the head of a single framed subject stays inside the frame (the other gates measure the
//           camera without the operator)
import {camAt, applyCam, charPts, findPerson, focusPoint, storyF, setupAt, ASPECT, TAKES} from '../camera/camera';
import {TOTAL} from '../core/clock';
import {stage} from '../core/staging';
import {camLab} from '../lab/camera/flag';
import {list} from '../lab/camera/options';
import * as THREE from 'three';

/** blur radius (px on the 1920-high frame, before the project's DOF_SCALE) the soft end must have for a pull to read */
const MIN_COC = 9;
/** seconds a pull has to rest on its end before a hard cut */
const REST = 0.5;
export function camLabIssues(): {kind: string; key: string; f: number; msg: string}[] {
  const out: {kind: string; key: string; f: number; msg: string}[] = [], cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
  if (camLab() === 'off' || !TAKES.some((t) => t.keys.some((k) => k.shake || k.handheld || k.rack || k.ramp))) return out;
  const add = (key: string, rt: number, msg: string) => out.push({kind: 'CAMLAB', key, f: Math.round(rt * 30), msg});
  for (const t of TAKES) t.keys.forEach((k, j) => {
    if (k.ramp && k.move !== 'whip') add(t.name + j, k.at, `ramp on a key without move: 'whip' does nothing`);
    let from = k.rack ? list(k.rack)[0].from ?? k.sub[0] : '';
    for (const r of list(k.rack)) {
      const rt = r.t + (r.dur ?? 0.6), q = setupAt(rt);
      if (q.shot !== t.name || q.k !== j) add(t.name + j, rt, `rack to '${r.to}' ends after its key is over`);
      else {
        const c = camAt(rt, false), st = stage(storyF(rt)); applyCam(cam, c);
        // people are judged by their eyes, anything else by the point the focus lands on
        const end = (sub: string) => { const [kind, who] = sub.includes(':') ? sub.split(':') : ['char', sub]; if (kind !== 'char' && kind !== 'arms') return focusPoint(sub, rt, c.p);
          const i = findPerson(st, who); return i < 0 ? null : charPts(st.people[i], storyF(rt), c.p).eyes; };
        for (const who of [from, r.to]) { const e = end(who); if (!e) { add(t.name + j, rt, `rack ${from} -> ${r.to}: ${who} is not in the staging`); continue; }
          const v = e.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) add(t.name + j, rt, `rack ${from} -> ${r.to}: ${who} is not in the frame`); }
        const a = end(from); if (a) { const fwd = cam.getWorldDirection(new THREE.Vector3()), coc = c.cInf * Math.abs(1 - c.focus / a.sub(c.p).dot(fwd));
          if (coc < MIN_COC) add(t.name + j, rt, `rack ${from} -> ${r.to}: the pull hardly shows (blur ${coc.toFixed(1)}, min ${MIN_COC}): stage them further apart in depth or raise dof`); }
      }
      // the eye needs a moment on the new sharp point before the picture is gone
      const last = r === list(k.rack).at(-1), left = q.shot === t.name && q.k === j ? q.t1 - rt : 0, cut = t.keys[j + 1] ? t.keys[j + 1].smooth === 0 : true;
      if (last && cut && left > 0 && left < REST - 0.05) out.push({kind: 'camlab', key: t.name + j, f: Math.round(rt * 30), msg: `rack to '${r.to}' lands ${left.toFixed(2)} s before the cut: hardly anybody sees what became sharp (${REST} s or more). Start it ${(REST - left).toFixed(2)} s earlier, make it shorter (dur), or cut later`});
      from = r.to;
    }
  });
  for (let fr = 0; fr < TOTAL; fr++) { const rt = fr / 30, {s, shot, k, moving} = setupAt(rt); if (moving || s.ecu || s.sub.length !== 1 || !(s.handheld || TAKES.find((t) => t.name === shot)!.keys.some((x) => x.shake))) continue;
    const st = stage(storyF(rt)), i = findPerson(st, s.sub[0]); if (i < 0) continue;
    const lim = (c: ReturnType<typeof camAt>) => { applyCam(cam, c); const q = charPts(st.people[i], storyF(rt), c.p); return Math.max(...[q.top, q.chin, q.cheekL, q.cheekR].map((p) => { const v = p.clone().project(cam); return Math.max(Math.abs(v.x), Math.abs(v.y)); })); };
    if (lim(camAt(rt, true)) > 1 && lim(camAt(rt, false)) <= 1) add(shot + k, rt, `shake / handheld pushes the head of ${s.sub[0]} out of the frame: lower the amount or frame wider`); }
  return out;
}
