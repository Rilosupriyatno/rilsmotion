// LAB camera options of a key in TAKES (all opt-in; numbers that work: README.md). Types and pure data only.
export type Shake = {
  t: number;             // real seconds of the hit
  amp?: number;          // peak in px on the 1920-high frame (default 36)
  dur?: number;          // seconds (default 0.6)
  hz?: number;           // default 10; above 12 it aliases at 30 fps
  roll?: number;         // peak roll in deg (default 0.8)
  hold?: boolean;        // true = a rumble at constant strength; default = a hit that dies away
};
export type Rack = {
  t: number; to: string;  // focus starts to leave at t (real seconds) and lands on `to` (anything a setup can name)
  dur?: number;          // seconds (default 0.6)
  from?: string;         // first pull only: who is sharp before it (default: the setup's subject)
};
export type Ramp = {
  peak?: number;         // story speed in the middle of the whip (default 2.4, max 2.7)
  span?: number;         // seconds of the whole ramp (default 1.4)
};
export type CamLabOpts = {
  shake?: Shake | Shake[];
  handheld?: number;                       // 0..1.5, 1 = a clearly hand-held shot
  truck?: number;                          // metres the camera travels sideways during the key (+ = to its right)
  lock?: number;                           // with truck: 1 = the subject stays put on screen, 0 = no re-aiming (default 0.85)
  pushIn?: number;                         // subject scale at the end of the key, not capped like `push` (1.5 = 50 % bigger)
  dollyZoom?: 'in' | 'out' | [number, number];   // fov from -> to while the subject keeps its size
  rack?: Rack | Rack[];
  ramp?: Ramp | true;                      // on a key with move: 'whip'
  posed?: true;                            // frame people as the motion lab draws them (crouch, lean, stretched arm), not as if they stood upright
};
export const LAB_KEYS = ['shake', 'handheld', 'truck', 'lock', 'pushIn', 'dollyZoom', 'rack', 'ramp', 'posed'] as const;
export const list = <T,>(x: T | T[] | undefined): T[] => (x === undefined ? [] : Array.isArray(x) ? x : [x]);
