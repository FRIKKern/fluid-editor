// Read the ticks independently of the renderer, from the captured endpoints and interval.
export function matchesBarAxis(got, { from, to, step }) {
  if (!got?.upright || !Array.isArray(got.ticks) || got.ticks.length < 2 || !(step > 0)) return false;
  return got.ticks.length === Math.round((to - from) / step) + 1
    && got.ticks.every((tick, i) => tick === +(from + i * step).toPrecision(12));
}
