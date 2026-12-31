// LAB effects: one picture pass between the lens blur and the tone curve.
//   1. the FX scene (flames, bolts, bursts, rings) is drawn on its own transparent layer, cut by the main depth: no AO, no world ink, no
//      lens blur and no wet edges from other passes, but the same tone curve and grade as everything else
//   2. the picture under it is bent (haze, shock ring), stained (scorch, frost, projected from depth), dimmed and re-lit in flat bands
//   3. the layer goes on top with a coloured ink line and its own glow
// Everything is a function of the cue list and the frame. No pass runs, and nothing is changed, on a frame without a live cue.
import * as THREE from 'three';
import {Pass} from 'postprocessing';
import {LOOKS} from '../../chars/charparts';
import {burstSheet, frostMap} from './bake';
import {silhouette} from './silhouette';
import {beamAt, cl, type Cue, DEFAULT_COLOR, env, held, lightsAt, live, MAX, pos, slashAt, sm} from './cues';
import {hash, NOISE_GLSL} from './noise';
import {bolt, Ribbons, strand, strandFade} from './ribbon';
import type {V3} from '../../core/clock';
import {holds} from '../../core/solids';
import {type Solid, whens} from '../../check/solid';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const Q_VERT = 'varying vec2 vUv; varying float vZ; void main() { vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); vZ = -m.z; gl_Position = projectionMatrix * m; }';
const DEPTH = /* glsl */ `
#include <packing>
uniform sampler2D tDepth; uniform vec2 texel; uniform vec2 nf;
float dist(vec2 uv) { return -perspectiveDepthToViewZ(textureLod(tDepth, uv, 0.0).x, nf.x, nf.y); }
float seen(float z, float soft) { return clamp((dist(gl_FragCoord.xy * texel) - z) / soft + 0.5, 0.0, 1.0); }
`;
const Q_HEAD = `varying vec2 vUv; varying float vZ; uniform vec3 col; uniform vec4 a; uniform vec4 b;\n${DEPTH}${NOISE_GLSL}
float cut(float e, float x) { float w = fwidth(x) + 1e-4; return smoothstep(e - w, e + w, x); }`;
/** a = (time, seed, strength, extra), b = (width m, height m, phase, extra). Colours are linear and may pass 1: the glow takes what is above. */
const QUADS = {
  // a flame coat: teardrop, tongues torn off by a curl warp, three flat tones, white-hot rim
  aura: `void main() { vec2 p = vec2((vUv.x - 0.5) * b.x, vUv.y * b.y); float t = a.x, y = vUv.y;
    vec2 q = p * 2.1 + vec2(a.y * 9.0, -t * 0.105); vec2 w = curl2(q) * 0.12 + curl2(q * 2.3 + 5.0) * 0.045; p += w * (0.25 + 1.3 * y);
    float yy = p.y / b.y, prof = (0.60 + 0.32 * sin(clamp(yy * 1.9, 0.0, 1.57) )) * pow(clamp(1.0 - yy, 0.0, 1.0), 0.62) * (0.45 + 0.55 * smoothstep(0.0, 0.22, yy)) * smoothstep(-0.02, 0.05, yy);
    float tong = vn(vec2(p.x * 5.2 + a.y, p.y * 1.5 - t * 0.17)) - 0.5; float half_ = b.x * 0.40 * prof * (1.0 + tong * (0.35 + 1.1 * yy)) * (0.75 + 0.25 * a.z) * smoothstep(1.0, 0.86, y);
    float d = half_ - abs(p.x); if (d < -0.02) discard; float s = d / (b.x * 0.4);
    float e0 = cut(0.0, s), e1 = cut(0.075, s), e2 = cut(0.20, s), e3 = cut(0.42, s);
    vec3 hot = mix(col, vec3(1.0), 0.72) * 1.75; vec3 c = mix(hot, col * 1.25, e1); float al = mix(0.95, 0.72, e1); c = mix(c, col * 0.8, e2); al = mix(al, 0.42, e2); al = mix(al, 0.16, e3);
    al *= e0 * smoothstep(0.0, 0.10, y) * a.z * seen(vZ, 0.04); gl_FragColor = vec4(c * al, al * 0.8); }`,
  // the same coat thickened (power > 1, its own shader so power <= 1 stays bit-exact). As u grows the curl-torn teardrop gives way to a
  // steady egg (widest at the shoulders, pointed above the head) whose edge is a sawtooth of sharp tongues that scroll up; one row = one
  // span, so nothing breaks off. Cel bands: white rim, bright band, saturated body, white-blue core round the person.
  // a.w = u 0..1 (power 1..2.5); b.z = surge 0..1; b.w = 1 the outer coat behind (rim and one band only)
  auraX: `void main() { float u = a.w, t = a.x, o = max(b.w, 0.0), y = vUv.y, X = (vUv.x - 0.5) * b.x; vec2 p = vec2(X, y * b.y);
    vec2 q = p * 2.1 + vec2(a.y * 9.0, -t * 0.105); vec2 w = curl2(q) * 0.12 + curl2(q * 2.3 + 5.0) * 0.045; vec2 pc = p + w * (0.25 + 1.3 * y);
    float yc = pc.y / b.y, pr = (0.60 + 0.32 * sin(clamp(yc * 1.9, 0.0, 1.57))) * pow(clamp(1.0 - yc, 0.0, 1.0), 0.62) * (0.45 + 0.55 * smoothstep(0.0, 0.22, yc)) * smoothstep(-0.02, 0.05, yc);
    float tong = vn(vec2(pc.x * 5.2 + a.y, pc.y * 1.5 - t * 0.17)) - 0.5, dc = b.x * 0.40 * pr * (1.0 + tong * (0.35 + 1.1 * yc)) * smoothstep(1.0, 0.86, y) - abs(pc.x);
    float sx = X + b.x * 0.025 * sin(t * 0.045 + a.y * 4.0) * y * y, side = step(0.0, sx), sh = 0.46, xs = (y - sh) / (1.0 - sh);
    float egg = y < sh ? 0.62 + 0.38 * sin(y / sh * 1.5708) : (1.0 - xs) * (1.0 + 0.9 * xs);
    float A = (0.10 + 0.22 * y) * (1.0 - 0.6 * smoothstep(0.85, 1.0, y)), r = abs(sx) / (b.x * 0.40) - egg * (1.0 + 0.07 * b.z);
    float ph = y * 7.0 - t * (0.16 + 0.05 * u) + a.y * 3.0 + side * 0.5 - max(r, 0.0) * 4.0, n = floor(ph), tooth = pow(fract(ph), 1.7) * (0.45 + 0.55 * h21(vec2(n, side * 31.7 + a.y)));
    float dn = b.x * 0.40 * (A * tooth * smoothstep(-0.12, 0.0, r) - r);
    float d = mix(dc, dn, smoothstep(0.0, 0.4, u)); if (d < -0.02) discard; float s = d / (b.x * 0.4);
    float e0 = cut(0.0, s), e1 = cut(mix(0.06 + 0.03 * u, 0.045, o), s), e2 = cut(0.17 + 0.03 * u, s), e3 = cut(0.50, s);
    vec3 hot = mix(col, vec3(1.0), 0.72) * 1.75 * (1.0 + 0.3 * u * b.z), c = mix(hot, col * 1.45, e1); float al = mix(0.95, 0.85, e1);
    c = mix(c, col * 1.05, e2); al = mix(al, 0.52 + 0.08 * u, e2); float e4 = e3 * (1.0 - smoothstep(0.55, 0.72, y)); c = mix(c, mix(col, vec3(1.0), 0.5) * 1.5, e4); al = mix(al, 0.75, e4);
    float sk = vn(vec2(X * 14.0 + a.y * 5.0, y * 2.0 - t * 0.09)); c = mix(c, col * 1.7, (1.0 - o) * cut(0.80, sk) * e2 * (1.0 - e3));
    if (o > 0.5) { c = mix(mix(col, vec3(1.0), 0.45) * 1.4, col * 1.3, e1); al = mix(0.85, 0.5, e1) * (1.0 - e2); }
    if (b.w < 0.0) al *= 1.0 + b.w * e2 * 0.85;
    al *= e0 * smoothstep(0.0, 0.10, y) * a.z * seen(vZ, 0.04); gl_FragColor = vec4(c * al, al * 0.8); }`,
  // the gathering point: hard white core, cel ring that closes in, four-point star
  core: `void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), k = a.z; float body = 1.0 - cut(b.z, r), halo = 1.0 - cut(b.z * 1.9, r), ring = (1.0 - cut(a.w + 0.012, r)) * cut(a.w - 0.012, r);
    vec2 s = abs(p); float star = 1.0 - cut(b.w, s.x * s.y * 40.0 + 0.55 * r * r); star *= step(0.001, b.w);
    vec3 c = mix(col * 1.3, vec3(2.6), max(body, star)); float al = max(max(body, star), max(halo * 0.55, ring * 0.8)); al *= k * seen(vZ, 0.05); gl_FragColor = vec4(c * al, al); }`,
  // a flat ring on the ground with torn edges, trailing a second thinner one
  ring: `void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), g = atan(p.y, p.x), R = a.z, w = a.w; vec2 dir = vec2(cos(g), sin(g));
    float n = vn(dir * 5.0 + a.y) - 0.5, m = vn(dir * 13.0 + a.y * 3.0) - 0.5; float x = r - R + w * (n * 0.9);
    float band = cut(-w * (1.1 + 1.6 * m), x) * (1.0 - cut(0.0, x)); float r2 = r - R * 0.72 + w * n; band = max(band, 0.7 * cut(-w * 0.22, r2) * (1.0 - cut(0.0, r2)) * step(0.0, m + 0.12));
    float al = band * b.z * seen(vZ, 0.06); float hot = cut(-w * 0.42, x); gl_FragColor = vec4(mix(col * 1.2, vec3(2.0), hot) * al, al); }`,
  // one drawing of the flipbook, cut into flat tones: heat first, then paper-white smoke
  sheet: `uniform sampler2D tSheet; void main() { float k = a.x; vec2 cell = vec2(mod(k, 4.0), 3.0 - floor(k / 4.0)); vec2 uv = (cell + clamp(vUv, 0.01, 0.99)) / 4.0; vec4 s = textureLod(tSheet, uv, 0.0);
    float al = cut(0.24, s.r); if (al < 0.01) discard; float li = s.g, heat = s.b * a.z;
    vec3 smoke = mix(vec3(0.34, 0.33, 0.48), vec3(0.74, 0.73, 0.84), cut(0.44, li)); smoke = mix(smoke, vec3(1.02, 1.0, 0.98), cut(0.62, li)); smoke = mix(smoke, smoke * mix(col, vec3(1.0), 0.45), 0.55);
    vec3 c = mix(smoke, col * 1.05, cut(0.16, heat)); c = mix(c, mix(col, vec3(1.0), 0.45) * 1.5, cut(0.34, heat)); c = mix(c, vec3(2.4), cut(0.56, heat));
    al *= b.z * seen(vZ, 0.12); gl_FragColor = vec4(c * al, al); }`,
  // a beam along x: a ball at the hands, a boiling shaft, a blunt head. a = time, seed, thickness 0..1, tail m (0 = standing beam); b = quad w, h, radius, head m
  beam: `void main() { float t = a.x, R = b.z * a.z, pad = b.z * 3.0, x = vUv.x * b.x - pad, y = (vUv.y - 0.5) * b.y, H = b.w; if (R < 1e-4) discard;
    float n = vn(vec2(x * 2.2 - t * 0.55 + a.y, sign(y) * 3.0 + a.y)) - 0.5, m = vn(vec2(x * 7.0 - t * 1.3, sign(y) * 7.0 + a.y)) - 0.5, d;
    float hd = length(vec2((x - H) * (x > H ? 1.0 : 0.55), y)) - R * (1.45 + 0.25 * m);
    if (a.w > 0.0) { float u = clamp(1.0 + (x - H) / a.w, 0.0, 1.0); d = x > H ? 9.0 : abs(y) - R * 1.3 * pow(u, 1.6) * (1.0 + 0.9 * m); d = min(d, hd); if (x < H - a.w) discard; }
    else { float body = abs(y) - R * (0.62 + 0.38 * smoothstep(0.0, R * 4.0, x)) * (1.0 + 0.34 * n + 0.22 * m); body = max(body, max(-x, x - H)); d = min(min(body, hd), length(vec2(x, y)) - R * (1.25 + 0.2 * m)); }
    if (a.w < 0.0) { float u = smoothstep(H - R * 2.6, H, x), j = vn(vec2(y * 9.0 / R * 0.16, t * 0.9 + a.y)) - 0.5; d = max(abs(y) - R * (0.62 + 0.38 * smoothstep(0.0, R * 4.0, x)) * (1.0 + 0.34 * n + 0.22 * m) - R * 0.95 * u * u * u * (1.0 + 1.5 * m), max(-x, x - H - R * (0.18 + 0.9 * j) + 0.22 * y * y / R)); d = min(d, length(vec2(x, y)) - R * (1.25 + 0.2 * m)); }   // stopped by a body or a wall: a flat head that splashes out
    float s = -d / R, e0 = cut(-0.34 - 0.5 * m, s), e1 = cut(0.0, s), e2 = cut(0.24, s), e3 = cut(0.46, s); if (e0 < 0.01) discard;
    vec3 c = mix(col * 0.85, col * 1.35, e1); c = mix(c, mix(col, vec3(1.0), 0.6) * 1.6, e2); c = mix(c, vec3(2.3), e3); float al = mix(0.42, 1.0, e1) * e0 * seen(vZ, 0.06); gl_FragColor = vec4(c * al, al); }`,
  // a crescent, belly toward +x. a = time, seed, swept 0..1, thickness; b = opacity, tear, 0, 0
  slash: `void main() { vec2 p = (vUv - 0.5) * 2.5; float r = length(p), g = atan(p.y, p.x), half_ = 1.45, u = g / half_; if (abs(u) > 0.99 || r < 0.35) discard; float to = 1.0 - 2.0 * a.z;
    float prof = pow(max(cos(u * 1.5708), 0.0), 0.75) * smoothstep(0.0, 0.12, u - to), w = a.w * prof, n = vn(vec2(g * 9.0 + a.y, a.x * 0.2)) - 0.5, n2 = vn(vec2(g * 26.0 + a.y * 3.0, r * 1.5 + a.x * 0.35)); if (w < 0.004) discard;
    float out_ = 1.0 - r, inn = out_ - w * (1.0 + 0.5 * n); float body = cut(0.0, out_) * (1.0 - cut(0.0, inn)); float tr = cut(0.0, out_) * (1.0 - cut(w * (0.9 + 1.6 * n2), out_ - w * 0.6)) * step(0.42, n2) * b.y;
    float hot = 1.0 - cut(w * 0.38, out_), mid = 1.0 - cut(w * 0.7, out_); vec3 c = mix(col * 0.95, mix(col, vec3(1.0), 0.5) * 1.5, mid); c = mix(c, vec3(2.4), hot); float al = max(body, tr * 0.55) * b.x * seen(vZ, 0.05); if (al < 0.01) discard; gl_FragColor = vec4(c * al, al); }`,
  // a magic circle: two rims, a turning star, marks between the rims. a = time, seed, drawn 0..1, turn; b = opacity, flare, 0, 0
  circle: `float ln(float d, float w) { float f = fwidth(d) + 1e-4; return 1.0 - smoothstep(w, w + f * 1.2, abs(d)); }
    float star(vec2 p, float n, float r) { float g = atan(p.y, p.x), s = 6.28318 / n; g = mod(g, s) - s * 0.5; return length(p) * cos(g) - r; }
    void main() { vec2 p = (vUv - 0.5) * 2.1; float r = length(p); if (r > 1.04) discard; float g = atan(p.y, p.x) / 6.28318 + 0.5, k = a.z, on = step(g, k), c1 = cos(a.w), s1 = sin(a.w); vec2 q = mat2(c1, -s1, s1, c1) * p, q2 = mat2(c1, s1, -s1, c1) * p;
      float l = max(ln(r - 0.98, 0.014), ln(r - 0.76, 0.009)) * on; l = max(l, ln(r - 0.36, 0.010) * step(1.0 - g, k));
      float in_ = step(r, 0.76) * smoothstep(0.35, 0.8, k); l = max(l, ln(star(q, 3.0, 0.375), 0.009) * in_); l = max(l, ln(star(-q, 3.0, 0.375), 0.009) * in_); l = max(l, ln(star(q2, 4.0, 0.25), 0.007) * step(r, 0.36) * smoothstep(0.6, 1.0, k));
      float N = 22.0, ga = fract(atan(q2.y, q2.x) / 6.28318 + 1.0) * N, id = floor(ga); vec2 m = vec2(fract(ga) - 0.5, (r - 0.87) / 0.085); float h = h21(vec2(id, a.y)), h2 = h21(vec2(id, a.y + 7.0)), h3 = h21(vec2(id, a.y + 13.0));
      float ru = step(abs(m.x + 0.14), 0.07) * step(abs(m.y), 0.75); ru = max(ru, step(abs(m.y - (h * 1.2 - 0.6)), 0.14) * step(abs(m.x), 0.22)); ru = max(ru, step(0.4, h2) * step(abs(m.x - 0.15), 0.07) * step(abs(m.y - 0.35 * sign(h3 - 0.5)), 0.4)); l = max(l, ru * on * step(h21(vec2(id, 3.0)), k * 1.4));
      float fill = (0.10 + 0.10 * step(0.76, r) + 0.5 * b.y * (1.0 - r)) * step(r, 0.98) * smoothstep(0.75, 1.0, k); float al = max(l, fill) * b.x * seen(vZ, 0.06); if (al < 0.01) discard; vec3 c = mix(col, mix(col, vec3(1.0), 0.55 + 0.4 * b.y) * (1.7 + b.y), l); gl_FragColor = vec4(c * al, al); }`,
  // one stone: a hashed polygon in three flat tones, lit from below by the power. a = angle, seed, opacity, 0
  rock: `void main() { vec2 p = (vUv - 0.5) * 2.0; float c1 = cos(a.x), s1 = sin(a.x); vec2 q = mat2(c1, -s1, s1, c1) * p; float d = -9.0; vec2 bn = vec2(0.0); for (int i = 0; i < 7; i++) { float g = (float(i) + 0.7 * h21(vec2(float(i), a.y))) * 0.8976; vec2 n = vec2(cos(g), sin(g)); float e = dot(q, n) - (0.55 + 0.3 * h21(vec2(float(i), a.y + 5.0))); if (e > d) { d = e; bn = n; } }
    float al = (1.0 - cut(0.0, d)) * a.z * seen(vZ, 0.05); if (al < 0.01) discard; vec2 n = vec2(dot(bn, vec2(c1, s1)), dot(bn, vec2(-s1, c1))); float in_ = 1.0 - cut(-0.32, d); vec3 c = mix(vec3(0.20, 0.17, 0.23), vec3(0.42, 0.37, 0.42), cut(-0.1, n.y)); c = mix(c, vec3(0.30, 0.26, 0.32), in_); c = mix(c, col * 1.1, (1.0 - in_) * (1.0 - cut(-0.45, n.y))); gl_FragColor = vec4(c * al, al); }`,
  // a contact: a star of hard spikes, white with a coloured rim, and a hole that opens in it. a = time, seed, spread 0..1, hole 0..1
  hit: `void main() { vec2 p = (vUv - 0.5) * 2.0; float r = length(p), g = atan(p.y, p.x) / 6.28318 + 0.5, N = 15.0, id = floor(g * N), x = abs(fract(g * N) - 0.5) * 2.0, h = h21(vec2(id, a.y + a.x));
    float R = (0.34 + 0.64 * h * h * pow(1.0 - x, 1.5)) * a.z, d = R - r, in_ = r - a.w * (0.30 + 0.5 * h); if (d < -0.02) discard; float al = cut(0.0, d) * cut(0.0, in_) * seen(vZ, 0.3); if (al < 0.01) discard;
    float m = min(d, in_ + 0.09 * (1.0 - step(0.01, a.w))); vec3 c = mix(col * 1.15, mix(col, vec3(1.0), 0.6) * 1.8, cut(0.035, m)); c = mix(c, vec3(2.6), cut(0.085, m)); gl_FragColor = vec4(c * al, al); }`,
  // lines from the edge of the picture to a point, over everything. a = time, seed, strength, free middle m; b = w m, h m, count, 0
  streaks: `void main() { vec2 p = (vUv - 0.5) * b.xy; float r = length(p), g = atan(p.y, p.x) / 6.28318 + 0.5, id = floor(g * b.z), h = h21(vec2(id, a.y + a.x)), h2 = h21(vec2(id, a.y + a.x + 9.0)), x = abs(fract(g * b.z) - 0.5) * 2.0, r0 = a.w * (1.0 + 1.3 * h2);
    float w = (0.10 + 0.55 * h) * smoothstep(r0, r0 + a.w * 2.5, r) * step(0.42, h2); float al = (1.0 - cut(w, x)) * step(r0, r) * a.z; if (al < 0.01) discard; vec3 c = mix(mix(col, vec3(1.0), 0.35) * 1.3, vec3(1.7), 1.0 - cut(w * 0.55, x)); gl_FragColor = vec4(c * al, al); }`,
  // a person left behind: his own drawing (silhouette.ts) pressed into three tones of the colour, torn into strips. a = time, seed, strength, 0; b = quad w, h, tear, dir
  ghost: `uniform sampler2D tBody; void main() { vec2 uv = vUv; float row = floor(uv.y * b.y * 32.0), tr = h21(vec2(row, a.y)); uv.x += b.z * tr * tr * 0.32; vec4 s = textureLod(tBody, uv, 0.0); if (uv.x > 1.0 || s.a < 0.02) discard;
    float lo = 1.0; for (int i = 0; i < 8; i++) { float g = float(i) * 0.7854; lo = min(lo, textureLod(tBody, uv + vec2(cos(g), sin(g)) * 0.016 / b.xy, 0.0).a); }
    float al = smoothstep(0.35, 0.65, s.a) * step(b.z * 0.95, h21(vec2(row, a.y + 9.0)) + 0.25) * a.z * seen(vZ, 0.05); if (al < 0.01) discard;
    float li = dot(s.rgb, vec3(0.3, 0.55, 0.15)), tone = li < 0.02 ? 0.22 : li < 0.10 ? 0.5 : li < 0.35 ? 0.8 : 1.25; vec3 c = mix(col * tone, s.rgb * (0.5 + 0.7 * col), 0.38); c = mix(c, mix(col, vec3(1.0), 0.5) * 1.5, 1.0 - smoothstep(0.3, 0.7, lo)); gl_FragColor = vec4(c * al, al); }`,
};
const R_VERT = 'attribute vec4 tint; attribute vec2 edge; varying vec4 vT; varying vec2 vE; varying float vZ; void main() { vT = tint; vE = edge; vec4 m = modelViewMatrix * vec4(position, 1.0); vZ = -m.z; gl_Position = projectionMatrix * m; }';
const R_FRAG = `varying vec4 vT; varying vec2 vE; varying float vZ;\n${DEPTH}
void main() { float v = abs(vE.x), w = fwidth(v) + 1e-4, k = 1.0 - smoothstep(vE.y - w, vE.y + w, v); float al = vT.a * seen(vZ, 0.05); gl_FragColor = vec4(mix(vT.rgb * 1.25, mix(vT.rgb, vec3(1.0), 0.85) * 2.3, k) * al, al); }`;

