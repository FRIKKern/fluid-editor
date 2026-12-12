// The image Lightbox (IMAGEDESIGN.json): a press on the picture opens it over a black 0.95 page
// (white with Light Overlay, or the section theme's Lightbox rows);
// the close button or a press beside the picture ends it. Preview passes its guard; the published
// page and Export HTML run it as LIGHTBOX_SCRIPT, so it names nothing outside itself.
// It is a modal dialog: the Close button takes the focus, Escape ends it, and the focus goes back
// to the picture that opened it. Tab reaches the picture and Enter or Space opens it too. While it is
// open, Tab and Shift+Tab stay on its buttons, in the order they are drawn; the dialog is named by the picture's alt, else 'Image'.
// With more than one Lightbox picture drawn on the page, Previous and Next sit beside Close, and the arrow
// keys do the same: they show the page's other Lightbox pictures in page order, wrapping round, and
// closing gives the focus to the picture last shown; Home and End show the first and the last. A counter under Close
// reads the place, '2 of 5', as a polite live region, so a screen reader hears each step. On a touch screen a swipe of 50px
// or more, mostly sideways, steps too: left shows the next, right the previous; it is not a press
// beside the picture, so it does not close the lightbox.
// While it is open the page under it does not scroll: the root takes overflow hidden and the
// scrollbar's width as padding; the last popup to close puts back the old styles and scroll. The
// form popup (form-fields.js) takes the same lock through the root's feScroll and feUnlock.
// Opening it on a page of its own (not in Preview's frame) adds one history entry with the address
// unchanged, so Back closes it and keeps the visitor on the page; closing it any other way goes back
// over that entry, so a later Back leaves the page as before. A new address on top of that entry (a link to
// #image-<block>, lightbox-link.js) is not Back: it leaves the lightbox open, and only going back past its entry
// closes it (read by the Navigation API's entry index where there is one).
// A Zoom button sits left of Close; the zoom itself is lightbox-zoom.js. While the picture is zoomed (the
// box's feZoomed()) the arrow keys and a swipe pan it there instead of stepping, and a step fits it again.
import { LIGHTBOX_ZOOM_SCRIPT } from './lightbox-zoom.js';
import { IMAGE_MAGNIFY_SCRIPT } from './image-magnify.js'; // an Image's Zoom Lens rides along
import { IMAGE_HOTSPOTS_SCRIPT } from './image-hotspots.js'; // and its hotspots
import { IMAGE_COMPARE_SCRIPT } from './image-compare.js'; // and its Compare slider
import { LIGHTBOX_MORPH_SCRIPT } from './lightbox-morph.js'; // it grows out of the picture and shrinks back
import { VIDEO_LINK_SCRIPT } from './video-link.js'; // a link to a YouTube or Vimeo video plays it over the page
import { INLINE_LIGHTBOX_SCRIPT } from './lightbox-inline.js'; // pictures in Markdown, Text and Code blocks join in
import { PDF_VIEW_SCRIPT } from './pdf-view.js'; // a link to a PDF opens it in a reader dialog over the page
export function bindLightbox(d, live = () => true) {
  let from = null, pushed = false, going = 0, touch = null, swiped = 0, at = null;
  const w0 = d.defaultView;
  const index = () => w0?.navigation?.currentEntry?.index ?? null;
  const lock = () => {
    const r = d.documentElement, w = d.defaultView;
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
  const close = (box, popped) => {
    box.remove();
    if (pushed) { pushed = false; if (!popped) { going++; const i = index(); w0.history.go(i != null && at != null && i > at ? at - 1 - i : -1); } }
    d.documentElement.feUnlock?.();
    if (from?.isConnected) { if (!from.hasAttribute('tabindex')) from.tabIndex = -1; from.focus(); }
    from = null;
  };
  // Only pictures drawn now: a block hidden in this layout (Hide on mobile, a closed accordion item) is in the markup
  // with no boxes, so the steps and the count skip it; read on each step, so a rotation is followed.
  const all = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.querySelector('img') && c.getClientRects().length > 0);
  const show = (big, el) => {
    const img = el.querySelector('img'), pic = big.querySelector('.cdk-image-lightbox-padder img');
    big.feFit?.();
    // Light Overlay (the block's data-lightbox-theme) shows it on white; the section theme's Lightbox rows
    // (overlay-colors.js) reach it as the picture's --lightbox-bg and --lightbox-icon, since it sits outside the section.
    big.dataset.lightboxTheme = el.closest('[data-lightbox-theme]')?.dataset.lightboxTheme || 'dark';
    const cs = d.defaultView?.getComputedStyle(el);
    for (const v of ['--lightbox-bg', '--lightbox-icon']) { const x = cs?.getPropertyValue(v).trim(); if (x) big.style.setProperty(v, x); else big.style.removeProperty(v); }
    pic.src = img.src; pic.alt = img.alt;
    big.setAttribute('aria-label', img.alt.trim() || 'Image');
    pic.style.setProperty('--lightbox-aspect', img.naturalWidth / img.naturalHeight || 1);
    const n = big.querySelector('.cdk-lightbox-count'), list = n && all();
    if (n) n.textContent = `${list.indexOf(el) + 1} of ${list.length}`;
    from = el;
  };
  const step = (big, by) => {
    const list = all();
    if (list.length < 2) return;
    show(big, list[(list.indexOf(from) + by + list.length) % list.length]);
  };
  const ends = (big, last) => {
    const list = all();
    if (list.length > 1) show(big, list[last ? list.length - 1 : 0]);
  };
  const nav = (dir, label, path) => `<button type="button" class="cdk-lightbox-nav cdk-lightbox-${dir}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
  const open = (el) => {
    if (!el?.querySelector('img')) return false;
    const big = d.createElement('div');
    big.className = 'cdk-image-lightbox';
    big.setAttribute('role', 'dialog'); big.setAttribute('aria-modal', 'true');
    big.innerHTML = '<div class="sqs-lightbox-overlay"></div><div class="cdk-image-lightbox-padder"><img alt=""></div>'
      + (all().length > 1 ? nav('prev', 'Previous', 'M15 5l-7 7 7 7') + nav('next', 'Next', 'M9 5l7 7-7 7') + '<div class="cdk-lightbox-count" aria-live="polite"></div>' : '')
      + '<button type="button" class="cdk-lightbox-zoom" aria-label="Zoom in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 15l6 6M7 10h6"/><path class="cdk-zoom-plus" d="M10 7v6"/><circle cx="10" cy="10" r="6"/></svg></button>'
      + '<button type="button" class="sqs-lightbox-close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    show(big, el);
    d.body.append(big);
    lock();
    if (w0 && !w0.frameElement) { w0.history.pushState({ feLightbox: true }, ''); pushed = true; at = index(); }
    big.querySelector('.sqs-lightbox-close').focus();
    return true;
  };
  // The picture is a button (render.js): Enter or Space on it opens the lightbox as a press does.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (box && e.key === 'Escape') { e.preventDefault(); close(box); return; }
    // Alt, Ctrl and Cmd with an arrow stay the browser's (Alt+Left is Back); Home and End show the first and last picture.
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    if (box && plain && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !box.feZoomed?.()) { e.preventDefault(); step(box, e.key === 'ArrowRight' ? 1 : -1); return; }
    if (box && plain && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); ends(box, e.key === 'End'); return; }
    if (box && e.key === 'Tab') {
      e.preventDefault();
      // In the order they are drawn: top to bottom, a row left to right (at 320 Previous and Next sit half-way down,
      // site.css), the hidden ones left out.
      const at = (b) => b.getBoundingClientRect?.() || { top: 0, left: 0 };
      const bs = [...box.querySelectorAll('button')].filter((b) => !b.getClientRects || b.getClientRects().length)
        .map((b) => [b, at(b)]).sort(([, p], [, q]) => (Math.abs(p.top - q.top) < 12 ? p.left - q.left : p.top - q.top)).map(([b]) => b);
      const i = bs.indexOf(d.activeElement);
      (i < 0 ? box.querySelector('.sqs-lightbox-close') : bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]).focus();
      return;
    }
    if (box || (e.key !== 'Enter' && e.key !== ' ') || !live()) return;
    const el = e.target.closest?.('.image-lightbox .fluid-image-container');
    if (el === e.target && open(el)) e.preventDefault();
  });
  d.addEventListener('click', (e) => {
    if (!live()) return;
    const box = d.querySelector('.cdk-image-lightbox');
    const go = box && e.target.closest('.cdk-lightbox-nav');
    if (go) { step(box, go.classList.contains('cdk-lightbox-next') ? 1 : -1); return; }
    if (box && Date.now() - swiped < 500) { swiped = 0; return; }
    if (box) { if (!e.target.closest('.cdk-image-lightbox-padder img')) close(box); return; }
    open(e.target.closest('.image-lightbox .fluid-image-container'));
  });
  d.addEventListener('pointerdown', (e) => {
    touch = null; swiped = 0;
    if (e.pointerType !== 'touch' || !live() || !e.target.closest?.('.cdk-image-lightbox') || e.target.closest('button')) return;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  d.addEventListener('pointercancel', () => { touch = null; });
  d.addEventListener('pointerup', (e) => {
    const t = touch, box = d.querySelector('.cdk-image-lightbox');
    touch = null;
    if (!t || !box || e.pointerId !== t.id || box.feZoomed?.()) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return;
    swiped = Date.now();
    step(box, dx < 0 ? 1 : -1);
  });
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  w0?.addEventListener('popstate', () => {
    if (going) { going--; return; }
    const box = d.querySelector('.cdk-image-lightbox');
    const i = index();
    if (box && pushed && !(i != null && at != null && i >= at)) close(box, true);
  });
}
export const LIGHTBOX_SCRIPT = `(${bindLightbox})(document);\n${LIGHTBOX_ZOOM_SCRIPT}\n${IMAGE_MAGNIFY_SCRIPT}\n${IMAGE_HOTSPOTS_SCRIPT}\n${IMAGE_COMPARE_SCRIPT}\n${LIGHTBOX_MORPH_SCRIPT}\n${VIDEO_LINK_SCRIPT}\n${INLINE_LIGHTBOX_SCRIPT}\n${PDF_VIEW_SCRIPT}`;
