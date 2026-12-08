// Times written in a published Video's Description become buttons that jump the video there. A time is m:ss or
// h:mm:ss at a line's start ('1:30 Chorus', the rest of the line names it) or alone in brackets ('see (2:05)', no
// name). A press seeks the video to it and plays, scrolling the player into view first when it is not. Two or more
// named lines are chapters: the Seek bar draws a tick at each and the label under the pointer names the chapter
// ('1:42 · Chorus'). An address ending #<block>&t=90 (or t=1m30s) opens the page with that video at 90 s, ready to
// play. A time past the clip's length goes back to plain text once the length is known. Ours, as video sites read
// times in descriptions: not read on the oracle. The page and Export HTML run it as VIDEO_CHAPTERS_SCRIPT, appended
// to VIDEO_SEEK_SCRIPT, so it names nothing outside itself.
import { chaptersIn, chapterAt, bindChapterMenu } from './video-chapter-menu.js';
import { videoTrimBounds } from './video-trim-bounds.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const T = String.raw`\d{1,2}(?::[0-5]\d){1,2}`;
const LEAD = new RegExp(String.raw`^(\s*)(${T})(?=\s|$)`);
const BRACKET = new RegExp(String.raw`\((${T})\)|\[(${T})\]`, 'g');
const secs = (s) => s.split(':').reduce((a, x) => a * 60 + Number(x), 0);

// One line as text and times, in order: strings, and { text, t, name } (name only for a time at the line's start).
const lineParts = (line) => {
  const out = [];
  let rest = line;
  const m = LEAD.exec(line);
  if (m) {
    out.push(m[1], { text: m[2], t: secs(m[2]), name: line.slice(m[0].length).replace(/^[\s\-–—:·|]+/, '').trim() });
    rest = line.slice(m[0].length);
  }
  let i = 0;
  for (const b of rest.matchAll(BRACKET)) {
    const text = b[1] ?? b[2];
    out.push(rest.slice(i, b.index + 1), { text, t: secs(text) });
    i = b.index + 1 + text.length;
  }
  out.push(rest.slice(i));
  return out;
};

// Every time in a Description, in order: { t: seconds, name } ('' for a time in brackets).
export const chapterTimes = (text) => String(text ?? '').split('\n').flatMap(lineParts).filter((p) => typeof p === 'object').map((p) => ({ t: p.t, name: p.name ?? '' }));

// The Description as caption markup, each time a button (data-name marks a line's own time, a chapter).
export const chapterHtml = (text) => String(text ?? '').split('\n').map((line) => lineParts(line).map((p) => (typeof p === 'string' ? esc(p)
  : `<button type="button" class="fe-chapter" data-t="${p.t}"${'name' in p ? ` data-name="${esc(p.name)}"` : ''} aria-label="Play from ${esc(p.text)}">${esc(p.text)}</button>`)).join('')).join('\n');

// An address's t= value in seconds: 90, 90s, 1m30s, 1h2m3s or 1:30; null when none.
// An address's t= value in seconds: 90, 90s, 1m30s, 1h2m3s or 1:30; null when none. It runs on the page too, so it names nothing outside itself.
export const hashTime = (v) => {
  v = String(v ?? '').trim();
  if (/^\d{1,2}(:[0-5]\d){1,2}$/.test(v)) return v.split(':').reduce((a, x) => a * 60 + Number(x), 0);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(v);
  const t = /^\d+(\.\d+)?$/.test(v) ? Number(v)
    : m && v ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : NaN;
  return Number.isSafeInteger(Math.floor(t)) ? t : null;
};

