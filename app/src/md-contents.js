// [[contents]] alone on a line of a Markdown block (ours, not read on the oracle; markdown.js writes an empty
// <nav class="fe-toc">, data-levels="2-3" for [[contents 2-3]]). The published page and Export HTML draw there an
// On this page list of the page's headings from every Text and Markdown block, in reading order, nested by level, each
// a link to its heading; a heading with no id gets one as md-anchor-check.js slugs it. As the visitor scrolls, the
// heading being read is marked aria-current="location" (bold, with a bar; at once for less motion). On a phone the list
// is folded under its 'On this page' line. Hidden sections, the header and the footer are left out; with fewer than two
// headings nothing is drawn. The editor canvas shows a dashed placeholder (editor-frame.css). The script rides in
// MD_TABLE_SORT_SCRIPT (md-table-sort.js) and is self-contained, as it runs as page source.
import { slug } from './md-anchor-check.js';

// '2-3' is Heading 2 to Heading 3, '3' Heading 3 only; anything else is Heading 2 to Heading 4.
export function tocLevels(spec) {
  const m = /^([1-6])(?:-([1-6]))?$/.exec(String(spec ?? '').trim());
  if (!m) return [2, 3, 4];
  const a = Number(m[1]), b = m[2] ? Number(m[2]) : a, out = [];
  for (let n = Math.min(a, b); n <= Math.max(a, b); n++) out.push(n);
  return out;
}

// Headings in reading order ({ level, text, ... }) as a tree: each item's kids are the deeper ones that follow it.
export function tocTree(headings) {
  const top = [], open = [];
  for (const h of headings) {
    const item = { ...h, kids: [] };
    while (open.length && open[open.length - 1].level >= h.level) open.pop();
    (open.length ? open[open.length - 1].kids : top).push(item);
    open.push(item);
  }
  return top;
}

export function bindToc(doc, slugOf, tree, levelsOf) {
  const win = doc.defaultView;
  if (win.__mdToc) return;
  win.__mdToc = true;
  const style = doc.createElement('style');
  style.textContent = '.fe-toc{margin:0 0 1em;font-size:.9em}.fe-toc summary{cursor:pointer;font-weight:600;margin:0 0 .4em}.fe-toc ol{list-style:none;margin:0;padding:0}.fe-toc ol ol{padding-left:1em}.fe-toc a{display:block;padding:.15em 0 .15em .75em;border-left:2px solid transparent;color:inherit;text-decoration:none;transition:border-color .2s}.fe-toc a:hover{text-decoration:underline}.fe-toc a[aria-current=location]{font-weight:700;border-left-color:currentColor}@media (min-width:768px){.fe-toc summary{list-style:none;cursor:default;pointer-events:none}.fe-toc summary::-webkit-details-marker{display:none}}@media (prefers-reduced-motion:reduce){.fe-toc a{transition:none}}';
  doc.head.append(style);
  const HEADS = ':is(.sqs-block-html, .sqs-block-markdown) :is(h1, h2, h3, h4, h5, h6)';
  const OUT = '#header, header, #footer-sections, footer, .section-hide--mobile, .section-hide--desktop, [hidden], .fe-toc';
  const phone = win.matchMedia('(max-width: 767px)');
  const built = new WeakMap(); // each drawn nav: [link, heading] pairs
  const build = (nav) => {
    built.set(nav, []);
    const levels = levelsOf(nav.dataset.levels || '');
    const heads = [...doc.querySelectorAll(HEADS)].filter((h) => !h.closest(OUT) && levels.includes(Number(h.tagName[1])) && h.textContent.trim());
    if (heads.length < 2) { nav.hidden = true; return; }
    const used = new Set([...doc.querySelectorAll('[id]')].map((e) => e.id));
    for (const h of heads) {
      if (h.id) continue;
      const base = slugOf(h.textContent) || 'section';
      let id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
      h.id = id;
      used.add(id);
    }
    const pairs = built.get(nav);
    const list = (items) => {
      const ol = doc.createElement('ol');
      for (const it of items) {
        const li = doc.createElement('li'), a = doc.createElement('a');
        a.href = `#${encodeURIComponent(it.id)}`;
        a.textContent = it.text;
        li.append(a);
        pairs.push([a, it.el]);
        if (it.kids.length) li.append(list(it.kids));
        ol.append(li);
      }
      return ol;
    };
    const fold = doc.createElement('details'), sum = doc.createElement('summary');
    sum.textContent = 'On this page';
    fold.append(sum, list(tree(heads.map((h) => ({ level: Number(h.tagName[1]), text: h.textContent.replace(/\s+/g, ' ').trim(), id: h.id, el: h })))));
    fold.open = !phone.matches;
    nav.setAttribute('aria-label', 'On this page');
    nav.append(fold);
  };
  // The heading being read: the lowest one whose top has passed a quarter of the window; at the page's end, the last in view.
  const update = () => {
    const line = win.innerHeight / 4, end = win.innerHeight + win.scrollY >= doc.documentElement.scrollHeight - 2;
    for (const nav of doc.querySelectorAll('nav.fe-toc')) {
      const pairs = built.get(nav) || [];
      let hit = null, best = -Infinity;
      for (const [a, h] of pairs) {
        const r = h.getBoundingClientRect();
        if (r.height > 0 && r.top <= (end ? win.innerHeight : line) && r.top >= best) { best = r.top; hit = a; }
      }
      for (const [a] of pairs) if (a === hit) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    }
  };
  let raf = 0;
  const later = () => { if (!raf) raf = win.requestAnimationFrame(() => { raf = 0; update(); }); };
  const upgrade = () => {
    for (const nav of doc.querySelectorAll('nav.fe-toc')) if (!built.has(nav)) build(nav);
    later();
  };
  upgrade();
  phone.addEventListener('change', () => { for (const d of doc.querySelectorAll('nav.fe-toc > details')) d.open = !phone.matches; });
  win.addEventListener('scroll', later, { passive: true });
  win.addEventListener('resize', later);
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const TOC_SCRIPT = `(${bindToc})(document, ${slug}, ${tocTree}, ${tocLevels});`;
