import { CARS, type CarClass } from './config';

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
  blocked: boolean;
  tray: boolean;
}

export interface Bay {
  car: number;
  index: number;
  x: number;
  z: number;
  sizeX: number;
  sizeZ: number;
  side: 1 | -1;
  tableX: number | null;
  seats: Seat[];
}

export interface Car {
  index: number;
  kind: CarClass;
  bays: Bay[];
  dividerX: number | null;
}

const Z = {
  four: { A: -1.13, B: -0.58, C: 0.58, D: 1.13 },
  business: { A: -1.11, B: -0.5, D: 1.06 },
  bistro: { D: -1.06, B: 0.5, A: 1.11 },
} as const;

interface Row {
  number: number;
  x: number;
  facing: 1 | -1;
  letters: string;
  tableAfter?: boolean;
}

// Dalla testa del treno: U guarda avanti, D indietro, | tavolo, / separatore.
function rows(plan: string, start: number, letters: (row: number, count: number) => string) {
  const count = plan.replace(/[^UD]/g, '').length;
  const result: Row[] = [];
  let x = start;
  let dividerX: number | null = null;
  let gap = 0;
  for (const c of plan) {
    const last = result[result.length - 1];
    if (c === '|') {
      last.tableAfter = true;
      gap = 1.42;
    } else if (c === '/') {
      gap = 1.9;
      dividerX = x - gap / 2;
    } else {
      if (last) x -= gap || 0.92;
      gap = 0;
      const number = result.length + 1;
      result.push({ number, x, facing: c === 'U' ? 1 : -1, letters: letters(number, count) });
    }
  }
  return { rows: result, dividerX };
}

const standard = () => 'ABCD';

// Disposizione dalla piantina del Frecciarossa 1000 pubblicata su seat61.com
function layout(car: number): { rows: Row[]; z: Record<string, number>; blocked: string[]; dividerX: number | null } {
  const plan = (p: ReturnType<typeof rows>, z: Record<string, number>, blocked: string[] = []) => ({ ...p, z, blocked });
  const coach = car + 1;

  if (coach === 1) {
    const xs = [8.45, 6.6, 4.8, 3, 1.15];
    const list = xs.map((x, i): Row => ({ number: i + 1, x, facing: i < 2 ? -1 : 1, letters: 'AD' }));
    return { rows: list, z: { A: -0.93, D: 0.93 }, blocked: [], dividerX: null };
  }
  if (coach === 2) {
    const p = rows('DDD|UD|UD|U/D|UD|UD|UD|UUU', 10.06, (n, count) => (n === 1 || n === count ? 'D' : 'ABD'));
    return plan(p, Z.business, ['11D', '12D']);
  }
  if (coach === 3) {
    const table: [number, 1 | -1, string][] = [
      [1.9, 1, 'D'], [2.8, 1, 'ABD'], [3.8, 1, 'ABD'], [5.19, -1, 'ABD'],
      [6.33, 1, 'ABD'], [7.73, -1, 'ABD'], [9.03, 1, 'ABD'], [10.55, -1, 'AB'],
    ];
    const list = table.map(([x, facing, letters], i): Row => ({ number: i + 1, x, facing, letters, tableAfter: i === 2 || i === 4 }));
    return { rows: list, z: Z.bistro, blocked: ['7A', '7B', '8A', '8B'], dividerX: null };
  }
  if (coach === 4) {
    const p = rows('DDDD|UD|UD|UD|UD|UD|UD|UUUU', 10.49, (n, count) => (n === 1 ? 'CD' : n === count ? 'AB' : 'ABCD'));
    return plan(p, Z.four);
  }
  if (coach === 8) return plan(rows('DDD|UDD|UD|UD|UD|UD|U', 10.49, standard), Z.four);
  return plan(rows('DDD|UDD|UD|UD|UD|UDD|UD|UUU', 10.49, standard), Z.four, coach === 5 ? ['1B', '1C'] : []);
}

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function group(list: Row[]) {
  const groups: { rows: Row[]; table: boolean }[] = [];
  const used = new Set<Row>();
  const ordered = [...list].sort((a, b) => b.x - a.x);
  ordered.forEach((row, i) => {
    const next = ordered[i + 1];
    if (next && Math.abs(row.x - next.x) < 1.6 && (row.tableAfter || next.tableAfter) && row.facing !== next.facing) {
      const [front, back] = row.x > next.x ? [row, next] : [next, row];
      if (front.facing === -1 && back.facing === 1) {
        groups.push({ rows: [front, back], table: true });
        used.add(front).add(back);
      }
    }
  });
  let open: Row[] = [];
  const close = () => {
    if (open.length) groups.push({ rows: open, table: false });
    open = [];
  };
  for (const row of ordered) {
    if (used.has(row)) close();
    else if (open.push(row) === 2) close();
  }
  close();
  return groups;
}

function buildCar(kind: CarClass, car: number): Car {
  const rnd = random(1234 + car * 977);
  const { rows: list, z, blocked, dividerX } = layout(car);
  const bays: Bay[] = [];

  const add = (members: Row[], table: boolean, side: 1 | -1, split: boolean) => {
    const places = members.flatMap((row) =>
      [...row.letters]
        .filter((letter) => !split || Math.sign(z[letter]) === side)
        .map((letter) => ({ row, letter })),
    );
    if (!places.length) return;
    const xs = places.map((p) => p.row.x);
    const zs = places.map((p) => z[p.letter]);
    const bay: Bay = {
      car,
      index: bays.length,
      x: (Math.max(...xs) + Math.min(...xs)) / 2,
      z: split ? (Math.max(...zs) + Math.min(...zs)) / 2 : 0,
      sizeX: Math.max(...xs) - Math.min(...xs) + 0.76,
      sizeZ: Math.max(...zs) - Math.min(...zs) + (kind === 'executive' ? 0.9 : 0.58),
      side,
      tableX: table ? (members[0].x + members[1].x) / 2 : null,
      seats: [],
    };
    for (const { row, letter } of places) {
      const closed = blocked.includes(`${row.number}${letter}`);
      bay.seats.push({
        car,
        bay: bay.index,
        row: row.number,
        letter,
        x: row.x,
        z: z[letter],
        facing: row.facing,
        window: Math.abs(z[letter]) > 0.9,
        kind,
        blocked: closed,
        tray: !table && kind !== 'executive',
        state: closed || rnd() < 0.38 ? 'taken' : 'free',
      });
    }
    bays.push(bay);
  };

  if (kind === 'executive') list.forEach((row, i) => add([row], false, i % 2 ? -1 : 1, false));
  else for (const g of group(list)) for (const side of [-1, 1] as const) add(g.rows, g.table, side, true);

  return { index: car, kind, bays, dividerX };
}

export const TRAIN: Car[] = CARS.map(buildCar);
