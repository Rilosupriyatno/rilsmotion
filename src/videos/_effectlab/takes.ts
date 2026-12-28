// EFFECT LAB showcase camera: still frames, so the effects are what you judge. Hits borrow `shake` from the camera lab.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {GO} from './stage';
export const PROPS: Props = {};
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
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
