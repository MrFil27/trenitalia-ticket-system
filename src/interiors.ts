import * as THREE from 'three';
import { DIM } from './config';
import { box } from './geometry';
import { MAT, std } from './materials';
import type { Bay, Car } from './model';

const { halfWidth: W } = DIM;

function cylinder(radiusTop: number, radiusBottom: number, height: number, mat: THREE.Material, x: number, y: number, z: number) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 20), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function canvasPlane(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, cw: number, ch: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * h) / w);
  draw(canvas.getContext('2d')!, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true }));
}

export function tableFor(car: Car, bay: Bay) {
  const g = new THREE.Group();
  g.position.x = bay.x;

  if (car.kind === 'executive') {
    for (const seat of bay.seats) {
      const z = Math.sign(seat.z) * 1.3;
      g.add(box(0.34, 0.04, 0.26, MAT.stone, seat.facing * 0.55, 0.66, z, 0.012));
      g.add(cylinder(0.03, 0.045, 0.64, MAT.metal, seat.facing * 0.55, 0.33, z));
    }
    return g;
  }

  const width = bay.sizeZ * 0.78;
  const z = bay.z + bay.side * 0.08;
  for (const dz of [-1, 1]) g.add(box(0.52, 0.035, width / 2 - 0.012, MAT.tableTop, 0, 0.74, z + (dz * width) / 4, 0.012));
  g.add(box(0.54, 0.028, 0.05, MAT.metal, 0, 0.738, z, 0.008));
  g.add(box(0.09, 0.72, 0.09, MAT.metal, 0, 0.36, bay.side * 1.3, 0.03));
  g.add(cylinder(0.038, 0.03, 0.095, MAT.cup, 0.12, 0.81, z + bay.side * 0.18));
  if (bay.index % 3 === 0) g.add(box(0.23, 0.018, 0.33, MAT.laptop, -0.1, 0.767, z - bay.side * 0.1, 0.006));

  if (car.kind === 'business' || car.kind === 'bistro') {
    const edge = DIM.bayLength / 2 + 0.06;
    const screen = box(0.025, 0.55, bay.sizeZ, MAT.glass, edge, 1.15, bay.z);
    screen.castShadow = false;
    g.add(screen, box(0.04, 0.04, bay.sizeZ, MAT.metal, edge, 1.44, bay.z, 0.01));
  }
  return g;
}

function menuBoard() {
  return canvasPlane(3.2, 0.62, (ctx, w, h) => {
    ctx.fillStyle = '#a90f1f';
    ctx.fillRect(0, 0, w, h);
    ['Caffetteria', 'Panini', 'Primi', 'Bevande'].forEach((label, i) => {
      const x = (i * w) / 4 + 18;
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText(label, x, 52);
      ctx.fillRect(x, 66, w / 4 - 44, 3);
      for (let r = 0; r < 4; r++) {
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.fillRect(x, 90 + r * 24, 140 - (r % 2) * 40, 7);
        ctx.fillRect(x + 170, 90 + r * 24, 34, 7);
      }
    });
  });
}

export function buildBar() {
  const g = new THREE.Group();
  const x = -4.6;
  const length = 6.4;
  g.add(box(length, 1.02, 0.5, MAT.counter, x, 0.51, 0.2, 0.06));
  g.add(box(length + 0.16, 0.07, 0.66, MAT.stone, x, 1.07, 0.18, 0.03));
  g.add(box(length + 0.1, 0.04, 0.04, MAT.metal, x, 0.24, -0.09, 0.015));
  g.add(box(length, 1.9, 0.1, MAT.stone, x, 0.95, W - 0.1, 0.02));
  const board = menuBoard();
  board.position.set(x - 0.6, 1.58, W - 0.16);
  board.rotation.y = Math.PI;
  g.add(board);
  const snacks = [0xd9a21b, 0xb3001b, 0x2563a8, 0x3f8f4e, 0xe8601c].map((c) => std(c, 0.5));
  for (let i = 0; i < 60; i++) {
    const row = Math.floor(i / 30);
    g.add(box(0.1, 0.14, 0.08, snacks[(i * 7) % snacks.length], x - 2.9 + (i % 30) * 0.14, 0.9 + row * 0.24, W - 0.2, 0.01));
  }
  g.add(box(0.55, 0.38, 0.34, MAT.metal, x + 2.4, 1.3, 0.25, 0.06));
  for (const dx of [-1.6, -0.6, 0.5]) g.add(cylinder(0.07, 0.05, 0.13, MAT.cup, x + dx, 1.17, 0.1));
  for (const end of [-1, 1]) g.add(box(0.08, 1.95, 1.2, MAT.wall, x + end * (length / 2 + 0.15), 0.97, 0.8, 0.02));
  return g;
}

export function buildMeetingRoom() {
  const g = new THREE.Group();
  const x = -8;
  g.add(box(2.1, 0.06, 0.62, MAT.stone, x, 0.76, 0.1, 0.025));
  g.add(box(1.5, 0.012, 0.1, MAT.light, x, 0.797, 0.1));
  g.add(box(0.5, 0.72, 0.22, MAT.metal, x, 0.37, 0.1, 0.05));
  const places: [number, number, number][] = [
    [-0.7, -0.62, 1], [0.35, -0.62, 1], [-0.7, 0.85, -1], [0.35, 0.85, -1],
  ];
  const chair = (cx: number, cz: number, angle: number) => {
    const c = new THREE.Group();
    c.add(cylinder(0.2, 0.22, 0.03, MAT.metal, 0, 0.03, 0), cylinder(0.035, 0.035, 0.42, MAT.metal, 0, 0.24, 0));
    c.add(box(0.42, 0.07, 0.44, MAT.chair, 0, 0.47, 0, 0.03), box(0.06, 0.48, 0.42, MAT.chair, -0.2, 0.74, 0, 0.028));
    c.position.set(cx, 0, cz);
    c.rotation.y = angle;
    g.add(c);
  };
  for (const [dx, z, dir] of places) chair(x + dx, z, (-dir * -Math.PI) / 2);
  chair(x - 1.42, 0.1, 0);
  for (const end of [-1.95, 1.55]) {
    for (const side of [-1, 1]) {
      const pane = box(0.03, 1.8, 0.95, MAT.glass, x + end, 0.9, side * 0.96);
      pane.castShadow = false;
      g.add(pane, box(0.05, 0.05, 0.95, MAT.metal, x + end, 1.8, side * 0.96, 0.015));
    }
  }
  g.add(box(0.05, 0.42, 0.68, MAT.black, x - 1.9, 1.45, 0.1, 0.015));
  g.add(box(0.012, 0.36, 0.62, MAT.screen, x - 1.87, 1.45, 0.1));
  return g;
}
