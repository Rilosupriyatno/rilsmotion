import {LEAD} from '../../engine/core/showcase';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
/** the spell float of the casting beat */
export const FLIGHT: {who: string; shots: string[]; why: string}[] = [{who: LEAD, shots: ['cast'], why: 'a casting float: the chant lifts the caster a hand above the ground'}];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
