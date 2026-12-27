// THE PROJECT'S STYLE: ink, brush, light, palette, grade. The engine reads every value from here (alias @style), so changing the look
// of your project means editing this file, not the engine. The values below are the defaults the engine was tuned with.
// Once you like your look: `npx tsx src/engine/check/check_style.ts --approve "<reason>"`, then approve golden frames (README, "Lock your style").
import type {GradeParams} from '../engine/look/ink';
import type {ColourOpts} from '../engine/look/premium';
import type {LookLabConf} from '../engine/lab/look/config';

type V3 = [number, number, number];
type Tod = 'day' | 'golden' | 'workshop' | 'indoor';

// ---------- drawn line ----------
/** ink of the painted character parts. full = REMOTION_LOOK=full (its grade pulls greens down, hence the olive source), lite = the fast look */
export const INK_COLOUR = {full: '#2b2920', lite: '#241726'};
/** every head is an unlit near-white ball; change this for coloured faces */
export const FACE_COLOUR = '#fdf9f6';
export const LINE = {
  outline: 0.0135,                      // main outline width (m), ~2.8 % of the head width
  brushDx: 0.005, brushDy: 0.007,       // brush weight: the ink is heavier on the lower / back edge (offset, m)
  limbColour: '#3a2a2c', limbOutline: 0.0105,   // stick limbs
};
/** full look: brush-pen outline whose weight falls toward one screen direction */
export const RIBBON = {
  ang: 55,          // heavy direction on screen (deg, y down)
  min: 0.66,        // thin-side width = min * lineWidth
  max: 3.0,         // heavy-side width = max * lineWidth
  c0: -0.1,         // profile: s = clamp((cos(d) - c0) / (1 - c0))^p
  p: 0.8,
  inner: 0.35,      // share of the width inside the path (the rest grows outward)
  under: 0.2,       // seal stroke under the fill (x outline)
  strLo: 0.006, strHi: 0.0135,   // closed lines thinner than strLo stay uniform; full contrast from strHi
};

// ---------- light per time of day (three.js intensities) ----------
const DAY = {
  sun: '#fff3e2', sunI: 6.4 * 0.88, sunOff: [8, 8.2, 7.8] as V3,   // 3/4 front sun, ~38 deg
  skyFill: '#b4b8dc', groundFill: '#c8ae9a', hemiI: 1.57,          // violet-blue fill: shadows land cool
  amb: '#c0c2dc', ambI: 0.235, rim: '#e4e6f4', rimI: 0.9, bounce: '#ffd8b0', bounceI: 0.3, shadowRadius: 12,
};
const GOLDEN: typeof DAY = {
  sun: '#ffb46c', sunI: 6.0, sunOff: [12, 5, 4.5],                 // low orange sun raking from the camera side
  skyFill: '#9a9ccc', groundFill: '#c89478', hemiI: 1.35,
  amb: '#b8a6cc', ambI: 0.18, rim: '#ffd6b0', rimI: 0.8, bounce: '#ffb880', bounceI: 0.34, shadowRadius: 12,
};
export const LIGHT: Record<Tod, typeof DAY> = {day: DAY, golden: GOLDEN, indoor: DAY, workshop: DAY};
/** soft 5-step toon ramp, shadow -> light (RGB 0..255) */
export const RAMP: V3[] = [[74, 76, 102], [128, 128, 150], [198, 196, 204], [240, 238, 238], [255, 255, 255]];

