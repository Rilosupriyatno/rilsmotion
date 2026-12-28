// Light story: [start seconds, 'day' | 'golden' | 'indoor' | 'workshop'] (change on a cut) and an optional lamp-lit interior.
import type {Tod} from '../../engine/look/look';
type V3 = [number, number, number];
export const TOD: [number, Tod][] = [[0, 'golden']];
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as V3, lamp: [0, 2.3, 0] as V3, lampPt: [0, 2.25, 0] as V3, cool: [0, 2.2, 0] as V3, warm: [0, 2.7, 0] as V3};
/** night mood 0..1 (0 = none) */
export const MOOD = (_f: number) => 0;
