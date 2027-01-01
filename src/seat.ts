import * as THREE from 'three';
import { box } from './geometry';
import { MAT, SEAT_MAT } from './materials';
import type { Seat, SeatState } from './model';

const sphere = new THREE.SphereGeometry(0.115, 20, 14);
const hairCap = new THREE.SphereGeometry(0.123, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
const torso = new THREE.CapsuleGeometry(0.15, 0.28, 6, 14);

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
  private ring: THREE.Mesh;

  constructor(readonly seat: Seat) {
    const g = this.group;
    const { fabric, cover } = SEAT_MAT[seat.state];
    const add = (list: THREE.Mesh[] | null, m: THREE.Mesh) => {
      list?.push(m);
      g.add(m);
      return m;
    };
    add(null, box(0.12, 0.34, 0.34, MAT.metal, -0.05, 0.19, 0, 0.03));
    add(null, box(0.52, 0.07, 0.5, MAT.shell, 0, 0.39, 0, 0.03));
    add(this.fabric, box(0.5, 0.12, 0.44, fabric, 0.03, 0.46, 0, 0.055));
    const shell = add(null, box(0.07, 0.8, 0.5, MAT.shell, -0.32, 0.86, 0, 0.032));
    const back = add(this.fabric, box(0.11, 0.7, 0.44, fabric, -0.25, 0.86, 0, 0.05));
    shell.rotation.z = back.rotation.z = 0.08;
    add(null, box(0.082, 0.028, 0.47, MAT.trim, -0.352, 1.24, 0, 0.01));
    add(this.fabric, box(0.13, 0.22, 0.34, fabric, -0.26, 1.2, 0, 0.06));
    add(this.cover, box(0.02, 0.13, 0.28, cover, -0.188, 1.22, 0, 0.008));
    for (const z of [-0.245, 0.245]) add(null, box(0.4, 0.06, 0.045, MAT.shell, -0.05, 0.62, z, 0.02));

    if (seat.state === 'taken') g.add(passenger(seat.row + seat.letter.charCodeAt(0)));

    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.018, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xffd257 }),
    );
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.y = 0.54;
    this.ring.visible = false;
    g.add(this.ring);

    this.hit = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.3, 0.52), new THREE.MeshBasicMaterial());
    this.hit.position.set(-0.04, 0.68, 0);
    this.hit.visible = false; // il Raycaster lo colpisce comunque
    this.hit.userData.seat = this;
    g.add(this.hit);

    g.position.set(seat.x, 0, seat.z);
    if (seat.facing === -1) g.rotation.y = Math.PI;
  }

  setState(state: SeatState) {
    this.seat.state = state;
    for (const m of this.fabric) m.material = SEAT_MAT[state].fabric;
    for (const m of this.cover) m.material = SEAT_MAT[state].cover;
  }

  update(time: number, showRing: boolean) {
    this.ring.visible = showRing && this.seat.state === 'picked';
    if (this.ring.visible) this.ring.scale.setScalar(1 + Math.sin(time * 4) * 0.06);
  }
}
