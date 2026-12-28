// Gate LIVELOOK: shadows, background blur, motion blur. Every act must switch on the three in its set.tsx:
//   GROUND_AT   (contact shadows sit on the real surface); declare `GROUND_AT = () => 0` for a flat floor so the choice is explicit
//   DOF_MIN     (background soft in every shot, >= 15)
//   MOTION_BLUR (sub-frame blur on fast frames)
// Folders that start with '_' (probes, templates) are not checked.
import * as SET from '@story/set';

/** which act is checked; tsx consumes --tsconfig (not in argv) but exports it as TSX_TSCONFIG_PATH */
export const actId = (): string => ([process.argv.join(' '), process.env.TSX_TSCONFIG_PATH ?? ''].join(' ').match(/videos\/([^/ ]+)\/tsconfig/) ?? [])[1] ?? process.env.VIDEO ?? '';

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
