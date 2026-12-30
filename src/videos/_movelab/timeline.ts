// MOVE LAB showcase: no voice; the captions name the move on screen (a lookbook of the poses, the talking gestures, then one beat per move).
export const FPS = 30;
export const SHOT_REAL: Record<string, number> = {poses: 0, front: 18, talk: 29, beam: 42, power: 47, combo: 52, seals: 56, slash: 60, stretch: 64, duel: 67, cast: 71, stop: 76, aim: 80, swift: 86};
export const END_REAL = 89.6;
const NAMES: Record<string, string> = {poses: 'poses', front: 'front', talk: 'gestures', beam: 'beam', power: 'power-up', combo: 'combo', seals: 'seals', slash: 'slash', stretch: 'stretch', duel: 'hit', cast: 'casting', stop: 'fist on a target', aim: 'point at', swift: 'run and flash steps'};
const KEYS = Object.keys(SHOT_REAL), NEXT = (i: number) => (i + 1 < KEYS.length ? SHOT_REAL[KEYS[i + 1]] : END_REAL);
export const WORDS: [string, number, number][] = KEYS.map((k, i) => [NAMES[k], SHOT_REAL[k] + 0.3, NEXT(i) - 0.8]);
export const CAPS: [number, number][] = KEYS.map((_, i) => [i, i]);
export const SHOT_START: Record<string, number> = Object.fromEntries(Object.entries(SHOT_REAL).map(([k, t]) => [k, t * 30]));
export const WORDS_REAL = WORDS;
export const OLD_TOTAL = END_REAL * 30;
export const VOICE_END = END_REAL;
export const WARP: [number, number][] = [[0, 0], [END_REAL, END_REAL]];
export const warp = (t: number) => t;
