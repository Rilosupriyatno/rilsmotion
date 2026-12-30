// ENGINE lexicon for the story gates (check_story.ts): what the narration SAYS -> what must be SEEN. English + Indonesian.
// Grow it with every video: when a review finds "the narrator said X but the picture didn't show it", add X to your project's cast.ts:
//   export const VERBS = [{say: 'juggles', acts: ['conjure']}];   export const NOUNS = [{say: 'anvil', what: 'the anvil', need: (st: any) => !!st.anvil}];
// Both are optional and are added to the rows below; this file belongs to the engine and is replaced by an engine update.
//   NAMES  narration names -> cast ids (who a verb belongs to): they live with the cast, src/cast/cast.ts
//   VERBS  a phrase (lowercase, words joined by spaces; '*' = any ending) -> acts that count as doing it (ACTION gate)
//   NOUNS  a phrase -> a predicate over the stage that must hold while it is said (SCRIPT gate)
import * as CAST from '@cast/cast';
import type {Who} from '@cast/cast';
export const NAMES: [string, Who][] = CAST.NAMES;

/** acts (rig ActName) that satisfy a narrated action; expr: an expression that also counts (e.g. sleeping = closed eyes) */
export const VERBS: {say: string; acts: string[]; expr?: string[]; tool?: string}[] = [
  // English
  {say: 'digs', acts: ['dig'], tool: 'shovel'}, {say: 'points', acts: ['point']}, {say: 'waves', acts: ['wave']},
  {say: 'walks', acts: ['walk', 'tiredWalk']}, {say: 'runs', acts: ['walk']}, {say: 'sneaks', acts: ['walk']},
  {say: 'shrugs', acts: ['shrug']}, {say: 'thinks', acts: ['think']}, {say: 'reads', acts: ['think', 'lookSide', 'present']},
  {say: 'looks', acts: ['lookSide', 'think', 'idle', 'slump']}, {say: 'sleeps', acts: ['tired', 'slump'], expr: ['closed', 'tired']},
  {say: 'folds * arms', acts: ['cross']}, {say: 'laughs', acts: ['cheer', 'bounce'], expr: ['grin', 'happy']}, {say: 'cheers', acts: ['cheer', 'bounce']},
  // Indonesian
  {say: 'menggali', acts: ['dig'], tool: 'shovel'}, {say: 'menunjuk', acts: ['point']}, {say: 'melambai', acts: ['wave']},
  {say: 'berjalan', acts: ['walk', 'tiredWalk']}, {say: 'melenggang', acts: ['walk', 'wave']}, {say: 'kabur', acts: ['walk']},
  {say: 'menyusun', acts: ['conjure', 'push']}, {say: 'memasang', acts: ['conjure', 'present', 'push', 'point']},
  {say: 'mencium', acts: ['present', 'eureka', 'think'], expr: ['surprised', 'shock']}, {say: 'tidur', acts: ['tired', 'slump'], expr: ['closed', 'tired']},
  {say: 'menatap', acts: ['lookSide', 'think', 'idle', 'slump']}, {say: 'menyelidiki', acts: ['walk', 'think', 'lookSide']},
  {say: 'memeriksa', acts: ['think', 'lookSide', 'point', 'walk']}, {say: 'melipat tangan*', acts: ['cross']}, {say: 'tertawa', acts: ['cheer', 'bounce'], expr: ['grin', 'happy']},
  ...((CAST as any).VERBS ?? []),
];

