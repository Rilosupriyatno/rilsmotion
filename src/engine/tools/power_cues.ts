// ENGINE tool, called by sound.py: the timing of an act and the sounds of its powers and its blows as JSON, in real seconds (speed ramps and warps included).
//   npx tsx --tsconfig src/videos/<id>/tsconfig.json src/engine/tools/power_cues.ts      POWER=0 / HITS=1 in the environment: without the powers / with the blows
import * as STAGE from '@story/stage';
import * as TL from '@story/timeline';
import {TOTAL} from '../core/clock';
import {stage} from '../core/staging';
import {storyF} from '../camera/camera';
import type {Cue} from '../lab/effect/cues';
import {blowsIn} from '../lab/motion/blows';
import {actSounds, type powerSounds} from '../lab/sound/cues';
import * as SOL from '@story/solids';

const F = Array.from({length: TOTAL + 1}, (_, i) => storyF(i / 30));
/** the first moment the picture shows story frame f */
const at = (f: number) => { let i = F.findIndex((x) => x >= f - 1e-6); if (i < 0) i = TOTAL; return +(i / 30).toFixed(3); };
const S = STAGE as unknown as {EFFECTS?: Cue[]; CLIPS?: Parameters<typeof powerSounds>[1]}, T = TL as {SHOT_REAL: unknown; WORDS_REAL: unknown; END_REAL: number; TAIL?: number};
const hits = process.env.HITS === '1', BOXES = (SOL as unknown as {SOLIDS?: Parameters<typeof blowsIn>[1] extends (f: number) => infer B ? B : never}).SOLIDS ?? [];
console.log('POWER_CUES ' + JSON.stringify({shots: T.SHOT_REAL, words: T.WORDS_REAL, end: T.END_REAL, tail: T.TAIL ?? 0,
  power: actSounds(S.EFFECTS ?? [], S.CLIPS ?? [], hits ? blowsIn((f) => stage(f).people, () => BOXES, TOTAL) : [], {power: process.env.POWER !== '0', hits}).filter((s) => s.f0 < TOTAL && s.f0 >= 0).map((s) => ({kind: s.kind, t0: at(s.f0), ...(s.f1 !== undefined ? {t1: at(s.f1)} : {}), k: s.k ?? 1, i: s.i ?? 0, ...(s.on ? {on: s.on} : {}), ...(s.ring ? {ring: true} : {}), ...(s.still ? {still: s.still / 30} : {}), in: (s.in ?? 3) / 30, out: (s.out ?? 6) / 30}))}));
