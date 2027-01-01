import * as THREE from 'three';
import { carCenterX, DIM } from './config';
import { box } from './geometry';
import { buildBar, buildMeetingRoom, canvasPlane, quietDivider, tableFor } from './interiors';
import { CLASS_MAT, MAT } from './materials';
import type { Car } from './model';
import { SeatView } from './seat';

const { carLength: L, halfWidth: W, wall: T, sill, windowTop, wallTop, bayLength } = DIM;
const OUT = W + T;

const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24).rotateX(Math.PI / 2);

function panel(side: number, x: number, y0: number, y1: number, len: number, outer: THREE.Material, inner: THREE.Material) {
  const mats = Array<THREE.Material>(6).fill(inner);
  mats[side > 0 ? 4 : 5] = outer;
  mats[2] = MAT.livery;
  return box(len, y1 - y0, T, mats, x, (y0 + y1) / 2, side * (W + T / 2));
}

export function bogies(group: THREE.Group, length: number) {
  for (const end of [-1, 1]) {
    const x = end * (length / 2 - 3.2);
    group.add(box(3, 0.3, 2.1, MAT.shell, x, -0.62, 0, 0.08));
    for (const dx of [-0.95, 0.95]) {
      for (const z of [-0.75, 0.75]) {
        const wheel = new THREE.Mesh(wheelGeo, MAT.wheel);
        wheel.position.set(x + dx, -0.76, z);
        wheel.castShadow = true;
        group.add(wheel);
      }
    }
  }
}

let lettering: THREE.Mesh | null = null;

function trainName() {
  lettering ??= canvasPlane(3.6, 0.5, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.font = 'italic bold 88px sans-serif';
    ctx.fillText('FRECCIAROSSA', 20, 76, 780);
    ctx.font = 'italic bold 60px sans-serif';
    ctx.fillText('1000', 830, 128);
    ['#0f8a4b', '#ffffff', '#d5121f'].forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.fillRect(20 + i * 260, 98 + 0, 260, 10);
    });
  });
  return lettering.clone();
}

export class CarriageView {
  readonly group = new THREE.Group();
  readonly interior = new THREE.Group();
  readonly ceiling = new THREE.Group();
  readonly roof = new THREE.Group();
  readonly seats: SeatView[] = [];
  readonly bayHits: THREE.Mesh[] = [];

  constructor(readonly car: Car) {
    const g = this.group;
    g.position.x = carCenterX(car.index);
    const classMat = CLASS_MAT[car.kind];

    g.add(box(L, 0.24, 2 * OUT, MAT.livery, 0, -0.14, 0, 0.06));
    g.add(box(L - 0.1, 0.04, 2 * W, classMat.floor, 0, -0.01, 0));
    bogies(g, L);
    this.buildSides(classMat.lowerWall);
    this.buildEnds();

    for (const bay of car.bays) {
      this.interior.add(tableFor(car, bay));
      for (const seat of bay.seats) {
        const view = new SeatView(seat);
        this.seats.push(view);
        this.interior.add(view.group);
      }
      const hit = new THREE.Mesh(new THREE.BoxGeometry(bay.sizeX, 1.3, bay.sizeZ), MAT.light);
      hit.position.set(bay.x, 0.66, bay.z);
      hit.visible = false;
      hit.userData.bay = bay;
      this.bayHits.push(hit);
      g.add(hit);
    }
    if (car.kind === 'bistro') {
      const bar = buildBar();
      bar.rotation.y = Math.PI;
      bar.position.x = -9.2;
      this.interior.add(bar);
    }
    if (car.kind === 'executive') this.interior.add(buildMeetingRoom());
    if (car.dividerX !== null) this.interior.add(quietDivider(car.dividerX));

    this.buildCeiling();
    this.buildRoof();
    g.add(this.interior, this.ceiling, this.roof);
  }

