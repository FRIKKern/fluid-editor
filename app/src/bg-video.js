// A section's background video (render.js bgMedia) gets a Pause button on the published page (page.html, exportPage),
// so looping motion can be stopped. Ours, inferred: not read on the oracle. The button goes last in the section, after
// its content in the Tab order, and sits above the background. Pressed, the video pauses and the button becomes Play
// (aria-pressed true); pressed again, it plays. It follows the video, so a video paused for reduced motion shows Play.
export function bindBgVideos(doc) {
  const win = doc.defaultView;
  if (win.__bgVideos) return;
  win.__bgVideos = true;
  const show = (btn, paused) => {
    btn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    btn.setAttribute('aria-pressed', String(paused));
    btn.dataset.state = paused ? 'paused' : 'playing';
  };
  // A linked YouTube or Vimeo background (section-bg-video-link.js): its frame starts here, unless the visitor asks for less
  // motion or saves data (then it goes and the fallback picture stays); one with the Cookie Banner on waits in data-src.
  // Pause and Play reach it through the player's own messages.
  const calm = () => !!(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches || win.navigator?.connection?.saveData);
  const startLink = (box) => {
    const f = box.querySelector('iframe');
    if (!f) return false;
    if (calm()) { f.remove(); return false; }
    if (f.dataset.bgSrc) { f.src = f.dataset.bgSrc; f.removeAttribute('data-bg-src'); }
    return true;
  };
  const tell = (f, play) => f?.contentWindow?.postMessage(JSON.stringify(/vimeo/.test(f.src) ? { method: play ? 'play' : 'pause' } : { event: 'command', func: play ? 'playVideo' : 'pauseVideo', args: [] }), '*');
  const upgrade = () => {
    for (const v of doc.querySelectorAll('.page-section > .section-background > .section-background-video')) {
      const sec = v.closest('.page-section');
      if (v.__bgButton && sec.contains(v.__bgButton)) continue;
      if (v.tagName !== 'VIDEO' && !startLink(v)) continue;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'section-background-video-toggle';
      btn.innerHTML = '<span aria-hidden="true"></span>';
      v.__bgButton = btn;
      show(btn, v.paused && !v.autoplay);
      v.addEventListener('play', () => show(btn, false));
      v.addEventListener('pause', () => show(btn, true));
      btn.addEventListener('click', () => {
        if (v.tagName !== 'VIDEO') { const play = btn.getAttribute('aria-pressed') === 'true'; tell(v.querySelector('iframe'), play); show(btn, !play); return; }
        if (btn.getAttribute('aria-pressed') === 'true') { show(btn, false); v.play()?.catch?.(() => show(btn, true)); }
        else { v.pause(); show(btn, true); }
      });
      sec.append(btn);
    }
  };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const BG_VIDEO_SCRIPT = `(${bindBgVideos})(document);`;
