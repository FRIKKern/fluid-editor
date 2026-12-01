// Pick a frame's strip and frame keys (ours): the times of the strip's frames, the frame nearest a time, and one frame's length.

// n times at even steps along a clip of `duration` seconds, each in the middle of its step; none for a clip of no length.
export const stripTimes = (duration, n) => (Number.isFinite(duration) && duration > 0 && n > 0
  ? Array.from({ length: n }, (_, i) => ((i + 0.5) * duration) / n) : []);

// The index of the time in `times` nearest `t`, -1 when there are none.
export const nearestIndex = (times, t) => times.reduce((best, x, i) => (best < 0 || Math.abs(x - t) < Math.abs(times[best] - t) ? i : best), -1);

// One frame in seconds at `rate` frames a second, a 30th when the rate is not known.
export const frameStep = (rate) => (Number.isFinite(rate) && rate > 0 ? 1 / rate : 1 / 30);
