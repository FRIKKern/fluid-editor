// A section's background video can be a YouTube or Vimeo link (ours, as site builders allow linked background videos;
// not read on the oracle). Edit Section > Background > Video keeps it as s.bgVideoLink; an uploaded s.bgVideo wins. The
// published page, Preview and the export play it muted, looped, without controls or title, covering the section at 16:9
// (site.css), from the link's t= time. The frame loads from the page script below, never from the HTML: the fallback picture
// shows until the player says it plays, and for visitors who ask for less motion or save data, who get no player at all.
// With the Cookie Banner on, the frame waits for Accept (cookie-banner.js). The canvas never loads it: it shows the fallback.
import { embedVideo, escapeHtml } from './render.js';

// A t= (or start=) time: 90, 90s, 1m30s, 1h2m3s; 0 when none or unreadable.
const seconds = (v) => {
  const t = String(v || '').trim();
  if (/^\d+$/.test(t)) return +t;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m && t ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
};

// { service, src } for a YouTube or Vimeo address (watch, share, shorts or player links); null for anything else.
export function bgVideoLink(url) {
  const embed = embedVideo(url);
  if (!embed) return null;
  const u = new URL(String(url).trim());
  const start = seconds(u.searchParams.get('t') || u.searchParams.get('start') || new URLSearchParams(u.hash.slice(1)).get('t'));
  const id = embed.split('/').pop();
  if (embed.includes('youtube')) {
    return { service: 'youtube', src: `${embed}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&enablejsapi=1${start ? `&start=${start}` : ''}` };
  }
  return { service: 'vimeo', src: `${embed}?background=1&autoplay=1&muted=1&loop=1&dnt=1${start ? `#t=${start}s` : ''}` };
}

// The section's background (render.js bgMedia): the frame, waiting, and the fallback picture after it, which shows while
// it waits (site.css). gated: the Cookie Banner is on, so the frame also waits for the visitor's choice.
export function linkedBgHtml(s, gated) {
  const v = bgVideoLink(s.bgVideoLink);
  if (!v) return '';
  const fallback = s.bgFallback ? `<img class="section-background-image section-background-fallback" alt="" src="${escapeHtml(s.bgFallback)}">` : '';
  return `<iframe class="section-background-video section-background-embed" title="Background video" data-bg-src="${escapeHtml(v.src)}" data-bg-service="${v.service}" data-bg-wait${gated ? ' data-bg-cookie' : ''} allow="autoplay; encrypted-media; picture-in-picture" tabindex="-1" aria-hidden="true" loading="eager"></iframe>${fallback}`;
}

// Edit Section > Background > Video: the Video Link field under Add Video, and the line that refuses another address.
export function linkFieldHtml(s) {
  const v = String(s.bgVideoLink || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<div class="sp-label sp-video-link-label">Video Link</div><div class="sp-anchor sp-video-link"><input type="url" data-bg-link aria-label="Video Link" placeholder="YouTube or Vimeo link" value="${v}" aria-describedby="sp-video-link-msg"></div><p class="sp-anchor-msg" id="sp-video-link-msg" data-bg-link-msg role="alert"></p>`;
}

// The panel's side. ctx: section(), snap(), save(before, what) redraws and commits one undo step (none without a change).
export function wireBgVideoLink(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bg-link]');
    const s = ctx.section();
    if (!input || !s) return;
    const url = input.value.trim(), msg = input.closest('.sp-video-link')?.nextElementSibling;
    if (url && !bgVideoLink(url)) { if (msg) msg.textContent = 'Use a YouTube or Vimeo link.'; return; }
    if (msg) msg.textContent = '';
    const before = ctx.snap();
    if (url) s.bgVideoLink = url; else delete s.bgVideoLink;
    ctx.save(before, url ? 'video link set' : 'video link removed');
  });
}

// The page's side (page.html, exportPage, Preview). Runs as written: it reads nothing from this module. A frame loads
// unless the visitor asks for less motion or saves data, or the Cookie Banner still waits; it shows once the player says
// it plays. The Pause button (bg-video.js) sends fe-bg-toggle; the frame answers with play and pause events.
export function bindBgVideoLinks(doc) {
  const win = doc.defaultView;
  if (win.__bgVideoLinks) return;
  win.__bgVideoLinks = true;
  const KEY = 'fluid-editor:cookies:v1', AGE = 183 * 864e5; // cookie-banner.js keeps the choice here
  const accepted = () => { try { const c = JSON.parse(win.localStorage.getItem(KEY)); return !!c && c.choice === 'accept' && Date.now() - c.at < AGE; } catch { return false; } };
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !!win.navigator.connection?.saveData;
  const frames = new Set();
  const post = (f, yt, vimeo) => { try { f.contentWindow?.postMessage(JSON.stringify(f.dataset.bgService === 'vimeo' ? vimeo : yt), '*'); } catch {} };
  const load = (f) => {
    if (f.getAttribute('src') || !f.dataset.bgSrc) return;
    f.addEventListener('load', () => {
      post(f, { event: 'listening', id: 1, channel: 'widget' }, { method: 'addEventListener', value: 'play' });
      post(f, { event: 'command', func: 'addEventListener', args: ['onStateChange'] }, { method: 'addEventListener', value: 'timeupdate' });
    });
    f.src = f.dataset.bgSrc;
  };
  const say = (f, type) => { f.__bgPlaying = type === 'play'; f.dispatchEvent(new win.Event(type)); };
  win.addEventListener('message', (e) => {
    const f = [...frames].find((x) => x.contentWindow && x.contentWindow === e.source);
    if (!f) return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    const state = d?.info?.playerState ?? (d?.event === 'onStateChange' ? d.info : undefined);
    const playing = state === 1 || d?.event === 'play' || d?.event === 'playProgress' || d?.event === 'timeupdate';
    const paused = state === 2 || d?.event === 'pause';
    if (playing) { f.removeAttribute('data-bg-wait'); if (!f.__bgPlaying && !f.__bgHeld) say(f, 'play'); }
    else if (paused && f.__bgPlaying) say(f, 'pause');
  });
  const start = (f) => { if (!still() && (!f.hasAttribute('data-bg-cookie') || accepted())) load(f); else setTimeout(() => say(f, 'pause'), 0); };
  const upgrade = () => {
    for (const f of frames) if (!f.isConnected) frames.delete(f);
    for (const f of doc.querySelectorAll('.page-section > .section-background > iframe.section-background-embed[data-bg-src]')) {
      if (frames.has(f)) continue;
      frames.add(f);
      f.addEventListener('fe-bg-toggle', (e) => {
        f.__bgHeld = e.detail === 'pause';
        if (f.__bgHeld) { post(f, { event: 'command', func: 'pauseVideo', args: '' }, { method: 'pause' }); say(f, 'pause'); return; }
        if (!f.getAttribute('src')) { if (!f.hasAttribute('data-bg-cookie') || accepted()) load(f); return; }
        post(f, { event: 'command', func: 'playVideo', args: '' }, { method: 'play' }); say(f, 'play');
      });
      start(f);
    }
  };
  upgrade();
  doc.addEventListener('click', (e) => { if (e.target.closest?.('[data-cookie="accept"]')) setTimeout(() => { for (const f of frames) if (!still()) load(f); }, 0); });
  // A redraw of the page (page.html draws a newer Save in place) brings new sections.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const BG_VIDEO_LINK_SCRIPT = `(${bindBgVideoLinks})(document);`;
