// THE CATALOGUE of the asset library: one entry per piece, shown by the act src/videos/_assets next to a 1.45 m measuring post.
//   python3 src/engine/tools/catalogue.py      -> out/catalogue.png (every piece on one sheet)
// A new piece in the library needs an entry here. size = [width, height] of what is on show, in metres.
import type {AssetP} from './index';
export type Entry = {id: string; what: string; size: [number, number]; items: AssetP[]; /** seen from further away, without the post */ far?: boolean; /** hangs on a wall */ wall?: boolean};
export const CATALOGUE: Entry[] = [
  // buildings
  {id: 'House', what: 'house: w d h, wall, roof, ridge x | z, porch, shutters, sign, night', size: [12.4, 4.6], items: [{kind: 'house', p: [-3.3, 0, 0], w: 5.2, porch: true}, {kind: 'house', p: [3.3, 0, 0], w: 5.4, ridge: 'x', wall: '#bcd8c8', shutters: '#2f6f73', sign: 'WARUNG'}]},
  {id: 'Shop', what: 'shop with flats: w, floors, awning, sign, front glass | shutter, night', size: [9.8, 6.8], items: [{kind: 'shop', p: [-2.5, 0, 0], sign: 'BAKERY'}, {kind: 'shop', p: [2.5, 0, 0], front: 'shutter', wall: '#bcd0c8', awning: '#e2a640', sign: 'BOOKS', seed: 4}]},
  {id: 'TownHouse', what: 'old town house: w, floors, wall, roof, awning, night', size: [11.4, 10.8], items: [{kind: 'townhouse', p: [-2.8, 0, 0]}, {kind: 'townhouse', p: [2.9, 0, 0], floors: 2, wall: '#8fb0a0', awning: '#c8352c', seed: 3}]},
  {id: 'Hall', what: 'museum, court, town hall: w, columns, sign, night', size: [15, 9.4], items: [{kind: 'hall', sign: 'TOWN HALL'}]},
  {id: 'Warehouse', what: 'store house: w d h, sign', size: [13, 6], items: [{kind: 'warehouse', sign: 'DEPOT'}]},
  {id: 'Tower', what: 'tower block: w d h, sign, tank, night', size: [27, 31], items: [{kind: 'tower', p: [-9, 0, 0], h: 20, wall: '#e2d8c4', seed: 2}, {kind: 'tower', p: [0, 0, 0], h: 28, sign: 'HOTEL', tank: true}, {kind: 'tower', p: [9, 0, 0], h: 16, wall: '#2e3a5e', night: true, seed: 3}], far: true},
  {id: 'Monument', what: 'landmark needle: h, night', size: [22, 36], items: [{kind: 'monument'}], far: true},
  {id: 'Row', what: 'a street front from x0 to x1: of house | shop | townhouse, signs, night, skip', size: [40, 9], items: [{kind: 'row', of: 'shop', x0: -20, x1: 20, signs: ['BAKERY', 'BOOKS', 'SHOES']}], far: true},
  {id: 'Skyline', what: 'city all round: r0 r1 n h, night, signs, monument, y (a roof)', size: [70, 30], items: [{kind: 'skyline', a0: -0.9, a1: 0.9, n: 24, monument: 0.2}], far: true},
  // nature
  {id: 'Tree', what: 'round tree: h, leaf, seed', size: [6, 5], items: [{kind: 'tree', p: [-1.4, 0, 0]}, {kind: 'tree', p: [1.6, 0, 0], h: 3.4, leaf: '#7aaa4a', seed: 4}]},
  {id: 'Palm', what: 'palm: h, lean, f = sways', size: [6.4, 5.4], items: [{kind: 'palm', p: [-1.4, 0, 0]}, {kind: 'palm', p: [1.6, 0, 0], h: 3, lean: -0.5}]},
  {id: 'Cypress', what: 'slim conifer: h, leaf', size: [2.6, 3.3], items: [{kind: 'cypress', p: [-0.6, 0, 0]}, {kind: 'cypress', p: [0.6, 0, 0], h: 2.2, leaf: '#4f7a3a'}]},
  {id: 'Bush', what: 'bush, hedge piece: w h, flowers', size: [3.2, 1], items: [{kind: 'bush', p: [-0.8, 0, 0]}, {kind: 'bush', p: [0.8, 0, 0], flowers: '#e8657a', w: 1.5}]},
  {id: 'PotPlant', what: 'potted plant: h, pot, flowers', size: [2, 0.9], items: [{kind: 'potplant', p: [-0.45, 0, 0]}, {kind: 'potplant', p: [0.35, 0, 0], h: 0.6, flowers: '#f2c84a', pot: '#2f6f73'}]},
  {id: 'Grove', what: 'belt of trees: r0 r1 a0 a1 n, palms 0..1, night', size: [26, 7], items: [{kind: 'grove', r0: 8, r1: 18, a0: -0.9, a1: 0.9, n: 22, palms: 0.3}], far: true},
  {id: 'Hills', what: 'hills all round: r0 n h, near, far, night', size: [90, 24], items: [{kind: 'hills', r0: 40, n: 12, a0: -1, a1: 1}], far: true},
  {id: 'Cloud', what: 'cloud: w, col, belly; Clouds = all round the sky', size: [12, 5], items: [{kind: 'cloud', p: [0, 0.4, 0]}], far: true},
  // street
  {id: 'StreetLamp', what: 'lamp: style lantern | ball | arm, h, on', size: [3.6, 3.6], items: [{kind: 'lamp', p: [-1.1, 0, 0]}, {kind: 'lamp', p: [0, 0, 0], style: 'ball'}, {kind: 'lamp', p: [1.1, 0, 0], ry: 1, style: 'arm'}]},
  {id: 'Pole + Wires', what: 'power poles and the wires between them (a, b, sag)', size: [7, 6.2], items: [{kind: 'pole', p: [-2.8, 0, 0]}, {kind: 'pole', p: [2.8, 0, 0]}, {kind: 'wires', a: [-2.8, 5.75, 0], b: [2.8, 5.75, 0]}]},
  {id: 'Pennants + Lights', what: 'strings between a and b: n, cols, sag', size: [5, 2.7], items: [{kind: 'pennants', a: [-2.2, 2.6, 0], b: [2.2, 2.6, 0], n: 14}, {kind: 'lights', a: [-2.2, 1.9, 0], b: [2.2, 1.9, 0], n: 14}]},
  {id: 'Fence', what: 'fence: w h, style rail | picket | iron', size: [7.4, 2.2], items: [{kind: 'fence', p: [-2.5, 0, 0], w: 2.2}, {kind: 'fence', p: [0, 0, 0], w: 2.2, style: 'picket'}, {kind: 'fence', p: [2.5, 0, 0], w: 2.2, style: 'iron'}]},
  {id: 'Arch', what: 'gateway arch: w h, col, trim, sign', size: [5.4, 4.5], items: [{kind: 'arch', sign: 'WELCOME'}]},
  {id: 'Gate', what: 'iron gate, stone pillars with lamps: w h', size: [4.6, 2.9], items: [{kind: 'gate'}]},
  {id: 'Billboard', what: 'board on two legs: text, w h y, bg fg', size: [2.6, 1.9], items: [{kind: 'billboard', text: 'YOUR TEXT'}]},
  {id: 'Bench', what: 'bench (seat): w h, back', size: [3.8, 0.95], items: [{kind: 'bench', p: [-0.95, 0, 0]}, {kind: 'bench', p: [0.95, 0, 0], back: false, col: '#4a2e1c'}]},
  {id: 'Stall', what: 'market stall (top): w h, goods, awning, sign', size: [4.8, 2.5], items: [{kind: 'stall', p: [-1.25, 0, 0], sign: 'FRUIT'}, {kind: 'stall', p: [1.25, 0, 0], awning: '#c8352c', goods: 'orange', seed: 3}]},
  {id: 'Crates', what: 'crates and a sack: goods', size: [3.6, 0.95], items: [{kind: 'crates', p: [-0.9, 0, 0], goods: 'carrot'}, {kind: 'crates', p: [0.9, 0, 0], goods: 'cabbage', sack: false}]},
  {id: 'Boat', what: 'sailing boat: l, hull, sail, f = rides the water', size: [8.6, 5.6], items: [{kind: 'boat'}]},
  {id: 'Horse', what: 'horse, 1.5 m at the back: col, mane', size: [2.8, 2.2], items: [{kind: 'horse'}]},
  // indoors
  {id: 'Door', what: 'door: style swing | slide | push, open 0..1, locked, sign, glass, hinge', size: [7.6, 2.2], items: [{kind: 'door', p: [-3.0, 0, 0], sign: 'OFFICE', open: 0.45}, {kind: 'door', p: [-1.35, 0, 0], locked: true, col: '#2f6f73'}, {kind: 'door', p: [0.3, 0, 0], style: 'push', glass: true, col: '#c8352c', sign: 'OPEN', open: 0.25}, {kind: 'door', p: [2.6, 0, 0], style: 'slide', open: 0.5, sign: 'STORE'}]},
  {id: 'Wall', what: 'wall with window holes: w h, pattern, wainscot, windows; Room = four of them', size: [5.2, 3.2], items: [{kind: 'wall', w: 5, h: 3.1, pattern: 'damask', windows: [{x: 0, curtain: '#9a1c26'}]}]},
  {id: 'Table', what: 'small table (top): w d h, round, cloth', size: [2.8, 0.7], items: [{kind: 'table', p: [-0.65, 0, 0]}, {kind: 'table', p: [0.65, 0, 0], round: true, w: 0.8, cloth: '#efe4cc'}]},
  {id: 'LowTable', what: 'low table (top): w d h, round', size: [2.8, 0.5], items: [{kind: 'lowtable', p: [-0.7, 0, 0]}, {kind: 'lowtable', p: [0.75, 0, 0], round: true, w: 0.9, col: '#6a3e22'}]},
  {id: 'Shelf', what: 'shop shelf (tops): w h d levels, goods groceries | books | pots | bottles | none, sign', size: [5.6, 2.2], items: [{kind: 'shelf', p: [-1.8, 0, 0], sign: 'FRESH'}, {kind: 'shelf', p: [0, 0, 0], goods: 'books'}, {kind: 'shelf', p: [1.8, 0, 0], goods: 'pots'}]},
  {id: 'Cabinet', what: 'chest of drawers (top): w h d, drawers', size: [2.4, 1.2], items: [{kind: 'cabinet', p: [-0.5, 0, 0]}, {kind: 'cabinet', p: [0.6, 0, 0], h: 0.75, col: '#8a5a32', drawers: 2}]},
  {id: 'Tin', what: 'tin with a lid: r h, col, label, open 0..1', size: [1.3, 0.8], items: [{kind: 'lowtable', w: 1.2, h: 0.4}, {kind: 'tin', p: [-0.35, 0.4, 0], label: 'TEA'}, {kind: 'tin', p: [0.1, 0.4, 0], open: 1, col: '#2f6f73', label: 'CAKE', r: 0.13, h: 0.13}]},
  {id: 'LidBox', what: 'box or chest with a lid: w h d, label, open 0..1', size: [2, 0.7], items: [{kind: 'lidbox', p: [-0.42, 0, 0], label: 'TOOLS'}, {kind: 'lidbox', p: [0.42, 0, 0], open: 0.6, col: '#c8352c'}]},
  {id: 'WallSign', what: 'plate with your text: text, w h, bg fg', size: [2.6, 1.9], wall: true, items: [{kind: 'wallsign', p: [-0.55, 1.5, 0], text: 'EXIT', w: 0.7}, {kind: 'wallsign', p: [0.55, 1.5, 0], text: 'STAFF\nONLY', bg: '#c8352c', w: 0.8, h: 0.5}]},
  {id: 'Picture + Sconce', what: 'framed picture (art 0..2) and a candle bracket', size: [3, 2.2], wall: true, items: [{kind: 'picture', p: [-0.85, 1.6, 0]}, {kind: 'sconce', p: [0, 1.5, 0]}, {kind: 'picture', p: [0.85, 1.6, 0], art: 2, frame: '#5a3a2a'}]},
  {id: 'Fireplace', what: 'fireplace: w h, stone, lit', size: [2.6, 3.4], items: [{kind: 'fireplace'}]},
  {id: 'Pedestal + Rope', what: 'pedestal: h, on bust | vase | none; rope: w, posts', size: [3.6, 1.8], items: [{kind: 'pedestal', p: [-0.7, 0, 0]}, {kind: 'pedestal', p: [0.7, 0, 0], on: 'vase'}, {kind: 'rope', p: [0, 0, 0.6], w: 2.8}]},
  {id: 'FloorLamp + Rug', what: 'floor lamp: h, shade, on; rug: w d, col, band, round', size: [3.4, 1.8], items: [{kind: 'floorlamp', p: [0.9, 0, -0.5]}, {kind: 'rug', w: 2.8, d: 1.7}]},
];
