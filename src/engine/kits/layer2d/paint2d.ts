// ENGINE kit layer2d/paint2d: painters for 2D cards, drawn in the channel's style. That style is flat colour, one shade
// band on the side away from the sun (left), dark ink outlines #241726, white ball heads, and no gradients except the sky haze.
// Every painter is deterministic (seeded), so a frame renders the same on every machine and every re-render.
// A painter returns {id, px, draw}; give it to <Card draw={...}> or <Ring draw={...}> (layer2d.tsx).
// To add one: copy the closest painter, keep ink(), shade() and the palette approach, and give it a unique id.
import type {Painter} from './layer2d';

export const INK = '#241726';
const rng = (seed: number) => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
/** fill the current path, then outline it in ink (line width in px of the canvas) */
const ink = (g: CanvasRenderingContext2D, fill: string, lw = 6) => { g.fillStyle = fill; g.fill(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
/** darker band on the left part of a rectangle (sun from the right), no outline */
const shade = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k = 0.22) => { g.fillStyle = `rgba(36,23,38,${k})`; g.fillRect(x, y, w, h); };
const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { g.beginPath(); g.rect(x, y, w, h); };
const poly = (g: CanvasRenderingContext2D, pts: number[]) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
/** a hill band across the whole canvas that tiles seamlessly: whole sine cycles per width, outline only along the top */
const wave = (g: CanvasRenderingContext2D, w: number, h: number, y: number, amp: number, cycles: number, ph: number, fill: string, lw: number) => {
  const T = (Math.PI * 2) / w, top = (x: number) => y + Math.sin(x * T * cycles + ph) * amp + Math.sin(x * T * cycles * 3 + ph * 2) * amp * 0.3;
  g.beginPath(); g.moveTo(-20, h + 20); for (let x = -20; x <= w + 20; x += 32) g.lineTo(x, top(x)); g.lineTo(w + 20, h + 20); g.closePath(); ink(g, fill, lw);
};
const blob = (g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); };

// ---------- trees ----------
export const cypress = (seed = 1, col = '#4f7a3a'): Painter => ({id: `cypress:${seed}:${col}`, px: [192, 640], draw: (g, w, h) => {
  const r = rng(seed), tw = w * (0.62 + r() * 0.2);
  rect(g, w / 2 - 9, h - 70, 18, 70); ink(g, '#6a4a30', 5);
  g.beginPath(); g.moveTo(w / 2, 8); g.bezierCurveTo(w / 2 + tw / 2, h * 0.3, w / 2 + tw / 2, h * 0.8, w / 2, h - 50); g.bezierCurveTo(w / 2 - tw / 2, h * 0.8, w / 2 - tw / 2, h * 0.3, w / 2, 8); ink(g, col, 6);
  g.save(); g.clip(); g.fillStyle = 'rgba(36,23,38,.2)'; g.fillRect(0, 0, w / 2 - 6, h); g.restore();
}});
export const olive = (seed = 1, col = '#7a9a4a'): Painter => ({id: `olive:${seed}:${col}`, px: [512, 512], draw: (g, w, h) => {
  const r = rng(seed);
  g.beginPath(); g.moveTo(w / 2 - 22, h); g.bezierCurveTo(w / 2 - 30, h * 0.75, w / 2 + 20, h * 0.65, w / 2 - 8, h * 0.45); g.lineTo(w / 2 + 14, h * 0.45); g.bezierCurveTo(w / 2 + 40, h * 0.65, w / 2 - 6, h * 0.8, w / 2 + 22, h); ink(g, '#7a5a3e', 6);
  for (let i = 0; i < 7; i++) { blob(g, w * (0.22 + r() * 0.56), h * (0.2 + r() * 0.28), w * (0.14 + r() * 0.08), h * (0.1 + r() * 0.05)); ink(g, i % 3 ? col : '#5f7d3a', 6); }
}});
export const palm = (seed = 1): Painter => ({id: `palm:${seed}`, px: [384, 640], draw: (g, w, h) => {
  const r = rng(seed), lean = (r() - 0.5) * 60;
  g.beginPath(); g.moveTo(w / 2 - 12, h); g.quadraticCurveTo(w / 2 + lean, h * 0.5, w / 2 + lean - 6, 150); g.lineTo(w / 2 + lean + 8, 150); g.quadraticCurveTo(w / 2 + lean + 14, h * 0.5, w / 2 + 12, h); ink(g, '#8a6a42', 5);
  for (let i = 0; i < 7; i++) { const a = -Math.PI + (i / 6) * Math.PI, x = w / 2 + lean, y = 150; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 120, y - 70 + Math.sin(a) * 40, x + Math.cos(a) * 170, y + 40); g.quadraticCurveTo(x + Math.cos(a) * 90, y - 20, x, y + 6); ink(g, i % 2 ? '#5f8a3a' : '#4f7a32', 5); }
}});

// ---------- buildings ----------
export type SkyPal = {walls: string[]; roofs: string[]; trim: string; hill: string; hillFar: string};
export const PAL_GREEK: SkyPal = {walls: ['#f1e8d6', '#e9dcc0', '#f4ede0', '#dccfb2'], roofs: ['#c8603a', '#b8502e', '#d07048'], trim: '#3f7a9a', hill: '#9fb465', hillFar: '#b4c4c8'};
export const PAL_ROMAN: SkyPal = {walls: ['#c8463a', '#e2a640', '#efe0c4', '#d88a5a'], roofs: ['#a84a2e', '#c0603a'], trim: '#2f5f6f', hill: '#8fa35e', hillFar: '#a8b8c0'};
/** a town on a hill: far hill band, a temple on top, rows of houses (flat or pitched roofs), trees in between */
export const skyline = (o: {seed?: number; pal?: SkyPal; n?: number; temple?: boolean} = {}): Painter => {
  const {seed = 1, pal = PAL_GREEK, n = 26, temple = true} = o;
  return {id: `skyline:${seed}:${pal.walls.join()}:${n}:${temple}`, px: [4096, 1024], draw: (g, w, h) => {
    const r = rng(seed);
    // far hill + near hill
    wave(g, w, h, h * 0.42, 90, 5, seed, pal.hillFar, 5); wave(g, w, h, h * 0.58, 60, 4, seed * 2, pal.hill, 6);
    if (temple) { // temple on the hill
      const tx = w * (0.3 + r() * 0.4), ty = h * 0.5, tw = 360, th = 150;
      rect(g, tx, ty - th, tw, th); ink(g, '#efe6d2', 6);
      for (let i = 0; i < 7; i++) { rect(g, tx + 14 + i * 50, ty - th + 24, 22, th - 24); ink(g, '#f8f2e6', 4); }
      poly(g, [tx - 20, ty - th, tx + tw / 2, ty - th - 80, tx + tw + 20, ty - th]); ink(g, '#e2d6bc', 6);
    }
    // houses, back row smaller
    for (const row of [0, 1]) {
      let x = -40 + r() * 60;
      while (x < w) {
        const bw = (row ? 150 : 110) + r() * 120, bh = (row ? 190 : 140) + r() * 130, base = h - (row ? 30 : 170) - r() * 30, top = base - bh;
        rect(g, x, top, bw, bh); ink(g, pick(r, pal.walls), 6); shade(g, x + 3, top + 3, bw * 0.28, bh - 6);
        if (r() < 0.6) { poly(g, [x - 14, top, x + bw / 2, top - 60 - r() * 30, x + bw + 14, top]); ink(g, pick(r, pal.roofs), 6); }
        else { rect(g, x - 8, top - 18, bw + 16, 18); ink(g, '#e8dcc4', 5); }
        rect(g, x + bw * 0.55, base - 70, 34, 70); ink(g, r() < 0.5 ? pal.trim : '#5e3a22', 5);
        for (let k = 0; k < (bw > 180 ? 2 : 1); k++) { rect(g, x + 18 + k * 70, top + 30, 26, 30); ink(g, '#3a2a30', 4); }
        if (r() < 0.25) { const c = cypress(seed * 7 + Math.round(x)); const cw = 70, ch = 230; g.save(); g.translate(x + bw + 4, base - ch); g.scale(cw / 192, ch / 640); c.draw(g, 192, 640); g.restore(); }
        x += bw + 10 + r() * 40;
      }
    }
  }};
};
/** rolling hills with scattered trees and a few far tents or houses: wide outdoor backdrop */
export const hills = (o: {seed?: number; pal?: SkyPal; tents?: string[]} = {}): Painter => {
  const {seed = 1, pal = PAL_GREEK, tents = []} = o;
  return {id: `hills:${seed}:${pal.hill}:${tents.join()}`, px: [4096, 768], draw: (g, w, h) => {
    const r = rng(seed);
    wave(g, w, h, h * 0.32, 95, 5, seed, pal.hillFar, 5); wave(g, w, h, h * 0.5, 60, 6, seed + 1, '#a9b977', 5); wave(g, w, h, h * 0.68, 40, 8, seed + 2, pal.hill, 5);
    for (let i = 0; i < 70; i++) { const x = r() * w, y = h * (0.5 + r() * 0.35), s = 14 + r() * 16; blob(g, x, y, s, s * 0.8); ink(g, r() < 0.5 ? '#6f8f45' : '#5f7d3a', 4); }
    tents.forEach((col, ti) => { for (let i = 0; i < 9; i++) {
      const x = w * (ti ? 0.62 : 0.08) + i * 120 + r() * 30, y = h * 0.66 + r() * 20;
      poly(g, [x, y, x + 50, y - 70, x + 100, y]); ink(g, i % 3 ? '#efe0c0' : col, 5);
      g.beginPath(); g.moveTo(x + 50, y - 70); g.lineTo(x + 50, y - 120); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
      poly(g, [x + 50, y - 120, x + 90, y - 108, x + 50, y - 96]); ink(g, col, 4);
    } });
  }};
};
/** a bank of clouds with far white temples on cloud tops (Olympus backdrop) */
export const cloudTemples = (o: {seed?: number; night?: boolean} = {}): Painter => {
  const {seed = 1, night = false} = o;
  return {id: `cloudTemples:${seed}:${night}`, px: [4096, 1024], draw: (g, w, h) => {
    const r = rng(seed), cl = night ? ['#c9c4e0', '#b4aed4', '#d8d4ec'] : ['#f2eef6', '#e2dcec', '#fbf8fc'];
    for (let i = 0; i < 9; i++) { // temples first, half hidden by the clouds below
      const x = (i + 0.3 + r() * 0.4) * (w / 9), y = h * (0.42 + r() * 0.18), s = 0.5 + r() * 0.6, tw = 300 * s, th = 130 * s;
      rect(g, x, y - th, tw, th); ink(g, '#f4eee2', 5);
      for (let k = 0; k < 5; k++) { rect(g, x + 12 * s + k * 58 * s, y - th + 20 * s, 22 * s, th - 20 * s); ink(g, '#fffaf0', 3); }
      poly(g, [x - 16 * s, y - th, x + tw / 2, y - th - 70 * s, x + tw + 16 * s, y - th]); ink(g, '#e8dcc4', 5);
      if (r() < 0.5) { rect(g, x + tw / 2 - 4, y - th - 70 * s - 60, 8, 60); ink(g, '#c8903a', 3); }
    }
    for (let row = 0; row < 3; row++) for (let i = 0; i < 40; i++) {
      const x = (i / 40) * w + r() * 60, y = h * (0.62 + row * 0.12) + r() * 30, s = 70 + r() * 90;
      blob(g, x, y, s, s * 0.55); ink(g, cl[(i + row) % 3], 5);
    }
  }};
};