  private buildSides(lowerWall: THREE.Material) {
    const g = this.group;
    const count = 10;
    const span = count * bayLength;
    const end = (L - span) / 2;
    for (const side of [-1, 1]) {
      g.add(panel(side, 0, -0.04, sill, L, MAT.livery, lowerWall));
      g.add(panel(side, 0, windowTop, wallTop, L, MAT.silver, MAT.wall));
      g.add(box(L, 0.15, 0.27, MAT.livery, 0, wallTop + 0.03, side * (OUT + 0.02), 0.065));

      for (const e of [-1, 1]) {
        const x = e * (L / 2 - end / 2);
        g.add(panel(side, x, sill, windowTop, end, MAT.livery, MAT.wall));
        g.add(box(1.0, 1.92, 0.02, MAT.livery, x, 0.9, side * (OUT + 0.012)));
        for (const dx of [-0.52, 0.52]) g.add(box(0.035, 1.92, 0.025, MAT.black, x + dx, 0.9, side * (OUT + 0.014)));
        g.add(box(0.62, 0.62, 0.02, MAT.black, x, 1.28, side * (OUT + 0.026), 0.008));
      }
      for (let i = 0; i <= count; i++) {
        g.add(panel(side, -span / 2 + i * bayLength, sill, windowTop, 0.28, MAT.black, MAT.wall));
      }
      for (let i = 0; i < count; i++) {
        const x = -span / 2 + (i + 0.5) * bayLength;
        const glass = box(bayLength - 0.28, windowTop - sill, 0.012, MAT.glass, x, (sill + windowTop) / 2, side * (W + T / 2));
        glass.castShadow = glass.receiveShadow = false;
        g.add(glass);
        g.add(box(bayLength - 0.28, 0.2, 0.02, MAT.blind, x, windowTop - 0.1, side * (W + 0.02), 0.006));
        g.add(box(bayLength - 0.24, 0.05, 0.12, MAT.metal, x, sill, side * (W - 0.01), 0.02));
        g.add(box(bayLength - 0.28, 0.05, 0.014, MAT.black, x, sill - 0.035, side * (OUT + 0.006)));
        g.add(box(bayLength - 0.28, 0.05, 0.014, MAT.black, x, windowTop + 0.035, side * (OUT + 0.006)));
      }

      g.add(box(L, 0.04, 0.012, MAT.white, 0, 0.18, side * (OUT + 0.007)));
      g.add(box(L, 0.34, 0.08, MAT.silver, 0, -0.41, side * (OUT - 0.06), 0.03));
      const name = trainName();
      name.position.set(-4, 0.45, side * (OUT + 0.012));
      if (side < 0) name.rotation.y = Math.PI;
      g.add(name);
    }
  }

  private buildEnds() {
    const g = this.group;
    const span = 10 * bayLength;
    for (const e of [-1, 1]) {
      const x = e * (L / 2 - 0.05);
      for (const side of [-1, 1]) {
        g.add(box(0.1, wallTop, W - 0.45, MAT.wall, x, wallTop / 2, side * (0.45 + (W - 0.45) / 2)));
        g.add(box(DIM.carGap / 2, wallTop - 0.1, 0.12, MAT.shell, e * (L / 2 + DIM.carGap / 4), wallTop / 2, side * 0.6, 0.04));
        g.add(box(0.05, 1.5, 0.78, MAT.shell, e * (span / 2 + 0.06), 0.75, side * 0.98, 0.02));
      }
    }
  }

  private buildCeiling() {
    const c = this.ceiling;
    c.add(box(L, 0.05, 2 * OUT, MAT.wall, 0, 2.33, 0));
    for (const side of [-1, 1]) {
      c.add(box(L, 0.34, 0.04, MAT.wall, 0, 2.17, side * (W + T / 2)));
      c.add(box(L - 5, 0.025, 0.5, MAT.metal, 0, 1.88, side * (W - 0.25), 0.01));
      c.add(box(L - 5, 0.04, 0.04, MAT.metal, 0, 1.9, side * (W - 0.5), 0.018));
      c.add(box(L - 5, 0.012, 0.07, MAT.light, 0, 2.3, side * 0.34));
    }
    for (const x of [-6, 6]) {
      c.add(box(0.07, 0.3, 0.56, MAT.black, x, 2.12, 0, 0.015));
      for (const dx of [-0.04, 0.04]) c.add(box(0.004, 0.24, 0.5, MAT.screen, x + dx, 2.12, 0));
    }
    c.traverse((o) => (o.castShadow = false)); // il soffitto non deve oscurare il sole
    c.visible = false;
  }

  private buildRoof() {
    const r = this.roof;
    r.add(box(L, 0.46, 2 * OUT + 0.1, MAT.livery, 0, 2.2, 0, 0.22));
    r.add(box(L - 3, 0.1, 1.5, MAT.silver, 0, 2.44, 0, 0.04));
    r.visible = false;
  }
}
