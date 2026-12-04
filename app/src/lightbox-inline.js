// Pictures inside a published Markdown block, or a Text or Code block's HTML, open in the image Lightbox (ours, as
// documentation sites open inline pictures; 0005). Each one that qualifies is wrapped in the shape an Image block with
// Lightbox on draws, '.image-lightbox .fluid-image-container', so lightbox.js and its riders (zoom, the strip, Previous
// and Next in page order, the caption from its alt, its own address #image-pic-<n>, the morph) take it as one of theirs.
// Left alone: under 160 px across, inside a link, decorative (alt="", role presentation or none, aria-hidden) and emoji.
// The wrapper is a button named 'Open image: <alt>' with Tab focus and a zoom-in cursor; Enter or Space opens it (lightbox.js).
// A picture still loading is weighed once it has loaded; content drawn later is weighed as it comes (a MutationObserver).
// The canvas is untouched: page.html, Export HTML and Export Site run it inside LIGHTBOX_SCRIPT, Preview through
// preview-scripts.js; it names nothing outside itself and its two helpers.
export function lightboxable(img, box) {
  return !!img && !img.inLink && !img.decorative && !img.emoji && (Number(box?.width) || 0) >= 160;
}
export function inlineName(alt) {
  const a = String(alt || '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}
export function markInlinePictures(doc) {
  const PICS = '.sqs-block-markdown img, .sqs-block-html .sqs-html-content img, .sqs-block-code .sqs-code-container img';
  const facts = (img) => {
    const role = (img.getAttribute('role') || '').toLowerCase(), src = img.getAttribute('src') || '';
    return {
      alt: img.alt,
      inLink: !!img.closest('a[href], button'),
      decorative: (img.hasAttribute('alt') && !img.alt.trim()) || role === 'presentation' || role === 'none' || img.getAttribute('aria-hidden') === 'true',
      emoji: /\bemoji\b/i.test(img.className) || /emoji/i.test(src),
    };
  };
  const wrap = (img, n) => {
    const outer = doc.createElement('span'), box = doc.createElement('span');
    outer.className = 'image-lightbox fe-inline-lightbox';
    if (!doc.getElementById('block-pic-' + n)) outer.id = 'block-pic-' + n;
    box.className = 'fluid-image-container fe-inline-pic';
    box.setAttribute('role', 'button');
    box.tabIndex = 0;
    box.setAttribute('aria-label', inlineName(img.alt));
    box.style.cursor = img.style.cursor = 'zoom-in';
    img.replaceWith(outer);
    outer.append(box);
    box.append(img);
  };
  const mark = () => {
    [...doc.querySelectorAll(PICS)].forEach((img, i) => {
      if (img.closest('.fe-inline-pic')) return;
      if (!img.complete || !img.naturalWidth) {
        if (!img.feInlineWait) { img.feInlineWait = true; img.addEventListener('load', () => { img.feInlineWait = false; mark(); }, { once: true }); }
        return;
      }
      if (lightboxable(facts(img), { width: img.getBoundingClientRect().width || img.naturalWidth })) wrap(img, i + 1);
    });
  };
  const watch = () => { mark(); new (doc.defaultView.MutationObserver)(mark).observe(doc.body, { childList: true, subtree: true }); };
  if (doc.body) watch(); else doc.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const INLINE_LIGHTBOX_SCRIPT = `{ const lightboxable = ${lightboxable}, inlineName = ${inlineName};\n(${markInlinePictures})(document); }`;
