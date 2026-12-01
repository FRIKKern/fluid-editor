// Pick a frame (ours, not read on the oracle): a Video block's Custom thumbnail taken from its own clip. A view in the
// panel holds the clip, a scrub bar, a strip of eight frames to jump to and the time; arrow keys step a tenth of a second,
// a second with Shift; comma and full stop step one frame. Use this frame draws that frame at the clip's own size as a JPEG; Back leaves the thumbnail as it was.
import { stripTimes, nearestIndex, frameStep } from './frame-strip.js';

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

// Draws the strip's frames one at a time from a second copy of the clip, so the view's own clip stays where it is.
// A frame that cannot be read stays grey. Returns a stop().
function drawStrip(strip, src, times) {
  let stopped = false;
  const copy = document.createElement('video');
  copy.muted = true; copy.preload = 'auto'; copy.src = src;
  const stop = () => { if (stopped) return; stopped = true; copy.removeAttribute('src'); copy.load(); };
  (async () => {
    if (copy.readyState < 1 && !(await wait(copy, 'loadedmetadata', 3000))) return stop();
    for (const [i, t] of times.entries()) {
      if (stopped) return;
      const seeked = wait(copy, 'seeked', 3000);
      copy.currentTime = t;
      if (!(await seeked) || stopped || !copy.videoWidth) continue;
      const c = strip.children[i]?.querySelector('canvas');
      try { c?.getContext('2d').drawImage(copy, 0, 0, c.width, c.height); } catch { /* stays grey */ }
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
  const video = view.querySelector('video'), strip = view.querySelector('.bp-frame-strip'), scrub = view.querySelector('.bp-frame-scrub'), time = view.querySelector('.bp-frame-time'), use = view.querySelector('[data-frame-act="use"]');
  let closed = false, length = 0, busy = false, times = [], stopStrip = () => {};
  const close = () => { if (closed) return; closed = true; stopStrip(); video.removeAttribute('src'); video.load(); view.remove(); };
  const fail = () => { if (closed) return; close(); onFail?.(); };
  const show = () => {
    time.textContent = `${mmss(video.currentTime)} / ${mmss(length)}`;
    const at = nearestIndex(times, video.currentTime);
    [...strip.children].forEach((b, i) => { b.classList.toggle('is-near', i === at); b.setAttribute('aria-pressed', String(i === at)); });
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
    // After the view is up, so it opens as fast as before.
    setTimeout(() => { if (!closed && times.length) stopStrip = drawStrip(strip, src, times); }, 0);
  }, { once: true });
  video.src = src;
  scrub.addEventListener('input', () => seek(Number(scrub.value)));
  view.addEventListener('keydown', (e) => {
    const frameKey = e.key === ',' || e.key === '.';
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && !frameKey || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('button')) return;
    e.preventDefault(); e.stopPropagation();
    // Browsers do not yet say a clip's frame rate; a non-standard frameRate is read when one is there.
    const step = frameKey ? frameStep(video.frameRate) : e.shiftKey ? 1 : 0.1;
    seek(video.currentTime + (e.key === 'ArrowRight' || e.key === '.' ? 1 : -1) * step);
  });
  view.addEventListener('click', async (e) => {
    const at = e.target.closest('[data-frame-at]')?.dataset.frameAt;
    if (at !== undefined) { seek(times[Number(at)] ?? 0); return; }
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
