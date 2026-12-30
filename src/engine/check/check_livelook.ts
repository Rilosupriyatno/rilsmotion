// Gate LIVELOOK: shadows, background blur, motion blur. Every act must switch on the three in its set.tsx:
//   GROUND_AT   (contact shadows sit on the real surface); declare `GROUND_AT = () => 0` for a flat floor so the choice is explicit
//   DOF_MIN     (background soft in every shot, >= 15)
//   MOTION_BLUR (sub-frame blur on fast frames)
// Folders that start with '_' (probes, templates) are not checked.
import * as SET from '@story/set';
import {LOOKS} from '@cast/cast';

/** which act is checked; tsx consumes --tsconfig (not in argv) but exports it as TSX_TSCONFIG_PATH */
export const actId = (): string => ([process.argv.join(' '), process.env.TSX_TSCONFIG_PATH ?? ''].join(' ').match(/videos\/([^/ ]+)\/tsconfig/) ?? [])[1] ?? process.env.VIDEO ?? '';

/** warning cast: rows of the cast whose id the full look cannot read. It finds a face by its texture key, 'head:<id>:front' (chars_full/rig.tsx faceDims), and there an id is lower case letters and digits:
 *  anybody else is drawn without the light on his face, and nothing says so. Older projects have such ids; COSTUMES refuse them (chars/costume.ts) */
export function castIdIssues(): {kind: string; key: string; f: number; msg: string}[] {
  const bad = Object.keys(LOOKS).filter((id) => /[^a-z0-9]/.test(id));
  return bad.length ? [{kind: 'cast', key: 'cast', f: 0, msg: `no face light in the full look for ${bad.map((id) => `'${id}'`).join(', ')}: an id is lower case letters and digits only. Rename the row in cast.ts and wherever the id is used (${bad.map((id) => id.toLowerCase().replace(/[^a-z0-9]/g, '')).join(', ')})`}] : [];
}

export function liveLookIssues(): {kind: string; key: string; f: number; msg: string}[] {
  const id = actId();
  if (!id) return [{kind: 'LIVELOOK', key: 'set', f: 0, msg: 'cannot tell which act is checked (run with --tsconfig src/videos/<id>/tsconfig.json)'}];
  if (id.startsWith('_')) return [];
  const S = SET as {GROUND_AT?: unknown; DOF_MIN?: number; MOTION_BLUR?: unknown};
  const out: {kind: string; key: string; f: number; msg: string}[] = [];
  if (typeof S.GROUND_AT !== 'function') out.push({kind: 'LIVELOOK', key: 'set', f: 0, msg: 'no GROUND_AT in set.tsx: contact shadows must sit on the real surface'});
  if (!(typeof S.DOF_MIN === 'number' && S.DOF_MIN >= 15)) out.push({kind: 'LIVELOOK', key: 'set', f: 0, msg: 'DOF_MIN missing or < 15 in set.tsx: the background must be soft in every shot'});
  if (!S.MOTION_BLUR) out.push({kind: 'LIVELOOK', key: 'set', f: 0, msg: 'no MOTION_BLUR in set.tsx: fast moves stutter without it'});
  return out;
}
