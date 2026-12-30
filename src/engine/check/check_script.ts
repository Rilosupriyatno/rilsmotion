// SCRIPT TEST: is the narration dense, and does the tension keep rising? (craft: skill/rilsmotion/references/script.md)
// 1. On the text, BEFORE the voice is recorded (times are estimated from words per second):
//      npx tsx src/engine/check/check_script.ts <video>/script/<code>_marked.txt [more acts ...] [--design <DESIGN.md>] [--lang id] [--wps 2.4] [--reveal <beat>] [--long] [--list]
//    DESIGN.md is found by itself next to the script or one folder up. Exit 1 on a FAIL. --list prints every sentence with its second and tags.
// 2. In gates.ts on the recorded voice, as soft PACE warnings (check_story.ts). The act names its design in solids.ts: PACE = {design: '<path>/DESIGN.md'}.
// Read from DESIGN.md: the script test table (a table with a "Tag" column; first column = beat, NEW / TURN / COST / QUESTION in the order of the sentences),
//   a line "Duration: 75 s, because ..." when a Short is longer than 60 s, and PULSE = {reveal: '<beat>'}.
//   FAIL  no question near the start (word 30); no script test table; half of the sentences without a tag
//   warn  question after word 15; a sentence without a tag; a stretch with facts only (> 8 s, long videos > 25 s); a sentence that repeats an earlier one;
//         filler, vague praise, a rewind after the hook; a Short over 60 s without a reason; more than 15 s after the reveal of a Short
// It counts; it cannot tell a dull turn from a good one. Tags are the writer's own claim. Word lists: script_words.json, yours in src/cast/script_words.json.
import {existsSync, readFileSync} from 'fs';
import {dirname, resolve} from 'path';

export type Said = {w: string; s: number; e: number; beat: string};
/** act: one act of a long video: it need not open with the question */
export type ScriptOpts = {short: boolean; design?: string; lang?: string; reveal?: string; act?: boolean};
export type ScriptIssue = {hard: boolean; beat: string; t: number; msg: string};
type Lists = {wps?: number; filler?: string[]; vague?: string[]; rewind?: string[]; turn?: string[]; stop?: string[]};
type Sentence = {text: string; words: string[]; i: number; t: number; e: number; beat: string; tags?: string[]; again?: string};

