// Pictures inside a published Markdown block, or a Text or Code block's HTML, open in the page's lightbox as an Image
// block with Lightbox on does (ours, as documentation sites open inline pictures; not read on the oracle). Each one
// that qualifies is wrapped in a span.fe-inline-pic, which lightbox.js, the strip (lightbox-gallery.js), the morph and
// the picture's own address (lightbox-link.js) take as they take an Image's .fluid-image-container: zoom, Previous
// and Next across every lightbox picture in page order, the alt as the caption, #image-inline-<n> as its address.
// Left alone: pictures under 160 px across, inside a link, decorative (alt="", role=presentation or none,
// aria-hidden) and emoji. The wrapper is a button: a zoom-in cursor, Tab focus, 'Open image: <alt>', Enter or Space.
// The canvas is untouched: page.html and the exports run INLINE_LIGHTBOX_SCRIPT inside LIGHTBOX_SCRIPT, Preview runs
// it through preview-scripts.js (its observer sleeps while editing, and leaving Preview draws the canvas again).
// It names nothing outside itself.
export const INLINE_MIN_WIDTH = 160;
export const inlineName = (alt) => ((alt || '').trim() ? `Open image: ${alt.trim()}` : 'Open image');
// img: { alt, inLink, decorative, emoji }; box: { width } as drawn (or the file's own width before it is drawn).
export const lightboxable = (img, box) => !!img && !img.inLink && !img.decorative && !img.emoji && img.alt !== '' && (box?.width || 0) >= INLINE_MIN_WIDTH;

export function markInlinePictures(d) {
  const MIN = 160, SPOTS = '.sqs-block-markdown img, .sqs-block-html .sqs-html-content img, .sqs-block-code .sqs-code-container img';
  const ok = (img, box) => !!img && !img.inLink && !img.decorative && !img.emoji && img.alt !== '' && (box?.width || 0) >= MIN;
  const name = (alt) => ((alt || '').trim() ? `Open image: ${alt.trim()}` : 'Open image');
  const read = (img) => {
    const role = (img.getAttribute('role') || '').toLowerCase();
    return {
      alt: img.getAttribute('alt'),
      inLink: !!img.closest('a, button'),
      decorative: img.getAttribute('alt') === '' || role === 'presentation' || role === 'none' || img.getAttribute('aria-hidden') === 'true',
      emoji: /emoji|smiley/i.test(img.className || '') || /emoji/i.test(img.getAttribute('src') || ''),
    };
  };
  const mark = () => {
    if (!d.body) return;
    [...d.querySelectorAll(SPOTS)].forEach((img, i) => {
      if (img.closest('.fe-inline-pic, .fluid-image-container')) return;
      const box = { width: img.getBoundingClientRect().width || img.naturalWidth };
      if (!ok(read(img), box)) return;
      const s = d.createElement('span');
      s.className = 'fe-inline-pic';
      if (!d.getElementById('block-inline-' + (i + 1))) s.id = 'block-inline-' + (i + 1);
      s.setAttribute('role', 'button'); s.tabIndex = 0;
      s.setAttribute('aria-label', name(img.getAttribute('alt')));
      s.style.cssText = `display:${d.defaultView?.getComputedStyle(img).display === 'block' ? 'block' : 'inline-block'};max-width:100%;cursor:zoom-in`;
      img.replaceWith(s);
      s.append(img);
    });
  };
  mark();
  // A picture that loads late is measured then; content drawn later (and Preview's next entry) is read again.
  d.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') mark(); }, true);
  if (d.body) new (d.defaultView.MutationObserver)(() => mark()).observe(d.body, { childList: true, subtree: true });
}
export const INLINE_LIGHTBOX_SCRIPT = `(${markInlinePictures})(document);`;
