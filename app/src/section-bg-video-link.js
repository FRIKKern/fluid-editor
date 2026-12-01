// A section's background video from a YouTube or Vimeo link (ours, as site builders allow linked background videos; not
// read on the oracle). Edit Section > Background > Video's Video Link field keeps s.bgVideoLink; an uploaded video, when
// there is one, wins (render.js bgMedia). The player plays muted and looped, without controls or the service's title,
// covering the section at 16:9 (site.css), from a t= time when the link has one. The fallback picture lies over it until
// the player is ready, and stays for visitors who ask for less motion or save data (bg-video.js starts the frame, or not).
// With the Cookie Banner on, the frame waits for the visitor's choice (data-src, cookie-banner.js). The canvas shows the
// fallback still; Preview, page.html and the exports play it (bg-video.js).
import { embedVideo, escapeHtml } from './render.js';

// A link's start time in seconds: t=90, t=1m30s, start=90, or #t=90s; 0 without one.
function startOf(u) {
  const t = u.searchParams.get('t') || u.searchParams.get('start') || (u.hash.match(/[#&]t=([^&]+)/) || [])[1] || '';
  if (/^\d+s?$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
}

// The background player's address for a YouTube or Vimeo link (watch, share, shorts or player links), or null.
export function bgVideoLink(url) {
  const player = embedVideo(url);
  if (!player) return null;
  const start = startOf(new URL(String(url).trim()));
  const id = player.split('/').pop();
  if (player.includes('vimeo.com')) return `${player}?background=1&autoplay=1&muted=1&loop=1&dnt=1${start ? `#t=${start}s` : ''}`;
  return `${player}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1${start ? `&start=${start}` : ''}`;
}

// The section's background: the frame, then the fallback picture over it. gated: the Cookie Banner is on, so the frame
// waits in data-src; otherwise in data-bg-src for bg-video.js, which the editor's canvas does not run until Preview, so
// the canvas shows the fallback still.
export function linkedBgHtml(s, gated) {
  const src = bgVideoLink(s.bgVideoLink);
  if (!src) return '';
  const pic = s.bgFallback ? `<img class="section-background-image section-background-link-still" alt="" src="${escapeHtml(s.bgFallback)}">` : '';
  const ready = "var f=this;if(f.getAttribute('src'))setTimeout(function(){f.parentNode.classList.add('is-ready')},1200)";
  return `<div class="section-background-video section-background-link" data-bg-link><iframe class="section-background-frame" title="Background video" ${gated ? 'data-src' : 'data-bg-src'}="${escapeHtml(src)}" allow="autoplay; encrypted-media; picture-in-picture" tabindex="-1" onload="${ready}"></iframe></div>${pic}`;
}

// Edit Section > Background > Video: the Video Link field, under Add a Video.
export function linkFieldHtml(s) {
  return '<div class="sp-head sp-video-link-head">Video Link</div>'
    + `<div class="sp-anchor sp-video-link"><input type="url" data-bgv-link aria-label="Video Link" aria-describedby="sp-video-link-error" placeholder="YouTube or Vimeo link" value="${escapeHtml(s.bgVideoLink || '')}" autocomplete="off"></div>`
    + '<p class="sp-help sp-video-link-error" id="sp-video-link-error" role="alert" hidden></p>';
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step (none without a change).
// Any other address is refused under the field and nothing is kept; an empty field takes the link away.
export function wireBgVideoLink(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bgv-link]');
    const s = input && ctx.section();
    if (!s) return;
    const v = input.value.trim(), err = input.closest('.sp-video-link')?.nextElementSibling;
    if (v && !bgVideoLink(v)) {
      if (err) { err.textContent = 'Use a YouTube or Vimeo link.'; err.hidden = false; }
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    if (err) err.hidden = true;
    input.removeAttribute('aria-invalid');
    const before = ctx.snap();
    if (v) s.bgVideoLink = v; else delete s.bgVideoLink;
    ctx.save(before, v ? 'video link set' : 'video link removed');
  });
}
