// Frame format of this video: '9x16' (Shorts, 1080x1920) or '16x9' (1920x1080). Camera, checkers and Root read it.
export const FORMAT: '9x16' | '16x9' = '9x16';
export const POWERED_MOVE = 'fast';   // powered up = he runs or flash-steps instead of walking (engine/lab/motion/README.md)
/** a beam stops at whoever or whatever it hits, and he is knocked back; `pierce: true` on the move = through on purpose (engine/lab/effect/README.md, "What a beam hits") */
export const BEAM_HITS = 'stop';
