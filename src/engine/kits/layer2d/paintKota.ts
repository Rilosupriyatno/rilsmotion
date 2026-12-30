// ENGINE kit layer2d/paintKota: painters for small-town Indonesia:
// a traditional market, a small railway station, a train carriage wall, and a kampung street. Same house style as
// paint2d.ts: flat colour, a shade band on the left, ink outlines, seeded so every render is identical.
import type {Painter} from './layer2d';

const INK = '#241726';
const FONT = '"Archivo Black", Impact, sans-serif';
const rng = (seed: number) => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 9301 + 49297) % 233280) / 233280; };
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const ink = (g: CanvasRenderingContext2D, fill: string, lw = 6) => { g.fillStyle = fill; g.fill(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); };
const shade = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k = 0.22) => { g.fillStyle = `rgba(36,23,38,${k})`; g.fillRect(x, y, w, h); };
const rect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { g.beginPath(); g.rect(x, y, w, h); };
const poly = (g: CanvasRenderingContext2D, pts: number[]) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); };
const blob = (g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); };
const sky = (g: CanvasRenderingContext2D, w: number, h: number, r: () => number, dusk = false) => {
  const s = g.createLinearGradient(0, 0, 0, h);
  if (dusk) { s.addColorStop(0, '#5a5a9a'); s.addColorStop(0.6, '#e89a7a'); s.addColorStop(1, '#f4d0a0'); } else { s.addColorStop(0, '#8fc4ec'); s.addColorStop(0.7, '#cfe6f2'); s.addColorStop(1, '#f4ead6'); }
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { blob(g, r() * w, h * (0.06 + r() * 0.16), 80 + r() * 60, 22 + r() * 10); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); }
};
const sign = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, text: string, bg: string, fg = '#f4ead6') => {
  rect(g, x, y, w, h); ink(g, bg, 5);
  g.fillStyle = fg; g.font = `900 ${Math.round(h * 0.55)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + w / 2, y + h / 2 + 2);
};
/** a row of small ball-headed people (back rows of a crowd) along y = base */
const folk = (g: CanvasRenderingContext2D, r: () => number, x0: number, x1: number, base: number, s: number) => {
  for (let x = x0; x < x1; x += s * (0.9 + r() * 0.8)) {
    const hh = s * (1.6 + r() * 0.4), c = pick(r, ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a', '#f4ead6', '#8a3a5a', '#5aa05a']);
    rect(g, x - s * 0.32, base - hh * 0.62, s * 0.64, hh * 0.62); ink(g, c, 4);
    blob(g, x, base - hh * 0.75, s * 0.3, s * 0.3); ink(g, '#f4ead6', 4);
  }
};

/** traditional market Ring: rows of stalls under striped tin awnings, hanging goods, shoppers behind */
export const pasarRow = (seed = 1): Painter => ({id: `pasarRow:${seed}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  sky(g, w, h, r);
  rect(g, 0, h * 0.2, w, h * 0.8); ink(g, '#d8c8a8', 5);   // the market hall wall
  for (let x = 0; x < w; x += 220) { rect(g, x, h * 0.2, 24, h * 0.8); ink(g, '#8a7a68', 4); }
  sign(g, w * 0.4, h * 0.06, 700, 110, 'PASAR RAYA', '#2f6f73');
  let x = 20;
  while (x < w - 200) {
    const sw = 260 + r() * 120, top = h * (0.42 + r() * 0.05), aw = pick(r, ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a']);
    for (let i = 0; i < 6; i++) { poly(g, [x + (i * sw) / 6, top, x + ((i + 1) * sw) / 6, top, x + ((i + 1) * sw) / 6 + 8, top + 60, x + (i * sw) / 6 + 8, top + 60]); ink(g, i % 2 ? aw : '#f4ead6', 4); }
    rect(g, x + 10, top + 60, sw - 20, h - top - 60); ink(g, '#b08a62', 5); shade(g, x + 10, top + 60, (sw - 20) * 0.2, h - top - 60, 0.16);
    for (let i = 0; i < 5; i++) { const gx = x + 30 + r() * (sw - 60), gy = top + 70 + r() * 30; g.beginPath(); g.moveTo(gx, top + 60); g.lineTo(gx, gy); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      blob(g, gx, gy + 18, 16, 20); ink(g, pick(r, ['#e2a640', '#c8352c', '#7aa040', '#f2c040']), 3); }   // hanging bananas, chillies, bags
    for (let i = 0; i < 6; i++) { blob(g, x + 30 + i * (sw - 60) / 5, h * 0.86, 26, 16); ink(g, pick(r, ['#5aa05a', '#e2a640', '#c8352c', '#8a5a32']), 4); }   // baskets on the counter
    x += sw + 30 + r() * 30;
  }
  folk(g, r, 40, w - 40, h * 0.98, 46);
}});

