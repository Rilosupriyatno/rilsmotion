// CAMERA LAB showcase: no voice; the captions name the effect on screen (one beat per effect).
export const FPS = 30;
export const WORDS: [string, number, number][] = [['shake', 0.3, 2.4], ['handheld', 3.3, 6.2], ['parallax', 6.8, 9.7], ['whip', 10.3, 11.2], ['ramp', 11.3, 12.8], ['push-in', 13.8, 16.2],
  ['dolly', 16.8, 17.6], ['zoom', 17.7, 19.7], ['rack', 20.3, 21.5], ['focus', 21.6, 24.0], ['two people', 24.8, 28.2], ['posed', 28.8, 32]];
export const CAPS: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 4], [5, 5], [6, 7], [8, 9], [10, 10], [11, 11]];
export const SHOT_REAL: Record<string, number> = {shake: 0, handheld: 3, parallax: 6.5, whip: 10, push: 13.5, dolly: 16.5, rack: 20, vertigo2: 24.5, duck: 28.5};
export const SHOT_START: Record<string, number> = Object.fromEntries(Object.entries(SHOT_REAL).map(([k, t]) => [k, t * 30]));
export const WORDS_REAL = WORDS;
export const END_REAL = 32.5;
export const OLD_TOTAL = END_REAL * 30;
export const VOICE_END = END_REAL;
export const WARP: [number, number][] = [[0, 0], [END_REAL, END_REAL]];
export const warp = (t: number) => t;
