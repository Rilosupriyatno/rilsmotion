import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {CATALOGUE} from '../../engine/kits/assets/catalogue';
import {sideX} from './stage';
/** the piece with the person and the post beside it */
export const PROPS: Props = Object.fromEntries(CATALOGUE.map((e) => { const x0 = e.far ? -e.size[0] / 2 : sideX(e) - 1.1, x1 = e.size[0] / 2, h = Math.max(e.far ? 0 : 1.5, e.size[1]); return [e.id, [[(x0 + x1) / 2, h / 2, 0.3], [(x1 - x0) / 2, h / 2, 0.3]]]; }));
export const TAKES: Take[] = CATALOGUE.map((e, i) => ({name: e.id, why: 'catalogue', keys: [K(i, 'prop:' + e.id, 'FS', e.far ? 0 : 18, e.far ? 4 : 8, e.far ? 46 : 34, {tinyOk: true, dof: 0})]}));
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