/** a green Vesuvius silhouette with vineyards and a cloud cap for Roman town backdrops */
export const vesuvius = (seed = 1): Painter => ({id: `vesuvius:${seed}`, px: [1024, 512], draw: (g, w, h) => {
  g.clearRect(0, 0, w, h);
  wave(g, w, h, h * 0.78, h * 0.04, 2, seed * 0.3, '#a8b8a0', 8);

  g.beginPath();
  g.moveTo(0, h * 0.83);
  g.lineTo(w * 0.18, h * 0.76);
  g.lineTo(w * 0.34, h * 0.63);
  g.lineTo(w * 0.44, h * 0.42);
  g.lineTo(w * 0.49, h * 0.35);
  g.lineTo(w * 0.55, h * 0.43);
  g.lineTo(w * 0.65, h * 0.63);
  g.lineTo(w * 0.8, h * 0.72);
  g.lineTo(w, h * 0.77);
  g.lineTo(w, h);
  g.lineTo(0, h);
  ink(g, '#78934d', 10);

  g.beginPath();
  g.moveTo(w * 0.34, h * 0.63);
  g.lineTo(w * 0.44, h * 0.42);
  g.lineTo(w * 0.49, h * 0.35);
  g.lineTo(w * 0.55, h * 0.43);
  g.lineTo(w * 0.65, h * 0.63);
  g.lineTo(w * 0.59, h * 0.69);
  g.lineTo(w * 0.4, h * 0.68);
  g.closePath();
  g.fillStyle = '#9e6243';
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.stroke();

  g.beginPath();
  g.moveTo(w * 0.465, h * 0.39);
  g.quadraticCurveTo(w * 0.5, h * 0.43, w * 0.535, h * 0.4);
  g.lineTo(w * 0.52, h * 0.35);
  g.lineTo(w * 0.48, h * 0.35);
  g.closePath();
  ink(g, '#5c5148', 5);

  g.strokeStyle = '#526b3f';
  g.lineWidth = 5;
  for (let i = 0; i < 5; i++) {
    const y = h * (0.69 + i * 0.025);
    g.beginPath();
    g.moveTo(w * (0.25 + i * 0.025), y);
    g.quadraticCurveTo(w * 0.5, y - h * 0.035, w * (0.76 - i * 0.025), y + h * 0.005);
    g.stroke();
  }

  blob(g, w * 0.45, h * 0.29, w * 0.055, h * 0.035);
  ink(g, '#efe0c4', 5);
  blob(g, w * 0.5, h * 0.27, w * 0.075, h * 0.04);
  ink(g, '#efe0c4', 5);
  blob(g, w * 0.56, h * 0.3, w * 0.06, h * 0.035);
  ink(g, '#efe0c4', 5);
}});

// ---------- people ----------
const TUNICS = ['#d0532f', '#3f9a8c', '#e2a640', '#efe0c0', '#7a5aa0', '#c8463a', '#5a8ac0', '#a8c070'];
const HAIR = ['#5e3a22', '#2a2030', '#8a5a32', '#c8c0b8', '#3a2a20'];
/** a crowd row: tunics, white ball heads, dot eyes, stick arms; some cheer (arms up), some point */
export const crowd = (o: {seed?: number; n?: number; tunics?: string[]; mood?: 'calm' | 'cheer' | 'panic'} = {}): Painter => {
  const {seed = 1, n = 9, tunics = TUNICS, mood = 'calm'} = o;
  return {id: `crowd:${seed}:${n}:${tunics.join()}:${mood}`, px: [n * 220, 520], draw: (g, w, h) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const cx = 110 + i * 220 + (r() - 0.5) * 50, s = 0.85 + r() * 0.25, foot = h - 8, bh = 230 * s, hr = 62 * s, top = foot - 60 * s - bh;
      const up = mood === 'cheer' ? r() < 0.6 : mood === 'panic' ? r() < 0.8 : r() < 0.15;
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 10 * s;
      g.beginPath(); g.moveTo(cx - 22 * s, foot - 60 * s); g.lineTo(cx - 24 * s, foot); g.moveTo(cx + 22 * s, foot - 60 * s); g.lineTo(cx + 24 * s, foot); g.stroke();
      // arms
      const ay = top + 40 * s; g.beginPath();
      if (up) { g.moveTo(cx - 50 * s, ay); g.lineTo(cx - 90 * s, ay - 110 * s); g.moveTo(cx + 50 * s, ay); g.lineTo(cx + 92 * s, ay - (mood === 'panic' ? 60 : 115) * s); }
      else { g.moveTo(cx - 50 * s, ay); g.lineTo(cx - 70 * s, ay + 100 * s); g.moveTo(cx + 50 * s, ay); g.lineTo(cx + 72 * s, ay + 96 * s); }
      g.stroke();
      // tunic
      poly(g, [cx - 52 * s, top, cx + 52 * s, top, cx + 66 * s, top + bh, cx - 66 * s, top + bh]); ink(g, pick(r, tunics), 7);
      shade(g, cx - 64 * s, top + 4, 34 * s, bh - 8, 0.15);
      g.beginPath(); g.moveTo(cx - 40 * s, top + 6); g.lineTo(cx + 46 * s, top + bh * 0.7); g.lineWidth = 14 * s; g.strokeStyle = 'rgba(36,23,38,.25)'; g.stroke();
      // head
      const hy = top - hr * 0.8; blob(g, cx, hy, hr, hr * 1.05); ink(g, '#fdf9f6', 7);
      g.beginPath(); g.ellipse(cx, hy - hr * 0.55, hr * 0.95, hr * 0.5, 0, Math.PI, 0); ink(g, pick(r, HAIR), 6);
      g.fillStyle = INK; const ex = (r() - 0.5) * 16 * s;
      blob(g, cx - 18 * s + ex, hy + 4, 6 * s, 9 * s); g.fill(); blob(g, cx + 18 * s + ex, hy + 4, 6 * s, 9 * s); g.fill();
      g.beginPath(); if (mood === 'panic') g.ellipse(cx + ex, hy + 34 * s, 12 * s, 14 * s, 0, 0, Math.PI * 2); else g.arc(cx + ex, hy + 24 * s, 16 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      g.lineWidth = 6 * s; g.strokeStyle = INK; if (mood === 'panic') { g.fillStyle = '#8a2a3a'; g.fill(); } g.stroke();
    }
  }};
};

