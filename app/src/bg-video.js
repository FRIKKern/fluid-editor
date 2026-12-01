import { bindBgVideoLinks } from './section-bg-video-link.js';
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
  const upgrade = () => {
    for (const v of doc.querySelectorAll('.page-section > .section-background > .section-background-video')) {
      const sec = v.closest('.page-section');
      if (v.__bgButton && sec.contains(v.__bgButton)) continue;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'section-background-video-toggle';
      btn.innerHTML = '<span aria-hidden="true"></span>';
      v.__bgButton = btn;
      show(btn, v.paused && !v.autoplay);
      v.addEventListener('play', () => show(btn, false));
      v.addEventListener('pause', () => show(btn, true));
      btn.addEventListener('click', () => {
        if (v.tagName === 'IFRAME') { const play = btn.getAttribute('aria-pressed') === 'true'; v.contentWindow?.postMessage(JSON.stringify(v.dataset.linkKind === 'vimeo' ? { method: play ? 'play' : 'pause' } : { event: 'command', func: play ? 'playVideo' : 'pauseVideo', args: [] }), '*'); show(btn, !play); return; } // a linked video (section-bg-video-link.js)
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
export const BG_VIDEO_SCRIPT = `(${bindBgVideos})(document);\n(${bindBgVideoLinks})(document);`; // and a linked video's player (section-bg-video-link.js)
