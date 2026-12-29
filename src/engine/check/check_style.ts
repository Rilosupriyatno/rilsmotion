// STYLE LOCK. Once you like how your project looks and moves, lock it: the code and values that define the style are fingerprinted, and
// gates.ts fails STYLE when any locked region differs from the approved fingerprints in references/style_lock.json.
//   locked: src/style/style.ts, the hero's rows in src/cast/cast.ts, the skeleton (SK), the expression table, every part painter,
//           the base poses and every built-in act, the Character renderer, the look pipeline and the 2D layer
//   NOT locked: new cast, new acts, new kits / sets / props / painters (they add; they don't change what exists)
//   a project's own files (a kit, a finished act) can be locked too: list them in the lock as "files": [{"file": "../videos/<id>/set.tsx"}],
//           paths from src/engine; "lines": n locks only the first n lines. --approve keeps the list
// The project ships with an EMPTY lock (nothing is locked, the gate passes). Lock, or accept a change you approved:
//   npx tsx src/engine/check/check_style.ts --approve "<reason>"        (no argument = show what changed)
// Pixel check of the result: src/engine/tools/golden.py.
declare const require: any, process: any;
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ENGINE = path.resolve(__dirname, '..');
const LOCK = path.resolve(ENGINE, '../../references/style_lock.json');
const ACTS_AT_LOCK = ['idle', 'walk', 'pull', 'talk', 'push', 'point', 'cross', 'flex', 'shrug', 'slump', 'bounce', 'cheer', 'tired', 'tiredWalk', 'cling', 'wink', 'lookSide', 'think', 'present', 'proud', 'eureka', 'wave', 'dig', 'hang', 'monocle', 'conjure'];

/** text of a top-level block that starts at a line matching `start` and ends at the first line (after it) matching `end` */
function block(src: string, start: RegExp, end: RegExp = /^\S/): string | null {
  const L = src.split('\n'); const i = L.findIndex((l) => start.test(l)); if (i < 0) return null;
  let j = i + 1; while (j < L.length && !end.test(L[j])) j++;
  return L.slice(i, j).join('\n');
}
/** one act entry inside `const ACTS = {`: from "  name: (c) =>" to the next sibling entry or the end of the object */
function act(src: string, name: string): string | null {
  const L = src.split('\n'); const i = L.findIndex((l) => new RegExp(`^  ${name}: \\(c\\) =>`).test(l) || new RegExp(`^  ${name},`).test(l)); if (i < 0) return null;
  let j = i + 1; while (j < L.length && !/^  [a-zA-Z]+: \(c\) =>/.test(L[j]) && !/^};/.test(L[j])) j++;
  return L.slice(i, j).join('\n');
}
const line = (src: string, re: RegExp) => src.split('\n').find((l) => re.test(l)) ?? null;
const whole = (src: string) => src;

