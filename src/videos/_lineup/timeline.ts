// Review-only: three views of the cast, 2 s each. No words.
export const FPS = 30;
export const OLD_TOTAL = 180;
export const WORDS: [string, number, number][] = [];
export const CAPS: [number, number][] = [];
export const SHOT_START: Record<string, number> = {front: 0, side: 60, back: 120};
export const SHOT_REAL: Record<string, number> = {front: 0, side: 2, back: 4};
export const WORDS_REAL = WORDS;
export const END_REAL = 6;
export const VOICE_END = 6;
export const WARP: [number, number][] = [[0, 0], [6, 6]];
export const warp = (t: number) => t;
