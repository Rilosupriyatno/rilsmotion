// ENGINE render/hud: a 2D screen overlay drawn over the 3D frame (top left): a clock and a "KEBELET" meter.
// A story turns it on by returning `hud` from stage(f); Video.tsx draws it after the canvas, so light and blur never touch it.
// Values come from the story (cued on narration words), the HUD only draws them.
import React from 'react';

export type HudP = {
  clock: string;      // the time to print, e.g. '19.00'
  hour: number;       // clock hands (hours, fractional)
  level: number;      // meter 0..1: green -> yellow -> red
  pulse?: number;     // 0..1 bump on a new urge (meter swells)
  k?: number;         // fade in/out 0..1
  label?: string;     // meter label (default KEBELET)
  /** clue notes pinned under the panel (act 3 "tiga petunjuk"): k pops each in, hot 0..1 lights the one being talked about */
  clues?: {text: string; k: number; hot?: number}[];
};

const INK = '#241726';
const col = (v: number) => (v < 0.4 ? '#6cc04a' : v < 0.7 ? '#f2c040' : '#e8402e');

export const Hud: React.FC<{h: HudP; f: number; width: number; height: number}> = ({h, f, width, height}) => {
  const k = Math.min(width, height) / 1080, a = h.k ?? 1;
  if (a <= 0.01) return null;
  const lv = Math.max(0, Math.min(1, h.level)), pulse = h.pulse ?? 0;
  const shake = lv > 0.72 ? (lv - 0.72) * 14 * Math.sin(f * 1.7) : 0, sw = 1 + pulse * 0.18;
  const ang = ((h.hour % 12) / 12) * 360, mins = (h.hour % 1) * 360;
  const font = '"Archivo Black", Impact, sans-serif';
  const clues = (h.clues ?? []).filter((c) => c.k > 0.01);
  return (<>
    {clues.length > 0 && <div style={{position: 'absolute', left: 52 * k, top: 236 * k, opacity: a, display: 'flex', gap: 16 * k}}>
      {clues.map((c, i) => { const hot = c.hot ?? 0, pop = Math.min(1, c.k) * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, c.k)));
        return <div key={i} style={{transform: `rotate(${[-4, 3, -2][i % 3]}deg) scale(${pop * (1 + 0.1 * hot)})`, transformOrigin: 'top center',
          padding: `${10 * k}px ${16 * k}px`, background: hot > 0.5 ? '#ffe36a' : '#fff4b8', border: `${5 * k}px solid ${INK}`, borderRadius: 8 * k,
          boxShadow: `0 ${5 * k}px 0 rgba(0,0,0,.35)`, fontFamily: font, color: INK, textAlign: 'center', lineHeight: 1}}>
          <div style={{fontSize: 18 * k, color: '#c8352c', letterSpacing: 1 * k}}>PETUNJUK {i + 1}</div>
          <div style={{fontSize: 30 * k, marginTop: 4 * k}}>{c.text}</div>
        </div>; })}
    </div>}
    <div style={{position: 'absolute', left: 48 * k, top: 40 * k, opacity: a, display: 'flex', alignItems: 'center', gap: 22 * k,
      padding: `${16 * k}px ${26 * k}px`, borderRadius: 26 * k, background: 'rgba(250,244,230,.92)', border: `${6 * k}px solid ${INK}`, boxShadow: `0 ${6 * k}px 0 rgba(0,0,0,.35)`}}>
      <svg width={84 * k} height={84 * k} viewBox="-50 -50 100 100">
        <circle r={44} fill="#fffaf0" stroke={INK} strokeWidth={8} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={-3} y={-40} width={6} height={10} fill={INK} transform={`rotate(${i * 90})`} />)}
        <line x1={0} y1={0} x2={0} y2={-22} stroke={INK} strokeWidth={8} strokeLinecap="round" transform={`rotate(${ang})`} />
        <line x1={0} y1={0} x2={0} y2={-32} stroke="#c8463a" strokeWidth={5} strokeLinecap="round" transform={`rotate(${mins})`} />
        <circle r={5} fill={INK} />
      </svg>
      <div style={{fontFamily: font, fontSize: 70 * k, lineHeight: 1, color: INK, letterSpacing: 1 * k}}>{h.clock}</div>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 * k, transform: `translateX(${shake * k}px)`}}>
        <svg width={64 * k * sw} height={96 * k * sw} viewBox="-32 -48 64 96">
          <defs><clipPath id="hudBalloon"><ellipse cx={0} cy={-4} rx={26} ry={36} /></clipPath></defs>
          <ellipse cx={0} cy={-4} rx={26} ry={36} fill="#fffaf0" />
          <rect x={-30} y={32 - 72 * lv} width={60} height={72 * lv + 4} fill={col(lv)} clipPath="url(#hudBalloon)" />
          <ellipse cx={0} cy={-4} rx={26} ry={36} fill="none" stroke={INK} strokeWidth={6} />
          <path d="M -7 31 L 7 31 L 4 44 L -4 44 Z" fill="#fffaf0" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        </svg>
        <div style={{fontFamily: font, fontSize: 20 * k, color: INK, letterSpacing: 1.5 * k}}>{h.label ?? 'KEBELET'}</div>
      </div>
    </div>
  </>);
};
