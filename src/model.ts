import { CAR_COUNT, DIM } from './config';

export type SeatState = 'free' | 'taken' | 'picked';
export type Letter = 'A' | 'B' | 'C' | 'D';

export interface Seat {
  id: string;
  car: number;
  bay: number;
  row: number;
  letter: Letter;
  x: number;
  z: number;
  facing: 1 | -1;
  window: boolean;
  state: SeatState;
}

export interface Bay {
  car: number;
  index: number;
  x: number;
  side: 1 | -1;
  seats: Seat[];
}

export interface Car {
  index: number;
  bays: Bay[];
}

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function buildCar(car: number): Car {
  const rnd = random(1234 + car * 977);
  const bays: Bay[] = [];
  const first = -((DIM.bays - 1) * DIM.bayLength) / 2;
  for (let col = 0; col < DIM.bays; col++) {
    for (const side of [-1, 1] as const) {
      const x = first + col * DIM.bayLength;
      const bay: Bay = { car, index: bays.length, x, side, seats: [] };
      for (const facing of [-1, 1] as const) {
        for (const window of [true, false]) {
          const row = (DIM.bays - 1 - col) * 2 + (facing === -1 ? 1 : 2);
          const letter: Letter = side === -1 ? (window ? 'A' : 'B') : window ? 'D' : 'C';
          bay.seats.push({
            id: `${car + 1}-${row}${letter}`,
            car,
            bay: bay.index,
            row,
            letter,
            x: x - facing * DIM.seatX,
            z: side * (window ? DIM.windowZ : DIM.aisleZ),
            facing,
            window,
            state: rnd() < 0.38 ? 'taken' : 'free',
          });
        }
      }
      bays.push(bay);
    }
  }
  return { index: car, bays };
}

export const TRAIN: Car[] = Array.from({ length: CAR_COUNT }, (_, i) => buildCar(i));
