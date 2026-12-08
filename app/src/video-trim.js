// A Video block's Start at and End at (ours, inferred: not read on the oracle). The Content tab has two boxes, m:ss,
// each with Set from preview, which takes the panel's preview's current time. Stored as whole seconds on the block's
// video ({ start, end }); empty means the whole clip. An End at before Start at, or a time past the clip's length, is
// refused and the box shows the old value again. Each change is one undo step (editor.js, setVideo).
// The published page, Preview and the export play only that part: the player begins at Start at, stops at End at
// (or goes back to Start at with Loop on), and with no Custom thumbnail the still frame is the Start at frame. The
// Seek bar and the time read the part alone (render.js bindVideoPlayer, video-seek.js, video-keys.js read the same
// data-trim-start and data-trim-end on the <video>). The page runs bindVideoTrim as VIDEO_TRIM_SCRIPT, with
// VIDEO_SEEK_SCRIPT, so it names nothing outside itself.

import { endAttrs, endRowsHtml, bindEndRows, VIDEO_END_SCRIPT } from './video-end.js';
import { bindChapterRows } from './video-chapter-rows.js';
import { bindSpeedRow } from './video-start-speed.js';
import { videoTrimBounds } from './video-trim-bounds.js';

// '1:05' is 65; '65' and '1:02:05' are read too. Empty is null, anything else not a time NaN.
export const parseTime = (s) => {
  s = String(s ?? '').trim();
  if (!s) return null;
  if (!/^\d+(?::[0-5]?\d){0,2}$/.test(s)) return NaN;
  const t = s.split(':').reduce((a, x) => a * 60 + Number(x), 0);
  return Number.isSafeInteger(t) ? t : NaN;
};
// 65 is '1:05', 3725 '1:02:05', as the player writes a time.
export const formatTime = (x) => {
  const t = Math.floor(x), s = Number.isSafeInteger(t) ? Math.max(0, t) : 0;
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

const TRIM = [['start', 'Start at'], ['end', 'End at']];
const shown = (t) => (t == null ? '' : formatTime(t));
export const trimRowsHtml = (v) => TRIM.map(([k, label]) => `<div class="sp-row bp-vtrim"><span class="sp-label">${label}</span><input class="bp-vtrim-time" type="text" inputmode="numeric" placeholder="0:00" aria-label="${label}" data-video-trim="${k}" value="${shown(v[k])}"><button type="button" class="bp-vtrim-set" data-video-trim-set="${k}" aria-label="Set ${label} from preview">Set from preview</button></div>`).join('') + endRowsHtml(v);
// The <video>'s attributes the player script reads.
export const trimAttrs = (v) => {
  const a = Number(v.start), b = Number(v.end), start = Number.isFinite(a) && a > 0 ? a : 0;
  return `${start ? ` data-trim-start="${start}"` : ''}${Number.isFinite(b) && b > start ? ` data-trim-end="${b}"` : ''}${endAttrs(v)}`;
};

// The panel's two rows. video() is the selected block's video, set(change) stores one change as one undo step, clip()
// the canvas's <video>.
export function bindTrimRows(panel, video, set, clip) {
  bindEndRows(panel, video, set); // the End Screen rows (video-end.js)
  bindSpeedRow(panel, video, set); // the Starting speed row (video-start-speed.js)
  const preview = () => panel.querySelector('.bp-vid-prev video');
  bindChapterRows(panel, () => clip?.() || preview()); // the Chapters rows under Description (video-chapter-rows.js)
  const lengthOf = (v) => { const d = preview()?.duration; return Number.isFinite(d) && d > 0 ? d : parseTime(v.length); };
  const put = (k, t, box) => {
    const v = video();
    if (!v?.src) return;
    const len = lengthOf(v), start = Number(v.start), end = Number(v.end);
    const ok = t === null || (Number.isFinite(t) && (k === 'start'
      ? t >= 0 && !(len > 0 && t >= len) && !(Number.isFinite(end) && end > 0 && t >= end)
      : t > (Number.isFinite(start) ? Math.max(0, start) : 0) && !(len > 0 && t > len)));
    if (!ok || t === (v[k] ?? null)) { if (box) box.value = shown(v[k]); return; }
    set((x) => { if (t === null) delete x[k]; else x[k] = t; }, k === 'start' ? 'Video Start at' : 'Video End at');
  };
  panel.addEventListener('change', (e) => {
    const box = e.target.closest?.('[data-video-trim]');
    if (!box) return;
    e.stopImmediatePropagation();
    put(box.dataset.videoTrim, parseTime(box.value), box);
  }, true);
  // A press on the panel's preview plays or pauses it (muted), so Set from preview has a time to take.
  panel.addEventListener('click', (e) => {
    const box = e.target.closest?.('.bp-vid-prev'), p = box?.querySelector('video');
    if (!p) return;
    if (p.paused) p.play()?.catch?.(() => {}); else p.pause();
    box.classList.toggle('is-playing', !p.paused);
  });
  for (const k of ['pause', 'ended']) panel.addEventListener(k, (e) => e.target.closest?.('.bp-vid-prev')?.classList.remove('is-playing'), true);
  panel.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-video-trim-set]'), p = preview();
    if (!b || !p) return;
    const k = b.dataset.videoTrimSet;
    put(k, Math.round(p.currentTime), panel.querySelector(`[data-video-trim="${k}"]`));
  });
}

// The player hook: keeps a trimmed video inside its part. Checked on each frame while it plays, so End at holds to
// within a frame, not the quarter second between timeupdates.
export function bindVideoTrim(document, bounds = videoTrimBounds) {
  const ours = (v) => v?.matches?.('.native-video-player video') && (v.dataset.trimStart || v.dataset.trimEnd);
  const keep = (v) => {
    const [a, b] = bounds(v), t = v.currentTime;
    if (t < a - 0.05) v.currentTime = a;
    else if (t >= b && b < v.duration) {
      if (v.loop) { v.currentTime = a; if (v.paused) v.play()?.catch?.(() => {}); }
      else { if (!v.paused) v.pause(); if (t > b + 0.05) v.currentTime = b; }
    }
  };
  const watch = (v) => { if (v.paused || !v.isConnected) return; keep(v); requestAnimationFrame(() => watch(v)); };
  // Play from the end of the part, or from before it, starts at Start at.
  document.addEventListener('play', (e) => {
    const v = e.target;
    if (!ours(v)) return;
    const [a, b] = bounds(v), end = Number(v.dataset.trimEnd);
    if (v.currentTime < a - 0.05 || (Number.isFinite(end) && end > a && v.currentTime >= b - 0.05)) v.currentTime = a;
  }, true);
  document.addEventListener('playing', (e) => { if (ours(e.target)) watch(e.target); }, true);
  for (const k of ['timeupdate', 'seeked']) document.addEventListener(k, (e) => { if (ours(e.target)) keep(e.target); }, true);
  // The still frame before a play: Start at's, unless a Custom thumbnail is shown (a seek would take it away).
  const still = (v) => {
    if (!ours(v) || !v.paused || v.hasAttribute('poster') || v.readyState < 1) return;
    const [a] = bounds(v);
    if (v.currentTime < a - 0.05) v.currentTime = a;
  };
  document.addEventListener('loadedmetadata', (e) => still(e.target), true);
  for (const v of document.querySelectorAll('.native-video-player video')) still(v);
}
export const VIDEO_TRIM_SCRIPT = `(${bindVideoTrim})(document, ${videoTrimBounds});\n${VIDEO_END_SCRIPT}`;
