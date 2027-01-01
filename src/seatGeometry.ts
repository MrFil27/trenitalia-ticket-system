import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Slot = 'fabric' | 'cover' | 'shell' | 'dark' | 'metal' | 'seam';

type Point = [number, number];

function profile(side: Point[], depth: number, bevel: number) {
  const right = side.map(([z, y]) => new THREE.Vector2(z, y));
  const left = [...right].reverse().map((p) => new THREE.Vector2(-p.x, p.y));
  const curve = new THREE.SplineCurve([...right, ...left]);
  const shape = new THREE.Shape(curve.getPoints(48));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, depth - bevel * 2),
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -Math.max(0.002, depth - bevel * 2) / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function rounded(w: number, h: number, d: number, r: number, x: number, y: number, z: number, turnY = 0) {
  const geo = new RoundedBoxGeometry(w, h, d, 3, r);
  geo.rotateY(turnY);
  geo.translate(x, y, z);
  return geo;
}

const BACK: Point[] = [
  [0.12, 0.01], [0.2, 0.06], [0.205, 0.24], [0.17, 0.4], [0.215, 0.56], [0.22, 0.63],
  [0.17, 0.69], [0.185, 0.78], [0.18, 0.9], [0.13, 0.96], [0.04, 0.975],
];

const SHELL: Point[] = [
  [0.14, -0.02], [0.23, 0.05], [0.235, 0.25], [0.2, 0.4], [0.245, 0.56], [0.25, 0.65],
  [0.195, 0.71], [0.205, 0.78], [0.198, 0.91], [0.14, 0.985], [0.04, 1.0],
];

const COVER: Point[] = [[0.08, 0.7], [0.13, 0.73], [0.135, 0.87], [0.13, 0.965], [0.09, 0.992], [0.03, 0.996]];

export function buildSeatGeometry(lounge: boolean) {
  const parts: Record<Slot, THREE.BufferGeometry[]> = { fabric: [], cover: [], shell: [], dark: [], metal: [], seam: [] };

  const lean = new THREE.Matrix4()
    .makeTranslation(-0.2, 0.44, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(lounge ? 0.17 : 0.11));
  const onBack = (slot: Slot, geo: THREE.BufferGeometry) => parts[slot].push(geo.applyMatrix4(lean));

  onBack('shell', profile(SHELL, 0.075, 0.03).translate(-0.085, 0, 0));
  onBack('fabric', profile(BACK, 0.105, 0.045).translate(-0.01, 0, 0));
  onBack('cover', profile(COVER, 0.205, 0.022).translate(-0.028, 0, 0));
  for (const z of [-1, 1]) {
    onBack('fabric', rounded(0.14, 0.23, 0.052, 0.025, 0.015, 0.815, z * 0.177, z * 0.34));
    onBack('fabric', rounded(0.07, 0.34, 0.06, 0.028, 0.03, 0.22, z * 0.165, z * 0.2));
    onBack('dark', rounded(0.025, 0.13, 0.022, 0.01, -0.135, 0.66, z * 0.17, 0));
  }
  onBack('seam', rounded(0.006, 0.008, 0.28, 0.003, 0.045, 0.405, 0, 0));
  onBack('seam', rounded(0.006, 0.008, 0.34, 0.003, 0.045, 0.665, 0, 0));
  if (lounge) for (const z of [-0.07, 0.07]) onBack('seam', rounded(0.006, 0.6, 0.007, 0.003, 0.045, 0.34, z, 0));
  onBack('dark', rounded(0.014, 0.2, 0.28, 0.006, -0.125, 0.27, 0, 0));
  onBack('metal', rounded(0.016, 0.016, 0.28, 0.006, -0.135, 0.375, 0, 0));

  parts.fabric.push(rounded(0.46, 0.11, 0.36, 0.052, 0.04, 0.47, 0));
  for (const z of [-0.19, 0.19]) parts.fabric.push(rounded(0.48, 0.13, 0.08, 0.038, 0.03, 0.48, z));
  parts.seam.push(rounded(0.007, 0.006, 0.28, 0.002, 0.16, 0.527, 0));
  parts.shell.push(rounded(0.5, 0.08, 0.48, 0.035, 0, 0.39, 0));
  parts.dark.push(rounded(0.18, 0.34, 0.26, 0.05, -0.05, 0.2, 0));
  parts.metal.push(rounded(0.34, 0.04, 0.34, 0.015, -0.05, 0.04, 0));

  for (const z of [-0.255, 0.255]) {
    if (lounge) {
      parts.fabric.push(rounded(0.56, 0.22, 0.11, 0.05, 0, 0.54, z));
      parts.shell.push(rounded(0.58, 0.05, 0.12, 0.022, 0, 0.42, z));
      parts.metal.push(rounded(0.14, 0.035, 0.1, 0.015, 0.22, 0.655, z));
    } else {
      parts.shell.push(rounded(0.05, 0.2, 0.05, 0.022, -0.17, 0.54, z));
      parts.shell.push(rounded(0.38, 0.045, 0.06, 0.022, 0, 0.625, z));
      parts.dark.push(rounded(0.25, 0.025, 0.062, 0.012, 0.02, 0.658, z));
      parts.metal.push(rounded(0.05, 0.05, 0.064, 0.022, 0.195, 0.625, z));
    }
  }

  return Object.entries(parts)
    .filter(([, list]) => list.length)
    .map(([slot, list]) => [slot as Slot, mergeGeometries(list)] as const);
}
