// LAB: which burned-in captions cover a face (report only). npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/lab/motion/caption_check.ts
import * as THREE from 'three';

(async () => {
const {stage, velocities} = await import('../../core/staging'); const {camAt, applyCam, charPts, ASPECT} = await import('../../camera/camera'); const {shotAt, TOTAL} = await import('../../core/clock');
const TL: any = await import('@story/timeline'); const set: any = await import('@story/set').catch(() => ({}));
const {WORDS_REAL: W, CAPS, SHOT_START: SS} = TL; const top = set.SHORTS_UI?.top as undefined | ((f: number) => number);
const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 80);
CAPS.forEach(([a, b]: number[], i: number) => { const f0 = Math.ceil(W[a][1] * 30), f1 = Math.min(TOTAL - 1, Math.floor(Math.min(W[b][2] + 0.6, CAPS[i + 1] ? W[CAPS[i + 1][0]][1] : 1e9) * 30)); const hits: Record<string, number[]> = {}; let n = 0;
  const txt = W.slice(a, b + 1).map((w: any) => w[0]).join(' '), half = txt.length > 15 ? 0.055 : 0.03, hw = Math.min(0.44, txt.length * 0.03);
  for (let f = f0; f < f1; f += 2) { n++; const st = stage(f), c = camAt(f / 30), v = velocities(f, st); applyCam(cam, c); cam.updateMatrixWorld(); const y0 = top?.(f) ?? 0.68;
    st.people.forEach((p: any, k: number) => { const q = charPts(p, f, c.p, v[k]), P = (x: THREE.Vector3) => { const z = x.clone().project(cam); return [z.x / 2 + 0.5, 0.5 - z.y / 2, z.z]; };
      const h = P(q.head), l = P(q.cheekL), r = P(q.cheekR), R = Math.abs(l[0] - r[0]) / 2, Ry = R * 9 / 16; if (h[2] > 1 || h[0] < 0 || h[0] > 1) return;
      const face = h[1] + Ry * 0.75; if (face > y0 - half && h[1] - Ry * 0.4 < y0 + half && Math.abs(h[0] - 0.5) < hw + R * 0.6) (hits[p.who] ??= []).push(+h[1].toFixed(2)); }); }
  const e = Object.entries(hits).filter(([, v]) => v.length > 2); if (e.length) console.log(`f${f0}-${f1} ${shotAt(f0).name} "${txt}"`, e.map(([w, v]) => `${w} ${Math.round(v.length / n * 100)}% headY ${v[0]}..${v[v.length - 1]}`).join(' | ')); });
})();
