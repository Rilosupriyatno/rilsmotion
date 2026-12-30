// ENGINE core/solids: which solids of the act (solids.ts: SOLIDS, LOGIC_SOLIDS) are there in a story frame. `during` (check/solid.ts) gives one a time; without it a solid is there for the whole act.
// The crowd, the gates and the plan all ask here, so a door that has opened is open for every one of them.
import * as THREE from 'three';
import * as SOL from '@story/solids';
import {whens, type Solid, type When} from '../check/solid';
import {SH, shotAt} from './clock';

const holds1 = (w: When, f: number): boolean => { if (typeof w === 'function') return w(f);
  const no = w.shots?.find((s) => !SH.some((x) => x[0] === s)); if (no !== undefined) throw new Error(`solids.ts: a solid is there in shot '${no}', and there is no such shot (have: ${SH.map((s) => s[0]).join(', ')})`);
  return f >= (w.from ?? -Infinity) && f < (w.to ?? Infinity) && (!w.shots || w.shots.includes(shotAt(f).name)); };
/** do all of these conditions hold in story frame f? */
export const holds = (when: When[] | undefined, f: number): boolean => !when || when.every((w) => holds1(w, f));
const list = (k: 'SOLIDS' | 'LOGIC_SOLIDS'): Solid[] => (SOL as unknown as Record<string, Solid[] | undefined>)[k] ?? [];
const at = (k: 'SOLIDS' | 'LOGIC_SOLIDS', f: number) => { const L = list(k); return L.some((b) => b.length > 7) ? L.filter((b) => holds(whens(b), f)) : L; };
/** what hides faces, keeps the camera out and stops hands */
export const solidsAt = (f: number): Solid[] => at('SOLIDS', f);
/** what nobody walks through */
export const logicSolidsAt = (f: number): Solid[] => at('LOGIC_SOLIDS', f);
/** where nobody can stand during [f0, f1): LOGIC_SOLIDS, and the SOLIDS that reach down among the people (no awning, no kerb), that are there at any moment of it. People keep their place for a whole take */
export const blocksIn = (f0: number, f1: number): Solid[] => [...list('LOGIC_SOLIDS'), ...list('SOLIDS').filter((b) => b[2] < 1.5 && b[3] > 0.2)].filter((b) => { const w = whens(b); if (!w.length) return true; for (let f = Math.floor(f0); f < f1; f++) if (holds(w, f)) return true; return false; });

/** does segment a->b hit the box (ignoring the last `tail` metres near b)? slab test */
export function segHits(a: THREE.Vector3, b: THREE.Vector3, bx: Solid, tail = 0.05) {
  const d = b.clone().sub(a), L = d.length(); let t0 = 0, t1 = 1 - tail / Math.max(L, 1e-6);
  const A = [a.x, a.y, a.z], D = [d.x, d.y, d.z], lo = [bx[0], bx[2], bx[4]], hi = [bx[1], bx[3], bx[5]];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-9) { if (A[i] < lo[i] || A[i] > hi[i]) return false; continue; }
    let u = (lo[i] - A[i]) / D[i], v = (hi[i] - A[i]) / D[i]; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
