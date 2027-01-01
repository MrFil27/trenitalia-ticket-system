import * as THREE from 'three';
import { bogies } from './carriage';
import { carCenterX, CARS, COLORS, DIM } from './config';
import { MAT } from './materials';

const W = DIM.halfWidth + DIM.wall + 0.05;
export const END_LENGTH = DIM.carLength;
const NOSE = 15;
const STRAIGHT = END_LENGTH - NOSE;
const Y_MIN = -0.6;
const Y_MAX = 2.46;

const curve = (values: [number, number][]) => {
  const spline = new THREE.SplineCurve(values.map(([t, v]) => new THREE.Vector2(t, v)));
  const samples = spline.getPoints(200);
  return (t: number) => {
    const i = samples.findIndex((p) => p.x >= t);
    if (i <= 0) return i === 0 ? samples[0].y : samples[samples.length - 1].y;
    const a = samples[i - 1], b = samples[i];
    return THREE.MathUtils.lerp(a.y, b.y, (t - a.x) / (b.x - a.x || 1));
  };
};

const top = curve([[0, 2.43], [0.12, 2.42], [0.26, 2.28], [0.4, 1.92], [0.52, 1.52], [0.66, 1.27], [0.8, 1.08], [0.91, 0.86], [0.97, 0.62], [1, 0.34]]);
const bottom = curve([[0, -0.56], [0.6, -0.54], [0.85, -0.46], [0.95, -0.32], [1, 0.02]]);
const width = curve([[0, W], [0.3, W * 0.99], [0.5, W * 0.9], [0.68, W * 0.76], [0.82, W * 0.61], [0.92, W * 0.46], [0.975, W * 0.3], [1, 0.06]]);

const noseT = (x: number) => THREE.MathUtils.clamp((x - STRAIGHT) / NOSE, 0, 1);
const roundness = (t: number) => 0.42 + 0.36 * t;

function surface(x: number, angle: number, lift = 0) {
  const t = noseT(x);
  const e = roundness(t);
  const c = Math.cos(angle), s = Math.sin(angle);
  const half = (top(t) - bottom(t)) / 2;
  return new THREE.Vector3(
    x,
    (top(t) + bottom(t)) / 2 + Math.sign(s) * Math.pow(Math.abs(s), e) * half + lift,
    Math.sign(c) * Math.pow(Math.abs(c), e) * width(t),
  );
}

function grid(columns: number, rows: number, point: (u: number, v: number) => THREE.Vector3, flip = false) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= columns; i++) {
    for (let j = 0; j <= rows; j++) {
      const p = point(i / columns, j / rows);
      pos.push(p.x, p.y, p.z);
      uv.push(p.x / END_LENGTH, (p.y - Y_MIN) / (Y_MAX - Y_MIN));
    }
  }
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j, b = a + rows + 1;
      if (flip) idx.push(a, b, a + 1, a + 1, b, b + 1);
      else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function body() {
  const along = (u: number) => (u < 0.15 ? (u / 0.15) * STRAIGHT : STRAIGHT + ((u - 0.15) / 0.85) * NOSE);
  return grid(190, 96, (u, v) => surface(along(u), v * Math.PI * 2), true);
}

