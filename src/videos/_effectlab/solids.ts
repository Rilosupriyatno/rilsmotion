type Box = [number, number, number, number, number, number, string];
/** the stone slab the frost climbs in the frost beat (drawn by set.tsx) */
export const SLAB = {x: 0.62, z: 4.35, w: 0.9, h: 1.5, d: 0.3};
/** the piece of wall she hits in the beats `keep`, `door` and `after`: its left face is at x */
export const WALL = {x: 1.0, z: 5, w: 0.24, h: 1.6, d: 0.9};
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