/** a stage predicate: given the stage (any act's Stage shape), is the named thing on screen? */
export type Pred = (st: any) => boolean;
const kota = (st: any) => st.kota ?? {};
const cats: Pred = (st) => (kota(st).cats?.length ?? 0) > 0, letter: Pred = (st) => !!kota(st).letter, shovel: Pred = (st) => st.people?.some((p: any) => p.tool === 'shovel');
const rain: Pred = (st) => (kota(st).rain ?? 0) > 0.02, motor: Pred = (st) => !!kota(st).motor, balloon: Pred = (st) => !!kota(st).balloon;
/** where a noun is (world points): SCRIPT then wants one of them in the camera's view, not just staged */
type At = (st: any) => number[][];
const up = (p: number[], y: number) => [p[0], p[1] + y, p[2]];
const AT: Record<'cats' | 'letter' | 'shovel' | 'motor' | 'balloon' | 'cars', At> = {
  cats: (st) => (kota(st).cats ?? []).map((c: any) => up(c.p, 0.15)), letter: (st) => (kota(st).letter ? [kota(st).letter.p] : []),
  shovel: (st) => (st.people ?? []).filter((p: any) => p.tool === 'shovel').map((p: any) => up(p.p, 0.6)), motor: (st) => (kota(st).motor ? [up(kota(st).motor.p, 0.5)] : []),
  balloon: (st) => (kota(st).balloon ? [up(kota(st).balloon.p, 3.2), kota(st).balloon.p] : []), cars: (st) => (st.cars ?? []).map((c: any) => up(c.p, 0.8)),
};
/** kit: only checked in stories that use that kit; at: see AT (none = only staged is checked) */
export const NOUNS: {say: string; need: Pred; what: string; at?: At; kit?: 'kota'}[] = [
  // English
  {say: 'cat', kit: 'kota', what: 'a cat', need: cats, at: AT.cats}, {say: 'cats', kit: 'kota', what: 'cats', need: cats, at: AT.cats}, {say: 'letter', kit: 'kota', what: 'the letter', need: letter, at: AT.letter},
  {say: 'shovel', kit: 'kota', what: 'a shovel in a hand', need: shovel, at: AT.shovel}, {say: 'motorbike', kit: 'kota', what: 'the motorbike', need: motor, at: AT.motor},
  {say: 'balloon', kit: 'kota', what: 'the balloon', need: balloon, at: AT.balloon}, {say: 'rain', kit: 'kota', what: 'rain', need: rain},
  // Indonesian
  {say: 'kucing', kit: 'kota', what: 'a cat', need: cats, at: AT.cats}, {say: 'surat', kit: 'kota', what: 'the letter', need: letter, at: AT.letter},
  {say: 'sekop', kit: 'kota', what: 'a shovel in a hand', need: shovel, at: AT.shovel}, {say: 'motor', kit: 'kota', what: 'the motorbike', need: motor, at: AT.motor},
  {say: 'balon', kit: 'kota', what: 'the balloon', need: balloon, at: AT.balloon}, {say: 'hujan', kit: 'kota', what: 'rain', need: rain},
  {say: 'mobil', kit: 'kota', what: 'a car', need: (st) => (st.cars?.length ?? 0) > 0, at: AT.cars}, {say: 'kereta', kit: 'kota', what: 'the train', need: (st) => ['kereta', 'stasiun'].includes(kota(st).scene)},
  {say: 'stasiun', kit: 'kota', what: 'the station', need: (st) => kota(st).scene === 'stasiun'}, {say: 'pasar', kit: 'kota', what: 'the market', need: (st) => kota(st).scene === 'pasar'},
  {say: 'kulkas*', kit: 'kota', what: 'the fridge', need: (st) => !!kota(st).rumah?.kulkas}, {say: 'genangan', kit: 'kota', what: 'a puddle', need: (st) => (kota(st).rumah?.genangan ?? []).some((g: any) => g.r > 0.05)},
  ...((CAST as any).NOUNS ?? []),
];

/** words for people nobody named: while they are said, extras (or somebody of the cast besides the one it is about) must be in the picture. `loose`: also used for nobody
 *  in particular ('people say'), only a warning. Your own: `export const PEOPLE = [{say: 'para tamu'}]` in cast.ts */
export const PEOPLE: {say: string; loose?: boolean}[] = [
  ...['crowd', 'townspeople', 'townsfolk', 'villagers', 'onlookers', 'bystanders', 'passers-by', 'spectators', 'audience', 'witnesses', 'neighbors', 'neighbours', 'shoppers', 'vendors'].map((say) => ({say})),
  ...['warga', 'penonton', 'kerumunan', 'penduduk', 'pejalan kaki', 'orang-orang', 'para pedagang', 'para tetangga', 'para pembeli', 'saksi mata'].map((say) => ({say})),
  ...['people', 'everyone', 'everybody', 'semua orang', 'orang banyak'].map((say) => ({say, loose: true})), ...((CAST as any).PEOPLE ?? []),
];
/** what is said of them in the same sentence -> how they must feel (extra.mood) or act. Your own rows: DOES in cast.ts */
export const DOES: {say: string[]; moods: string[]; acts?: string[]}[] = [
  {say: ['berlarian', 'berlari*', 'lari', 'kabur', 'melarikan diri', 'bubar', 'flee*', 'run', 'runs', 'ran', 'running', 'scatter*'], moods: ['flee']},
  {say: ['bersorak*', 'sorak*', 'bertepuk tangan', 'cheer*', 'applaud*', 'clap*', 'celebrate*', 'merayakan'], moods: ['cheer'], acts: ['cheer', 'bounce', 'wave']},
  {say: ['ketakutan', 'takut', 'panik', 'berteriak', 'menjerit', 'afraid', 'scared', 'terrified', 'panic*', 'scream*'], moods: ['afraid', 'flee']},
  {say: ['terpana', 'tercengang', 'takjub', 'melongo', 'kagum', 'gasp*', 'amazed', 'stunned', 'awe'], moods: ['awe']},
  {say: ['menonton', 'menatap', 'menyaksikan', 'penasaran', 'berkumpul', 'watch*', 'stare*', 'gather*', 'curious'], moods: ['curious', 'awe', 'tense'], acts: ['lookSide', 'think']},
  {say: ['tegang', 'cemas', 'khawatir', 'menahan napas', 'nervous*', 'worried', 'hold their breath'], moods: ['tense', 'afraid']},
  {say: ['sedih', 'menangis', 'berduka', 'sad', 'cry', 'cries', 'mourn*'], moods: ['sad'], acts: ['slump']}, ...((CAST as any).DOES ?? []),
];

/** does a narration phrase match words starting at i? ('*' at a word's end = any ending) */
export function phraseAt(words: string[], i: number, say: string): number {
  const ps = say.split(' ');
  for (let j = 0; j < ps.length; j++) {
    const w = words[i + j]; if (w === undefined) return 0;
    const p = ps[j]; if (p === '*') continue;
    if (p.endsWith('*') ? !w.startsWith(p.slice(0, -1)) : w !== p) return 0;
  }
  return ps.length;
}
