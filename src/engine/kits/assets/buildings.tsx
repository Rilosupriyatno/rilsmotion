// ASSETS, buildings: house, shop, town house, tower, warehouse, columned hall, monument, and whole rows and skylines made of them.
// Sizes follow the cast (about 1.45 m tall): a door is 1.95 m, eaves 2.7-3 m, a storey 2.8-3 m. Front at z = 0, the body goes back to -d.
import {asset, G, INK, mixCol, pick, rng, shade, type Build} from './build';
import type {V3} from '../../core/clock';

const GLASS = '#a9cfe4', NIGHT = '#20284a', LIT = '#f2c060', CREAM = '#f4ead6';
/** a window on a front at z: frame, pane, cross bars, sill. lit: true = lamp on, false = dark at night, undefined = day */
export const windowOn = (b: Build, x: number, y: number, z: number, w: number, h: number, o: {lit?: boolean; frame?: string; bars?: boolean; shutters?: string; sill?: boolean} = {}) => {
  const {lit, frame = CREAM, bars = true, shutters, sill = true} = o;
  b.box(frame, [x, y, z + 0.02], [w + 0.14, h + 0.14, 0.05]);
  b.box(lit ? LIT : lit === false ? NIGHT : GLASS, [x, y, z + 0.035], [w, h, 0.05], undefined, lit ? 'glow' : 'col');
  if (bars) { b.box(frame, [x, y, z + 0.055], [0.05, h, 0.05]); b.box(frame, [x, y + h * 0.12, z + 0.055], [w, 0.05, 0.05]); }
  if (sill) b.box(shade(frame, 0.85), [x, y - h / 2 - 0.09, z + 0.08], [w + 0.26, 0.07, 0.18]);
  if (shutters) for (const s of [-1, 1]) b.box(shutters, [x + s * (w / 2 + 0.24), y, z + 0.04], [0.32, h + 0.1, 0.06]);
};
/** a closed door on a front: frame, leaf with two panels, knob, step. For a door that opens: Door (interior.tsx) */
export const doorOn = (b: Build, x: number, z: number, col = '#8a5a32', o: {w?: number; h?: number; frame?: string; step?: boolean} = {}) => {
  const {w = 0.92, h = 1.95, frame = CREAM, step = true} = o;
  b.box(frame, [x, h / 2 + 0.04, z + 0.02], [w + 0.18, h + 0.12, 0.08]); b.box(col, [x, h / 2, z + 0.05], [w, h, 0.07]);
  for (const [y, k] of [[0.27, 0.3], [0.7, 0.4]]) b.box(shade(col, 0.78), [x, h * y, z + 0.085], [w * 0.66, h * k, 0.02]);
  b.geo('gloss', G.sph, '#d8a840', [x + w * 0.38, h * 0.5, z + 0.12], 0.075); if (step) b.box('#a89c8c', [x, 0.04, z + 0.28], [w + 0.4, 0.08, 0.5]);
};
/** two slopes and closed gable ends over a w x d body, eaves at y. ridge 'x' = eaves to the street, 'z' = gable to the street */
export const gableRoof = (b: Build, w: number, d: number, y: number, rise: number, col: string, wall: string, ridge: 'x' | 'z' = 'x', over = 0.4) => {
  const across = ridge === 'x' ? d : w, along = ridge === 'x' ? w : d, half = across / 2 + over, a = Math.atan2(rise, across / 2), L = half / Math.cos(a), t = 0.12;
  b.at([0, y, -d / 2], ridge === 'x' ? Math.PI / 2 : 0, () => {
    b.geo('pat:plaster', G.gable, wall, [0, 0, 0], [across, rise, along]);
    for (const s of [-1, 1]) b.box(col, [s * half / 2, rise - half / 2 * Math.tan(a) + t / 2 + 0.03, 0], [L, t, along + over * 1.3], [0, 0, -s * a], 'pat:tiles');
    b.box(shade(col, 0.75), [0, rise + 0.12, 0], [0.2, 0.12, along + over * 1.3]);
  });
};
/** striped awning: top edge at height y on the front, d deep */
export const awningOn = (b: Build, x: number, y: number, z: number, w: number, d: number, a: string, c = CREAM) => {
  const n = Math.max(3, Math.round(w / 0.42)), k = w / n, drop = d * 0.42, ang = Math.atan2(drop, d), L = Math.hypot(d, drop);
  for (let i = 0; i < n; i++) { const col = i % 2 ? c : a, X = x - w / 2 + (i + 0.5) * k; b.box(col, [X, y - drop / 2, z + d / 2], [k, 0.04, L], [ang, 0, 0]); b.box(col, [X, y - drop - 0.09, z + d], [k, 0.2, 0.03]); }
};

