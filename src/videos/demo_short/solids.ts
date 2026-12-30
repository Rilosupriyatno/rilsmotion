// Solids for the checkers. Box = [x0, x1, y0, y1, z0, z1, name].
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [[-6.6, -2.6, 0, 1.2, 0.5, 0.7, 'fence L'], [2.8, 6.8, 0, 1.2, 0.5, 0.7, 'fence R']];
export const LOGIC_SOLIDS: Box[] = [...SOLIDS];
/** a waiver needs a reason the user accepted */
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
/** props that must read on screen (min = share of the frame height, for 15 frames) */
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [{name: 'cat', shot: 'reveal', min: 0.15}];
/** PULSE gate: the shot that answers the hook */
export const PULSE = {reveal: 'reveal'};
/** PACE warnings: the design holds the script test table and the reason for the length */
export const PACE = {design: 'src/videos/demo_short/DESIGN.md'};
