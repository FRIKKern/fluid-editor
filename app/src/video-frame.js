// Pick a frame (ours, not read on the oracle): a Video block's Custom thumbnail taken from its own clip. A view in the
// panel holds the clip, a scrub bar, a strip of frames to jump to (frame-strip.js) and the time; arrow keys step a
// tenth of a second, a second with Shift, and , and . one frame.
// Use this frame draws that frame at the clip's own size as a JPEG; Back leaves the thumbnail as it was.
import { addStrip, frameStep } from './frame-strip.js';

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
    + '<div class="bp-frame-time" aria-live="polite">0:00 / 0:00</div>'
    + '<div class="bp-frame-acts"><button type="button" data-frame-act="back">Back</button><button type="button" data-frame-act="use" disabled>Use this frame</button></div>';
  host.replaceChildren(view);
  const video = view.querySelector('video'), scrub = view.querySelector('.bp-frame-scrub'), time = view.querySelector('.bp-frame-time'), use = view.querySelector('[data-frame-act="use"]');
  let closed = false, length = 0, busy = false, mark = null, at = 0; // at: the time sought, which the scrub bar would round to its step
  const close = () => { if (closed) return; closed = true; video.removeAttribute('src'); video.load(); view.remove(); };
  const fail = () => { if (closed) return; close(); onFail?.(); };
  const show = () => { time.textContent = `${mmss(video.currentTime)} / ${mmss(length)}`; mark?.(video.currentTime); };
  const seek = (t) => { const to = Math.max(0, Math.min(length, t)); at = to; scrub.value = String(to); video.currentTime = to; show(); };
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
    mark = addStrip(scrub, src, length, seek); // drawn a frame at a time, after the view is up
    show();
  }, { once: true });
  video.src = src;
  scrub.addEventListener('input', () => seek(Number(scrub.value)));
  view.addEventListener('keydown', (e) => {
    const dir = e.key === 'ArrowRight' || e.key === '.' ? 1 : e.key === 'ArrowLeft' || e.key === ',' ? -1 : 0;
    if (!dir || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('button')) return;
    e.preventDefault(); e.stopPropagation();
    // , and . step one frame, at the clip's rate where the browser tells it (most do not: a 30th of a second).
    seek(video.currentTime + dir * (e.key.length === 1 ? frameStep(video.frameRate) : e.shiftKey ? 1 : 0.1));
  });
  view.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-frame-act]')?.dataset.frameAct;
    if (act === 'back') { close(); onBack?.(); return; }
    if (act !== 'use' || busy) return;
    busy = true;
    const frame = await frameOf(video, at);
    busy = false;
    if (closed || !view.isConnected) return; // the panel was drawn again meanwhile: no change
    if (!frame) { fail(); return; }
    close();
    onUse(frame);
  });
  scrub.focus();
  return close;
}
