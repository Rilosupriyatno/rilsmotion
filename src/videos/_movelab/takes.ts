// MOVE LAB showcase camera: mostly still frames, so the acting is what you judge; hits borrow `shake` from the camera lab.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {labKicks} from '../../engine/lab/motion/clips';
import {SHOT_REAL as R} from './timeline';
import {GO, CLIPS} from './stage';
export const PROPS: Props = {};
const hit = (go: number, amp: number) => ({t: go / 30, amp});
export const TAKES: Take[] = [
  {name: 'poses', why: 'the side-view lookbook', keys: [K(R.poses, 'nara', 'WS', 0, 4, 36, {track: 60}), K(R.poses + 6, 'nara', 'WS', 12, 3, 36, {track: 60}), K(R.poses + 12, 'nara', 'WS', -10, 5, 36, {track: 60})]},
  {name: 'front', why: 'the front-view lookbook', keys: [K(R.front, 'nara', 'WS', 0, 4, 36), K(R.front + 6, 'nara', 'WS', 25, 4, 36)]},
  {name: 'talk', why: 'gestures while talking', keys: [K(R.talk, 'nara', 'MS', 0, 2, 38)]},
  {name: 'beam', why: 'gather, hold, release', keys: [K(R.beam, 'nara', 'FS', 0, 5, 38, {sx: -0.25, shake: hit(GO.beam, 30)})]},
  {name: 'power', why: 'crouch, tremble, scream', keys: [K(R.power, 'nara', 'FS', 0, 8, 36, {push: 1.06, shake: hit(GO.power, 36)})]},
  {name: 'combo', why: 'snap, snap, late hold', keys: [K(R.combo, 'nara', 'FS', 0, 5, 38, {shake: hit(GO.combo, 22)})]},
  {name: 'seals', why: 'hands every 3 frames, then the palm', keys: [K(R.seals, 'nara', 'MS', 0, 3, 38, {shake: hit(GO.seals, 20)})]},
  {name: 'slash', why: 'gone in 2 frames, frozen after', keys: [K(R.slash, 'nara', 'FS', 0, 5, 40, {sx: -0.1, track: 1, smooth: 0}), K(GO.slash / 30, 'nara', 'FS', -14, 3, 40, {sx: 0.1, shake: hit(GO.slash, 24)})]},
  {name: 'stretch', why: 'the arm leaves the body', keys: [K(R.stretch, 'nara', 'FS', 0, 5, 40, {sx: -0.2, shake: hit(GO.stretch, 22)})]},
  {name: 'duel', why: 'the hit and the reaction', keys: [K(R.duel, ['tomo', 'nara'], 'FS', 0, 5, 40, {shake: hit(GO.duel, 18)})]},
  {name: 'cast', why: 'a slow chant, a sudden release', keys: [K(R.cast, 'nara', 'FS', 0, 6, 38, {shake: hit(GO.cast, 20)})]},
];
export const KICKS: Kick[] = [...labKicks(...CLIPS)];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
