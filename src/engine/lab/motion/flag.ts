// LAB motion switch. An act that has a lab version asks `labOn()` once at module level; `--props='{"motionlab":false}'` (render) or
// MOTIONLAB=0 (checkers, node) gives the act's normal version back.
import {getInputProps} from 'remotion';
export const labOn = (): boolean => {
  if (typeof window === 'undefined') return process.env.MOTIONLAB !== '0';
  try { return (getInputProps() as {motionlab?: boolean})?.motionlab !== false; } catch { return true; }
};
