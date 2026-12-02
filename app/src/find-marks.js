// Find on the canvas, every match at once (ours, not read on the oracle): with the canvas Find bar open each block whose
// words match carries a faint ring, the current one a strong ring, and a thin strip by the canvas's right edge marks each
// match's height on the page, the current one darker; a press on a mark goes to that match. Editor marks only: they sit
// over the canvas in the editor's stage, never in the page, so nothing of them is published.

// Each block's top on the page (blockRects [{ top, height }] in page pixels) as a top in a strip stripHeight tall standing
// for the whole page, pageHeight tall. A mark is 3 px, so the last one keeps inside the strip.
export function markTops(blockRects, pageHeight, stripHeight) {
  const page = Math.max(1, pageHeight), room = Math.max(0, stripHeight - 3);
  return blockRects.map((r) => Math.round(Math.min(room, Math.max(0, (r.top / page) * stripHeight))));
}

// layer: an element over the canvas, frame-sized. found: [{ box: { left, top, width, height } in layer pixels, top: page
// top, current }], null for a match hidden in this view; page: { height }. go(i) goes to match i.
export function drawMarks(layer, found, page, go) {
  const strip = document.createElement('div');
  strip.className = 'find-marks-strip';
  const shown = found.map((f, i) => (f ? { ...f, i } : null)).filter(Boolean);
  const tops = markTops(shown.map((f) => ({ top: f.top })), page.height, layer.clientHeight);
  const rings = shown.map((f) => {
    const r = document.createElement('div');
    r.className = `find-ring${f.current ? ' is-current' : ''}`;
    r.dataset.findHit = String(f.i);
    Object.assign(r.style, { left: `${f.box.left}px`, top: `${f.box.top}px`, width: `${f.box.width}px`, height: `${f.box.height}px` });
    return r;
  });
  strip.append(...shown.map((f, k) => {
    const m = document.createElement('button');
    m.type = 'button';
    m.className = `find-mark${f.current ? ' is-current' : ''}`;
    m.dataset.findHit = String(f.i);
    m.setAttribute('aria-label', `Match ${f.i + 1}`);
    m.style.top = `${tops[k]}px`;
    // The canvas below takes no press from a mark.
    for (const t of ['pointerdown', 'mousedown']) m.addEventListener(t, (e) => { e.preventDefault(); e.stopPropagation(); });
    m.addEventListener('click', (e) => { e.stopPropagation(); go(f.i); });
    return m;
  }));
  layer.replaceChildren(...rings, ...(shown.length ? [strip] : []));
}