const COMP = /* glsl */ `
#define NL ${MAX.light}
#define ND ${MAX.decal}
#define NH ${MAX.haze}
#define NR ${MAX.ring}
varying vec2 vUv; uniform sampler2D tBase, tFx, tGlow, tWide, tFrost; uniform mat4 camW; uniform vec2 proj; uniform float px, asp, T, dim, impact; uniform vec3 dimCol, impCol; uniform vec2 impAt;
uniform vec4 lP[NL], lC[NL]; uniform vec3 lS[NL]; uniform vec4 dP[ND], dQ[ND], dN[ND], dA[ND], dB[ND]; uniform vec3 dC[ND]; uniform vec4 hP[NH], hQ[NH]; uniform vec4 rP[NR];
${DEPTH}${NOISE_GLSL}
vec3 view(vec2 uv, float d) { vec2 n = uv * 2.0 - 1.0; return vec3(n.x * d / proj.x, n.y * d / proj.y, -d); }
float st(float e, float x, float w) { return smoothstep(e - w, e + w, x); }
void main() {
  vec2 uv = vUv, off = vec2(0.0); float split = 0.0, d0 = dist(uv);
  for (int i = 0; i < NH; i++) { vec4 h = hP[i], q = hQ[i]; if (q.x <= 0.0) continue; vec2 p = vec2((uv.x - h.x) * asp, uv.y - h.y); float m = 1.0 - smoothstep(0.35, 1.0, length(p / vec2(h.w, h.w * q.z))); if (m <= 0.0 || d0 < h.z) continue;
    vec2 s = p / h.w * vec2(3.4, 2.2) + vec2(q.w, -T * 0.075); vec2 o = curl2(s) * 0.7 + curl2(s * 2.1 + 3.0) * 0.35; vec2 u2 = o * m * q.x / vec2(1080.0, 1920.0); if (dist(uv + u2) > h.z) off += u2; }
  for (int i = 0; i < NR; i++) { vec4 r = rP[i]; if (r.w <= 0.0) continue; vec2 p = vec2((uv.x - r.x) * asp, uv.y - r.y); float l = length(p), x = (l - r.z) / (0.035 + 0.22 * r.z); float k = exp(-x * x * 3.0) * r.w; off -= p / max(l, 1e-4) * k / vec2(1080.0, 1920.0); split += k; }
  uv = clamp(uv + off, vec2(0.001), vec2(0.999)); vec3 c = textureLod(tBase, uv, 0.0).rgb;
  if (split > 0.5) { vec2 e = off * 0.22; c.r = textureLod(tBase, uv + e, 0.0).r; c.b = textureLod(tBase, uv - e, 0.0).b; }

  float d = dist(uv); bool sky = d > nf.y * 0.5; vec3 V = view(uv, d), P = (camW * vec4(V, 1.0)).xyz;
  vec2 ex = vec2(texel.x, 0.0) * 3.0, ey = vec2(0.0, texel.y) * 3.0; vec3 l1 = V - view(uv - ex, dist(uv - ex)), l2 = view(uv + ex, dist(uv + ex)) - V, u1 = V - view(uv - ey, dist(uv - ey)), u2 = view(uv + ey, dist(uv + ey)) - V;
  vec3 N = normalize(cross(abs(l1.z) < abs(l2.z) ? l1 : l2, abs(u1.z) < abs(u2.z) ? u1 : u2)); N = normalize((camW * vec4(N, 0.0)).xyz);

  vec3 glowAdd = vec3(0.0);
  if (!sky) for (int i = 0; i < ND; i++) { vec4 D = dP[i], Q = dQ[i]; if (D.w <= 0.0) continue; vec3 n = dN[i].xyz, r = P - D.xyz; bool boxed = dA[i].w > 0.5; if (boxed ? any(lessThan(P, dA[i].xyz)) || any(greaterThan(P, dB[i].xyz)) || dot(N, n) < -0.5 : abs(dot(r, n)) > 0.10 || dot(N, n) < 0.6) continue;
    vec3 tx = normalize(abs(n.y) > 0.7 ? cross(vec3(0.0, 0.0, 1.0), n) : cross(vec3(0.0, 1.0, 0.0), n)), ty = cross(n, tx); vec2 q = vec2(dot(r, tx), dot(r, ty)); if (boxed && dot(N, n) < 0.6) { float far = abs(dot(r, n)), a = dot(N, tx), b = dot(N, ty); if (abs(a) > abs(b)) q.x += sign(a) * far; else q.y += sign(b) * far; }   // round the corner the mark is folded, not cut
    q /= D.w; float l = length(q); if (l > 1.0) continue; float lum = dot(c, vec3(0.3, 0.59, 0.11)), aa = fwidth(l) + 0.004;
    if (dN[i].w < 0.5) { // scorch: Q = grow, heat, keep, seed
      vec2 g = q / max(l, 1e-3); float sp = vn(g * 3.2 + Q.w) * 0.55 + vn(g * 11.0 + Q.w * 2.0) * 0.45, n2 = fbm(q * 7.0 + Q.w); float e = Q.x * (0.42 + 0.55 * sp * sp + 0.16 * n2);
      float keep = st(1.0 - Q.z, n2 * 0.9 + 0.28 * (1.0 - l), 0.05); float s1 = 1.0 - st(e, l, aa), s2 = 1.0 - st(e * 0.74, l + 0.10 * (n2 - 0.5), aa), s3 = 1.0 - st(e * 0.42, l + 0.16 * (n2 - 0.5), aa);
      vec3 b = mix(c, c * vec3(0.50, 0.44, 0.46), s1 * keep); b = mix(b, c * vec3(0.24, 0.20, 0.24), s2 * keep); b = mix(b, c * vec3(0.10, 0.08, 0.11), s3 * keep); c = b;
      float cr = abs(vn(q * 6.5 + Q.w * 3.0) - 0.5) + 0.10 * vn(q * 21.0); float hot = 1.0 - st(0.012 + 0.085 * Q.y, cr, 0.012); float rim = (1.0 - st(0.030 * Q.y, abs(l - e * 0.78 + 0.08 * (n2 - 0.5)), 0.008)) * step(0.35, n2);
      float h = max(hot * s2, rim * s1) * step(0.02, Q.y); glowAdd += mix(dC[i], vec3(1.0), 0.18 * Q.y * Q.y) * h * (0.5 + 1.6 * Q.y); c *= 1.0 - 0.7 * h; }
    else if (dN[i].w > 2.5) { // scorch: Q = grow, heat, keep, seed. Soot blown outward: black in the middle, long uneven rays, a soft end
      vec2 g = q / max(l, 1e-3); float ray = vn(g * 4.0 + Q.w) * 0.5 + vn(g * 15.0 + Q.w * 2.0) * 0.5, n2 = fbm(q * 6.0 + Q.w), e = Q.x * (0.40 + 0.75 * ray * ray + 0.10 * n2), keep = st(1.0 - Q.z, n2 * 0.9 + 0.28 * (1.0 - l), 0.05);
      float s1 = 1.0 - smoothstep(e * 0.72, e * 1.02, l), s2 = 1.0 - smoothstep(e * 0.42, e * 0.70, l + 0.10 * (n2 - 0.5)), s3 = 1.0 - st(e * 0.34, l + 0.18 * (n2 - 0.5), 0.05); c = mix(c, c * vec3(0.42, 0.37, 0.38), s1 * keep); c = mix(c, c * vec3(0.30, 0.25, 0.27), s2 * keep); c = mix(c, c * vec3(0.35, 0.30, 0.33), s3 * keep);
      float em = step(0.62, vn(q * 26.0 + Q.w * 5.0)) * s2 * (1.0 - st(Q.y, l / max(e, 1e-3) * 0.8, 0.06)) * step(0.02, Q.y); glowAdd += mix(dC[i], vec3(1.0), 0.12) * em * (0.4 + 1.5 * Q.y); }
    else if (dN[i].w > 1.5) { // cracks: Q = grow, heat, keep, seed. Jagged spokes of unlike length that thin out, with side forks
      float g = atan(q.y, q.x) / 6.28318 * 11.0, wob = (vn(q * 5.0 + Q.w) - 0.5) * 1.5 + (vn(q * 17.0 + Q.w) - 0.5) * 0.45, sg = g + wob * smoothstep(0.02, 0.4, l), id = mod(floor(sg), 11.0), len = (0.5 + 0.5 * h21(vec2(id, Q.w))) * Q.x, w = 0.030 * (1.0 - l / max(len, 1e-3));
      float sd = abs(fract(sg) - 0.5) * l * 0.571, cr = step(l, len) * (1.0 - st(w, sd, aa * 0.7)); float fk = abs(vn(q * 7.0 + Q.w * 2.0) - 0.5); cr = max(cr, (1.0 - st(0.022, fk, 0.02)) * step(l, len * 0.7) * step(0.12, l) * (1.0 - st(0.16, sd, 0.02)));
      cr = max(cr, 1.0 - st(0.07 * Q.x, l + 0.05 * wob, aa)) * Q.z; c = mix(c, c * vec3(0.10, 0.08, 0.12), cr); glowAdd += mix(dC[i], vec3(1.0), 0.08) * cr * Q.y * 1.25; }
    else { // frost: Q = front 0..1, unused, keep, seed
      float sr = Q.w; mat2 m = mat2(cos(sr), -sin(sr), sin(sr), cos(sr)); vec4 f = textureLod(tFrost, m * q * 0.5 + 0.5, 0.0); float tone = fract(f.g * 41.0), keep = 1.0 - st(Q.z, 0.12 + 0.8 * tone, 0.03);
      float plate = 1.0 - st(Q.x, f.g, 0.008), fern = (1.0 - st(Q.x * 1.12, f.r, 0.006)) * f.b; plate *= keep; fern *= keep; float edge = plate * (1.0 - st(0.055, f.a, 0.03)), front = plate * st(Q.x - 0.045, f.g, 0.01) * step(Q.x, 0.999);
      float k = 0.42 + 0.72 * sqrt(max(lum, 0.0)); vec3 ice = mix(dC[i] * 0.62, mix(dC[i], vec3(1.0), 0.45), floor(tone * 3.0) / 2.0) * k; c = mix(c, ice, plate * 0.80); c = mix(c, vec3(0.92, 0.98, 1.0) * k * 1.15, max(edge * 0.55, max(fern * 0.92, front * 0.85))); glowAdd += dC[i] * front * 0.35; } }

  vec3 lit = vec3(0.0); float lift = 0.0;
  if (!sky) for (int i = 0; i < NL; i++) { float I = lC[i].w; if (I <= 0.0) continue; vec3 L = lP[i].xyz - P; float l = length(L), x = 1.0 - l / lP[i].w; if (x <= 0.0) continue;
    float band = 0.34 * st(0.0, x, 0.03) + 0.33 * st(0.33, x, 0.015) + 0.33 * st(0.62, x, 0.012); float f = clamp(dot(N, L / l), 0.0, 1.0); f = 0.35 + 0.65 * st(0.16, f, 0.14);
    vec2 dir = vec2((lS[i].x - uv.x) * asp, lS[i].y - uv.y); dir /= max(length(dir), 1e-3); if (lS[i].z > 0.5) dir = -dir;
    float w = clamp(26.0 / d, 3.0, 9.0) * px; vec2 so = uv + dir * w * texel; float rim = step(0.12 + 0.02 * d, dist(so) - d) * (1.0 - step(0.02, abs(dot(N, vec3(0.0, 1.0, 0.0))) - 0.9));
    if (lS[i].z > 0.5) { so = uv + vec2(dir.x > 0.0 ? 1.0 : -1.0, 0.0) * w * texel; rim = max(rim, step(0.12 + 0.02 * d, dist(so) - d)); }
    lit += lC[i].rgb * I * band * (f * (lS[i].z > 0.5 ? 0.55 : 1.0)); glowAdd += mix(lC[i].rgb, vec3(1.0), 0.35) * rim * band * min(I, 1.4) * 0.9; lift = max(lift, band * min(1.0, I)); }
  vec3 dark = c * mix(vec3(1.0), dimCol, dim); c = mix(dark, c, 0.45 * lift * dim) + (c * 0.85 + 0.018) * lit / (1.0 + 0.45 * max(lit.r, max(lit.g, lit.b))) + glowAdd;

  vec4 fx = textureLod(tFx, vUv, 0.0), o = vec4(0.0); vec2 r = 3.0 * px * texel;
  for (int i = 0; i < 8; i++) { float g = float(i) * 0.7854; vec4 s = textureLod(tFx, vUv + vec2(cos(g), sin(g)) * r, 0.0); if (s.a > o.a) o = s; }
  float line = st(0.80, o.a, 0.08) * (1.0 - st(0.45, fx.a, 0.25)); vec3 oc = o.rgb / max(max(o.r, max(o.g, o.b)), 1e-3); c = mix(c, oc * oc * 0.16, line * 0.85);
  c = c * (1.0 - fx.a) + fx.rgb; c += textureLod(tGlow, vUv, 0.0).rgb * 0.55 + textureLod(tWide, vUv, 0.0).rgb * 0.75;
  if (impact > 0.5) { vec2 p = vec2((vUv.x - impAt.x) * asp, vUv.y - impAt.y); float l = length(p), g = atan(p.y, p.x), y = dot(c, vec3(0.3, 0.59, 0.11)); vec2 dr = p / max(l, 1e-4); float ray = step(0.60 - 0.12 * min(l, 1.0), vn(dr * 24.0 + impact * 9.0)) * smoothstep(0.16, 0.24, l + 0.1 * vn(dr * 9.0));
    float m = st(0.11, y, 0.02); m = mix(m, 1.0 - m, step(1.5, impact)); m = max(m * (1.0 - ray), ray * step(1.5, impact)); c = mix(vec3(0.004), mix(impCol, vec3(1.0), 0.8), m); }
  gl_FragColor = vec4(c, 1.0);
}`;
const BLUR = 'varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 dir; uniform float cutAt; void main() { vec3 s = vec3(0.0); float w = 0.0; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 18.0); vec3 c = min(textureLod(tSrc, vUv + dir * float(i), 0.0).rgb, 4.0); if (cutAt > 0.0) c *= smoothstep(cutAt, cutAt + 0.5, max(c.r, max(c.g, c.b))); s += c * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }';
const COPY = 'varying vec2 vUv; uniform sampler2D tSrc; void main() { gl_FragColor = textureLod(tSrc, vUv, 0.0); }';

