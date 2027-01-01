import * as THREE from 'three';
import { carCenterX, DIM } from './config';
import { box } from './geometry';
import { MAT } from './materials';
import type { Bay, Car } from './model';
import { SeatView } from './seat';

const { carLength: L, halfWidth: W, wall: T, sill, windowTop, wallTop, bayLength } = DIM;

const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24).rotateX(Math.PI / 2);

function panel(side: number, x: number, y0: number, y1: number, len: number, outer: THREE.Material) {
  const mats = Array<THREE.Material>(6).fill(MAT.wall);
  mats[side > 0 ? 4 : 5] = outer;
  mats[2] = MAT.livery;
  return box(len, y1 - y0, T, mats, x, (y0 + y1) / 2, side * (W + T / 2));
}

export function bogies(group: THREE.Group, length: number) {
  for (const end of [-1, 1]) {
    const x = end * (length / 2 - 3.2);
    group.add(box(3, 0.3, 2.1, MAT.shell, x, -0.55, 0, 0.08));
    for (const dx of [-0.95, 0.95]) {
      for (const z of [-0.75, 0.75]) {
        const wheel = new THREE.Mesh(wheelGeo, MAT.wheel);
        wheel.position.set(x + dx, -0.72, z);
        wheel.castShadow = true;
        group.add(wheel);
      }
    }
  }
}

function tableFor(bay: Bay) {
  const g = new THREE.Group();
  const z = bay.side * 1.0;
  g.add(box(0.56, 0.045, 0.86, MAT.table, 0, 0.74, z, 0.02));
  g.add(box(0.58, 0.02, 0.88, MAT.metal, 0, 0.715, z, 0.008));
  g.add(box(0.08, 0.72, 0.08, MAT.metal, 0, 0.36, bay.side * 1.32, 0.03));
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.095, 16), MAT.cup);
  cup.position.set(0.12, 0.81, z + bay.side * 0.2);
  cup.castShadow = true;
  g.add(cup);
  if (bay.index % 3 === 0) {
    g.add(box(0.23, 0.018, 0.33, MAT.laptop, -0.1, 0.772, z - bay.side * 0.08, 0.006));
  }
  g.position.x = bay.x;
  return g;
}

export class CarriageView {
  readonly group = new THREE.Group();
  readonly seats: SeatView[] = [];
  readonly bayHits: THREE.Mesh[] = [];
  readonly ceiling = new THREE.Group();

  constructor(readonly car: Car) {
    const g = this.group;
    g.position.x = carCenterX(car.index);

    g.add(box(L, 0.28, 2 * (W + T), MAT.liveryDark, 0, -0.17, 0, 0.06));
    g.add(box(L - 0.1, 0.04, 2 * W, MAT.floor, 0, -0.01, 0));
    g.add(box(L - 0.2, 0.012, 0.56, MAT.aisle, 0, 0.012, 0));
    bogies(g, L);

    const span = DIM.bays * bayLength;
    const end = (L - span) / 2;
    for (const side of [-1, 1]) {
      g.add(panel(side, 0, -0.25, sill, L, MAT.livery));
      g.add(panel(side, 0, windowTop, wallTop, L, MAT.livery));
      g.add(box(L, 0.15, 0.27, MAT.livery, 0, wallTop + 0.03, side * (W + 0.11), 0.065));
      g.add(box(L, 0.018, 0.035, MAT.stripe, 0, wallTop + 0.11, side * (W + 0.03), 0.006));
      for (const e of [-1, 1]) {
        g.add(panel(side, e * (L / 2 - end / 2), sill, windowTop, end, MAT.livery));
        g.add(box(1.0, 1.85, 0.02, MAT.liveryDark, e * (L / 2 - end / 2), 0.75, side * (W + T + 0.012)));
        g.add(box(0.6, 0.65, 0.02, MAT.darkGlass, e * (L / 2 - end / 2), 1.24, side * (W + T + 0.024)));
      }
      for (let i = 0; i <= DIM.bays; i++) {
        g.add(panel(side, -span / 2 + i * bayLength, sill, windowTop, 0.28, MAT.darkGlass));
      }
      for (let i = 0; i < DIM.bays; i++) {
        const x = -span / 2 + (i + 0.5) * bayLength;
        const glass = box(bayLength - 0.28, windowTop - sill, 0.012, MAT.glass, x, (sill + windowTop) / 2, side * (W + T / 2));
        glass.castShadow = glass.receiveShadow = false;
        g.add(glass);
        g.add(box(bayLength - 0.24, 0.05, 0.12, MAT.metal, x, sill, side * (W - 0.01), 0.02));
      }
      g.add(box(L, 0.09, 0.012, MAT.stripe, 0, 0.5, side * (W + T + 0.007)));
      g.add(box(L, 0.035, 0.012, MAT.stripe, 0, 0.36, side * (W + T + 0.007)));
    }
    for (const e of [-1, 1]) {
      const x = e * (L / 2 - 0.05);
      for (const side of [-1, 1]) g.add(box(0.1, wallTop, W - 0.45, MAT.wall, x, wallTop / 2, side * (0.45 + (W - 0.45) / 2)));
      for (const side of [-1, 1]) g.add(box(DIM.carGap / 2, wallTop - 0.1, 0.12, MAT.shell, e * (L / 2 + DIM.carGap / 4), wallTop / 2, side * 0.6, 0.04));
      for (const side of [-1, 1]) g.add(box(0.05, 1.5, 0.85, MAT.shell, e * (span / 2 + 0.08), 0.75, side * 0.88, 0.02));
    }

    for (const bay of car.bays) {
      g.add(tableFor(bay));
      for (const seat of bay.seats) {
        const view = new SeatView(seat);
        this.seats.push(view);
        g.add(view.group);
      }
      const hit = new THREE.Mesh(new THREE.BoxGeometry(bayLength, 1.3, 1.15), new THREE.MeshBasicMaterial());
      hit.position.set(bay.x, 0.66, bay.side * 0.87);
      hit.visible = false;
      hit.userData.bay = bay;
      this.bayHits.push(hit);
      g.add(hit);
    }

    this.buildCeiling();
    g.add(this.ceiling);
  }

  private buildCeiling() {
    const light = new THREE.MeshBasicMaterial({ color: 0xfff3dc });
    const c = this.ceiling;
    c.add(box(L, 0.05, 2 * W + 2 * T, MAT.wall, 0, 2.33, 0));
    for (const side of [-1, 1]) {
      c.add(box(L, 0.34, 0.04, MAT.wall, 0, 2.17, side * (W + T / 2)));
      c.add(box(L - 5, 0.025, 0.5, MAT.metal, 0, 1.88, side * (W - 0.25), 0.01));
      c.add(box(L - 5, 0.012, 0.07, light, 0, 2.3, side * 0.34));
    }
    c.traverse((o) => (o.castShadow = false));
    c.visible = false;
  }
}
