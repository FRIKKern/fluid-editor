// The Cookie Banner dialog's Preview (ours): the banner as typed, not yet saved, shown at once over the canvas (the site
// frame, so in the site's button styles and at the width of the view shown) as a first-time visitor sees it. Each Embed
// block's player on the canvas wears the placeholder a waiting player gets on the published page, and a section's linked
// background video shows its still with a note (cookie-preview-bg.js). Accept, Decline, Close
// or Escape end it ('Preview: no choice kept') and back() brings the dialog again. bindCookieBanner never runs here, so the
// visitor choice store is not touched; nothing is kept, no undo step.
import { cookieBannerHtml } from './cookie-banner.js';
import { KINDS, kindOf } from './cookie-choices.js';
import { gatedBackgrounds, canvasSections, holdBackgrounds } from './cookie-preview-bg.js';

export const PREVIEW_NO_CHOICE = 'Preview: no choice kept';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `.fe-cookie-banner[data-preview]{z-index:9001}.fe-cookie-banner[data-preview] .fe-cookie-buttons{flex-wrap:wrap;align-items:center}
.fe-cookie-buttons>.sqs-block-button-element{width:auto;height:auto;min-height:44px}.fe-cookie-preview-close{padding:4px 8px;border:0;background:none;color:inherit;font:20px/1 sans-serif;cursor:pointer}
.fe-cookie-banner[data-view=mobile].fe-cookie-popup{left:12px;right:12px;bottom:12px;max-width:none}.fe-cookie-banner[data-view=mobile]{padding:14px 16px}
.fe-cookie-preview-note{flex:1 0 100%;margin:0;font-size:12px;opacity:.7}`;

// The banner shown, marked as a preview: no footer link, no Manage panel, its buttons in the site's button styles.
// draft: the dialog's fields; view: 'desktop' or 'mobile'.
export function cookiePreviewHtml(draft, view = 'desktop') {
  const v = view === 'mobile' ? 'mobile' : 'desktop';
  return cookieBannerHtml({ cookieBanner: { ...draft, on: true, manage: false } })
    .replace('.fe-cookie-banner button,.fe-cookie-wait button{', '.fe-cookie-wait button{') // the site's buttons, not the banner's own
    .replace('.fe-cookie-banner [data-cookie=accept]{background:#111;color:#fff}', '')
    .replace('<div class="fe-cookie-ui">', '<div class="fe-cookie-ui" data-preview-root>')
    .replace(`</style><div class="fe-cookie-banner `, `${CSS}</style><div data-preview data-view="${v}" class="fe-cookie-banner `)
    .replace('aria-label="Cookie banner" hidden>', 'aria-label="Cookie banner preview">')
    .replace('data-cookie="decline">', 'data-cookie="decline" class="sqs-block-button-element sqs-button-element--secondary">')
    .replace('data-cookie="accept">', 'data-cookie="accept" class="sqs-block-button-element sqs-button-element--primary">')
    .replace(/<\/div><\/div><p class="fe-cookie-foot">[\s\S]*$/, `<button type="button" class="fe-cookie-preview-close" aria-label="Close">×</button></div><p class="fe-cookie-preview-note" role="status" hidden></p></div></div>`);
}

// The published page's placeholder over a waiting player, for the canvas: its words, and its buttons, which do nothing here.
export function waitHtml(src) {
  const kind = KINDS.find((k) => k.id === kindOf(src)) || KINDS[KINDS.length - 1];
  return `<div class="fe-cookie-wait" data-preview-wait><p>${esc(kind.id === 'other' ? 'Embedded content' : kind.name.replace(/s$/, ''))} loads when you allow ${esc(kind.name)}.</p><div><button type="button" tabindex="-1">Load anyway</button><button type="button" tabindex="-1">Allow all ${esc(kind.name.toLowerCase())}</button></div></div>`;
}

// host: the canvas's body. back(): called once the preview ends.
export function showCookiePreview(host, draft, back) {
  const d = host.ownerDocument, view = globalThis.document?.getElementById('stage')?.classList.contains('is-mobile') ? 'mobile' : 'desktop';
  d.querySelector('[data-preview-root]')?.remove();
  host.insertAdjacentHTML('beforeend', cookiePreviewHtml(draft, view));
  const root = host.lastElementChild, banner = root.querySelector('.fe-cookie-banner'), note = root.querySelector('.fe-cookie-preview-note');
  const docs = [...new Set([d, globalThis.document].filter(Boolean))], placed = [];
  for (const f of d.querySelectorAll('.sqs-block-embed iframe')) {
    const p = f.parentNode, was = p.style.position;
    if (d.defaultView?.getComputedStyle(p).position === 'static') p.style.position = 'relative';
    f.insertAdjacentHTML('afterend', waitHtml(f.getAttribute('src') || f.dataset.src));
    placed.push([f.nextElementSibling, p, was]);
  }
  const unhold = holdBackgrounds(d, gatedBackgrounds(canvasSections(d))); // a linked background video shows its still and a note (cookie-preview-bg.js)
  const stop = (el) => { for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keyup', 'input']) el.addEventListener(t, (e) => e.stopPropagation()); }; // the canvas's own handlers stay out
  stop(root); for (const [w] of placed) stop(w);
  const end = () => {
    if (!root.isConnected) return;
    root.remove();
    for (const [w, p, was] of placed) { w.remove(); p.style.position = was; }
    unhold();
    for (const x of docs) x.removeEventListener('keydown', esc, true);
    back?.();
  };
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  for (const x of docs) x.addEventListener('keydown', esc, true);
  // Accept or Decline: the note says nothing was kept, then the preview ends.
  const choose = () => { note.textContent = PREVIEW_NO_CHOICE; note.hidden = false; for (const b of banner.querySelectorAll('button')) b.disabled = true; setTimeout(end, 900); };
  banner.querySelector('[data-cookie="accept"]').addEventListener('click', choose);
  banner.querySelector('[data-cookie="decline"]').addEventListener('click', choose);
  banner.querySelector('.fe-cookie-preview-close').addEventListener('click', end);
  for (const a of root.querySelectorAll('a[href]')) a.addEventListener('click', (e) => e.preventDefault()); // a preview goes nowhere
  banner.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const all = [...banner.querySelectorAll('button, a[href]')].filter((x) => !x.disabled && x.getClientRects().length), i = all.indexOf(d.activeElement);
    e.preventDefault();
    all[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  });
  d.defaultView?.focus?.();
  banner.querySelector('[data-cookie="accept"]').focus();
  return end;
}
