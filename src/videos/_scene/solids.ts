type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
/** SCENE mode: the twist in words, the silence before it, and the beat in which the picture tells the second one */
export const PULSE = {reveal: 'truth', pause: 1, twist: 'back'};
/** the design holds `Mode: SCENE`, the script test table and the scores */
export const PACE = {design: 'src/videos/_scene/DESIGN.md'};
