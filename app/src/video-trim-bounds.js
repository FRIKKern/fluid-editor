// Saved trims can outlive the media they were set on. An unusable start falls back to zero,
// and a later end is capped by the actual media duration.
export function videoTrimBounds(video) {
  const { duration, dataset } = video;
  const start = Number(dataset.trimStart), end = Number(dataset.trimEnd);
  const from = Number.isFinite(start) && start > 0 && (!Number.isFinite(duration) || start < duration) ? start : 0;
  return [from, Math.min(Number.isFinite(end) && end > from ? end : Infinity, duration)];
}
