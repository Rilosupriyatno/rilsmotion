// react-three-fiber 8 declares its JSX elements globally; React 19 types look for them under react's own JSX namespace.
import type {ThreeElements} from '@react-three/fiber';
declare module 'react' {
  namespace JSX { interface IntrinsicElements extends ThreeElements {} }
}
declare module 'react/jsx-runtime' {
  namespace JSX { interface IntrinsicElements extends ThreeElements {} }
}
