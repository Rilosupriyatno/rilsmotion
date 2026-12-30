// LAB sound: what a power is heard as. Read from the effect cues (lab/effect/cues.ts) and from the clips an act exports (`CLIPS`), so nobody times these by hand:
// the sound starts, peaks and ends on the frames the picture does, and an aura that is kept through walks and cuts is one sound, too.
// Pure data. The kinds are made in tools/sound.py (POWER) from the sound library; what they sound like and how to switch them off: README.md.
import type {Cue} from '../effect/cues';

/** loop kinds last from f0 to f1; the others are struck at f0. k = how strong (1 = as made), i = which one of a row (hand signs climb a little) */
export type PowerSound = {kind: PowerKind; f0: number; f1?: number; k?: number; i?: number; still?: number; in?: number; out?: number};
export const LOOPS = ['charge', 'gather', 'aura', 'beam', 'shimmer'] as const;
export const HITS = ['burst', 'shock', 'boom', 'hit', 'punch', 'seal', 'shot', 'swing', 'slash', 'dash', 'land', 'rush', 'circle', 'bolt', 'ice'] as const;
export type PowerKind = (typeof LOOPS)[number] | (typeof HITS)[number];
/** of two hits in the same moment only the stronger one is heard: a burst, its ring and its smoke are one event */
const RANK: Partial<Record<PowerKind, number>> = {burst: 6, boom: 5, hit: 4, shock: 3, punch: 2, shot: 1};

type Clipish = {f0: number; f1: number; impact?: number; marks?: Record<string, number>};
/** the sounds of a list of cues, in story frames */
export function powerSounds(cues: Cue[], clips: Clipish[] = []): PowerSound[] {
  const out: PowerSound[] = [], strong = (c: Cue) => c.kind === 'aura' && (c.power ?? 1) > 1, add = (s: PowerSound) => out.push(s); let sign = 0, last = -99;
  for (const c of [...cues].sort((a, b) => a.f0 - b.f0)) {
    if (c.sound === false) continue; const s = c.seed ?? 0;
    if (typeof c.sound === 'string') { if (c.sound === 'seal') { sign = c.f0 - last > 45 ? 0 : sign + 1; last = c.f0; } add({kind: c.sound as PowerKind, f0: c.f0, ...((LOOPS as readonly string[]).includes(c.sound) ? {f1: c.f1} : {}), i: c.sound === 'seal' ? sign : s}); continue; }
    switch (c.kind) {
      case 'charge': add({kind: 'charge', f0: c.f0, f1: c.f1, still: c.still ?? 8}); break;   // rises, holds its breath with the picture, and is gone at the release
      case 'aura': if (strong(c)) { add({kind: 'aura', f0: c.f0, f1: c.f1, k: Math.min(1.3, 0.7 + 0.2 * (c.power ?? 1)), in: c.attack ?? 5, out: c.release ?? 10}); add({kind: 'burst', f0: c.f0}); }
        else { const go = cues.find((d) => strong(d) && Math.abs(d.f0 - c.f1) < 4);   // a thin coat that grows into a thick one is the gathering
          if (go && !cues.some((d) => d.kind === 'charge' && d.f0 < c.f1 && d.f1 > c.f0)) add({kind: 'charge', f0: c.f0, f1: c.f1, still: 2}); else add({kind: 'gather', f0: c.f0, f1: c.f1, k: c.power ?? 1, in: c.attack ?? 5, out: c.release ?? 10}); } break;
      case 'shock': add(c.impact ? {kind: 'boom', f0: c.f0} : c.n ? {kind: 'hit', f0: c.f0} : {kind: 'shock', f0: c.f0, k: Math.min(1.2, (c.radius ?? 3.5) / 3.5)}); break;
      case 'sheet': if (c.sheet !== 'smoke') add({kind: 'shock', f0: c.f0, k: Math.min(1.2, (c.size ?? 2) / 2)}); break;
      case 'beam': if (c.tail === undefined) { add({kind: 'beam', f0: c.f0, f1: c.f1, in: c.attack ?? 3, out: c.release ?? 9}); add({kind: 'burst', f0: c.f0, k: 0.8}); } else add({kind: 'shot', f0: c.f0, i: s}); break;
      case 'slash': add({kind: c.to ? 'slash' : 'swing', f0: c.f0}); break;
      case 'ghost': add({kind: 'dash', f0: c.f0}); add({kind: 'land', f0: c.f0 + 4, k: 0.7}); break;
      case 'rush': if (!cues.some((d) => d.kind === 'ghost' && Math.abs(d.f0 - c.f0) < 4)) add({kind: 'rush', f0: c.f0}); break;
      case 'circle': add({kind: 'circle', f0: c.f0, k: (c.radius ?? 1) > 0.7 ? 1 : 0.7}); break;
      case 'bolt': add({kind: 'bolt', f0: c.f0, i: s}); break;
      case 'frost': add({kind: 'ice', f0: c.f0}); break;
      case 'flow': add({kind: 'shimmer', f0: c.f0, f1: c.f1, in: 8, out: 12}); break;
      default: break;   // light, dark, haze, scorch, cracks and stones make no sound of their own
    } }
  // bodies without light of their own (lab/motion): the blow, the blade, the landing
  for (const c of clips) { const M = Object.entries(c.marks ?? {}); for (const [n, f] of M) { if (/^hit\d*$/.test(n)) add({kind: 'punch', f0: f}); if (n === 'slash') add({kind: 'swing', f0: f}); } if (!M.length && c.impact) add({kind: 'land', f0: c.impact}); }
  out.sort((a, b) => a.f0 - b.f0 || (RANK[b.kind] ?? 0) - (RANK[a.kind] ?? 0));
  return out.filter((s, i) => { const r = RANK[s.kind]; return !out.some((o, j) => j !== i && (r && RANK[o.kind] ? Math.abs(o.f0 - s.f0) <= 5 && (RANK[o.kind]! > r || RANK[o.kind] === r && j < i) : o.kind === s.kind && o.f1 === undefined && Math.abs(o.f0 - s.f0) <= 2 && j < i)); });
}
/** the cues somebody would miss with the sound on: gate `effect` names them when the act plays nothing there */
export const audible = (cues: Cue[]) => cues.filter((c) => c.sound !== false && (['charge', 'beam', 'slash', 'ghost', 'bolt'].includes(c.kind) || c.kind === 'aura' && (c.power ?? 1) > 1 || c.kind === 'shock' && c.impact));
