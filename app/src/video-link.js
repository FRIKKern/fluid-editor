// A published link, Button or Image Link to a YouTube or Vimeo video plays it in a dark lightbox over the page
// instead of leaving it (ours, a common site pattern; not read on the oracle). The player is the address the
// Embed block makes (render.js, embedVideo), autoplaying, starting at the link's t= time; 16:9 sized to the
// window, 9:16 for a YouTube short. Close, Escape, a press beside the player and Back end it: the frame goes, so
// the video stops, and the focus goes back to the link. The page under it holds still through the root's
// feScroll and feUnlock, the image lightbox's lock (lightbox.js). A link set to open in a new tab, a press with
// a modifier key or a middle press keep the browser's own behaviour. It runs as VIDEO_LINK_SCRIPT, part of
// LIGHTBOX_SCRIPT, so it names nothing outside itself.
import { embedVideo } from './render.js';

export function bindVideoLinks(d, embed) {
  const w = d.defaultView;
  let from = null, pushed = false, going = 0;
  const box = () => d.querySelector('.fe-video-link');
  // 't=42', 't=1m30s', 't=1h2m3s' or 'start=42', in the query or (Vimeo) the hash: whole seconds, or 0.
  const startOf = (u) => {
    const raw = u.searchParams.get('t') || u.searchParams.get('start') || (/[#&]t=([^&]+)/.exec(u.hash) || [])[1] || '';
    if (/^\d+s?$/.test(raw)) return parseInt(raw, 10);
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw);
    return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  };
  const lock = () => {
    const r = d.documentElement;
    if (r.feScroll) { r.feScroll.n++; return; }
    const bar = w.innerWidth - r.clientWidth;
    const k = r.feScroll = { n: 1, o: r.style.overflow, p: r.style.paddingRight, x: w.scrollX, y: w.scrollY };
    r.style.overflow = 'hidden';
    if (bar > 0) r.style.paddingRight = (parseFloat(w.getComputedStyle(r).paddingRight) + bar) + 'px';
    r.feUnlock = (all) => {
      if (r.feScroll !== k || (--k.n > 0 && !all)) return;
      r.style.overflow = k.o; r.style.paddingRight = k.p;
      delete r.feScroll; delete r.feUnlock;
      w.scrollTo({ left: k.x, top: k.y, behavior: 'instant' });
    };
  };
  const close = (popped) => {
    const b = box();
    if (!b) return;
    b.remove();
    if (pushed) { pushed = false; if (!popped) { going++; w.history.back(); } }
    d.documentElement.feUnlock?.();
    if (from?.isConnected) from.focus();
    from = null;
  };
  const open = (a, player, u) => {
    const short = /^\/shorts\//.test(u.pathname), at = startOf(u);
    const autoplay = `${player}${player.includes('?') ? '&' : '?'}autoplay=1`;
    const src = player.startsWith('https://player.vimeo.com/') ? `${autoplay}${at ? `#t=${at}s` : ''}` : `${autoplay}${at ? `&start=${at}` : ''}`;
    const size = short ? 'height:min(88vh,calc(92vw * 16 / 9));aspect-ratio:9/16' : 'width:min(92vw,calc(88vh * 16 / 9));aspect-ratio:16/9';
    const b = d.createElement('div');
    b.className = 'fe-video-link';
    b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Video');
    b.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.92)';
    b.innerHTML = `<div class="fe-video-link-frame" style="${size};max-width:92vw;max-height:88vh;background:#000"><iframe title="Video" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen style="display:block;width:100%;height:100%;border:0"></iframe></div>`
      + '<button type="button" class="fe-video-link-close" aria-label="Close" style="position:absolute;top:12px;right:12px;width:44px;height:44px;padding:10px;border:0;background:none;color:#fff;cursor:pointer"><svg viewBox="0 0 24 24" aria-hidden="true" style="width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    b.querySelector('iframe').src = src;
    from = a;
    d.body.append(b);
    lock();
    if (!w.frameElement) { w.history.pushState({ feVideoLink: true }, ''); pushed = true; }
    b.querySelector('.fe-video-link-close').focus();
  };
  d.addEventListener('click', (e) => {
    const b = box();
    if (b) { if (!e.target.closest?.('.fe-video-link-frame')) { e.preventDefault(); close(); } return; }
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.href); } catch { return; }
    const player = embed(u.href);
    if (!player) return;
    e.preventDefault();
    open(a, player, u);
  });
  d.addEventListener('keydown', (e) => {
    const b = box();
    if (!b) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  // The focus stays in the dialog: the player's frame or Close.
  d.addEventListener('focusin', (e) => { const b = box(); if (b && !b.contains(e.target)) b.querySelector('.fe-video-link-close').focus(); });
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  w.addEventListener('popstate', () => {
    if (going) { going--; return; }
    if (box() && pushed) close(true);
  });
}

export const VIDEO_LINK_SCRIPT = `(${bindVideoLinks})(document, ${embedVideo});`;