export type HouseP = {w?: number; d?: number; h?: number; wall?: string; roof?: string; ridge?: 'x' | 'z'; door?: string; trim?: string; porch?: boolean; shutters?: string; sign?: string; signBg?: string; /** night: lamps on in some windows */ night?: boolean; seed?: number; /** far = no small parts */ far?: boolean};
export const buildHouse = (b: Build, o: HouseP) => {
  const {w = 5, d = 4.5, h = 2.8, wall = '#f1e8d6', roof = '#c8603a', ridge = 'z', door = '#8a5a32', trim = CREAM, porch, shutters, sign, signBg = '#c8352c', night, seed = 1, far} = o, r = rng(seed), lit = () => night ? r() < 0.7 : undefined;
  b.box(wall, [0, h / 2, -d / 2], [w, h, d], undefined, 'pat:plaster'); b.box(shade(wall, 0.62), [0, 0.2, -d / 2], [w + 0.08, 0.4, d + 0.08]);
  gableRoof(b, w, d, h, (ridge === 'x' ? d : w) * 0.3, roof, wall, ridge);
  const dx = w * (r() < 0.5 ? 0.22 : -0.22), wx = -dx * 1.05;
  doorOn(b, dx, 0, door, {frame: trim}); windowOn(b, wx, 1.45, 0, Math.min(1.3, w * 0.26), 1.0, {lit: lit(), frame: trim, shutters: far ? undefined : shutters});
  if (!far) { for (const s of [-1, 1]) b.at([s * w / 2, 0, -d / 2], s * Math.PI / 2, () => windowOn(b, 0, 1.45, 0, 0.9, 0.9, {lit: lit(), frame: trim}));
    if (ridge === 'z') b.geo('col', G.cyl, shade(wall, 0.6), [0, h + w * 0.13, 0.02], [0.44, 0.06, 0.44], [Math.PI / 2, 0, 0]); }
  if (porch) { b.box(roof, [0, h - 0.28, 0.75], [w * 0.96, 0.09, 1.6], [0.16, 0, 0], 'pat:tiles'); for (const s of [-1, 1]) b.box(trim, [s * w * 0.43, (h - 0.42) / 2, 1.38], [0.12, h - 0.42, 0.12]); b.box('#b8a896', [0, 0.05, 0.8], [w * 0.96, 0.1, 1.6]); }
  if (sign) b.sign(sign, [wx, 2.35, porch ? 1.5 : 0.1], Math.min(2, w * 0.42), 0.42, {bg: signBg});
};

