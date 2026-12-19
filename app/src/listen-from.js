// Listen from here (ours, with page-listen.js): on a published page with Listen on, words selected on the page and a press
// on Listen (or L) start the reading at the sentence holding the selection's start instead of the page's top. While Listen
// plays, a double-click or Enter on a paragraph, heading, list item or quote jumps the reading to its first sentence.
// It never reaches into listenPage: it presses the Listen button and the bar's own Stop and Next, so Previous and Next
// keep stepping by sentence from there. A selection in a form, code or the header is ignored: Listen starts at the top.
// A polite line says 'Reading from: <the nearest heading>'. It runs as source in LISTEN_SCRIPT (Export HTML), so
// bindListenFrom names nothing outside itself and its arguments.

// The index of the sentence holding `offset` in `node`'s words; between two sentences, the next one; past the last,
// the last; a node with no sentence: 0, the page's top. Each sentence is { node, from, to }.
export const sentenceAt = (sentences, node, offset) => {
  let last = -1;
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].node !== node) continue;
    if (offset < sentences[i].to) return i;
    last = i;
  }
  return last < 0 ? 0 : last;
};
// The polite line when the reading starts from a place.
export const startSaid = (heading) => `Reading from: ${heading}`;

export function bindListenFrom(doc, at = sentenceAt, said = startSaid) {
  const win = doc.defaultView;
  if (win.__feListenFrom) return;
  win.__feListenFrom = true;
  // The page's sentences as listenPage reads them (the same items, skips and sentence split), as { node, from, to }.
  const ITEMS = 'h1, h2, h3, h4, h5, h6, p, li:not(.accordion-item), blockquote, figcaption, .accordion-item__title, img[alt]';
  const SKIP = 'script, style, pre, code, form, textarea, select, .sqs-block-code, .fe-listen-start, .fe-listen-bar, [hidden], [aria-hidden="true"]';
  const IGNORE = 'form, pre, code, textarea, select, input, .sqs-block-code, #header, header, .fe-listen-bar';
  const shown = (e) => e.getClientRects().length > 0 && !e.closest(SKIP);
  const textNodes = (item) => {
    const out = [], walker = doc.createTreeWalker(item, win.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && shown(n.parentElement) ? win.NodeFilter.FILTER_ACCEPT : win.NodeFilter.FILTER_REJECT),
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) out.push(n);
    return out;
  };
  const lang = () => doc.documentElement.lang || 'en';
  const split = (text) => {
    const out = [];
    const seg = win.Intl?.Segmenter ? [...new win.Intl.Segmenter(lang(), { granularity: 'sentence' }).segment(text)].map((s) => [s.index, s.index + s.segment.length])
      : [...text.matchAll(/[^.!?…]+[.!?…]*\S*\s*/g)].map((m) => [m.index, m.index + m[0].length]);
    for (let [a, b] of seg) {
      while (a < b && /\s/.test(text[a])) a++;
      while (b > a && /\s/.test(text[b - 1])) b--;
      if (b > a) out.push([a, b]);
    }
    return out;
  };
  const sentences = () => {
    const page = doc.getElementById('page');
    if (!page) return [];
    // An item inside another (a quote's paragraphs) is read with it. The items come in page order, so the one round it,
    // if any, is the last item kept: one contains() per item, not one per pair.
    let outer = null;
    const all = [...page.querySelectorAll(ITEMS)].filter((e) => shown(e));
    return all.filter((e) => { if (outer?.contains(e)) return false; outer = e; return true; }).flatMap((node) => {
      if (node.tagName === 'IMG') return node.alt.replace(/\s+/g, ' ').trim() ? [{ node, from: 0, to: 1 }] : [];
      return split(textNodes(node).map((n) => n.nodeValue).join('')).map(([from, to]) => ({ node, from, to }));
    });
  };
  const words = (e) => (e.tagName === 'IMG' ? e.alt : e.textContent).replace(/\s+/g, ' ').trim();
  // Where to start: { k, line }, the sentence's index and what the polite line says, or null.
  const place = (list, node, offset) => {
    if (!list.some((s) => s.node === node)) return null;
    const k = at(list, node, offset);
    let h = k;
    while (h > 0 && !/^H[1-6]$/.test(list[h].node.tagName)) h--;
    const name = /^H[1-6]$/.test(list[h].node.tagName) ? words(list[h].node) : words(list[k].node).slice(0, 60);
    return { k, line: said(name) };
  };
  const fromSelection = () => {
    const sel = doc.getSelection?.();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
    const r = sel.getRangeAt(0), n = r.startContainer, el = n.nodeType === 1 ? n : n.parentElement;
    if (!el || el.closest(IGNORE)) return null;
    const list = sentences(), item = list.find((s) => s.node.contains(el)) || list.find((s) => r.intersectsNode(s.node));
    if (!item) return null;
    let offset = 0;
    if (n.nodeType === 3) {
      const texts = textNodes(item.node), i = texts.indexOf(n);
      if (i >= 0) offset = texts.slice(0, i).reduce((sum, t) => sum + t.nodeValue.length, 0) + r.startOffset;
    }
    return place(list, item.node, offset);
  };
  let live = null;
  const say = (line) => {
    if (!live || !live.isConnected) {
      live = doc.createElement('div');
      live.className = 'fe-listen-said';
      live.setAttribute('aria-live', 'polite');
      live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
      doc.body.append(live);
    }
    live.textContent = line;
  };
  // A press on Listen: the place is read from the selection before Listen's own press marks the top (a mouse press
  // reads it on mousedown, before the press can clear it); after that press, Next is pressed until the place is reached.
  let pending = null;
  doc.addEventListener('mousedown', (e) => { pending = e.target.closest?.('.fe-listen-start') ? fromSelection() : null; }, true);
  doc.addEventListener('click', (e) => { if (e.target.closest?.('.fe-listen-start') && !pending) pending = fromSelection(); }, true);
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('.fe-listen-start')) return;
    const p = pending;
    pending = null;
    const next = doc.querySelector('.fe-listen-bar [data-listen="next"]');
    if (!p || !next) return;
    for (let i = 0; i < p.k; i++) next.click();
    say(p.line);
  });
  // While Listen plays: the reading starts again at the item's first sentence; the focus stays where it was.
  const jump = (target) => {
    const stop = doc.querySelector('.fe-listen-bar [data-listen="stop"]'), start = doc.querySelector('.fe-listen-start');
    if (!stop || !start || !target.closest || target.closest(IGNORE)) return false;
    const list = sentences(), item = list.find((s) => s.node.contains(target));
    const p = item && place(list, item.node, 0);
    if (!p) return false;
    const was = doc.activeElement;
    stop.click();
    pending = p;
    start.click();
    pending = null;
    if (was && was !== doc.body && was.isConnected && !was.closest('.fe-listen-bar')) was.focus({ preventScroll: true });
    return true;
  };
  doc.addEventListener('dblclick', (e) => { if (e.target.nodeType === 1) jump(e.target); });
  const typing = (t) => t.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  doc.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
    if (e.key === 'Enter' && !e.target.closest?.('a[href], button, summary') && jump(e.target)) e.preventDefault();
    else if ((e.key === 'l' || e.key === 'L') && !e.shiftKey && !e.target.closest?.('.native-video-player, .audio-player, video, audio, [role="dialog"]')) {
      const start = doc.querySelector('.fe-listen-start');
      if (start && !start.hidden) { e.preventDefault(); start.click(); }
    }
  });
}
// What Export HTML runs after listenPage: this binding with its two helpers, as source.
export const LISTEN_FROM_SCRIPT = `(${bindListenFrom})(document, ${sentenceAt}, ${startSaid});`;