/** small railway station Ring: platform canopy on posts, a name board, a parked carriage behind */
export const stationHall = (seed = 1, dusk = false): Painter => ({id: `stationHall:${seed}:${dusk}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  sky(g, w, h, r, dusk);
  for (let x = 0; x < w; x += 140) { rect(g, x, h * 0.5 - r() * 120, 120, 400); ink(g, pick(r, ['#9ab8c8', '#e2d8c4', '#c8a070']), 4); }   // town behind
  rect(g, 0, h * 0.5, w, h * 0.3); ink(g, '#e8ddc4', 5);   // the station building
  for (let x = 60; x < w; x += 260) { poly(g, [x, h * 0.8, x, h * 0.58, x + 50, h * 0.52, x + 100, h * 0.58, x + 100, h * 0.8]); ink(g, '#5a7a9a', 4); }   // arched windows
  rect(g, 0, h * 0.78, w, h * 0.22); ink(g, '#3a4a6a', 5);   // a carriage at the far platform
  for (let x = 40; x < w; x += 150) { rect(g, x, h * 0.81, 100, 60); g.fillStyle = '#cfe6f2'; g.fill(); }
  rect(g, 0, h * 0.92, w, 14); g.fillStyle = '#e2a640'; g.fill();
  rect(g, 0, h * 0.3, w, 50); ink(g, '#c8352c', 5);   // canopy edge
  for (let x = 0; x < w; x += 400) { rect(g, x + 180, h * 0.3, 28, h * 0.7); ink(g, '#8a8e98', 4); }
  sign(g, w * 0.3, h * 0.38, 760, 110, 'STASIUN KOTA', '#2f4a6a');
  sign(g, w * 0.72, h * 0.4, 360, 80, 'JALUR 1', '#f4ead6', INK);
  folk(g, r, 60, w - 60, h * 0.99, 40);
}});

/** carriage interior Ring: the wall with a row of windows; `land` scrolls the green landscape past (0..1 wraps) */
export const trainWall = (seed = 1, dusk = false): Painter => ({id: `trainWall:${seed}:${dusk}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  sky(g, w, h, r, dusk);
  for (let x = -100; x < w + 100; x += 180) { blob(g, x, h * 0.55, 140, 60 + r() * 30); ink(g, pick(r, ['#5aa05a', '#4f8a3a', '#7aa040']), 4); }   // rice fields and trees
  rect(g, 0, h * 0.6, w, h * 0.4); ink(g, '#8aba5a', 4);
  // the wall: everything except the windows
  g.fillStyle = '#e8e0cc';
  g.beginPath(); g.rect(0, 0, w, h);
  for (let x = 120; x < w - 300; x += 520) { g.roundRect(x, h * 0.22, 380, h * 0.4, 40); }
  g.fill('evenodd'); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  rect(g, 0, h * 0.7, w, h * 0.3); ink(g, '#2f6f73', 5);   // lower panel
  rect(g, 0, h * 0.12, w, 30); ink(g, '#b8b2a6', 4);   // luggage rack
  for (let x = 120; x < w - 300; x += 520) sign(g, x + 110, h * 0.08, 160, 40, 'KA', '#c8352c');
}});

