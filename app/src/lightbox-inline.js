// Pictures inside a published Markdown block (![alt](address)) or a Text or Code block's HTML open in the image
// Lightbox (ours, as documentation sites open inline pictures; nothing to switch). Each opening picture is wrapped in
// a span.fe-lightbox-inline that lightbox.js and its riders (the strip, the caption, the address, the morph) take
// with the Image blocks' Lightbox pictures, in page order: a zoom-in cursor, Tab focus, the name 'Open image: <alt>',
// and Enter or Space opens it. Left alone: pictures under 160 px across, inside a link, decorative (alt="",
// role=presentation or none, aria-hidden) and emoji images. A picture still loading is judged once it has loaded.
// The published page runs it as INLINE_LIGHTBOX_SCRIPT (inside LIGHTBOX_SCRIPT); Preview marks on entering and
// unmarks on leaving (editor.js), so the editing canvas keeps its markup.
// The facts read off a picture: { alt, inLink, decorative, emoji }; box: its width across in px.
export function lightboxable(img, box) {
  return !!img && !img.inLink && !img.decorative && !img.emoji && (box?.width || 0) >= 160;
}

export function inlineName(alt) {
  const a = String(alt ?? '').trim();
  return a ? `Open image: ${a}` : 'Open image';
}

// Marks every inline picture lightboxable now; one still loading is looked at again on its load.
export function markInlinePictures(d, live = () => true, ok = lightboxable, name = inlineName) {
  const facts = (img) => {
    const alt = img.getAttribute('alt'), role = (img.getAttribute('role') || '').toLowerCase();
    return {
      alt: alt ?? '',
      inLink: !!img.closest('a, button'),
      decorative: (alt !== null && !alt.trim()) || role === 'presentation' || role === 'none' || img.getAttribute('aria-hidden') === 'true',
      emoji: img.classList.contains('emoji') || /emoji/i.test(img.getAttribute('src') || '') || /^\p{Extended_Pictographic}/u.test((alt || '').trim()),
    };
  };
  const one = (img, n) => {
    if (!live() || !img.isConnected || img.closest('.fe-lightbox-inline, .image-lightbox, .fluid-image-container')) return;
    if (!img.complete) { if (!img.feInlineWait) { img.feInlineWait = true; img.addEventListener('load', () => { img.feInlineWait = false; one(img, n); }, { once: true }); } return; }
    const f = facts(img), r = img.getBoundingClientRect();
    if (!ok(f, { width: r.width || img.naturalWidth || 0 })) return;
    const block = img.closest('.sqs-block[id^="block-"]');
    const wrap = d.createElement('span');
    wrap.className = 'fe-lightbox-inline';
    if (block) wrap.id = `fe-pic-${block.id.slice(6)}-${n}`;
    wrap.setAttribute('role', 'button'); wrap.tabIndex = 0;
    wrap.setAttribute('aria-label', name(f.alt));
    wrap.style.cursor = 'zoom-in';
    img.before(wrap); wrap.append(img);
  };
  for (const block of d.querySelectorAll('.sqs-block-markdown, .sqs-block-html, .sqs-block-code')) {
    [...block.querySelectorAll('img')].forEach(one);
  }
}

// Preview's leaving: each wrapped picture goes back where it was.
export function unmarkInlinePictures(d) {
  for (const w of d.querySelectorAll('.fe-lightbox-inline')) w.replaceWith(...w.childNodes);
}

export const INLINE_LIGHTBOX_SCRIPT = `(${markInlinePictures})(document, () => true, ${lightboxable}, ${inlineName});`;
