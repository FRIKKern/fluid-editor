// Pointing along a published uploaded video's Seek bar (Full and Minimal controls) shows a small picture of the moment
// under the pointer above the time label, as video sites' scrub previews: while a mouse rests over the bar, and while
// a finger drags its thumb (the label shows then too, with the chapter's name when the Description has chapters).
// The pictures come from a second, muted copy of the video, made the first time the bar is pointed at (never on a
// phone on a saving-data connection), which seeks quietly at most four times a second and draws to a canvas; each
// picture is kept for the session by its quarter second, so moving back shows it at once. Embedded YouTube and Vimeo
// players have no Seek bar of ours and are left as they are. Ours: not read on the oracle. The page and Export HTML
// run it inside VIDEO_SEEK_SCRIPT, so bindSeekFrames names nothing outside itself but the time format it is handed.

// The video's time under x on a bar at rect: a trimmed video's part (start, end; end 0 is none) spans the bar.
export const frameTime = (x, rect, duration, start, end) => {
  const a = Number(start) || 0, z = Number(end) || 0, len = Math.min(z > a ? z : Infinity, duration) - a;
  const along = Math.max(0, Math.min(1, (x - rect.left) / Math.max(1, rect.width)));
  return a + along * Math.max(0, len);
};

// The quarter second a picture is kept under.
export const frameKey = (t) => Math.floor(t * 4) / 4;

// A picture's size: the video's shape, its longer side 160 px.
export const frameSize = (w, h) => {
  if (!(w > 0 && h > 0)) return { w: 160, h: 90 };
  return w >= h ? { w: 160, h: Math.round((160 * h) / w) } : { w: Math.round((160 * w) / h), h: 160 };
};

