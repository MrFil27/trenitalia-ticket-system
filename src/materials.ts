import * as THREE from 'three';
import { COLORS, UPHOLSTERY, type CarClass } from './config';
import type { SeatState } from './model';

export const std = (color: number, roughness = 0.75, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

const paint = (color: number) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });

export const MAT = {
  livery: paint(COLORS.livery),
  silver: std(COLORS.silver, 0.28, 0.65),
  white: std(COLORS.white, 0.35, 0.1),
  green: std(0x0f8a4b, 0.4),
  black: std(COLORS.black, 0.1, 0.6),
  glass: std(0xbfe0ee, 0.05, 0.4, { transparent: true, opacity: 0.14, depthWrite: false }),
  wall: std(COLORS.interiorWall, 0.7),
  blind: std(0xd3d1cc, 0.95),
  metal: std(COLORS.metal, 0.3, 0.85),
  shell: std(COLORS.shell, 0.45, 0.25),
  armrest: std(0x26282c, 0.5, 0.2),
  seam: std(0x4a4a4e, 0.8),
  windshield: std(0x0c1218, 0.04, 0.9, { envMapIntensity: 1.6 }),
  tableTop: std(0x17181b, 0.18, 0.35),
  stone: std(0x2a201c, 0.15, 0.3),
  counter: std(0xa8a29a, 0.5, 0.2),
  chair: std(0xc8873a, 0.5),
  wheel: std(0x24262b, 0.5, 0.6),
  cup: std(0xffffff, 0.35),
  laptop: std(0x787e88, 0.3, 0.7),
  skin: std(0xd0a184, 0.8),
  hair: std(0x332620, 0.9),
  clothes: [std(0x35557a), std(0x6d5b7b), std(0x3f6b58), std(0x2f3136)],
  trousers: std(0x2b2f3a, 0.9),
  light: new THREE.MeshBasicMaterial({ color: 0xfff3dc }),
  screen: new THREE.MeshBasicMaterial({ color: 0x2f6fd6 }),
};


export const CLASS_MAT = {} as Record<CarClass, {
  floor: THREE.Material;
  lowerWall: THREE.Material;
  seat: Record<SeatState, Record<'fabric' | 'cover' | 'shell', THREE.Material>>;
}>;

const darken = (color: number, amount: number) => new THREE.Color(color).lerp(new THREE.Color(0x15161a), amount).getHex();

const picked = {
  fabric: std(COLORS.picked, 0.45, 0.05, { emissive: COLORS.picked, emissiveIntensity: 0.3 }),
  cover: std(0xffffff, 0.4),
  shell: std(darken(COLORS.picked, 0.35), 0.4, 0.2),
};

for (const [kind, u] of Object.entries(UPHOLSTERY) as [CarClass, (typeof UPHOLSTERY)[CarClass]][]) {
  CLASS_MAT[kind] = {
    floor: std(u.floor, 0.95),
    lowerWall: std(u.lowerWall, 0.7),
    seat: {
      free: { fabric: std(u.fabric, 0.42, 0.08), cover: std(u.cover, 0.55), shell: std(u.shell, 0.22, 0.45) },
      taken: { fabric: std(darken(u.fabric, 0.65), 0.7), cover: std(darken(u.cover, 0.6), 0.8), shell: std(darken(u.shell, 0.55), 0.5, 0.3) },
      picked,
    },
  };
}
