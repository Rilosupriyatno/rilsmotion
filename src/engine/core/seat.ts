// Seating: a sitting rig's hips sit SIT_HIP (x its scale) above its p (legs folded, rig.tsx sit). Put p at sitY() to rest the
// hips on a seat top. Its own module: stage.ts imports it, and staging.ts imports stage.ts (no import cycle).
import {LOOKS} from '../chars/charparts';
export const SIT_HIP = 0.247;
export const sitY = (who: string, seatTop: number) => seatTop - SIT_HIP * ((LOOKS as any)[who]?.scale ?? 1);
