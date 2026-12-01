// Pictures inside a published Markdown block (![alt](address)) or a Text or Code block's HTML open in the page's
// lightbox as an Image block with Lightbox on does (ours, as documentation sites open inline pictures): zoom, pinch,
// the strip, Previous and Next across every lightbox picture on the page in page order, the alt as the caption, and
// an address of its own. Each opening picture is wrapped in a span.fe-inline-lightbox, which lightbox.js and its
// helpers take as they take an Image's .fluid-image-container: a zoom-in cursor, Tab focus, the name
// 'Open image: <alt>', Enter or Space opens it. Left alone: pictures under 160px across, pictures inside a link,
// decorative ones (alt="", role presentation or none, aria-hidden) and emoji images. The editor canvas is untouched;
// the page (with LIGHTBOX_SCRIPT) and Preview (preview-scripts.js) run INLINE_LIGHTBOX_SCRIPT. It names nothing
// outside itself: its helpers come in as arguments.

// img: { alt, inLink, decorative, emoji }; box: { width } (the picture's own width, its natural pixels).
export function lightboxable(img, box) {
  return !!img && !img.inLink && !img.decorative && !img.emoji && (box?.width || 0) >= 160;
}

export const inlineName = (alt) => ((alt || '').trim() ? `Open image: ${alt.trim()}` : 'Open image');

export function markInlinePictures(d, ok, name) {
  const IN = '.sqs-block-markdown img, .sqs-block-html img, .sqs-block-code img';
  const mark = () => {
    for (const img of d.querySelectorAll(IN)) {
      if (img.parentElement?.classList.contains('fe-inline-lightbox') || img.closest('.cdk-image-lightbox')) continue;
      if (!img.complete || !img.naturalWidth) continue; // its size is not known yet: the load below looks again
      const a = img.getAttribute('alt'), role = img.getAttribute('role');
      const desc = {
        alt: (a || '').trim(),
        inLink: !!img.closest('a, button'),
        decorative: a === '' || role === 'presentation' || role === 'none' || img.getAttribute('aria-hidden') === 'true',
        emoji: img.classList.contains('emoji') || img.hasAttribute('data-emoji') || /\/emoji\//i.test(img.getAttribute('src') || ''),
      };
      if (!ok(desc, { width: img.naturalWidth })) continue;
      const box = d.createElement('span');
      box.className = 'fe-inline-lightbox';
      box.tabIndex = 0;
      box.setAttribute('role', 'button');
      box.setAttribute('aria-label', name(desc.alt));
      box.style.cursor = 'zoom-in';
      // Its own address (lightbox-link.js): the block's id and the picture's place in it.
      const blk = img.closest('.sqs-block[id^="block-"]');
      if (blk) box.id = `${blk.id}-pic${[...blk.querySelectorAll('img')].indexOf(img) + 1}`;
      img.before(box);
      box.append(img);
    }
  };
  mark();
  // A picture loading later (load does not bubble, so it is caught on the way down). Added now, so Preview's guard holds it.
  d.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') mark(); }, true);
  // A block drawn again (Preview's next visit wakes this too) gets its pictures marked anew.
  if (d.body) new (d.defaultView.MutationObserver)(mark).observe(d.body, { childList: true, subtree: true });
}

export const INLINE_LIGHTBOX_SCRIPT = `(${markInlinePictures})(document, ${lightboxable}, ${inlineName});`;
