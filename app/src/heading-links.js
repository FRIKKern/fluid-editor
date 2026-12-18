// Text and Markdown headings (page.html, Export HTML, Preview) get fragment IDs in page order. H1 to H4 also get a
// small '#' button after their words, quiet until the heading is pointed at or the button has the keyboard (Tab always
// reaches it), named 'Copy link to <heading>'. A press copies this page's address ending #our-team and says 'Link copied'
// for 2 s; the address bar stays as it was. Opened with such an address, the page scrolls to the heading below a fixed
// header. The site header, footer, accordion titles, and the editing canvas get no button; print leaves it out.
// The button is absolutely placed where it would sit after the words, so it never wraps a heading onto a new line. One that
// would end past the window's right edge (a phone) hangs at 0.45 size left of the heading's first line instead
// (fe-hlink-in), still absolutely placed, so no heading moves. With no room there either (200 % text on a phone, scout 10:
// it hung back past the edge, and with text spacing every page scrolled sideways, 438 in 390) it flows after the last
// word as an inline box (fe-hlink-wrap), dropping under it inside the window; only then may its heading grow a line.
// A later block whose grid area takes in the heading's last line paints over a '#' there, so a press lands on its words
// (scout 17: the demo at 768, About at 320). The heading's block is then raised over that block (fe-hlink-lift), and its
// wrappers let presses through, so only its own words and controls take them and the block under keeps the rest.
// page-a11y.js appends HEADING_LINKS_SCRIPT, so the functions are written into the page as text: they import nothing.

// A heading's id from its words, one not in taken (which then holds it): lower case, marks dropped, spaces as '-'.
// next and free are anchorHeadings' alone: next maps a base to the number its count goes on from, so the 8,000th
// 'Intro' is not tried as intro-2 to intro-8000 again (8,000 alike headings took over a second, growing with the square
// of the count). It holds because anchorHeadings' taken only grows between calls, except free (the heading's own older
// id, set free for this call), which is the answer when it is one of base's numbers below next.
export function headingSlug(text, taken, legacy = false, next, free) {
  const source = String(text || '');
  // Previously, trimming before stripping punctuation left a dash at each edge of '— Our Team —'.
  let words = (legacy ? source.trim() : source.normalize('NFC')).toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '');
  if (!legacy) words = /[\p{L}\p{N}]/u.test(words) ? words.trim() : '';
  const base = words.replace(/\s+/g, '-') || 'section';
  let id = base;
  if (next && taken.has(id)) {
    let n = next.get(base) || 2;
    const k = typeof free === 'string' && free.startsWith(`${base}-`) ? free.slice(base.length + 1) : '';
    if (/^[1-9][0-9]*$/.test(k) && Number(k) >= 2 && Number(k) < n && !taken.has(free)) id = free;
    else {
      for (id = `${base}-${n}`; taken.has(id);) id = `${base}-${++n}`;
      next.set(base, n + 1);
    }
  } else for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

// Reserve IDs from the whole page first, including a section anchor or a heading ID that appears later.
export function anchorHeadings(doc, slugOf) {
  const selector = ':is(.sqs-block-html .sqs-html-content, .sqs-block-markdown) :is(h1, h2, h3, h4, h5, h6)';
  const heads = [...doc.querySelectorAll(selector)].filter((h) => !h.closest('[contenteditable]'));
  const noCopy = '#header, .site-header, #footer-sections, footer, .accordion-item';
  const copyable = heads.filter((h) => !h.matches('h5, h6') && !h.closest(noCopy));
  const unnamed = heads.filter((h) => !h.id);
  if (unnamed.length) {
    const taken = new Set([...doc.querySelectorAll('[id]')].map((el) => el.id));
    // Reserve the fragments shared by the old copy buttons first so none can move to a different heading.
    const next = new Map();
    const legacyIds = new Map(copyable.filter((h) => !h.id).map((h) => [h, slugOf(h.textContent, taken, true, next)]));
    for (const h of unnamed) {
      const legacy = legacyIds.get(h);
      if (legacy) taken.delete(legacy);
      h.id = slugOf(h.textContent, taken, undefined, next, legacy);
      if (!legacy || legacy === h.id) continue;
      taken.add(legacy);
      const alias = (doc.ownerDocument || doc).createElement('span');
      alias.id = legacy;
      alias.className = 'fe-hlink-alias';
      alias.setAttribute('aria-hidden', 'true');
      h.prepend(alias);
    }
  }
  return { heads, copyable };
}

