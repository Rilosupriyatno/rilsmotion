// What the grocery kit tells the gates (kits/registry.ts). The shop is drawn by <Set/>, which has no props of its own: the stage says `grocery: true`.
// Numbers from store.tsx: keep in step. The carts have their own gates (LOGIC, SAFE); calendar, tumbleweed, bulb and coins (`extra`) are effects and not described.
import {registerKit, type Support} from '../registry';

const top = (x: number, z: number, w: number, d: number, y: number): Support => ({kind: 'top', x: [x - w / 2, x + w / 2], z: [z - d / 2, z + d / 2], y});
/** the boards of a shelf run: [x, z, width, depth], first board, distance, how many */
const boards = (x: number, z: number, w: number, d: number, y0: number, pitch: number, n: number) => Array.from({length: n + 1}, (_, i) => top(x, z, w, d, y0 + i * pitch));
const SHOP: Support[] = [
  top(-2.4, 1.6, 1.72, 0.84, 1.05),                                                   // the counter
  ...[-1.33, 1.33].flatMap((x) => boards(x, -7.05, 0.36, 9.6, 0.2, 0.48, 4)),         // both sides of the aisle
  ...boards(-3.325, -13.73, 1.15, 0.36, 0.2, 0.48, 4), ...boards(1.55, -13.73, 4.7, 0.36, 0.2, 0.48, 4),   // the back wall
  ...boards(-3.75, 1.6, 0.36, 2.1, 0.95, 0.42, 3),                                    // behind the counter
  top(3.6, 3.55, 0.52, 0.52, 0.62),                                                   // the pickle barrel
  {kind: 'wall', x: [-4, 4], z: [-13.95, -13.85], y: 0, y1: 3.6}, {kind: 'wall', x: [-3.95, -3.85], z: [-14, 4], y: 0, y1: 3.6}, {kind: 'wall', x: [3.85, 3.95], z: [-14, 4], y: 0, y1: 3.6},
  {kind: 'wall', x: [-4, -1.2], z: [4.12, 4.3], y: 0, y1: 4.6}, {kind: 'wall', x: [1.2, 4], z: [4.12, 4.3], y: 0, y1: 4.6},   // the front, left and right of the door
  top(11.4, -1.1, 2.3, 0.72, 0.915), ...[0.07, 0.62, 1.17, 1.72].map((y) => top(13.3, -1.15, 1.1, 0.5, y)), top(10.5, 0.9, 1.3, 0.24, 0.785),   // workshop: bench, shelf, trestle
  {kind: 'wall', x: [9.95, 14.05], z: [-1.45, -1.35], y: 0, y1: 3.2},
];
registerKit<unknown>({id: 'grocery', key: 'grocery', supports: () => SHOP});