/** kampung street Ring: low houses with tiled roofs, a warung, power poles and wires, potted plants */
export const kampungStreet = (seed = 1, dusk = false): Painter => ({id: `kampungStreet:${seed}:${dusk}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed);
  sky(g, w, h, r, dusk);
  let x = 0;
  while (x < w) {
    const bw = 300 + r() * 160, top = h * (0.4 + r() * 0.1), wall = pick(r, ['#f1e8d6', '#e8d0a0', '#bcd8c8', '#f0c8b0', '#d8e0f0']);
    poly(g, [x - 20, top, x + bw / 2, top - 120, x + bw + 20, top]); ink(g, pick(r, ['#c8603a', '#b8502e', '#8a4a3a']), 5);
    rect(g, x, top, bw, h - top); ink(g, wall, 5); shade(g, x, top, bw * 0.18, h - top, 0.14);
    rect(g, x + bw * 0.12, top + 60, bw * 0.3, 110); ink(g, '#5a7a9a', 4);   // window
    rect(g, x + bw * 0.55, top + 50, bw * 0.24, h - top - 50); ink(g, pick(r, ['#8a5a32', '#2f6f73', '#6a4526']), 4);   // door
    if (r() > 0.65) sign(g, x + 20, top + 10, bw - 40, 46, pick(r, ['WARUNG', 'PULSA', 'BENGKEL', 'JAHIT']), pick(r, ['#c8352c', '#2f6f73', '#e2a640']));
    x += bw + 16;
  }
  for (let px = 200; px < w; px += 700) { rect(g, px, h * 0.08, 18, h * 0.92); ink(g, '#6a6a70', 3); }
  g.beginPath(); for (let px = 200; px < w - 700; px += 700) { g.moveTo(px + 9, h * 0.1); g.quadraticCurveTo(px + 359, h * 0.2, px + 709, h * 0.1); } g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
}});

/** kampung street Ring to the scale of the cast (a door 1.9 m, eaves 2.9 m; on 10 m of Ring height = 102 px per metre): houses with a plinth, a porch
 *  shadow, shutters and roof tiles, trees and a paler second row behind them. Before it the doors were 4.5 m high and the street read as a fence of panels */
export const kampungRow = (seed = 1, dusk = false): Painter => ({id: `kampungRow:${seed}:${dusk}`, px: [4096, 1024], draw: (g, w, h) => {
  const r = rng(seed), m = h / 10, mx = m * 1.26, y = (metres: number) => h - metres * m;   // mx: 2 repeats over 65 m of arc
  sky(g, w, h, r, dusk);
  // far row: roofs and trees, paler, thin ink
  for (let x = -80; x < w + 80; x += 170 + r() * 150) { const t = 3.6 + r() * 1.4; blob(g, x, y(t - 0.9), 100 + r() * 50, 74 + r() * 26); ink(g, pick(r, dusk ? ['#5a6a5a', '#64705a'] : ['#9cc09a', '#8cb48e', '#a8c8a0']), 2); }
  for (let x = 40; x < w - 260; x += 330 + r() * 220) { const bw = 250 + r() * 90, t = 3.5 + r() * 0.6; poly(g, [x - 18, y(t), x + bw * 0.25, y(t + 1.1), x + bw * 0.75, y(t + 1.1), x + bw + 18, y(t)]); ink(g, pick(r, ['#c89a88', '#b88e82', '#c4a490']), 2); rect(g, x, y(t), bw, 4 * m); ink(g, pick(r, ['#dcd8d0', '#d8ccb8', '#c8d4cc']), 2); }
  rect(g, 0, y(2.2), w, 2.2 * m); g.fillStyle = dusk ? '#4e5a4c' : '#7ea47a'; g.fill();   // hedges close the gaps between the houses
  for (let x = 0; x < w; x += 46) { blob(g, x + r() * 20, y(2.15 + r() * 0.25), 34, 22); g.fillStyle = dusk ? '#4e5a4c' : pick(r, ['#7ea47a', '#8ab084', '#74996f']); g.fill(); }
  let x = 24;
  while (x < w - 420) {
    const bw = (3.9 + r() * 1.9) * mx, eave = 2.7 + r() * 0.35, top = y(eave), wall = pick(r, ['#efe4cf', '#e6cfa2', '#b9d4c6', '#ecc4ae', '#cfd8ea']), roof = pick(r, ['#c0603e', '#b0522f', '#8f4e3c']);
    rect(g, x, top, bw, h - top); ink(g, wall, 4); rect(g, x, y(0.55), bw, 0.55 * m); g.fillStyle = 'rgba(70,48,52,.28)'; g.fill();   // painted plinth
    const door = x + bw * (r() > 0.5 ? 0.12 : 0.66), dw = 0.85 * mx, col = pick(r, ['#8a5a32', '#2f6f73', '#6a4526', '#3f6a8a']);
    rect(g, door, y(1.95), dw, 1.95 * m); ink(g, col, 4); rect(g, door + dw * 0.18, y(1.75), dw * 0.64, 0.7 * m); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); blob(g, door + dw * 0.82, y(0.95), 4, 4); g.fillStyle = '#e2b84a'; g.fill();
    for (let wx = x + bw * 0.1; wx < x + bw - 1.15 * mx; wx += 1.45 * mx) { if (wx + 1.05 * mx > door - 10 && wx < door + dw + 10) continue;   // windows with a sill and a glazing bar
      rect(g, wx, y(1.95), 0.95 * mx, 1.0 * m); ink(g, dusk && r() > 0.4 ? '#f2c878' : '#5f7f9c', 4); rect(g, wx + 0.44 * mx, y(1.95), 6, m); g.fillStyle = '#efe6d4'; g.fill(); rect(g, wx - 8, y(0.95), 0.95 * mx + 16, 12); ink(g, '#d8ccb4', 3); }
    if (r() > 0.6) sign(g, x + bw * 0.28, top + 12, bw * 0.44, 38, pick(r, ['WARUNG', 'PULSA', 'BENGKEL', 'JAHIT']), pick(r, ['#c8352c', '#2f6f73', '#d89a30']));
    g.fillStyle = 'rgba(36,23,38,.26)'; g.fillRect(x, top, bw, 0.34 * m);   // the eave's shadow on the wall
    shade(g, x, top, bw * 0.12, h - top, 0.12);
    const rt = y(eave + 1.25 + r() * 0.35); poly(g, [x - 34, top + 8, x + bw * 0.2, rt, x + bw * 0.8, rt, x + bw + 34, top + 8]); ink(g, roof, 4);
    g.save(); g.clip(); g.strokeStyle = 'rgba(60,24,20,.28)'; g.lineWidth = 3; for (let yy = rt + 16; yy < top + 8; yy += 18) { g.beginPath(); g.moveTo(x - 40, yy); g.lineTo(x + bw + 40, yy); g.stroke(); } g.fillStyle = 'rgba(36,23,38,.14)'; g.fillRect(x - 40, rt, bw * 0.34, h); g.restore();
    const px = x + bw + 0.35 * mx; if (r() > 0.4) { rect(g, px - 14, y(0.42), 28, 0.42 * m); ink(g, '#b8602e', 3); blob(g, px, y(0.78), 34, 38); ink(g, '#4f8a42', 3); }
    x += bw + (0.7 + r() * 0.7) * mx;
  }
  for (let p = 200; p < w; p += 820) { rect(g, p, y(6.4), 11, 6.4 * m); ink(g, '#77757c', 2); rect(g, p - 40, y(6.1), 91, 7); ink(g, '#77757c', 2); }
  g.beginPath(); for (let p = 200; p < w - 820; p += 820) { g.moveTo(p + 5, y(6.1)); g.quadraticCurveTo(p + 415, y(5.3), p + 825, y(6.1)); } g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  const base = g.createLinearGradient(0, y(0.5), 0, h); base.addColorStop(0, 'rgba(36,23,38,0)'); base.addColorStop(1, 'rgba(36,23,38,.34)'); g.fillStyle = base; g.fillRect(0, y(0.5), w, 0.5 * m);   // where wall meets road
}});

/** the perfume kiosk's back board: shelves of little bottles and a hand-painted banner */
export const kioskBoard = (seed = 1): Painter => ({id: `kioskBoard:${seed}`, px: [1024, 768], draw: (g, w, h) => {
  const r = rng(seed);
  rect(g, 0, 0, w, h); ink(g, '#f2e6c8', 8);
  sign(g, w * 0.06, h * 0.05, w * 0.88, h * 0.18, 'PARFUM', '#e2a640', INK);
  for (let row = 0; row < 3; row++) {
    const y = h * (0.42 + row * 0.2);
    rect(g, w * 0.05, y, w * 0.9, 12); ink(g, '#8a5a32', 4);
    for (let x = w * 0.08; x < w * 0.9; x += 70) { rect(g, x, y - 60, 40, 60); ink(g, pick(r, ['#f2c040', '#e2a640', '#f4e0a0', '#c8e07a']), 4); blob(g, x + 20, y - 66, 10, 8); ink(g, '#c8a040', 3); }
  }
}});
