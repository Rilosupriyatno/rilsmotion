// DEMO SHORT camera: one continuous take per beat; keys name a subject + size + angle, the engine solves the framing.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {labKicks} from '../../engine/lab/motion/clips';
import {SHOT_REAL as R} from './timeline';
import {RUN} from './stage';
export const PROPS: Props = {cat: [[1.5, 0.35, 3.6], [0.5, 0.36, 0.4]], end: [[1.0, 0.7, 3.8], [0.9, 0.72, 0.4]], run: [[-0.7, 0.75, 4.8], [0.85, 0.85, 0.3]]};
export const TAKES: Take[] = [
  {name: 'hook', why: 'she sprints into a held frame, stops, shows the letter', keys: [
    K(R.hook, 'prop:run', 'FS', 0, 5, 42),
    K(T('hook', 'letter'), 'nara', 'MS', 12, 2, 38, {move: 'dolly', lead: 0.1, dur: 0.7, push: 1.06})]},
  {name: 'address', why: 'the riddle, push in on her doubt', keys: [
    K(R.address, 'nara', 'MS', -12, 2, 40, {push: 1.05}),
    K(T('address', 'never'), 'nara', 'MCU', 6, 0, 36, {move: 'arc', lead: 0.2, dur: 0.7, push: 1.08})]},
  {name: 'tomo', why: 'two-shot, then his proud denial', keys: [
    K(R.tomo, ['nara', 'tomo'], 'FS', -8, 4, 42, {push: 1.04}),
    K(T('tomo', 'always'), 'tomo', 'MS', 12, 2, 38, {move: 'arc', lead: 0.2, dur: 0.8, push: 1.07})]},
  {name: 'reveal', why: 'the answer sat there since second 0', keys: [
    K(R.reveal, 'nara', 'MS', 10, 2, 40),
    K(T('reveal', 'orange'), 'prop:cat', 'MS', -10, 8, 38, {move: 'whip', lead: 0.15, dur: 0.4, push: 1.08})]},
  {name: 'end', why: 'letter delivered; no thank you', keys: [
    K(R.end, 'prop:end', 'FS', -6, 5, 42, {push: 1.04}),
    K(T('end', 'says'), 'prop:end', 'FS', 10, 4, 38, {move: 'arc', lead: 0.2, dur: 0.8, push: 1.08})]},
];
export const KICKS: Kick[] = [...labKicks(RUN)];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
