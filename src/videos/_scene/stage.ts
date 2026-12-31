// Ships with the engine: update_engine.py keeps it current. Don't edit it in a project; copy it under another name.
// SCENE MODE showcase (skill: references/script.md, section 7): the characters talk, the narrator says one sentence, and the biggest moment has no words.
// script_marked.txt and DESIGN.md next to this file show how such a script is written down; timeline.ts came from scene.py + timeline.py.
import {TOTAL, shotAt, T, SHOT_REAL, ease, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {CHILD, LEAD, LEAD_K, PARTNER, PARTNER_K} from '../../engine/core/showcase';
import {type PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {KotaProps} from '../../engine/kits/kota/kota';
import type {Cue} from '../../engine/lab/effect/cues';
import {beamMove, powerMove, punchMove} from '../../engine/lab/effect/moves';
import {SHOT_START as S} from './timeline';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; kota: KotaProps; clock: number; nStoryCars: number};
const A: V3 = [-0.74, 0, 5], B: V3 = [0.74, 0, 5], KID: V3 = [0.02, 0, 4.55];
/** the chalk drawing they stand on, in sight from the first frame */
export const DRAWING: V3 = [0, 0, 5.3];
/** frames of the three hits: the partner's blow, the lead's power, the lead's beam */
export const GO = {punch: S.hit + 32, power: S.clash + 58, beam: S.clash + 120};
const STEP = S.back + 14, BACK = 0.34, FIRE = '#ff7a1f', VIOLET = '#a45cff';
const PUNCH = punchMove({who: PARTNER, p: B, f0: S.hit + 4, go: GO.punch, dir: -1, color: VIOLET, len: 1.6});
const POWER = powerMove({who: LEAD, p: A, f0: S.clash + 6, go: GO.power, end: S.clash + 82, keep: S.truth - 28, color: FIRE});
const BEAM = beamMove({who: LEAD, p: A, f0: S.clash + 84, go: GO.beam, end: GO.beam + 34, dir: 1, color: FIRE, dim: 0.3, hit: {react: 'hold'}})   // it stops at him, and he keeps his place: 'Same spot.';
export const EFFECTS: Cue[] = [...PUNCH.cues, ...POWER.cues, ...BEAM.cues,
  {kind: 'burn', f0: GO.beam + 8, f1: S.truth + 30, at: [B[0] - 0.1, 0, 5.15], radius: 0.6, color: FIRE, hot: 60, seed: 4, cut: 'ok'}];
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: PersonP[] = [], w = (word: string, k = 1) => Math.round((T(n, word, k) - SHOT_REAL[n]) * 30);
  const lead = (rows: Parameters<typeof seq>[1], x: Partial<PersonP> = {}) => P.push({who: LEAD, p: A, ...seq(lf, rows), gaze: [B[0], PARTNER_K, B[2]], ...x} as PersonP);
  const partner = (rows: Parameters<typeof seq>[1], x: Partial<PersonP> = {}) => P.push({who: PARTNER, p: B, ...seq(lf, rows), gaze: [A[0], LEAD_K, A[2]], ...x} as PersonP);
  const kid: V3 = [KID[0], 0.5, KID[2]];
  switch (n) {
    case 'hook':
      lead([[0, 'idle', 'neutral'], [w('rule'), 'proud', 'smug'], [w('steps'), 'idle', 'neutral']]); partner([[0, 'idle', 'tired'], [w('whoever'), 'lookSide', 'tired'], [w('loses.'), 'idle', 'smirk']]); break;
    case 'dare':
      lead([[0, 'present', 'smirk'], [w('first.') + 8, 'idle', 'smug'], [w('gladly.') + 6, 'idle', 'neutral']]); partner([[0, 'idle', 'tired'], [w('first.'), 'lookSide', 'tired'], [w('gladly.'), 'shrug', 'smirk']]); break;
    case 'hit':
      lead([[0, 'idle', 'neutral'], [44, 'lookSide', 'neutral'], [w('wind'), 'shrug', 'tired'], [w('hello.'), 'idle', 'smirk']]);
      partner([[0, 'idle', 'smirk'], [w('was') - 4, 'idle', 'surprised'], [w('that', 2), 'shrug', 'smug']], f < GO.punch + 34 ? {act: 'idle', view: 'side', dir: -1, ...PUNCH.body(f)} : {}); break;
    case 'clash': {
      const m = f < S.clash + 84 ? {view: 'front', ...POWER.body(f)} : f < GO.beam + 40 ? {view: 'side', ...BEAM.body(f)} : {};
      lead([[0, 'idle', 'angry'], [w('warm.'), 'idle', 'surprised'], [w('still'), 'present', 'worried'], [w('same'), 'idle', 'neutral']], 'view' in m ? {act: 'idle', dir: 1, ...m} as Partial<PersonP> : {});
      partner([[0, 'idle', 'neutral'], [GO.power - S.clash + 8, 'lookSide', 'neutral'], [GO.beam - S.clash + 6, 'idle', 'closed'], [w('warm.'), 'shrug', 'tired'], [w('same'), 'proud', 'proud']]); break; }
    case 'truth': case 'back': {
      const back = n === 'back' ? BACK * ease((f - STEP) / 10) : 0, sorry = n === 'truth';
      P.push({who: CHILD, p: KID, gaze: 'cam', ...(sorry ? seq(lf, [[0, 'idle', 'angry'], [w('standing'), 'point', 'angry'], [w('drawing.') + 14, 'idle', 'sad'], [w('sorry.', 2), 'idle', 'neutral']]) : seq(lf, [[0, 'idle', 'neutral'], [STEP - S.back + 8, 'lookSide', 'surprised'], [w('i'), 'cheer', 'proud']]))} as PersonP);
      lead(sorry ? [[0, 'idle', 'surprised'], [w('drawing.'), 'lookSide', 'worried'], [w('sorry.'), 'slump', 'sad']] : [[0, 'slump', 'sad'], [STEP - S.back, 'idle', 'worried'], [w('i') + 6, 'slump', 'surprised']], {p: [A[0] - back, 0, A[2]], gaze: kid});
      partner(sorry ? [[0, 'idle', 'surprised'], [w('drawing.') + 6, 'lookSide', 'worried'], [w('sorry.', 2), 'slump', 'sad']] : [[0, 'slump', 'sad'], [STEP - S.back, 'idle', 'worried'], [w('i') + 12, 'slump', 'surprised']], {p: [B[0] + back, 0, B[2]], gaze: kid}); break; }
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: {}, kota: {scene: 'gang', crowd: 'rig'}, clock: 9, nStoryCars: 0};
}