// ---------- props ----------
/** market clutter: amphorae, baskets of fruit, crates, sacks */
export const clutter = (o: {seed?: number; n?: number} = {}): Painter => {
  const {seed = 1, n = 6} = o;
  return {id: `clutter:${seed}:${n}`, px: [n * 170, 360], draw: (g, w, h) => {
    const r = rng(seed); let x = 20;
    for (let i = 0; i < n; i++) {
      const k = Math.floor(r() * 4), base = h - 6;
      if (k === 0) { // amphora
        const s = 0.8 + r() * 0.4, hh = 250 * s, ww = 110 * s;
        g.beginPath(); g.moveTo(x + ww * 0.38, base - hh); g.lineTo(x + ww * 0.62, base - hh); g.lineTo(x + ww * 0.6, base - hh * 0.85);
        g.bezierCurveTo(x + ww * 1.05, base - hh * 0.7, x + ww * 0.95, base - hh * 0.15, x + ww * 0.55, base); g.lineTo(x + ww * 0.45, base);
        g.bezierCurveTo(x + ww * 0.05, base - hh * 0.15, x - ww * 0.05, base - hh * 0.7, x + ww * 0.4, base - hh * 0.85); g.closePath(); ink(g, pick(r, ['#c8703a', '#b8602e', '#d88a5a']), 6);
        g.beginPath(); g.moveTo(x + ww * 0.12, base - hh * 0.5); g.lineTo(x + ww * 0.88, base - hh * 0.5); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
        x += ww + 14;
      } else if (k === 1) { // basket of fruit
        const ww = 150; for (let j = 0; j < 7; j++) { blob(g, x + 22 + j * 18 + (j % 2) * 4, base - 92 - (j % 3) * 10, 20, 20); ink(g, pick(r, ['#e2a640', '#d0532f', '#9fb465', '#7a5aa0']), 4); }
        poly(g, [x, base - 90, x + ww, base - 90, x + ww - 16, base, x + 16, base]); ink(g, '#c8a060', 6);
        for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(x + 8, base - 90 + j * 22); g.lineTo(x + ww - 8, base - 90 + j * 22); g.lineWidth = 4; g.strokeStyle = 'rgba(36,23,38,.5)'; g.stroke(); }
        x += ww + 14;
      } else if (k === 2) { // crate
        const ww = 130 + r() * 30, hh = 100 + r() * 30; rect(g, x, base - hh, ww, hh); ink(g, '#8a5a32', 6); shade(g, x + 3, base - hh + 3, ww * 0.25, hh - 6);
        g.beginPath(); g.moveTo(x, base - hh); g.lineTo(x + ww, base); g.lineWidth = 6; g.strokeStyle = 'rgba(36,23,38,.6)'; g.stroke();
        x += ww + 14;
      } else { // sack
        const ww = 120; g.beginPath(); g.moveTo(x + 30, base - 150); g.quadraticCurveTo(x + 60, base - 135, x + 90, base - 150); g.quadraticCurveTo(x + ww + 10, base - 40, x + ww - 6, base); g.lineTo(x + 6, base); g.quadraticCurveTo(x - 10, base - 40, x + 30, base - 150); ink(g, '#d8c49a', 6);
        x += ww + 14;
      }
    }
  }};
};
/** grass tufts, rocks and small flowers: break up big empty floors */
export const tuft = (seed = 1, flowers = true): Painter => ({id: `tuft:${seed}:${flowers}`, px: [384, 192], draw: (g, w, h) => {
  const r = rng(seed);
  if (r() < 0.5) { g.beginPath(); g.moveTo(40, h - 4); g.quadraticCurveTo(60, h - 80, 130, h - 70); g.quadraticCurveTo(190, h - 60, 200, h - 4); g.closePath(); ink(g, '#a8a090', 5); shade(g, 44, h - 70, 40, 64, 0.18); }
  for (let i = 0; i < 14; i++) { const x = 120 + r() * 230, hh = 40 + r() * 70; g.beginPath(); g.moveTo(x - 8, h - 4); g.quadraticCurveTo(x + (r() - 0.5) * 30, h - hh, x + (r() - 0.5) * 20, h - hh - 10); g.quadraticCurveTo(x + 4, h - hh * 0.5, x + 8, h - 4); ink(g, i % 2 ? '#6f8f45' : '#86a552', 3); }
  if (flowers) for (let i = 0; i < 5; i++) { blob(g, 140 + r() * 200, h - 50 - r() * 70, 9, 9); ink(g, pick(r, ['#f2d040', '#f4f0f4', '#e86a8a']), 3); }
}});
/** a string of triangular flags (market bunting) */
export const bunting = (o: {seed?: number; n?: number; cols?: string[]} = {}): Painter => {
  const {seed = 1, n = 12, cols = ['#d0532f', '#f2c040', '#3f9a8c', '#efe0c0']} = o;
  return {id: `bunting:${seed}:${n}:${cols.join()}`, px: [n * 90, 200], draw: (g, w) => {
    g.beginPath(); g.moveTo(0, 20); g.quadraticCurveTo(w / 2, 90, w, 20); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = t * w, y = 20 + 4 * t * (1 - t) * 70; poly(g, [x - 30, y, x + 30, y, x, y + 80]); ink(g, cols[i % cols.length], 4); }
  }};
};

// ---------- 1920s manor (Pesta Kentut): night-interior backgrounds ----------
/** night manor palette: deep bottle-green damask, gold moulding, warm wood, ruby velvet, cold garden blue outside */
export type ManorPal = {wall: string; wallDark: string; trim: string; wood: string; curtain: string; night: string; nightLow: string; glow: string; stone: string};
export const PAL_MANOR: ManorPal = {wall: '#3e5849', wallDark: '#2c4034', trim: '#c9a23a', wood: '#5a3a2a', curtain: '#6a2636', night: '#182a4a', nightLow: '#2e4570', glow: '#f2c060', stone: '#8d8578'};
export const PAL_KITCHEN: ManorPal = {...PAL_MANOR, wall: '#e2d3b4', wallDark: '#c9b48e', trim: '#b98a4a', wood: '#7a5230', night: '#1a2a48', nightLow: '#33507e'};

