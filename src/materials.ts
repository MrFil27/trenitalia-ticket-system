import * as THREE from 'three';
import { COLORS } from './config';
import type { SeatState } from './model';

const std = (color: number, roughness = 0.75, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const MAT = {
  livery: new THREE.MeshPhysicalMaterial({ color: COLORS.livery, roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.12 }),
  liveryDark: std(COLORS.liveryDark, 0.4, 0.3),
  stripe: std(COLORS.stripe, 0.25, 0.7),
  darkGlass: std(COLORS.glass, 0.08, 0.6),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfe0ee, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.1, depthWrite: false }),
  wall: std(COLORS.interiorWall, 0.7),
  floor: std(COLORS.floor, 0.95),
  aisle: std(COLORS.aisle, 1),
  table: std(COLORS.table, 0.25, 0.05),
  metal: std(COLORS.metal, 0.3, 0.85),
  shell: std(COLORS.shell, 0.45, 0.2),
  trim: std(COLORS.trim, 0.5),
  wheel: std(0x24262b, 0.5, 0.6),
  cup: std(0xffffff, 0.35),
  laptop: std(0x787e88, 0.3, 0.7),
  skin: std(0xd0a184, 0.8),
  hair: std(0x332620, 0.9),
  clothes: [std(0x35557a), std(0x6d5b7b), std(0x3f6b58), std(0x9a6a45)],
  trousers: std(0x2b2f3a, 0.9),
};

export const SEAT_MAT: Record<SeatState, { fabric: THREE.Material; cover: THREE.Material }> = {
  free: { fabric: std(COLORS.seatFree, 0.7), cover: std(COLORS.coverFree, 0.6) },
  taken: { fabric: std(COLORS.seatTaken, 0.85), cover: std(COLORS.coverTaken, 0.85) },
  picked: {
    fabric: std(COLORS.seatPicked, 0.5, 0.1, { emissive: COLORS.seatPicked, emissiveIntensity: 0.25 }),
    cover: std(COLORS.coverPicked, 0.5),
  },
};