export type ShopP = {w?: number; d?: number; floors?: number; wall?: string; trim?: string; awning?: string; sign?: string; signBg?: string; front?: 'glass' | 'shutter'; night?: boolean; seed?: number};
/** a shop with a flat above it: shop window with goods in it (real depth), door, awning, sign, windows upstairs, a flat roof */
export const buildShop = (b: Build, o: ShopP) => {
  const {w = 4.6, d = 5, floors = 2, wall = '#efe0c4', trim = CREAM, awning = '#c8352c', sign = 'TOKO', signBg = '#2f6f73', front = 'glass', night, seed = 1} = o, r = rng(seed + 3), F = 2.9, H = 3.2 + (floors - 1) * F, back = 0.7;
  b.box(wall, [0, H / 2, -d / 2 - back / 2], [w, H, d - back], undefined, 'pat:plaster');                    // the body starts behind the show window
  b.box(wall, [0, (H + 2.55) / 2, -back / 2], [w, H - 2.55, back], undefined, 'pat:plaster'); for (const s of [-1, 1]) b.box(shade(wall, 0.85), [s * (w / 2 - 0.12), 1.3, -back / 2 + 0.02], [0.24, 2.6, back]);
  if (front === 'glass') { const L = -w / 2 + 0.3, R = w / 2 - 1.5, m = (L + R) / 2, ww = R - L;
    b.box(night ? '#e8b860' : '#f6e8c8', [m, 1.55, -back + 0.03], [ww, 1.9, 0.04], undefined, night ? 'glow' : 'col'); b.box(shade(signBg, 0.8), [m, 0.3, -back / 2], [ww, 0.6, back]);
    for (let y = 0; y < 2; y++) { if (y) b.box('#a87a48', [m, 1.36, -0.45], [ww * 0.96, 0.05, 0.36]); for (let x = 0.2; x < ww - 0.15; x += 0.3 + r() * 0.12) { const h = 0.2 + r() * 0.32, c = pick(r, ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a', '#f4ead6', '#5aa05a']); b.geo(r() < 0.5 ? 'gloss' : 'col', r() < 0.5 ? G.box : G.cyl, c, [L + x, 0.6 + y * 0.785 + h / 2, -0.42 + r() * 0.12], [0.2, h, 0.2]); } }
    b.box('#cfe8f8', [m, 1.58, -0.02], [ww, 1.95, 0.02], undefined, 'glass'); for (const x of [L, m, R]) b.box(trim, [x, 1.58, 0], [0.07, 1.98, 0.08]); for (const y of [0.62, 2.55]) b.box(trim, [m, y, 0], [ww + 0.1, 0.09, 0.12]);
    b.box(shade(wall, 0.9), [w / 2 - 0.8, 1.3, -0.3], [1.36, 2.6, 0.5]); doorOn(b, w / 2 - 0.8, -0.04, shade(signBg, 0.9), {frame: trim}); windowOn(b, w / 2 - 0.8, 1.4, 0.02, 0.5, 0.8, {lit: night ? true : undefined, frame: shade(signBg, 0.7), bars: false, sill: false}); }
  else { b.box('#8a929e', [0, 1.28, -0.12], [w - 0.5, 2.55, 0.1]); for (let y = 0.15; y < 2.5; y += 0.2) b.box('#a8b0ba', [0, y, -0.06], [w - 0.54, 0.09, 0.06]); }
  awningOn(b, 0, 2.72, 0, w - 0.2, 0.95, awning); b.sign(sign, [0, 3.02, 0.06], w * 0.8, 0.46, {bg: signBg});
  const n = Math.max(1, Math.round(w / 1.6)); for (let k = 1; k < floors; k++) for (let i = 0; i < n; i++) windowOn(b, -w / 2 + (i + 0.5) * w / n, 3.2 + (k - 1) * F + 1.55, 0, 0.8, 1.15, {lit: night ? r() < 0.6 : undefined, frame: trim});
  b.box(trim, [0, H + 0.02, -d / 2 + 0.06], [w + 0.2, 0.2, d + 0.24]); b.box(shade(wall, 0.9), [0, H + 0.26, -0.1], [w, 0.4, 0.14]);
};

export type TownHouseP = {w?: number; d?: number; floors?: number; wall?: string; roof?: string; night?: boolean; seed?: number; awning?: string};
/** an old town house, 1900-1930: tall windows, stone bands, a steep hipped roof with a chimney */
export const buildTownHouse = (b: Build, o: TownHouseP) => {
  const {w = 5.2, d = 6, floors = 3, wall = '#d88a5a', roof = '#5a4a58', night, seed = 1, awning} = o, r = rng(seed + 11), F = 2.8, H = 0.5 + floors * F, n = Math.max(2, Math.round(w / 1.45)), trim = night ? '#6a6478' : CREAM;
  b.box(wall, [0, H / 2, -d / 2], [w, H, d], undefined, 'pat:plaster'); b.box(shade(wall, 0.65), [0, 0.3, -d / 2], [w + 0.12, 0.6, d + 0.12]);
  for (let k = 1; k <= floors; k++) b.box(trim, [0, 0.5 + k * F, -d / 2], [w + (k === floors ? 0.36 : 0.12), k === floors ? 0.26 : 0.12, d + (k === floors ? 0.36 : 0.12)]);
  const door = Math.floor(r() * n); for (let k = 0; k < floors; k++) for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; if (!k && i === door) { doorOn(b, x, 0, '#5a3a2a', {h: 2.1, frame: trim}); continue; } windowOn(b, x, 0.5 + k * F + 1.5, 0, 0.72, 1.45, {lit: night ? r() < 0.55 : undefined, frame: trim}); }
  for (const s of [-1, 1]) b.at([s * w / 2, 0, -d / 2], s * Math.PI / 2, () => { for (let k = 0; k < floors; k++) windowOn(b, 0, 0.5 + k * F + 1.5, 0, 0.72, 1.45, {lit: night ? r() < 0.55 : undefined, frame: trim}); });
  if (awning) awningOn(b, 0, 2.95, 0, w - 0.3, 0.9, awning);
  b.geo('col', G.pyramid, roof, [0, H + 1.05, -d / 2], [w + 0.4, 1.9, d + 0.4]); b.box('#8a5a48', [w * 0.24, H + 1.1, -d * 0.6], [0.5, 1.6, 0.5], undefined, 'pat:brick');
};

export type TowerP = {w?: number; d?: number; h?: number; wall?: string; night?: boolean; sign?: string; signBg?: string; tank?: boolean; seed?: number; /** sides that get windows (1 = front only) */ sides?: 1 | 3 | 4};
/** a tower block for the middle and far distance: bands of windows on the sides that can be seen, parapet, water tank, billboard */
export const buildTower = (b: Build, o: TowerP) => {
  const {w = 8, d = 8, h = 24, wall = '#9ab8c8', night, sign, signBg = '#c8352c', tank, seed = 1, sides = 3} = o, r = rng(seed + 5), pane = night ? NIGHT : mixCol(wall, '#e8f4fc', 0.55);
  b.box(wall, [0, h / 2, -d / 2], [w, h, d]); b.box(shade(wall, 0.82), [0, h + 0.3, -d / 2], [w + 0.5, 0.7, d + 0.5]);
  const F = [[0, 0, 0, w], [w / 2, -d / 2, Math.PI / 2, d], [-w / 2, -d / 2, -Math.PI / 2, d], [0, -d, Math.PI, w]] as const;
  F.slice(0, sides).forEach(([x, z, a, len]) => b.at([x, 0, z], a, () => { const n = Math.max(2, Math.round(len / 2)), sp = len / n;
    for (let y = 2.4; y < h - 1.6; y += 2.9) for (let i = 0; i < n; i++) { const lit = night && r() < 0.5; b.geo(lit ? 'glow' : 'col', G.quad, lit ? pick(r, ['#c89848', '#d8a850', '#a88850']) : pane, [-len / 2 + (i + 0.5) * sp, y, 0.1], [sp * 0.56, 1.7, 1]); } }));
  if (tank) { b.cyl('#8a8a96', [w * 0.2, h + 1.8, -d / 2], 2.2, 2.4); b.geo('col', G.cone, '#6a6a78', [w * 0.2, h + 3.4, -d / 2], [2.5, 0.9, 2.5]); }
  if (sign) b.sign(sign, [0, h - 3.4, 0.5], w * 0.86, 2.4, {bg: signBg, d: 0.3});
};

/** a store house: long, low, gable roof, big sliding doors */
export const buildWarehouse = (b: Build, o: {w?: number; d?: number; h?: number; wall?: string; roof?: string; sign?: string}) => {
  const {w = 12, d = 8, h = 3.8, wall = '#d8c8a8', roof = '#a8553a', sign} = o;
  b.box(wall, [0, h / 2, -d / 2], [w, h, d], undefined, 'pat:plaster'); gableRoof(b, w, d, h, 1.9, roof, wall, 'x', 0.5);
  for (let x = -w / 2 + 2; x < w / 2 - 1; x += 4) { b.box('#5a3a2a', [x, 1.4, 0.04], [2.2, 2.8, 0.1], undefined, 'pat:planks'); b.box(CREAM, [x, 2.86, 0.06], [2.5, 0.14, 0.14]); if (x + 2 < w / 2 - 0.6) windowOn(b, x + 2, 2.2, 0, 0.8, 0.8); }
  if (sign) b.sign(sign, [0, h - 0.68, 0.14], Math.min(5, w * 0.5), 0.5);
};
/** a public building with steps, columns and a gable: museum, court, bank, town hall */
export const buildHall = (b: Build, o: {w?: number; h?: number; d?: number; wall?: string; columns?: number; sign?: string; signBg?: string; night?: boolean}) => {
  const {w = 13, h = 5.6, d = 7, wall = '#e8dcc4', columns = 6, sign = 'MUSEUM', signBg = '#2f4a6a', night} = o, y0 = 0.6, por = 1.9;
  for (let i = 0; i < 3; i++) b.box('#d0c4aa', [0, y0 - 0.1 - i * 0.2, -d / 2 + por / 2 + i * 0.16], [w + 0.5 + i * 0.64, 0.2, d + por + i * 0.32]);
  b.box(wall, [0, y0 + h / 2, -d / 2], [w, h, d], undefined, 'pat:plaster');
  for (let i = 0; i < columns; i++) { const x = -w / 2 + 0.7 + i * (w - 1.4) / (columns - 1); b.geo('col', G.cyl, CREAM, [x, y0 + h / 2, por - 0.5], [0.62, h, 0.62]); for (const y of [0.12, h - 0.12]) b.box(CREAM, [x, y0 + y, por - 0.5], [0.86, 0.24, 0.86]); }
  b.box(wall, [0, y0 + h + 0.4, -d / 2 + por / 2], [w + 0.3, 0.8, d + por]); b.geo('pat:plaster', G.gable, wall, [0, y0 + h + 0.8, -d / 2 + por / 2], [w + 0.9, 2.1, d + por + 0.3]);
  b.sign(sign, [0, y0 + h + 0.4, por + 0.04], Math.min(7, w * 0.6), 0.64, {bg: signBg}); doorOn(b, 0, 0, '#5a3a2a', {w: 1.8, h: 3, step: false});
  for (let i = 0; i < columns - 1; i++) { const x = -w / 2 + 0.7 + (i + 0.5) * (w - 1.4) / (columns - 1); if (Math.abs(x) > 1.4) windowOn(b, x, y0 + 2.5, 0, 1, 2.2, {lit: night ? true : undefined}); }
};
/** a tall white needle on a terrace with a gold flame: a city's landmark, not a copy of a real one */
export const buildMonument = (b: Build, o: {h?: number; night?: boolean}) => {
  const {h = 34, night} = o, c = night ? '#8a90b0' : '#f1ece0'; b.box(c, [0, 0.8, 0], [h * 0.36, 1.6, h * 0.36]); b.geo('col', G.obelisk, c, [0, 1.6 + h * 0.03, 0], [h * 0.24, h * 0.06, h * 0.24]);
  b.geo('col', G.obelisk, c, [0, h * 0.5, 0], [h * 0.07, h * 0.86, h * 0.07]); b.box(c, [0, h * 0.93, 0], [h * 0.085, h * 0.02, h * 0.085]); b.geo('gloss', G.sph, '#e2b030', [0, h * 0.975, 0], [h * 0.05, h * 0.075, h * 0.05]);
};

// ---------- rows and skylines ----------
export type Pal = {walls: readonly string[]; roofs: readonly string[]};
export const KAMPUNG: Pal = {walls: ['#f1e8d6', '#e8d0a0', '#bcd8c8', '#f0c8b0', '#d8e0f0'], roofs: ['#c8603a', '#b8502e', '#a04a38']};
export type RowP = {of: 'house' | 'shop' | 'townhouse'; /** from x0 to x1 along the front line z = 0 */ x0: number; x1: number; gap?: number; seed?: number; night?: boolean; signs?: string[]; pal?: Pal; far?: boolean; /** nothing between these x */ skip?: [number, number]; floors?: [number, number]};
/** a street front: different buildings side by side */
export const buildRow = (b: Build, o: RowP) => {
  const {of, x0, x1, gap = 0.7, seed = 1, night, signs = [], pal, far, skip, floors = [2, 3]} = o, r = rng(seed); let x = x0, i = 0;
  while (x < x1 - 3) { const w = of === 'house' ? 4.4 + r() * 1.8 : of === 'shop' ? 4 + r() * 1.4 : 4.6 + r() * 2, cx = x + w / 2; if (skip && x + w > skip[0] && x < skip[1]) { x = skip[1]; continue; }
    const s = seed * 31 + i, fl = floors[0] + Math.floor(r() * (floors[1] - floors[0] + 1)), dim = (c: string) => night ? mixCol(c, '#2a2c4a', 0.62) : c, back = r() * (of === 'house' ? 0.9 : 0.15);
    b.at([cx, 0, -back], 0, () => {
      if (of === 'house') { const P = pal ?? KAMPUNG; buildHouse(b, {w, d: 4.4 + r(), h: 2.65 + r() * 0.35, wall: dim(pick(r, P.walls)), roof: dim(pick(r, P.roofs)), ridge: r() < 0.62 ? 'z' : 'x', door: dim(pick(r, ['#8a5a32', '#2f6f73', '#6a4526'])), porch: r() < 0.35, shutters: r() < 0.5 ? dim(pick(r, ['#2f6f73', '#8a5a32', '#3f8a5a'])) : undefined, night, seed: s, far, sign: signs.length && i % 3 === 1 ? signs[Math.floor(i / 3) % signs.length] : undefined, signBg: pick(r, ['#c8352c', '#2f6f73', '#e2a640'])}); }
      else if (of === 'shop') buildShop(b, {w, floors: fl, wall: dim(pick(r, pal?.walls ?? ['#efe0c4', '#e2b878', '#bcd0c8', '#e8c0a0', '#d8dce8'])), awning: dim(pick(r, ['#c8352c', '#2f6f73', '#e2a640', '#3a5a9a'])), sign: signs.length ? signs[i % signs.length] : 'TOKO', signBg: pick(r, ['#c8352c', '#2f6f73', '#2f4a6a']), front: r() < 0.7 ? 'glass' : 'shutter', night, seed: s});
      else buildTownHouse(b, {w, floors: fl, wall: dim(pick(r, pal?.walls ?? ['#e2a640', '#d88a5a', '#efe0c4', '#c8563a', '#8fb0a0'])), roof: dim(pick(r, pal?.roofs ?? ['#5a4a58', '#6a4038', '#4a5058'])), night, seed: s, awning: r() < 0.4 ? dim(pick(r, ['#c8352c', '#2f6f73', '#d8b040'])) : undefined});
    });
    x += w + gap + (of === 'house' ? r() * 0.6 : 0); i++; }
};
export type SkylineP = {/** distance of the nearest and farthest towers from the origin */ r0?: number; r1?: number; /** arc in radians, 0 = toward -z */ a0?: number; a1?: number; n?: number; h?: [number, number]; seed?: number; night?: boolean; signs?: string[]; monument?: number; /** foot of the city: under 0 seen from a roof */ y?: number};
/** a city around the set: towers in two depths, all facing the origin. One mesh for day, three for night */
export const buildSkyline = (b: Build, o: SkylineP) => {
  const {r0 = 38, r1 = 78, a0 = -Math.PI, a1 = Math.PI, n = 46, h = [12, 34], seed = 1, night, signs = [], monument, y = 0} = o, r = rng(seed), W = night ? ['#2e3a5e', '#3a4670', '#283456', '#34406a'] : ['#7aa0b8', '#9ab8c8', '#e2d8c4', '#c8a070', '#8a9aa8'];
  if (monument !== undefined) b.at([Math.sin(monument) * (r0 + 8), y, -Math.cos(monument) * (r0 + 8)], 0, () => buildMonument(b, {h: h[1] * 1.15, night}));
  for (let i = 0; i < n; i++) { const a = a0 + (i + 0.3 + r() * 0.4) * (a1 - a0) / n, far = i % 2, R = far ? r0 + (r1 - r0) * (0.45 + r() * 0.55) : r0 + r() * (r1 - r0) * 0.18, w = 6 + r() * 5, H = (h[0] + r() * (h[1] - h[0])) * (far ? 1.35 : 0.85);
    if (monument !== undefined && Math.abs(a - monument) < 0.2) continue;
    b.at([Math.sin(a) * R, y, -Math.cos(a) * R], -a, () => buildTower(b, {w, d: 6 + r() * 3, h: H, wall: pick(r, W), night, tank: r() < 0.35, seed: seed * 17 + i, sides: 3, sign: signs.length && !far && i % 6 === 2 ? signs[Math.floor(i / 6) % signs.length] : undefined, signBg: pick(r, ['#c8352c', '#2f6f73', '#c88a2a'])})); }
};
export const House = asset<HouseP>('house', buildHouse), Shop = asset<ShopP>('shop', buildShop), TownHouse = asset<TownHouseP>('townhouse', buildTownHouse), Tower = asset<TowerP>('tower', buildTower);
export const Warehouse = asset('warehouse', buildWarehouse), Hall = asset('hall', buildHall), Monument = asset('monument', buildMonument), Row = asset<RowP>('row', buildRow), Skyline = asset<SkylineP>('skyline', buildSkyline, false);
export type {V3}; export {INK};