/** one framed ancestor portrait (head = white ball, dark evening coat, gold frame, brass nameplate) */
const portrait = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, female: boolean, r: () => number, pal: ManorPal) => {
  rect(g, x - 9, y - 9, w + 18, h + 18); ink(g, pal.trim, 6);            // frame
  rect(g, x, y, w, h); g.fillStyle = '#2b3a34'; g.fill();
  g.save(); g.beginPath(); rect(g, x, y, w, h); g.clip();
  g.fillStyle = 'rgba(36,23,38,.35)'; g.fillRect(x, y, w, h);
  const cx = x + w / 2, hy = y + h * 0.36, hr = w * 0.19, coat = female ? '#5a2f4a' : '#233028';
  poly(g, [cx - w * 0.36, y + h, cx - w * 0.28, hy + hr * 1.1, cx + w * 0.28, hy + hr * 1.1, cx + w * 0.36, y + h]); ink(g, coat, 4);
  if (!female) { g.beginPath(); g.moveTo(cx, hy + hr * 0.6); g.lineTo(cx - w * 0.1, hy + hr * 2.0); g.lineTo(cx + w * 0.1, hy + hr * 2.0); g.closePath(); ink(g, '#f4ead6', 3); }
  blob(g, cx, hy, hr * 0.88, hr); ink(g, '#fdf9f6', 4);
  g.beginPath(); g.ellipse(cx, hy - hr * 0.34, hr * 0.92, hr * 0.62, 0, Math.PI, 0); ink(g, female ? (r() < 0.5 ? '#6a4a3a' : '#c8c0b8') : pick(r, ['#3a2a22', '#5a4a3a', '#b8b4b0']), 3);
  if (female && r() < 0.6) { blob(g, cx + hr * 0.8, hy - hr * 0.5, hr * 0.42, hr * 0.42); ink(g, '#c8b8a8', 3); }
  g.fillStyle = INK; blob(g, cx - hr * 0.3, hy + hr * 0.02, 3.4, 4.6); g.fill(); blob(g, cx + hr * 0.3, hy + hr * 0.02, 3.4, 4.6); g.fill();
  g.beginPath(); g.moveTo(cx - hr * 0.26, hy + hr * 0.46); g.quadraticCurveTo(cx, hy + hr * 0.58, cx + hr * 0.26, hy + hr * 0.46); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, y, w * 0.3, h);    // glass sheen
  g.restore();
  rect(g, x + w * 0.18, y + h * 0.86, w * 0.64, h * 0.11); ink(g, pal.trim, 3);   // nameplate
};
/** dark window: night garden, moon, hedge + tree silhouettes, mullions, velvet drapes */
const nightWindow = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, pal: ManorPal, drapes: boolean) => {
  rect(g, x, y, w, h); g.fillStyle = pal.night; g.fill();
  g.save(); g.beginPath(); rect(g, x, y, w, h); g.clip();
  g.fillStyle = pal.nightLow; g.fillRect(x, y + h * 0.52, w, h * 0.48);
  blob(g, x + w * 0.7, y + h * 0.24, w * 0.12, w * 0.12); ink(g, '#f4ead6', 4);           // moon
  g.fillStyle = pal.night; blob(g, x + w * 0.735, y + h * 0.215, w * 0.1, w * 0.1); g.fill(); // crescent notch
  g.fillStyle = '#0f1c30';
  for (let i = 0; i < 3; i++) { const tx = x + w * (0.15 + i * 0.3), th = h * (0.4 + (i % 2) * 0.16); poly(g, [tx - w * 0.11, y + h * 0.84, tx, y + h * 0.84 - th, tx + w * 0.11, y + h * 0.84]); g.fill(); }
  g.fillStyle = '#12233c'; g.fillRect(x, y + h * 0.82, w, h * 0.18);
  for (let i = 0; i < 16; i++) { blob(g, x + (i + 0.5) * (w / 16), y + h * 0.84, w * 0.05, h * 0.035); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x, y, w, h);
  g.lineWidth = 3; for (const u of [0.33, 0.66]) { g.beginPath(); g.moveTo(x + w * u, y); g.lineTo(x + w * u, y + h); g.stroke(); }
  for (const v of [0.45, 0.78]) { g.beginPath(); g.moveTo(x, y + h * v); g.lineTo(x + w, y + h * v); g.stroke(); }
  g.restore();
  rect(g, x - w * 0.06, y + h, w * 1.12, h * 0.035); ink(g, pal.trim, 4);                  // sill
  if (drapes) for (const s of [-1, 1]) {
    const dx = s < 0 ? x - w * 0.16 : x + w * 1.16;
    g.beginPath(); g.moveTo(dx, y - h * 0.06); g.quadraticCurveTo(dx - s * w * 0.1, y + h * 0.4, dx - s * w * 0.04, y + h * 1.12);
    g.lineTo(dx + s * w * 0.14, y + h * 1.12); g.quadraticCurveTo(dx + s * w * 0.1, y + h * 0.4, dx + s * w * 0.14, y - h * 0.06); g.closePath();
    ink(g, pal.curtain, 5); shade(g, dx - w * 0.03, y, w * 0.06, h * 1.12, 0.18);
    rect(g, dx - w * 0.2, y - h * 0.08, w * 0.42, h * 0.06); ink(g, pal.trim, 4);          // valance
  }
};
/** brass wall sconce with two candles and a warm flat glow */
const sconce = (g: CanvasRenderingContext2D, x: number, y: number, s: number, pal: ManorPal) => {
  g.fillStyle = 'rgba(242,192,96,.16)'; blob(g, x, y, s * 2.4, s * 2.4); g.fill();
  g.fillStyle = 'rgba(242,192,96,.22)'; blob(g, x, y, s * 1.4, s * 1.4); g.fill();
  g.beginPath(); g.moveTo(x, y + s * 0.3); g.quadraticCurveTo(x - s * 0.6, y + s * 0.2, x - s * 0.6, y - s * 0.4); g.moveTo(x, y + s * 0.3); g.quadraticCurveTo(x + s * 0.6, y + s * 0.2, x + s * 0.6, y - s * 0.4);
  g.lineWidth = s * 0.16; g.strokeStyle = INK; g.stroke(); g.lineWidth = s * 0.09; g.strokeStyle = pal.trim; g.stroke();
  for (const sx of [-0.6, 0.6]) { rect(g, x + s * sx - s * 0.1, y - s * 0.4 - s * 0.55, s * 0.2, s * 0.55); ink(g, '#f4ead6', 3);
    g.beginPath(); g.moveTo(x + s * sx, y - s * 0.95 - s * 0.28); g.quadraticCurveTo(x + s * sx + s * 0.14, y - s * 0.95 - s * 0.1, x + s * sx, y - s * 0.95 + s * 0.02);
    g.quadraticCurveTo(x + s * sx - s * 0.14, y - s * 0.95 - s * 0.1, x + s * sx, y - s * 0.95 - s * 0.28); ink(g, pal.glow, 2); }
};
/** dining hall panorama: damask wall, ancestors, moonlit windows, gold moulding, wainscot. Tiles seamlessly (Ring repeat). */
export const manorHall = (o: {seed?: number; pal?: ManorPal} = {}): Painter => {
  const {seed = 1, pal = PAL_MANOR} = o;
  return {id: `manorHall:${seed}:${pal.wall}`, px: [2048, 1024], draw: (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = pal.wall; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.05)';
    for (let y = 34; y < h * 0.72; y += 58) for (let x = (Math.round(y / 58) % 2) * 29; x < w; x += 58) { g.beginPath(); g.moveTo(x, y - 16); g.lineTo(x + 11, y); g.lineTo(x, y + 16); g.lineTo(x - 11, y); g.closePath(); g.fill(); }
    g.fillStyle = 'rgba(36,23,38,.22)'; g.fillRect(0, 0, w, h * 0.06);                 // ceiling shadow
    g.fillStyle = pal.wallDark; g.fillRect(0, h * 0.74, w, h * 0.26);                    // wainscot
    for (let x = 0; x < w; x += 132) { g.strokeStyle = 'rgba(36,23,38,.34)'; g.lineWidth = 4; g.strokeRect(x + 12, h * 0.775, 108, h * 0.175); }
    g.fillStyle = pal.trim; g.fillRect(0, h * 0.705, w, 9);
    g.fillStyle = pal.wood; g.fillRect(0, h * 0.722, w, 20);
    g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(0, h * 0.06, w, 5);
    const N = 7, cw = w / N;
    for (let i = 0; i < N; i++) {
      const cx = i * cw + cw / 2;
      if (i % 3 === 1) nightWindow(g, cx - cw * 0.26, h * 0.13, cw * 0.52, h * 0.46, pal, true);
      else if (i % 3 === 2) { portrait(g, cx - cw * 0.17, h * 0.15, cw * 0.34, h * 0.36, i % 2 === 0, r, pal); sconce(g, cx, h * 0.62, 26, pal); }
      else { portrait(g, cx - cw * 0.14, h * 0.17, cw * 0.28, h * 0.31, r() < 0.5, r, pal); sconce(g, cx, h * 0.62, 24, pal); }
    }
  }};
};
/** kitchen panorama: tiled wall, copper pots on shelves, hanging herbs, a moonlit window, a plate dresser */
export const kitchenWall = (o: {seed?: number; pal?: ManorPal} = {}): Painter => {
  const {seed = 2, pal = PAL_KITCHEN} = o;
  return {id: `kitchenWall:${seed}:${pal.wall}`, px: [2048, 768], draw: (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = pal.wall; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(36,23,38,.07)'; g.fillRect(0, 0, w, h * 0.16);
    const tw = 64, th = 52;
    for (let y = h * 0.30; y < h; y += th) for (let x = (Math.round(y / th) % 2) * tw / 2; x < w + tw; x += tw) { g.strokeStyle = 'rgba(36,23,38,.16)'; g.lineWidth = 2; g.strokeRect(x, y, tw, th); }
    g.fillStyle = pal.trim; g.fillRect(0, h * 0.285, w, 7);
    // shelves with copper
    for (const [sy, n] of [[h * 0.42, 7], [h * 0.62, 6]] as [number, number][]) {
      g.fillStyle = pal.wood; g.fillRect(0, sy, w * 0.62, 14); g.fillStyle = 'rgba(36,23,38,.3)'; g.fillRect(0, sy + 14, w * 0.62, 6);
      for (let i = 0; i < n; i++) {
        const x = w * 0.03 + i * (w * 0.58 / n), kind = i % 3;
        if (kind === 0) { g.beginPath(); g.ellipse(x + 30, sy - 22, 26, 22, 0, 0, Math.PI); g.lineTo(x + 8, sy); g.lineTo(x + 52, sy); g.closePath(); ink(g, '#c8703a', 4); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 34, sy - 40, 8, 34); }
        else if (kind === 1) { rect(g, x + 8, sy - 52, 34, 52); ink(g, pick(r, ['#d8c49a', '#a8c0a0', '#e2a640']), 4); rect(g, x + 6, sy - 58, 38, 8); ink(g, '#8a6a4a', 3); }
        else { g.beginPath(); g.arc(x + 28, sy - 24, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(x + 28, sy - 24, 20, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 3; g.strokeStyle = pal.trim; g.stroke(); }
      }
    }
    // hanging herb bundles + pan rail
    g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.02, h * 0.10); g.lineTo(w * 0.6, h * 0.10); g.stroke();
    for (let i = 0; i < 5; i++) { const x = w * 0.08 + i * w * 0.1; g.beginPath(); g.ellipse(x, h * 0.16, 18, 34, (i - 2) * 0.08, 0, 7); ink(g, pick(r, ['#6f8f45', '#8aa04a', '#5f7a3c']), 3); g.beginPath(); g.moveTo(x, h * 0.1); g.lineTo(x, h * 0.11); g.lineWidth = 3; g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = w * 0.64 + i * w * 0.06; g.beginPath(); g.moveTo(x, h * 0.1); g.lineTo(x, h * 0.17); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(x, h * 0.21, 20, 0, 7); ink(g, '#c8703a', 4); g.fillStyle = pal.wall; blob(g, x, h * 0.21, 13, 13); g.fill(); }
    nightWindow(g, w * 0.76, h * 0.14, w * 0.17, h * 0.34, pal, false);
    // dresser with plates (right)
    g.fillStyle = pal.wood; g.fillRect(w * 0.66, h * 0.56, w * 0.3, h * 0.42); g.fillStyle = 'rgba(36,23,38,.25)'; g.fillRect(w * 0.66, h * 0.56, w * 0.3, 10);
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(w * 0.7 + i * w * 0.07, h * 0.55, 24, 10, 0, Math.PI, 0); ink(g, '#efe4cc', 3); }
  }};
};
/** three servants (or guests) in livery holding trays: staff row that fills the back of a party shot */
export const servants = (o: {seed?: number; n?: number} = {}): Painter => {
  const {seed = 1, n = 3} = o;
  return {id: `servants:${seed}:${n}`, px: [n * 240, 560], draw: (g, w, h) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const cx = 120 + i * 240 + (r() - 0.5) * 30, s = 0.9 + r() * 0.16, foot = h - 6, bh = 200 * s, hr = 54 * s, top = foot - 66 * s - bh, hy = top - hr * 0.8;
      g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 9 * s;
      g.beginPath(); g.moveTo(cx - 18 * s, foot - 66 * s); g.lineTo(cx - 20 * s, foot); g.moveTo(cx + 18 * s, foot - 66 * s); g.lineTo(cx + 20 * s, foot); g.stroke();
      poly(g, [cx - 44 * s, top, cx + 44 * s, top, cx + 56 * s, top + bh, cx - 56 * s, top + bh]); ink(g, '#20202a', 6);
      poly(g, [cx - 16 * s, top + 8 * s, cx + 16 * s, top + 8 * s, cx + 10 * s, top + 74 * s, cx - 10 * s, top + 74 * s]); ink(g, '#f4f0e6', 4);   // shirt front
      poly(g, [cx - 14 * s, top + 2 * s, cx + 14 * s, top + 2 * s, cx, top + 26 * s]); ink(g, '#16161c', 4);   // bow tie
      for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(cx + s2 * 40 * s, top + 30 * s); g.lineTo(cx + s2 * 62 * s, top + 120 * s); g.lineWidth = 15 * s; g.strokeStyle = INK; g.stroke(); g.lineWidth = 11 * s; g.strokeStyle = '#20202a'; g.stroke(); }
      // tray with a glass
      g.beginPath(); g.ellipse(cx + 74 * s, top + 96 * s, 46 * s, 13 * s, 0, 0, 7); ink(g, pal_tray(), 4);
      g.beginPath(); g.moveTo(cx + 62 * s, top + 88 * s); g.lineTo(cx + 66 * s, top + 60 * s); g.lineTo(cx + 84 * s, top + 60 * s); g.lineTo(cx + 88 * s, top + 88 * s); g.closePath(); ink(g, '#cfe8f8', 3);
      blob(g, cx, hy, hr, hr * 1.05); ink(g, '#fdf9f6', 6);
      g.beginPath(); g.ellipse(cx, hy - hr * 0.5, hr * 0.96, hr * 0.56, 0, Math.PI, 0); ink(g, '#1e1a24', 5);
      g.fillStyle = INK; blob(g, cx - 16 * s, hy + 2, 6 * s, 8 * s); g.fill(); blob(g, cx + 16 * s, hy + 2, 6 * s, 8 * s); g.fill();
      g.beginPath(); g.moveTo(cx - 12 * s, hy + 30 * s); g.lineTo(cx + 12 * s, hy + 30 * s); g.lineWidth = 4 * s; g.strokeStyle = INK; g.stroke();
    }
  }};
};
const pal_tray = () => '#c9a23a';
/** kitchen clutter: stacked plates, tiered cake stand, mixing bowls (transparent background) */
export const plateStacks = (seed = 1): Painter => ({id: `plateStacks:${seed}`, px: [760, 470], draw: (g, w, h) => {
  const r = rng(seed);
  for (let s = 0; s < 2; s++) { const x = 120 + s * 190, n = 5 + s * 2, base = h - 10;
    for (let i = 0; i < n; i++) { const yy = base - i * 20; g.beginPath(); g.ellipse(x, yy, 78, 15, 0, 0, 7); ink(g, i % 2 ? '#efe4cc' : '#e2d4b8', 4); } }
  const cx = 470, base = h - 10;
  rect(g, cx - 14, base - 210, 28, 200); ink(g, '#8a6a4a', 4);                                 // stand stem
  g.beginPath(); g.ellipse(cx, base, 70, 18, 0, 0, 7); ink(g, '#c9a23a', 4);
  for (const [yy, rr] of [[base - 70, 86], [base - 140, 64]] as [number, number][]) {
    g.beginPath(); g.ellipse(cx, yy, rr, rr * 0.24, 0, 0, 7); ink(g, '#e8c878', 4);
    g.beginPath(); g.moveTo(cx - rr * 0.6, yy - 6); g.quadraticCurveTo(cx, yy - 66, cx + rr * 0.6, yy - 6); g.closePath(); ink(g, pick(r, ['#f4e0c8', '#d8a0a0', '#f2c8a0']), 4);
    g.beginPath(); g.arc(cx, yy - 66, 13, 0, 7); ink(g, '#c8463a', 3);
  }
  for (const [x, rr] of [[660, 44], [720, 34]] as [number, number][]) { g.beginPath(); g.ellipse(x, h - 22, rr, rr * 0.72, 0, Math.PI, 0); g.closePath(); ink(g, '#d8c49a', 4); }
}});
/** stone fireplace with a live fire: the warm anchor at the left end of the dining hall */
export const hearth = (seed = 1): Painter => ({id: `hearth:${seed}`, px: [680, 720], draw: (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = 'rgba(242,192,96,.14)'; blob(g, w * 0.5, h * 0.72, w * 0.44, h * 0.26); g.fill();
  rect(g, w * 0.08, h * 0.24, w * 0.84, h * 0.76); ink(g, '#8d8578', 7);                     // stone surround
  g.save(); g.beginPath(); rect(g, w * 0.08, h * 0.24, w * 0.84, h * 0.76); g.clip();
  for (let y = h * 0.24; y < h; y += 46) for (let x = w * 0.08 + ((y / 46) % 2) * 28; x < w; x += 58) { g.strokeStyle = 'rgba(36,23,38,.28)'; g.lineWidth = 3; g.strokeRect(x, y, 56, 44); }
  g.restore();
  rect(g, w * 0.05, h * 0.22, w * 0.9, h * 0.07); ink(g, '#a39a8a', 6);                      // mantel
  g.beginPath(); g.moveTo(w * 0.2, h * 0.36); g.lineTo(w * 0.2, h * 0.8); g.quadraticCurveTo(w * 0.5, h * 0.94, w * 0.8, h * 0.8); g.lineTo(w * 0.8, h * 0.36); g.arc(w * 0.5, h * 0.36, w * 0.3, 0, Math.PI, true); g.closePath();
  ink(g, '#1e1a24', 6);                                                                      // firebox
  for (let i = 0; i < 5; i++) { const x = w * 0.32 + i * w * 0.09; rect(g, x, h * 0.78 - (i % 2) * 10, w * 0.16, 22); ink(g, '#6a4a30', 4); }
  for (let i = 0; i < 6; i++) { const x = w * 0.36 + i * w * 0.055 + (r() - 0.5) * 12, fh = h * (0.12 + r() * 0.1);
    g.beginPath(); g.moveTo(x, h * 0.8); g.quadraticCurveTo(x - 26, h * 0.8 - fh * 0.6, x, h * 0.8 - fh); g.quadraticCurveTo(x + 26, h * 0.8 - fh * 0.5, x, h * 0.8); ink(g, i % 2 ? '#f2c060' : '#e8823a', 3); }
  for (let i = 0; i < 4; i++) { g.fillStyle = '#f2c060'; blob(g, w * (0.4 + i * 0.06), h * 0.36, 4, 4); g.fill(); }
}});

