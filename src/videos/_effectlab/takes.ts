// EFFECT LAB showcase camera: still frames, so the effects are what you judge. Hits borrow `shake` from the camera lab.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {GO} from './stage';
/** the ground a move covers: the camera holds this, not her, so arm, crescent and second place are in the picture from the start */
export const PROPS: Props = {lane: [[0, 0.7, 5], [1.0, 0.7, 0.2]]};
const hit = (go: number, amp: number) => ({t: go / 30, amp});
export const TAKES: Take[] = [
  {name: 'antic', why: 'crouch, gather, hold the breath, release', keys: [K(R.antic, 'nara', 'FS', 0, 7, 36, {push: 1.08, shake: hit(GO.antic, 26)})]},
  {name: 'shock', why: 'the ring crosses the whole picture', keys: [K(R.shock, 'nara', 'WS', 0, 14, 40, {push: 1.02, shake: hit(GO.shock + 2, 44)})]},
  {name: 'flip', why: 'a burst drawn on threes', keys: [K(R.flip, 'nara', 'WS', 0, 6, 40, {push: 1.02, sx: -0.25, shake: hit(GO.flip, 24)})]},
  {name: 'light', why: 'the orb lights whatever it passes', keys: [K(R.light, ['nara', 'tomo'], 'FS', 0, 8, 36, {push: 1.04})]},
  {name: 'burn', why: 'look at the ground', keys: [K(R.burn, 'nara', 'WS', 0, 24, 40, {push: 1.03, sx: -0.2})]},
  {name: 'bolt', why: 'three strikes beside her', keys: [K(R.bolt, 'nara', 'WS', 0, 6, 40, {push: 1.02, sx: -0.2, shake: hit(GO.bolt, 30)})]},
  {name: 'curl', why: 'the aura is the subject', keys: [K(R.curl, 'nara', 'FS', 0, 5, 36, {push: 1.06})]},
  {name: 'haze', why: 'the houses swim, she does not', keys: [K(R.haze, 'nara', 'MS', 0, 4, 40, {push: 1.04})]},
  {name: 'frost', why: 'ground first, then the slab', keys: [K(R.frost, 'nara', 'WS', 0, 20, 40, {push: 1.03, sx: -0.2})]},
  {name: 'all', why: 'one power move', keys: [K(R.all, 'nara', 'WS', 0, 11, 40, {push: 1.04, shake: hit(GO.all + 2, 40)})]},
  // the power moves (engine/lab/effect/moves.ts): wide and from the side, the silhouette is what tells them apart
  {name: 'beam', why: 'hands to the hip, then the shaft crosses the picture', keys: [K(R.beam, ['nara', 'prop:lane'], 'FS', 0, 5, 40, {push: 1.04, shake: hit(GO.beam, 34)})]},
  {name: 'slash', why: 'the cut, then the crescent leaves', keys: [K(R.slash, ['nara', 'prop:lane'], 'FS', 0, 5, 40, {push: 1.02, shake: hit(GO.slash, 24)})]},
  {name: 'power', why: 'ground, stones and flame rise round her', keys: [K(R.power, 'nara', 'WS', 0, 9, 40, {push: 1.06, shake: hit(GO.power, 40)})]},
  {name: 'spell', why: 'the circles carry the picture', keys: [K(R.spell, ['nara', 'prop:lane'], 'FS', 0, 14, 40, {push: 1.03, shake: hit(GO.spell, 20)})]},
  {name: 'punch', why: 'the arm is longer than the person', keys: [K(R.punch, ['nara', 'prop:lane'], 'FS', 0, 5, 40, {push: 1.02, shake: hit(GO.punch + 3, 30)})]},
  {name: 'flash', why: 'gone on the left, there on the right', keys: [K(R.flash, ['nara', 'prop:lane'], 'FS', 0, 6, 40, {push: 1.02})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
