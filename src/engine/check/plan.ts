// PLAN: a beat from above, as text: who stands where, what is solid, what the camera sees. For placing people (`at:`, `p:`) without rendering stills.
//   VIDEO=<id> npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/check/plan.ts <shot | seconds> ...       (nothing = the start of every beat)
import * as THREE from 'three';
import {LOGIC_SOLIDS, SOLIDS} from '@story/solids';
import {applyCam, ASPECT, camAt, charPts, storyF} from '../camera/camera';
import {SHOT_REAL} from '../core/clock';
import {stage} from '../core/staging';
import {segHits} from './check_framing';

type Box = [number, number, number, number, number, number, string];
const CELL = 0.2, LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', BOXES = [...new Map([...(SOLIDS as Box[]), ...(LOGIC_SOLIDS as Box[])].map((b) => [b.join(), b])).values()];
export function plan(rt: number): string {
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80), c = camAt(rt), f = storyF(rt), P = stage(f).people; applyCam(cam, c); cam.updateMatrixWorld();
  const info = P.map((p, i) => { const q = charPts(p, f, c.p), n = q.head.clone().project(cam), l = q.cheekL.clone().project(cam), r = q.cheekR.clone().project(cam), face = Math.abs(q.top.clone().project(cam).y - q.chin.clone().project(cam).y) / 2;
    const on = n.z < 1 && Math.max(l.x, r.x) > -1 && Math.min(l.x, r.x) < 1 && Math.abs(n.y) < 1, cut = on && Math.max(Math.abs(l.x), Math.abs(r.x)) > 1, wall = BOXES.find((b) => segHits(c.p, q.head, b)), into = BOXES.find((b) => p.p[0] > b[0] && p.p[0] < b[1] && p.p[2] > b[4] && p.p[2] < b[5]);
    return {p, i, id: LETTERS[i % 26], x: n.x, face, on, cut, wall: wall?.[6], into: into?.[6]}; });
  const big = Math.max(0, ...info.filter((x) => !x.p.extra && x.on).map((x) => x.face));
  const xs = P.map((p) => p.p[0]), zs = P.map((p) => p.p[2]), cx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0, W = Math.min(8, Math.max(3, xs.length ? (Math.max(...xs) - Math.min(...xs)) / 2 + 1.5 : 3));
  const z0 = Math.max(-8, Math.min(...zs, 4) - 1.5), z1 = Math.min(Math.max(...zs, 5) + 5, Math.max(c.p.z + 0.4, Math.max(...zs, 5) + 0.8)), cell = (a: number, b: number, x: number, z: number) => Math.round((a - x) / CELL) === 0 && Math.round((b - z) / (2 * CELL)) === 0, rows: string[] = [], ray = new THREE.Vector3();
  for (let z = z0; z <= z1; z += CELL * 2) { let s = '';   // a character is twice as high as wide
    for (let x = cx - W; x <= cx + W; x += CELL) { const who = info.find((q) => cell(q.p.p[0], q.p.p[2], x, z)), here = cell(c.p.x, c.p.z, x, z);
      const solid = BOXES.some((b) => x >= b[0] - CELL / 2 && x <= b[1] + CELL / 2 && z >= b[4] - CELL && z <= b[5] + CELL), seen = ray.set(x, 1, z).project(cam).z < 1 && Math.abs(ray.x) < 1;
      s += who ? who.id : here ? '^' : solid ? '#' : seen ? '.' : ' '; }
    rows.push(`${z.toFixed(1).padStart(6)} |${s}|`); }
  const list = info.map((q) => `  ${q.id} ${(q.p.who + (q.p.extra ? ` (extra${q.p.extra.role ? `, ${q.p.extra.role}` : ''})` : '')).padEnd(22)} x ${q.p.p[0].toFixed(2).padStart(5)}  z ${q.p.p[2].toFixed(2).padStart(5)}  ${!q.on ? 'not in the picture' : `at ${Math.round((q.x + 1) * 50)} % of the width${big && q.p.extra ? `, face ${Math.round(q.face / big * 100)} % of the cast's (max 85)` : ''}${q.cut ? ', CUT BY THE EDGE' : ''}`}${q.wall ? `, HIDDEN BEHIND '${q.wall}'` : ''}${q.into ? `, INSIDE '${q.into}'` : ''}`);
  return `${rt.toFixed(1)} s, ${c.shot} (${c.setup.size})   # solid   . in the picture   ^ camera${c.p.z > z1 ? ` (off the plan: x ${c.p.x.toFixed(1)} z ${c.p.z.toFixed(1)})` : ''}   x from ${(cx - W).toFixed(1)} to ${(cx + W).toFixed(1)}, one column = ${CELL} m, z down the side\n${rows.join('\n')}\n${list.join('\n') || '  nobody'}`;
}
if (process.argv[1]?.includes('plan')) {
  const a = process.argv.slice(2), T = a.length ? a.map((x) => { const t = SHOT_REAL[x] !== undefined ? SHOT_REAL[x] + 0.5 : +x; if (Number.isNaN(t)) { console.error(`no beat '${x}' (have: ${Object.keys(SHOT_REAL).join(', ')})`); process.exit(1); } return t; }) : Object.values(SHOT_REAL).map((t) => t + 0.5);
  for (const t of T) console.log(plan(t) + '\n');
}
