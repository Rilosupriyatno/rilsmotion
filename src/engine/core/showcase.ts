// Who plays in the engine's showcase acts (src/videos/_effectlab, _cameralab). They ship to every project, so they name nobody: the project's
// hero leads, somebody else of the cast plays opposite, and a townsperson (chars/folk.ts) stands in for whoever the cast does not have yet.
import {EXTRAS, HERO, LOOKS as CAST, type Who} from '@cast/cast';
import {FOLK, FOLK_LOOKS} from '../chars/folk';

const size = (w: string) => (CAST as Record<string, {scale?: number}>)[w]?.scale ?? FOLK_LOOKS[w]?.scale ?? 1;
const adult = (w: string) => size(w) >= 0.85, child = (w: string) => size(w) < 0.8;
const pick = (ids: string[], ok: (w: string) => boolean) => ids.find((w) => w !== HERO && ok(w)) as Who;
export const LEAD: Who = HERO;
export const PARTNER: Who = pick([...Object.keys(CAST).filter((w) => !(EXTRAS as string[]).includes(w)), ...FOLK], adult);
/** a child for a part among the extras */
export const CHILD: Who = pick([...EXTRAS, ...FOLK], child);