type Region = {file: string; name: string; get: (src: string) => string | null};
const PARTS = ['limbTex', 'handTex', 'footTex', 'bodyTex', 'headTex', 'eyesTex', 'browsTex', 'mouthTex', 'accTex', 'hatTex', 'basketTex', 'sweatTex'];
const HERO = (fs.readFileSync(path.join(ENGINE, '../cast/cast.ts'), 'utf8').match(/^export const HERO[^=]*= '([a-z0-9]+)'/m) ?? [])[1] ?? '';
export const REGIONS: Region[] = [
  {file: '../style/style.ts', name: 'whole file', get: whole},
  {file: '../cast/cast.ts', name: 'hero look', get: (s) => line(s, new RegExp(`^  ${HERO}: \\{skin`))},
  {file: '../cast/cast.ts', name: 'hero shape', get: (s) => line(s, new RegExp(`^  ${HERO}: +\\{w:`))},
  ...['chars/charparts.ts', 'chars_full/charparts.ts'].flatMap((file): Region[] => [
    {file, name: 'SK skeleton', get: (s) => block(s, /^export const SK = \{/, /^\};/)},
    {file, name: 'EXPR', get: (s) => block(s, /^export const EXPR/, /^\};/)},
    ...PARTS.map((p) => ({file, name: p, get: (s: string) => block(s, new RegExp(`^export function ${p}\\(`), /^(export )?(function|const) /)})),
  ]),
  ...['chars/rig.tsx', 'chars_full/rig.tsx'].flatMap((file): Region[] => [
    {file, name: 'base pose', get: (s) => { const a = line(s, /^const base = \(\): Pose =>/), b = line(s, /^  aL: \[0\.08/); return a === null || b === null ? null : a + '\n' + b; }},
    {file, name: 'armIK', get: (s) => block(s, /^const armIK = /, /^const HIP_HAND/)},
    {file, name: 'legSide', get: (s) => block(s, /^function legSide\(/, /^const legFront/)},
    {file, name: 'legFront', get: (s) => line(s, /^const legFront = /)},
    {file, name: 'idle', get: (s) => block(s, /^function idle\(/, /^function walk\(/)},
    {file, name: 'walk', get: (s) => block(s, /^function walk\(/, /^const ACTS/)},
    ...ACTS_AT_LOCK.map((a) => ({file, name: `act ${a}`, get: (s: string) => act(s, a)})),
    {file, name: 'Character', get: (s) => block(s, /^export const Character: /, /^};/)},
  ]),
  ...['look/look.ts', 'look/ink.ts', 'look/premium.ts', 'look/draw.ts', 'kits/layer2d/layer2d.tsx'].map((file) => ({file, name: 'whole file', get: whole})),
  {file: 'kits/layer2d/paint2d.ts', name: 'brush helpers', get: (s) => s.split('\n').slice(0, 40).join('\n')},
  ...((fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, 'utf8')).files ?? [] : []) as {file: string; lines?: number}[]).map(({file, lines}): Region =>
    ({file, name: 'project file', get: (s) => (lines ? s.split('\n').slice(0, lines).join('\n') : s)})),
];

const HOW = 'nothing is protected; hero rows in cast.ts are ONE line each, `  <HERO id>: {skin: ...` and `  <HERO id>: {w: ...`';
export function fingerprints(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const r of REGIONS) {
    const f = path.join(ENGINE, r.file), t = fs.existsSync(f) ? r.get(fs.readFileSync(f, 'utf8')) : null;
    out[`${r.file} :: ${r.name}`] = t === null ? 'MISSING' : crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);
  }
  return out;
}
export function styleIssues(): {kind: string; key: string; f: number; msg: string}[] {
  if (!fs.existsSync(LOCK)) return [];
  const ok = JSON.parse(fs.readFileSync(LOCK, 'utf8')).regions as Record<string, string> ?? {}, now = fingerprints();
  return Object.keys(ok).filter((k) => now[k] !== ok[k] || now[k] === 'MISSING').map((k) => ({kind: 'STYLE', key: 'style', f: 0, msg: now[k] === 'MISSING' ? `locked region not found: ${k} (${HOW})` : `locked style changed: ${k} (needs the user's OK, then --approve)`}));
}

if (require.main === module) {
  const i = process.argv.indexOf('--approve');
  if (i > 0) {
    const reason = process.argv[i + 1] ?? '';
    if (!reason) { console.error('give a reason: --approve "<what the user approved>"'); process.exit(1); }
    const lost = Object.entries(fingerprints()).filter(([, v]) => v === 'MISSING').map(([k]) => k);
    if (lost.length) { console.error(`not approved, region not found: ${lost.join(', ')} (${HOW})`); process.exit(1); }
    const prev = fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, 'utf8')) : {history: []};
    fs.writeFileSync(LOCK, JSON.stringify({approved: new Date().toISOString().slice(0, 10), reason, regions: fingerprints(), ...(prev.files ? {files: prev.files} : {}), history: [...(prev.history ?? []), {date: new Date().toISOString().slice(0, 10), reason}]}, null, 1));
    console.log(`style lock written: ${Object.keys(fingerprints()).length} regions`);
  } else {
    const bad = styleIssues(); bad.forEach((b) => console.log('FAIL STYLE', b.msg)); console.log(`STYLE: ${bad.length ? 'FAIL' : 'PASS'}  regions=${REGIONS.length}`); process.exit(bad.length ? 1 : 0);
  }
}
