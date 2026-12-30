// What the manor kit tells the gates (kits/registry.ts): where things rest and people sit, per scene, and its loose props. The stage holds its props in the field `manor`.
// Numbers from manor.tsx (the tables are sunk 0.24 m there): keep in step. No painted people, no cards. Not described: beads and scissors (a demo in the air on purpose), the torch in a hand.
import {assetSupports} from '../assets/surfaces';
import {registerKit, type Support} from '../registry';
import type {ManorProps} from './manor';

const top = (x: number, z: number, w: number, d: number, y: number): Support => ({kind: 'top', x: [x - w / 2, x + w / 2], z: [z - d / 2, z + d / 2], y});
const seat = (x: number, z: number, y: number, w = 0.5): Support => ({kind: 'seat', x: [x - w / 2, x + w / 2], z: [z - w / 2, z + w / 2], y});
const wall = (z: number, w: number, y1: number): Support => ({kind: 'wall', x: [-w / 2, w / 2], z: [z - 0.03, z + 0.12], y: 0, y1});
const VITRINE = top(-4, 5, 1.02, 0.84, 1.85), HALL_WALL = wall(-1.65, 17.4, 4.55);
const CHAIRS: [number, number][] = [[-2.25, 6.45], [1.25, 6.45], [-2.25, 7.95], [-2.55, 7.85], [2.55, 7.85], [-1.15, 8.05], [1.15, 8.05]];
const SCENES: Record<ManorProps['scene'], (m: ManorProps) => Support[]> = {
  dining: (m) => [top(0, 7.2, 3.56, 1.18, 0.5725), VITRINE, HALL_WALL, ...(m.chairs === false ? [] : CHAIRS.map(([x, z]) => seat(x, z, 0.515)))],
  kitchen: () => [top(0, 7.4, 2.4, 1.2, 0.705), top(-2.9, 6.3, 1.86, 0.86, 0.995), wall(0.4, 16, 4.35), ...assetSupports([{kind: 'table', p: [2.9, 0, 2.6], w: 1.6, d: 0.7, h: 0.66}, {kind: 'crates', p: [4.6, 0, 3.4], ry: -0.5}, {kind: 'crates', p: [-6, 0, 1.6], ry: 0.4}])],
  hall: () => [VITRINE, HALL_WALL],
  gallery: () => [VITRINE, HALL_WALL],
  street: () => [],
  cafe: (m) => [top(0, 7.2, 1.2, 1.2, 0.625), top(3.7, 5.3, 1.2, 1.2, 0.625), seat(-0.75, 6.3, 0.475, 0.42), seat(0.8, 6.3, 0.475, 0.42)],
};
registerKit<ManorProps>({
  id: 'manor', key: 'manor', supports: (m) => SCENES[m.scene](m),
  props: (m) => [
    {name: 'thermos', p: m.thermos?.p, below: 0, vis: 1},
    {name: 'thermos cup', p: m.thermos?.cup, below: 0, vis: 1},
    {name: 'calling card', p: m.card?.p, below: 0.2 * (m.card?.k ?? 1), vis: m.card?.k ?? 1},
    {name: 'cheese wedge', p: m.wedge?.p, below: 0.09, vis: 1},
  ],
});
