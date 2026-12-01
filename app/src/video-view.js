// On the published page and in an export, an autoplaying video (a Video block with Autoplay, a section's background
// video) pauses once it is wholly out of view and plays again when it comes back, so a long page does not decode
// videos nobody sees. A video the visitor paused stays paused; one without autoplay (started by hand) is left alone.
// Under reduced motion VIDEO_SCRIPT has taken autoplay off, so nothing here starts it. Preview does not run this.
// A video that waits to load (preload none or metadata, below the first section, without autoplay) loads its metadata
// once it comes within one screen of the view, and shows its first picture: a seek a hair past 0 where the browser draws
// none at metadata. A thumbnail (poster) is kept; the whole file still waits for Play.
// Inferred, not read on the oracle. The page and Export HTML run it as VIDEO_VIEW_SCRIPT, so it names nothing outside itself.
import { VIDEO_MINI_SCRIPT } from './video-mini.js';
import { VIDEO_POSTER_SCRIPT } from './video-poster.js';
import { START_RATE_SCRIPT } from './video-start-speed.js';
export function watchVideoView(document) {
  const win = document.defaultView;
  if (!win?.IntersectionObserver) return;
  // held: paused by the visitor (or ended). ours: a pause we asked for, whose event is still to come. out: out of view.
  const held = new WeakSet(), ours = new WeakSet(), seen = new WeakSet(), out = new WeakSet(), played = new WeakSet();
  const stop = (v) => { ours.add(v); v.pause(); };
  document.addEventListener('pause', (e) => { const v = e.target; if (!seen.has(v)) return; if (ours.has(v)) ours.delete(v); else held.add(v); }, true);
  document.addEventListener('play', (e) => {
    // A Video block started without autoplay was started by hand: video-mini.js docks it when scrolled away.
    if (e.target.tagName === 'VIDEO' && !e.target.autoplay && e.target.closest('.sqs-block-video')) e.target.dataset.feHand = '';
    const v = e.target; if (!seen.has(v)) return;
    held.delete(v); ours.delete(v);
    // A video lower down starts by autoplay before anyone saw it: it waits until it comes into view.
    if (!played.has(v)) { played.add(v); if (out.has(v) && v.autoplay) stop(v); }
  }, true);
  const io = new win.IntersectionObserver((all) => {
    for (const { target: v, isIntersecting } of all) {
      if (!v.autoplay) continue;
      if (!isIntersecting) { out.add(v); if (!v.paused) stop(v); continue; }
      out.delete(v);
      if (v.paused && !held.has(v) && !v.ended) v.play()?.catch?.(() => {});
    }
  });
  const near = new win.IntersectionObserver((all) => {
    for (const { target: v, isIntersecting } of all) {
      if (!isIntersecting) continue;
      near.unobserve(v);
      if (v.autoplay || !v.paused) continue;
      if (!v.hasAttribute('poster')) {
        const frame = () => { if (v.paused && v.currentTime === 0 && v.readyState < 2) v.currentTime = 0.001; };
        if (v.readyState >= 1) frame(); else v.addEventListener('loadedmetadata', frame, { once: true });
      }
      if (v.preload !== 'metadata') v.preload = 'metadata';
    }
  }, { rootMargin: '100% 0px' });
  const waiting = new WeakSet();
  const scan = () => {
    for (const v of document.querySelectorAll('video[autoplay]')) if (!seen.has(v)) { seen.add(v); io.observe(v); }
    for (const v of document.querySelectorAll('video[preload="none"]:not([autoplay]), video[preload="metadata"]:not([autoplay])')) if (!waiting.has(v)) { waiting.add(v); near.observe(v); }
  };
  scan();
  // page.html draws the page again (a Save in another tab): its new videos are watched too.
  new win.MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('video') || n.querySelector('video'))))) scan(); }).observe(document.documentElement, { childList: true, subtree: true });
}
// A video the visitor started keeps playing in a corner player when scrolled away (video-mini.js); a first picture
// that is black or blank gives way to a clear frame from its first seconds (video-poster.js); a video starts at its
// block's Starting speed (video-start-speed.js).
export const VIDEO_VIEW_SCRIPT = `(${watchVideoView})(document);\n${VIDEO_MINI_SCRIPT}\n${VIDEO_POSTER_SCRIPT}\n${START_RATE_SCRIPT}`;
