// LAB camera: motion blur inside a speed ramp. Motion blur is a few pictures averaged over the shutter; the ramp plays the story up to 2.7x
// and the whip swings the lens, so near the lens those pictures land far enough apart to be read as separate faces. More pictures would cost
// a canvas on every frame of the act (the layer count is fixed, see Video.tsx), so the shutter closes instead: no extra render cost.
import * as THREE from 'three';
import {camAt, applyCam, storyF, ASPECT} from '../../camera/camera';
import {stage, velocities} from '../../core/staging';

/** furthest two neighbouring pictures may be apart, px on the 1920-high frame: under an ink line's width they melt into one soft edge */
const STEP = 3;
/** longest shutter (<= `shutter`) that keeps `samples` pictures at real time rt within STEP of each other, for the people in view and for the still world */
export function rampShutter(rt: number, speed: number, shutter: number, samples: number): number {
  const cam = new THREE.PerspectiveCamera(40, ASPECT, 0.05, 450), c = camAt(rt), f = storyF(rt), st = stage(f), vel = velocities(f, st);
  applyCam(cam, c);
  const fwd = cam.getWorldDirection(new THREE.Vector3()), Tt = Math.tan(c.fov * Math.PI / 360), depth = (p: THREE.Vector3) => p.clone().sub(c.p).dot(fwd);
  let px = 0;   // fastest picture motion, px per frame
  st.people.forEach((p, i) => { const v = vel[i], at = new THREE.Vector3(p.p[0], p.p[1] + 1, p.p[2]), d = depth(at); if (!v || d < 0.3) return;
    const q = at.project(cam); if (Math.abs(q.x) > 1.5 || Math.abs(q.y) > 1.5) return;
    px = Math.max(px, v.length() * speed * 960 / (Tt * d)); });   // a tracked runner stands still on screen, but limbs and bob move as fast as she runs
  const D = Math.max(0.5, depth(c.anchor)), still = [D, 4 * D].map((d) => c.p.clone().addScaledVector(fwd, d)), h = shutter / 60;
  const [a, b] = [rt - h, rt + h].map((t) => { applyCam(cam, camAt(Math.max(0, t))); return still.map((p) => p.clone().project(cam)); });
  a.forEach((p, i) => { px = Math.max(px, Math.hypot((p.x - b[i].x) * 960 * ASPECT, (p.y - b[i].y) * 960) / shutter); });
  return Math.min(shutter, STEP * (samples - 1) / Math.max(px, 1e-6));
}
