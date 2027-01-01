import * as THREE from 'three';
import { box } from './geometry';
import { CLASS_MAT, MAT } from './materials';
import type { Seat, SeatState } from './model';
import { buildSeatGeometry, type Slot } from './seatGeometry';

const sphere = new THREE.SphereGeometry(0.115, 20, 14);
const hairCap = new THREE.SphereGeometry(0.123, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
const torso = new THREE.CapsuleGeometry(0.15, 0.28, 6, 14);
const swivel = new THREE.CylinderGeometry(0.24, 0.3, 0.05, 28);
const ringGeo = new THREE.TorusGeometry(0.33, 0.018, 8, 40);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x7dffa8 });
const chairs = { standard: buildSeatGeometry(false), lounge: buildSeatGeometry(true) };

function part(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, 0);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function passenger(seed: number) {
  const g = new THREE.Group();
  const clothes = MAT.clothes[seed % MAT.clothes.length];
  const body = part(torso, clothes, -0.05, 0.8);
  body.scale.set(0.8, 1, 1.15);
  g.add(body, part(sphere, MAT.skin, -0.04, 1.14));
  const hair = part(hairCap, MAT.hair, -0.048, 1.15);
  hair.rotation.z = 0.35;
  g.add(hair);
  for (const z of [-0.1, 0.1]) {
    g.add(box(0.4, 0.13, 0.15, MAT.trousers, 0.11, 0.57, z, 0.05));
    g.add(box(0.13, 0.46, 0.13, MAT.trousers, 0.29, 0.27, z, 0.05));
  }
  return g;
}

export class SeatView {
  readonly group = new THREE.Group();
  readonly hit: THREE.Mesh;
  private parts: [Slot, THREE.Mesh][] = [];
  private ring = new THREE.Mesh(ringGeo, ringMat);

  constructor(readonly seat: Seat) {
    const g = this.group;
    const lounge = seat.kind === 'executive';
    const width = lounge ? 1.4 : seat.kind === 'business' || seat.kind === 'bistro' ? 1.08 : 0.98;
    const chair = new THREE.Group();
    chair.scale.z = width;
    for (const [slot, geometry] of chairs[lounge ? 'lounge' : 'standard']) {
      const mesh = part(geometry, this.material(slot, seat.state), 0, 0);
      this.parts.push([slot, mesh]);
      chair.add(mesh);
    }
    if (lounge) chair.add(part(swivel, MAT.metal, 0, 0.03));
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

    this.hit = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.45, 0.53 * width), ringMat);
    this.hit.position.set(-0.04, 0.74, 0);
    this.hit.visible = false; // il Raycaster lo colpisce comunque
    this.hit.userData.seat = this;
    g.add(this.hit);

    g.position.set(seat.x, 0, seat.z);
    if (seat.facing === -1) g.rotation.y = Math.PI;
  }

  private material(slot: Slot, state: SeatState) {
    const mats = CLASS_MAT[this.seat.kind].seat[state];
    if (slot === 'fabric' || slot === 'cover' || slot === 'shell') return mats[slot];
    return slot === 'metal' ? MAT.metal : slot === 'dark' ? MAT.armrest : MAT.seam;
  }

  setState(state: SeatState) {
    this.seat.state = state;
    for (const [slot, mesh] of this.parts) mesh.material = this.material(slot, state);
  }

  update(time: number, showRing: boolean) {
    this.ring.visible = showRing && this.seat.state === 'picked';
    if (this.ring.visible) this.ring.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
  }
}
