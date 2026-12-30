// THE ASSET LIBRARY of the kit lab: every set piece the kits are made of, ready for any act or project kit. List with pictures: act _assets, tools/catalogue.py.
//   in a set:    import {House, Bench} from '<engine>/kits/assets';   <House p={[-4, 0, -3]} w={5} roof="#a04a38" /> <Bench p={[1, 0, 3]} />
//   in a stage:  assets: [{kind: 'bench', p: [1, 0, 3]}]  +  <Assets list={st.assets} /> in set.tsx: then the gates know its seat and top as well (surfaces.ts)
// Origin on the ground, front toward +z, metres. A piece of your own: src/kits/<name>/, made with Build and asset() from build.tsx. Guide: ../README.md, "Assets".
import React from 'react';
import {Hall, House, Monument, Row, Shop, Skyline, Tower, TownHouse, Warehouse} from './buildings';
import {Bush, Cloud, Clouds, Cypress, Grove, Hills, Palm, PotPlant, Tree} from './nature';
import {Arch, Bench, Billboard, Boat, Crates, Fence, Gate, Horse, Lights, Pennants, Pole, Stall, StreetLamp, Wires} from './street';
import {Cabinet, Door, Fireplace, FloorLamp, LidBox, LowTable, Pedestal, Picture, Rope, Rug, Sconce, Shelf, Table, Tin, Wall, WallSign} from './interior';
export * from './build'; export * from './buildings'; export * from './nature'; export * from './street'; export * from './interior';

/** the pieces that can stand in a list by name (`kind`) */
export const BY_KIND = {
  house: House, shop: Shop, townhouse: TownHouse, tower: Tower, warehouse: Warehouse, hall: Hall, monument: Monument, row: Row, skyline: Skyline,
  tree: Tree, palm: Palm, cypress: Cypress, bush: Bush, potplant: PotPlant, grove: Grove, hills: Hills, cloud: Cloud, clouds: Clouds,
  lamp: StreetLamp, pole: Pole, wires: Wires, lights: Lights, pennants: Pennants, fence: Fence, arch: Arch, gate: Gate, bench: Bench, stall: Stall, crates: Crates, billboard: Billboard, boat: Boat, horse: Horse,
  door: Door, table: Table, lowtable: LowTable, shelf: Shelf, cabinet: Cabinet, tin: Tin, lidbox: LidBox, wallsign: WallSign, picture: Picture, sconce: Sconce, fireplace: Fireplace, pedestal: Pedestal, rope: Rope, floorlamp: FloorLamp, rug: Rug, wall: Wall,
};
export type AssetKind = keyof typeof BY_KIND;
/** one piece in a list: {kind, p, ry, s, ...its options} */
export type AssetP = {[K in AssetKind]: {kind: K} & Omit<React.ComponentProps<(typeof BY_KIND)[K]>, 'children'>}[AssetKind];
export const Assets: React.FC<{list?: AssetP[]; f?: number}> = ({list = [], f}) => <>{list.map(({kind, ...o}, i) => { const C = BY_KIND[kind] as React.FC<any>; return <C key={i} {...o} {...(kind === 'palm' || kind === 'boat' ? {f} : {})} />; })}</>;
