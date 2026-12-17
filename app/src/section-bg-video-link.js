// A section's background video can be a YouTube or Vimeo link (ours, as site builders allow linked background videos;
// not read on the oracle). Edit Section > Background > Video keeps it as s.bgVideoLink; an uploaded video (s.bgVideo)
// wins. The published page, Preview and Export play it muted, looped, without controls or title, covering the section at
// 16:9 (site.css) over the Mobile Fallback Image, which shows until the player has loaded. The player's address waits in
// data-bg-src: bg-video.js loads it unless the visitor asks for less motion or to save data; with the Cookie Banner on it
// waits in data-src for the visitor's choice (cookie-banner.js). The canvas never runs it, so it shows the still.
import { embedVideo } from './render.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A t= (or start=) time: 90, 90s, 1m30s or 1h2m3s, in whole seconds; 0 without one.
const seconds = (t) => {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return +t;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
};

// The background player's address for a YouTube or Vimeo watch, share, shorts or player link; null for any other.
export function bgVideoLink(url) {
  const player = embedVideo(url);
  if (!player) return null;
  const u = new URL(String(url).trim());
  const at = seconds(u.searchParams.get('t') || u.searchParams.get('start') || new URLSearchParams(u.hash.slice(1)).get('t'));
  // A player address may hold a query already (an unlisted Vimeo's ?h= key, a YouTube playlist's ?list=): the rest joins it.
  const join = player.includes('?') ? '&' : '?';
  if (player.startsWith('https://player.vimeo.com/')) return `${player}${join}background=1&autoplay=1&muted=1&loop=1&dnt=1${at ? `#t=${at}s` : ''}`;
  // One YouTube video loops as a playlist of itself; a playlist or a channel's live stream loops by its own list.
  const one = join === '?' ? `&playlist=${player.split('/').pop()}` : '';
  return `${player}${join}autoplay=1&mute=1&loop=1${one}&controls=0&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1${at ? `&start=${at}` : ''}`;
}

// render.js bgMedia: the still, then the player waiting for bg-video.js (gated: for the cookie choice instead).
export function linkedBgHtml(s, gated) {
  const src = bgVideoLink(s.bgVideoLink);
  const still = s.bgFallback ? `<img class="section-background-image section-background-still" alt="" src="${esc(s.bgFallback)}">` : '';
  if (!src) return still;
  return `${still}<iframe class="section-background-video section-background-link" title="Background video" ${gated ? 'data-src' : 'data-bg-src'}="${esc(src)}" allow="autoplay; encrypted-media; picture-in-picture" tabindex="-1" aria-hidden="true" onload="if(this.src)this.classList.add('is-ready')"></iframe>`;
}

// Edit Section > Background > Video: the Video Link field beside Add a Video, and the refusal under it.
export function linkFieldHtml(s) {
  return `<div class="sp-bg-link"><label class="sp-label" for="sp-bg-link">Video Link</label><input type="url" id="sp-bg-link" data-bg-link aria-label="Video Link" placeholder="YouTube or Vimeo link" autocomplete="off" value="${esc(s.bgVideoLink || '')}"><p class="sp-help sp-bg-link-error" role="alert" hidden>Use a YouTube or Vimeo link.</p></div>`;
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step (none without a change).
export function wireBgVideoLink(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bg-link]');
    const s = input && ctx.section();
    if (!s) return;
    const v = input.value.trim(), error = input.parentNode.querySelector('.sp-bg-link-error');
    if (v && !bgVideoLink(v)) { if (error) error.hidden = false; input.setAttribute('aria-invalid', 'true'); return; }
    const before = ctx.snap();
    if (v) s.bgVideoLink = v; else delete s.bgVideoLink;
    ctx.save(before, v ? 'video link set' : 'video link removed');
  });
}
