// LAB02: noise, bump, roughness, translucency, fresnel rim and glow spots compiled into the look's toon materials, chained after
// premium.ts patchToon (which stays untouched). Painted cut-out cards (alphaTest) are left alone: they are drawings, not surfaces.
import * as THREE from 'three';
import {lookColor} from '../../look/look';
import type {LookLabConf} from './config';

/** tileable, seeded noise: R = fine fbm (relief), G = broad fbm (tone), B = blotches (grime, sheen). Never animated. */
function noiseTex(): THREE.DataTexture {
  const N = 512, d = new Uint8Array(N * N * 4); let s = 91; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const fbm = (cells: number[], fall: number) => { const F = new Float32Array(N * N); let a = 1;
    for (const p of cells) { const v = Array.from({length: p * p}, rnd);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * p, fy = y / N * p, x0 = Math.floor(fx), y0 = Math.floor(fy), k = (t: number) => t * t * (3 - 2 * t), tx = k(fx - x0), ty = k(fy - y0), x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
        F[y * N + x] += a * ((v[y0 * p + x0] * (1 - tx) + v[y0 * p + x1] * tx) * (1 - ty) + (v[y1 * p + x0] * (1 - tx) + v[y1 * p + x1] * tx) * ty); }
      a *= fall; }
    const q = Float32Array.from(F).sort(), lo = q[Math.floor(q.length * 0.02)], hi = q[Math.floor(q.length * 0.98)]; return F.map((x) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)))); };
  const R = fbm([16, 32, 64, 128], 0.6), G = fbm([4, 8, 16, 32], 0.5), B = fbm([7, 13, 29], 0.5);
  for (let i = 0; i < N * N; i++) { d[i * 4] = R[i] * 255; d[i * 4 + 1] = G[i] * 255; d[i * 4 + 2] = B[i] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}

const SPOTS = 6;
const U = {
  labNoise: {value: null as THREE.Texture | null},
  labA: {value: new THREE.Vector4()},                       // noise, bump, rough, rim
  labRimP: {value: 3}, labRimC: {value: new THREE.Color('#cfe0ff')},
  labSpot: {value: Array.from({length: SPOTS}, () => new THREE.Vector4(0, -999, 0, 0.01))}, labSpotC: {value: Array.from({length: SPOTS}, () => new THREE.Vector3())},
};
export const labNoiseTexture = (): THREE.Texture => (U.labNoise.value ??= noiseTex());
export function setMaterialLab(c: LookLabConf) {
  labNoiseTexture();
  U.labA.value.set(c.noise ?? 0, c.bump ?? 0, c.rough ?? 0, c.rim?.k ?? 0); U.labRimP.value = c.rim?.power ?? 3; U.labRimC.value.set(c.rim?.color ?? '#cfe0ff');
  (c.emissive?.at ?? []).slice(0, SPOTS).forEach((s, i) => { U.labSpot.value[i].set(...s.p, s.r); const k = new THREE.Color(s.color); U.labSpotC.value[i].set(k.r, k.g, k.b).multiplyScalar(s.k); });
}

