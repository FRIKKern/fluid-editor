// Pictures inside a published Markdown block (![alt](address)), or a Text or Code block's HTML, open in the image
// Lightbox as an Image block with Lightbox on does (ours, as documentation sites open inline pictures; nothing to switch).
// Each one that qualifies is wrapped as lightbox.js expects a Lightbox picture: an outer '.image-lightbox' with an id of
// its own (block-<block>-<n>, so lightbox-link.js gives it its own address) round a '.fluid-image-container' that is a
// button named 'Open image: <alt>', with Tab focus and a zoom-in cursor. So zoom, the strip, the caption, the morph and
// Previous and Next across every Lightbox picture on the page, in page order, all take it with no change of their own.
// Left alone: a picture under 160 px across, one inside a link or button, a decorative one (alt="", role presentation
// or none, aria-hidden) and an emoji image. The editor canvas is untouched: page.html, Export HTML and Export Site run
// it with LIGHTBOX_SCRIPT, and Preview runs it among its page scripts (preview-scripts.js), its canvas drawn again after.
export const INLINE_MIN = 160;
// pic: { alt, inLink, decorative }; box: { width } in px, the picture's own width (else its drawn width).
export function lightboxable(pic, box) {
  return !pic.inLink && !pic.decorative && (box?.width || 0) >= INLINE_MIN;
}
export function inlineName(alt) {
  const a = String(alt || '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}
// Marks the pictures that qualify now; a picture still loading is marked when it has loaded. Safe to call again.
// ok and name may come in as arguments; unnamed, lightboxable and inlineName, which the script's text also defines.
export function markInlinePictures(d, ok, name) {
  ok = ok || lightboxable; name = name || inlineName;
  const SEL = '.sqs-block-markdown img, .sqs-block-html .sqs-html-content img, .sqs-code-container img';
  for (const img of d.querySelectorAll(SEL)) {
    if (img.closest('.image-lightbox, .cdk-image-lightbox')) continue;
    if (!img.complete || (!img.naturalWidth && !img.getBoundingClientRect().width)) {
      if (!img.feInlineWait) { img.feInlineWait = true; img.addEventListener('load', () => { img.feInlineWait = false; markInlinePictures(d, ok, name); }, { once: true }); }
      continue;
    }
    const role = (img.getAttribute('role') || '').toLowerCase(), alt = img.getAttribute('alt');
    const emoji = img.classList.contains('emoji') || /(^|[/_-])emoji/i.test(img.getAttribute('src') || '') || /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Component}‍️]*$/u.test((alt || '').trim());
    const decorative = (alt !== null && !alt.trim()) || role === 'presentation' || role === 'none' || img.getAttribute('aria-hidden') === 'true' || emoji;
    if (!ok({ alt: alt || '', inLink: !!img.closest('a, button'), decorative }, { width: img.naturalWidth || img.getBoundingClientRect().width })) continue;
    const block = img.closest('[id^="block-"]'), n = block ? [...block.querySelectorAll('img')].indexOf(img) : -1;
    const outer = d.createElement('span'), inner = d.createElement('span');
    outer.className = 'image-lightbox fe-inline-lightbox';
    if (block && !d.getElementById(`${block.id}-${n}`)) outer.id = `${block.id}-${n}`;
    inner.className = 'fluid-image-container fe-inline-pic';
    inner.setAttribute('role', 'button'); inner.tabIndex = 0;
    inner.setAttribute('aria-label', name(alt));
    inner.style.cursor = img.style.cursor = 'zoom-in';
    img.replaceWith(outer); outer.append(inner); inner.append(img);
  }
}
// The page's script: marks now and again whenever the page draws blocks anew (page.html redraws; Preview wakes it).
export const INLINE_LIGHTBOX_SCRIPT = `(function (d) {
  const INLINE_MIN = ${INLINE_MIN};
  const lightboxable = ${lightboxable};
  const inlineName = ${inlineName};
  const mark = ${markInlinePictures};
  const go = () => { if (d.body) mark(d, lightboxable, inlineName); };
  const watch = () => { go(); new MutationObserver(go).observe(d.body, { childList: true, subtree: true }); };
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
})(document);`;
