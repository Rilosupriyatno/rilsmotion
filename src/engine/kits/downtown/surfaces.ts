// What the downtown kit tells the gates (kits/registry.ts). The street is drawn by <Town/>, which has no props: the stage says `downtown: true`.
// The card table and its chairs come from the stage's `things`. The walls people must not walk through are townSolids() (townData.ts), for LOGIC_SOLIDS.
// Not described: the newspaper, tickets, placards and coins of `things` (they fly at the lens or are in a hand).
import {registerKit, type Support} from '../registry';
import {BINS, MAILBOX, NEAR_Z, UNITS} from './townData';
import type {Things} from './street';

const top = (x: number, z: number, w: number, d: number, y: number): Support => ({kind: 'top', x: [x - w / 2, x + w / 2], z: [z - d / 2, z + d / 2], y});
/** where the four chairs stand round the card table */
const ROUND: [number, number][] = [[0, 0.75], [0.75, 0], [0, -0.75], [-0.75, 0]];
const cardTable = (t: Things['table']): Support[] => { if (!t) return []; const k = t.k ?? 1, [x, y, z] = t.p;
  return [top(x, z, 0.9 * k, 0.9 * k, y + (0.76 + (t.lift ?? 0)) * k), ...(t.chairs ?? [0, 1, 2, 3]).map((i): Support => { const [cx, cz] = ROUND[i], s = 0.21 * k; return {kind: 'seat', x: [x + cx * k - s, x + cx * k + s], z: [z + cz * k - s, z + cz * k + s], y: y + 0.47 * k}; })]; };
registerKit<unknown>({
  id: 'downtown', key: 'downtown',
  supports: (_, st) => [
    ...UNITS.filter((u) => u.side === 1 && !u.interior).map((u): Support => ({kind: 'wall', x: [u.x0, u.x1], z: [NEAR_Z, NEAR_Z + 0.2], y: 0, y1: 4.6})),
    ...BINS.map((b) => top(b[0], b[2], 0.5, 0.5, 0.845)), top(MAILBOX[0], MAILBOX[2], 0.3, 0.44, 1.35),
    ...cardTable((st.things as Things | undefined)?.table)],
});
