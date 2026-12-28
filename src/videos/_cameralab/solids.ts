type Box = [number, number, number, number, number, number, string];
/** potted plants [x, z] between the cast and the lens, in the parallax beat only (drawn by set.tsx) */
export const PLANTS: [number, number][] = [[-1.75, 6.2], [-0.9, 6.35], [-0.1, 6.2], [0.75, 6.35], [1.6, 6.2]];
export const SOLIDS: Box[] = PLANTS.map(([x, z], i) => [x - 0.18, x + 0.18, 0, 0.76, z - 0.18, z + 0.18, 'plant ' + i]);
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
// in a real video name the shot that answers the hook (gate PULSE):  export const PULSE = {reveal: '<shot>'};
