// The image Lightbox (IMAGEDESIGN.json): a press on the picture opens it over a black 0.95 page;
// the close button or a press beside the picture ends it. Preview passes its guard; the published
// page and Export HTML run it as LIGHTBOX_SCRIPT, so it names nothing outside itself.
// It is a modal dialog: the Close button takes the focus, Escape ends it, and the focus goes back
// to the picture that opened it. Tab reaches the picture and Enter or Space opens it too. While it is
// open, Tab and Shift+Tab stay on Close; the dialog is named by the picture's alt, else 'Image'.
// While it is open the page under it does not scroll: the root takes overflow hidden and the
// scrollbar's width as padding; the last popup to close puts back the old styles and scroll. The
// form popup (form-fields.js) takes the same lock through the root's feScroll and feUnlock.
export function bindLightbox(d, live = () => true) {
  let from = null;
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
      w.scrollTo(k.x, k.y);
    };
  };
  const close = (box) => {
    box.remove();
    d.documentElement.feUnlock?.();
    if (from?.isConnected) { if (!from.hasAttribute('tabindex')) from.tabIndex = -1; from.focus(); }
    from = null;
  };
  const open = (el) => {
    const img = el?.querySelector('img');
    if (!img) return false;
    const big = d.createElement('div');
    big.className = 'cdk-image-lightbox';
    big.setAttribute('role', 'dialog'); big.setAttribute('aria-modal', 'true');
    big.innerHTML = '<div class="sqs-lightbox-overlay"></div><div class="cdk-image-lightbox-padder"><img alt=""></div><button type="button" class="sqs-lightbox-close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    const pic = big.querySelector('img');
    pic.src = img.src; pic.alt = img.alt;
    big.setAttribute('aria-label', img.alt.trim() || 'Image');
    pic.style.setProperty('--lightbox-aspect', img.naturalWidth / img.naturalHeight || 1);
    d.body.append(big);
    lock();
    from = el;
    big.querySelector('.sqs-lightbox-close').focus();
    return true;
  };
  // The picture is a button (render.js): Enter or Space on it opens the lightbox as a press does.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (box && e.key === 'Escape') { e.preventDefault(); close(box); return; }
    if (box && e.key === 'Tab') { e.preventDefault(); box.querySelector('.sqs-lightbox-close').focus(); return; }
    if (box || (e.key !== 'Enter' && e.key !== ' ') || !live()) return;
    const el = e.target.closest?.('.image-lightbox .fluid-image-container');
    if (el === e.target && open(el)) e.preventDefault();
  });
  d.addEventListener('click', (e) => {
    if (!live()) return;
    const box = d.querySelector('.cdk-image-lightbox');
    if (box) { if (!e.target.closest('.cdk-image-lightbox-padder img')) close(box); return; }
    open(e.target.closest('.image-lightbox .fluid-image-container'));
  });
}
export const LIGHTBOX_SCRIPT = `(${bindLightbox})(document);`;