/** night street outside the manor (act 5 ending): deep blue sky + moon, a row of 1920s townhouses with warm lit windows,
 *  the manor gate with its two lamps; seen from inside a Ring so the ending exterior is never an empty black */
export const nightStreet = (seed = 1): Painter => ({id: `nightStreet:${seed}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0f1a36'); sky.addColorStop(0.7, '#25406e'); sky.addColorStop(1, '#3a5784');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,248,220,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.45, 3, 3); }
  g.beginPath(); g.arc(w * 0.62, h * 0.17, 46, 0, 7); g.fillStyle = '#f4ecd0'; g.fill();
  g.beginPath(); g.arc(w * 0.62 + 18, h * 0.17 - 8, 40, 0, 7); g.fillStyle = '#1b2c52'; g.fill();
  let x = 0;
  while (x < w) {
    const bw = 170 + r() * 160, bh = h * (0.32 + r() * 0.22), top = h - bh;
    const wall = ['#3a2e3e', '#2f3a4a', '#41303a', '#2c3442'][Math.floor(r() * 4)];
    rect(g, x, top, bw, bh); ink(g, wall, 5);
    g.beginPath(); g.moveTo(x - 6, top); g.lineTo(x + bw / 2, top - 40 - r() * 30); g.lineTo(x + bw + 6, top); g.closePath(); ink(g, '#22202c', 5);
    for (let yy = top + 30; yy < h - 70; yy += 70) for (let xx = x + 22; xx < x + bw - 40; xx += 52) {
      const lit = r() < 0.55; rect(g, xx, yy, 30, 40); ink(g, lit ? '#f2c060' : '#1e2236', 4);
      if (lit) { g.fillStyle = 'rgba(242,192,96,.18)'; g.fillRect(xx - 8, yy - 8, 46, 56); }
    }
    x += bw + 10 + r() * 30;
  }
  // the manor gate: two stone pillars, iron bars, two lamps
  const gx = w * 0.46, gw = 260;
  for (const s of [-1, 1]) { rect(g, gx + s * gw / 2 - 30, h * 0.5, 60, h * 0.5); ink(g, '#8d8578', 5); g.beginPath(); g.arc(gx + s * gw / 2, h * 0.47, 18, 0, 7); ink(g, '#f2c060', 4); }
  g.strokeStyle = '#1a1820'; g.lineWidth = 8; for (let bx = gx - gw / 2 + 40; bx < gx + gw / 2 - 30; bx += 26) { g.beginPath(); g.moveTo(bx, h * 0.6); g.lineTo(bx, h); g.stroke(); }
}});

// ---------- museum ----------
/** night museum walls: cool slate damask, same layout as manorHall (portraits, moonlit windows, sconces) */
export const PAL_MUSEUM: ManorPal = {wall: '#34465a', wallDark: '#263444', trim: '#c9a23a', wood: '#4a3226', curtain: '#5a2a3a', night: '#142440', nightLow: '#28406a', glow: '#f2c060', stone: '#9a948a'};
/** gallery exhibits on a transparent card: white busts on pedestals, a vase, velvet rope stanchions between them */
export const museumProps = (o: {seed?: number; n?: number} = {}): Painter => {
  const {seed = 1, n = 3} = o;
  return {id: `museumProps:${seed}:${n}`, px: [n * 300, 600], draw: (g, w, h) => {
    const r = rng(seed), foot = h - 8, posts: number[] = [];
    for (let i = 0; i < n; i++) {
      const cx = 150 + i * 300 + (r() - 0.5) * 40, ph = 250 + r() * 60, pw = 110;
      rect(g, cx - pw / 2, foot - ph, pw, ph); ink(g, '#d8d0c0', 6); shade(g, cx - pw / 2, foot - ph, pw * 0.3, ph, 0.18);
      rect(g, cx - pw / 2 - 12, foot - ph - 18, pw + 24, 20); ink(g, '#e8e2d6', 5);
      const top = foot - ph - 18;
      if (r() < 0.6) {   // bust: shoulders + ball head
        g.beginPath(); g.moveTo(cx - 70, top); g.quadraticCurveTo(cx - 64, top - 70, cx, top - 74); g.quadraticCurveTo(cx + 64, top - 70, cx + 70, top); g.closePath(); ink(g, '#efe8dc', 6);
        blob(g, cx, top - 120, 46, 50); ink(g, '#f6f1e8', 6);
        g.beginPath(); g.ellipse(cx, top - 140, 46, 30, 0, Math.PI, 0); ink(g, '#e2dacb', 4);
        g.fillStyle = 'rgba(36,23,38,.5)'; blob(g, cx - 14, top - 118, 5, 3); g.fill(); blob(g, cx + 14, top - 118, 5, 3); g.fill();
      } else {             // amphora vase
        g.beginPath(); g.moveTo(cx - 22, top); g.quadraticCurveTo(cx - 70, top - 60, cx - 30, top - 120); g.lineTo(cx - 20, top - 150); g.lineTo(cx + 20, top - 150); g.lineTo(cx + 30, top - 120);
        g.quadraticCurveTo(cx + 70, top - 60, cx + 22, top); g.closePath(); ink(g, pick(r, ['#c8603a', '#2f6f73', '#d8b040']), 6);
        g.fillStyle = INK; g.fillRect(cx - 48, top - 78, 96, 8);
      }
      posts.push(cx - pw / 2 - 40, cx + pw / 2 + 40);
    }
    // rope stanchions in front, ropes sag between pairs
    for (let i = 0; i < posts.length; i++) { const x = posts[i];
      rect(g, x - 6, foot - 120, 12, 120); ink(g, '#c9a23a', 4); blob(g, x, foot - 124, 11, 11); ink(g, '#d8b040', 4);
      if (i + 1 < posts.length) { g.beginPath(); g.moveTo(x, foot - 112); g.quadraticCurveTo((x + posts[i + 1]) / 2, foot - 60, posts[i + 1], foot - 112); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#8a2a3a'; g.stroke(); }
    }
  }};
};
/** afternoon street across from the café: warm facades with awnings, and the columned Museum Kota with its sign */
export const cafeStreet = (seed = 1): Painter => ({id: `cafeStreet:${seed}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#f2b878'); sky.addColorStop(0.6, '#f6d6a0'); sky.addColorStop(1, '#f8e4c0');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { blob(g, r() * w, h * (0.08 + r() * 0.2), 70 + r() * 60, 22 + r() * 10); g.fillStyle = 'rgba(255,246,230,.7)'; g.fill(); }
  const mx = w * 0.5, mw = 900, mt = h * 0.22;   // museum in the middle (Ring seam stays behind the camera)
  let x = 0;
  while (x < w) {
    if (x + 360 > mx - mw / 2 && x < mx + mw / 2) { x = mx + mw / 2 + 20; continue; }
    const bw = 220 + r() * 150, bh = h * (0.4 + r() * 0.25), top = h - bh;
    rect(g, x, top, bw, bh); ink(g, pick(r, ['#e2a640', '#d88a5a', '#efe0c4', '#c8463a', '#8fb0a0']), 5); shade(g, x, top, bw * 0.18, bh, 0.16);
    rect(g, x - 6, top - 16, bw + 12, 18); ink(g, '#f4ead6', 4);
    for (let yy = top + 30; yy < h - 170; yy += 80) for (let xx = x + 24; xx < x + bw - 44; xx += 60) { rect(g, xx, yy, 34, 48); ink(g, '#5a7a8a', 4); }
    const ac = pick(r, ['#c8352c', '#2f6f73', '#d8b040']);   // striped awning over the shop door
    for (let s = 0; s < 6; s++) { poly(g, [x + 10 + s * (bw - 20) / 6, h - 150, x + 10 + (s + 1) * (bw - 20) / 6, h - 150, x + 10 + (s + 1) * (bw - 20) / 6, h - 110, x + 10 + s * (bw - 20) / 6, h - 110]); ink(g, s % 2 ? '#f4ead6' : ac, 3); }
    x += bw + 14 + r() * 20;
  }
  // Museum Kota: steps, six columns, pediment, sign
  rect(g, mx - mw / 2, mt + 120, mw, h - mt - 120); ink(g, '#e8dcc4', 6);
  poly(g, [mx - mw / 2 - 30, mt + 120, mx, mt - 10, mx + mw / 2 + 30, mt + 120]); ink(g, '#efe4cc', 6);
  rect(g, mx - 230, mt + 132, 460, 70); ink(g, '#2f4a6a', 5);
  g.fillStyle = '#f4ead6'; g.font = '900 52px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MUSEUM KOTA', mx, mt + 168);
  for (let i = 0; i < 6; i++) { const cx = mx - mw / 2 + 80 + i * (mw - 160) / 5; rect(g, cx - 26, mt + 220, 52, h - mt - 300); ink(g, '#f6eedc', 5); shade(g, cx - 26, mt + 220, 16, h - mt - 300, 0.14); }
  rect(g, mx - 90, h - 250, 180, 170); ink(g, '#5a3a2a', 5);
  for (let s = 0; s < 3; s++) { rect(g, mx - mw / 2 - 20 - s * 20, h - 80 + s * 26, mw + 40 + s * 40, 26); ink(g, '#d8ccb0', 4); }
}});

