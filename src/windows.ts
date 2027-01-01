import type { Car } from './model';

export const SALOON = 10.95;

export function windowSpans(car: Car, side: 1 | -1): [number, number][] {
  const groups = car.bays
    .map((bay) => {
      const xs = bay.seats.filter((s) => Math.sign(s.z) === side).map((s) => s.x);
      return xs.length ? { max: Math.max(...xs), min: Math.min(...xs) } : null;
    })
    .filter((g) => g !== null)
    .sort((a, b) => b.max - a.max);

  const spans: [number, number][] = [];
  const fill = (to: number, from: number) => {
    const count = Math.max(1, Math.round((from - to) / 2.2));
    const width = (from - to) / count;
    for (let i = 0; i < count; i++) spans.push([from - (i + 1) * width, from - i * width]);
  };

  let edge = SALOON;
  groups.forEach((group, i) => {
    const previous = groups[i - 1];
    const next = groups[i + 1];
    let from = previous ? (previous.min + group.max) / 2 : Math.min(SALOON, group.max + 0.5);
    if (previous && previous.min - group.max > 2) from = group.max + 0.6;
    let to = next ? (group.min + next.max) / 2 : Math.max(-SALOON, group.min - 0.5);
    if (next && group.min - next.max > 2) to = group.min - 0.6;
    if (edge - from > 0.5) fill(from, edge);
    else from = edge;
    spans.push([to, from]);
    edge = to;
  });
  if (edge + SALOON > 0.5) fill(-SALOON, edge);
  else spans[spans.length - 1][0] = -SALOON;
  return spans;
}
