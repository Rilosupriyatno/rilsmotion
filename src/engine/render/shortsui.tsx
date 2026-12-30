// SHORTS UI (engine, opt-in per act): the caption overlay for 9:16 Shorts.
// - PopCaption: 1-3 word chunks, big heavy white with a dark outline, one key word in yellow, a short pop on every swap.
//   SCENE mode (timeline.ts has SPEAK): each speaker has a colour of their own; conf.speakers = {nara: '#7fd8ff', narrator: '#fff'} sets them.
// - Pills: top-centre capsules - a state badge (e.g. WAKTU BERHENTI) and numbered steps with a toggle dot (1/3 KELUAR ...).
// An act opts in by exporting `SHORTS_UI = {hilite: [...]}` from its set.tsx and returning `ui` from stage(); acts that do not
// export it render exactly as before (the classic Caption in Video.tsx).
import React from 'react';

export type ShortsPill = {text: string; on?: boolean; k?: number; hot?: boolean};
export type ShortsBadge = {text: string; color?: string; k?: number};
export type ShortsUIP = {badge?: ShortsBadge; pills?: ShortsPill[]};
export type ShortsUIConf = {hilite?: string[]; top?: (f: number) => number; speakers?: Record<string, string>};   // speakers: name as in the script (lower case) -> caption colour, SCENE mode; top: caption centre, share of the height (default 0.68), to keep it off a face

const INK = '#1a1430';
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
/** colours for the speakers of a SCENE, in the order they first talk */
const VOICES = ['#ffd23f', '#7fd8ff', '#ff9db0', '#a8f08a', '#d0a8ff', '#ffb45e'];
const pop = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3));

/** chunked captions; `hilite` = words (any case/punctuation) that turn yellow; else the longest word >= 6 letters in the chunk */
export const PopCaption: React.FC<{f: number; width: number; height: number; words: [string, number, number][]; caps: [number, number][]; conf: ShortsUIConf; speak?: [string, number, number][]}> =
  ({f, width, height, words, caps, conf, speak}) => {
    const t = f / 30; let ci = -1;
    for (let i = 0; i < caps.length; i++) if (words[caps[i][0]][1] <= t) ci = i;
    if (ci < 0) return null;
    const [a, b] = caps[ci], end = words[b][2] + 0.6, next = caps[ci + 1] ? words[caps[ci + 1][0]][1] : 1e9;
    if (t > Math.min(end, next)) return null;
    const ws = words.slice(a, b + 1).map((w) => w[0].replace(/["”“]/g, ''));
    const hs = new Set((conf.hilite ?? []).map(norm));
    let hi = ws.findIndex((w) => hs.has(norm(w)));
    const line = speak?.find(([, i, j]) => a >= i && a <= j), who = line?.[0] || 'narrator', cast = [...new Set((speak ?? []).map((x) => x[0]).filter(Boolean))];
    const base = !line ? '#fff' : conf.speakers?.[who] ?? (who === 'narrator' ? '#fff' : VOICES[cast.indexOf(who) % VOICES.length]);
    if (hi < 0 && !speak) { let best = 5; ws.forEach((w, i) => { if (norm(w).length > best) { best = norm(w).length; hi = i; } }); }
    const k = Math.min(width, height) / 1080, s = 0.86 + 0.14 * pop((t - words[a][1]) * 30 / 4);
    return (
      <div style={{position: 'absolute', left: 0, right: 0, top: height * (conf.top?.(f) ?? 0.68), transform: `translateY(-50%) scale(${s})`, textAlign: 'center',
        fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: 92 * k, lineHeight: 1.08, color: base, letterSpacing: 0.5 * k,
        WebkitTextStroke: `${14 * k}px ${INK}`, paintOrder: 'stroke fill', textShadow: `0 ${6 * k}px 0 rgba(0,0,0,.45)`, padding: `0 ${60 * k}px`}}>
        {ws.map((w, i) => <span key={i} style={{color: i === hi ? (line?.[0] ? '#fff' : '#ffd23f') : base}}>{w}{i < ws.length - 1 ? ' ' : ''}</span>)}
      </div>
    );
  };

const Capsule: React.FC<{k: number; bg: string; fg: string; border: string; size: number; children: React.ReactNode}> = ({k, bg, fg, border, size, children}) => (
  <div style={{display: 'inline-flex', alignItems: 'center', gap: size * 0.4, padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: size * 2,
    background: bg, color: fg, border: `${size * 0.12}px solid ${border}`, boxShadow: `0 ${size * 0.14}px 0 rgba(0,0,0,.35)`,
    fontFamily: '"Archivo Black", Impact, sans-serif', fontSize: size, letterSpacing: size * 0.03, whiteSpace: 'nowrap',
    transform: `scale(${0.6 + 0.4 * pop(k)})`, opacity: pop(k * 1.5)}}>{children}</div>
);

/** top-centre badge + step pills (the hot step is big and lit, done steps small with the toggle on) */
export const Pills: React.FC<{ui: ShortsUIP; width: number; height: number}> = ({ui, width, height}) => {
  const k = Math.min(width, height) / 1080;
  const pills = (ui.pills ?? []).filter((p) => (p.k ?? 1) > 0.01);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: height * 0.115, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 * k}}>
      {ui.badge && (ui.badge.k ?? 1) > 0.01 &&
        <Capsule k={ui.badge.k ?? 1} bg={ui.badge.color ?? '#ff5a2a'} fg="#fff" border="#fff" size={46 * k}>{ui.badge.text}</Capsule>}
      {pills.length > 0 && <div style={{display: 'flex', gap: 14 * k, flexWrap: 'wrap', justifyContent: 'center', padding: `0 ${40 * k}px`}}>
        {pills.map((p, i) => {
          const sz = (p.hot ? 44 : 30) * k, on = p.on ?? true;
          return (
            <Capsule key={i} k={p.k ?? 1} bg={p.hot ? '#fff' : 'rgba(255,255,255,.88)'} fg={INK} border={INK} size={sz}>
              <span style={{display: 'inline-block', width: sz * 1.6, height: sz * 0.9, borderRadius: sz, background: on ? '#3cc46b' : '#b9b4c4', position: 'relative'}}>
                <span style={{position: 'absolute', top: sz * 0.1, left: on ? sz * 0.8 : sz * 0.1, width: sz * 0.7, height: sz * 0.7, borderRadius: sz, background: '#fff'}} />
              </span>
              {p.text}
            </Capsule>
          );
        })}
      </div>}
    </div>
  );
};
