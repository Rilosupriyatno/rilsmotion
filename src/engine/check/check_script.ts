// SCRIPT TEST: is the narration dense, and does the tension keep rising? (craft: skill/rilsmotion/references/script.md)
// 1. On the text, BEFORE the voice is recorded (times are estimated from words per second):
//      npx tsx src/engine/check/check_script.ts "<video>/script/<code>_marked.txt" [more acts ...] [--design <DESIGN.md>] [--lang id] [--wps 2.4] [--reveal <beat>] [--pause 1] [--long] [--list]
//    A path with spaces works without the quotes too. Words per second: --wps, else measured on the voices this project has already recorded in that language
//    (src/videos/*/timeline.ts), else the table value of script_words.json. The silence before the reveal (--pause, or `pause` in PULSE, else 1 s) is added.
//    DESIGN.md is found by itself next to the script or one folder up. Exit 1 on a FAIL. --list prints every sentence with its second and tags.
// 2. In gates.ts on the recorded voice, as soft PACE warnings (check_story.ts). The act names its design in solids.ts: PACE = {design: '<path>/DESIGN.md'}.
// Read from DESIGN.md: the script test table (a table with a "Tag" column; first column = beat, NEW / TURN / COST / QUESTION in the order of the sentences),
//   a line "Duration: 75 s, because ..." when a Short is longer than 60 s, and PULSE = {reveal: '<beat>', pause: 0.8};
//   a line "After the reveal: 18 s, because ..." when a Short needs more than 15 s there.
//   FAIL  no question near the start (word 30); no script test table; half of the sentences without a tag; more than 15 s after the reveal of a Short without a reason
//         (before the voice only: later it warns)
//   warn  question after word 15; a sentence without a tag; a stretch with facts only (> 8 s, long videos > 25 s); a sentence that repeats an earlier one;
//         filler, vague praise, a rewind after the hook; a Short over 60 s without a reason; a sentence that opens with "he" / "she" / "ia" and could mean somebody else
// It counts; it cannot tell a dull turn from a good one. Tags are the writer's own claim. Word lists: script_words.json, yours in src/cast/script_words.json.
import {existsSync, readdirSync, readFileSync} from 'fs';
import {dirname, resolve} from 'path';
import {NAMES} from '../../cast/cast';

export type Said = {w: string; s: number; e: number; beat: string};
/** act: one act of a long video: it need not open with the question */
export type ScriptOpts = {short: boolean; design?: string; lang?: string; reveal?: string; act?: boolean};
export type ScriptIssue = {hard: boolean; beat: string; t: number; msg: string};
type Lists = {wps?: number; filler?: string[]; vague?: string[]; rewind?: string[]; turn?: string[]; stop?: string[]; pronoun?: string[]; join?: string[]};
type Sentence = {text: string; words: string[]; i: number; t: number; e: number; beat: string; tags?: string[]; again?: string};

const TAG = /\b(NEW|TURN|COST|QUESTION)\b/g, KEYS = ['filler', 'vague', 'rewind', 'turn', 'stop', 'pronoun', 'join'] as const;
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

