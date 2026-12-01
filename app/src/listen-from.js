// Listen from here (ours, with page-listen.js): selected words and a press on Listen (or L) start the reading at the
// sentence holding the selection; while the Listen bar is open, a double-click or Enter on a focused paragraph, heading,
// list item or quote jumps the reading to its first sentence. It moves the reading only through the bar's own buttons
// (Listen, Next, Previous, Stop), so listenPage stays as it is. A selection in a form, code or the header is ignored.
// A status line tells screen readers where it starts. bindListenFrom is written out whole into Export HTML, so it uses
// nothing from outside; its helpers come in as arguments.

// The index of the sentence holding offset in node: the node's first sentence that ends after it, else its last one;
// a node with no sentence reads from the top (0). sentences are { node, from, to } in reading order.
export function sentenceAt(sentences, node, offset) {
  let last = -1;
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].node !== node) continue;
    if (offset < sentences[i].to) return i;
    last = i;
  }
  return last < 0 ? 0 : last;
}

// What screen readers hear when the reading starts somewhere other than the top.
export function startSaid(heading) {
  return `Reading from: ${String(heading ?? '').replace(/\s+/g, ' ').trim()}`;
}

export function bindListenFrom(doc, at, said) {
  const win = doc.defaultView;
  if (!win || win.__feListenFrom) return; // bound once; a redraw finds the new button and bar by their classes
  win.__feListenFrom = true;
  const ITEMS = 'h1, h2, h3, h4, h5, h6, p, li:not(.accordion-item), blockquote, figcaption, .accordion-item__title, img[alt]';
  const IGNORE = 'form, pre, code, textarea, select, input, .sqs-block-code, header, #header, .fe-listen-start, .fe-listen-bar';
  const page = () => doc.getElementById('page');
  // The outermost reading item holding el (a quote's paragraphs are read with the quote).
  const outer = (el) => {
    let item = el?.closest?.(ITEMS) || null;
    for (let up = item?.parentElement?.closest(ITEMS); up && page()?.contains(up); up = up.parentElement?.closest(ITEMS)) item = up;
    return item && page()?.contains(item) ? item : null;
  };
  const before = (item, node, off) => { const r = doc.createRange(); r.setStart(item, 0); r.setEnd(node, off); return r.toString().length; };
  // The sentence the bar is on, as { node, from, to } in the item's own text.
  const now = () => {
    const marks = doc.querySelectorAll('mark.fe-listen');
    if (!marks.length) { const img = doc.querySelector('img.fe-listen-img'); return img ? { node: img, from: 0, to: 1 } : null; }
    const node = outer(marks[0]), last = marks[marks.length - 1];
    if (!node) return null;
    return { node, from: before(node, marks[0], 0), to: before(node, last, 0) + last.textContent.length };
  };
  // Where the visitor's selection starts, as { item, offset }, or null.
  const place = () => {
    const sel = win.getSelection?.();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0), c = r.startContainer, el = c.nodeType === 1 ? c : c.parentElement;
    if (!el || !page()?.contains(el) || el.closest(IGNORE)) return null;
    const item = outer(el);
    if (item) return { item, offset: before(item, c, r.startOffset) };
    const first = [...page().querySelectorAll(ITEMS)].find((i) => r.intersectsNode(i) && !i.closest(IGNORE));
    return first ? { item: outer(first), offset: 0 } : null;
  };
  const heading = (item) => {
    if (/^H[1-6]$/.test(item.tagName)) return item.textContent;
    const hs = [...page().querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.compareDocumentPosition(item) & 4);
    return hs.length ? hs[hs.length - 1].textContent : (item.alt || item.textContent).trim().slice(0, 60);
  };
  const announce = (text) => {
    let s = doc.querySelector('.fe-listen-said');
    if (!s) {
      s = doc.createElement('div');
      s.className = 'fe-listen-said';
      s.setAttribute('role', 'status');
      s.setAttribute('aria-live', 'polite');
      s.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
      doc.body.append(s);
    }
    s.textContent = '';
    win.setTimeout(() => { s.textContent = text; }, 50);
  };
  let busy = false, pending = null;
  // Listen from the top, then Next until the bar is on the sentence holding offset in item (Previous if it went one past).
  const go = (p) => {
    const start = doc.querySelector('.fe-listen-start');
    if (!start) return;
    busy = true;
    try {
      doc.querySelector('.fe-listen-bar [data-listen="stop"]')?.click();
      start.click();
      const bar = doc.querySelector('.fe-listen-bar');
      if (!bar || !p?.item) return;
      const seen = [];
      for (let n = 0; n < 5000 && bar.isConnected; n++) {
        const cur = now();
        if (!cur) break;
        seen.push(cur);
        if (cur.node === p.item ? p.offset < cur.to : p.item.compareDocumentPosition(cur.node) & 4) break;
        bar.querySelector('[data-listen="next"]').click();
      }
      if (!bar.isConnected) { start.click(); return; } // read past the end: from the top as before
      const k = seen.some((s) => s.node === p.item) ? at(seen, p.item, p.offset) : seen.length - 1;
      for (let n = seen.length - 1; n > k; n--) bar.querySelector('[data-listen="prev"]').click();
      announce(said(heading(p.item)));
    } finally { busy = false; }
  };
  const barOpen = () => !!doc.querySelector('.fe-listen-bar');
  // A press on Listen with words selected: the selection is read at pointerdown, before the press can clear it.
  doc.addEventListener('pointerdown', (e) => { if (e.target.closest?.('.fe-listen-start')) pending = place(); }, true);
  doc.addEventListener('click', (e) => {
    if (busy || !e.target.closest?.('.fe-listen-start')) return;
    const p = pending || place();
    pending = null;
    if (!p) return; // no selection: Listen reads from the top as it always has
    e.stopImmediatePropagation();
    e.preventDefault();
    go(p);
  }, true);
  doc.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === 'l' || e.key === 'L') && !t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) {
      const start = doc.querySelector('.fe-listen-start'), p = place();
      if (!start || (!p && barOpen())) return;
      e.preventDefault();
      if (p) go(p); else start.click();
      return;
    }
    if (e.key === 'Enter' && barOpen() && t.matches?.(ITEMS) && !t.closest(IGNORE)) {
      const item = outer(t);
      if (!item) return;
      e.preventDefault();
      go({ item, offset: 0 });
    }
  });
  doc.addEventListener('dblclick', (e) => {
    if (!barOpen() || !e.target.closest || e.target.closest(IGNORE)) return;
    const item = outer(e.target);
    if (!item) return;
    win.getSelection?.()?.removeAllRanges();
    go({ item, offset: 0 });
  });
}
