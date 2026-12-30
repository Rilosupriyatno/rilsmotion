// What the tropical kit tells the gates (kits/registry.ts). The stage holds its props in the field `beach`. Numbers from beach.tsx: keep in step.
// The boardwalk lies 2.5 cm over the sand: people stand on it as on the ground. Not described: the giant magnifier and card (shown to the lens).
import {registerKit, type Support} from '../registry';
import type {BeachProps} from './beach';

/** a box of w x d round p, turned by ry: counted with the box around it */
const round = (kind: 'top' | 'seat', p: [number, number, number], ry: number, w: number, d: number, y: number): Support => { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
  return {kind, x: [p[0] - hx, p[0] + hx], z: [p[2] - hz, p[2] + hz], y: p[1] + y}; };
registerKit<BeachProps>({
  id: 'tropical', key: 'beach',
  supports: (b) => [
    ...(b.iceCart ? [round('top', b.iceCart.p, b.iceCart.ry ?? 0, 1.42, 0.7, 1.135)] : []),
    ...(b.boat ? [round('top', b.boat.p, b.boat.ry ?? 0, 2.6, 0.82, 0.6), round('seat', b.boat.p, b.boat.ry ?? 0, 2.6, 0.82, 0.6)] : [])],
  props: (b) => [{name: 'lightning rod', p: b.rod?.p, below: 0, vis: 1}, {name: 'beach umbrella', p: b.umbrella?.p, below: 0, vis: 1}],
});