// ---------- comic text (any episode) ----------
/** a comic balloon with text, sized from the text. kind 'say' = speech balloon with a tail at the bottom left,
 *  'think' = cloud with trailing puffs, 'sfx' = tilted sound-effect lettering on a jagged burst (TOK, GLUK, KLENTENG).
 *  Lines split on '\n'. Use with <Bubble> (layer2d.tsx), which keeps it unlit so it reads in a night scene. */
export const bubble = (text: string, kind: 'say' | 'think' | 'sfx' = 'say'): Painter => {
  const lines = text.split('\n'), n = Math.max(...lines.map((l) => l.length)), fs = kind === 'sfx' ? 120 : 62;
  const tw = Math.min(1500, n * fs * 0.66 + (kind === 'sfx' ? 140 : 110)), th = lines.length * fs * 1.12 + (kind === 'sfx' ? 120 : 80);
  const tail = kind === 'sfx' ? 0 : 110;
  return {id: `bubble:${kind}:${text}`, px: [Math.ceil(tw + 40), Math.ceil(th + tail + 40)], draw: (g, w, h) => {
    const cx = w / 2, cy = 20 + th / 2, rx = tw / 2, ry = th / 2;
    if (kind === 'say') {
      g.beginPath(); g.moveTo(cx - rx * 0.45, cy + ry * 0.7); g.lineTo(cx - rx * 0.62, h - 14); g.lineTo(cx - rx * 0.15, cy + ry * 0.8); g.closePath(); ink(g, '#fffaf0', 8);
      blob(g, cx, cy, rx, ry); ink(g, '#fffaf0', 8);
      g.beginPath(); g.moveTo(cx - rx * 0.43, cy + ry * 0.62); g.lineTo(cx - rx * 0.17, cy + ry * 0.72); g.lineWidth = 14; g.strokeStyle = '#fffaf0'; g.stroke();
    } else if (kind === 'think') {
      [[0.22, 0.75, 30], [0.12, 0.9, 18]].forEach(([fx, fy, rr]) => { blob(g, cx - rx * (1 - fx) + rx * 0.2, cy + ry + tail * fy - 20, rr, rr * 0.8); ink(g, '#fffaf0', 6); });
      g.beginPath(); const k = 11;
      for (let i = 0; i <= k; i++) { const a = (i / k) * Math.PI * 2, b = ((i + 0.5) / k) * Math.PI * 2;
        const px = cx + Math.cos(a) * rx * 0.92, py = cy + Math.sin(a) * ry * 0.9;
        if (i === 0) g.moveTo(px, py); else g.quadraticCurveTo(cx + Math.cos(b - Math.PI / k) * rx * 1.12, cy + Math.sin(b - Math.PI / k) * ry * 1.16, px, py); }
      g.closePath(); ink(g, '#fffaf0', 8);
    } else {
      g.beginPath(); const k = 14;
      for (let i = 0; i < k * 2; i++) { const a = (i / (k * 2)) * Math.PI * 2, rr = i % 2 ? 0.78 : 1.0; g.lineTo(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr * 1.05); }
      g.closePath(); ink(g, '#ffd84a', 8);
    }
    g.save(); g.translate(cx, cy); if (kind === 'sfx') g.rotate(-0.08);
    g.font = `900 ${fs}px "Archivo Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    lines.forEach((l, i) => { const y = (i - (lines.length - 1) / 2) * fs * 1.1;
      if (kind === 'sfx') { g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(l, 0, y); g.fillStyle = '#e8402e'; g.fillText(l, 0, y); }
      else { g.fillStyle = INK; g.fillText(l, 0, y); } });
    g.restore();
  }};
};

// ---------- modern Jakarta ----------
/** Jakarta skyline Ring: glass towers, a Monas-like obelisk, billboards, rooftop water tanks. night=true for the evening. */
export const jakartaSkyline = (seed = 1, night = false, signs: string[] = ['SALE', 'DISKON', 'NATAL', 'PROMO']): Painter => ({id: `jakartaSkyline:v2:${seed}:${night}:${signs.join('')}`, px: [4096, 1024], draw: (g, w, h) => {   // signs: the shop signs
  const r = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, h);
  if (night) { sky.addColorStop(0, '#141c44'); sky.addColorStop(1, '#5a3a72'); } else { sky.addColorStop(0, '#3a88d8'); sky.addColorStop(0.7, '#a8d4f0'); sky.addColorStop(1, '#f6e2c0'); }
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (!night) for (let i = 0; i < 7; i++) { blob(g, r() * w, h * (0.06 + r() * 0.18), 80 + r() * 70, 24 + r() * 12); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); }
  const mx = w * 0.62;   // the obelisk with its gold flame
  rect(g, mx - 30, h * 0.18, 60, h * 0.6); ink(g, '#f1ece0', 5); poly(g, [mx - 34, h * 0.18, mx, h * 0.1, mx + 34, h * 0.18]); ink(g, '#f1ece0', 5);
  blob(g, mx, h * 0.08, 22, 30); ink(g, '#e2b030', 4); rect(g, mx - 120, h * 0.74, 240, h * 0.06); ink(g, '#e8e0cc', 5);
  let x = 0;
  while (x < w) {
    if (x + 300 > mx - 150 && x < mx + 150) { x = mx + 160; continue; }
    const bw = 140 + r() * 200, bh = h * (0.3 + r() * 0.5), top = h - bh;
    const col = pick(r, night ? ['#2e3a5e', '#3a4670', '#283456'] : ['#7aa0b8', '#9ab8c8', '#e2d8c4', '#c8a070', '#8a9aa8']);
    rect(g, x, top, bw, bh); ink(g, col, 5); shade(g, x, top, bw * 0.2, bh, 0.16);
    for (let yy = top + 24; yy < h - 40; yy += 46) for (let xx = x + 16; xx < x + bw - 26; xx += 34) {
      rect(g, xx, yy, 18, 26); g.fillStyle = night ? (r() > 0.45 ? '#f2c060' : '#1c2440') : 'rgba(240,250,255,.55)'; g.fill();
    }
    if (r() > 0.6) { rect(g, x + bw * 0.3, top - 40, 46, 40); ink(g, '#8a8a90', 4); }   // rooftop water tank
    if (r() > 0.7) { const bx = x + 20, by = top + 30; rect(g, bx, by, bw - 40, 70); ink(g, pick(r, ['#c8352c', '#2f6f73', '#e2a640']), 4);
      g.fillStyle = '#f4ead6'; g.font = '900 40px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pick(r, signs), bx + (bw - 40) / 2, by + 36); }
    x += bw + 10 + r() * 30;
  }
}});

/** mall atrium Ring: two floors of shop fronts with fake-snow windows, garlands and fairy lights */
export const mallAtrium = (seed = 1): Painter => ({id: `mallAtrium:${seed}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = '#f2ead8'; g.fillRect(0, 0, w, h);
  for (const [y0, y1] of [[h * 0.08, h * 0.46], [h * 0.54, h * 0.96]]) {
    rect(g, 0, y1, w, 16); ink(g, '#c9b48e', 4);
    let x = 10;
    while (x < w) {
      const bw = 300 + r() * 160; rect(g, x, y0, bw, y1 - y0); ink(g, pick(r, ['#e8dfcc', '#dcd2bc', '#f4ead6']), 5);
      rect(g, x + 10, y0 + 10, bw - 20, 54); ink(g, pick(r, ['#c8352c', '#2f6f73', '#2f4a6a', '#8a3a5a']), 4);
      g.fillStyle = '#f4ead6'; g.font = '900 34px "Archivo Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(pick(r, ['TOKO MAINAN', 'KUE & ROTI', 'BUSANA', 'SEPATU', 'BUKU', 'ELEKTRONIK']), x + bw / 2, y0 + 38);
      const wy = y0 + 80, wh = y1 - y0 - 100; rect(g, x + 24, wy, bw - 48, wh); ink(g, '#bcd8e8', 4);
      g.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { blob(g, x + 30 + r() * (bw - 60), wy + r() * wh, 4 + r() * 5, 4 + r() * 5); g.fill(); }   // painted fake snow
      blob(g, x + bw / 2, wy + wh, (bw - 60) / 2, 22); g.fillStyle = '#ffffff'; g.fill();
      x += bw + 8;
    }
    for (let x2 = 0; x2 < w; x2 += 60) { blob(g, x2, y0 - 6 + Math.sin(x2 * 0.02) * 6, 7, 7); ink(g, pick(r, ['#f2c060', '#e04a3a', '#5ab06a', '#4a8ad8']), 2); }
  }
}});

