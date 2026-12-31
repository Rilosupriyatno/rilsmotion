// SCENE MODE showcase camera: close on the lines, wide and moving where nobody talks.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {CHILD, LEAD, PARTNER} from '../../engine/core/showcase';
import {SHOT_REAL as R} from './timeline';
import {DRAWING, GO} from './stage';
export const PROPS: Props = {pair: [[0, 0.75, 5], [1.15, 0.85, 0.3]], drawing: [[DRAWING[0], 0.1, DRAWING[2]], [0.5, 0.25, 0.4]], all: [[0, 0.7, 4.9], [1.28, 0.8, 0.5]]};
export const TAKES: Take[] = [
  {name: 'hook', why: 'the two, and the chalk drawing between their feet', keys: [K(R.hook, 'prop:pair', 'FS', 0, 14, 40, {push: 1.05}), K(T('hook', 'whoever'), LEAD, 'MS', 10, 2, 38, {move: 'dolly', lead: 0.1, dur: 0.6, push: 1.05})]},
  {name: 'dare', why: 'line and answer', keys: [K(R.dare, LEAD, 'MS', 14, 2, 38, {push: 1.04}), K(T('dare', 'gladly.'), PARTNER, 'MS', -14, 2, 38, {smooth: 0, lead: 0, dur: 0, push: 1.04})]},
  {name: 'hit', why: 'the blow; then the one it was meant for', keys: [K(R.hit, 'prop:pair', 'FS', 0, 5, 40, {push: 1.03, shake: {t: (GO.punch + 4) / 30, amp: 34}}), K(T('hit', 'was') - 0.3, LEAD, 'MCU', 10, 0, 36, {smooth: 0, lead: 0, dur: 0, push: 1.05}), K(T('hit', 'that', 2), PARTNER, 'MCU', -10, 0, 36, {smooth: 0, lead: 0, dur: 0, push: 1.05})]},
  {name: 'clash', why: 'six seconds without a word: power, beam, and he still stands there', keys: [K(R.clash, 'prop:all', 'FS', 4, 7, 40, {push: 1.04, shake: {t: GO.power / 30, amp: 40}}), K((GO.beam - 26) / 30, 'prop:all', 'FS', -4, 6, 40, {move: 'dolly', lead: 0.1, dur: 0.7, push: 1.05, shake: {t: (GO.beam + 2) / 30, amp: 36}}),
    K(T('clash', 'warm.') - 0.5, PARTNER, 'MCU', -8, 0, 36, {smooth: 0, lead: 0, dur: 0, push: 1.04}), K(T('clash', 'still'), LEAD, 'MCU', 10, 0, 36, {smooth: 0, lead: 0, dur: 0, push: 1.04}), K(T('clash', 'same'), PARTNER, 'MCU', -8, 0, 36, {smooth: 0, lead: 0, dur: 0, push: 1.06})]},
  {name: 'truth', why: 'the smallest one, then both of them', keys: [K(R.truth, CHILD, 'MS', 0, 6, 38, {push: 1.05}), K(T('truth', 'sorry.') - 0.2, 'prop:all', 'FS', 0, 10, 40, {smooth: 0, lead: 0, dur: 0, push: 1.03})]},
  {name: 'back', why: 'both step back: both lose; the chalk sun in full view', keys: [K(R.back, 'prop:all', 'FS', 0, 16, 40, {push: 1.02}), K(T('back', 'i') - 0.1, CHILD, 'MS', 0, 4, 38, {move: 'dolly', lead: 0.1, dur: 0.5, push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