/** the box a mark is painted on, a hair larger than the solid; several slices of one solid (turnedBox) count as one. null = not there in frame f */
const boxOf = (on: Solid | Solid[], f: number): [V3, V3] | null => { const L = (typeof on[0] === 'number' ? [on as Solid] : on as Solid[]).filter((b) => holds(whens(b), f)), e = 0.025; if (!L.length) return null; const lo = (i: number) => Math.min(...L.map((b) => b[i] as number)) - e, hi = (i: number) => Math.max(...L.map((b) => b[i] as number)) + e; return [[lo(0), lo(2), lo(4)], [hi(1), hi(3), hi(5)]]; };
const v4 = (n: number) => Array.from({length: n}, () => new THREE.Vector4()), v3 = new THREE.Vector3(), COL = new Map<string, THREE.Color>();
const color = (h = DEFAULT_COLOR) => { let c = COL.get(h); if (!c) COL.set(h, c = new THREE.Color(h)); return c; };
const rt = (samples = 0) => new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, samples});
type Kind = keyof typeof QUADS;

export class EffectLabPass extends Pass {
  private world = new THREE.Scene(); private rib = new Ribbons(); private quads: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = []; private used = 0; private plane = new THREE.PlaneGeometry(1, 1);
  private fsS = new THREE.Scene(); private fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private cc = new THREE.Color();
  private fx = rt(4); private g1 = rt(); private g2 = rt(); private w1 = rt(); private w2 = rt();
  private depthU = {tDepth: {value: null as THREE.Texture | null}, texel: {value: new THREE.Vector2()}, nf: {value: new THREE.Vector2()}};
  private comp: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private copy: THREE.ShaderMaterial; private ribMat: THREE.ShaderMaterial;

