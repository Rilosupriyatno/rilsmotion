// GL METER (debug, off by default): what every WebGL context of a render holds on the GPU, one line per picture per canvas.
//   --props='{"glmeter":true}' + --log=verbose: the page logs   GLMETER {"f":..,"c":..,"tex":..,"geo":..,"prog":..,"mb":..,"ms":..}
//   c = canvas id in this tab, tex/geo/prog = three's renderer.info, mb = bytes the context allocated and did not free (textures,
//   renderbuffers incl. MSAA samples, buffers), ms = time spent compiling/linking shaders so far. `GLMETER lost` = context lost.
// src/engine/tools/glmeter.ts renders a frame range with it and fails when a canvas keeps growing (a per-picture leak).
// Nothing is patched unless the prop is on: with it off the engine runs untouched.
import type * as THREE from 'three';

type GL = WebGL2RenderingContext & {__glm?: Ledger};
type Ledger = {id: number; bytes: number; ms: number; lost: boolean};
const BPP: Record<number, number> = {0x881a: 8, 0x8814: 16, 0x8058: 4, 0x8051: 3, 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x822e: 4, 0x8230: 8, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x8c43: 4, 0x8d62: 2, 0x8056: 2, 0x8057: 2};
const TYPE_BPP: Record<number, number> = {0x1401: 4, 0x140b: 8, 0x8d61: 8, 0x1406: 16, 0x1403: 2, 0x1405: 4};
const bpp = (internal: number, type?: number) => BPP[internal] ?? (type !== undefined ? TYPE_BPP[type] ?? 4 : 4);
let ids = 0;

/** install the ledger on a renderer's context (once) and return it */
export function glMeter(r: THREE.WebGLRenderer): Ledger {
  const gl = r.getContext() as GL; if (gl.__glm) return gl.__glm;
  const L: Ledger = {id: ++ids, bytes: 0, ms: 0, lost: false}; gl.__glm = L;
  const size = new Map<object, number>(), unit = {u: 0}, bound = new Map<string, object | null>();
  const desc = new Map<object, string>(); (L as any).top = () => [...size.entries()].map(([o, m]) => [[...(m as any).values()].reduce((x: number, y: number) => x + y, 0), desc.get(o)]).sort((a: any, b: any) => b[0] - a[0]).slice(0, 25);
  const set = (o: object | null | undefined, key: string, n: number, d = '') => { if (!o) return; desc.set(o, d); const m = (size.get(o) as any) ?? new Map<string, number>(); L.bytes += n - (m.get(key) ?? 0); m.set(key, n); size.set(o, m); };
  const drop = (o: object | null) => { if (!o) return; const m = size.get(o) as any as Map<string, number> | undefined; if (m) for (const v of m.values()) L.bytes -= v; size.delete(o); };
  const tex = (target: number) => bound.get(`t${unit.u}:${target >= 0x8515 && target <= 0x851a ? 0x8513 : target}`) ?? null;
  const g = gl as any, wrap = (name: string, fn: (orig: any, a: any[]) => any) => { const o = g[name].bind(gl); g[name] = (...a: any[]) => fn(o, a); };
  wrap('activeTexture', (o, a) => { unit.u = a[0] - 0x84c0; return o(...a); });
  wrap('bindTexture', (o, a) => { bound.set(`t${unit.u}:${a[0]}`, a[1]); return o(...a); });
  wrap('bindRenderbuffer', (o, a) => { bound.set('rb', a[1]); return o(...a); });
  wrap('bindBuffer', (o, a) => { bound.set(`b${a[0]}`, a[1]); return o(...a); });
  wrap('texImage2D', (o, a) => { if (a[1] === 0) { const src = a.length === 6 ? a[5] : null, w = src ? src.width ?? src.videoWidth : a[3], h = src ? src.height ?? src.videoHeight : a[4];
    set(tex(a[0]), `f${a[0]}`, w * h * bpp(a[2], a.length === 6 ? a[4] : a[7]), `tex ${w}x${h} ${a[2].toString(16)}`); } return o(...a); });
  wrap('texStorage2D', (o, a) => { const t = tex(a[0]); set(t, 's', a[3] * a[4] * bpp(a[2]) * (a[0] === 0x8513 ? 6 : 1) * (a[1] > 1 ? 4 / 3 : 1), `stor ${a[3]}x${a[4]} ${a[2].toString(16)} lv${a[1]}`); return o(...a); });
  wrap('texImage3D', (o, a) => { if (a[1] === 0) set(tex(a[0]), 'f', a[3] * a[4] * a[5] * bpp(a[2], a[8])); return o(...a); });
  wrap('texStorage3D', (o, a) => { set(tex(a[0]), 's', a[3] * a[4] * a[5] * bpp(a[2])); return o(...a); });
  wrap('renderbufferStorage', (o, a) => { set(bound.get('rb'), 'r', a[2] * a[3] * bpp(a[1]), `rb ${a[2]}x${a[3]} ${a[1].toString(16)}`); return o(...a); });
  wrap('renderbufferStorageMultisample', (o, a) => { set(bound.get('rb'), 'r', a[3] * a[4] * bpp(a[2]) * Math.max(1, a[1]), `rbms ${a[3]}x${a[4]} ${a[2].toString(16)} x${a[1]}`); return o(...a); });
  wrap('bufferData', (o, a) => { set(bound.get(`b${a[0]}`), 'b', typeof a[1] === 'number' ? a[1] : a[1]?.byteLength ?? 0, `buf`); return o(...a); });
  for (const d of ['deleteTexture', 'deleteRenderbuffer', 'deleteBuffer']) wrap(d, (o, a) => { drop(a[0]); return o(...a); });
  for (const s of ['compileShader', 'linkProgram', 'getShaderParameter', 'getProgramParameter', 'getProgramInfoLog', 'getShaderInfoLog']) wrap(s, (o, a) => { const t = performance.now(); const v = o(...a); L.ms += performance.now() - t; return v; });
  r.domElement.addEventListener('webglcontextlost', () => { L.lost = true; console.log(`GLMETER lost ${JSON.stringify({c: L.id})}`); });
  return L;
}
/** one line for this picture (call after the picture is drawn) */
export function glMeterLog(r: THREE.WebGLRenderer, f: number) {
  const L = glMeter(r), m = r.info.memory;
  if ((window as any).__glmTop !== true && L.id === 1 && f >= 19) { (window as any).__glmTop = true; console.log('GLMETER_TOP ' + JSON.stringify((L as any).top())); }
  console.log(`GLMETER ${JSON.stringify({f: Math.round(f * 100) / 100, c: L.id, tex: m.textures, geo: m.geometries, prog: r.info.programs?.length ?? 0, mb: Math.round(L.bytes / 1e5) / 10, ms: Math.round(L.ms)})}`);
}
