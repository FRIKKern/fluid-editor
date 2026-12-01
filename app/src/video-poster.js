// A published uploaded video with no Custom thumbnail whose first picture (the one video-view.js shows once it is
// scrolled near, or its Start at frame) is nearly black, white or one flat colour shows instead the first clear frame
// among 1, 2, 4 and 8 seconds in, within its Start at and End at part. The page seeks quietly, reads each frame on a
// small canvas and keeps the first that reads as a picture, else goes back to the first. Play still starts at the
// start. Only for videos that wait to load, at most once each, never on a saving-data connection; a video from another
// site that refuses canvas reading keeps its first frame. Ours, as video hosts pick a poster: not read on the oracle.
// The page, Preview and Export HTML run it as VIDEO_POSTER_SCRIPT, so bindVideoPoster names nothing outside itself.

// The tries, in seconds past the start.
export const POSTER_TIMES = [1, 2, 4, 8];

// pixels: RGBA bytes. Blank when nearly black or white on the whole, or one flat colour (little spread in brightness).
// Alpha is not read: a frame is drawn opaque, so its colour is what shows.
export function frameLooksBlank(pixels) {
  const n = Math.floor(pixels.length / 4);
  if (!n) return true;
  let sum = 0, sq = 0;
  for (let i = 0; i < n * 4; i += 4) {
    const y = 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2];
    sum += y; sq += y * y;
  }
  const mean = sum / n, spread = Math.sqrt(Math.max(0, sq / n - mean * mean));
  return mean < 16 || mean > 240 || spread < 10;
}

// The tries that fall inside the part: start + each time, before End at (if any) and the clip's length (if known).
export function nextTry(times, start, end, length) {
  const a = Number(start) || 0, z = Number(end), len = Number(length);
  const limit = Math.min(z > a ? z : Infinity, len > 0 ? len : Infinity);
  return times.map((t) => a + t).filter((t) => t < limit);
}

export function bindVideoPoster(document, frameLooksBlank, nextTry, times) {
  const win = document.defaultView;
  if (!win || win.navigator?.connection?.saveData) return;
  // tried: looked at once. mine: a seek of ours still to report. at: the frame we kept, while nobody moved it.
  const tried = new WeakSet(), mine = new WeakSet(), at = new WeakMap();
  const waits = (v) => v.tagName === 'VIDEO' && !v.autoplay && v.preload !== 'auto' && !v.hasAttribute('poster') && v.paused && !v.closest('.section-background');
  let canvas = null;
  // The frame's pixels, or null when it cannot be read (no picture yet, or another site's video refuses).
  const read = (v) => {
    if (v.readyState < 2 || !v.videoWidth) return null;
    try {
      canvas ||= Object.assign(document.createElement('canvas'), { width: 32, height: 18 });
      const c = canvas.getContext('2d', { willReadFrequently: true });
      c.drawImage(v, 0, 0, 32, 18);
      return c.getImageData(0, 0, 32, 18).data;
    } catch { return null; }
  };
  const seek = (v, t) => new Promise((done) => {
    const end = (ok) => { clearTimeout(late); v.removeEventListener('seeked', ok1); done(ok); };
    const ok1 = () => end(true), late = setTimeout(() => end(false), 4000);
    v.addEventListener('seeked', ok1);
    mine.add(v); v.currentTime = t;
  });
  const look = async (v) => {
    if (tried.has(v) || !waits(v) || v.seeking || v.readyState < 2) return;
    tried.add(v);
    const first = read(v);
    if (!first || !frameLooksBlank(first)) return;
    const from = v.currentTime;
    for (const t of nextTry(times, v.dataset.trimStart, v.dataset.trimEnd, v.duration)) {
      if (!(await seek(v, t)) || !v.paused || !v.isConnected) return;
      const px = read(v);
      if (!px) break;
      if (!frameLooksBlank(px)) { at.set(v, [t, from]); return; }
    }
    if (v.paused && v.isConnected) seek(v, from);
  };
  for (const k of ['loadeddata', 'seeked']) document.addEventListener(k, (e) => { look(e.target); }, true);
  // A seek not ours (Resume, a time link, the Seek bar) lets go of the kept frame.
  document.addEventListener('seeking', (e) => { const v = e.target; if (mine.has(v)) mine.delete(v); else at.delete(v); }, true);
  // Play from the kept frame starts at the start, so nothing is skipped.
  document.addEventListener('play', (e) => {
    const v = e.target, kept = at.get(v);
    if (!kept) return;
    at.delete(v);
    if (Math.abs(v.currentTime - kept[0]) < 0.05) v.currentTime = kept[1];
  }, true);
}
export const VIDEO_POSTER_SCRIPT = `(${bindVideoPoster})(document, ${frameLooksBlank}, ${nextTry}, ${JSON.stringify(POSTER_TIMES)});`;
