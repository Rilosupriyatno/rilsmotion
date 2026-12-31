// LAB effects: an effect that belongs to somebody goes where he goes. `at: onWho('nara')` instead of a point: through walks, story beats and cuts, for as long as the
// cue lasts. One cue = one flame: same strength, same phase, whatever the camera does. While he is not on stage nothing is drawn.
import type {PersonP} from '../../chars/rig';
import {same} from '../../chars/costume';
import {castAt} from '../../core/crowd';
import type {V3} from '../../core/clock';
import type {At} from './cues';
import {pushedBy} from './strike';

const AWAY: V3 = [0, -99, 0];
let asking = false;   // a stage() that asks its own effects where they are (an act that reads EFFECTS for more than reactTo): the second question gets no answer instead of a loop
export function onWho(who: PersonP['who'], off: V3 = [0, 0, 0]): At {
  return (f) => { if (asking) return AWAY; asking = true;
    try { const p = castAt(f).find((q) => same(q.who, who)); if (!p || p.inCar) return AWAY; const d = pushedBy(who, f); return [p.p[0] + off[0] + d[0], p.p[1] + off[1] + d[1], p.p[2] + off[2] + d[2]]; } finally { asking = false; } };
}
