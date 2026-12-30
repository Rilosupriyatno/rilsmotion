// CAMERA LAB showcase camera: one beat per experimental option (engine/lab/camera/README.md). --props='{"camlab":false}' = the same act, plain.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {LEAD, PARTNER} from '../../engine/core/showcase';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 'shake', why: 'two hits, then a rumble', keys: [
    K(R.shake, LEAD, 'MS', 8, 3, 40, {push: 1.02, shake: [{t: 0.6, amp: 44}, {t: 1.8, amp: 16, dur: 1.1, hz: 8, roll: 0.4, hold: true}]})]},
  {name: 'handheld', why: 'an uneasy, watched moment', keys: [K(R.handheld, LEAD, 'MS', -10, 2, 40, {push: 1.02, handheld: 1})]},
  {name: 'parallax', why: 'the plants cross fast, the houses hardly move', keys: [K(R.parallax, LEAD, 'FS', 0, 7, 40, {truck: 2.2, ease: 'io'})]},
  {name: 'whip', why: 'her sprint slows, snaps through the whip, slows on his cheer', keys: [
    K(R.whip, LEAD, 'WS', 6, 4, 40, {push: 1.02, sx: -0.1}),
    K(R.whip + 1.6, PARTNER, 'MS', -6, 3, 40, {move: 'whip', lead: 0.15, dur: 0.3, blur: 12, push: 1.03, ramp: {peak: 2.5, span: 1.6}})]},
  {name: 'push', why: 'a real push-in on the realisation', keys: [K(R.push, LEAD, 'MS', 6, 3, 36, {pushIn: 1.55, ease: 'io'})]},
  {name: 'dolly', why: 'the world bends, she does not', keys: [K(R.dolly, LEAD, 'MS', 0, 4, 40, {dollyZoom: 'in', ease: 'io'})]},
  {name: 'rack', why: 'from her to him behind her, and back', keys: [
    K(R.rack, [LEAD, PARTNER], 'MS', 0, 5, 30, {push: 1.02, arc: 0, rack: [{from: LEAD, to: PARTNER, t: R.rack + 1.1}, {to: LEAD, t: R.rack + 3, dur: 0.45}]})]},
  {name: 'vertigo2', why: 'she keeps her size, he closes in from behind', keys: [K(R.vertigo2, LEAD, 'MS', 0, 4, 40, {dollyZoom: 'out', sx: -0.3, ease: 'io'})]},
  {name: 'duck', why: 'the whip lands on somebody who crouches', keys: [K(R.duck, PARTNER, 'MS', 6, 3, 40, {push: 1.02}), K(R.duck + 1.1, LEAD, 'MCU', -6, 3, 40, {move: 'whip', push: 1.02, posed: true, track: 20})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
