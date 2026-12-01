// Pick a frame's strip and frame keys (ours): the times of the strip's frames, the one nearest a time, and one frame's length.

// `n` times at even steps along a clip of `duration` seconds, each in the middle of its step; none for a clip of no length.
export function stripTimes(duration, n) {
  if (!(duration > 0) || !Number.isFinite(duration) || !(n > 0)) return [];
  return Array.from({ length: n }, (_, i) => (i + 0.5) * duration / n);
}

// The index of the time in `times` nearest `t`, -1 for none.
export function nearestIndex(times, t) {
  let best = -1;
  for (let i = 0; i < times.length; i++) if (best < 0 || Math.abs(times[i] - t) < Math.abs(times[best] - t)) best = i;
  return best;
}

// One frame in seconds at `rate` frames a second, a 30th of a second when the rate is not known.
export const frameStep = (rate) => (Number.isFinite(rate) && rate > 0 ? 1 / rate : 1 / 30);
