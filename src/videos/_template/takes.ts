// TEMPLATE camera: one continuous take per beat; a key names a subject, a size, an angle (azimuth, elevation) and a lens (fov).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {HERO} from '@cast/cast';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {};
export const TAKES: Take[] = [
  {name: 'intro', why: 'meet the hero', keys: [K(R.intro, HERO, 'FS', 12, 4, 42, {push: 1.05}), K(T('intro', 'test.'), HERO, 'MS', -10, 2, 38, {move: 'arc', lead: 0.2, dur: 0.8, push: 1.06})]},
  {name: 'hello', why: 'closer on the wave', keys: [K(R.hello, HERO, 'MS', 12, 2, 40, {push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
