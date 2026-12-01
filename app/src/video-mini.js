// On the published page and in an export, a Video block the visitor started by hand (video-view.js marks it
// data-fe-hand) that is scrolled wholly out of view while playing goes on playing in a small player docked to the
// bottom right corner: 320 px wide, the window's width less 32 px on a phone, with Play/Pause, Back to video and
// Close. Scrolling back to the block puts the <video> back in its place without a break in play; Close pauses it and
// puts it back; Back to video scrolls to the block. One video is docked at a time. Autoplaying and background videos
// are left to video-view.js. Under reduced motion the dock appears without its slide. Ours, inferred: not read on
// the oracle. The page and Export HTML run it from VIDEO_VIEW_SCRIPT, so it names nothing outside itself; the dock's
// dragging to another corner (video-mini-drag.js) comes in as drag.
import { bindMiniDrag, nearestCorner, cornerPlace, cornerStep } from './video-mini-drag.js';

export function watchVideoMini(document, drag) {
  const win = document.defaultView;
  if (!win?.IntersectionObserver) return;
  const css = document.createElement('style');
  css.textContent = `.fe-video-dock{position:fixed;right:16px;bottom:16px;width:min(320px,calc(100vw - 32px));z-index:2147483000;background:#000;border-radius:8px;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,.35)}
.fe-video-dock[hidden]{display:none}.fe-video-dock video{display:block;width:100%;height:auto;aspect-ratio:auto 16/9;object-fit:contain}
.fe-video-dock-bar{display:flex;gap:4px;align-items:center;padding:6px;background:rgba(0,0,0,.85)}
.fe-video-dock-bar button{font:13px/1.2 system-ui,sans-serif;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:5px 9px;cursor:pointer}
.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none;cursor:grab}.fe-video-dock-grip{color:rgba(255,255,255,.6);font:14px/1 system-ui,sans-serif;padding:0 4px;user-select:none}
.fe-video-dock-bar button:focus-visible{outline:2px solid #fff;outline-offset:1px}.fe-video-dock-bar [data-dock="back"]{margin-left:auto}
@media (prefers-reduced-motion:no-preference){.fe-video-dock:not([hidden]){animation:fe-video-dock-in .25s ease-out}}
@keyframes fe-video-dock-in{from{transform:translateY(24px);opacity:0}}`;
  document.head.append(css);
  // home: the block's player a video was started in. docked: the video in the dock now, if any.
  const home = new WeakMap(), vid = new WeakMap(), watched = new WeakSet();
  let dock = null, docked = null, placeDock = null;
  const move = (parent, v) => { try { if (parent.moveBefore) { parent.moveBefore(v, parent.firstChild); return; } } catch {} parent.insertBefore(v, parent.firstChild); };
  const label = () => { const b = dock?.querySelector('[data-dock="play"]'); if (b && docked) { b.textContent = docked.paused ? 'Play' : 'Pause'; b.setAttribute('aria-label', docked.paused ? 'Play' : 'Pause'); } };
  const back = () => {
    const v = docked; if (!v) return;
    docked = null; dock.hidden = true;
    const p = home.get(v);
    if (!p?.isConnected) { v.pause(); v.remove(); return; }
    move(p, v);
    // The block's own player shows what the video did while it was away.
    p.classList.toggle('is-playing', !v.paused);
    p.querySelector('[data-vp="play"]')?.setAttribute('aria-label', v.paused ? 'Play' : 'Pause');
  };
  const make = () => {
    dock = document.createElement('div');
    dock.className = 'fe-video-dock'; dock.hidden = true;
    dock.setAttribute('role', 'region'); dock.setAttribute('aria-label', 'Video player');
    dock.innerHTML = '<div class="fe-video-dock-slot"></div><div class="fe-video-dock-bar"><span class="fe-video-dock-grip" aria-hidden="true" title="Drag to another corner">\u2237</span><button type="button" data-dock="play" aria-label="Pause">Pause</button><button type="button" data-dock="back">Back to video</button><button type="button" data-dock="close" aria-label="Close">\u00d7</button></div>';
    dock.addEventListener('click', (e) => {
      const act = e.target.closest('[data-dock]')?.dataset.dock, v = docked; if (!act || !v) return;
      if (act === 'play') { if (v.paused) v.play()?.catch?.(() => {}); else v.pause(); }
      else if (act === 'close') { v.pause(); back(); }
      else if (act === 'back') { const calm = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches; home.get(v)?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
    });
    document.body.append(dock);
    if (drag) placeDock = drag(dock, (() => { try { return win.localStorage; } catch { return null; } })());
  };
  const put = (v) => {
    if (docked === v) return;
    back();
    if (!dock?.isConnected) make();
    docked = v; move(dock.firstChild, v); dock.hidden = false; label(); placeDock?.();
  };
  const io = new win.IntersectionObserver((all) => {
    for (const { target: p, isIntersecting } of all) {
      const v = vid.get(p); if (!v) continue;
      if (isIntersecting) { if (docked === v) back(); }
      else if (!v.paused && !v.ended && p.isConnected && v.parentNode === p) put(v);
    }
  });
  document.addEventListener('play', (e) => {
    const v = e.target; if (v?.tagName !== 'VIDEO') return;
    // One soundtrack at a time counts the docked video too (video-solo.js looks only inside blocks).
    if (!v.muted && (v === docked || v.closest('.sqs-block-video'))) for (const o of [...document.querySelectorAll('.sqs-block-video video'), docked]) if (o && o !== v && !o.paused && !o.muted) o.pause();
    const p = v.closest('.sqs-block-video .native-video-player');
    if (!p || !('feHand' in v.dataset)) return;
    home.set(v, p); vid.set(p, v);
    if (!watched.has(p)) { watched.add(p); io.observe(p); }
  }, true);
  for (const t of ['play', 'pause', 'ended']) document.addEventListener(t, (e) => { if (e.target === docked) label(); }, true);
}
export const VIDEO_MINI_SCRIPT = `(${watchVideoMini})(document, (box, store) => (${bindMiniDrag})(box, store, ${nearestCorner}, ${cornerPlace}, ${cornerStep}));`;