// fmt writes a time as the label does; the three helpers come in as arguments, since the page runs this as text.
export function bindSeekFrames(document, fmt = String, frameTime = FRAME_HELPERS.frameTime, frameKey = FRAME_HELPERS.frameKey, frameSize = FRAME_HELPERS.frameSize) {
  const win = document.defaultView, THUMB = 12, GAP = 250, KEEP = 600; // thumb width as in site.css; ms between seeks; pictures kept per video
  const playerOf = (t) => t?.closest?.('.native-video-player');
  const quiet = () => !!win.navigator.connection?.saveData && !!win.matchMedia?.('(pointer: coarse)').matches;
  const scrubs = new WeakMap();

  // The muted copy, its pictures and the time it was last asked for; made once per video.
  const scrubOf = (v) => {
    let s = scrubs.get(v);
    if (s) return s;
    const src = v.currentSrc || v.src || v.querySelector('source')?.src;
    if (!src || quiet()) return null;
    const copy = document.createElement('video');
    copy.muted = true; copy.playsInline = true; copy.preload = 'auto'; copy.setAttribute('aria-hidden', 'true');
    s = { copy, pics: new Map(), want: null, asked: null, busy: false, last: 0, timer: 0, show: null };
    copy.addEventListener('loadedmetadata', () => go(s));
    copy.addEventListener('seeked', () => {
      s.busy = false;
      const k = s.asked, { w, h } = frameSize(copy.videoWidth, copy.videoHeight);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      try { c.getContext('2d').drawImage(copy, 0, 0, w, h); } catch { return; }
      s.pics.set(k, c);
      if (s.pics.size > KEEP) s.pics.delete(s.pics.keys().next().value);
      if (s.show && s.want === k) s.show(c);
      if (s.want != null && !s.pics.has(s.want)) go(s);
    });
    copy.src = src;
    scrubs.set(v, s);
    return s;
  };
  // Seek the copy to the wanted quarter second, at most four times a second.
  const go = (s) => {
    if (s.busy || s.want == null || s.copy.readyState < 1 || s.pics.has(s.want)) return;
    const wait = s.last + GAP - Date.now();
    if (wait > 0) { clearTimeout(s.timer); s.timer = setTimeout(() => go(s), wait); return; }
    s.busy = true; s.last = Date.now(); s.asked = s.want;
    s.copy.currentTime = Math.min(s.want + 0.125, Math.max(0, s.copy.duration - 0.05));
  };

  // The picture's box, above the label in the bar.
  const boxOf = (bar) => {
    let f = bar.querySelector('.vp-frame');
    if (!f) { f = document.createElement('canvas'); f.className = 'vp-frame'; f.setAttribute('aria-hidden', 'true'); f.hidden = true; bar.append(f); }
    return f;
  };
  const hide = (bar) => {
    const f = bar?.querySelector('.vp-frame'), v = playerOf(bar)?.querySelector('video'), s = v && scrubs.get(v);
    if (f) f.hidden = true;
    if (s) { s.want = null; s.show = null; }
  };
  const draw = (f, c) => { if (f.width !== c.width || f.height !== c.height) { f.width = c.width; f.height = c.height; } f.getContext('2d').drawImage(c, 0, 0); f.hidden = false; };
  // At t, centred over the label's place x (px in the bar), kept inside the bar.
  const show = (seek, t, x) => {
    const bar = seek.closest('.vp-bar'), v = playerOf(seek)?.querySelector('video'), s = v && scrubOf(v);
    if (!bar || !s) return;
    const f = boxOf(bar), k = frameKey(t), half = frameSize(v.videoWidth, v.videoHeight).w / 2;
    f.style.left = `${Math.max(half, Math.min(bar.offsetWidth - half, x))}px`;
    s.want = k; s.show = (c) => draw(f, c);
    const have = s.pics.get(k);
    if (have) draw(f, have); else go(s);
  };
  const partOf = (v) => [Number(v.dataset.trimStart) || 0, Number(v.dataset.trimEnd) || 0];
  const leftAt = (seek, along) => seek.offsetLeft + THUMB / 2 + along * (seek.offsetWidth - THUMB);

  // A mouse or pen over Seek: the picture at the time video-seek.js has just written in the label.
  document.addEventListener('pointermove', (e) => {
    const seek = e.target.closest?.('.vp-seek'), bar = seek?.closest('.vp-bar');
    if (!seek || !bar || e.pointerType === 'touch') return;
    const v = playerOf(seek)?.querySelector('video'), tip = bar.querySelector('.vp-tip');
    if (!v || !tip || tip.hidden || !Number.isFinite(v.duration) || !v.duration) { hide(bar); return; }
    const r = seek.getBoundingClientRect(), [a, z] = partOf(v);
    const along = Math.max(0, Math.min(1, (e.clientX - r.left - THUMB / 2) / Math.max(1, r.width - THUMB)));
    show(seek, frameTime(e.clientX, { left: r.left + THUMB / 2, width: r.width - THUMB }, v.duration, a, z), leftAt(seek, along));
  }, true);
  document.addEventListener('pointerout', (e) => { const s = e.target.closest?.('.vp-seek'); if (s && e.pointerType !== 'touch' && !s.contains(e.relatedTarget)) hide(s.closest('.vp-bar')); }, true);

  // A finger dragging the thumb: the label (time and chapter) and the picture follow the thumb until the finger lifts.
  let finger = null;
  document.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch' ? e.target.closest?.('.vp-seek') || null : null; }, true);
  document.addEventListener('input', (e) => {
    const seek = e.target;
    if (seek !== finger) return;
    const bar = seek.closest('.vp-bar'), v = playerOf(seek)?.querySelector('video'), tip = bar?.querySelector('.vp-tip');
    if (!v || !Number.isFinite(v.duration) || !v.duration) return;
    const [a, z] = partOf(v), along = Math.max(0, Math.min(1, Number(seek.value) / 100)), left = leftAt(seek, along);
    const t = frameTime(along, { left: 0, width: 1 }, v.duration, a, z);
    if (tip) {
      const block = seek.closest('.sqs-block-video'), marks = [...(block?.querySelectorAll('.fe-block-caption .fe-chapter[data-name]') || [])].sort((x, y) => x.dataset.t - y.dataset.t);
      const c = marks.length > 1 ? marks.filter((m) => Number(m.dataset.t) <= t).pop() : null;
      tip.textContent = fmt(t - a) + (c?.dataset.name ? ` · ${c.dataset.name}` : '');
      tip.style.left = `${left}px`; tip.hidden = false;
    }
    show(seek, t, left);
  }, true);
  const lift = (e) => {
    if (!finger || e.pointerType !== 'touch') return;
    const bar = finger.closest('.vp-bar'); finger = null;
    const tip = bar?.querySelector('.vp-tip'); if (tip) tip.hidden = true;
    hide(bar);
  };
  document.addEventListener('pointerup', lift, true);
  document.addEventListener('pointercancel', lift, true);
}
const FRAME_HELPERS = { frameTime, frameKey, frameSize };
// The page runs it as text, handed the label's time format and the three helpers.
export const seekFramesScript = (fmt) => `(${bindSeekFrames})(document, ${fmt}, ${frameTime}, ${frameKey}, ${frameSize});`;
