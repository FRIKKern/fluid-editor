// A picture inside a published Markdown block, or a Text or Code block's HTML, opens in the page's lightbox as an
// Image block with Lightbox on does (ours, as documentation sites open inline pictures): zoom, the strip, Previous and
// Next across every lightbox picture in page order, its alt as the caption and its own address (#image-<block>-<n>).
// Each one is wrapped in a span.fe-inline-lightbox that lightbox.js and its companions take as a picture's container:
// a zoom-in cursor, Tab focus, the name 'Open image: <alt>', and Enter or Space opens it. Pictures under 160px across,
// inside a link, decorative (alt="", role presentation or none, aria-hidden) and emoji images are left alone. A picture
// not loaded yet is weighed again when it loads. The canvas is untouched: page.html, Export HTML and Export Site run it
// with LIGHTBOX_SCRIPT, and Preview runs it among its scripts (preview-scripts.js). It names nothing outside itself.
export function lightboxable(img, box) {
  return !!img && !img.inLink && !img.decorative && !img.emoji && (Number(box?.width) || 0) >= 160;
}
export function inlineName(alt) {
  const a = String(alt || '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}
export function markInlinePictures(d, ok = lightboxable, name = inlineName) {
  const SEL = '.sqs-block-markdown img, .sqs-block-html .sqs-html-content img, .sqs-block-code .sqs-code-container img';
  let n = 0;
  for (const img of d.querySelectorAll(SEL)) {
    if (img.parentElement?.classList.contains('fe-inline-lightbox') || img.closest('.fluid-image-container, .cdk-image-lightbox')) continue;
    const alt = img.getAttribute('alt'), role = (img.getAttribute('role') || '').trim().toLowerCase();
    const pic = {
      alt: alt || '',
      inLink: !!img.closest('a, button'),
      decorative: alt === '' || role === 'presentation' || role === 'none' || img.getAttribute('aria-hidden') === 'true',
      emoji: /\bemoji\b/i.test(img.className) || (!!alt && [...alt.trim()].length <= 4 && /^\p{Extended_Pictographic}/u.test(alt.trim())),
    };
    if (!ok(pic, img.getBoundingClientRect())) continue;
    const block = img.closest('.sqs-block[id^="block-"]'), all = block ? [...block.querySelectorAll('img')] : [];
    const w = d.createElement('span');
    w.className = 'fe-inline-lightbox';
    if (block) w.id = 'image-' + block.id.slice(6) + '-' + (all.indexOf(img) + 1);
    w.setAttribute('role', 'button');
    w.tabIndex = 0;
    w.setAttribute('aria-label', name(alt));
    w.style.cursor = 'zoom-in';
    img.before(w);
    w.append(img);
    n++;
  }
  return n;
}
// Marks the pictures there now, each one that loads later, and those drawn later (a Read more, Preview's next visit).
export function bindInlineLightbox(d, mark) {
  let queued = false;
  const go = () => { if (queued) return; queued = true; d.defaultView.requestAnimationFrame(() => { queued = false; mark(d); }); };
  d.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') go(); }, true);
  const watch = () => { mark(d); new (d.defaultView.MutationObserver)(go).observe(d.body, { childList: true, subtree: true }); };
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const INLINE_LIGHTBOX_SCRIPT = `(${bindInlineLightbox})(document, (d) => (${markInlinePictures})(d, ${lightboxable}, ${inlineName}));`;
