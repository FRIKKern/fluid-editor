// An uploaded sound's waveform as the Audio player's seek bar (ours, as podcast players show; audio-block.js). At upload the
// file is read once into 200 peak heights (b.sp.auPeaks, 0 to 1, two decimals); the player draws them as bars behind its
// range input, which keeps the keys and the screen reader's 'Seek'. The bars are holes cut in one path filled with the
// player's ground, so the gradient under them (site.css .audio-wave: played in the accent, the stretch to the pointer
// lighter, the rest the track) colours them with no ids. A linked file or one uploaded before this has no peaks: the plain line.
export const WAVE_BARS = 200;
const W = 400, H = 40;
const num = (x) => String(Math.round(x * 100) / 100);

// The loudest sample in each of n even stretches, scaled so the loudest is 1; a silent file gives n zeros.
export function peaksOf(samples, n = WAVE_BARS) {
  const len = samples.length, out = [];
  for (let i = 0; i < n; i++) {
    let top = 0;
    for (let j = Math.floor((i * len) / n), end = Math.floor(((i + 1) * len) / n); j < end; j++) { const s = Math.abs(samples[j]); if (s > top) top = s; }
    out.push(top);
  }
  const max = Math.max(0, ...out);
  return out.map((p) => (max ? Math.round((p / max) * 100) / 100 : 0));
}

// One bar per peak, half its slot wide, centred on the middle line: wavePath([1, 0.5], 4, 10) is 'M0 0h1v10h-1zM2 2.5h1v5h-1z'.
export function wavePath(peaks, w, h) {
  const slot = w / peaks.length, bw = slot / 2;
  return peaks.map((p, i) => { const bh = Math.max(0, Math.min(1, Number(p) || 0)) * h; return `M${num(i * slot)} ${num((h - bh) / 2)}h${num(bw)}v${num(bh)}h-${num(bw)}z`; }).join('');
}

// The waveform drawn behind the seek input, or '' with no peaks. A silent stretch keeps a sliver, so a silent file is a flat line.
export function waveHtml(v) {
  const peaks = Array.isArray(v?.auPeaks) ? v.auPeaks : [];
  if (!peaks.length) return '';
  const bars = wavePath(peaks.map((p) => Math.max(0.05, Number(p) || 0)), W, H);
  return `<span class="audio-wave" aria-hidden="true"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false"><path fill-rule="evenodd" d="M0 0h${W}v${H}h-${W}z${bars}"/></svg></span>`;
}

// A data URL's peaks through the browser's audio decoder, every channel's loudest; [] where it cannot decode.
export async function readPeaks(dataUrl, n = WAVE_BARS) {
  try {
    const Ctx = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
    if (!Ctx) return [];
    const bytes = await (await fetch(dataUrl)).arrayBuffer();
    const buf = await new Promise((ok, no) => { const p = new Ctx(1, 1, 44100).decodeAudioData(bytes, ok, no); if (p && p.catch) p.catch(no); });
    const mix = new Float32Array(buf.length);
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > mix[i]) mix[i] = Math.abs(d[i]); }
    return peaksOf(mix, n);
  } catch { return []; }
}
