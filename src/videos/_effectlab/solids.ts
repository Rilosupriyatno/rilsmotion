import {during, type Solid} from '../../engine/check/solid';
type Box = Solid;
/** the stone slab the frost climbs in the frost beat (drawn by set.tsx) */
export const SLAB = {x: 0.62, z: 4.35, w: 0.9, h: 1.5, d: 0.3};
/** the piece of wall she hits in the beats `keep`, `door` and `after`, and where the shots of the beat `spell` end: its left face is at x */
export const WALL = {x: 1.0, z: 4.5, w: 0.24, h: 1.6, d: 1.6};
/** both as boxes for the gates and for the marks of the blows (impact: on), only while they are there */
export const [WALL_BOX] = during({shots: ['spell', 'keep', 'door', 'after']}, [WALL.x, WALL.x + WALL.w, 0, WALL.h, WALL.z - WALL.d / 2, WALL.z + WALL.d / 2, 'wall']);
export const [SLAB_BOX] = during({shots: ['frost']}, [SLAB.x - SLAB.w / 2, SLAB.x + SLAB.w / 2, 0, SLAB.h, SLAB.z - SLAB.d / 2, SLAB.z + SLAB.d / 2, 'slab']);
export const SOLIDS: Box[] = [WALL_BOX, SLAB_BOX];
export const LOGIC_SOLIDS: Box[] = [WALL_BOX, SLAB_BOX];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