// An address's hash as { id, t }, optionally limited to the given block ids.
export const timeAt = (hash, ids, read) => {
  const [anchor, ...params] = String(hash || '').replace(/^#/, '').split('&');
  if (!anchor) return null;
  let raw;
  try { raw = decodeURIComponent(anchor); } catch { return null; }
  const id = raw.startsWith('block-') ? raw : `block-${raw}`;
  const value = new URLSearchParams(params.join('&')).get('t'), t = value === null ? null : read(value);
  return t != null && (!ids || ids.includes(id)) ? { id, t } : null;
};

export function bindVideoChapters(document, hashTime, bounds = videoTrimBounds) {
  const win = document.defaultView, THUMB = 12; // the Seek thumb's width, as in video-seek.js
  const blockOf = (n) => n?.closest?.('.sqs-block-video');
  // A block's video and a video's block, kept while the corner player (video-mini.js) holds the video elsewhere.
  const videoOfBlock = new WeakMap(), blockOfVideo = new WeakMap();
  const note = (v) => { const b = blockOf(v); if (b) { videoOfBlock.set(b, v); blockOfVideo.set(v, b); } return b || blockOfVideo.get(v); };
  const videoOf = (b) => b.querySelector('.native-video-player video') || videoOfBlock.get(b);
  const marks = (b) => [...(b?.querySelectorAll('.fe-block-caption .fe-chapter') || [])];
  const chapters = (b) => { const c = marks(b).filter((m) => 'name' in m.dataset).sort((x, y) => x.dataset.t - y.dataset.t); return c.length > 1 ? c : []; };

  // Once the length is known: times past it go back to text, and the chapters draw their ticks on Seek.
  const fit = (v) => {
    const b = note(v), d = v.duration;
    if (!b || !Number.isFinite(d) || !d) return;
    for (const m of marks(b)) if (Number(m.dataset.t) > d) m.replaceWith(m.textContent);
    const s = b.querySelector('.vp-seek'), at = chapters(b).map((m) => Number(m.dataset.t) / d).filter((f) => f > 0);
    if (!s) return;
    if (!at.length) { s.style.removeProperty('--vp-ticks'); return; }
    const x = (f, off) => `calc(${THUMB / 2 + off}px + ${f} * (100% - ${THUMB}px))`;
    s.style.setProperty('--vp-ticks', `linear-gradient(to right, ${at.map((f) => `transparent ${x(f, -1)}, rgba(0, 0, 0, .55) ${x(f, -1)} ${x(f, 1)}, transparent ${x(f, 1)}`).join(', ')}, transparent)`);
  };
  for (const k of ['loadedmetadata', 'durationchange']) document.addEventListener(k, (e) => { if (e.target.tagName === 'VIDEO') fit(e.target); }, true);
  document.addEventListener('play', (e) => { if (e.target.tagName === 'VIDEO') note(e.target); }, true);
  for (const v of document.querySelectorAll('.sqs-block-video video')) fit(v);

  // Seek to t; play when asked. Before the length is known the seek waits for it.
  const seek = (v, t, play, relative = false) => {
    const go = () => { v.currentTime = t + (relative ? bounds(v)[0] : 0); };
    if (v.readyState >= 1) go();
    else { v.addEventListener('loadedmetadata', go, { once: true }); if (v.preload === 'none') v.preload = 'metadata'; }
    if (play) v.play()?.catch?.(() => {});
  };
  const show = (v) => { const r = v.getBoundingClientRect(); if (r.top < 0 || r.bottom > win.innerHeight) v.scrollIntoView({ block: 'center' }); };
  document.addEventListener('click', (e) => {
    const m = e.target.closest?.('.fe-block-caption .fe-chapter'), b = blockOf(m), v = b && videoOf(b);
    if (!v) return;
    e.preventDefault();
    show(v);
    seek(v, Number(m.dataset.t), true);
  });

  // The label under the pointer names the chapter there (video-seek.js has just written the time).
  document.addEventListener('pointermove', (e) => {
    const s = e.target.closest?.('.vp-seek'), tip = s?.closest('.vp-bar')?.querySelector('.vp-tip');
    if (!tip || tip.hidden || e.pointerType === 'touch') return;
    const at = Number(tip.dataset.t), c = chapters(blockOf(s)).filter((m) => Number(m.dataset.t) <= at).pop();
    if (c?.dataset.name) tip.textContent += ` · ${c.dataset.name}`;
  }, true);

  // #<block>&t=90: that video at 90 s, in view, ready to play.
  const fromHash = () => {
    const at = timeAt(win.location.hash, null, hashTime);
    if (!at) return;
    const b = document.getElementById(at.id), v = blockOf(b) && videoOf(b);
    if (!v) return;
    b.scrollIntoView({ block: 'center' });
    seek(v, at.t, false, true); // a trimmed video's time counts from its Start at
  };
  if (document.readyState === 'complete') fromHash(); else win.addEventListener('load', fromHash, { once: true });
  win.addEventListener('hashchange', fromHash);
}
export const VIDEO_CHAPTERS_SCRIPT = `{
  const timeAt = ${timeAt};
  const bounds = ${videoTrimBounds};
  (${bindVideoChapters})(document, ${hashTime}, bounds);
  (${bindChapterMenu})(document, ${chaptersIn}, ${chapterAt}, bounds);
}`;
