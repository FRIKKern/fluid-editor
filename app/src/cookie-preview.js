// The Cookie Banner dialog's Preview (ours): the banner as typed, not yet saved, drawn at once over the canvas (the site
// frame, so at the width of the view shown) as a first-time visitor sees it, and each Embed block's player on the canvas
// covered by the placeholder a waiting player gets on the published page. Accept or Decline only end it ('Preview: no
// choice kept'), as do Close and Escape; back(note) brings the dialog again. bindCookieBanner never runs here: the visitor
// choice store is not touched, nothing is kept, no undo step.
import { cookieBannerHtml } from './cookie-banner.js';

export const PREVIEW_NO_CHOICE = 'Preview: no choice kept';
const NAMES = [[/youtube/, 'YouTube video'], [/vimeo/, 'Vimeo video'], [/spotify/, 'Spotify player'], [/soundcloud/, 'SoundCloud player'], [/google\.|maps\./, 'Google Map'], [/loom/, 'Loom video'], [/codepen/, 'CodePen']];
const nameOf = (src) => { const n = NAMES.find(([re]) => re.test(src)); if (n) return n[1]; try { return `Content from ${new URL(src).hostname}`; } catch { return 'Embedded content'; } };

// The banner shown, marked as a preview, with a Close button and no Cookie settings link. view: 'desktop' or 'mobile'.
export function cookiePreviewHtml(draft, view = 'desktop') {
  return cookieBannerHtml({ cookieBanner: { ...draft, on: true } })
    .replace('<div class="fe-cookie-ui">', `<div class="fe-cookie-ui" data-preview data-view="${view === 'mobile' ? 'mobile' : 'desktop'}">`)
    .replace(/ role="region" aria-label="Cookie banner" hidden>/, ' role="dialog" aria-label="Cookie banner preview">')
    .replace(/<p class="fe-cookie-foot">[\s\S]*?<\/p>/, '')
    .replace(/<\/div><\/div><\/div>$/, '<button type="button" data-cookie="close" aria-label="Close preview">Close</button></div></div></div>');
}

// host: the canvas's body. back(note): called once the preview ends; note is PREVIEW_NO_CHOICE after Accept or Decline.
export function showCookiePreview(host, draft, back) {
  const d = host.ownerDocument, view = globalThis.document?.getElementById('stage')?.classList.contains('is-mobile') ? 'mobile' : 'desktop';
  d.querySelector('.fe-cookie-ui[data-preview]')?.remove();
  host.insertAdjacentHTML('beforeend', cookiePreviewHtml(draft, view));
  const root = host.lastElementChild, banner = root.querySelector('.fe-cookie-banner'), docs = [...new Set([d, globalThis.document].filter(Boolean))], waits = [];
  for (const f of d.querySelectorAll('.sqs-block-embed iframe, .sqs-block-video iframe')) { // as each waits on the published page
    const p = f.parentNode, was = p.style.position;
    if (d.defaultView.getComputedStyle(p).position === 'static') p.style.position = 'relative';
    const w = d.createElement('div'); w.className = 'fe-cookie-wait'; w.dataset.preview = ''; w.innerHTML = '<p></p><button type="button" disabled>Load anyway</button>';
    w.firstChild.textContent = `${nameOf(f.getAttribute('src') || '')}: waits for your cookie choice.`;
    f.after(w); waits.push([w, p, was]);
  }
  const end = (note) => {
    if (!root.isConnected) return;
    root.remove();
    for (const [w, p, was] of waits) { w.remove(); p.style.position = was; }
    for (const x of docs) x.removeEventListener('keydown', esc, true);
    back?.(note);
  };
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  for (const x of docs) x.addEventListener('keydown', esc, true);
  for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keyup', 'input']) root.addEventListener(t, (e) => e.stopPropagation()); // the canvas's own handlers stay out
  banner.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cookie]'), a = e.target.closest('a[href]');
    if (a) e.preventDefault(); // a preview goes nowhere
    if (b) end(b.dataset.cookie === 'close' ? undefined : PREVIEW_NO_CHOICE);
  });
  banner.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const all = [...banner.querySelectorAll('button, a[href]')], i = all.indexOf(d.activeElement);
    e.preventDefault();
    all[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  });
  d.defaultView?.focus?.();
  banner.querySelector('[data-cookie="decline"]').focus();
  return end;
}
