// LAB02 look: rendering techniques on top of the locked look. ON by default (config in src/style/style.ts); an act may export its own
// LOOK_LAB from its set.tsx. With `LOOK_LAB = false` (or --props='{"looklab":false}') nothing in this folder touches the scene, a shader or a pass.
// Props: {"looklab": false} off | {"looklab": "bump+rim"} only these | {"looklab": {"rim": {"k": 0.6}}} override values (tuning).
import {getInputProps} from 'remotion';

type V3 = [number, number, number];
export type LookLabConf = {
  /** 1 colour / grime variation, painted in object space so it sticks to moving things. 0..1 */
  noise?: number;
  /** 2 relief from the same noise plus the material's own texture (bricks, planks, tiles). 0..1 */
  bump?: number;
  /** 3 roughness map: broken soft sun sheen, matte in the grooves. 0..1 */
  rough?: number;
  /** 4 small-radius contact AO on top of the wide AO of premium.ts (to weaken that one: `AO` in set.tsx, README.md) */
  ao?: {strength?: number; radius?: number; gain?: number};
  /** 5 sun: tighter, texel-snapped shadow map; people cast real shadows. gain / fill = sun and sky multipliers */
  sun?: {extent?: number; radius?: number; gain?: number; fill?: number; people?: boolean};
  /** 6 light through thin things. cloth = every double-sided textured toon (tarps, awnings); hex = authored colours (leaves) */
  sss?: {cloth?: number; hex?: Record<string, number>};
  /** 7 flat mirrors on the plane y. p = x,z centre, s = width,depth; puddle = irregular outline, slab = rounded rectangle */
  mirror?: {y?: number; res?: number; items: {p: [number, number]; s: [number, number]; k?: number; slab?: boolean; shots?: string[]}[]};
  /** 8 rim: k = fresnel on 3D things, people = sun-side edge light on the drawn cast, width in metres (just wider than the black outline) */
  rim?: {k?: number; power?: number; people?: number; width?: number; color?: string};
  /** 9 distance fog: 1 - exp(-((d - start) / scale) ^ power), capped at max; colour = the sky's horizon unless given */
  fog?: {start?: number; scale?: number; power?: number; max?: number; color?: string};
  /** 10 emitters go above display white and only they bloom. hex = unlit, untextured colours (bulbs, lit windows); at = glowing spots on toon things */
  emissive?: {gain?: number; hex?: string[]; at?: {p: V3; r: number; color: string; k: number}[]; threshold?: number; bloom?: number};
  /** 11 ACES filmic instead of neutral. hue 0 = keep every hue .. 1 = true ACES colour drift; white = input that maps to paper white; sat = extra vibrance */
  aces?: {exposure?: number; hue?: number; white?: number; sat?: number};
};
export const TECHNIQUES = ['noise', 'bump', 'rough', 'ao', 'sun', 'sss', 'mirror', 'rim', 'fog', 'emissive', 'aces'] as const;

export function resolveLookLab(conf?: LookLabConf): LookLabConf | undefined {
  if (!conf || typeof window === 'undefined') return undefined;
  const p = (getInputProps() as {looklab?: boolean | string | Record<string, unknown>}).looklab;
  if (p === false) return undefined;
  if (typeof p === 'string') {
    const on = p.split('+'), bad = on.filter((k) => !(TECHNIQUES as readonly string[]).includes(k));
    if (bad.length) throw new Error(`looklab: unknown technique ${bad.join(', ')} (known: ${TECHNIQUES.join(', ')})`);
    return Object.fromEntries(Object.entries(conf).filter(([k]) => on.includes(k))) as LookLabConf;
  }
  if (p && typeof p === 'object') {
    const o: Record<string, unknown> = {...conf};
    for (const [k, v] of Object.entries(p)) { if (v === false) delete o[k]; else o[k] = v && typeof v === 'object' && !Array.isArray(v) ? {...(o[k] as object), ...v} : v; }
    return o as LookLabConf;
  }
  return conf;
}
