// A published uploaded video with no Custom thumbnail whose first picture (its first seek, or its Start at frame) is
// nearly black, white or one flat colour shows instead the first clear frame among 1, 2, 4 and 8 seconds in, inside its
// Start at to End at part: the page seeks quietly, reads the frame on a 16 px canvas, and keeps the first one that reads
// as a picture, else goes back to the first. Play still starts where it would have. Only videos that wait to load
// (preload none or metadata, no autoplay), at most once each, never on a saving-data connection; a video from another
// site that refuses canvas reading keeps its first frame. A seek by the visitor (a Seek bar, a time link) wins.
// Ours, as video hosts pick a poster: not read on the oracle. The page, Preview and Export HTML run VIDEO_POSTER_SCRIPT
// (through VIDEO_VIEW_SCRIPT and PREVIEW_SCRIPTS), so bindVideoPoster is handed its helpers and names nothing outside.
import { videoTrimBounds } from './video-trim-bounds.js';

export const POSTER_TIMES = [1, 2, 4, 8];

// pixels: RGBA bytes. Blank when nearly black, nearly white, or one flat colour (alpha is not read).
export function frameLooksBlank(pixels) {
  const n = Math.floor(pixels.length / 4);
  if (!n) return true;
  const sum = [0, 0, 0], sq = [0, 0, 0];
  for (let i = 0; i < n * 4; i += 4) for (let c = 0; c < 3; c++) { const x = pixels[i + c]; sum[c] += x; sq[c] += x * x; }
  const mean = sum.map((s) => s / n), spread = Math.max(...sq.map((s, c) => Math.sqrt(Math.max(0, s / n - mean[c] * mean[c]))));
  const light = 0.299 * mean[0] + 0.587 * mean[1] + 0.114 * mean[2];
  return light < 16 || light > 240 || spread < 8;
}

// The times to try: each of times past start, before End at (or the clip's end when there is none).
export function nextTry(times, start, end, length) {
  const a = Number(start) || 0, b = Number(end) > a ? Number(end) : Infinity, len = Number(length) > 0 ? Number(length) : Infinity;
  const stop = Math.min(b, len);
  return times.map((t) => a + t).filter((t) => t < stop);
}

export function bindVideoPoster(doc, blank = frameLooksBlank, next = nextTry, times = POSTER_TIMES, bounds = videoTrimBounds) {
  const win = doc.defaultView;
  if (!win || win.navigator?.connection?.saveData) return;
  // back: the time Play starts from, while a found frame shows. aim: where our own seek goes.
  const tried = new WeakSet(), back = new WeakMap(), aim = new WeakMap();
  const waits = (v) => v.tagName === 'VIDEO' && !v.autoplay && !v.hasAttribute('poster') && ['none', 'metadata'].includes(v.getAttribute('preload'));
  let canvas = null;
  const looksBlank = (v) => {
    canvas = canvas || doc.createElement('canvas');
    canvas.width = canvas.height = 16;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    c.drawImage(v, 0, 0, 16, 16);
    return blank(c.getImageData(0, 0, 16, 16).data); // throws when another site refuses the read
  };
  const seek = (v, t, then) => {
    let done = false, timer = 0;
    const go = () => { if (done) return; done = true; v.removeEventListener('seeked', go); clearTimeout(timer); then(); };
    aim.set(v, t);
    v.addEventListener('seeked', go);
    timer = setTimeout(go, 4000);
    v.currentTime = t;
  };
  const tryOne = (v) => {
    if (!v || tried.has(v) || !waits(v) || !v.paused || v.seeking || v.readyState < 2 || v.played?.length) return;
    tried.add(v);
    try { if (!looksBlank(v)) return; } catch { return; }
    const [from, end] = bounds(v), first = v.currentTime, left = next(times, from, end, v.duration);
    back.set(v, first);
    const step = () => {
      if (!back.has(v)) return; // played, or sought by the visitor
      const t = left.shift();
      if (t === undefined) { seek(v, first, () => back.delete(v)); return; }
      seek(v, t, () => {
        if (!back.has(v)) return;
        let clear = false;
        try { clear = v.readyState >= 2 && !looksBlank(v); } catch { /* keep trying */ }
        if (!clear) step();
      });
    };
    step();
  };
  doc.addEventListener('seeking', (e) => { const v = e.target; if (back.has(v) && Math.abs(v.currentTime - aim.get(v)) > 0.05) back.delete(v); }, true);
  doc.addEventListener('play', (e) => { const v = e.target; if (!back.has(v)) return; const t = back.get(v); back.delete(v); aim.set(v, t); v.currentTime = t; }, true);
  for (const k of ['loadeddata', 'seeked']) doc.addEventListener(k, (e) => tryOne(e.target), true);
  // Videos loaded already (Preview opening on a drawn canvas), and ones a redraw adds.
  const scan = () => { for (const v of doc.querySelectorAll('video')) tryOne(v); };
  scan();
  new win.MutationObserver((recs) => { if (!recs.length || recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('video') || n.querySelector('video'))))) scan(); }).observe(doc.documentElement, { childList: true, subtree: true });
}

export const VIDEO_POSTER_SCRIPT = `(${bindVideoPoster})(document, ${frameLooksBlank}, ${nextTry}, ${JSON.stringify(POSTER_TIMES)}, ${videoTrimBounds});`;
