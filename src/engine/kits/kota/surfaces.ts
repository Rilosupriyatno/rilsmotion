// What the kota kit tells the gates (kits/registry.ts): its surfaces, painted people, far cards and loose props.
import {registerKit} from '../registry';
import {KOTA_CARDS, kotaCrowdCards, kotaSupports, type KotaProps} from './kota';

registerKit<KotaProps>({
  id: 'kota', key: 'kota', supports: kotaSupports, crowds: kotaCrowdCards,
  cards: (k) => KOTA_CARDS[k.scene] ?? [],
  carries: (k) => !!k.balloon || !!k.umbrella,
  props: (k) => {
    const tethered = (p?: number[]) => !!p && !!k.balloon && Math.hypot(k.balloon.p[0] - p[0], k.balloon.p[2] - p[2]) < 1.3;
    return [
      {name: 'nastar', p: k.nastar?.p, below: 0.08 * (k.nastar?.k ?? 1), vis: k.nastar?.k ?? 1},
      {name: 'thermos', p: k.thermos?.p, below: 0, vis: 1},
      {name: 'thermometer', p: k.thermo?.p, below: 0.55 * (k.thermo?.s ?? 1), vis: k.thermo?.s ?? 1, tied: tethered(k.thermo?.p)},
      {name: 'ice pellet', p: k.pellet?.p, below: 0.06, vis: 1},
      {name: 'letter', p: k.letter?.p, below: 0.26 * (k.letter?.k ?? 1), vis: k.letter?.k ?? 1},
      {name: 'notebook', p: k.note?.p, below: 0.15 * (k.note?.k ?? 1), vis: k.note?.k ?? 1},
      {name: 'card', p: k.card?.p, below: 0.2 * (k.card?.k ?? 1) * 0.35, vis: k.card?.k ?? 1},
      {name: 'calendar', p: k.calendar?.p, below: 0.4 * (k.calendar?.s ?? 1), vis: 1},
    ];
  },
});
