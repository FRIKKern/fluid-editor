import { FORM_TEXTAREA_SCRIPT } from './form-textarea.js';
import { FORM_COPY_SCRIPT } from './form-copy.js';
import { SEND_ANOTHER_SCRIPT } from './form-again.js';

// A form shown as a popup (Lightbox on) opens from any link on the page whose address ends in #form-<block id>
// (a nav item, a button, a text link), as its own Open Form button does: the link presses that button, so the
// focus goes to the popup's first field, and the address is not left on the #. Closing it gives the focus back
// to the link. Ours, inferred: not read on the oracle (decision 0005).
// While a popup is open (from a link or its button) on a page of its own, not in Preview's frame, it holds one
// history entry with the address unchanged, so Back closes it and keeps the visitor on the page; closing it with
// its X, its shade or Escape goes back over that entry, as the image lightbox does (lightbox.js).
// The published page (page.html, exportPage) runs it as FORM_POPUP_LINK_SCRIPT, so it names nothing outside itself.
// The Text Area's growing, its count and Cmd/Ctrl+Enter to send (form-textarea.js), and the sent form's
// 'Keep a copy' line (form-copy.js) and its 'Send another response' (form-again.js, after it) ride along.
export function bindFormPopupLink(d) {
  const w = d.defaultView;
  if (w.__formPopupLink) return;
  w.__formPopupLink = true;
  let pushed = null, going = 0;
  const here = () => w.location.href.split('#')[0];
  // The block's own Open Form button; with a form on Lightbox in one view only, the one this view shows.
  const handleOf = (id) => [...(d.getElementById('block-' + id)?.querySelectorAll('.lightbox-handle') || [])].find((h) => h.getClientRects().length);
  const watch = (n) => {
    if (n.feHistory) return;
    n.feHistory = true;
    new w.MutationObserver(() => {
      if (pushed !== n || n.classList.contains('is-open')) return;
      pushed = null; going++; w.history.back();
    }).observe(n, { attributes: true, attributeFilter: ['class'] });
  };
  // The button's own onclick has run by the time the press reaches the document: it made the popup, or not.
  d.addEventListener('click', (e) => {
    const h = e.target.closest?.('.lightbox-handle');
    if (h) {
      const n = h.feLb;
      if (!n || !n.classList.contains('is-open') || pushed === n || w.frameElement) return;
      watch(n);
      w.history.pushState({ feFormPopup: true }, '');
      pushed = n;
      return;
    }
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const m = /^#form-(.+)$/.exec(a.hash || '');
    if (!m || a.href.split('#')[0] !== here()) return;
    let id = m[1];
    try { id = decodeURIComponent(id); } catch { /* the hash as written */ }
    const btn = handleOf(id);
    if (!btn) return;
    e.preventDefault();
    btn.click();
    if (btn.feLb?.classList.contains('is-open')) btn.feLb.h = a;
  });
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  w.addEventListener('popstate', () => {
    if (going) { going--; return; }
    const n = pushed;
    if (!n || !n.classList.contains('is-open')) return;
    pushed = null;
    n.querySelector('.form-lightbox-close')?.click();
  });
}
export const FORM_POPUP_LINK_SCRIPT = `(${bindFormPopupLink})(document);${FORM_TEXTAREA_SCRIPT}${FORM_COPY_SCRIPT}${SEND_ANOTHER_SCRIPT}`;
