// MOVE LAB showcase camera: mostly still frames, so the acting is what you judge; hits borrow `shake` from the camera lab.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {labKicks} from '../../engine/lab/motion/clips';
import {LEAD, PARTNER} from '../../engine/core/showcase';
import {SHOT_REAL as R} from './timeline';
import {GO, CLIPS} from './stage';
/** the ground a move covers: the camera holds this, so a stretched arm and both ends of a dash are in the picture from the start */
export const PROPS: Props = {target: [[0.3, 0.7, 5], [1.5, 0.7, 0.2]], lane: [[0.05, 0.7, 5], [1.2, 0.7, 0.2]], reach: [[0.05, 0.7, 5], [0.8, 0.7, 0.2]], wide: [[-0.1, 0.7, 5], [1.5, 0.7, 0.2]], aim: [[0, 0.85, 5], [1.1, 0.85, 0.2]]};
const hit = (go: number, amp: number) => ({t: go / 30, amp});
export const TAKES: Take[] = [
  {name: 'poses', why: 'the side-view lookbook', keys: [K(R.poses, LEAD, 'WS', 0, 4, 36, {track: 60}), K(R.poses + 6, LEAD, 'WS', 12, 3, 36, {track: 60}), K(R.poses + 12, LEAD, 'WS', -10, 5, 36, {track: 60})]},
  {name: 'front', why: 'the front-view lookbook', keys: [K(R.front, LEAD, 'WS', 0, 4, 36), K(R.front + 6, LEAD, 'WS', 25, 4, 36)]},
  {name: 'talk', why: 'gestures while talking', keys: [K(R.talk, LEAD, 'MS', 0, 2, 38)]},
  {name: 'beam', why: 'gather, hold, release', keys: [K(R.beam, 'prop:target', 'FS', 0, 5, 40, {shake: hit(GO.beam, 30)})]},
  {name: 'power', why: 'crouch, tremble, scream', keys: [K(R.power, LEAD, 'FS', 0, 8, 36, {push: 1.06, shake: hit(GO.power, 36)})]},
  {name: 'combo', why: 'snap, snap, late hold', keys: [K(R.combo, LEAD, 'FS', 0, 5, 38, {shake: hit(GO.combo, 22)})]},
  {name: 'seals', why: 'five signs, then the palm', keys: [K(R.seals, [LEAD, 'prop:reach'], 'FS', 0, 3, 40, {shake: hit(GO.seals, 20)})]},
  {name: 'slash', why: 'gone in 2 frames, frozen after', keys: [K(R.slash, 'prop:lane', 'FS', 0, 5, 40, {push: 1.02, shake: hit(GO.slash, 24)})]},
  {name: 'stretch', why: 'the arm leaves the body', keys: [K(R.stretch, [LEAD, 'prop:reach'], 'FS', 0, 5, 40, {shake: hit(GO.stretch, 22)})]},
  {name: 'duel', why: 'the hit and the reaction', keys: [K(R.duel, [PARTNER, LEAD], 'FS', 0, 5, 40, {shake: hit(GO.duel, 18), posed: true})]},
  {name: 'cast', why: 'a slow chant, a sudden release', keys: [K(R.cast, [LEAD, 'prop:reach'], 'FS', 0, 6, 40, {shake: hit(GO.cast, 20)})]},
  {name: 'stop', why: 'three blows that stop on something solid', keys: [K(R.stop, [LEAD, PARTNER], 'FS', 0, 5, 38)]},
  {name: 'aim', why: 'the arm finds the point', keys: [K(R.aim, [LEAD, 'prop:aim'], 'FS', 0, 3, 40)]},
  {name: 'swift', why: 'a run, then two flash steps back', keys: [K(R.swift, 'prop:wide', 'FS', 0, 5, 40)]},
];
export const KICKS: Kick[] = [...labKicks(...CLIPS)];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
