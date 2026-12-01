// Pick a frame's strip (ours, not read on the oracle): eight small frames under the scrub bar, taken at even times along
// the clip, the one nearest the current time ringed; a press on one jumps there. , and . step one frame.

// n times spread evenly along a clip of `duration` seconds, each in the middle of its stretch; none for no length.
export const stripTimes = (duration, n) => (Number.isFinite(duration) && duration > 0 && n > 0
  ? Array.from({ length: n }, (_, i) => ((i + 0.5) * duration) / n) : []);

// The index of the time in `times` nearest `t`, or -1 for no times.
export function nearestIndex(times, t) {
  let best = -1;
  times.forEach((x, i) => { if (best < 0 || Math.abs(x - t) < Math.abs(times[best] - t)) best = i; });
  return best;
}

// One frame's length in seconds at `rate` frames a second; a 30th when the rate is not known.
export const frameStep = (rate) => (Number.isFinite(rate) && rate > 0 ? 1 / rate : 1 / 30);

const CSS = '.bp-frame-strip{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;margin:6px 0 0}'
  + '.bp-frame-strip button{padding:0;border:0;background:#e4e4e4;cursor:pointer;line-height:0;outline:2px solid transparent;outline-offset:-2px}'
  + '.bp-frame-strip button[aria-current]{outline-color:#0e0e0e}'
  + '.bp-frame-strip canvas{display:block;width:100%;height:auto}';

const once = (el, type, ms) => new Promise((res) => {
  const done = (ok) => { clearTimeout(t); el.removeEventListener(type, yes); el.removeEventListener('error', no); res(ok); };
  const yes = () => done(true), no = () => done(false), t = setTimeout(() => done(false), ms);
  el.addEventListener(type, yes); el.addEventListener('error', no);
});

// Draws the frames one at a time from a second copy of the clip, so the view's own clip never moves. A frame the
// browser cannot read keeps its grey; the copy is let go when the strip leaves the page or the last frame is drawn.
async function draw(strip, src, times) {
  const v = document.createElement('video');
  v.muted = true; v.preload = 'auto'; v.src = src;
  try {
    if (!(await once(v, 'loadeddata', 5000))) return;
    for (const [i, t] of times.entries()) {
      if (!strip.isConnected) return;
      const seeked = once(v, 'seeked', 3000);
      v.currentTime = t;
      if (!(await seeked) || !strip.isConnected) continue;
      const c = strip.children[i]?.querySelector('canvas'), w = v.videoWidth, h = v.videoHeight;
      if (!c || !w || !h) continue;
      const k = Math.min(c.width / w, c.height / h), dw = w * k, dh = h * k;
      try { c.getContext('2d').drawImage(v, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh); } catch { /* stays grey */ }
    }
  } finally { v.removeAttribute('src'); v.load(); }
}

// Puts the strip after `scrub` for a clip `length` seconds long at `src`; a press on a frame calls seek(its time).
// Returns mark(t), which rings the frame nearest t.
export function addStrip(scrub, src, length, seek) {
  const times = stripTimes(length, 8);
  if (!times.length) return () => {};
  const doc = scrub.ownerDocument;
  if (!doc.getElementById('bp-frame-strip-css')) { const s = doc.createElement('style'); s.id = 'bp-frame-strip-css'; s.textContent = CSS; doc.head.append(s); }
  const strip = doc.createElement('div');
  strip.className = 'bp-frame-strip';
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', 'Frames along the clip');
  strip.innerHTML = times.map((_, i) => `<button type="button" data-strip-at="${i}" aria-label="Frame ${i + 1} of ${times.length}"><canvas width="64" height="36"></canvas></button>`).join('');
  scrub.after(strip);
  strip.addEventListener('click', (e) => { const b = e.target.closest('[data-strip-at]'); if (b) seek(times[Number(b.dataset.stripAt)]); });
  draw(strip, src, times);
  return (t) => {
    const at = nearestIndex(times, t);
    [...strip.children].forEach((b, i) => { if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  };
}
