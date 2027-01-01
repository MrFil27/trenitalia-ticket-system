import * as THREE from 'three';
import { box } from './geometry';
import { CLASS_MAT, MAT } from './materials';
import type { Seat, SeatState } from './model';

const sphere = new THREE.SphereGeometry(0.115, 20, 14);
const hairCap = new THREE.SphereGeometry(0.123, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
const torso = new THREE.CapsuleGeometry(0.15, 0.28, 6, 14);
const swivel = new THREE.CylinderGeometry(0.24, 0.3, 0.06, 28);
const ringGeo = new THREE.TorusGeometry(0.32, 0.018, 8, 40);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x7dffa8 });

function part(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, 0);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function passenger(seed: number) {
  const g = new THREE.Group();
  const clothes = MAT.clothes[seed % MAT.clothes.length];
  const body = part(torso, clothes, -0.07, 0.8);
  body.scale.set(0.8, 1, 1.15);
  g.add(body, part(sphere, MAT.skin, -0.06, 1.14));
  const hair = part(hairCap, MAT.hair, -0.068, 1.15);
  hair.rotation.z = 0.35;
  g.add(hair);
  for (const z of [-0.1, 0.1]) {
    g.add(box(0.4, 0.13, 0.15, MAT.trousers, 0.1, 0.57, z, 0.05));
    g.add(box(0.13, 0.46, 0.13, MAT.trousers, 0.28, 0.27, z, 0.05));
  }
  return g;
}

export class SeatView {
  readonly group = new THREE.Group();
  readonly hit: THREE.Mesh;
  private fabric: THREE.Mesh[] = [];
  private cover: THREE.Mesh[] = [];
  private ring = new THREE.Mesh(ringGeo, ringMat);

  constructor(readonly seat: Seat) {
    const g = this.group;
    const mats = CLASS_MAT[seat.kind].seat[seat.state];
    const lounge = seat.kind === 'executive';
    const width = lounge ? 1.45 : seat.kind === 'business' || seat.kind === 'bistro' ? 1.1 : 1;
    const chair = new THREE.Group();
    chair.scale.z = width;

    const add = (mesh: THREE.Mesh, list?: THREE.Mesh[]) => {
      list?.push(mesh);
      chair.add(mesh);
      return mesh;
    };
    const fabric = (w: number, h: number, d: number, x: number, y: number, z: number, r: number) =>
      add(box(w, h, d, mats.fabric, x, y, z, r), this.fabric);

    if (lounge) add(part(swivel, MAT.metal, 0, 0.05));
    add(box(0.16, 0.34, 0.3, MAT.metal, -0.05, 0.2, 0, 0.04));
    add(box(0.52, 0.08, 0.48, MAT.shell, 0, 0.39, 0, 0.035));
    fabric(0.52, 0.13, 0.4, 0.03, 0.47, 0, 0.06);

    const lean = lounge ? 0.16 : 0.08;
    const back = new THREE.Group();
    back.position.set(-0.22, 0.46, 0);
    back.rotation.z = lean;
    chair.add(back);
    const onBack = (mesh: THREE.Mesh, list?: THREE.Mesh[]) => {
      list?.push(mesh);
      back.add(mesh);
    };
    onBack(box(0.06, 0.74, 0.46, MAT.shell, -0.09, 0.36, 0, 0.028));
    onBack(box(0.11, 0.66, 0.4, mats.fabric, -0.015, 0.33, 0, 0.052), this.fabric);
    onBack(box(0.13, 0.28, 0.4, mats.fabric, -0.025, 0.76, 0, 0.06), this.fabric);
    for (const z of [-0.2, 0.2]) onBack(box(0.15, 0.22, 0.06, mats.fabric, 0, 0.76, z, 0.028), this.fabric);
    onBack(box(0.19, 0.17, 0.27, mats.cover, -0.036, 0.82, 0, 0.035), this.cover);

    for (const z of [-0.235, 0.235]) {
      if (lounge) {
        fabric(0.54, 0.24, 0.1, 0, 0.53, z, 0.045);
        add(box(0.1, 0.05, 0.1, MAT.metal, 0.27, 0.65, z, 0.02));
      } else {
        add(box(0.4, 0.055, 0.055, MAT.shell, -0.04, 0.63, z, 0.022));
        add(box(0.08, 0.06, 0.06, MAT.metal, 0.17, 0.63, z, 0.022));
      }
    }
    g.add(chair);

    if (seat.tray) {
      g.add(box(0.22, 0.022, 0.36, MAT.tableTop, 0.4, 0.72, 0, 0.008));
      g.add(box(0.14, 0.02, 0.04, MAT.metal, 0.56, 0.71, 0, 0.006));
    }
    if (seat.state === 'taken' && !seat.blocked) g.add(passenger(seat.row + seat.letter.charCodeAt(0)));

    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.y = 0.55;
    this.ring.visible = false;
    g.add(this.ring);

    this.hit = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.4, 0.52 * width), ringMat);
    this.hit.position.set(-0.04, 0.72, 0);
    this.hit.visible = false; // il Raycaster lo colpisce comunque
    this.hit.userData.seat = this;
    g.add(this.hit);

    g.position.set(seat.x, 0, seat.z);
    if (seat.facing === -1) g.rotation.y = Math.PI;
  }

  setState(state: SeatState) {
    this.seat.state = state;
    const mats = CLASS_MAT[this.seat.kind].seat[state];
    for (const m of this.fabric) m.material = mats.fabric;
    for (const m of this.cover) m.material = mats.cover;
  }

  update(time: number, showRing: boolean) {
    this.ring.visible = showRing && this.seat.state === 'picked';
    if (this.ring.visible) this.ring.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
  }
}
