// EFFECT LAB showcase camera: still frames, so the effects are what you judge. Hits borrow `shake` from the camera lab.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
import {LEAD, LEAD_K, PARTNER, PARTNER_K} from '../../engine/core/showcase';
import {BACK, EFFECTS, GO} from './stage';
import {impactKicks} from '../../engine/lab/effect/impact';
/** the ground a move covers: the camera holds this, not her, so arm, crescent and second place are in the picture from the start */
const long = (k: number) => 1.6 * Math.max(0, k - 1);   // a tall person reaches further
export const PROPS: Props = {target: [[0.22, 0.7, 5], [1.45, 0.7, 0.2]], lane: [[0, 0.7, 5], [1.0 + long(LEAD_K), 0.7, 0.2]], close: [[-0.02, 0.7, 5], [0.66 + long(PARTNER_K), 0.7, 0.2]], path: [[0.1, 0.7, 5], [1.15, 0.7, 0.2]], scar: [[0.75, 0.7, 4.75], [0.9, 0.85, 0.9]], wall: [[0.15, 0.7, 5], [1.25, 0.8, 0.5]], floor: [[0, 0.45, 4.8], [1.3, 0.8, 0.8]], wide: [[-0.15, 0.7, 5], [1.85, 0.7, 0.2]], deep: [[-0.05, 0.75, 5.2], [0.75 + long(PARTNER_K), 0.75, 0.2]]};
const hit = (go: number, amp: number) => ({t: go / 30, amp});
export const TAKES: Take[] = [
  {name: 'antic', why: 'crouch, gather, hold the breath, release', keys: [K(R.antic, LEAD, 'FS', 0, 7, 36, {push: 1.08, shake: hit(GO.antic, 26)})]},
  {name: 'shock', why: 'the ring crosses the whole picture', keys: [K(R.shock, LEAD, 'WS', 0, 14, 40, {push: 1.02, shake: hit(GO.shock + 2, 44)})]},
  {name: 'flip', why: 'a burst drawn on threes', keys: [K(R.flip, LEAD, 'WS', 0, 6, 40, {push: 1.02, sx: -0.25, shake: hit(GO.flip, 24)})]},
  {name: 'light', why: 'the orb lights whatever it passes', keys: [K(R.light, [LEAD, PARTNER], 'FS', 0, 8, 36, {push: 1.04})]},
  {name: 'burn', why: 'look at the ground', keys: [K(R.burn, LEAD, 'WS', 0, 24, 40, {push: 1.03, sx: -0.2})]},
  {name: 'bolt', why: 'three strikes beside her', keys: [K(R.bolt, LEAD, 'WS', 0, 6, 40, {push: 1.02, sx: -0.2, shake: hit(GO.bolt, 30)})]},
  {name: 'curl', why: 'the aura is the subject', keys: [K(R.curl, LEAD, 'FS', 0, 5, 36, {push: 1.06})]},
  {name: 'haze', why: 'the houses swim, she does not', keys: [K(R.haze, LEAD, 'MS', 0, 4, 40, {push: 1.04})]},
  {name: 'frost', why: 'ground first, then the slab', keys: [K(R.frost, LEAD, 'WS', 0, 20, 40, {push: 1.03, sx: -0.2})]},
  {name: 'all', why: 'one power move', keys: [K(R.all, LEAD, 'WS', 0, 11, 40, {push: 1.04, shake: hit(GO.all + 2, 40)})]},
  // the power moves (engine/lab/effect/moves.ts): wide and from the side, the silhouette is what tells them apart
  {name: 'beam', why: 'hands to the hip, then the shaft stops at somebody and pushes him back', keys: [K(R.beam, 'prop:target', 'FS', 0, 5, 40, {push: 1.04, shake: hit(GO.beam, 34)})]},
  {name: 'slash', why: 'the cut, then the crescent leaves', keys: [K(R.slash, [LEAD, 'prop:lane'], 'FS', 0, 5, 40, {push: 1.02, shake: hit(GO.slash, 24)})]},
  {name: 'power', why: 'ground, stones and flame rise round her', keys: [K(R.power, LEAD, 'WS', 0, 9, 40, {push: 1.06, shake: hit(GO.power, 40)})]},
  {name: 'spell', why: 'the circles carry the picture, the shots leave their mark on the wall', keys: [K(R.spell, [LEAD, 'prop:path'], 'FS', -17, 12, 40, {push: 1.03, shake: hit(GO.spell, 20)})]},
  {name: 'punch', why: 'the arm is longer than the person', keys: [K(R.punch, [LEAD, 'prop:lane'], 'FS', 0, 5, 40, {push: 1.02, shake: hit(GO.punch + 3, 30)})]},
  {name: 'flash', why: 'gone on the left, there on the right', keys: [K(R.flash, [LEAD, 'prop:lane'], 'FS', 0, 6, 40, {push: 1.02})]},
  // the other view: a low, close camera, because these come at it
  {name: 'beam2', why: 'the shaft comes past the lens', keys: [K(R.beam2, PARTNER, 'WS', 0, 3, 34, {push: 1.04, sx: -0.12, shake: hit(GO.beam2, 40)})]},
  {name: 'slash2', why: 'the crescent grows into the picture', keys: [K(R.slash2, PARTNER, 'WS', 0, 3, 34, {push: 1.02, sx: -0.1, shake: hit(GO.slash2, 26)})]},
  {name: 'power2', why: 'the chest opens, the head goes back', keys: [K(R.power2, PARTNER, 'WS', 0, 7, 40, {push: 1.06, shake: hit(GO.power2, 40)})]},
  {name: 'spell2', why: 'through the circle at the lens', keys: [K(R.spell2, PARTNER, 'WS', 0, 9, 34, {push: 1.03, sx: -0.12, shake: hit(GO.spell2, 20)})]},
  {name: 'punch2', why: 'the fist is bigger than the head', keys: [K(R.punch2, [PARTNER, 'prop:close'], 'FS', 0, 3, 34, {push: 1.02, shake: hit(GO.punch2 + 3, 36)})]},
  {name: 'flash2', why: 'far away, then right here', keys: [K(R.flash2, 'prop:deep', 'FS', 0, 5, 36, {push: 1.02})]},
  {name: 'seals', why: 'eight signs, each with its own outline', keys: [K(R.seals, LEAD, 'MS', 0, 3, 36, {push: 1.02}), K((GO.seals - 4) / 30, LEAD, 'WS', 0, 6, 40, {push: 1.02, shake: hit(GO.seals + 1, 36)})]},
  {name: 'seals2', why: 'the same signs in profile', keys: [K(R.seals2, PARTNER, 'WS', 0, 3, 36, {push: 1.06, sx: -0.1, shake: hit(GO.seals2 + 1, 36)})]},
  {name: 'dash', why: 'the run becomes the step', keys: [K(R.dash, 'prop:path', 'FS', 0, 5, 40, {push: 1.02})]},
  // one take over two beats (`door` has no take of its own): the camera moves instead of cutting, so the flame is never interrupted
  {name: 'keep', why: 'she lights up, then the camera goes with her to the wall', keys: [K(R.keep, LEAD, 'WS', 0, 7, 40, {push: 1.04, sx: 0.1, shake: hit(GO.keep, 36)}), K(R.door, 'prop:path', 'FS', -6, 5, 40, {move: 'dolly', lead: 0.1, dur: 1.2, push: 1.04})]},
  {name: 'after', why: 'a hard cut: the same flame, and the side of the wall that is hit', keys: [K(R.after, [LEAD, 'prop:wall'], 'FS', -40, 6, 38, {push: 1.04}), K((BACK.f0 + 8) / 30, 'prop:scar', 'FS', -56, 5, 38, {smooth: 0, lead: 0, dur: 0, push: 1.06})]},
  {name: 'hunt', why: 'alight, she runs: the camera goes along', keys: [K(R.hunt, LEAD, 'WS', 0, 5, 40, {push: 1.02, track: 1})]},
  {name: 'blink', why: 'a row of flash steps, each one a beat', keys: [K(R.blink, 'prop:wide', 'FS', 0, 7, 40, {push: 1.02})]},
  {name: 'marks', why: 'look at the ground', keys: [K(R.marks, 'prop:floor', 'FS', 0, 32, 40, {push: 1.02})]},
];
export const KICKS: Kick[] = impactKicks(EFFECTS);   // every blow that lands bumps the camera, as hard as it is
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];
