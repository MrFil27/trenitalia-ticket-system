import * as THREE from 'three';
import { bogies } from './carriage';
import { carCenterX, CARS, COLORS, DIM } from './config';
import { MAT } from './materials';

const W = DIM.halfWidth + DIM.wall + 0.05;
const RING = 64;
export const END_LENGTH = 17;
const NOSE = 9;

function loft() {
  const steps = 96;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * END_LENGTH;
    const t = Math.max(0, (x - (END_LENGTH - NOSE)) / NOSE);
    const width = W * Math.max(0.06, Math.pow(1 - Math.pow(t, 2.4), 0.6));
    const top = 2.43 - 2.25 * Math.pow(t, 1.35);
    const bottom = -0.56 + 0.3 * t * t;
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

/** La livrea del muso è calcolata per pixel, così le linee restano nette. */
function noseLivery() {
  const material = MAT.livery.clone();
  material.onBeforeCompile = (shader) => {
    shader.uniforms.silver = { value: new THREE.Color(COLORS.silver) };
    shader.uniforms.black = { value: new THREE.Color(COLORS.black) };
    shader.vertexShader = `varying vec3 vBody;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvBody = position;',
    );
    shader.fragmentShader = `uniform vec3 silver; uniform vec3 black; varying vec3 vBody;\n${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float t = (vBody.x - ${(END_LENGTH - NOSE).toFixed(1)}) / ${NOSE.toFixed(1)};
      float y = vBody.y;
      float nose = clamp(t, 0.0, 1.0);
      float top = 2.43 - 2.25 * pow(nose, 1.35);
      float width = ${W.toFixed(3)} * max(0.06, pow(max(0.0, 1.0 - pow(nose, 2.4)), 0.6));
      if (t < -0.02 && y > 0.74 && y < 1.76 && mod(vBody.x, 1.9) > 0.14) diffuseColor.rgb = black;
      if (t < -0.02 && y > 1.79 && y < 1.99) diffuseColor.rgb = silver;
      if (abs(y - (0.35 + (0.4 - t) * 2.6)) < 0.2 && t > -0.22 && t < 0.4) diffuseColor.rgb = silver;
      if (t >= 0.38 && y > 0.22 + 0.1 * t && y < 0.62) diffuseColor.rgb = silver;
      if (t > 0.04 && t < 0.5 && y > top - 0.42 && abs(vBody.z) < width * 0.74) diffuseColor.rgb = black;
      if (t > 0.55 && t < 0.74 && abs(y - (1.22 - 0.8 * (t - 0.55))) < 0.07 && abs(vBody.z) > width * 0.55) diffuseColor.rgb = black;
      if (y < -0.24) diffuseColor.rgb = silver;`,
    );
  };
  return material;
}

export function buildEnds() {
  const group = new THREE.Group();
  const offset = DIM.carLength / 2 + DIM.carGap;
  const geometry = loft();
  const material = noseLivery();
  const make = (x: number, turn: number) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(geometry, material);
    body.castShadow = body.receiveShadow = true;
    const wheels = new THREE.Group();
    bogies(wheels, END_LENGTH);
    wheels.position.x = END_LENGTH / 2 - 1;
    g.add(body, wheels);
    g.position.x = x;
    g.rotation.y = turn;
    group.add(g);
  };
  make(carCenterX(0) + offset, 0);
  make(carCenterX(CARS.length - 1) - offset, Math.PI);
  return group;
}