// ---------- air and sky ----------
const FOG_DAY = {color: '#bcd2ee', near: 16, far: 120};
export const FOG: Record<Tod, typeof FOG_DAY> = {day: FOG_DAY, golden: {color: '#e8b49c', near: 30, far: 170}, workshop: {color: '#bcd2ee', near: 26, far: 175}, indoor: FOG_DAY};
/** sky gradient stops (top -> bottom; the horizon sits at ~0.86) + skyline haze and clouds */
export type Sky = {stops: [number, string][]; cap: string; skyline: [string, string]; cloud: string; cloudShade: string; glow?: [number, string]};
const SKY_DAY: Sky = {
  stops: [[0, '#2f6fd0'], [0.4, '#5f9ae2'], [0.7, '#a9cdf0'], [0.84, '#d8e8f6'], [0.9, '#e8eff4'], [1, '#dfe6ee']], cap: '#2f6fd0',
  skyline: ['rgba(158,184,222,.75)', 'rgba(138,164,208,.8)'], cloud: 'rgba(255,255,255,.96)', cloudShade: 'rgba(160,178,222,.5)',
};
const SKY_GOLDEN: Sky = {
  stops: [[0, '#3f52b0'], [0.38, '#7a74c0'], [0.62, '#d08aa4'], [0.78, '#f6a070'], [0.88, '#ffc884'], [1, '#eaa888']], cap: '#4f62b8',
  skyline: ['rgba(186,128,150,.55)', 'rgba(150,104,140,.62)'], cloud: 'rgba(255,214,186,.95)', cloudShade: 'rgba(196,128,150,.5)', glow: [0.86, 'rgba(255,226,170,.85)'],
};
export const SKY: Record<Tod, Sky> = {day: SKY_DAY, golden: SKY_GOLDEN, workshop: SKY_DAY, indoor: SKY_DAY};
export const BACKGROUND: Record<Tod, string> = {day: '#c3d6ec', golden: '#f2c6a8', workshop: '#c3d6ec', indoor: '#c3d6ec'};

// ---------- characters ----------
/** light colour on the painted people (never a brown cast: heads must stay white) */
export const CHAR_TINT: Record<Tod, string> = {day: '#fffdf9', golden: '#fff2e6', workshop: '#fff6ec', indoor: '#fffdf9'};
/** soft halo behind people, separates them from busy backgrounds */
export const HALO: Record<Tod, {color: string; opacity: number}> = {day: {color: '#e6f0ff', opacity: 0.16}, golden: {color: '#ffd7a8', opacity: 0.22}, workshop: {color: '#ffe2b8', opacity: 0.16}, indoor: {color: '#e6f0ff', opacity: 0.16}};

// ---------- colour ----------
/** authored hex -> harmonised hex, for every material colour. Default rule: warm dominant + one cool family (teal / powder blue) + red accents */
export const PALETTE: Record<string, string> = {
  '#e9b0a0': '#e39a6e', '#a8d0b8': '#6fb0bc', '#f2d27a': '#e8b040', '#efe0c0': '#e8c49a', '#d8cdb4': '#c4ccd4', '#d0607a': '#2f7f86', '#8a3a5a': '#2a5f9a', '#5b8fb5': '#2f6f9a',
  '#e8c8a8': '#d6c2b6', '#d8dce4': '#b6c6da', '#c8a890': '#c2b2ac', '#e4d8c0': '#c6d0dc', '#b8c4cc': '#a6b8cc',   // far towers: hazy, cooler
  '#c9b48e': '#b4ac9c', '#b8ad98': '#b2aca2',                                                                       // far ground, curbs: less yellow
};
/** saturation gain of already-saturated accents */
export const ACCENT_GAIN = 1.14;
/** grade: ky = luma curve at 0 .1 .25 .5 .75 .9 1; sat = shadows / mids / highlights; tint* = [Cb, Cr]; vig = vignette */
const GRADE_DAY: GradeParams = {ky: [0.0, 0.1, 0.25, 0.5, 0.76, 0.905, 0.985], sat: [1.05, 1.4, 1.22], tintS: [0.006, 0.01], tintM: [0.01, 0.002], tintH: [0.006, 0.0], vig: [0.32, 0.42]};
export const GRADE: Record<Tod, GradeParams> = {
  day: GRADE_DAY,
  golden: {ky: [0.0, 0.1, 0.26, 0.51, 0.76, 0.905, 0.985], sat: [1.02, 1.3, 1.15], tintS: [0.014, 0.012], tintM: [0.0, 0.01], tintH: [-0.01, 0.012], vig: [0.34, 0.44]},
  workshop: {ky: [0.0, 0.08, 0.24, 0.53, 0.82, 0.95, 1], sat: [0.95, 1.05, 1.0], tintS: [0.028, 0.006], tintM: [0.008, 0.002], tintH: [-0.006, 0.006], vig: [0.46, 0.38]},
  indoor: {...GRADE_DAY, sat: [1.0, 1.12, 0.88]},
};
/** hue-aware vibrance: vib = [amount, chroma of full gain, fade start, fade end]; hue = gains for [cool, warm, red, pink]; hue2 = [green, highlight fade start] */
export const VIBRANCE: Record<Tod, ColourOpts> | null = {
  day: {vib: [0.3, 0.08, 0.3, 0.5], hue: [0.55, 0.05, 0.0, -0.45], hue2: [0.0, 0.93]},
  golden: {vib: [0.0, 0.08, 0.3, 0.5], hue: [0.4, -0.12, 0.0, -0.15], hue2: [-0.1, 0.82]},
  workshop: {vib: [0.0, 0.08, 0.3, 0.5], hue: [0.4, -0.42, -0.15, -0.2], hue2: [0.0, 0.84]},
  indoor: {vib: [0.0, 0.08, 0.3, 0.5], hue: [0.0, 0.0, 0.0, -0.45], hue2: [0.0, 0.85]},
};
export const BLACK: V3 = [10 / 255, 9 / 255, 20 / 255];   // lifted, blue-violet black
export const BLOOM = {intensity: 0.33, threshold: 0.92, smoothing: 0.25, radius: 0.75};
export const GRAIN = 0.035;
/** background blur relative to the camera solver's own blur */
export const DOF_SCALE = 0.47;

