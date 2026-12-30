// Review-only: one second per piece of the asset library. No words.
import {CATALOGUE} from '../../engine/kits/assets/catalogue';
export const FPS = 30;
export const OLD_TOTAL = CATALOGUE.length * 30;
export const WORDS: [string, number, number][] = [];
export const CAPS: [number, number][] = [];
export const SHOT_START: Record<string, number> = Object.fromEntries(CATALOGUE.map((e, i) => [e.id, i * 30]));
export const SHOT_REAL: Record<string, number> = Object.fromEntries(CATALOGUE.map((e, i) => [e.id, i]));
export const WORDS_REAL = WORDS;
export const END_REAL = CATALOGUE.length;
export const VOICE_END = CATALOGUE.length;
export const WARP: [number, number][] = [[0, 0], [END_REAL, END_REAL]];
export const warp = (t: number) => t;
