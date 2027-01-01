export type CarClass = 'executive' | 'business' | 'bistro' | 'premium' | 'standard';

export const CARS: CarClass[] = ['executive', 'business', 'bistro', 'premium', 'standard', 'standard', 'standard', 'standard'];

export const CLASS_NAME: Record<CarClass, string> = {
  executive: 'Executive',
  business: 'Business',
  bistro: 'Business e Bar',
  premium: 'Premium',
  standard: 'Standard',
};

export const UPHOLSTERY: Record<CarClass, { fabric: number; cover: number; shell: number; floor: number; lowerWall: number }> = {
  executive: { fabric: 0xb48a50, cover: 0x80592e, shell: 0x9c7643, floor: 0x35261f, lowerWall: 0x4a372b },
  business: { fabric: 0x8f7a68, cover: 0x16357e, shell: 0x6b5d52, floor: 0x54443a, lowerWall: 0x83756a },
  bistro: { fabric: 0x8f7a68, cover: 0x16357e, shell: 0x6b5d52, floor: 0x54443a, lowerWall: 0x83756a },
  premium: { fabric: 0x8d8580, cover: 0xa3132a, shell: 0x7b7d83, floor: 0x3d3a3a, lowerWall: 0xb9b5b0 },
  standard: { fabric: 0x9b9da1, cover: 0xe85a14, shell: 0x80838a, floor: 0x3d3a3a, lowerWall: 0xb9b5b0 },
};

export const COLORS = {
  livery: 0xc20d1e,
  silver: 0xc3c7cc,
  white: 0xf1f1ee,
  black: 0x101318,
  interiorWall: 0xe6e4df,
  metal: 0xb9bec6,
  shell: 0x55585e,
  picked: 0x14a34a,
};

export const DIM = {
  carLength: 24,
  carGap: 0.9,
  halfWidth: 1.45,
  wall: 0.09,
  sill: 0.78,
  windowTop: 1.72,
  wallTop: 2.02,
  bayLength: 2.15,
  seatX: 0.7,
  groundY: -1.45,
};

export const carCenterX = (i: number) => -i * (DIM.carLength + DIM.carGap);
