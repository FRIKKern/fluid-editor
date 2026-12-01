// A picture inside a published Markdown block, or a Text or Code block's HTML, opens in the image Lightbox (ours, as
// documentation sites open inline pictures; 0005). It joins the page's Lightbox pictures in page order (lightbox.js
// steps through 'img.fe-inline-lightbox' with them), so zoom, the strip, the caption and the address follow it.
// Left alone: a picture under 160 px across, one inside a link, a decorative one (alt="", role=presentation or none)
// and an emoji. A marked picture is a button: zoom-in cursor (site.css), Tab focus, named 'Open image: <alt>'.
// The editor canvas is untouched: there it marks only while Preview is on and unmarks when it ends. It runs as a
// string after LIGHTBOX_SCRIPT, so it names nothing outside itself; the two rules ride in as arguments.
// pic: { alt, inLink, decorative, emoji }; box: { width } as drawn.
export function lightboxable(pic, box) {
  return !!pic && !!box && !pic.inLink && !pic.decorative && !pic.emoji && (Number(box.width) || 0) >= 160;
}
export function inlineName(alt) {
  const a = String(alt || '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}
// Marks (on) or unmarks (off) every inline picture; a picture marked once is checked again, so a narrower view frees it.
export function markInlinePictures(d, on = true, ok = lightboxable, name = inlineName) {
  const MARK = 'fe-inline-lightbox';
  const off = (img) => { img.classList.remove(MARK); for (const a of ['role', 'tabindex', 'aria-label', 'data-fe-image']) img.removeAttribute(a); };
  if (!on) { d.querySelectorAll('img.' + MARK).forEach(off); return; }
  const n = new Map();
  for (const img of d.querySelectorAll('.sqs-block-markdown img, .sqs-block-html img, .sqs-block-code img')) {
    const block = img.closest('[id^="block-"]'), id = block ? block.id.slice(6) : 'page', k = (n.get(id) || 0) + 1;
    n.set(id, k);
    const was = img.classList.contains(MARK);
    // Pictures with a role, focus or name of their own are the author's: left as they are.
    if (!was && (img.hasAttribute('tabindex') || img.hasAttribute('aria-label') || (img.getAttribute('role') && !/^(presentation|none)$/i.test(img.getAttribute('role'))))) continue;
    if (img.closest('.image-lightbox, .cdk-image-lightbox, [contenteditable="true"]')) continue;
    const alt = img.getAttribute('alt'), src = img.getAttribute('src') || '';
    const pic = {
      alt: alt || '',
      inLink: !!img.closest('a, button'),
      decorative: alt === '' || (!was && /^(presentation|none)$/i.test(img.getAttribute('role') || '')),
      emoji: /emoji/i.test(`${img.className} ${src}`) || /^[\p{Extended_Pictographic}‍️\s]+$/u.test(alt || ''),
    };
    const box = { width: img.getBoundingClientRect().width || 0 };
    if (!ok(pic, box)) { if (was) off(img); continue; }
    img.classList.add(MARK);
    img.setAttribute('role', 'button');
    img.tabIndex = 0;
    img.setAttribute('aria-label', name(pic.alt));
    img.setAttribute('data-fe-image', `${id}-${k}`);
  }
}
// On the page: marked once laid out, again as each picture loads, on a resize, and (Preview) as the canvas changes.
export function bindInlineLightbox(d, live = () => true, mark = markInlinePictures, ok = lightboxable, name = inlineName) {
  const w = d.defaultView;
  let queued = 0;
  const run = () => { queued = 0; mark(d, !!live(), ok, name); };
  const soon = () => { if (!queued) queued = w.requestAnimationFrame(run); };
  d.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') soon(); }, true);
  w.addEventListener('resize', soon);
  const go = () => {
    run();
    new w.MutationObserver(soon).observe(d.body, { attributes: true, attributeFilter: ['class'] });
    new w.MutationObserver(soon).observe(d.body, { childList: true, subtree: true });
  };
  if (d.body && d.readyState !== 'loading') go(); else d.addEventListener('DOMContentLoaded', go, { once: true });
}
export const INLINE_LIGHTBOX_SCRIPT = `(${bindInlineLightbox})(document, () => true, ${markInlinePictures}, ${lightboxable}, ${inlineName});`;
