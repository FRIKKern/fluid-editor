// Scaled Text keeps its line as wide as its block on every width. text-format.js's toggleScaled stores a px size
// that fits the canvas at the moment it is applied; the published page, the exported file and the canvas then
// refit each line to its block's width now, on load, on resize and once the fonts are in. The stored size stays
// the first draw, so a page without this script looks as it did when edited. Ours.
// Both functions name nothing outside themselves: SCALED_TEXT_SCRIPT writes them into the page as text.

// The font size, in px, at which el's text runs exactly `width` wide on one line: its natural one-line width
// at its own computed font, scaled. A line with no width keeps its size.
export function scaledFit(doc, el, width) {
  const W = doc.defaultView, cs = W.getComputedStyle(el);
  const probe = doc.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:-99999px;top:0';
  probe.style.font = cs.font;
  probe.style.letterSpacing = cs.letterSpacing;
  probe.textContent = el.textContent;
  doc.body.append(probe);
  const natural = probe.getBoundingClientRect().width;
  probe.remove();
  const size = parseFloat(cs.fontSize);
  return natural ? size * width / natural : size;
}

// Every scaled line on the page takes the size that fills its container; a hidden one (no width) is left as it
// is. The container gets 'loaded' once its line is fitted. With `add`, it fits again on resize and after fonts.
export function bindScaledText(d, add, fit) {
  const run = () => {
    for (const box of d.querySelectorAll('.sqsrte-scaled-text-container')) {
      const span = box.querySelector('.sqsrte-scaled-text');
      const width = box.getBoundingClientRect().width;
      if (!span || !width) continue;
      span.style.fontSize = Math.floor(fit(d, span.firstElementChild || span, width) * 100) / 100 + 'px';
      box.classList.add('loaded');
    }
  };
  run();
  if (add) {
    add('resize', run);
    d.fonts && d.fonts.ready.then(run);
  }
  return run;
}

// The canvas: fit once now (after a render; its window's resize calls this too).
export const fitScaledText = (doc) => bindScaledText(doc, null, scaledFit);

export const SCALED_TEXT_SCRIPT = `(${bindScaledText})(document, addEventListener, ${scaledFit});`;
