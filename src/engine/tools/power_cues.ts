// ENGINE tool, called by sound.py: the timing of an act and the sounds of its powers as JSON, in real seconds (speed ramps and warps included).
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/tools/power_cues.ts
import * as STAGE from '@story/stage';
import * as TL from '@story/timeline';
import {TOTAL} from '../core/clock';
import {storyF} from '../camera/camera';
import type {Cue} from '../lab/effect/cues';
import {powerSounds} from '../lab/sound/cues';

const F = Array.from({length: TOTAL + 1}, (_, i) => storyF(i / 30));
/** the first moment the picture shows story frame f */
const at = (f: number) => { let i = F.findIndex((x) => x >= f - 1e-6); if (i < 0) i = TOTAL; return +(i / 30).toFixed(3); };
const S = STAGE as unknown as {EFFECTS?: Cue[]; CLIPS?: Parameters<typeof powerSounds>[1]}, T = TL as {SHOT_REAL: unknown; WORDS_REAL: unknown; END_REAL: number; TAIL?: number};
console.log('POWER_CUES ' + JSON.stringify({shots: T.SHOT_REAL, words: T.WORDS_REAL, end: T.END_REAL, tail: T.TAIL ?? 0,
  power: powerSounds(S.EFFECTS ?? [], S.CLIPS ?? []).filter((s) => s.f0 < TOTAL && s.f0 >= 0).map((s) => ({kind: s.kind, t0: at(s.f0), ...(s.f1 !== undefined ? {t1: at(s.f1)} : {}), k: s.k ?? 1, i: s.i ?? 0, ...(s.still ? {still: s.still / 30} : {}), in: (s.in ?? 3) / 30, out: (s.out ?? 6) / 30}))}));
