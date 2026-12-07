// Published Text and Markdown headings (page.html, Export HTML) get fragment IDs in page order. H1 to H4 also get a
// small '#' button after their words, quiet until the heading is pointed at or the button has the keyboard (Tab always
// reaches it), named 'Copy link to <heading>'. A press copies this page's address ending #our-team and says 'Link copied'
// for 2 s; the address bar stays as it was. Opened with such an address, the page scrolls to the heading below a fixed
// header. The site header, footer, accordion titles, the canvas and Preview get no button; print leaves it out.
// The button is absolutely placed where it would sit after the words, so it never wraps a heading onto a new line.
// page-a11y.js appends HEADING_LINKS_SCRIPT, so the functions are written into the page as text: they import nothing.

// A heading's id from its words, one not in taken (which then holds it): lower case, marks dropped, spaces as '-'.
export function headingSlug(text, taken) {
  const words = String(text || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
  const base = /[\p{L}\p{N}]/u.test(words) ? words : 'section';
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

// Reserve IDs from the whole page first, including a section anchor or a heading ID that appears later.
export function anchorHeadings(doc, slugOf) {
  const selector = ':is(.sqs-block-html .sqs-html-content, .sqs-block-markdown) :is(h1, h2, h3, h4, h5, h6)';
  const heads = [...doc.querySelectorAll(selector)].filter((h) => !h.closest('[contenteditable]'));
  const unnamed = heads.filter((h) => !h.id);
  if (unnamed.length) {
    const taken = new Set([...doc.querySelectorAll('[id]')].map((el) => el.id));
    for (const h of unnamed) h.id = slugOf(h.textContent, taken);
  }
  return heads;
}

export function bindHeadingLinks(doc, headingSlug, anchorHeadings) {
  const win = doc.defaultView;
  // The editor's canvas and its Preview run in the frame #site-frame: their headings stay as drawn.
  if (win.__headingLinks || win.frameElement?.id === 'site-frame') return;
  win.__headingLinks = true;
  const NO_COPY = '#header, .site-header, #footer-sections, footer, .accordion-item';
  const style = doc.createElement('style');
  style.textContent = '.fe-hlink{position:absolute;margin-left:.35em;padding:0 .2em;border:0;background:none;color:inherit;font:inherit;'
    + 'line-height:inherit;cursor:pointer;opacity:0;transition:opacity .15s}'
    + '.fe-hlink::after{content:"#"}'
    + '.fe-hlink-h:hover .fe-hlink,.fe-hlink:focus,.fe-hlink:focus-visible{opacity:.6}.fe-hlink:hover{opacity:1}'
    + '.fe-hlink:focus-visible{outline:2px solid currentColor;outline-offset:2px}'
    + '@media (hover:none){.fe-hlink{opacity:.4}}'
    + '.fe-hlink-h{scroll-margin-top:var(--fe-hlink-margin,0px)}'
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
    margin();
    const heads = anchorHeadings(doc, headingSlug);
    for (const h of heads) {
      if (!h.classList.contains('fe-hlink-h')) h.classList.add('fe-hlink-h');
      if (h.matches('h5, h6') || h.closest(NO_COPY) || h.querySelector('.fe-hlink')) continue;
      const words = h.textContent.replace(/\s+/g, ' ').trim();
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'fe-hlink';
      // The '#' is drawn by CSS, so the heading's own text (read by regions, Listen, live Save) stays its words.
      b.setAttribute('aria-label', `Copy link to ${words || 'this heading'}`);
      b.addEventListener('click', () => {
        put(`${win.location.href.replace(/#.*$/, '')}#${encodeURIComponent(h.id)}`).then(() => say('Link copied'), () => {});
      });
      h.append(b);
    }
    // The ids are new, so the browser found nothing at the address's # when the page opened: go there now.
    if (jumped || !win.location.hash) return;
    let want = '';
    try { want = decodeURIComponent(win.location.hash.slice(1)); } catch { return; }
    const to = doc.getElementById(want);
    if (heads.includes(to)) { jumped = true; to.scrollIntoView({ block: 'start', behavior: 'instant' }); }
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  // A redraw of the page (page.html draws a newer Save in place) brings new headings.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
}

export const HEADING_LINKS_SCRIPT = `(${bindHeadingLinks})(document, ${headingSlug}, ${anchorHeadings});`;
