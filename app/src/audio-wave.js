// The Audio block's waveform (ours, as podcast players show; the oracle's player is not read, O2). Upload File reads the
// sound once with the browser's audio decoder into 200 peak heights, 0 to 1 (b.sp.auPeaks, a few hundred bytes); the
// player draws them as bars behind its seek bar's range input, which still takes the keys and the screen reader. The
// played part is in the accent, the part under the pointer lighter (site.css, --p and --h). A file uploaded before this,
// or a linked one, has no peaks and keeps the plain line; a silent file draws a flat line.
export const WAVE_BARS = 200;
const r2 = (x) => Math.round(x * 100) / 100;

// The loudest sample in each of n equal runs.
const runMax = (samples, n) => {
  const len = samples.length, out = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = Math.floor((i * len) / n), end = Math.floor(((i + 1) * len) / n); j < end; j++) { const a = Math.abs(samples[j]); if (a > out[i]) out[i] = a; }
  return out;
};
// Scaled so the loudest run is 1; silence stays 0.
const scaled = (runs) => { const top = Math.max(0, ...runs); return runs.map((m) => (top ? r2(m / top) : 0)); };
export const peaksOf = (samples, n = WAVE_BARS) => scaled(runMax(samples, n));

// One bar per peak, half its step wide and centred on the middle line, in a w by h box; a 0 is a sliver, so silence is a line.
export function wavePath(peaks, w, h) {
  const step = w / (peaks.length || 1), bar = r2(step / 2);
  return peaks.map((p, i) => {
    const bh = r2(Math.max(h / 12, Math.min(1, Math.max(0, Number(p) || 0)) * h));
    return `M${r2(i * step)} ${r2((h - bh) / 2)}h${bar}v${bh}h-${bar}z`;
  }).join('');
}

// The waveform over the seek input: a sheet in the player's ground with the bars cut out of it (one path, even-odd), so
// the input's own gradient below shows through the bars only. '' when the block has no peaks.
export function waveHtml(v) {
  const peaks = Array.isArray(v && v.auPeaks) ? v.auPeaks.filter((p) => typeof p === 'number' && Number.isFinite(p)) : [];
  if (!peaks.length) return '';
  const w = peaks.length * 2, h = 24;
  return `<svg class="audio-wave" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M0 0h${w}v${h}h-${w}z${wavePath(peaks, w, h)}"/></svg>`;
}

// A sound file's peaks, read from its data URL with the browser's decoder (the loudest channel per run); [] when the
// browser cannot decode it.
export async function readPeaks(dataUrl, n = WAVE_BARS) {
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!Ctx) return [];
  let ctx = null;
  try {
    const bytes = await (await fetch(dataUrl)).arrayBuffer();
    ctx = new Ctx();
    const buf = await ctx.decodeAudioData(bytes);
    let runs = new Array(n).fill(0);
    for (let c = 0; c < buf.numberOfChannels; c++) { const m = runMax(buf.getChannelData(c), n); runs = runs.map((x, i) => Math.max(x, m[i])); }
    return scaled(runs);
  } catch {
    return [];
  } finally {
    if (ctx && ctx.close) ctx.close().catch(() => {});
  }
}
