// Pictures inside a published Markdown block, or a Text or Code block's HTML, open in the image Lightbox (ours, as
// documentation sites open inline pictures). Each picture that opens is wrapped in a span.fe-inline-lightbox: a button
// in the Tab order, named 'Open image: <alt>', with a zoom-in cursor. lightbox.js opens that span as it opens an Image
// block's .fluid-image-container, so zoom, the strip, the caption (its alt), Previous and Next across every Lightbox
// picture in page order and its own address (#image-<block>-<n>, lightbox-link.js) all come with it.
// Left alone: pictures under 160 px across as drawn, inside a link, decorative (alt="" or role presentation or none),
// emoji, or broken. A picture is judged once, when it has loaded. The editor canvas never runs this: the published
// page, page.html and the exports do, as part of LIGHTBOX_SCRIPT, so it names nothing outside itself.
export function lightboxable(img, box) {
  return !!img && !img.inLink && !img.decorative && (Number(box?.width) || 0) >= 160;
}
export function inlineName(alt) {
  const a = String(alt ?? '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}
export function markInlinePictures(d) {
  const SEL = ':is(.sqs-block-markdown, .sqs-block-html .sqs-html-content, .sqs-block-code .sqs-code-container) img';
  const marked = [];
  for (const img of d.querySelectorAll(SEL)) {
    if (img.feInline) continue;
    if (!img.complete) continue; // not loaded yet (a lazy picture among them): judged on its load (bindInlinePictures)
    img.feInline = true;
    if (!img.naturalWidth || img.closest('.fe-inline-lightbox')) continue;
    const alt = img.getAttribute('alt'), role = (img.getAttribute('role') || '').toLowerCase();
    const emoji = /emoji|smiley/i.test(img.className) || (!!alt && /^[\p{Extended_Pictographic}\u200d\ufe0f\s]+$/u.test(alt));
    const decorative = alt === '' || role === 'presentation' || role === 'none' || emoji;
    const inLink = !!img.closest('a[href], button, [role="button"]');
    const width = img.getBoundingClientRect().width || img.naturalWidth;
    if (!lightboxable({ alt: alt ?? '', inLink, decorative }, { width })) continue;
    const s = d.createElement('span');
    s.className = 'fe-inline-lightbox';
    s.setAttribute('role', 'button');
    s.tabIndex = 0;
    s.setAttribute('aria-label', inlineName(alt));
    s.style.cursor = 'zoom-in';
    // Its own address: the block's id and the picture's place among the block's pictures, so it holds across loads.
    const block = img.closest('.sqs-block[id^="block-"]');
    const id = block && `${block.id}-${[...block.querySelectorAll('img')].indexOf(img) + 1}`;
    if (id && !d.getElementById(id)) s.id = id;
    img.before(s);
    s.append(img);
    marked.push(s);
  }
  return marked;
}
// Marks the pictures there now and those a redraw or a late load brings; an address naming a picture marked only now
// is followed once, as lightbox-link.js follows one at load.
export function bindInlinePictures(d) {
  const w = d.defaultView;
  let queued = false;
  const run = () => {
    queued = false;
    const marked = markInlinePictures(d);
    if (!marked.length || w.feInlineFollowed || w.top !== w) return;
    let hash = '';
    try { hash = decodeURIComponent(w.location.hash.slice(1)); } catch {}
    if (hash.startsWith('image-') && marked.some((s) => s.id === 'block-' + hash.slice(6)) && !d.querySelector('.cdk-image-lightbox')) {
      w.feInlineFollowed = true;
      w.dispatchEvent(new w.HashChangeEvent('hashchange'));
    }
  };
  const soon = () => { if (!queued) { queued = true; w.requestAnimationFrame(run); } };
  const watch = () => { run(); new w.MutationObserver(soon).observe(d.body, { childList: true, subtree: true }); };
  d.addEventListener('load', (e) => { if (e.target?.tagName === 'IMG') soon(); }, true); // a picture's load does not bubble
  if (d.body && d.readyState !== 'loading') watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const INLINE_LIGHTBOX_SCRIPT = `(() => { const lightboxable = ${lightboxable}; const inlineName = ${inlineName}; const markInlinePictures = ${markInlinePictures}; (${bindInlinePictures})(document); })();`;