export function bindHeadingLinks(doc, headingSlug, anchorHeadings, previewHref) {
  const win = doc.defaultView;
  // Only Preview supplies the page's address. A copied link must never point at the canvas (site.html).
  if (win.__headingLinks || (win.frameElement?.id === 'site-frame' && !previewHref)) return;
  win.__headingLinks = true;
  const style = doc.createElement('style');
  // A '#' is 24 by 24 or more (WCAG 2.5.8) and absolutely placed, so no heading grows; shown, it is whole, as clear as its
  // heading's words (WCAG 1.4.11; scout 9 read .4 on a phone at 2.3:1, and .8 on a dark theme's 3.4:1 heading at 2.7:1).
  style.textContent = '.fe-hlink{position:absolute;box-sizing:border-box;min-width:24px;min-height:24px;margin-left:.35em;padding:0 .2em;border:0;'
    + 'background:none;color:inherit;font:inherit;line-height:inherit;cursor:pointer;opacity:0;transition:opacity .15s}'
    + '.fe-hlink-h:has(>.fe-hlink-in){position:relative}.fe-hlink.fe-hlink-in{right:100%;top:0;margin:0;padding:0 .1em;font-size:.45em;line-height:2.67}'
    + '.fe-hlink.fe-hlink-wrap{position:static;display:inline-block;vertical-align:baseline}'
    + '.fe-hlink::after{content:"#"}'
    + '.fe-hlink-h:hover .fe-hlink,.fe-hlink:focus,.fe-hlink:focus-visible,.fe-hlink:hover{opacity:1}'
    + '.fe-hlink:focus-visible{outline:2px solid currentColor;outline-offset:2px}'
    + '@media (hover:none){.fe-hlink{opacity:1}}'
    + '.fe-hlink-lift{pointer-events:none}.fe-hlink-lift :is(h1,h2,h3,h4,h5,h6,p,li,dt,dd,blockquote,pre,figure,table,a,button,input,select,textarea,label,summary,img,video,iframe){pointer-events:auto}'
    + '.fe-hlink-alias{position:absolute}.fe-hlink-h,.fe-hlink-alias{scroll-margin-top:var(--fe-hlink-margin,0px)}'
    + '@media print{.fe-hlink{display:none!important}}';
  doc.head.append(style);
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  doc.body.append(live);
  let timer = 0;
  const say = (words) => {
    live.textContent = words;
    win.clearTimeout(timer);
    timer = win.setTimeout(() => { live.textContent = ''; }, 2000);
  };
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    const ok = doc.execCommand('copy');
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  // A fixed header that the page's own scroll padding does not already clear (header-fixed.js) pushes headings down.
  const margin = () => {
    const r = doc.documentElement, cs = win.getComputedStyle(r);
    const off = parseFloat(cs.getPropertyValue('--header-fixed-top-offset')) || 0;
    r.style.setProperty('--fe-hlink-margin', `${Math.max(0, off - (parseFloat(cs.scrollPaddingTop) || 0))}px`);
  };
  let jumped = false;
  const run = () => {
    if (previewHref && !doc.body.classList.contains('is-preview')) return; // a queued frame can outlive Preview
    margin();
    const { heads, copyable } = anchorHeadings(doc, headingSlug);
    for (const h of heads) if (!h.classList.contains('fe-hlink-h')) h.classList.add('fe-hlink-h');
    for (const h of copyable) {
      if (h.querySelector('.fe-hlink')) continue;
      const words = h.textContent.replace(/\s+/g, ' ').trim();
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'fe-hlink';
      // The '#' is drawn by CSS, so the heading's own text (read by regions, Listen, live Save) stays its words.
      b.setAttribute('aria-label', `Copy link to ${words || 'this heading'}`);
      b.addEventListener('click', () => {
        put(`${previewHref || win.location.href.replace(/#.*$/, '')}#${encodeURIComponent(h.id)}`).then(() => say('Link copied'), () => {});
      });
      h.append(b);
    }
    // A '#' past the window's right edge hangs left of its heading instead, inside the window; where the heading has no
    // room at its left it flows after the words (fe-hlink-wrap). All are put back first and read in one pass, so a wider window takes each back.
    const all = [...doc.querySelectorAll('.fe-hlink')], edge = doc.documentElement.clientWidth;
    // A hung '#' a few px short of room (24 wide) starts at the window's left instead, its glyph clear of the heading's words.
    for (const b of all) { b.classList.remove('fe-hlink-in', 'fe-hlink-wrap'); b.style.right = ''; }
    const past = all.filter((b) => b.getBoundingClientRect().right > edge + 0.5);
    for (const b of past) b.classList.add('fe-hlink-in');
    for (const b of past) {
      const left = b.getBoundingClientRect().left;
      if (left >= -0.5) continue;
      if (left >= -4) b.style.right = `calc(100% + ${left}px)`;
      else { b.classList.remove('fe-hlink-in'); b.classList.add('fe-hlink-wrap'); }
    }
    // A '#' whose centre a block painted after its own lies in (a higher z-index, or the same one later in the grid) is
    // under it: its heading's block goes one above the highest such block. Each is put back first, so a wider window,
    // where the line no longer reaches the block below, keeps its own z-index.
    for (const k of doc.querySelectorAll('.fe-hlink-lift')) { k.classList.remove('fe-hlink-lift'); k.style.zIndex = ''; }
    const zOf = (e) => parseInt(win.getComputedStyle(e).zIndex, 10) || 0;
    // Each grid's blocks are read once, not once per '#' (a page of 8,000 headings in one grid read 64 million block boxes
    // and as many styles, growing with the square of the count): a lift moves no block. Which blocks a '#' centre is in
    // comes from two centred interval trees, one per axis, asking the axis that fewer blocks cross. A block of no width or
    // height holds no point. One whose middle is not strictly inside it on both axes (an edge not finite, a sum past the
    // largest number, or a span one float wide, [1, 1 + Number.EPSILON]) is always asked instead, so each tree node keeps
    // the block at its centre and its two sides hold at most half: the build always ends.
    const grids = new Map();
    const tree = (list, lo, hi) => {
      if (!list.length) return null;
      const mids = list.map((k) => (k[lo] + k[hi]) / 2).sort((a, b) => a - b), c = mids[mids.length >> 1];
      const l = [], r = [], at = [];
      for (const k of list) (k[hi] <= c ? l : k[lo] >= c ? r : at).push(k);
      return { c, byLo: [...at].sort((a, b) => a[lo] - b[lo]), byHi: at.sort((a, b) => b[hi] - a[hi]), l: tree(l, lo, hi), r: tree(r, lo, hi) };
    };
    const stab = (t, v, lo, hi, out) => {
      while (t) {
        if (v < t.c) { for (const k of t.byLo) { if (!(k[lo] < v)) break; out.push(k); } t = t.l; }
        else if (v > t.c) { for (const k of t.byHi) { if (!(k[hi] > v)) break; out.push(k); } t = t.r; }
        else { for (const k of t.byLo) out.push(k); t = null; }
      }
      return out;
    };
    const below = (a, v) => { let i = 0, j = a.length; while (i < j) { const m = (i + j) >> 1; if (a[m] < v) i = m + 1; else j = m; } return i; };
    const atMost = (a, v) => { let i = 0, j = a.length; while (i < j) { const m = (i + j) >> 1; if (a[m] <= v) i = m + 1; else j = m; } return i; };
    // As before, a '#' reads every block of its grid but its own: the first '#' leaves its own block unread, and a lifted
    // block's z-index is read again, both at the next '#' in another block (in grid order), so anything thrown comes then.
    const read = (k, e, add) => {
      const r = e.getBoundingClientRect();
      Object.assign(k, { left: r.left, right: r.right, top: r.top, bottom: r.bottom, z: zOf(e) });
      if (k.left < k.right && k.top < k.bottom) add(k);
    };
    const inside = (lo, hi) => { const m = (lo + hi) / 2; return Number.isFinite(lo) && Number.isFinite(hi) && lo < m && m < hi; };
    const finite = (k) => inside(k.left, k.right) && inside(k.top, k.bottom);
    const gridOf = (p, blk) => {
      let g = grids.get(p);
      if (g) {
        // Only the block of the grid's last '#' can be waiting, so this reads at most one.
        for (const [e, all] of g.stale) {
          if (e === blk) continue;
          g.stale.delete(e);
          if (all) read(g.of.get(e), e, (k) => g.odd.push(k)); else g.of.get(e).z = zOf(e);
        }
        return g;
      }
      const of = new Map(), kept = [], odd = [], stale = new Map();
      for (const e of p.children) {
        if (!e.classList.contains('fe-block')) continue;
        const k = { i: of.size };
        of.set(e, k);
        if (e === blk) stale.set(e, true);
        else read(k, e, (k) => (finite(k) ? kept : odd).push(k));
      }
      const ends = (f) => kept.map((k) => k[f]).sort((a, b) => a - b);
      g = { of, odd, stale, x: tree(kept, 'left', 'right'), y: tree(kept, 'top', 'bottom'), L: ends('left'), R: ends('right'), T: ends('top'), B: ends('bottom') };
      grids.set(p, g);
      return g;
    };
    for (const b of all) {
      const blk = b.parentElement?.closest('.fe-block');
      if (!blk?.parentElement) continue;
      const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, own = zOf(blk);
      if (!q.width) continue;
      const g = gridOf(blk.parentElement, blk), me = g.of.get(blk), mi = me ? me.i : Infinity;
      const byX = below(g.L, x) - atMost(g.R, x) <= below(g.T, y) - atMost(g.B, y);
      let over = null;
      for (const k of (byX ? stab(g.x, x, 'left', 'right', [...g.odd]) : stab(g.y, y, 'top', 'bottom', [...g.odd]))) {
        if (k === me) continue;
        const z = k.z;
        if ((z > own || (z === own && k.i > mi)) && x > k.left && x < k.right && y > k.top && y < k.bottom) over = Math.max(over ?? z, z);
      }
      if (over !== null) { blk.classList.add('fe-hlink-lift'); blk.style.zIndex = String(over + 1); if (me && !g.stale.has(blk)) g.stale.set(blk, false); }
    }
    // The ids are new, so the browser found nothing at the address's # when the page opened: go there now.
    if (jumped || !win.location.hash) return;
    let want = '';
    try { want = decodeURIComponent(win.location.hash.slice(1)); } catch { return; }
    const target = doc.getElementById(want);
    const to = target?.className === 'fe-hlink-alias' ? target.parentElement : target;
    if (heads.includes(to)) { jumped = true; to.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  // A redraw of the page (page.html draws a newer Save in place) brings new headings. A style added later (a reader's text
  // spacing, WCAG 1.4.12, comes as a <style> in the head) moves the words, so each '#' is placed again then too.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
  new win.MutationObserver(later).observe(doc.head, { childList: true, subtree: true, characterData: true });
}

export const HEADING_LINKS_SCRIPT = `(${bindHeadingLinks})(document, ${headingSlug}, ${anchorHeadings});`;
