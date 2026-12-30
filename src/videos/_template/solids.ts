type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
// in a real video name the shot that answers the hook (gate PULSE):  export const PULSE = {reveal: '<shot>'};
// and its design, so the PACE warnings can read the script test table:  export const PACE = {design: '<path from the project root>/DESIGN.md'};
