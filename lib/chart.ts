// Graduations « rondes » : 0, 20 000, 40 000… plutôt que 0, 17 333, 34 666.
export function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0];
  const rough = max / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map(value => value * power).find(value => value >= rough)!;
  const ticks = [];
  for (let index = 0; index * step < max + step * 0.999; index++) ticks.push(index * step);
  return ticks;
}
