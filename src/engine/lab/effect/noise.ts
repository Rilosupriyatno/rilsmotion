// LAB effects: deterministic noise. CPU versions (ribbons, bakes) and the GLSL twin (flames, haze, scorch edges).
export const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const h3 = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const q = (t: number) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** value noise 0..1 with a continuous second derivative, so its curl is smooth */
export function noise3(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = q(x - i), v = q(y - j), w = q(z - k);
  const L = (dz: number) => mix(mix(h3(i, j, k + dz), h3(i + 1, j, k + dz), u), mix(h3(i, j + 1, k + dz), h3(i + 1, j + 1, k + dz), u), v);
  return mix(L(0), L(1), w);
}
const E = 0.02;
/** curl of a noise vector potential: a flow with no sources or sinks, so ribbons swirl and never bunch up or leave holes */
export function curl3(x: number, y: number, z: number): [number, number, number] {
  const A = (a: number, b: number, c: number) => noise3(a, b, c), B = (a: number, b: number, c: number) => noise3(a + 31.4, b + 17.2, c + 5.7), C = (a: number, b: number, c: number) => noise3(a - 11.8, b + 43.1, c - 27.3), d = 1 / (2 * E);
  return [(C(x, y + E, z) - C(x, y - E, z) - B(x, y, z + E) + B(x, y, z - E)) * d, (A(x, y, z + E) - A(x, y, z - E) - C(x + E, y, z) + C(x - E, y, z)) * d, (B(x + E, y, z) - B(x - E, y, z) - A(x, y + E, z) + A(x, y - E, z)) * d];
}
export const NOISE_GLSL = /* glsl */ `
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y); }
float fbm(vec2 p) { return 0.55 * vn(p) + 0.3 * vn(p * 2.03 + 7.1) + 0.15 * vn(p * 4.1 + 3.7); }
vec2 curl2(vec2 p) { const float e = 0.05; return vec2(vn(p + vec2(0.0, e)) - vn(p - vec2(0.0, e)), vn(p - vec2(e, 0.0)) - vn(p + vec2(e, 0.0))) / (2.0 * e); }
`;
