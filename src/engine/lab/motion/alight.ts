// LAB motion: who is powered up, and from when to when. Somebody who burns does not stroll: gait(..., 'walk', ...) asks here and becomes a run or a flash step (clips.ts, README.md "Powered up").
// powerMove / sealMove with `keep` note it by themselves; an act that writes its own aura cue says alight(who, f0, f1) before it makes the gaits. Pure data, filled while the act's modules load.
import * as FORMAT from '@story/format';
import {same} from '../../chars/costume';

export type Alight = {who: string; f0: number; f1: number; color?: string; walk?: boolean};   // walk = he may walk all the same
const LIT: Alight[] = [], MEANT: Alight[] = [];
const note = (L: Alight[], a: Alight) => { if (!L.some((b) => b.who === a.who && b.f0 === a.f0 && b.f1 === a.f1)) L.push(a); };
export const alight = (who: string, f0: number, f1: number, o: {color?: string; walk?: boolean} = {}) => note(LIT, {who, f0, f1, ...o});
export const litAt = (who: string, f: number): Alight | undefined => LIT.find((a) => same(a.who, who) && f >= a.f0 && f < a.f1);
/** he walks on purpose (powered: false): the gate says nothing about it */
export const walksOnPurpose = (who: string, f0: number, f1: number) => note(MEANT, {who, f0, f1});
export const meantToWalk = (who: string, f: number) => MEANT.some((a) => same(a.who, who) && f >= a.f0 - 3 && f <= a.f1 + 3) || !!litAt(who, f)?.walk;
/** format.ts of the act: `export const POWERED_MOVE = 'fast'` (in the template, so every new act has it). Left out = a walk stays a walk: an act made before this keeps its picture */
export const fastWhenLit = (): boolean => (FORMAT as {POWERED_MOVE?: string}).POWERED_MOVE === 'fast';
