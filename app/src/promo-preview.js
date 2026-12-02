// The Promotional Pop-up dialog's Preview (ours): the pop-up as typed, not yet saved, drawn at once over the canvas (the
// site frame, so in the site's styles and at the width of the view shown) without waiting for its trigger. Close, Escape or
// a press on the shade end it and back() brings the dialog again. Its sign-up sends nothing; its 'Show again after' and
// Pages are ignored and the 'seen' store is not touched (bindPromoPopup never runs here). Nothing is kept, no undo step.
import { promoPopupHtml } from './promo-popup.js';

export const PREVIEW_SENT = 'Preview: nothing was sent';

// The draft as a model whose pop-up is on, shows at once and on every page.
export function previewModel(draft) {
  const { delay, ...p } = draft || {};
  return { promoPopup: { ...p, on: true, trigger: { seconds: 0 }, days: 0, pages: 'all' } };
}

// The pop-up shown, marked as a preview; its form posts nowhere and its scripts are gone. view: 'desktop' or 'mobile'.
export function previewHtml(draft, view = 'desktop') {
  return promoPopupHtml(previewModel(draft))
    .replace(/<div class="fe-promo /, `<div data-preview data-view="${view === 'mobile' ? 'mobile' : 'desktop'}" class="fe-promo `)
    .replace(' hidden data-after=', ' data-after=')
    .replace(/<script>[\s\S]*?<\/script>/g, '')
    .replace(/<form class="newsletter-form"(?:[^>"]|"[^"]*")*>/, '<form class="newsletter-form" data-preview-form>')
    .replace(/(id|aria-labelledby)="fe-promo-title"/g, '$1="fe-promo-preview-title"') // the canvas may hold the pop-up itself
    .replace(/<\/div><\/div>$/, `<p class="fe-promo-sent" role="status" hidden></p></div></div>`);
}

// host: the canvas's body. back(): called once the preview ends.
export function showPreview(host, draft, back) {
  const d = host.ownerDocument, w = d.defaultView, view = globalThis.document?.getElementById('stage')?.classList.contains('is-mobile') ? 'mobile' : 'desktop';
  d.querySelector('[data-preview].fe-promo')?.remove();
  host.insertAdjacentHTML('beforeend', previewHtml(draft, view));
  const root = host.lastElementChild, box = root.querySelector('.fe-promo-box'), docs = [...new Set([d, globalThis.document].filter(Boolean))];
  const end = () => {
    if (!root.isConnected) return;
    root.remove();
    for (const x of docs) x.removeEventListener('keydown', esc, true);
    back?.();
  };
  const esc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  for (const x of docs) x.addEventListener('keydown', esc, true);
  for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'keydown', 'keyup', 'input']) root.addEventListener(t, (e) => e.stopPropagation()); // the canvas's own handlers stay out
  root.querySelector('.fe-promo-close').addEventListener('click', end);
  root.querySelector('.fe-promo-shade')?.addEventListener('click', end);
  root.querySelector('[data-preview-form]')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = root.querySelector('.fe-promo-sent');
    note.textContent = PREVIEW_SENT; note.hidden = false;
  });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const all = [...box.querySelectorAll('button, a[href], input')].filter((x) => x.getClientRects().length), i = all.indexOf(d.activeElement);
    e.preventDefault();
    all[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
  });
  for (const a of root.querySelectorAll('a[href]')) a.addEventListener('click', (e) => e.preventDefault()); // a preview goes nowhere
  w?.focus?.();
  root.querySelector('.fe-promo-close').focus();
  return end;
}