/** Fiancata disegnata in metri: x dall'aggancio verso la punta, y dal pavimento. */
function liveryTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(canvas.width / END_LENGTH, -canvas.height / (Y_MAX - Y_MIN));
  ctx.translate(0, -Y_MAX);

  const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
  const silver = hex(COLORS.silver), black = hex(COLORS.black), red = hex(COLORS.livery);
  const shape = (color: string, points: [number, number][], radius = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (radius) {
      const n = points.length;
      const mid = (i: number) => [(points[i % n][0] + points[(i + 1) % n][0]) / 2, (points[i % n][1] + points[(i + 1) % n][1]) / 2];
      ctx.moveTo(mid(n - 1)[0], mid(n - 1)[1]);
      points.forEach((p, i) => ctx.arcTo(p[0], p[1], mid(i)[0], mid(i)[1], radius));
    } else points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.closePath();
    ctx.fill();
  };
  const line = (color: string, weight: number, points: [number, number][]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
  };
  const rect = (color: string, x: number, y: number, w: number, h: number, r = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };

  rect(red, 0, Y_MIN, END_LENGTH, Y_MAX - Y_MIN);
  rect(silver, 0, Y_MIN, 10.5, -0.24 - Y_MIN);
  rect(silver, 0, 1.74, 10.6, 0.2);
  rect('#f1f1ee', 0, 0.16, 7.2, 0.045);

  shape(silver, [[7.6, 1.94], [12.2, 1.94], [16.6, 0.78], [13.9, 0.62], [10.2, -0.24], [7.4, -0.24], [11.6, 0.78], [10.4, 1.72]]);
  shape(silver, [[14, 0.62], [15.4, 0.92], [19.6, 0.66], [22.2, 0.52], [24, 0.46], [24, 0.14], [22, 0.16], [18, 0.22]]);
  shape(red, [[8.6, 1.72], [10.2, 1.72], [11.4, 0.86], [10.2, 0.72]]);

  rect(black, 0.15, 0.82, 6.9, 0.9, 0.16);
  for (let x = 1.9; x < 6.5; x += 1.72) rect(red, x, 0.82, 0.07, 0.9);
  shape(black, [[7.2, 0.82], [7.2, 1.72], [8.2, 1.72], [9.5, 0.82]], 0.12);
  line(silver, 0.05, [[7.2, 1.76], [8.3, 1.76], [9.75, 0.8]]);

  line('#7d0a14', 0.03, [[8.55, -0.24], [8.55, 1.98], [9.65, 1.98], [9.65, -0.24]]);
  line(black, 0.025, [[10.9, 2.45], [12.4, 1.75], [15.2, 0.35], [15.5, -0.6]]);
  rect(black, 10.75, 1.3, 0.55, 0.68, 0.14);
  rect('#37444f', 10.83, 1.38, 0.39, 0.22, 0.06);

  shape(black, [[10.9, 2.3], [13.4, 2.2], [16.3, 1.42], [15.2, 1.38], [13, 1.86]], 0.2);

  shape(silver, [[15.2, 1.2], [15.5, 0.88], [19.2, 0.72], [18.9, 1.0]], 0.1);
  shape(black, [[16.0, 1.2], [16.5, 0.98], [20.6, 0.68], [20.9, 0.8], [17.6, 1.17]], 0.12);
  ctx.fillStyle = '#dfe8f2';
  for (let i = 0; i < 6; i++) ctx.fillRect(18.5 + i * 0.28, 0.86 - i * 0.022, 0.15, 0.04);
  ctx.fillStyle = '#ff5a4d';
  for (let i = 0; i < 4; i++) ctx.fillRect(17 + i * 0.28, 0.98 - i * 0.022, 0.12, 0.035);

  line('#7d0a14', 0.022, [[22.3, -0.4], [22.1, 0.2], [22.5, 0.75], [23.2, 1.0]]);
  line('#7d0a14', 0.018, [[15.6, 1.35], [20.8, 0.93], [22.5, 0.75]]);
  for (let x = 1; x < 7; x += 1.5) rect('#6d737a', x, -0.52, 0.9, 0.2, 0.05);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  return map;
}

function windshield() {
  const group = new THREE.Group();
  const from = STRAIGHT + NOSE * 0.26;
  const to = STRAIGHT + NOSE * 0.53;
  const pane = (k: number, f: number, lift: number) => {
    const x = THREE.MathUtils.lerp(from, to, k);
    const round = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k * 2 - 1), 4)), 0.35);
    const fraction = THREE.MathUtils.clamp(f * THREE.MathUtils.lerp(0.8, 0.62, k) * (0.45 + 0.55 * round), -1, 1);
    const e = roundness(noseT(x));
    const angle = Math.acos(Math.sign(fraction) * Math.pow(Math.abs(fraction), 1 / e));
    return surface(x, angle, lift);
  };
  const frame = new THREE.Mesh(grid(48, 32, (k, v) => pane(k * 1.08 - 0.04, (v * 2 - 1) * 1.08, 0.008)), MAT.silver);
  const glass = new THREE.Mesh(grid(48, 32, (k, v) => pane(k, v * 2 - 1, 0.018)), MAT.windshield);
  group.add(frame, glass);

  for (const side of [-1, 1]) {
    const arm = new THREE.CatmullRomCurve3([pane(0.98, side * 0.18, 0.05), pane(0.72, side * 0.4, 0.07), pane(0.4, side * 0.62, 0.05)]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(arm, 24, 0.018, 6), MAT.armrest));
  }
  return group;
}

export function buildEnds() {
  const group = new THREE.Group();
  const offset = DIM.carLength / 2 + DIM.carGap;
  const geometry = body();
  const paint = MAT.livery.clone();
  paint.color.set(0xffffff);
  paint.map = liveryTexture();
  paint.side = THREE.DoubleSide;
  const cap = new THREE.Shape(
    Array.from({ length: 64 }, (_, i) => {
      const p = surface(0, (i / 64) * Math.PI * 2);
      return new THREE.Vector2(p.z, p.y);
    }),
  );
  const capGeometry = new THREE.ShapeGeometry(cap).rotateY(-Math.PI / 2);
  const glazing = windshield();

  const make = (x: number, turn: number) => {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(geometry, paint);
    shell.castShadow = shell.receiveShadow = true;
    const wheels = new THREE.Group();
    bogies(wheels, END_LENGTH - 6);
    wheels.position.x = (END_LENGTH - 6) / 2;
    g.add(shell, new THREE.Mesh(capGeometry, MAT.shell), glazing.clone(), wheels);
    g.position.x = x;
    g.rotation.y = turn;
    group.add(g);
  };
  make(carCenterX(0) + offset, 0);
  make(carCenterX(CARS.length - 1) - offset, Math.PI);
  return group;
}
