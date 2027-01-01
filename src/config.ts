export const COLORS = {
  livery: 0xb3001b,
  liveryDark: 0x6e0012,
  stripe: 0xd9dce1,
  glass: 0x22303c,
  interiorWall: 0xe9e6e0,
  floor: 0x4a4d55,
  aisle: 0x6b1822,
  table: 0xf1ede5,
  metal: 0xb9bec6,
  shell: 0x3a3d44,
  trim: 0xe8731c,
  seatFree: 0x8f9bab,
  coverFree: 0x2f9e6b,
  seatTaken: 0x454850,
  coverTaken: 0x2c2e34,
  seatPicked: 0xf2a900,
  coverPicked: 0xb3001b,
};

export const DIM = {
  carLength: 24,
  carGap: 0.9,
  halfWidth: 1.45,
  wall: 0.09,
  sill: 0.78,
  windowTop: 1.72,
  wallTop: 2.02,
  bays: 9,
  bayLength: 2.15,
  seatX: 0.7,
  windowZ: 1.12,
  aisleZ: 0.59,
  groundY: -1.45,
};

export const FIRST_CAR = 5;

export const CAR_COUNT = Math.min(
  4,
  Math.max(1, Math.floor(Number(new URLSearchParams(location.search).get('carrozze'))) || 1),
);

export const carCenterX = (i: number) => -i * (DIM.carLength + DIM.carGap);
