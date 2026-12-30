// SCRIPT TEST: is the narration dense, and does the tension keep rising? (craft: skill/rilsmotion/references/script.md)
// 1. On the text, BEFORE the voice is recorded (times are estimated from words per second):
//      npx tsx src/engine/check/check_script.ts "<video>/script/<code>_marked.txt" [more acts ...] [--design <DESIGN.md>] [--lang id] [--wps 2.4] [--reveal <beat>] [--pause 1] [--mode NARRATOR|SCENE] [--twist <beat>] [--long] [--list]
//    A path with spaces works without the quotes too. Words per second: --wps, else measured on the voices this project has already recorded in that language
//    (src/videos/*/timeline.ts), else the table value of script_words.json. The silence before the reveal (--pause, or `pause` in PULSE, else 1 s) is added.
//    DESIGN.md is found by itself next to the script or one folder up. Exit 1 on a FAIL. --list prints every sentence with its second and tags.
// 2. In gates.ts on the recorded voice, as soft PACE warnings (check_story.ts). The act names its design in solids.ts: PACE = {design: '<path>/DESIGN.md'}.
// Read from DESIGN.md: the script test table (a table with a "Tag" column; first column = beat, NEW / TURN / COST / QUESTION / CHALLENGE in the order of the sentences),
//   a line "Duration: 75 s, because ..." when a Short is longer than 60 s, and PULSE = {reveal: '<beat>', pause: 0.8};
//   a line "After the reveal: 18 s, because ..." when a Short needs more than 15 s there.
//   FAIL  no question near the start (word 30); no script test table; half of the sentences without a tag; more than 15 s after the reveal of a Short without a reason
//         (before the voice only: later it warns)
//   warn  question after word 15; a sentence without a tag; a stretch with facts only (> 8 s, long videos > 25 s); a sentence that repeats an earlier one;
//         filler, vague praise, a rewind after the hook; a Short over 60 s without a reason; a sentence that opens with "he" / "she" / "ia" and could mean somebody else
// MODE. DESIGN.md says `Mode: NARRATOR` or `Mode: SCENE` (--mode wins; without either, a script of `NAME (intent): "text"` lines is a SCENE). SCENE has its own test, sceneTest():
//   FAIL  narrator over 2 sentences, dialogue under half of the lines, more than 2 words/s in all, no wordless beat of 4 s ([silent 5s]), a speaker nobody knows (NAMES in cast.ts), no question or challenge
//         in the first 15 s, reveal outside 60-88 %, no table / half of the lines without a tag, hook score under 10 of 14, script score under 7 of 10, more than 18 s after the reveal without a reason (15-18 s warns: the times are estimates)
//   warn  dialogue under 60 %, words/s outside 0.8-1.6, a line over 8 words, many over 6, nobody answers, a wordless beat over 10 s, reveal outside 75-88 %, no second twist within 10 s, the narrator says what the Picture
//         column shows, the hook gives the reveal away, no Want: line, filler and vague words of the narrator
// It counts; it cannot tell a dull turn from a good one. Tags are the writer's own claim. Word lists: script_words.json, yours in src/cast/script_words.json.
import {existsSync, readdirSync, readFileSync} from 'fs';
import {dirname, resolve} from 'path';
import {NAMES} from '../../cast/cast';

export type Said = {w: string; s: number; e: number; beat: string};
/** act: one act of a long video: it need not open with the question */
export type ScriptOpts = {short: boolean; design?: string; lang?: string; reveal?: string; act?: boolean; twist?: string};
/** SCENE mode: one spoken line. who = the name as written, lower case; undefined = the narrator */
export type Line = {who?: string; intent: string; text: string; words: string[]; beat: string; s: number; e: number};
/** SCENE mode: a silence that was written down ([silent 5s]) */
export type Quiet = {beat: string; s: number; e: number};
export type Mode = 'NARRATOR' | 'SCENE';
export type ScriptIssue = {hard: boolean; beat: string; t: number; msg: string};
type Lists = {wps?: number; filler?: string[]; vague?: string[]; rewind?: string[]; turn?: string[]; stop?: string[]; pronoun?: string[]; join?: string[]};
type Sentence = {text: string; words: string[]; i: number; t: number; e: number; beat: string; tags?: string[]; again?: string};

