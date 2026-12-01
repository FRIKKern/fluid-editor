// An Audio block's waveform (ours, as podcast players show): Upload File reads the sound once into WAVE_BARS peak heights
// (b.sp.auPeaks, 0 to 1, the loudest 1), and the player draws them as bars behind its seek bar, which stays a range input
// for the keyboard and screen readers. The bars are one path, drawn three times: in the player's ink, up to the pointer
// lighter (--h) and up to the time played in the accent (--p) (site.css .audio-wave). No peaks, no waveform: the plain line.
export const WAVE_BARS = 200;
const W = 400, H = 40;

// The loudest sample in each of n even stretches, scaled so the loudest stretch is 1; a silent sound gives zeros.
export function peaksOf(samples, n) {
  const out = [], len = samples.length;
  for (let i = 0; i < n; i++) {
    let top = 0;
    for (let j = Math.floor((i * len) / n), end = Math.floor(((i + 1) * len) / n); j < end; j++) { const a = Math.abs(samples[j]); if (a > top) top = a; }
    out.push(top);
  }
  const max = Math.max(0, ...out);
  return out.map((p) => (max ? Math.round((p / max) * 100) / 100 : 0));
}

// One bar per peak, half its step wide, centred on the middle line; a silent stretch keeps a sliver so silence is a flat line.
const num = (x) => String(Math.round(x * 100) / 100);
export function wavePath(peaks, w, h) {
  const step = w / peaks.length, bw = step / 2;
  return peaks.map((p, i) => { const bh = Math.max(h * 0.04, Math.min(1, p) * h); return `M${num(i * step)} ${num((h - bh) / 2)}h${num(bw)}v${num(bh)}h-${num(bw)}z`; }).join('');
}

// The waveform's svg, or '' when the block has no peaks (a file uploaded before, or none). Its id comes from its path, so
// two players with the same sound share one id that draws the same bars.
export function waveHtml(v) {
  const peaks = (Array.isArray(v?.auPeaks) ? v.auPeaks : []).map(Number).filter((p) => Number.isFinite(p) && p >= 0);
  if (!peaks.length) return '';
  const d = wavePath(peaks, W, H);
  let hash = 5381;
  for (let i = 0; i < d.length; i++) hash = ((hash * 33) ^ d.charCodeAt(i)) >>> 0;
  const id = `audio-wave-${hash.toString(36)}`, svg = (cls, inner) => `<svg class="${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${inner}</svg>`;
  return `<span class="audio-wave" aria-hidden="true">${svg('audio-wave-ink', `<path id="${id}" d="${d}"/>`)}${svg('audio-wave-near', `<use href="#${id}"/>`)}${svg('audio-wave-played', `<use href="#${id}"/>`)}</span>`;
}

// The peaks of a sound file read as a data URL, by the browser's audio decoder: each channel's, the louder kept. [] when
// the browser cannot decode it (the player keeps the plain line).
export async function readPeaks(dataUrl) {
  try {
    const C = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
    if (!C) return [];
    const buf = await (await fetch(dataUrl)).arrayBuffer();
    const sound = await new Promise((ok, no) => new C(1, 1, 44100).decodeAudioData(buf, ok, no));
    let peaks = [];
    for (let c = 0; c < sound.numberOfChannels; c++) { const p = peaksOf(sound.getChannelData(c), WAVE_BARS); peaks = peaks.length ? peaks.map((x, i) => Math.max(x, p[i])) : p; }
    return peaks;
  } catch {
    return [];
  }
}
