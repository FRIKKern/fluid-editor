// A section's background video from a YouTube or Vimeo link (ours, as site builders allow linked background videos; not
// read on the oracle). Edit Section > Background > Video keeps the address as s.bgVideoLink; an uploaded s.bgVideo wins.
// The published page, Preview and the export write a player frame, muted, looped, without controls, covering the section
// at 16:9, with the Mobile Fallback Image over it until the player plays; the canvas shows the picture alone. The frame
// carries data-link-src, not src: bindBgVideoLinks loads it unless the visitor asks for less motion or saves data, and with
// the Cookie Banner on (gated) only after Accept. The Pause button (bg-video.js) sends pause and play as player messages.
// This module imports nothing, so render.js, bg-video.js and section-bg-kenburns.js can all read it.
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A t= time: 90, 90s, 1m30s or 1h2m3s.
const seconds = (t) => {
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(String(t || ''));
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
};

// { kind, id, src } for a YouTube or Vimeo address (watch, share, shorts, live, embed or player links), null for any other.
export function bgVideoLink(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, ''), path = u.pathname.split('/').filter(Boolean);
  const start = seconds(u.searchParams.get('t') || u.searchParams.get('start') || /(?:^#|&)t=([\dhms]+)/.exec(u.hash)?.[1]);
  let yt;
  if (host === 'youtu.be') yt = path[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') yt = path[0] === 'watch' || !path.length ? u.searchParams.get('v') : ['embed', 'shorts', 'live', 'v'].includes(path[0]) ? path[1] : null;
  if (yt !== undefined) {
    if (!/^[\w-]{6,}$/.test(yt || '')) return null;
    return { kind: 'youtube', id: yt, src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&mute=1&loop=1&playlist=${yt}&controls=0&disablekb=1&fs=0&playsinline=1&rel=0&iv_load_policy=3&enablejsapi=1${start ? `&start=${start}` : ''}` };
  }
  if ((host === 'vimeo.com' && path[0] !== 'showcase') || host === 'player.vimeo.com') {
    const at = path.findIndex((x) => /^\d+$/.test(x));
    if (at < 0) return null;
    const id = path[at], hash = u.searchParams.get('h') || (host === 'vimeo.com' && /^[\da-f]{6,}$/.test(path[at + 1] || '') ? path[at + 1] : '');
    return { kind: 'vimeo', id, src: `https://player.vimeo.com/video/${id}?background=1&autoplay=1&muted=1&loop=1&dnt=1${hash ? `&h=${encodeURIComponent(hash)}` : ''}${start ? `#t=${start}s` : ''}` };
  }
  return null;
}

// The section's background: the frame, then the fallback picture over it. still (the canvas): the picture alone.
export function linkedBgHtml(s, gated = false, still = false) {
  const v = s.bgVideo ? null : bgVideoLink(s.bgVideoLink);
  if (!v) return '';
  const pic = s.bgFallback ? `<img class="section-background-image section-background-link-poster" alt="" src="${esc(s.bgFallback)}">` : '';
  if (still) return pic;
  return `<iframe class="section-background-video section-background-link" title="Background video" tabindex="-1" aria-hidden="true" allow="autoplay; encrypted-media; picture-in-picture" data-link-kind="${v.kind}" data-link-src="${esc(v.src)}"${gated ? ' data-consent' : ''}></iframe>${pic}`;
}

// Edit Section > Background > Video: the Video Link field under Add a Video, a refusal under it.
export function linkFieldHtml(s) {
  return `<div class="sp-row sp-video-link"><label class="sp-label" for="sp-video-link">Video Link</label></div>`
    + `<input type="url" id="sp-video-link" class="sp-video-link-input" data-sbg-link aria-label="Video Link" aria-describedby="sp-video-link-note" placeholder="YouTube or Vimeo link" value="${esc(s.bgVideoLink || '')}">`
    + `<p class="sp-help sp-video-link-note" id="sp-video-link-note" role="status">${s.bgVideo && s.bgVideoLink ? 'The uploaded video plays in its place.' : ''}</p>`;
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step (none without a change).
export function wireBgVideoLink(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-sbg-link]');
    const s = input && ctx.section();
    if (!s) return;
    const url = input.value.trim(), note = input.parentNode.querySelector('.sp-video-link-note');
    if (url && !bgVideoLink(url)) { if (note) note.textContent = 'Use a YouTube or Vimeo link.'; input.setAttribute('aria-invalid', 'true'); return; }
    input.removeAttribute('aria-invalid');
    const before = ctx.snap();
    if (url) s.bgVideoLink = url; else delete s.bgVideoLink;
    ctx.save(before, url ? 'video link set' : 'video link removed');
  });
}

// The page's side (page.html, exportPage, Preview; added to bg-video.js's BG_VIDEO_SCRIPT). Runs as written: reads nothing
// from this module. Each frame loads once allowed; when the player plays, the picture over it goes.
export function bindBgVideoLinks(doc) {
  const win = doc.defaultView;
  if (win.__bgVideoLinks) return;
  win.__bgVideoLinks = true;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches || win.navigator.connection?.saveData) return;
  const KEY = 'fluid-editor:cookies:v1', AGE = 183 * 864e5; // the Cookie Banner's kept choice (cookie-banner.js)
  const accepted = () => { try { const c = JSON.parse(win.localStorage.getItem(KEY)); return c?.choice === 'accept' && Date.now() - c.at < AGE; } catch { return false; } };
  const send = (f, msg) => f.contentWindow?.postMessage(JSON.stringify(msg), '*');
  const load = (all) => {
    for (const f of doc.querySelectorAll('iframe.section-background-link[data-link-src]:not([src])')) {
      if (f.hasAttribute('data-consent') && !all && !accepted()) continue;
      f.addEventListener('load', () => {
        if (f.dataset.linkKind === 'vimeo') for (const value of ['play', 'timeupdate']) send(f, { method: 'addEventListener', value });
        else send(f, { event: 'listening', id: f.dataset.linkKind, channel: 'widget' });
      });
      f.src = f.dataset.linkSrc;
    }
  };
  win.addEventListener('message', (e) => {
    const f = [...doc.querySelectorAll('iframe.section-background-link[src]')].find((x) => x.contentWindow === e.source);
    if (!f || f.hasAttribute('data-ready')) return;
    let m;
    try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    const playing = m?.event === 'play' || m?.event === 'timeupdate' || m?.event === 'playProgress'
      || (m?.event === 'onStateChange' && m.info === 1) || (m?.event === 'infoDelivery' && m.info?.playerState === 1);
    if (playing) f.setAttribute('data-ready', '');
  });
  doc.addEventListener('click', (e) => { if (e.target.closest?.('[data-cookie="accept"]')) load(true); });
  load(false);
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(() => load(false)).observe(doc.body, { childList: true, subtree: true });
}
