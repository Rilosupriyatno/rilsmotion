type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [];
export const LOGIC_SOLIDS: Box[] = [];
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
export const KEY_PROPS: {name: string; shot?: string; min?: number}[] = [];
// props and surfaces this act draws itself, so that the gates check them too (gates.md, "Your own props"; types: engine/check/own.ts):
//   export const OWN_PROPS: OwnProps = (st, f) => [{name: 'plate', p: [0, 0.77, 4.5], h: [-0.02, 0.03]}];
//   export const OWN_SUPPORTS: OwnSupports = () => [{kind: 'top', x: [-0.6, 0.6], z: [4.2, 4.8], y: 0.75}];
// a solid that is only there for a while (a door until it opens):  export const SOLIDS = [...during({to: S('intro') + 40}, [1.2, 1.3, 0, 2, 4, 6, 'door'])];   (engine/check/solid.ts; gates.md)
// in a real video name the shot that answers the hook (gate PULSE):  export const PULSE = {reveal: '<shot>'};
// and its design, so the PACE warnings can read the script test table:  export const PACE = {design: '<path from the project root>/DESIGN.md'};
