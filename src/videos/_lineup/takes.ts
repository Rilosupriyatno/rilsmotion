import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {CAST} from './stage';
export const PROPS: Props = {};
const G = CAST.length > 1 ? [...CAST] : CAST[0];
export const TAKES: Take[] = ['front', 'side', 'back'].map((n) => ({name: n, why: 'lineup', keys: [K(R[n], G, 'FS', 0, 3, 40)]}));
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
