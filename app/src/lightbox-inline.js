// Pictures inside a published Markdown block (![alt](address)) or a Text or Code block's HTML open in the page's
// lightbox as an Image block with Lightbox on does (ours, as documentation sites open inline pictures; nothing to switch).
// Each picture that qualifies is wrapped in a span.fe-inline-lightbox, which lightbox.js, its strip, caption, morph and
// address treat as one more Lightbox picture, in page order: a zoom-in cursor, Tab focus, the name 'Open image: <alt>',
// Enter or Space opens it. Pictures under 160px across, inside a link, decorative (alt="", role=presentation) or emoji
// are left alone. The span's id is the block's id and the picture's place in it, so its address names it alone.
// The editor canvas is untouched: the page, Export HTML (with LIGHTBOX_SCRIPT) and Preview (preview-scripts.js) run it,
// and leaving Preview draws the canvas again. It names nothing outside itself: its helpers ride in as arguments.

// img: { alt, inLink, decorative }; box: { width } as drawn (or the picture's own width while undrawn).
export function lightboxable(img, box) {
  return !img.inLink && !img.decorative && (box?.width || 0) >= 160;
}

export function inlineName(alt) {
  const t = String(alt || '').trim();
  return t ? 'Open image: ' + t : 'Open image';
}

export function markInlinePictures(d, ok, name) {
  if (!d?.body) return;
  const SEL = '.sqs-block-markdown img, .sqs-block-html .sqs-html-content img, .sqs-block-code img';
  const seen = new WeakSet(), waiting = new WeakSet();
  const decorative = (img) => img.getAttribute('alt') === '' || /^(presentation|none)$/i.test(img.getAttribute('role') || '')
    || img.getAttribute('aria-hidden') === 'true' || /\bemoji\b/i.test(img.className || '') || /^\p{Extended_Pictographic}/u.test(img.alt || '');
  const wrap = (img) => {
    const block = img.closest('[id^="block-"]'), s = d.createElement('span');
    s.className = 'fe-inline-lightbox';
    s.tabIndex = 0;
    s.setAttribute('role', 'button');
    s.setAttribute('aria-label', name(img.alt));
    s.style.cursor = 'zoom-in';
    if (block) s.id = block.id + '-' + ([...block.querySelectorAll('img')].indexOf(img) + 1);
    img.before(s);
    s.append(img);
  };
  const check = (img) => {
    if (seen.has(img) || !img.isConnected) return;
    seen.add(img);
    const w = img.getBoundingClientRect().width || img.naturalWidth;
    if (ok({ alt: img.alt, inLink: !!img.closest('a, button'), decorative: decorative(img) }, { width: w })) wrap(img);
  };
  const run = () => {
    for (const img of d.querySelectorAll(SEL)) {
      if (seen.has(img) || img.closest('.fe-inline-lightbox, .fluid-image-container')) continue;
      if (img.complete && img.naturalWidth) check(img);
      else if (!waiting.has(img)) { waiting.add(img); img.addEventListener('load', () => check(img), { once: true }); }
    }
  };
  run();
  // Blocks drawn later (the page's own redraws, Preview after an edit) are followed.
  new d.defaultView.MutationObserver(run).observe(d.body, { childList: true, subtree: true });
}

export const INLINE_LIGHTBOX_SCRIPT = `(${markInlinePictures})(document, ${lightboxable}, ${inlineName});`;