/** who each sentence names, in order, and at which word. The longest name wins ("Tomo's sister" is not Tomo) */
function named(s: Sentence): {who: string; at: number}[] {
  const out: {who: string; at: number}[] = [], names = (NAMES ?? []).map(([n, who]) => ({n: n.toLowerCase().split(' '), who: who as string}));
  for (let i = 0; i < s.words.length; i++) { const m = names.filter((x) => x.n.every((w, j) => (s.words[i + j] ?? '').replace(/'s$/, '') === w)).sort((a, b) => b.n.length - a.n.length)[0]; if (m) { out.push({who: m.who, at: i}); i += m.n.length - 1; } }
  return out;
}
/** a sentence that opens with a pronoun points at the last person named. That goes wrong when the sentence before it names two people, or names somebody new at its
 *  end while the story was about another one. Somebody new who opens his sentence ("Tomo reads it twice. But he ...") is its subject: that reads well */
function pronouns(S: Sentence[], L: Lists, say: (beat: string, t: number, msg: string) => void, quote: (s: Sentence) => string) {
  const P = new Set(L.pronoun), J = new Set(L.join); let about: string | undefined; if (!P.size) return;
  S.forEach((s, k) => {
    const n = named(s); let i = 0; while (i < 3 && J.has(s.words[i])) i++;
    if (k && P.has(s.words[i])) { const b = named(S[k - 1]), who = [...new Set(b.map((x) => x.who))], w = s.text.split(/\s+/)[i].replace(/[^\p{L}'-]/gu, '');
      if (who.length > 1) say(s.beat, s.t, `"${w}" in ${quote(s)}: the sentence before names ${who.join(' and ')}. Say the name`);
      else if (who.length && about && who[0] !== about && b[0].at > 2) say(s.beat, s.t, `"${w}" in ${quote(s)}: the sentence before ends on ${who[0]}, but the story was about ${about}. Say the name`);
      if (who.length === 1) about = who[0]; }
    else if (n.length && (n[0].at <= 2 || !about)) about = n[0].who;   // a name later in the sentence does not take the story over
  });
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

  pronouns(S, L, say, quote);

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
    const r = S.find((s) => s.beat === o.reveal); if (r && end - r.t > 15) { const ok = (o.design ?? '').split('\n').some((l) => /^[\s>*|#-]*(after the reveal|setelah reveal)\b/i.test(l) && l.split(/\s+/).length >= 9);
      say(r.beat, r.t, `${(end - r.t).toFixed(1)} s from the reveal to the last word (max 15): once the question is answered, viewers leave${ok ? '' : '. Cut it, or write "After the reveal: ' + (end - r.t).toFixed(0) + ' s, because ..." in DESIGN.md'}`, !ok); }
  }
  return {issues: issues.sort((a, b) => a.t - b.t), sentences: S, lang};
}

/** the marked script text with estimated times: `wps` words per second, pauses included, and `pause` seconds of silence before the reveal */
export function fromText(text: string, wps: number, reveal?: string, pause = 0): Said[] {
  let beat = 'start', n = 0, add = 0; const out: Said[] = [];
  for (const t of text.split(/\s+/).filter(Boolean)) { const m = t.match(/^\[(\w+)\]$/); if (m) { beat = m[1]; if (n && beat === reveal) add = pause; } else { out.push({w: t, s: n / wps + add, e: (n + 1) / wps + add, beat}); n++; } }
  return out;
}
/** words per second of the voices this project has recorded in this language (all pauses included; acts without a voice, like the demo, do not count): the median */
export function measuredWps(lang: string | undefined, root = resolve(__dirname, '../../videos')): {wps: number; acts: string[]} | undefined {
  const got: {id: string; wps: number}[] = []; if (!lang || !existsSync(root)) return undefined;
  for (const id of readdirSync(root)) { const f = resolve(root, id, 'timeline.ts'), set = resolve(root, id, 'set.tsx'); if (id.startsWith('_') || !existsSync(f) || !existsSync(set) || !/AUDIO[^=]*=\s*\{\s*voice:\s*['"`]/.test(readFileSync(set, 'utf8'))) continue;
    try { const W = JSON.parse(readFileSync(f, 'utf8').match(/export const WORDS_REAL[^=]*= (.*?);\n/)![1]) as [string, number, number][]; if (W.length < 40 || langOf(W.map((w) => w[0])) !== lang) continue; got.push({id, wps: W.length / W[W.length - 1][2]}); } catch { /* a timeline written by hand */ } }
  got.sort((a, b) => a.wps - b.wps); return got.length ? {wps: Math.round(got[Math.floor((got.length - 1) / 2)].wps * 100) / 100, acts: got.map((g) => g.id)} : undefined;
}
/** a path with spaces that came in without quotes: words that name no file are joined until they do */
function joined(args: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) { let n = 1; if (!args[i].startsWith('--') && !existsSync(args[i])) { let p = args[i]; for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) { p += ' ' + args[j]; if (existsSync(p)) { n = j - i + 1; break; } } }
    out.push(args.slice(i, i + n).join(' ')); i += n - 1; }
  return out;
}
export const pauseIn = (design: string) => { const m = design.match(/PULSE[^}]*pause['"]?\s*:\s*([\d.]+)/); return m ? Number(m[1]) : undefined; };
export const revealIn = (design: string) => design.match(/reveal['"]?\s*:\s*['"](\w+)['"]/)?.[1];

function main(raw: string[]) {
  const args = joined(raw);
  const files: string[] = [], opt: Record<string, string> = {}, flags = ['long', 'list'], values = ['design', 'lang', 'wps', 'reveal', 'pause'], stop = (m: string): never => { console.error(m); process.exit(2); };
  for (let i = 0; i < args.length; i++) { const k = args[i].replace(/^--/, '');
    if (!args[i].startsWith('--')) files.push(args[i]); else if (flags.includes(k)) opt[k] = '1'; else if (values.includes(k) && args[i + 1]) opt[k] = args[++i]; else stop(`unknown or incomplete option ${args[i]}`); }
  if (!files.length) stop('usage: check_script.ts <script_marked.txt> [more acts ...] [--design DESIGN.md] [--lang id] [--wps 2.4] [--reveal <beat>] [--pause 1] [--long] [--list]');
  for (const f of [...files, ...(opt.design ? [opt.design] : [])]) if (!existsSync(f)) stop(`not found: ${f} (from ${process.cwd()})`);
  if (opt.wps && !(Number(opt.wps) > 0)) stop('--wps needs a number above 0');
  const here = dirname(resolve(files[0])), found = opt.design ?? [here, dirname(here)].map((d) => resolve(d, 'DESIGN.md')).find((f) => existsSync(f));
  const text = files.map((f) => readFileSync(f, 'utf8')).join('\n'), design = found && readFileSync(found, 'utf8'), plain = text.split(/\s+/).filter((t) => t && !/^\[\w+\]$/.test(t));
  const lang = opt.lang ?? langOf(plain), own = opt.wps ? undefined : measuredWps(lang), wps = Number(opt.wps) || own?.wps || lists()[lang ?? '']?.wps || 2.7, short = !opt.long && plain.length <= 600, reveal = opt.reveal ?? (design && revealIn(design));
  if (!plain.length) stop('the script is empty');
  const pause = reveal ? Number(opt.pause ?? (design && pauseIn(design)) ?? 1) : 0, W = fromText(text, wps, reveal, pause), secs = W[W.length - 1].e;
  const r = scriptTest(W, {short, design, lang, reveal}), hard = r.issues.filter((x) => x.hard).length;
  if (opt.list) for (const s of r.sentences) console.log(`${s.t.toFixed(1).padStart(6)} s  ${s.beat.padEnd(10)} ${(s.tags?.[0] ?? '-').padEnd(9)} ${s.text}`);
  for (const x of r.issues) console.log(`${x.hard ? 'FAIL' : 'warn'}  ${x.t.toFixed(0).padStart(4)} s  ${x.beat.padEnd(10)} ${x.msg}`);
  if (!design) console.log('NOT CHECKED: tags, the reason for the duration (no DESIGN.md next to the script; --design <file>)');
  if (!reveal) console.log("NOT CHECKED: seconds after the reveal (no PULSE = {reveal: '<beat>'} in DESIGN.md; --reveal <beat>)");
  if (!lists()[lang ?? '']) console.log('NOT CHECKED: filler, repeats (no word list for this language: add one in src/cast/script_words.json, or --lang)');
  console.log(`\nSCRIPT TEST: ${hard ? 'FAIL' : 'PASS'}  hard=${hard}  warnings=${r.issues.length - hard}  ${short ? 'Short' : 'long'}, ${r.sentences.length} sentences, ${plain.length} words, about ${secs.toFixed(0)} s at ${wps} words/s${pause ? ` + ${pause} s before the reveal` : ''} (${opt.wps ? 'given' : own ? `measured on ${own.acts.join(', ')}` : `a table value: no voice in this language has been recorded in this project yet, so it may well be ${(secs * 1.1).toFixed(0)} s. Leave that room, or give --wps`})`);
  process.exit(hard ? 1 : 0);
}
if (/check_script(\.ts)?$/.test(process.argv[1] ?? '')) main(process.argv.slice(2));