const TAG = /\b(NEW|TURN|COST|QUESTION|CHALLENGE)\b/g, KEYS = ['filler', 'vague', 'rewind', 'turn', 'stop', 'pronoun', 'join'] as const;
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
  const isQ = (s: Sentence) => s.text.includes('?') || !!s.tags?.some((x) => x === 'QUESTION' || x === 'CHALLENGE'), q = S.find(isQ), at = q ? q.i + 1 : Infinity;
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

// ---------------------------------------------------------------- SCENE mode
/** seconds between two lines when the script says nothing (tools/episode.py parse_scene and scene.py use the same) */
export const LINE_GAP = 0.5;
/** a planned silence from this length on is a wordless beat */
const WORDLESS = [4, 10], SILENT = /^\[(?:silent|silence|quiet|pause|diam|hening|jeda)\s+(\d+(?:[.,]\d+)?)\s*s?\]$/i, NARRATORS = new Set(['narrator', 'narator']), ROLES = ['lead', 'partner', 'child'];
type Item = {beat: string; quiet: number} | {beat: string; who?: string; named: boolean; intent: string; text: string};

/** the marked script of a SCENE, line by line: `[beat] NAME (intent): "text"`, `[silent 5s]`. A line without a name belongs to the narrator. Same reading in Python: tools/episode.py parse_scene */
export function parseScene(text: string): Item[] {
  const out: Item[] = []; let beat = 'start';
  for (const l of text.split('\n')) { let who: string | undefined, named = false, intent = '';
    for (const part of l.split(/(\[[^\]]*\])/).map((x) => x.trim()).filter(Boolean)) {
      const q = part.match(SILENT), b = part.match(/^\[(\w+)\]$/);
      if (q) { out.push({beat, quiet: Number(q[1].replace(',', '.'))}); continue; }
      if (b) { beat = b[1]; continue; }
      const m = part.match(/^(\p{L}[^:()"“]*?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/u), name = m && m[1] === m[1].toUpperCase();
      if (name) { named = true; intent = (m[2] ?? '').trim(); who = NARRATORS.has(m[1].toLowerCase()) ? undefined : m[1].toLowerCase(); }
      const said = (name ? m[3] : part).trim().replace(/^["“”]+|["“”]+$/g, '').trim();
      if (/[\p{L}\p{N}]/u.test(said)) out.push({beat, who, named, intent, text: said}); } }
  return out;
}
export function modeOf(design?: string, text?: string): Mode {
  const m = design?.match(/^[\s>*#`-]*mode[`*]*\s*:[\s`*]*(narrator|narator|scene)\b/im); if (m) return m[1].toUpperCase() === 'SCENE' ? 'SCENE' : 'NARRATOR';
  return text && parseScene(text).some((x) => 'named' in x && x.named) ? 'SCENE' : 'NARRATOR';
}
/** estimated times: `wps` words per second inside a line, LINE_GAP between two, the written silences in place of the gap, and at least `pause` seconds before the reveal */
export function timeScene(items: Item[], wps: number, reveal?: string, pause = 0): {lines: Line[]; quiet: Quiet[]} {
  const lines: Line[] = [], quiet: Quiet[] = []; let t = 0, held = 0, before = '';
  items.forEach((x) => {
    if ('quiet' in x) { quiet.push({beat: x.beat, s: t, e: t + x.quiet}); t += x.quiet; held += x.quiet; before = x.beat; return; }
    if (lines.length && !held) t += LINE_GAP;
    if (lines.length && x.beat === reveal && before !== reveal) t += Math.max(0, pause - (held || LINE_GAP));
    const words = x.text.split(/\s+/); lines.push({who: x.who, intent: x.intent, text: x.text, words: words.map(norm), beat: x.beat, s: t, e: t + words.length / wps}); t += words.length / wps; held = 0; before = x.beat; });
  return {lines, quiet};
}
/** DESIGN.md: beat -> what is seen in it (the Picture column of a table) */
function pictures(design: string): Map<string, string> {
  const out = new Map<string, string>(); let col = -1;
  for (const l of design.split('\n')) { if (!l.trim().startsWith('|')) { col = -1; continue; }
    const c = l.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim());
    if (col < 0) { col = c.findIndex((x) => /^(picture|gambar|action|aksi)$/i.test(x)); if (col < 0) col = -2; continue; }
    if (col > 0 && c[col]) for (const b of c[0].replace(/[`*[\]]/g, '').split(/\s*[,/]\s*/)) out.set(b, `${out.get(b) ?? ''} ${c[col]}`); }
  return out;
}

export function sceneTest(lines: Line[], quiet: Quiet[], o: ScriptOpts & {recorded?: boolean}): {issues: ScriptIssue[]; sentences: Sentence[]; lang?: string; share: number; wps: number} {
  const issues: ScriptIssue[] = [], say = (beat: string, t: number, msg: string, hard = false) => issues.push({hard, beat, t, msg});
  const S: Sentence[] = lines.map((l, i) => ({text: `${l.who?.toUpperCase() ?? 'NARRATOR'}: ${l.text}`, words: l.words, i, t: l.s, e: l.e, beat: l.beat}));
  if (!lines.length) return {issues, sentences: S, share: 0, wps: 0};
  const lang = o.lang ?? langOf(lines.flatMap((l) => l.words)), L = lists()[lang ?? ''] ?? {}, stop = new Set(L.stop), quote = (l: Line) => `'${l.text.length > 60 ? l.text.slice(0, 57) + '...' : l.text}'`;
  const keys = (words: string[]) => [...new Set(words.map(norm).filter((w) => w.length > 2 && !stop.has(w)).map(stem))], end = lines[lines.length - 1].e, design = o.design ?? '', first = lines[0];
  const talk = lines.filter((l) => l.who), told = lines.filter((l) => !l.who), parts = (l: Line) => l.text.split(/[.!?…]+["”']?(?:\s+|$)/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;
  const nSaid = told.reduce((n, l) => n + parts(l), 0), share = talk.length / (talk.length + nSaid), words = lines.reduce((n, l) => n + l.words.length, 0), wps = words / end;

  // who talks
  const known = new Set([...(NAMES ?? []).flatMap(([n, who]) => [n.toLowerCase(), String(who).toLowerCase()]), ...ROLES]), odd = [...new Set(talk.map((l) => l.who!))].filter((w) => !known.has(w));
  for (const w of odd) { const l = talk.find((x) => x.who === w)!; say(l.beat, l.s, `nobody in the cast is called ${w.toUpperCase()}: a name of NAMES in src/cast/cast.ts (${(NAMES ?? []).map(([n]) => n).join(', ') || 'still empty'}), or NARRATOR`, true); }
  if (nSaid > 2 && !o.act) say(told[0].beat, told[0].s, `the narrator says ${nSaid} sentences (SCENE: 2 at most): let the characters say it, or the picture`, true);
  if (share < 0.6) say('all', 0, `${Math.round(share * 100)} % of the lines are dialogue (SCENE: at least 60 %)${share < 0.5 ? ': this is a report, not a scene' : ''}`, share < 0.5);
  if (talk.length && new Set(talk.map((l) => l.who)).size < 2) say('all', 0, 'only one character talks: who answers?');
  else if (talk.length > 3) { const answers = talk.filter((l, i) => i && talk[i - 1].who !== l.who).length / (talk.length - 1); if (answers < 0.5) say('all', 0, `only ${Math.round(answers * 100)} % of the lines follow a line of somebody else: they talk past each other (reply rule)`); }

  // words
  if (wps > 1.6 || wps < 0.8) say('all', 0, `${wps.toFixed(2)} words/s in all (SCENE: 0.8-1.6): ${wps > 1.6 ? 'cut lines, or give the picture more room' : 'long silences: is something new to see in each of them?'}`, wps > 2);
  for (const l of talk) if (l.words.length > 8) say(l.beat, l.s, `${l.words.length} words in ${quote(l)}: a speech (2-6 words)`);
  const wordy = talk.filter((l) => l.words.length > 6); if (wordy.length > talk.length / 4) say('all', 0, `${wordy.length} of ${talk.length} lines of dialogue have more than 6 words`, wordy.length > talk.length / 2);
  for (const l of told) for (const [list, name] of [[L.filler, 'filler'], [L.vague, 'vague'], [L.rewind, 'restarts the story:']] as const) for (const p of list ?? []) if (` ${l.words.join(' ')} `.includes(` ${p} `)) say(l.beat, l.s, `${name} "${p}" in ${quote(l)}`);

  // the picture's turn
  const beats = quiet.filter((q) => q.e - q.s >= WORDLESS[0] - 0.05);
  if (!beats.length && !o.act) say('all', 0, 'no wordless beat: at the biggest action nobody talks for 4-10 s. Mark it [silent 5s]', true);
  for (const q of beats) if (q.e - q.s > WORDLESS[1] + 0.05) say(q.beat, q.s, `${(q.e - q.s).toFixed(1)} s without a word (4-10): it needs several new things to see, or a shorter silence`);
  const pics = pictures(design);
  for (const l of told) { const seen = new Set(keys((pics.get(l.beat) ?? '').split(/\s+/))), both = keys(l.words).filter((w) => seen.has(w)); if (both.length >= 2 || both.length && both.length === keys(l.words).length) say(l.beat, l.s, `the narrator says what the picture shows (${both.join(', ')}): cut ${quote(l)}, or let it say what cannot be seen`); }

  // tags, the opening question, stretches without a turn
  const tagged = o.design !== undefined && tag(S, design);
  if (o.design !== undefined && !tagged) say('all', 0, 'DESIGN.md has no script test table (columns: beat, picture, line, Tag) with NEW / TURN / COST / QUESTION / CHALLENGE for each line', true);
  if (tagged) { const bare = S.filter((s) => !s.tags); if (bare.length > S.length / 2) say('all', 0, `${bare.length} of ${S.length} lines have no tag`, true);
    else for (const s of bare) say(s.beat, s.t, `no tag for '${s.text}': what does it answer, turn or raise? Tag it or cut it`); }
  const asks = (s: Sentence) => s.text.includes('?') || !!s.tags?.some((x) => x === 'QUESTION' || x === 'CHALLENGE'), q = S.find(asks);
  if (!o.act && (!q || q.t > 12)) say(q?.beat ?? first.beat, q?.t ?? 0, `${q ? `the first question or challenge comes at ${q.t.toFixed(0)} s` : 'no question and no challenge'} (SCENE: by about second 12)`, (!q || q.t > 15) && o.design !== undefined);
  if (tagged) { const max = o.short ? 8 : 25, H = S.filter((s, i) => !i || s.text.includes('?') || !!s.tags?.some((x) => x !== 'NEW'));
    H.forEach((s, i) => { const t1 = H[i + 1]?.t ?? end, gap = t1 - s.t - quiet.reduce((n, w) => n + Math.max(0, Math.min(w.e, t1) - Math.max(w.s, s.t)), 0); if (gap > max) say(s.beat, s.t, `${gap.toFixed(0)} s of talk after '${s.text}' without a new question, challenge, turn or cost (max ${max})`); }); }

  // the end: two layers
  const at = (beat?: string) => beat === undefined ? undefined : [...lines, ...quiet].filter((x) => x.beat === beat).map((x) => x.s).sort((a, b) => a - b)[0], tr = at(o.reveal), tw = at(o.twist);
  const has = (re: RegExp, n: number) => design.split('\n').some((l) => re.test(l) && l.split(/\s+/).length >= n);
  if (o.reveal && tr === undefined && !o.act) say('all', 0, `PULSE names the reveal '${o.reveal}', but the script has no such beat`, true);
  if (tr !== undefined && !o.act) {
    const k = tr / end; if (k < 0.75 || k > 0.88) say(o.reveal!, tr, `the main twist starts at ${Math.round(k * 100)} % (SCENE: 75-88 %; the PULSE gate stops outside 60-88 %)`, k < 0.6 || k > 0.88);
    if (tw === undefined) say(o.reveal!, tr, `no second twist by the picture: name its beat in DESIGN.md, PULSE = {reveal: '${o.reveal}', twist: '<beat>'}`); else if (tw <= tr || tw - tr > 10) say(o.twist!, tw, `the picture's twist starts ${(tw - tr).toFixed(1)} s after the main one (0-10 s after it)`);
    if (o.short && end - tr > 15) { const why = has(/^[\s>*|#-]*(after the reveal|setelah reveal)\b/i, 9); say(o.reveal!, tr, `${(end - tr).toFixed(1)} s from the reveal to the last word (max 15)${why ? '' : '. Cut it, or write "After the reveal: ' + (end - tr).toFixed(0) + ' s, because ..." in DESIGN.md'}`, !why && end - tr > 18); }   // the times are an estimate before the voice: a line is up to a third faster or slower than the average, so 15-18 s only warns
  }
  // the hook must not tell the end
  const secret = new Set(keys([...(design.match(/^[\s>*#`-]*(?:reveal words|kata reveal)[`*]*\s*:(.*)$/im)?.[1] ?? '').split(/[\s,/]+/), ...(tr === undefined ? [] : lines.filter((l) => l.beat === o.reveal).flatMap((l) => l.words))]));
  if (o.reveal !== first.beat) for (const l of lines.filter((x) => x.beat === first.beat)) { const told = keys(l.words).filter((w) => secret.has(w)); if (told.length) say(l.beat, l.s, `the hook gives the reveal away (${told.join(', ')}) in ${quote(l)}`); }

  if (o.short && end > 60 && !has(/^[\s>*|#-]*(duration|durasi)\b/i, 8)) say('all', 0, `${end.toFixed(0)} s: a Short is 35-60 s. Cut a rung, or write "Duration: ${end.toFixed(0)} s, because ..." in DESIGN.md`);
  if (o.design !== undefined && !o.recorded) {
    if (!has(/^[\s>*#`-]*(want|mau|keinginan)[`*]*\s*:/i, 4)) say('all', 0, 'DESIGN.md has no line "Want: ... Pride: ...": what the lead wants, and which rank or name he can lose, clear before second 5');
    for (const [re, name, of, min] of [[/hook score[`*]*\s*:\D*(\d+)\s*\/\s*14/i, 'Hook', 14, 10], [/script score[`*]*\s*:\D*(\d+)\s*\/\s*10/i, 'Script', 10, 7]] as const) { const m = design.match(re);
      if (!m) say('all', 0, `DESIGN.md has no line "${name} score: n/${of}" (script.md, section 7)`); else if (Number(m[1]) < min) say('all', 0, `${name} score ${m[1]}/${of}: under ${min} it is written again`, true); }
  }
  return {issues: issues.sort((a, b) => a.t - b.t), sentences: S, lang, share, wps};
}

/** the marked script text with estimated times: `wps` words per second, pauses included, and `pause` seconds of silence before the reveal */
export function fromText(text: string, wps: number, reveal?: string, pause = 0): Said[] {
  let beat = 'start', n = 0, add = 0; const out: Said[] = [];
  for (const t of text.split(/\s+/).filter(Boolean)) { const m = t.match(/^\[(\w+)\]$/); if (m) { beat = m[1]; if (n && beat === reveal) add = pause; } else { out.push({w: t, s: n / wps + add, e: (n + 1) / wps + add, beat}); n++; } }
  return out;
}
/** words per second of the narrators this project has recorded in this language (all pauses included; SCENE acts have silences of their own and don't count; acts without a voice, like the demo, do not count): the median */
export function measuredWps(lang: string | undefined, root = resolve(__dirname, '../../videos')): {wps: number; acts: string[]} | undefined {
  const got: {id: string; wps: number}[] = []; if (!lang || !existsSync(root)) return undefined;
  for (const id of readdirSync(root)) { const f = resolve(root, id, 'timeline.ts'), set = resolve(root, id, 'set.tsx'); if (id.startsWith('_') || !existsSync(f) || !existsSync(set) || !/AUDIO[^=]*=\s*\{\s*voice:\s*['"`]/.test(readFileSync(set, 'utf8'))) continue;
    try { const W = JSON.parse(readFileSync(f, 'utf8').match(/export const WORDS_REAL[^=]*= (.*?);\n/)![1]) as [string, number, number][]; if (W.length < 40 || langOf(W.map((w) => w[0])) !== lang || /export const SPEAK\b/.test(readFileSync(f, 'utf8'))) continue; got.push({id, wps: W.length / W[W.length - 1][2]}); } catch { /* a timeline written by hand */ } }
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
export const twistIn = (design: string) => design.match(/PULSE[^}]*twist['"]?\s*:\s*['"](\w+)['"]/)?.[1];
export const revealIn = (design: string) => design.match(/reveal['"]?\s*:\s*['"](\w+)['"]/)?.[1];

function main(raw: string[]) {
  const args = joined(raw);
  const files: string[] = [], opt: Record<string, string> = {}, flags = ['long', 'list'], values = ['design', 'lang', 'wps', 'reveal', 'pause', 'mode', 'twist'], stop = (m: string): never => { console.error(m); process.exit(2); };
  for (let i = 0; i < args.length; i++) { const k = args[i].replace(/^--/, '');
    if (!args[i].startsWith('--')) files.push(args[i]); else if (flags.includes(k)) opt[k] = '1'; else if (values.includes(k) && args[i + 1]) opt[k] = args[++i]; else stop(`unknown or incomplete option ${args[i]}`); }
  if (!files.length) stop('usage: check_script.ts <script_marked.txt> [more acts ...] [--design DESIGN.md] [--lang id] [--wps 2.4] [--reveal <beat>] [--pause 1] [--mode NARRATOR|SCENE] [--twist <beat>] [--long] [--list]');
  for (const f of [...files, ...(opt.design ? [opt.design] : [])]) if (!existsSync(f)) stop(`not found: ${f} (from ${process.cwd()})`);
  if (opt.wps && !(Number(opt.wps) > 0)) stop('--wps needs a number above 0');
  if (opt.mode && !/^(narrator|scene)$/i.test(opt.mode)) stop('--mode is NARRATOR or SCENE');
  const here = dirname(resolve(files[0])), found = opt.design ?? [here, dirname(here)].map((d) => resolve(d, 'DESIGN.md')).find((f) => existsSync(f));
  const text = files.map((f) => readFileSync(f, 'utf8')).join('\n'), design = found && readFileSync(found, 'utf8');
  if ((opt.mode?.toUpperCase() ?? modeOf(design || undefined, text)) === 'SCENE') return scene(text, design || undefined, opt);
  const plain = text.split(/\s+/).filter((t) => t && !/^\[\w+\]$/.test(t));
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
/** the test of a SCENE script, before the voice */
function scene(text: string, design: string | undefined, opt: Record<string, string>) {
  const items = parseScene(text), said = items.flatMap((x) => 'text' in x ? x.text.split(/\s+/) : []); if (!said.length) { console.error('the script is empty'); process.exit(2); }
  const lang = opt.lang ?? langOf(said), wps = Number(opt.wps) || lists()[lang ?? '']?.wps || 2.7, reveal = opt.reveal ?? (design && revealIn(design)), twist = opt.twist ?? (design && twistIn(design));
  const {lines, quiet} = timeScene(items, wps, reveal, reveal ? Number(opt.pause ?? (design && pauseIn(design)) ?? 1) : 0), short = !opt.long && said.length <= 600;
  const r = sceneTest(lines, quiet, {short, design, lang, reveal, twist}), hard = r.issues.filter((x) => x.hard).length;
  if (opt.list) for (const x of [...lines.map((l, i) => ({t: l.s, beat: l.beat, tag: r.sentences[i].tags?.[0] ?? '-', text: `${l.who?.toUpperCase() ?? 'NARRATOR'}${l.intent ? ` (${l.intent})` : ''}: ${l.text}`})), ...quiet.map((q) => ({t: q.s, beat: q.beat, tag: '', text: `... ${(q.e - q.s).toFixed(1)} s without words`}))].sort((a, b) => a.t - b.t))
    console.log(`${x.t.toFixed(1).padStart(6)} s  ${x.beat.padEnd(10)} ${x.tag.padEnd(9)} ${x.text}`);
  for (const x of r.issues) console.log(`${x.hard ? 'FAIL' : 'warn'}  ${x.t.toFixed(0).padStart(4)} s  ${x.beat.padEnd(10)} ${x.msg}`);
  if (!design) console.log('NOT CHECKED: tags, want, scores, what the picture shows (no DESIGN.md next to the script; --design <file>)');
  else if (!pictures(design).size) console.log('NOT CHECKED: whether the narrator repeats the picture (no Picture column in the script test table)');
  if (!reveal) console.log("NOT CHECKED: where the twist comes (no PULSE = {reveal: '<beat>', twist: '<beat>'} in DESIGN.md; --reveal <beat> --twist <beat>)");
  const secs = lines[lines.length - 1].e;
  console.log(`\nSCRIPT TEST: ${hard ? 'FAIL' : 'PASS'}  hard=${hard}  warnings=${r.issues.length - hard}  SCENE ${short ? 'Short' : 'long'}, ${lines.length} lines, ${Math.round(r.share * 100)} % dialogue, ${said.length} words, about ${secs.toFixed(0)} s, ${r.wps.toFixed(2)} words/s in all (${wps} inside a line${opt.wps ? ', given' : ''}), ${quiet.filter((q) => q.e - q.s >= WORDLESS[0] - 0.05).length} wordless beat(s)`);
  process.exit(hard ? 1 : 0);
}
if (/check_script(\.ts)?$/.test(process.argv[1] ?? '')) main(process.argv.slice(2));
