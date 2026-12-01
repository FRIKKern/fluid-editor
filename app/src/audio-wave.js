// The Audio block's waveform (ours, as podcast players show it). An uploaded sound is read once, at upload, into 200 peak
// heights (b.sp.auPeaks, 0 to 1, two decimals); the player draws them behind its seek bar. The seek range input stays
// for the keyboard and screen readers; it paints the played, pointed-at and unplayed colours (site.css .audio-wave-box)
// and the svg over it covers all but the bars in the player's ground, so the bars take those colours. A file uploaded
// before this, or one with no peaks, keeps the plain line.
export const WAVE_BARS = 200;
const W = 400, H = 40;
const num = (x) => String(Math.round(x * 100) / 100);

// The loudest sample of each of n equal runs of samples, 0 to 1.
export function peaksOf(samples, n) {
  const len = samples.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i * len) / n), b = Math.max(a + 1, Math.floor(((i + 1) * len) / n));
    let m = 0;
    for (let j = a; j < b && j < len; j++) { const s = Math.abs(samples[j]); if (s > m) m = s; }
    out.push(Math.min(1, Math.round(m * 100) / 100));
  }
  return out;
}

// One bar per peak, centred on the middle line, half the step wide; a silent peak keeps a thin line.
export function wavePath(peaks, w, h) {
  const step = w / peaks.length, bw = step / 2;
  return peaks.map((p, i) => {
    const bh = Math.max(Number(p) || 0, 0.05) * h;
    return `M${num(i * step)} ${num((h - bh) / 2)}h${num(bw)}v${num(bh)}h-${num(bw)}z`;
  }).join('');
}

// The svg drawn over the seek input: the whole box in the player's ground with the bars cut out (even-odd), one path.
export function waveHtml(v) {
  const peaks = Array.isArray(v && v.auPeaks) ? v.auPeaks : [];
  if (!peaks.length) return '';
  return `<svg class="audio-wave" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M0 0h${W}v${H}h-${W}z${wavePath(peaks, W, H)}"/></svg>`;
}

// A sound file's peaks through the browser's audio decoder, the loudest bar at full height; [] when it cannot decode.
export async function readPeaks(dataUrl) {
  const AC = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!AC) return [];
  try {
    const buf = await (await fetch(dataUrl)).arrayBuffer();
    const audio = await new Promise((ok, no) => { const p = new AC(1, 1, 44100).decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); });
    const n = audio.numberOfChannels, len = audio.length, mix = new Float32Array(len);
    for (let c = 0; c < n; c++) { const d = audio.getChannelData(c); for (let i = 0; i < len; i++) if (Math.abs(d[i]) > Math.abs(mix[i])) mix[i] = d[i]; }
    const peaks = peaksOf(mix, WAVE_BARS), top = Math.max(...peaks);
    return top > 0 ? peaks.map((p) => Math.round((p / top) * 100) / 100) : peaks;
  } catch { return []; }
}