const TAG = /\b(NEW|TURN|COST|QUESTION)\b/g, KEYS = ['filler', 'vague', 'rewind', 'turn', 'stop'] as const;
const norm = (w: string) => w.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}'-]/gu, '').replace(/^['-]+|['-]+$/g, '');
const stem = (w: string) => w.replace(/'s$/, '').replace(/(.{3,})(nya|lah|kah)$/, '$1');

function lists(): Record<string, Lists> {
  const read = (f: string) => existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) as Record<string, Lists> : {};
  const out: Record<string, Lists> = {};
  for (const src of [read(resolve(__dirname, 'script_words.json')), read(resolve(__dirname, '../../cast/script_words.json'))])
    for (const [lang, l] of Object.entries(src)) { if (typeof l !== 'object') continue;
      const o = out[lang] ??= {}; if (l.wps) o.wps = l.wps;
      for (const k of KEYS) o[k] = [...(o[k] ?? []), ...(l[k] ?? [])]; }
  return out;
}
/** the language whose small words fill the text; undefined = none of the listed ones */
export function langOf(words: string[]): string | undefined {
  const n = Object.entries(lists()).map(([lang, l]) => [lang, words.filter((w) => l.stop!.includes(norm(w))).length / Math.max(1, words.length)] as const).sort((a, b) => b[1] - a[1])[0];
  return n && n[1] >= 0.1 ? n[0] : undefined;
}

/** a sentence ends at . ! ? unless the next word starts small ("...!" shouts Tomo); a short "said Tomo." after a quote belongs to the quote */
function sentences(W: Said[]): Sentence[] {
  const out: Sentence[] = []; let a = 0;
  for (let i = 0; i < W.length; i++) {
    if (i < W.length - 1 && W[i + 1].beat === W[i].beat && !(/[.!?…]["”'’)]*$/.test(W[i].w) && !/^\p{Ll}/u.test(W[i + 1].w))) continue;
    const part = W.slice(a, i + 1), prev = out[out.length - 1];
    if (prev && prev.beat === part[0].beat && part.length <= 3 && /[.!?]["”]$/.test(prev.text) && !/^["“]/.test(part[0].w)) { prev.text += ' ' + part.map((x) => x.w).join(' '); prev.words.push(...part.map((x) => norm(x.w))); prev.e = part[part.length - 1].e; }
    else out.push({text: part.map((x) => x.w).join(' '), words: part.map((x) => norm(x.w)), i: a, t: part[0].s, e: part[part.length - 1].e, beat: part[0].beat});
    a = i + 1;
  }
  return out;
}

/** puts the tags of the design's script test table on the sentences; false = there is no such table */
function tag(S: Sentence[], design: string): boolean {
  const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()), tags = new Map<string, string[]>();
  let col = -1;
  for (const l of design.split('\n')) {
    if (!l.trim().startsWith('|')) { col = -1; continue; }
    const c = cells(l);
    if (col < 0) { col = c.findIndex((x) => /^tags?$/i.test(x)); if (col < 0) col = -2; continue; }
    if (col === -2) continue;
    const beats = c[0].replace(/[`*[\]]/g, '').split(/\s*[,/]\s*/).filter((b) => S.some((s) => s.beat === b)), found = c[col]?.match(TAG) ?? [];
    beats.forEach((b, k) => { const n = k === beats.length - 1 ? found.length : S.filter((s) => s.beat === b).length; tags.set(b, [...(tags.get(b) ?? []), ...found.splice(0, n)]); });
  }
  for (const [b, l] of tags) S.filter((s) => s.beat === b).forEach((s, k) => { if (l[k]) s.tags = [l[k]]; });
  return tags.size > 0;
}

export function scriptTest(W: Said[], o: ScriptOpts): {issues: ScriptIssue[]; sentences: Sentence[]; lang?: string} {
  const issues: ScriptIssue[] = [], S = sentences(W); if (!S.length) return {issues, sentences: S};
  const say = (beat: string, t: number, msg: string, hard = false) => issues.push({hard, beat, t, msg});
  const lang = o.lang ?? langOf(W.map((x) => x.w)), L = lists()[lang ?? ''] ?? {}, short = (t: string) => t.length > 60 ? t.slice(0, 57) + '...' : t, quote = (s: Sentence) => `'${short(s.text.replace(/["“”]/g, ''))}'`;
  const phrase = (s: Sentence, list: string[] = []) => list.filter((p) => ` ${s.words.join(' ')} `.includes(` ${p} `)), first = S[0], last = S[S.length - 1], end = last.e;
  const tagged = o.design !== undefined && tag(S, o.design);

  // tags
  if (o.design !== undefined && !tagged) say('all', 0, 'DESIGN.md has no script test table (columns: beat, sentence, Tag) with NEW / TURN / COST / QUESTION for each sentence', true);
  if (tagged) {
    const bare = S.filter((s) => !s.tags); if (bare.length > S.length / 2) say('all', 0, `${bare.length} of ${S.length} sentences have no tag`, true);
    else for (const b of new Set(bare.map((s) => s.beat))) { const all = S.filter((s) => s.beat === b), n = all.filter((s) => s.tags).length;
      say(b, all[0].t, `${all.length} sentences, ${n} tag${n === 1 ? '' : 's'}: which one adds nothing? Tag it or cut it`); }
  }

  // the open question
  const isQ = (s: Sentence) => s.text.includes('?') || !!s.tags?.includes('QUESTION'), q = S.find(isQ), at = q ? q.i + 1 : Infinity;
  if (o.act) { /* the hook is in another act */ } else if (at > 30) say(first.beat, 0, `no question in the first 30 words${q ? ` (the first starts at word ${at})` : ''}: the viewer has no reason to stay`, true);
  else if (at > 15) say(q!.beat, q!.t, `the open question starts at word ${at} (by about word 15)`);

  // repeated information: (nearly) all key words were in one earlier sentence, or each of them somewhere before
  const stop = new Set(L.stop), keys = S.map((s) => [...new Set(s.words.filter((w) => w.length > 2 && !stop.has(w)).map(stem))]), seen = new Set<string>();
  S.forEach((s, k) => {
    if (k && s !== last && lang && keys[k].length && !s.text.includes('?')) {
      const from = S.slice(0, k).find((_, j) => keys[k].filter((w) => keys[j].includes(w)).length / keys[k].length >= 0.75);
      if (from || keys[k].every((w) => seen.has(w))) { s.again = from ? quote(from) : 'earlier sentences'; say(s.beat, s.t, `${quote(s)} repeats ${s.again}: cut it, or let the picture say it`); }
    }
    for (const w of keys[k]) seen.add(w);
  });

  // facts only: seconds between two sentences that ask, turn or raise the cost. A repeated sentence does not count, whatever its tag says
  const max = o.short ? 8 : 25, hook = (s: Sentence) => s === first || !s.again && (isQ(s) || (tagged ? !!s.tags?.some((x) => x !== 'NEW') : phrase(s, L.turn).length > 0));
  if (tagged || lang) { const H = S.filter(hook); H.forEach((s, k) => { const t1 = H[k + 1]?.t ?? end, gap = t1 - s.t;
    if (gap > max) say(s.beat, s.t, `${gap.toFixed(0)} s after ${quote(s)} without a new question, turn or cost (max ${max}; until ${t1.toFixed(0)} s)`); }); }

  // words
  for (const s of S) {
    for (const p of phrase(s, L.filler)) say(s.beat, s.t, `filler "${p}" in ${quote(s)}`);
    for (const p of phrase(s, L.vague)) say(s.beat, s.t, `vague "${p}" in ${quote(s)}: give the fact, number or action instead`);
    if (!o.act && s.t < (o.short ? 15 : 40) && s !== first) for (const p of phrase(s, L.rewind)) say(s.beat, s.t, `"${p}" restarts the story after the hook: stay in the scene of the hook`);
  }

  // length
  if (o.short) {
    const why = (o.design ?? '').split('\n').some((l) => /^[\s>*|#-]*(duration|durasi)\b/i.test(l) && l.split(/\s+/).length >= 8);
    if (end > 60 && !why) say('all', 0, `${end.toFixed(0)} s of narration: a Short is 35-60 s. Cut beats, or write "Duration: ${end.toFixed(0)} s, because ..." in DESIGN.md: what each beat after 60 s earns`);
    const r = S.find((s) => s.beat === o.reveal); if (r && end - r.t > 15) say(r.beat, r.t, `${(end - r.t).toFixed(0)} s from the reveal to the last word (max 15): once the question is answered, viewers leave`);
  }
  return {issues: issues.sort((a, b) => a.t - b.t), sentences: S, lang};
}

/** the marked script text with estimated times: `wps` words per second, pauses included */
export function fromText(text: string, wps: number): Said[] {
  let beat = 'start', n = 0; const out: Said[] = [];
  for (const t of text.split(/\s+/).filter(Boolean)) { const m = t.match(/^\[(\w+)\]$/); if (m) beat = m[1]; else { out.push({w: t, s: n / wps, e: (n + 1) / wps, beat}); n++; } }
  return out;
}
export const revealIn = (design: string) => design.match(/reveal['"]?\s*:\s*['"](\w+)['"]/)?.[1];

function main(args: string[]) {
  const files: string[] = [], opt: Record<string, string> = {}, flags = ['long', 'list'], values = ['design', 'lang', 'wps', 'reveal'], stop = (m: string): never => { console.error(m); process.exit(2); };
  for (let i = 0; i < args.length; i++) { const k = args[i].replace(/^--/, '');
    if (!args[i].startsWith('--')) files.push(args[i]); else if (flags.includes(k)) opt[k] = '1'; else if (values.includes(k) && args[i + 1]) opt[k] = args[++i]; else stop(`unknown or incomplete option ${args[i]}`); }
  if (!files.length) stop('usage: check_script.ts <script_marked.txt> [more acts ...] [--design DESIGN.md] [--lang id] [--wps 2.4] [--reveal <beat>] [--long] [--list]');
  for (const f of [...files, ...(opt.design ? [opt.design] : [])]) if (!existsSync(f)) stop(`not found: ${f}`);
  if (opt.wps && !(Number(opt.wps) > 0)) stop('--wps needs a number above 0');
  const here = dirname(resolve(files[0])), found = opt.design ?? [here, dirname(here)].map((d) => resolve(d, 'DESIGN.md')).find((f) => existsSync(f));
  const text = files.map((f) => readFileSync(f, 'utf8')).join('\n'), design = found && readFileSync(found, 'utf8'), plain = text.split(/\s+/).filter((t) => t && !/^\[\w+\]$/.test(t));
  const lang = opt.lang ?? langOf(plain), wps = Number(opt.wps) || lists()[lang ?? '']?.wps || 2.7, short = !opt.long && plain.length <= 600, reveal = opt.reveal ?? (design && revealIn(design));
  if (!plain.length) stop('the script is empty');
  const r = scriptTest(fromText(text, wps), {short, design, lang, reveal}), hard = r.issues.filter((x) => x.hard).length;
  if (opt.list) for (const s of r.sentences) console.log(`${s.t.toFixed(1).padStart(6)} s  ${s.beat.padEnd(10)} ${(s.tags?.[0] ?? '-').padEnd(9)} ${s.text}`);
  for (const x of r.issues) console.log(`${x.hard ? 'FAIL' : 'warn'}  ${x.t.toFixed(0).padStart(4)} s  ${x.beat.padEnd(10)} ${x.msg}`);
  if (!design) console.log('NOT CHECKED: tags, the reason for the duration (no DESIGN.md next to the script; --design <file>)');
  if (!reveal) console.log("NOT CHECKED: seconds after the reveal (no PULSE = {reveal: '<beat>'} in DESIGN.md; --reveal <beat>)");
  if (!lists()[lang ?? '']) console.log('NOT CHECKED: filler, repeats (no word list for this language: add one in src/cast/script_words.json, or --lang)');
  console.log(`\nSCRIPT TEST: ${hard ? 'FAIL' : 'PASS'}  hard=${hard}  warnings=${r.issues.length - hard}  ${short ? 'Short' : 'long'}, ${r.sentences.length} sentences, ${plain.length} words, about ${(plain.length / wps).toFixed(0)} s at ${wps} words/s`);
  process.exit(hard ? 1 : 0);
}
if (/check_script(\.ts)?$/.test(process.argv[1] ?? '')) main(process.argv.slice(2));
