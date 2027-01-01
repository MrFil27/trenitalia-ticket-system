import * as THREE from 'three';
import { carCenterX, CAR_COUNT, DIM } from './config';
import { bogies } from './carriage';
import { box } from './geometry';
import { MAT } from './materials';

const W = DIM.halfWidth + DIM.wall;
const RING = 40;

function loft(length: number, nose: number) {
  const steps = 48;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * length;
    const t = Math.max(0, (x - (length - nose)) / nose);
    const width = W * Math.max(0.06, Math.pow(1 - Math.pow(t, 2.6), 0.6));
    const top = 2.4 - 2.25 * Math.pow(t, 1.5);
    const bottom = -0.3 + 0.12 * t;
    for (let j = 0; j < RING; j++) {
      const a = (j / RING) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      pos.push(
        x,
        (top + bottom) / 2 + Math.sign(s) * Math.pow(Math.abs(s), 0.45) * (top - bottom) / 2,
        Math.sign(c) * Math.pow(Math.abs(c), 0.45) * width,
      );
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < RING; j++) {
      const a = i * RING + j, b = i * RING + ((j + 1) % RING);
      idx.push(a, a + RING, b, b, a + RING, b + RING);
    }
  }
  for (let j = 1; j < RING - 1; j++) idx.push(0, j, j + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function endCar(length: number, nose: number) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(loft(length, nose), MAT.livery);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const straight = length - nose;
  for (const side of [-1, 1]) {
    g.add(box(straight, 0.72, 0.03, MAT.darkGlass, straight / 2, 1.25, side * (W + 0.005)));
    g.add(box(straight, 0.09, 0.03, MAT.stripe, straight / 2, 0.5, side * (W + 0.01)));
  }
  g.add(box(straight - 1.5, 0.08, 1.5, MAT.shell, straight / 2, 2.4, 0, 0.03));
  const windshield = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), MAT.darkGlass);
  windshield.scale.set(1.5, 0.28, 0.72);
  windshield.position.set(straight + nose * 0.42, 1.72, 0);
  windshield.rotation.z = -0.27;
  g.add(windshield);
  return g;
}

export function buildEnds() {
  const group = new THREE.Group();
  const length = 17;
  const offset = DIM.carLength / 2 + DIM.carGap;

  const head = endCar(length, 7.5);
  head.position.x = carCenterX(0) + offset;
  const tail = endCar(length, 7.5);
  tail.rotation.y = Math.PI;
  tail.position.x = carCenterX(CAR_COUNT - 1) - offset;

  for (const car of [head, tail]) {
    const wheels = new THREE.Group();
    bogies(wheels, length);
    wheels.position.x = length / 2 - 1;
    car.add(wheels);
    group.add(car);
  }
  return group;
}
