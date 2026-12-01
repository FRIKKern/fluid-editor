// Pictures inside published Markdown, Text and Code blocks open in the page's lightbox (ours, as documentation sites
// open inline pictures; not on the oracle, 0005). A picture drawn 160 px across or more is wrapped in a
// span.fe-inline-lightbox that lightbox.js, its strip, caption, address and motion take as one of the page's
// Lightbox pictures, in page order. Left alone: a smaller picture, one inside a link, a decorative one
// (alt="" or role presentation) and an emoji image. The wrapper has a zoom-in cursor, Tab focus, the role button and
// the name 'Open image: <alt>'; Enter or Space opens it (lightbox.js). Only the page runs it (LIGHTBOX_SCRIPT): the
// editor canvas is untouched. Pictures that load or arrive later are marked as they come.
export function lightboxable(img, box, min = 160) {
  return !!img && !!box && !img.inLink && !img.decorative && !img.emoji && (box.width || 0) >= min;
}
export function inlineName(alt) {
  const a = String(alt || '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}
// One pass: wraps the pictures not marked yet that qualify now. Names lightboxable and inlineName (in the script too).
export function markInlinePictures(d) {
  for (const img of d.querySelectorAll('.sqs-block-markdown img, .sqs-block-html img, .sqs-block-code img')) {
    if (img.parentElement?.classList.contains('fe-inline-lightbox') || img.closest('button, picture, .image-lightbox')) continue;
    const role = (img.getAttribute('role') || '').toLowerCase(), src = img.getAttribute('src') || '';
    const pic = {
      alt: img.alt || '',
      inLink: !!img.closest('a[href]'),
      decorative: img.getAttribute('alt') === '' || role === 'presentation' || role === 'none',
      emoji: /\bemoji\b/i.test(img.className) || img.hasAttribute('data-emoji') || /(^|\/)(tw)?emoji/i.test(src),
    };
    if (!lightboxable(pic, img.getBoundingClientRect())) continue;
    const block = img.closest('.sqs-block'), w = d.createElement('span');
    w.className = 'fe-inline-lightbox';
    w.tabIndex = 0;
    w.setAttribute('role', 'button');
    w.setAttribute('aria-label', inlineName(pic.alt));
    w.style.cursor = 'zoom-in';
    // Its own address (lightbox-link.js): #image-<block>-img<n>, n its place among the block's pictures.
    if (block?.id) w.id = `${block.id}-img${[...block.querySelectorAll('img')].indexOf(img) + 1}`;
    img.before(w);
    w.append(img);
  }
}
export function bindInlinePictures(d) {
  const w = d.defaultView;
  if (!w || w.__feInlineLightbox) return;
  w.__feInlineLightbox = true;
  let queued = 0;
  const run = () => { if (!queued) queued = w.requestAnimationFrame(() => { queued = 0; markInlinePictures(d); }); };
  const hasImg = (n) => n.nodeType === 1 && (n.tagName === 'IMG' || !!n.querySelector?.('img'));
  d.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') run(); }, true);
  w.addEventListener('resize', run);
  const watch = () => {
    new w.MutationObserver((rs) => { if (rs.some((r) => [...r.addedNodes].some(hasImg))) run(); }).observe(d.body, { childList: true, subtree: true });
    run();
  };
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const INLINE_LIGHTBOX_SCRIPT = `(function () {
const lightboxable = ${lightboxable};
const inlineName = ${inlineName};
const markInlinePictures = ${markInlinePictures};
(${bindInlinePictures})(document);
})();`;
