import { CARS, DIM, type CarClass } from './config';

export type SeatState = 'free' | 'taken' | 'picked';

export interface Seat {
  car: number;
  bay: number;
  row: number;
  letter: string;
  x: number;
  z: number;
  facing: 1 | -1;
  window: boolean;
  state: SeatState;
  kind: CarClass;
}

/** Gruppo di posti selezionabile dall'alto. */
export interface Bay {
  car: number;
  index: number;
  x: number;
  z: number;
  sizeX: number;
  sizeZ: number;
  side: 1 | -1;
  seats: Seat[];
}

export interface Car {
  index: number;
  kind: CarClass;
  bays: Bay[];
}

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

interface Column {
  side: 1 | -1;
  z: number[];
  letters: string[];
}

const FOUR: Column[] = [
  { side: -1, z: [1.13, 0.58], letters: ['A', 'B'] },
  { side: 1, z: [1.13, 0.58], letters: ['D', 'C'] },
];
const THREE_ACROSS: Column[] = [
  { side: -1, z: [1.11, 0.5], letters: ['A', 'B'] },
  { side: 1, z: [1.06], letters: ['D'] },
];

const spread = (count: number, center: number, step: number) =>
  Array.from({ length: count }, (_, i) => center + (i - (count - 1) / 2) * step);

function buildCar(kind: CarClass, car: number): Car {
  const rnd = random(1234 + car * 977);
  const bays: Bay[] = [];

  const addBay = (bay: Omit<Bay, 'car' | 'index' | 'seats'>) => {
    const full: Bay = { ...bay, car, index: bays.length, seats: [] };
    bays.push(full);
    return full;
  };
  const addSeat = (bay: Bay, seat: Pick<Seat, 'row' | 'letter' | 'x' | 'z' | 'facing' | 'window'>) =>
    bay.seats.push({ ...seat, car, bay: bay.index, kind, state: rnd() < 0.38 ? 'taken' : 'free' });

  if (kind === 'executive') {
    const facings = [1, -1, 1, -1, -1] as const;
    spread(5, 2.2, 3).reverse().forEach((x, i) => {
      const bay = addBay({ x, z: 0, sizeX: 2.2, sizeZ: 2.8, side: i % 2 ? -1 : 1 });
      for (const [side, letter] of [[-1, 'A'], [1, 'D']] as const) {
        addSeat(bay, { row: i + 1, letter, x, z: side * 0.93, facing: facings[i], window: true });
      }
    });
    return { index: car, kind, bays };
  }

  const layout = {
    standard: { columns: FOUR, xs: spread(9, 0, DIM.bayLength) },
    premium: { columns: FOUR, xs: spread(9, 0, DIM.bayLength) },
    business: { columns: THREE_ACROSS, xs: spread(8, 0, 2.35) },
    bistro: { columns: THREE_ACROSS, xs: spread(4, 4.6, 2.35) },
  }[kind];

  [...layout.xs].reverse().forEach((x, col) => {
    for (const { side, z, letters } of layout.columns) {
      const abs = z.map((v) => side * v);
      const bay = addBay({
        x,
        z: abs.reduce((a, b) => a + b, 0) / abs.length,
        sizeX: DIM.bayLength,
        sizeZ: z.length * 0.58,
        side,
      });
      for (const facing of [-1, 1] as const) {
        abs.forEach((sz, i) =>
          addSeat(bay, {
            row: col * 2 + (facing === -1 ? 1 : 2),
            letter: letters[i],
            x: x - facing * DIM.seatX,
            z: sz,
            facing,
            window: Math.abs(sz) > 0.9,
          }),
        );
      }
    }
  });
  return { index: car, kind, bays };
}

export const TRAIN: Car[] = CARS.map(buildCar);
