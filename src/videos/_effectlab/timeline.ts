// EFFECT LAB showcase: no voice; the captions name the effect on screen (one beat per effect, then all of them in one move).
export const FPS = 30;
export const WORDS: [string, number, number][] = [['anticipation', 0.3, 3.2], ['shockwave', 3.8, 6.0], ['flipbook', 6.8, 8.9], ['dynamic', 9.8, 10.6], ['light', 10.7, 12.4], ['burn', 13.3, 14.1], ['decal', 14.2, 16.4],
  ['branching', 17.3, 18.1], ['bolts', 18.2, 19.4], ['curl', 20.3, 21.1], ['noise', 21.2, 23.4], ['refraction', 24.3, 26.4], ['frost', 27.3, 28.1], ['spread', 28.2, 30.4], ['together', 31.3, 34.6]];
export const CAPS: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 11], [12, 13], [14, 14]];
export const SHOT_REAL: Record<string, number> = {antic: 0, shock: 3.5, flip: 6.5, light: 9.5, burn: 13, bolt: 17, curl: 20, haze: 24, frost: 27, all: 31};
export const SHOT_START: Record<string, number> = Object.fromEntries(Object.entries(SHOT_REAL).map(([k, t]) => [k, t * 30]));
export const WORDS_REAL = WORDS;
export const END_REAL = 36;
export const OLD_TOTAL = END_REAL * 30;
export const VOICE_END = END_REAL;
export const WARP: [number, number][] = [[0, 0], [END_REAL, END_REAL]];
export const warp = (t: number) => t;
