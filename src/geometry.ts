import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = new Map<string, THREE.BufferGeometry>();

export function box(
  w: number, h: number, d: number,
  material: THREE.Material | THREE.Material[],
  x = 0, y = 0, z = 0,
  radius = 0,
) {
  const key = `${w},${h},${d},${radius}`;
  let geo = cache.get(key);
  if (!geo) {
    geo = radius ? new RoundedBoxGeometry(w, h, d, 3, radius) : new THREE.BoxGeometry(w, h, d);
    cache.set(key, geo);
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
