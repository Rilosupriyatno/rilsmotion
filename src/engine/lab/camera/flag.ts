// LAB camera switch.
//   off   the lab options in TAKES are ignored: the plain engine camera
//   path  only what moves the camera or the story on purpose: pushIn, dollyZoom, truck, rack, ramp (gates default)
//   full  path + the operator: shake, handheld (renders default)
// Render: --props='{"camlab":false}' = off. Node (gates, tools): CAMLAB=0 = off, CAMLAB=full = shake and handheld measured too.
import {getInputProps} from 'remotion';
export type CamLabMode = 'off' | 'path' | 'full';
export const camLab = (): CamLabMode => {
  if (typeof window === 'undefined') return process.env.CAMLAB === '0' ? 'off' : process.env.CAMLAB === 'full' ? 'full' : 'path';
  try { return (getInputProps() as {camlab?: boolean})?.camlab === false ? 'off' : 'full'; } catch { return 'full'; }
};
