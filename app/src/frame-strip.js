// Pick a frame's strip (ours): eight small frames at even times along the clip, and the step of one frame.

// `n` times spread evenly along a clip `duration` seconds long, each in the middle of its share: [] when there is no length.
export function stripTimes(duration, n) {
  if (!Number.isFinite(duration) || duration <= 0 || !(n > 0)) return [];
  const share = duration / n;
  return Array.from({ length: n }, (_, i) => Math.round((i + 0.5) * share * 1000) / 1000);
}

// The index of the time in `times` nearest `t`, the earlier on a tie; -1 when there are none.
export function nearestIndex(times, t) {
  let best = -1, gap = Infinity;
  (times || []).forEach((x, i) => { const d = Math.abs(x - t); if (d < gap) { gap = d; best = i; } });
  return best;
}

// One frame in seconds at `rate` frames a second, else a 30th of a second.
export function frameStep(rate) {
  return Number.isFinite(rate) && rate > 0 ? 1 / rate : 1 / 30;
}
