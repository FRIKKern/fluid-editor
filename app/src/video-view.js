// On the published page and in an export, an autoplaying video (a Video block with Autoplay, a section's background
// video) pauses once it is wholly out of view and plays again when it comes back, so a long page does not decode
// videos nobody sees. A video the visitor paused stays paused; one without autoplay (started by hand) is left alone.
// Under reduced motion VIDEO_SCRIPT has taken autoplay off, so nothing here starts it. Preview does not run this.
// Inferred, not read on the oracle. The page and Export HTML run it as VIDEO_VIEW_SCRIPT, so it names nothing outside itself.
export function watchVideoView(document) {
  const win = document.defaultView;
  if (!win?.IntersectionObserver) return;
  // held: paused by the visitor (or ended). ours: a pause we asked for, whose event is still to come. out: out of view.
  const held = new WeakSet(), ours = new WeakSet(), seen = new WeakSet(), out = new WeakSet(), played = new WeakSet();
  const stop = (v) => { ours.add(v); v.pause(); };
  document.addEventListener('pause', (e) => { const v = e.target; if (!seen.has(v)) return; if (ours.has(v)) ours.delete(v); else held.add(v); }, true);
  document.addEventListener('play', (e) => {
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
  const scan = () => { for (const v of document.querySelectorAll('video[autoplay]')) if (!seen.has(v)) { seen.add(v); io.observe(v); } };
  scan();
  // page.html draws the page again (a Save in another tab): its new videos are watched too.
  new win.MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches('video') || n.querySelector('video'))))) scan(); }).observe(document.documentElement, { childList: true, subtree: true });
}
export const VIDEO_VIEW_SCRIPT = `(${watchVideoView})(document);`;