// object space in metres: the noise sticks to a carried cup or a rolling cart, and a scaled unit box still gets the right grain size
const VERT = /* glsl */ `
  { mat4 lm = modelMatrix;
  #ifdef USE_INSTANCING
    lm = modelMatrix * instanceMatrix;
  #endif
    vLabP = position * vec3(length(lm[0].xyz), length(lm[1].xyz), length(lm[2].xyz)); vLabN = normal; }
`;
const DECL = /* glsl */ `
varying vec3 vLabP; varying vec3 vLabN;
uniform sampler2D labNoise; uniform vec4 labA; uniform float labRimP; uniform vec3 labRimC; uniform float labThin;
uniform vec4 labSpot[${SPOTS}]; uniform vec3 labSpotC[${SPOTS}];
vec3 labTri(vec3 p, vec3 w) { return texture2D(labNoise, p.zy).rgb * w.x + texture2D(labNoise, p.xz + 0.37).rgb * w.y + texture2D(labNoise, p.xy + 0.71).rgb * w.z; }
float labLum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
`;
const ALBEDO = /* glsl */ `
  vec3 labW = pow(abs(normalize(vLabN)), vec3(6.0)); labW /= labW.x + labW.y + labW.z;
  vec3 labBroad = labTri(vLabP / 2.6, labW); float labTexL = 0.5;
  #ifdef USE_MAP
    labTexL = labLum(sampledDiffuseColor.rgb);
  #endif
  if (labA.x > 0.0) {
    float tone = (labBroad.g - 0.5) * 2.0, grime = smoothstep(0.55, 0.9, labBroad.b);
    diffuseColor.rgb *= 1.0 + labA.x * tone * vec3(0.20, 0.17, 0.12);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.70, 0.66, 0.68), grime * labA.x * 0.35);
  }
`;
const BUMP = /* glsl */ `
  vec3 labFlatN = normal;   // sheen and rim use the smooth normal: on the bumped one they broke into glitter
  float labFade = 1.0 - smoothstep(10.0, 26.0, length(vViewPosition));
  if (labA.y > 0.0) {
    vec3 q = vLabP / 1.7, qx = dFdx(q), qy = dFdy(q); float h0 = labTri(q, labW).r;
    vec2 dh = vec2(labTri(q + qx, labW).r - h0, labTri(q + qy, labW).r - h0) * 0.030;
    #ifdef USE_MAP
      vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
      dh += vec2(labLum(texture2D(map, vMapUv + ux).rgb) - labTexL, labLum(texture2D(map, vMapUv + uy).rgb) - labTexL) * 0.035;
    #endif
    dh *= labA.y * labFade * (premGloss > 0.0 ? 0.15 : 1.0) * (labThin > 0.0 ? 0.4 : 1.0);   // cloth folds softly; enamel and metal stay smooth: their toon highlight would break into specks
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
    normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
  }
`;
const SUN = /* glsl */ `
		if (UNROLLED_LOOP_INDEX == 0) {
			if (labA.z > 0.0 && labThin <= 0.0) { float rg = clamp(0.35 + 0.5 * labBroad.b + 0.5 * (0.45 - labTexL), 0.15, 1.0);
				float sp = pow(saturate(dot(labFlatN, normalize(directLight.direction + geometryViewDir))), mix(70.0, 9.0, rg));
				labAdd += directLight.color * smoothstep(0.08, 0.75, sp) * (1.0 - rg) * 0.16 * labA.z; }
			if (labThin > 0.0) { float th = saturate(0.25 - dot(geometryNormal, directLight.direction)) + 0.5 * pow(saturate(-dot(geometryViewDir, directLight.direction)), 3.0);
				vec3 tc = diffuseColor.rgb * mix(vec3(1.0), diffuseColor.rgb / max(labLum(diffuseColor.rgb), 0.05), 0.35);
				labAdd += directionalLight.color * tc * th * labThin * RECIPROCAL_PI; }
		}`;
const END = /* glsl */ `
  if (labA.w > 0.0) { vec3 wn = inverseTransformDirection(labFlatN, viewMatrix);
    float fr = pow(1.0 - saturate(dot(labFlatN, normalize(vViewPosition))), labRimP);
    labAdd += labRimC * fr * labA.w * (0.35 + 0.65 * saturate(wn.y * 0.5 + 0.5)) * (1.0 - smoothstep(0.8, 0.95, wn.y)); }   // floors stay out: they are all grazing angle
  for (int i = 0; i < ${SPOTS}; i++) { float g = 1.0 - smoothstep(labSpot[i].w * 0.6, labSpot[i].w, distance(vPremW, labSpot[i].xyz)); totalEmissiveRadiance += labSpotC[i] * g; }
  reflectedLight.directDiffuse += labAdd;
`;
const swap = (src: string, find: string, put: string) => { if (!src.includes(find)) throw new Error(`LOOK_LAB: shader anchor missing: ${find}`); return src.replace(find, () => put); };

