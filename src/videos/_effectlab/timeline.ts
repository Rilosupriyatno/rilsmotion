// EFFECT LAB showcase: no voice; the captions name the effect on screen (one beat per effect, then all of them in one move, then one beat per power move, then the same six from the other side, then hand seals).
export const FPS = 30;
export const WORDS: [string, number, number][] = [['anticipation', 0.3, 3.2], ['shockwave', 3.8, 6.0], ['flipbook', 6.8, 8.9], ['dynamic', 9.8, 10.6], ['light', 10.7, 12.4], ['burn', 13.3, 14.1], ['decal', 14.2, 16.4],
  ['branching', 17.3, 18.1], ['bolts', 18.2, 19.4], ['curl', 20.3, 21.1], ['noise', 21.2, 23.4], ['refraction', 24.3, 26.4], ['frost', 27.3, 28.1], ['spread', 28.2, 30.4], ['together', 31.3, 34.6],
  ['beam', 36.3, 39.4], ['slash', 40.3, 42.8], ['power', 43.8, 45.2], ['up', 45.3, 47.6], ['magic', 48.8, 50.2], ['circle', 50.3, 52.4], ['stretch', 53.3, 54.2], ['punch', 54.3, 55.8], ['flash', 56.8, 57.6], ['step', 57.7, 59.4],
  ['beam,', 60.3, 61.2], ['front', 61.3, 63.2], ['slash,', 64.3, 65.0], ['front', 65.1, 66.4], ['power,', 67.3, 68.4], ['side', 68.5, 71.0], ['circle,', 72.0, 73.0], ['front', 73.1, 75.4], ['punch,', 76.3, 77.0], ['front', 77.1, 78.6], ['step,', 79.6, 80.4], ['front', 80.5, 82.2],
  ['hand', 83.0, 84.2], ['seals', 84.3, 87.0], ['seals,', 88.0, 89.2], ['side', 89.3, 91.6], ['run,', 92.3, 93.0], ['step', 93.1, 95.0], ['stays', 95.9, 97.0], ['alight', 97.1, 98.6], ['through', 99.0, 101.2], ['a', 102.3, 102.6], ['cut', 102.7, 104.2], ['alight:', 106.3, 107.0], ['run', 107.1, 108.1], ['flash', 108.6, 109.2], ['steps', 109.3, 110.5], ['marks', 111.1, 112.0], ['that', 112.1, 112.6], ['stay', 112.7, 114.4]];
export const CAPS: [number, number][] = [[0, 0], [1, 1], [2, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 11], [12, 13], [14, 14], [15, 15], [16, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32], [33, 34], [35, 36], [37, 38], [39, 40], [41, 42], [43, 44], [45, 45], [46, 47], [48, 49], [50, 51], [52, 54]];
export const SHOT_REAL: Record<string, number> = {antic: 0, shock: 3.5, flip: 6.5, light: 9.5, burn: 13, bolt: 17, curl: 20, haze: 24, frost: 27, all: 31, beam: 36, slash: 40, power: 43.5, spell: 48.5, punch: 53, flash: 56.5,
  beam2: 60, slash2: 64, power2: 67, spell2: 71.7, punch2: 76, flash2: 79.3, seals: 82.7, seals2: 87.7, dash: 92, keep: 95.5, door: 98.7, after: 102, hunt: 106, blink: 108.3, marks: 110.8};
export const SHOT_START: Record<string, number> = Object.fromEntries(Object.entries(SHOT_REAL).map(([k, t]) => [k, t * 30]));
export const WORDS_REAL = WORDS;
export const END_REAL = 114.8;
export const OLD_TOTAL = END_REAL * 30;
export const VOICE_END = END_REAL;
export const WARP: [number, number][] = [[0, 0], [END_REAL, END_REAL]];
export const warp = (t: number) => t;
