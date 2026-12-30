// LAB effect switch: `--props='{"effectlab":false}'` (render) or EFFECTLAB=0 (gates, node) = the act without its EFFECTS and its wind-ups.
import {getInputProps} from 'remotion';
export const effectOn = (): boolean => {
  if (typeof window === 'undefined') return process.env.EFFECTLAB !== '0';
  try { return (getInputProps() as {effectlab?: boolean})?.effectlab !== false; } catch { return true; }
};
