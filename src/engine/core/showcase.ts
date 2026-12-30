// Who plays in the engine's showcase acts (src/videos/_*, when there are any: importing this file is what marks an act as one). They ship to every project, so they name nobody: the project's
// hero leads, somebody else of the cast plays opposite, and a townsperson (chars/folk.ts) stands in for whoever the cast does not have yet.
// To see a move on another body: REMOTION_SHOWCASE=<lead>,<partner> (ids of the cast or folk0..folk27), for gates, stills and renders alike.
import {EXTRAS, HERO, LOOKS as CAST, type Who} from '@cast/cast';
import {FOLK, FOLK_LOOKS} from '../chars/folk';

const size = (w: string) => (CAST as Record<string, {scale?: number}>)[w]?.scale ?? FOLK_LOOKS[w]?.scale ?? 1;
const adult = (w: string) => size(w) >= 0.85, child = (w: string) => size(w) < 0.8;
const pick = (ids: string[], ok: (w: string) => boolean) => ids.find((w) => w !== LEAD && ok(w)) as Who;
declare const process: {env: Record<string, string | undefined>} | undefined;   // Remotion hands REMOTION_* on to the browser
const [lead, partner] = ((typeof process === 'undefined' ? '' : process.env.REMOTION_SHOWCASE) || '').split(',') as (Who | undefined)[];
for (const w of [lead, partner]) if (w && !(w in CAST) && !(w in FOLK_LOOKS)) throw new Error(`REMOTION_SHOWCASE: nobody is called ${w}`);
export const LEAD: Who = lead || HERO;
export const PARTNER: Who = partner || pick([...Object.keys(CAST).filter((w) => !(EXTRAS as string[]).includes(w)), ...FOLK], adult);
/** a child for a part among the extras */
export const CHILD: Who = pick([...EXTRAS, ...FOLK], child);
/** body scale of the two: places in the showcase acts follow it */
export const LEAD_K = size(LEAD), PARTNER_K = size(PARTNER);