// ---------- premium layer ----------
/** shadow = sun shadow map (+-extent m); cookie = cloud / leaf light pattern; macro, ground = colour variation on big surfaces;
 *  ao = ambient occlusion; pool = subject light; ink = world ink fade with distance; interior = lamp-lit rooms (tod 'workshop') */
export const PREMIUM = {
  shadow: {extent: 26, mapSize: 4096, dist: 60, far: 110}, cookie: {strength: 0.3, tile: 34}, macro: 0.1, ground: 0.2, macroGround: 1.6,
  ao: {strength: 1.0, radius: 0.9, gain: 6, color: '#2a2440', scale: 0.5}, pool: {gain: 0.08, edge: 0.0, radius: 0.45},
  ink: {farOpacity: 0.5, fadeNear: 9, fadeFar: 26},
  interior: {sun: 0.28, sky: 0.24, amb: 0.34, rim: 0.3, lamp: 70, cool: 24} as null | {sun: number; sky: number; amb: number; rim: number; lamp: number; cool: number},
  asphalt: '#5d5862', sidewalk: '#a59c92',
};

// ---------- look lab (engine/lab/look), ON by default ----------
/** rendering techniques on top of the look above. An act overrides it with its own `LOOK_LAB` export (set.tsx) or turns it off with
 *  `export const LOOK_LAB = false`; one render: --props='{"looklab":false}'. Left out on purpose: `ao` (smudges on faces and clothes)
 *  and `rim.people` (a glowing edge on the drawn cast): both were tried and rejected. Every option: engine/lab/look/config.ts */
export const LOOK_LAB: LookLabConf = {
  noise: 0.8, bump: 0.8, rough: 0.7,                                     // surface variation, relief, broken sheen
  sun: {extent: 18, radius: 5, gain: 1.05, fill: 0.9, people: true},     // tighter sun shadows; people cast real ones
  sss: {cloth: 0.4, hex: {'#3f8a3a': 0.5, '#5aa04a': 0.5}},              // light through awnings and leaves
  rim: {k: 0.2, power: 3},                                               // fresnel on 3D things only
  fog: {start: 11, scale: 36, power: 1.3, max: 0.65},
  emissive: {gain: 4, hex: ['#ffd888', '#ffc860'], threshold: 2.4, bloom: 0.6},   // bulbs and lit windows bloom
  aces: {},
};
