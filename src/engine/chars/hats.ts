// Sizes of the engine's built-in hats. Every hat kind needs an entry (a missing one makes the framing NaN -> black frame);
// the project's own hats come from cast HATS.
import {HATS} from '@cast/cast';
import type {BuiltinHat, HatSize} from './types';
const BUILTIN: Record<BuiltinHat, HatSize> = {
  fedora: {top: 0.34, w: 1.4, brim: {y: 0.58, R: 1.42}}, boater: {top: 0.3, w: 1.32, brim: {y: 0.58, R: 1.34}},
  cloche: {top: 0.33, w: 1.2, brim: {y: 0.32, R: 1.15}}, cap: {top: 0.29, w: 1.15, brim: {y: 0.36, R: 1.28}},
  laurel: {top: 0.27, w: 1.12}, helmet: {top: 0.5, w: 1.12}, diadem: {top: 0.3, w: 1.0}, crown: {top: 0.33, w: 1.05}, wingcap: {top: 0.32, w: 1.5},
  toque: {top: 0.58, w: 1.0}, feather: {top: 0.66, w: 1.2}, santa: {top: 0.5, w: 1.25},
};
export function hatSize(kind: string): HatSize {
  const h = (HATS as Record<string, HatSize>)[kind] ?? (BUILTIN as Record<string, HatSize>)[kind];
  if (!h) throw new Error(`hat '${kind}' has no size: add it to HATS in src/cast/cast.ts`);
  return h;
}