  constructor(private cam: THREE.PerspectiveCamera, private cues: Cue[]) {
    super('EffectLabPass'); this.needsSwap = false; this.needsDepthTexture = true;
    const fs = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false});
    const U = (value: unknown) => ({value});
    this.comp = fs(COMP, {...this.depthU, tBase: U(null), tFx: U(this.fx.texture), tGlow: U(this.g1.texture), tWide: U(this.w1.texture), tFrost: U(null), camW: U(new THREE.Matrix4()), proj: U(new THREE.Vector2()), px: U(1), asp: U(1), T: U(0), dim: U(0), dimCol: U(new THREE.Color('#5c5f9a')), impact: U(0), impCol: U(new THREE.Color()), impAt: U(new THREE.Vector2()),
      lP: U(v4(MAX.light)), lC: U(v4(MAX.light)), lS: U(Array.from({length: MAX.light}, () => new THREE.Vector3())), dP: U(v4(MAX.decal)), dQ: U(v4(MAX.decal)), dN: U(v4(MAX.decal)), dA: U(v4(MAX.decal)), dB: U(v4(MAX.decal)), dC: U(Array.from({length: MAX.decal}, () => new THREE.Color())), hP: U(v4(MAX.haze)), hQ: U(v4(MAX.haze)), rP: U(v4(MAX.ring))});
    this.blur = fs(BLUR, {tSrc: U(null), dir: U(new THREE.Vector2()), cutAt: U(0)}); this.copy = fs(COPY, {tSrc: U(null)});
    this.ribMat = new THREE.ShaderMaterial({vertexShader: R_VERT, fragmentShader: R_FRAG, uniforms: this.depthU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false});
    const m = new THREE.Mesh(this.rib.geo, this.ribMat); m.frustumCulled = false; m.renderOrder = 50; this.world.add(m);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.comp); this.quad.frustumCulled = false; this.fsS.add(this.quad);
  }
  /** a pooled quad: billboard round the vertical axis ('up'), full billboard ('cam') or flat on the ground ('flat') */
  private q(kind: Kind, p: V3, w: number, h: number, col: THREE.Color, a: number[], b: number[], face: 'up' | 'cam' | 'flat' | THREE.Quaternion, order = 0) {
    let m = this.quads.slice(this.used).find((x) => x.userData.kind === kind);
    if (!m) { m = new THREE.Mesh(this.plane, new THREE.ShaderMaterial({vertexShader: Q_VERT, fragmentShader: Q_HEAD + QUADS[kind], uniforms: {...this.depthU, col: {value: new THREE.Color()}, a: {value: new THREE.Vector4()}, b: {value: new THREE.Vector4()}, ...(kind === 'sheet' ? {tSheet: {value: burstSheet()}} : kind === 'ghost' ? {tBody: {value: null}} : {})},
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false})); m.userData.kind = kind; m.frustumCulled = false; this.world.add(m); this.quads.push(m); }
    const i = this.quads.indexOf(m); [this.quads[i], this.quads[this.used]] = [this.quads[this.used], m]; this.used++;
    const u = m.material.uniforms; u.col.value.copy(col); u.a.value.set(...(a as [number, number, number, number])); u.b.value.set(...(b as [number, number, number, number]));
    m.visible = true; m.renderOrder = order; m.position.set(...p); m.scale.set(w, h, 1); m.rotation.set(0, 0, 0);
    if (typeof face !== 'string') m.quaternion.copy(face); else if (face === 'flat') m.rotation.x = -Math.PI / 2; else if (face === 'cam') m.quaternion.copy(this.cam.quaternion); else m.rotation.y = Math.atan2(this.cam.position.x - p[0], this.cam.position.z - p[2]);
    return m;
  }
  /** a quad whose x runs along `d` and that turns its flat side to the camera */
  private along(p: V3, d: V3): THREE.Quaternion { const x = new THREE.Vector3(...d).normalize(), z = this.cam.position.clone().sub(v3.set(...p)); z.addScaledVector(x, -z.dot(x)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z)); }
  /** once per picture; f = story frame (whole: effects are drawings, motion-blur layers share one) */
  set(f0: number) {
    const f = Math.round(f0), on = this.cues.filter((c) => live(c, f)), u = this.comp.uniforms, cam = this.cam; this.enabled = on.length > 0; if (!this.enabled) return;
    cam.updateMatrixWorld(); const eye = cam.position, R = this.rib; R.begin(); for (const m of this.quads) m.visible = false; this.used = 0;
    const scr = (p: V3) => { v3.set(...p).project(cam); return [v3.x * 0.5 + 0.5, v3.y * 0.5 + 0.5]; }, depth = (p: V3) => -v3.set(...p).applyMatrix4(cam.matrixWorldInverse).z, tall = (m: number, z: number) => m * cam.projectionMatrix.elements[5] / 2 / Math.max(0.2, z);   // metres -> share of the picture height
    let nd = 0, nh = 0, nr = 0, dim = 0, impact = 0; for (const k of ['dP', 'hQ', 'rP', 'lC']) for (const v of u[k].value as THREE.Vector4[]) v.set(0, 0, 0, 0);
    for (const c of on) {
      const p = pos(c.at, f), col = color(c.color), T = held(c, f), t = f - c.f0, len = c.f1 - c.f0, v = t / len, seed = c.seed ?? 1;
      switch (c.kind) {
        case 'dim': dim = Math.max(dim, (c.k ?? 0.6) * env(c, f, 8, 12)); break;
        case 'charge': { const still = c.still ?? 8, calm = t >= len - still, w = cl(t / Math.max(1, len - still)), rad = c.radius ?? 1.3, core = c.core ?? 0.09;
          // lines fall in faster and faster, then nothing moves but the point itself
          if (!calm) for (let i = 0; i < 26; i++) { const life = 14 - 6 * w, a = T / life + hash(i * 3.3 + seed), k = a % 1, j = i * 7.7 + Math.floor(a) * 5.1 + seed; if (T < hash(j) * 8 * (1 - w)) continue; const g = hash(j) * 6.283, e = (hash(j + 1) - 0.35) * 1.5, r1 = rad * (0.55 + 0.6 * hash(j + 2)) * Math.pow(1 - k, 1.6) + core, r0 = r1 + rad * 0.34 * (1 - k) * (0.5 + w); const at = (r: number): V3 => [p[0] + Math.cos(g) * Math.cos(e) * r, p[1] + Math.sin(e) * r, p[2] + Math.sin(g) * Math.cos(e) * r];
            R.add([at(r0), at((r0 + r1) / 2), at(r1)], (x) => 0.013 * x * (0.4 + k), col, Math.min(1, k * 4) * (0.4 + 0.6 * w), 0.4, eye); }
          const s = calm ? 0.45 : 0.3 + 0.6 * w + 0.12 * (T % 4 ? 1 : 0), B = rad * (calm ? 1.1 : 2); this.q('core', p, B, B, col, [T, seed, sm(t / 6), calm ? 0 : 0.95 - ((T / (18 - 8 * w)) % 1) * 0.85], [B, B, core * s * 2 / B, calm ? 0.09 * (0.6 + 0.4 * ((t - len + still) / still)) : 0], 'cam', 20); break; }
        case 'shock': { const rad = c.radius ?? 3.5, p = c.n ? pos(c.at, c.f0) : pos(c.at, f), e = 1 - Math.pow(1 - v, 3), z = depth(p), s = scr(p); if (nr < MAX.ring) (u.rP.value as THREE.Vector4[])[nr++].set(s[0], s[1], tall(rad * e, z), (c.amp ?? 26) * Math.pow(1 - v, 1.4));
          if (c.n) { const h = 1 - Math.pow(1 - cl(T / len), 3), n = new THREE.Vector3(...c.n).normalize();   // at the point of contact: it stays there when the hand leaves
            this.q('ring', [p[0] + n.x * 0.04, p[1] + n.y * 0.04, p[2] + n.z * 0.04], rad * 2, rad * 2, col, [T, seed + T * 0.05, 0.93 * h, 0.03 + 0.12 * (1 - h)], [0, 0, 1 - sm((v - 0.55) / 0.45), 0], new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), 13); }
          else if (c.ground !== false) { const h = 1 - Math.pow(1 - cl(T / len), 3); this.q('ring', [p[0], 0.03, p[2]], rad * 2, rad * 2, col, [T, seed + T * 0.05, 0.93 * h, 0.03 + 0.12 * (1 - h)], [0, 0, 1 - sm((v - 0.55) / 0.45), 0], 'flat', 2); }
          if (c.impact && t < 2) { impact = t < 1 ? 1 : 2; (u.impAt.value as THREE.Vector2).set(s[0], s[1]); u.impCol.value.copy(col); } break; }
        case 'sheet': { const k = Math.min(15, Math.floor(T / len * 16)), s = c.size ?? 2, smoke = c.sheet === 'smoke'; this.q('sheet', p, s, s, col, [k, seed, smoke ? 0 : 1, 0], [s, s, 1, 0], 'cam', 12);
          if (!smoke) for (let i = 0; i < 16; i++) { const h = i * 5.9 + seed, g = hash(h) * 6.283, x = 1 - Math.pow(1 - cl(T / len * 1.5), 2.5), r = s * (0.22 + 0.42 * hash(h + 1)) * x, l = s * 0.10 * (1 - x) + 0.01, at = (q: number): V3 => [p[0] + Math.cos(g) * q, p[1] + Math.sin(g) * q * 0.8 - 0.5 * x * x * hash(h + 2) * s * 0.2, p[2] + 0.1]; if (x < 1) R.add([at(r), at(r + l / 2), at(r + l)], (y) => 0.02 * Math.sin(y * Math.PI) * (1 - x) + 0.003, col, 1, 0.55, eye); } break; }
        case 'bolt': { const step = c.on ?? 3, n = held(c, f, step) / step, w = (c.width ?? 0.035) * (1 - 0.55 * v), fade = v > 0.65 && n % 2 ? 0.35 : 1; for (const b of bolt(p, pos(c.to, f), seed * 17.3 + n * 3.1, c.jag ?? 0.2, c.branches ?? 5)) R.add(b.pts, (x) => w * b.w * (1 - (b.w < 1 ? 0.85 : 0.35) * x), col, fade, 0.5, eye);
          const q = pos(c.to, f); for (let i = 0; i < 9; i++) { const h = i * 3.7 + n * 11 + seed, g = hash(h) * 6.283, l = 0.12 + 0.35 * hash(h + 1), at = (x: number): V3 => [q[0] + Math.cos(g) * x, q[1] + 0.03 + x * hash(h + 2), q[2] + Math.sin(g) * x]; R.add([at(l * 0.4), at(l * 0.7), at(l)], (x) => 0.012 * (1 - x), col, fade, 0.6, eye); } break; }
        case 'aura': { const k = env(c, f), pw = c.power ?? 1, u = cl((pw - 1) / 1.5), W = (c.w ?? 1.7) * (1 + 0.22 * u), H = (c.h ?? 2.3) * (1 + 0.08 * u), Hk = H * (0.55 + 0.45 * k), g = Math.atan2(eye.x - p[0], eye.z - p[2]);
          // power > 1: the coat breathes in quick surges (a fresh one every 9-16 frames), an outer coat goes behind, sparks shoot up the sides
          const per = 9 + Math.floor(7 * hash(Math.floor(T / 16) + seed)), fl = u ? Math.pow(1 - (T % per) / per, 3) : 0, back = (d: number): V3 => [p[0] - Math.sin(g) * d, p[1] - 0.04 + Hk / 2, p[2] - Math.cos(g) * d];
          if (u) this.q('auraX', back(0.3), W * 1.22, Hk * 1.04, col, [T, seed + 3.7, k * 0.8, u], [W * 1.22, H * 1.04, fl, 1], 'up', -1);
          this.q(u ? 'auraX' : 'aura', back(0.22), W, Hk, col, [T, seed, k * cl(pw), u], [W, H, fl, u ? -cl(c.clear ?? 0) : 0], 'up', 0);
          this.strands(p, (c.strands ?? 5) + Math.round(4 * u), T, 12, W * 0.36, 0.022 * (1 + u), 1, 0.014, col, k, eye);
          for (let i = 0; i < Math.round((c.motes ?? 14) * (1 + 1.6 * u)); i++) { const life = 34 - 14 * u, a = T / life + hash(i * 2.9 + seed), x = a % 1, h = i * 4.1 + Math.floor(a) * 7.9, S = strand(p, i + 40, x * 30, 1, W * 0.45, 0.034 * (1 + 1.4 * u), 0.4), s = 0.022 * (1 + 0.4 * u) * Math.sin(x * Math.PI) * (0.5 + hash(h)); const q = S[S.length - 1]; R.add([[q[0], q[1] - s * 1.8, q[2]], q, [q[0], q[1] + s * 1.8, q[2]]], (y) => s * Math.sin(y * Math.PI), col, k, 0.6, eye); }
          if (u) { this.q('ring', [p[0], p[1] + 0.03, p[2]], W * 0.85, W * 0.85, col, [T, seed + Math.floor(T / 3) * 0.37, 0.78, 0.10 + 0.06 * fl], [0, 0, 0.6 * k * u, 0], 'flat', 1);
            for (let i = 0; i < Math.round(10 * u); i++) { const a = T / 8 + hash(i * 3.3 + seed), x = a % 1, h = i * 7.7 + Math.floor(a) * 5.3 + seed, g = hash(h) * 6.283, r = W * (0.3 + 0.25 * hash(h + 1)), l = 0.1 + 0.2 * hash(h + 2), y0 = 0.02 + 0.35 * x;
              const at = (dy: number): V3 => [p[0] + Math.cos(g) * r, p[1] + y0 + dy, p[2] + Math.sin(g) * r * 0.6]; R.add([at(0), at(l / 2), at(l)], (y) => 0.012 * (1 - y), col, k * Math.sin(x * Math.PI), 0.7, eye); } }
          if (u) for (let i = 0; i < Math.round(14 * u); i++) { const life = 10, a = T / life + hash(i * 6.1 + seed), x = a % 1, h = i * 5.3 + Math.floor(a) * 9.1 + seed, side = (h % 2 < 1 ? -1 : 1) * W * (0.24 + 0.22 * hash(h)), z = (hash(h + 1) - 0.5) * 0.3, y0 = 0.1 + H * (0.2 + 1.0 * x) * (0.7 + 0.3 * hash(h + 2)), l = 0.16 + 0.22 * hash(h + 3);
            const at = (dy: number): V3 => [p[0] + Math.cos(g) * side - Math.sin(g) * z, p[1] + y0 + dy, p[2] - Math.sin(g) * side - Math.cos(g) * z]; R.add([at(-l), at(-l / 2), at(0)], (y) => 0.011 * y, col, k * Math.sin(x * Math.PI), 0.7, eye); }
          break; }
        case 'flow': this.strands(p, c.n ?? 14, T, c.len ?? 18, c.radius ?? 1, c.rise ?? 0.012, 0.5, c.width ?? 0.018, col, env(c as Cue, f), eye, seed); break;
        case 'haze': if (nh < MAX.haze) { const s = scr(p), z = depth(p), r = c.radius ?? 0.8; (u.hP.value as THREE.Vector4[])[nh].set(s[0], s[1], z - 0.1, tall(r, z)); (u.hQ.value as THREE.Vector4[])[nh++].set((c.amp ?? 30) * env(c, f, 8, 12), 0, 1.35, seed * 3.1); } break;
        case 'burn': case 'frost': case 'crack': case 'scorch': if (nd < MAX.decal) { const on = c.solid && boxOf(c.solid, f); if (c.solid && !on) break;   // the solid is gone, and the mark with it
          (u.dA.value as THREE.Vector4[])[nd].set(...(on ? on[0] : [0, 0, 0] as V3), on ? 1 : 0); if (on) (u.dB.value as THREE.Vector4[])[nd].set(...on[1], 0);
           const fr = c.kind === 'frost', grow = c.grow ?? (fr ? 45 : 4), left = c.f1 - f, keep = cl(left / (c.fade ?? 30)), g = cl((t + 1) / grow); (u.dP.value as THREE.Vector4[])[nd].set(p[0], p[1], p[2], c.radius ?? 1); (u.dN.value as THREE.Vector4[])[nd].set(...(c.n ?? [0, 1, 0]), fr ? 1 : c.kind === 'crack' ? 2 : c.kind === 'scorch' ? 3 : 0); (u.dC.value as THREE.Color[])[nd].copy(color(c.color ?? (fr ? '#9fd8ff' : '#ff6a1c')));
          (u.dQ.value as THREE.Vector4[])[nd++].set(fr ? 1.02 * (1 - Math.pow(1 - g, 1.7)) : 1 - Math.pow(1 - g, 3), fr ? 0 : Math.pow(cl(1 - t / (c.hot ?? 45)), 1.3), keep, seed * 1.7); } break;
        case 'beam': { const to = pos(c.to, f), d: V3 = [to[0] - p[0], to[1] - p[1], to[2] - p[2]], L = Math.hypot(...d), n: V3 = [d[0] / L, d[1] / L, d[2] / L], {k} = beamAt(c, f), R0_ = c.width ?? 0.2, H = L * k, thick = env(c, f, c.attack ?? 3, c.release ?? 9) * (0.94 + 0.12 * (Math.floor(T / 2) % 2));
          const pad = R0_ * 3, w = H + pad * 2, m = (w / 2 - pad), at: V3 = [p[0] + n[0] * m, p[1] + n[1] * m, p[2] + n[2] * m], Q = this.along(at, d), ball = beamAt(c, f).head;
          if (c.tail !== undefined && v3.set(...n).dot(eye.clone().sub(new THREE.Vector3(...ball)).normalize()) > 0.75) { const B = R0_ * 15; this.q('core', ball, B, B, col, [T, seed, thick, 0], [B, B, 0.2 * (0.9 + 0.2 * hash(T)), 0.05], 'cam', 14); }   // a shot at the camera is a ball, its tail is behind it
          else this.q('beam', at, w, R0_ * 6, col, [T, seed, thick, c.tail ?? (c.stop !== undefined && f >= c.stop ? -1 : 0)], [w, R0_ * 6, R0_, H], Q, 14);
          // coils round the shaft (standing beam) or sparks shed by the shot
          const U = new THREE.Vector3(0, 1, 0).applyQuaternion(Q), W = new THREE.Vector3(0, 0, 1).applyQuaternion(Q), pt = (x: number, g: number, r: number): V3 => [p[0] + n[0] * x + U.x * Math.sin(g) * r + W.x * Math.cos(g) * r, p[1] + n[1] * x + U.y * Math.sin(g) * r + W.y * Math.cos(g) * r, p[2] + n[2] * x + U.z * Math.sin(g) * r + W.z * Math.cos(g) * r];
          if (c.tail === undefined) { for (let i = 0; i < 9; i++) { const a = T / 13 + hash(i * 3.1 + seed), h = i * 7.3 + Math.floor(a) * 3.7 + seed, x0 = (a % 1) * L * 1.15 - 0.2, l = 0.45 + 0.5 * hash(h), g0 = hash(h + 1) * 6.283, P: V3[] = []; for (let j = 0; j <= 10; j++) { const x = x0 + l * j / 10; if (x > 0.05 && x < H) P.push(pt(x, g0 + x * 4.2, R0_ * (1.45 + 0.35 * hash(h + 2)))); } R.add(P, (y) => 0.016 * Math.sin(y * Math.PI), col, thick, 0.5, eye); } }
          for (let i = 0; i < 12; i++) { const a = T / 9 + hash(i * 5.7 + seed), x = a % 1, h = i * 4.9 + Math.floor(a) * 6.1 + seed, g = hash(h) * 6.283, r = R0_ * (1.1 + 2.2 * x * hash(h + 1)), x1 = c.tail === undefined ? -R0_ * 0.6 * x : H - c.tail * (0.2 + 0.9 * x); R.add([pt(x1 - 0.12 * (1 - x), g, r * 0.9), pt(x1, g, r)], (y) => 0.012 * (1 - x) * (0.3 + y), col, thick, 0.6, eye); }
          break; }
        case 'slash': { const r = c.radius ?? 0.8, fly = !!c.to, at = slashAt(c, f), to = c.to ? pos(c.to, f) : p, d: V3 = fly ? [to[0] - p[0], to[1] - p[1], to[2] - p[2]] : [c.dir ?? 1, 0, 0], L = Math.hypot(...d) || 1, n = d.map((x) => x / L) as V3;
          const head = Math.abs(v3.set(...n).dot(eye.clone().sub(new THREE.Vector3(...at)).normalize())) > 0.7, s = c.dir ?? (d[0] < 0 ? -1 : 1);   // it flies at the camera: show its face, not its edge
          const Q = this.along(at, head ? [s, 0, 0] : d); Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (c.tilt ?? 0) * s)); const k = fly ? sm((c.f1 - f) / 6) : 1 - sm((v - 0.45) / 0.55), g = fly ? 1 : cl((t + 1) / Math.max(1, len * 0.35));
          this.q('slash', at, r * 2.5, r * 2.5 * s, col, [T, seed, g, (c.thick ?? 0.42) * (fly ? 0.7 + 0.3 * sm(t / 5) : 1 - 0.75 * sm(v * 1.3))], [k, fly ? 1 : 0, 0, 0], Q, 13);
          if (fly) { const U = new THREE.Vector3(0, 1, 0).applyQuaternion(Q), X = new THREE.Vector3(1, 0, 0).applyQuaternion(Q); for (let i = 0; i < 12; i++) { const h = i * 5.1 + Math.floor(T / 2) * 3.3 + seed, y = (hash(h) * 2 - 1) * r * 0.85, b = Math.sqrt(1 - (y / r) ** 2) * r * 0.62 - r * 0.2, l = Math.min(0.25 + 0.7 * hash(h + 1), 0.1 + t * L / len), at2 = (x: number): V3 => [at[0] + U.x * y + X.x * b - n[0] * x, at[1] + U.y * y + X.y * b - n[1] * x, at[2] + U.z * y + X.z * b - n[2] * x]; R.add([at2(l), at2(l / 2), at2(0)], (x) => 0.011 * x, col, k * 0.8, 0.4, eye); } } break; }
        case 'circle': { const n = new THREE.Vector3(...(c.n ?? [0, 1, 0])).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), r = c.radius ?? 1, grow = c.grow ?? 24, k = sm((t + 1) / grow), o = sm((c.f1 - f) / (c.release ?? 10)), fl = Math.exp(-Math.max(0, t - grow) / 5) * (t >= grow ? 1 : 0);
          this.q('circle', p, r * 2.1 * (0.85 + 0.15 * k), r * 2.1 * (0.85 + 0.15 * k), col, [T, seed, k, t * (c.spin ?? 0.03)], [o, fl, 0, 0], Q, Math.abs(n.y) > 0.7 ? 1 : 11);
          if (Math.abs(n.y) > 0.7) for (let i = 0; i < 16; i++) { const a = T / 26 + hash(i * 3.7 + seed), x = a % 1, h = i * 6.7 + Math.floor(a) * 4.3, g = hash(h) * 6.283, q = r * (0.75 + 0.25 * hash(h + 1)), y = 0.05 + 1.1 * x * (0.5 + hash(h + 2)), l = 0.07 + 0.1 * hash(h + 3), at = (z: number): V3 => [p[0] + Math.cos(g) * q, p[1] + y + z, p[2] + Math.sin(g) * q]; R.add([at(0), at(l / 2), at(l)], (z) => 0.012 * Math.sin(z * Math.PI), col, k * o * Math.sin(x * Math.PI), 0.6, eye); } break; }
        case 'debris': { const N = c.n ?? 14, r = c.radius ?? 1.2, up = c.rise ?? 1.1, dr = c.drop ?? 10; for (let i = 0; i < N; i++) { const h = i * 6.3 + seed, d0 = hash(h) * 14, q = T - d0; if (q < 0) continue; const g = (i + 0.6 * hash(h + 1)) / N * 6.283, rr = r * (0.55 + 0.45 * hash(h + 2)), s = (c.size ?? 0.09) * (0.45 + 0.9 * hash(h + 3) ** 2), fall = Math.max(0, T - (len - dr)), top = up * (0.25 + 0.75 * hash(h + 4)), y = Math.max(s * 0.5, top * (1 - Math.exp(-q / 16)) + 0.03 * Math.sin(q * 0.3 + h) - 0.011 * fall * fall);
            if (Math.sin(g) > 0 && Math.abs(Math.cos(g)) * rr < 0.45) continue;   // never in front of the person
            const at: V3 = [p[0] + Math.cos(g) * rr, p[1] + y, p[2] + Math.sin(g) * rr * 0.8]; this.q('rock', at, s * 2, s * 2, col, [hash(h + 5) * 6 + q * 0.05 * (hash(h + 6) - 0.5), h, sm((c.f1 - f) / 4), 0], [0, 0, 0, 0], 'cam', Math.sin(g) > 0 ? 6 : -2); } break; }
        case 'rush': { const to = pos(c.to, f), d: V3 = [to[0] - p[0], to[1] - p[1], to[2] - p[2]], L = Math.hypot(...d) || 1, Q = this.along(p, d), U = new THREE.Vector3(0, 1, 0).applyQuaternion(Q), W = new THREE.Vector3(0, 0, 1).applyQuaternion(Q), r = c.radius ?? 0.3, k = sm((c.f1 - f) / 5);
          for (let i = 0; i < (c.n ?? 16); i++) { const h = i * 4.7 + Math.floor(T / 2) * 7.9 + seed, g = hash(h) * 6.283, q = r * (0.35 + 0.65 * hash(h + 1)), x0 = hash(h + 2) * 0.7, l = 0.2 + 0.4 * hash(h + 3), at = (x: number): V3 => { const j = x0 + l * x; return [p[0] + d[0] * j + (U.x * Math.sin(g) + W.x * Math.cos(g)) * q, p[1] + d[1] * j + (U.y * Math.sin(g) + W.y * Math.cos(g)) * q, p[2] + d[2] * j + (U.z * Math.sin(g) + W.z * Math.cos(g)) * q]; }; if (L > 0.05) R.add([at(0), at(0.5), at(1)], (x) => (c.width ?? 0.014) * Math.sin(Math.min(1, x + 0.1) * Math.PI), col, k, 0.55, eye); } break; }
        case 'ghost': { const to = pos(c.to, f), n = c.n ?? 3, s = c.dir ?? 1, S = LOOKS[c.who].scale ?? 1, b = silhouette(c.who, c.pose, c.view ?? 'side'), w = b.w * S, h = b.h * S; for (let i = 0; i < n; i++) { const u = i / n, born = 3 * u, q = t - born; if (q < 0) continue; const x = cl(q / (len - born)), k = (1 - x) * (0.95 - 0.35 * (1 - u) * (i ? 1 : 0));
            const m = this.q('ghost', [p[0] + (to[0] - p[0]) * u, p[1] + (to[1] - p[1]) * u + h / 2 - b.under * S, p[2] + (to[2] - p[2]) * u - 0.05], w * s, h, col, [T, seed + i * 3.1 + Math.floor(T / 3), k, 0], [w, h, x < 0.15 ? 0 : 1.1 * (x - 0.15), s], 'up', 3 + i); m.material.uniforms.tBody.value = b.tex; } break; }
        case 'hit': { const S = c.size ?? 0.6, n = new THREE.Vector3(...(c.n ?? [0, 0, 1])).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), o = pos(c.at, c.f0), grow = 1 - Math.pow(1 - cl((t + 1) / 3), 2), hole = cl((t - 2) / Math.max(1, len - 3)), B = S * 2 * (1 + 0.35 * hole);
          if (v < 1) this.q('hit', o, B, B, col, [Math.floor(t / 2), seed, grow, hole ? 0.3 + 0.7 * hole : 0], [B, B, 0, 0], 'cam', 15);
          for (const [d, k] of [[0, 1.5], [2, 2.1]]) { const x = cl((t - d + 1) / Math.max(1, len - d)); if (t >= d) this.q('ring', [o[0] + n.x * 0.03, o[1] + n.y * 0.03, o[2] + n.z * 0.03], S * 2 * k, S * 2 * k, col, [T, seed + d * 3.1, 0.93 * (1 - Math.pow(1 - x, 3)), 0.05 + 0.17 * (1 - x)], [0, 0, 1 - sm((x - 0.5) / 0.5), 0], Q, 13); } break; }
        case 'sparks': { const o = pos(c.at, c.f0), n = new THREE.Vector3(...(c.n ?? [0, 1, 0])).normalize(), reach = c.reach ?? 1.2, W = c.width ?? 0.022, at = (h: number, t: number): V3 => { const g = hash(h) * 6.283, y = hash(h + 1) * 2 - 1, s = Math.sqrt(1 - y * y), V = reach * (0.35 + 0.95 * hash(h + 2)) * (1 - Math.exp(-t * 0.2)), flat = 1 - 0.45 * Math.abs(n.x), d = [Math.cos(g) * s * flat + n.x * 0.55, y * 1.15 + 0.2 + n.y * 1.1, Math.sin(g) * s * 0.7 + n.z * 1.1], l = Math.hypot(d[0], d[1], d[2]) || 1;
            return [o[0] + d[0] / l * V, Math.max(0.03, o[1] + d[1] / l * V - 0.0042 * t * t), o[2] + d[2] / l * V]; };
          for (let i = 0; i < (c.count ?? 20); i++) { const h = i * 7.1 + seed * 13, life = len * (0.4 + 0.6 * hash(h + 4)), x = T / life; if (x >= 1) continue; const b = 1 + 3.2 * (1 - x); R.add([at(h, Math.max(0, t - b)), at(h, Math.max(0.2, t - b / 2)), at(h, t + 0.6)], (y) => W * (0.15 + 0.85 * y) * (1 - x * 0.75) * (0.5 + hash(h + 5)), col, Math.min(1, (1 - x) * 3), 0.55, eye); }
          for (let i = 0; i < (c.chips ?? 8); i++) { const h = i * 11.3 + seed * 17 + 500, q = at(h, t * 0.8), s = (0.018 + 0.045 * hash(h + 6) ** 2) * (0.8 + reach * 0.3), low = q[1] <= 0.031; this.q('rock', [q[0], q[1] + s * 0.4, q[2]], s * 2, s * 2, col, [hash(h + 7) * 6 + (low ? 0 : t * 0.35 * (hash(h + 8) - 0.5)), h, sm((c.f1 - f) / 5), 0], [0, 0, 0, 0], 'cam', 12); } break; }
        case 'streaks': { const z = depth(p); if (z < 0.2) break; const hm = 2.4 * z / cam.projectionMatrix.elements[5], B = hm * 1.25; this.q('streaks', p, B * Math.max(1, cam.aspect), B, col, [Math.floor(t / 2), seed, sm((c.f1 - f) / 4) * 0.9, c.hole ?? 0.8], [B * Math.max(1, cam.aspect), B, c.count ?? 46, 0], 'cam', 16); break; }
        case 'light': if (c.orb) { const k = env(c, f, 3, 12), B = c.orb * 10; this.q('core', p, B, B, col, [T, seed, k, 0], [B, B, 0.2 * (0.9 + 0.2 * hash(T)), 0.05], 'cam', 20); } break;
      }
    }
    R.end(); lightsAt(this.cues, f).forEach((l, i) => { const k = color(l.color); (u.lP.value as THREE.Vector4[])[i].set(...l.p, l.range); (u.lC.value as THREE.Vector4[])[i].set(k.r, k.g, k.b, l.i); const s = scr(l.p); (u.lS.value as THREE.Vector3[])[i].set(s[0], s[1], l.back ? 1 : 0); });
    u.dim.value = dim; u.impact.value = impact; u.T.value = Math.floor(f / 2) * 2; if (!u.tFrost.value && nd) u.tFrost.value = frostMap();
  }
  private strands(p: V3, n: number, T: number, len: number, radius: number, rise: number, orbit: number, width: number, col: THREE.Color, k: number, eye: THREE.Vector3, seed = 0) {
    for (let i = 0; i < n; i++) R0(this.rib, strand(p, i + seed * 13, T, len, radius, rise, orbit), width, col, k * strandFade(T, i + seed * 13), eye, p);
  }
  override setDepthTexture(t: THREE.Texture) { this.depthU.tDepth.value = t ?? null; }
  override setSize(w: number, h: number) {
    this.fx.setSize(w, h); const s = (k: number) => [Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))] as const; for (const t of [this.g1, this.g2]) t.setSize(...s(4)); for (const t of [this.w1, this.w2]) t.setSize(...s(12));
    this.depthU.texel.value.set(1 / w, 1 / h); this.comp.uniforms.px.value = h / 1920; this.comp.uniforms.asp.value = w / h;
  }
  private draw(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; r.setRenderTarget(to); r.render(this.fsS, this.fsC); }
  private soften(r: THREE.WebGLRenderer, src: THREE.Texture, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, cutAt: number) { const u = this.blur.uniforms; u.tSrc.value = src; u.cutAt.value = cutAt; u.dir.value.set(1 / a.width, 0); this.draw(r, this.blur, b); u.tSrc.value = b.texture; u.cutAt.value = 0; u.dir.value.set(0, 1 / a.height); this.draw(r, this.blur, a); }
  /** `tmp` = the composer's other buffer: this pass does not swap, so it is free scratch (same size and format as the picture) */
  override render(r: THREE.WebGLRenderer, input: THREE.WebGLRenderTarget, tmp: THREE.WebGLRenderTarget) {
    const auto = r.autoClear, al = r.getClearAlpha(), e = this.cam.projectionMatrix.elements, u = this.comp.uniforms; r.getClearColor(this.cc); r.autoClear = false; this.depthU.nf.value.set(this.cam.near, this.cam.far);
    r.setRenderTarget(this.fx); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(this.world, this.cam); r.setClearColor(this.cc, al);
    this.soften(r, this.fx.texture, this.g1, this.g2, 0.9); this.soften(r, this.g1.texture, this.w1, this.w2, 0);
    u.tBase.value = input.texture; (u.camW.value as THREE.Matrix4).copy(this.cam.matrixWorld); u.proj.value.set(e[0], e[5]); this.draw(r, this.comp, tmp); this.copy.uniforms.tSrc.value = tmp.texture; this.draw(r, this.copy, this.renderToScreen ? null : input); r.autoClear = auto;
  }
  override dispose() { for (const t of [this.fx, this.g1, this.g2, this.w1, this.w2]) t.dispose(); for (const m of [this.comp, this.blur, this.copy, this.ribMat]) m.dispose(); for (const q of this.quads) q.material.dispose(); this.rib.geo.dispose(); this.plane.dispose(); this.quad.geometry.dispose(); }
}
/** a ribbon in front of the upper body would cross the face: it goes faint there and stays bright at the sides, behind and below */
const R0 = (r: Ribbons, P: V3[], w: number, col: THREE.Color, k: number, eye: THREE.Vector3, o: V3) => r.add(P, (x) => w * Math.sin(Math.PI * Math.min(1, 0.06 + x * 0.94)) * (0.35 + 0.65 * x), col, (q) => { const x = eye.x - o[0], z = eye.z - o[2], l = Math.hypot(x, z) || 1, side = Math.abs((q[0] - o[0]) * z - (q[2] - o[2]) * x) / l, near = ((q[0] - o[0]) * x + (q[2] - o[2]) * z) / l; return k * (near > -0.05 && q[1] - o[1] > 0.55 ? sm((side - 0.38) / 0.2) : 1); }, 0.45, eye);