/** living room wall Ring: patterned wall, window with the city, family photos, a calendar, fairy lights, curtains */
export const homeWall = (seed = 1, night = false): Painter => ({id: `homeWall:v2:${seed}:${night}`, px: [4096, 1024], draw: (g, w, h) => {
  // v2: deep Christmas palette - bottle-green
  // damask wallpaper, dark wood wainscot, crimson curtains, gold frames, a garland with fairy lights, Jakarta in the windows
  const r = rng(seed);
  g.fillStyle = night ? '#1f4a3a' : '#2f6a4e'; g.fillRect(0, 0, w, h);
  g.fillStyle = night ? 'rgba(255,230,160,.07)' : 'rgba(255,240,190,.10)';
  for (let y = 40; y < h * 0.7; y += 120) for (let x = (y / 120 % 2) * 60; x < w; x += 120) { g.beginPath(); g.ellipse(x, y, 22, 34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y, 34, 12, 0, 0, 7); g.fill(); }
  rect(g, 0, h * 0.7, w, h * 0.3); ink(g, '#4a2a18', 5);
  for (let x = 30; x < w; x += 220) { rect(g, x, h * 0.74, 180, h * 0.2); ink(g, '#5c3820', 4); }
  rect(g, 0, h * 0.69, w, 18); ink(g, '#c89a3a', 3);
  for (let k = 0; k < 2; k++) {
    const wx = w * (0.18 + k * 0.5), ww = 520, wy = h * 0.16, wh = h * 0.42;
    rect(g, wx, wy, ww, wh); ink(g, night ? '#1a2350' : '#8cc4e8', 6);
    for (let i = 0; i < 6; i++) { const bx = wx + 20 + i * 80, bh = 60 + r() * 150; rect(g, bx, wy + wh - bh, 60, bh); ink(g, night ? '#2c3666' : '#b8cad8', 3);
      if (night) for (let q = 0; q < 6; q++) { rect(g, bx + 10 + (q % 2) * 24, wy + wh - bh + 14 + Math.floor(q / 2) * 30, 12, 14); g.fillStyle = '#f2c860'; g.fill(); } }
    rect(g, wx + ww / 2 - 4, wy, 8, wh); ink(g, '#f4ead6', 3); rect(g, wx, wy + wh / 2 - 4, ww, 8); ink(g, '#f4ead6', 3);
    poly(g, [wx - 80, wy - 30, wx + 50, wy - 30, wx + 20, wy + wh + 60, wx - 90, wy + wh + 60]); ink(g, '#9a1c26', 5);
    poly(g, [wx + ww - 50, wy - 30, wx + ww + 80, wy - 30, wx + ww + 90, wy + wh + 60, wx + ww - 20, wy + wh + 60]); ink(g, '#9a1c26', 5);
    rect(g, wx - 100, wy - 44, ww + 200, 18); ink(g, '#c89a3a', 3);
  }
  for (let i = 0; i < 5; i++) { const fx = w * (0.02 + r() * 0.1) + i * 760 + 260, fy = h * (0.2 + r() * 0.15);
    rect(g, fx - 10, fy - 10, 140, 170); ink(g, '#c89a3a', 6); rect(g, fx, fy, 120, 150); ink(g, pick(r, ['#e8c8a0', '#c8d8e8', '#f0d8c0']), 3);
    blob(g, fx + 60, fy + 60, 26, 30); ink(g, pick(r, ['#7a4a2a', '#3a2a22']), 2); rect(g, fx + 30, fy + 95, 60, 55); ink(g, pick(r, ['#c8352c', '#2f4a8a', '#e2a640']), 2); }
  for (let x = 0; x < w; x += 40) { const y = h * 0.06 + Math.sin(x * 0.012) * 18; blob(g, x, y, 22, 14); ink(g, '#1f5a2e', 2);
    if (x % 80 === 0) { blob(g, x + 6, y + 14, 8, 8); ink(g, pick(r, ['#ffd860', '#ff5a4a', '#7ae07a', '#6ab0ff']), 2); } }
}});

