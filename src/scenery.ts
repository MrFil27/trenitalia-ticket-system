import * as THREE from 'three';
import { carCenterX, CAR_COUNT, DIM } from './config';

const SPAN = 480;
const TILE = 160;
const Y = DIM.groundY;

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a: number, b: number) => a + rnd() * (b - a);

function fieldTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7f9a55';
  ctx.fillRect(0, 0, size, size);
  const colors = ['#8aa65a', '#a9a85f', '#c2ac6b', '#6f8c4b', '#93ad66', '#9b8355'];
  for (let i = 0; i < 90; i++) {
    const w = range(70, 250), h = range(60, 200), x = range(0, size), y = range(0, size);
    const color = colors[Math.floor(rnd() * colors.length)];
    for (const ox of [-size, 0]) {
      for (const oy of [-size, 0]) {
        ctx.fillStyle = color;
        ctx.fillRect(x + ox, y + oy, w, h);
        ctx.strokeStyle = 'rgba(60,80,40,.25)';
        for (let l = 8; l < h; l += 9) ctx.strokeRect(x + ox, y + oy + l, w, 0);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

interface Item { x: number; y: number; z: number; sx: number; sy: number; sz: number; ry: number }

class Scroller {
  readonly mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);

  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, private items: Item[], private span = SPAN) {
    this.mesh = new THREE.InstancedMesh(geo, mat, items.length);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.update(0, 0);
  }

  update(travel: number, center: number) {
    this.items.forEach((it, i) => {
      const half = this.span / 2;
      const rel = ((((it.x - travel - center + half) % this.span) + this.span) % this.span) - half;
      this.q.setFromAxisAngle(this.up, it.ry);
      this.m.compose(this.p.set(center + rel, it.y, it.z), this.q, this.s.set(it.sx, it.sy, it.sz));
      this.mesh.setMatrixAt(i, this.m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

const mat = (color: number, roughness = 0.9, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

function scatter(n: number, minZ: number, maxZ: number, make: (x: number, z: number) => Item): Item[] {
  return Array.from({ length: n }, () => {
    const side = rnd() < 0.5 ? -1 : 1;
    return make(range(0, SPAN), side * range(minZ, maxZ));
  });
}

export function buildScenery() {
  const group = new THREE.Group();

  const tex = fieldTexture();
  tex.repeat.set(1600 / TILE, 800 / TILE);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 800), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = Y;
  ground.receiveShadow = true;
  group.add(ground);

  const length = 900;
  const center = carCenterX(CAR_COUNT - 1) / 2;
  const tracks = [0, -4.6];
  for (const z of tracks) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(length, 0.16, 3.4), mat(0x8b857c, 1));
    bed.position.set(center, Y + 0.08, z);
    bed.receiveShadow = true;
    group.add(bed);
    for (const dz of [-0.75, 0.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.11, 0.09), mat(0xa4a8ae, 0.35, 0.85));
      rail.position.set(center, Y + 0.27, z + dz);
      group.add(rail);
    }
  }
  const sleepers = tracks.flatMap((z) =>
    Array.from({ length: 200 }, (_, i) => ({ x: i * 0.7, y: Y + 0.19, z, sx: 1, sy: 1, sz: 1, ry: 0 })),
  );

  const trees = scatter(420, 9, 130, (x, z) => {
    const s = range(0.7, 1.6);
    return { x, z, y: Y + 1.7 * s, sx: s, sy: s * range(0.9, 1.4), sz: s, ry: range(0, 3) };
  });
  const trunks = trees.map((t) => ({ ...t, y: Y + 0.4 * t.sy }));
  const houses = scatter(46, 16, 110, (x, z) => ({ x, z, y: Y + 1.25, sx: range(0.8, 1.5), sy: 1, sz: range(0.8, 1.2), ry: range(-0.5, 0.5) }));
  const roofs = houses.map((h) => ({ ...h, y: Y + 3.05, ry: h.ry }));
  const hills = scatter(40, 190, 330, (x, z) => ({ x, z, y: Y - 2, sx: range(30, 75), sy: range(10, 32), sz: range(25, 55), ry: range(0, 3) }));
  const poles = Array.from({ length: 16 }, (_, i) => ({ x: i * 30, y: Y + 3, z: -7.4, sx: 1, sy: 1, sz: 1, ry: 0 }));
  const arms = poles.map((p) => ({ ...p, y: Y + 5.8, z: -6.95 }));

  const roofGeo = new THREE.ConeGeometry(2.3, 1.1, 4).rotateY(Math.PI / 4);
  const scrollers = [
    new Scroller(new THREE.BoxGeometry(0.26, 0.08, 2.5), mat(0x5a4b40), sleepers, 140),
    new Scroller(new THREE.IcosahedronGeometry(1.15, 1), mat(0x4f7a3a, 1), trees),
    new Scroller(new THREE.CylinderGeometry(0.16, 0.22, 1.2, 6), mat(0x6b4f38), trunks),
    new Scroller(new THREE.BoxGeometry(3, 2.5, 3), mat(0xe7d3b4), houses),
    new Scroller(roofGeo, mat(0xa9553c), roofs),
    new Scroller(new THREE.SphereGeometry(1, 20, 12), mat(0x718f66, 1), hills),
    new Scroller(new THREE.CylinderGeometry(0.07, 0.1, 6, 8), mat(0x8d929a, 0.4, 0.7), poles),
    new Scroller(new THREE.BoxGeometry(0.08, 0.08, 1), mat(0x8d929a, 0.4, 0.7), arms),
  ];
  for (const s of scrollers) group.add(s.mesh);

  let travel = 0;
  return {
    group,
    update(dt: number, cameraX: number) {
      travel = (travel + dt * 34) % (SPAN * TILE * 7);
      tex.offset.x = (travel / TILE) % 1;
      for (const s of scrollers) s.update(travel, cameraX);
    },
  };
}

export function buildSky() {
  const geo = new THREE.SphereGeometry(520, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying float h; void main(){ vec3 c = mix(vec3(.80,.86,.90), vec3(.30,.52,.80), smoothstep(0.0,0.45,h)); gl_FragColor = vec4(c,1.0);
      #include <colorspace_fragment>
    }`,
  });
  return new THREE.Mesh(geo, material);
}