const same = (a: THREE.Color, b: THREE.Color) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.004;
/** idempotent; call before the material's first render */
export function patchLab(m: THREE.Material, c: LookLabConf) {
  if (m.userData.lab) return;
  m.userData.lab = true;
  const b = m as THREE.MeshBasicMaterial;
  if (b.isMeshBasicMaterial && !b.map && !b.transparent && c.emissive?.hex?.some((h) => same(b.color, new THREE.Color(h)))) { b.color.multiplyScalar(c.emissive.gain ?? 4); return; }
  if (!m.userData.premium || !(m as THREE.MeshToonMaterial).isMeshToonMaterial || m.alphaTest > 0) return;
  const t = m as THREE.MeshToonMaterial, hex = Object.entries(c.sss?.hex ?? {}).find(([h]) => same(t.color, lookColor(h)));
  const thin = {value: hex ? hex[1] : t.map && t.side === THREE.DoubleSide ? c.sss?.cloth ?? 0 : 0};
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    before.call(m, sh, r);
    Object.assign(sh.uniforms, U, {labThin: thin});
    sh.vertexShader = 'varying vec3 vLabP; varying vec3 vLabN;\n' + swap(sh.vertexShader, '#include <project_vertex>', '#include <project_vertex>\n' + VERT);
    let f = DECL + sh.fragmentShader;
    f = swap(f, '#include <color_fragment>', ALBEDO + '#include <color_fragment>');
    f = swap(f, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP + '  vec3 labAdd = vec3(0.0);\n');
    f = swap(f, 'directLight.color *= premSunK;', 'directLight.color *= premSunK;' + SUN);
    f = swap(f, '#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + END);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'prem1+lab02'; m.needsUpdate = true;
}

const RIG = {labDir: {value: new THREE.Vector2()}, labRim: {value: 0}};
export const setRigRim = (x: number, y: number, k: number) => { RIG.labDir.value.set(x, y); RIG.labRim.value = k; };
/** sun-side edge light on the drawn cast: a part is lit where its own cut-out ends `width` metres further toward the sun. The black
 *  outline stays black (luma gate) and nothing in the rig or its painters changes. */
export function patchRig(m: THREE.MeshBasicMaterial) {
  if (m.userData.labRig) return; m.userData.labRig = true;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, RIG);
    sh.fragmentShader = 'uniform vec2 labDir; uniform float labRim;\n' + swap(sh.fragmentShader, '#include <map_fragment>', `#include <map_fragment>
  { vec2 dp = labDir * gl_FragCoord.w, o = dFdx(vMapUv) * dp.x + dFdy(vMapUv) * dp.y, q = vMapUv + o; float inside = step(0.0, min(min(q.x, q.y), min(1.0 - q.x, 1.0 - q.y)));
    float e = 1.0 - smoothstep(0.3, 0.7, texture2D(map, q).a * inside), l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.5 + vec3(0.16, 0.12, 0.06), vec3(1.0)), e * labRim * smoothstep(0.02, 0.09, l)); }`); };
  m.customProgramCacheKey = () => 'rig+lab02'; m.needsUpdate = true;
}

/** fog chunk with an exponential curve; fogNear = start, fogFar = scale. Global on purpose: painted cards and rings share the haze. */
export function installFog(c: NonNullable<LookLabConf['fog']>) {
  const n = (x: number) => x.toFixed(4);
  THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
	float fogFactor = ${n(c.max ?? 0.8)} * (1.0 - exp(-pow(max(0.0, vFogDepth - fogNear) / fogFar, ${n(c.power ?? 1.3)})));
	gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;
}