/** old Jakarta harbour Ring: grey-green water, rows of painted pinisi schooners, warehouses, a sunny haze */
export const harborKelapa = (seed = 1): Painter => ({id: `harborKelapa:v2:${seed}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, h * 0.6); sky.addColorStop(0, '#9cc8e4'); sky.addColorStop(1, '#f0e6cc');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  let x = 0; while (x < w) { const bw = 260 + r() * 200, bh = h * (0.12 + r() * 0.12); rect(g, x, h * 0.55 - bh, bw, bh); ink(g, pick(r, ['#d8c8a8', '#c8a070', '#e8dcc4']), 4); x += bw + 30; }
  rect(g, 0, h * 0.55, w, h * 0.45); ink(g, '#1f7a8a', 0);
  for (let i = 0; i < 9; i++) {
    const bx = i * (w / 9) + r() * 120, by = h * (0.62 + r() * 0.12), bw = 300 + r() * 120;
    poly(g, [bx, by, bx + bw, by, bx + bw - 60, by + 70, bx + 50, by + 70]); ink(g, pick(r, ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a', '#f4ead6']), 5);
    rect(g, bx + 20, by - 12, bw - 40, 14); ink(g, '#f4ead6', 3);
    for (const m of [0.35, 0.65]) { rect(g, bx + bw * m - 5, by - 260, 10, 250); ink(g, '#5a3a2a', 3); poly(g, [bx + bw * m + 6, by - 250, bx + bw * m + 120, by - 120, bx + bw * m + 6, by - 120]); ink(g, '#f4ead6', 3); }
  }
  for (let i = 0; i < 40; i++) { rect(g, r() * w, h * (0.6 + r() * 0.38), 40 + r() * 60, 4); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); }
}});

/** sky Ring for the balloon climb: cloud banks; k 0 = warm low sky, 1 = cold high sky inside the cloud */
export const cloudSky = (seed = 1, k = 0): Painter => ({id: `cloudSky:v2:${seed}:${k}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, h);
  // v2: a deep sky and two-tone clouds (sunlit cream tops, cool blue-grey bellies)
  sky.addColorStop(0, k > 0.5 ? '#2c4a9a' : '#2a78cc'); sky.addColorStop(0.6, k > 0.5 ? '#6a86c8' : '#68aee8'); sky.addColorStop(1, k > 0.5 ? '#b6c4e6' : '#bfe2f6');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const cx = r() * w, cy = h * (0.2 + r() * 0.75), s = 90 + r() * 160;
    for (let j = 0; j < 5; j++) { blob(g, cx + (j - 2) * s * 0.45, cy - Math.sin(j / 4 * Math.PI) * s * 0.35 + s * 0.12, s * 0.55, s * 0.36); ink(g, k > 0.5 ? '#9aa6d0' : '#a8bcd8', 0); }
    for (let j = 0; j < 5; j++) { blob(g, cx + (j - 2) * s * 0.45, cy - Math.sin(j / 4 * Math.PI) * s * 0.35, s * 0.52, s * 0.34); ink(g, k > 0.5 ? '#e8ecf8' : '#fff6e4', 4); } }
}});

/** modern room clutter card: a bookcase with books, a potted plant and a fan (present-day interiors) */
export const shelf = (seed = 1): Painter => ({id: `shelf:${seed}`, px: [640, 720], draw: (g, w, h) => {
  const r = rng(seed);
  rect(g, 30, 60, 340, 640); ink(g, '#7a5230', 7); shade(g, 30, 60, 60, 640, 0.18);
  for (let y = 150; y < 700; y += 140) { rect(g, 40, y, 320, 14); ink(g, '#5a3a22', 4);
    let x = 52; while (x < 340) { const bw = 18 + r() * 22, bh = 60 + r() * 50; rect(g, x, y - bh, bw, bh); ink(g, pick(r, ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a', '#f4ead6', '#8a3a5a']), 3); x += bw + 4; } }
  poly(g, [430, 560, 560, 560, 540, 700, 450, 700]); ink(g, '#c87a5a', 6);
  for (let i = 0; i < 7; i++) { const a = -2.6 + i * 0.35; blob(g, 495 + Math.cos(a) * 70, 500 + Math.sin(a) * 90, 30, 60); ink(g, i % 2 ? '#4f8a4a' : '#5aa05a', 4); }
}});

/** detective-office clutter: stacked case-file boxes, a coat stand with a spare fedora, a floor lamp, a corkboard of clues */
export const officeStuff = (seed = 1): Painter => ({id: `officeStuff:${seed}`, px: [1024, 720], draw: (g, w, h) => {
  const r = rng(seed), base = h - 8;
  // corkboard with pinned notes and red string
  rect(g, 560, 40, 420, 280); ink(g, '#c89a5a', 8); shade(g, 560, 40, 60, 280, 0.15);
  const pins: [number, number][] = [];
  for (let i = 0; i < 6; i++) { const x = 590 + (i % 3) * 125 + r() * 20, y = 70 + Math.floor(i / 3) * 120 + r() * 20; rect(g, x, y, 90, 70); ink(g, pick(r, ['#fbf6e8', '#f2e27a', '#bfe0f0']), 4); pins.push([x + 45, y + 6]); }
  g.strokeStyle = '#c8352c'; g.lineWidth = 4; g.beginPath(); pins.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  pins.forEach(([x, y]) => { blob(g, x, y, 8, 8); ink(g, '#c8352c', 3); });
  // file boxes
  for (let i = 0; i < 4; i++) { const x = 40 + (i % 2) * 150 + (i > 1 ? 70 : 0), y = base - 120 - (i > 1 ? 120 : 0); rect(g, x, y, 140, 120); ink(g, i % 2 ? '#b8905a' : '#c8a06a', 6); shade(g, x + 3, y + 3, 30, 114, 0.15); rect(g, x + 40, y + 40, 60, 30); ink(g, '#fbf6e8', 3); }
  // coat stand + spare red fedora + scarf
  g.strokeStyle = INK; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(470, base); g.lineTo(470, 230); g.moveTo(420, base); g.lineTo(520, base); g.stroke();
  g.lineWidth = 10; g.beginPath(); g.moveTo(470, 260); g.lineTo(430, 230); g.moveTo(470, 260); g.lineTo(510, 230); g.stroke();
  blob(g, 470, 222, 70, 16); ink(g, '#c8352c', 5); poly(g, [430, 220, 445, 165, 495, 165, 510, 220]); ink(g, '#c8352c', 5); rect(g, 437, 200, 66, 12); ink(g, INK, 2);
  poly(g, [455, 270, 490, 270, 500, 420, 478, 420]); ink(g, '#2f6f73', 5);
  // floor lamp
  g.lineWidth = 9; g.beginPath(); g.moveTo(880, base); g.lineTo(880, 420); g.moveTo(840, base); g.lineTo(920, base); g.stroke();
  poly(g, [830, 420, 930, 420, 905, 350, 855, 350]); ink(g, '#f2c060', 6);
}});

/** a row of terracotta pots with leafy plants and a watering can: terraces, yards, roofs */
export const potPlants = (seed = 1, n = 5): Painter => ({id: `potPlants:${seed}:${n}`, px: [n * 200, 360], draw: (g, w, h) => {
  const r = rng(seed), base = h - 6;
  for (let i = 0; i < n; i++) {
    const cx = 100 + i * 200 + (r() - 0.5) * 30, s = 0.75 + r() * 0.4, ph = 120 * s, pw = 110 * s;
    const lc = pick(r, ['#4f8a4a', '#5aa05a', '#3f7a3a', '#6aaa4a']);
    for (let j = 0; j < 7; j++) { const a = -2.9 + j * 0.42; blob(g, cx + Math.cos(a) * 60 * s, base - ph - 40 * s + Math.sin(a) * 80 * s, 24 * s, 52 * s); ink(g, j % 2 ? lc : '#7aba5a', 4); }
    if (r() < 0.4) for (let j = 0; j < 3; j++) { blob(g, cx + (j - 1) * 34 * s, base - ph - 70 * s - (j % 2) * 30 * s, 13 * s, 13 * s); ink(g, pick(r, ['#e2506a', '#f2c060', '#f4ead6']), 3); }
    poly(g, [cx - pw / 2, base - ph, cx + pw / 2, base - ph, cx + pw * 0.38, base, cx - pw * 0.38, base]); ink(g, pick(r, ['#c8703a', '#b8602e', '#d88a5a']), 6);
    rect(g, cx - pw / 2 - 6, base - ph - 4, pw + 12, 20 * s); ink(g, '#b05a30', 5); shade(g, cx - pw * 0.45, base - ph + 18, pw * 0.2, ph - 20, 0.15);
  }
}});
