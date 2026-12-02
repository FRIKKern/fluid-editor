// Pick a frame (ours, not read on the oracle): a Video block's Custom thumbnail taken from its own clip. A view in the
// panel holds the clip, a scrub bar, a strip of eight frames to jump to and the time; arrow keys step a tenth of a second,
// a second with Shift, and , and . one frame.
import { stripTimes, nearestIndex, frameStep } from './frame-strip.js';

// Use this frame draws that frame at the clip's own size as a JPEG; Back leaves the thumbnail as it was.

const mmss = (secs) => { const s = Math.floor(Number.isFinite(secs) && secs > 0 ? secs : 0); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const wait = (el, type, ms) => new Promise((res) => {
  const done = (ok) => { clearTimeout(t); el.removeEventListener(type, yes); el.removeEventListener('error', no); res(ok); };
  const yes = () => done(true), no = () => done(false), t = setTimeout(() => done(false), ms);
  el.addEventListener(type, yes); el.addEventListener('error', no);
});

// The clip's frame at `time` as { src, width, height }, or null when the browser cannot draw it.
export async function frameOf(video, time) {
  if (!video?.currentSrc && !video?.src) return null;
  if (video.readyState < 1 && !(await wait(video, 'loadedmetadata', 3000))) return null;
  const end = Number.isFinite(video.duration) ? video.duration : time;
  const t = Math.max(0, Math.min(time, end));
  if (Math.abs(video.currentTime - t) > 0.001 || video.readyState < 2) {
    const seeked = wait(video, 'seeked', 3000);
    video.currentTime = t;
    if (!(await seeked) && video.readyState < 2) return null;
  }
  const width = video.videoWidth, height = video.videoHeight;
  if (!width || !height) return null;
  try {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    c.getContext('2d').drawImage(video, 0, 0, width, height);
    const src = c.toDataURL('image/jpeg', 0.9);
    return src.startsWith('data:image/jpeg') ? { src, width, height } : null;
  } catch { return null; }
}

// Draws the strip's frames into its canvases one at a time from a second copy of the clip, so the view's own clip
// stays where it is; a frame that cannot be read stays grey. Returns a stop().
function drawStrip(src, times, canvases) {
  const clip = document.createElement('video');
  clip.muted = true; clip.preload = 'auto'; clip.playsInline = true;
  let stopped = false;
  const stop = () => { if (stopped) return; stopped = true; clip.removeAttribute('src'); clip.load(); };
  (async () => {
    clip.src = src;
    if (!(await wait(clip, 'loadedmetadata', 3000))) { stop(); return; }
    for (let i = 0; i < times.length && !stopped; i++) {
      const seeked = wait(clip, 'seeked', 3000);
      clip.currentTime = times[i];
      if (!(await seeked) || stopped || !clip.videoWidth) continue;
      const c = canvases[i];
      try { c.getContext('2d').drawImage(clip, 0, 0, c.width, c.height); c.dataset.drawn = ''; } catch { /* stays grey */ }
    }
    stop();
  })();
  return stop;
}

// Opens the view in `host` for the clip at `src`. onUse(frame) gets the drawn frame; onFail() runs when the clip
// cannot be read (no file, or one the browser will not decode); onBack() when Back is pressed. Returns a close().
export function openFrameView(host, src, { onUse, onFail, onBack }) {
  const view = document.createElement('div');
  view.className = 'bp-frame';
  view.setAttribute('role', 'group');
  view.setAttribute('aria-label', 'Pick a frame');
  view.tabIndex = -1;
  view.innerHTML = '<div class="bp-frame-clip"><video muted playsinline preload="auto"></video></div>'
    + '<input class="bp-frame-scrub" type="range" min="0" max="0" step="0.01" value="0" aria-label="Frame time">'
    + '<div class="bp-frame-strip" role="group" aria-label="Frames"></div>'
    + '<div class="bp-frame-time" aria-live="polite">0:00 / 0:00</div>'
    + '<div class="bp-frame-acts"><button type="button" data-frame-act="back">Back</button><button type="button" data-frame-act="use" disabled>Use this frame</button></div>';
  host.replaceChildren(view);
  const video = view.querySelector('video'), scrub = view.querySelector('.bp-frame-scrub'), time = view.querySelector('.bp-frame-time'), use = view.querySelector('[data-frame-act="use"]');
  const strip = view.querySelector('.bp-frame-strip');
  let closed = false, length = 0, busy = false, times = [], stopStrip = () => {};
  const close = () => { if (closed) return; closed = true; stopStrip(); video.removeAttribute('src'); video.load(); view.remove(); };
  const fail = () => { if (closed) return; close(); onFail?.(); };
  const show = () => {
    time.textContent = `${mmss(video.currentTime)} / ${mmss(length)}`;
    const near = nearestIndex(times, video.currentTime);
    strip.querySelectorAll('[data-frame-at]').forEach((b, i) => b.classList.toggle('is-near', i === near));
  };
  const seek = (t) => { const to = Math.max(0, Math.min(length, t)); scrub.value = String(to); video.currentTime = to; show(); };
  if (!src) { queueMicrotask(fail); return close; }
  video.addEventListener('error', fail);
  video.addEventListener('seeked', show);
  video.addEventListener('loadedmetadata', async () => {
    // A recorded clip can say its length is Infinity until its end is sought; a second at most.
    if (!Number.isFinite(video.duration)) {
      await new Promise((res) => { const t = setTimeout(res, 1000); video.addEventListener('durationchange', () => { if (Number.isFinite(video.duration)) { clearTimeout(t); res(); } }); video.currentTime = 1e9; });
      video.currentTime = 0;
    }
    if (closed) return;
    if (!video.videoWidth) { fail(); return; }
    length = Number.isFinite(video.duration) ? video.duration : 0;
    scrub.max = String(length);
    use.disabled = false;
    times = stripTimes(length, 8);
    strip.innerHTML = times.map((t, i) => `<button type="button" data-frame-at="${i}" aria-label="Frame at ${mmss(t)}"><canvas width="64" height="36"></canvas></button>`).join('');
    show();
    // Drawn after the view opens, so it opens as fast as without the strip.
    setTimeout(() => { if (!closed) stopStrip = drawStrip(src, times, [...strip.querySelectorAll('canvas')]); }, 0);
  }, { once: true });
  video.src = src;
  scrub.addEventListener('input', () => seek(Number(scrub.value)));
  view.addEventListener('keydown', (e) => {
    const frameKey = e.key === ',' || e.key === '.';
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && !frameKey || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('[data-frame-act]')) return;
    e.preventDefault(); e.stopPropagation();
    // A frame at the clip's rate where the browser reports one (most do not), else a 30th of a second.
    if (frameKey) seek(video.currentTime + (e.key === '.' ? 1 : -1) * frameStep(video.frameRate));
    else seek(video.currentTime + (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 1 : 0.1));
  });
  view.addEventListener('click', async (e) => {
    const at = e.target.closest('[data-frame-at]')?.dataset.frameAt;
    if (at != null) { if (times[at] != null) seek(times[at]); return; }
    const act = e.target.closest('[data-frame-act]')?.dataset.frameAct;
    if (act === 'back') { close(); onBack?.(); return; }
    if (act !== 'use' || busy) return;
    busy = true;
    const frame = await frameOf(video, Number(scrub.value));
    busy = false;
    if (closed || !view.isConnected) return; // the panel was drawn again meanwhile: no change
    if (!frame) { fail(); return; }
    close();
    onUse(frame);
  });
  scrub.focus();
  return close;
}
