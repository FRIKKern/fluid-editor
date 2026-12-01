// Heading links on the published page and in Export HTML (ours, not read on the oracle). Each h1 to h4 of a Text or
// Markdown block gets a quiet '#' button after its words, shown while the pointer is on the heading or the button has
// the keyboard focus, named 'Copy link to <heading>'. A heading with no id first gets one, made as the Markdown checker
// makes heading ids (md-anchor-check.js), so a link written by hand lands on it. A press copies the page's address
// ending #<id> and says Link copied for 2 s; the address bar stays as it was. A heading scrolled to stops below a fixed
// header. The site header and footer, accordion titles, the editor's canvas and Preview get no button; print leaves it
// out. page-a11y.js appends HEADING_LINKS_SCRIPT, so both functions are self-contained: they are written into the page.

// A heading's id: lower case, marks dropped, spaces as '-' ('Our Team!' is our-team), 'section' when nothing is left;
// a taken id gets -2, -3, … The id it gives is added to taken.
export function headingSlug(text, taken) {
  const base = String(text || '').toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-') || 'section';
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

export function bindHeadingLinks(doc, headingSlug) {
  const win = doc.defaultView;
  if (win.__headingLinks || doc.body.classList.contains('is-preview')) return;
  // The editor's canvas and Preview draw the page in its frame.
  try { if (win.frameElement && win.frameElement.id === 'site-frame') return; } catch {}
  win.__headingLinks = true;
  const BTN = 'fe-hlink';
  const st = doc.createElement('style');
  st.textContent = `.${BTN}{margin:0 0 0 .3em;padding:0 .15em;border:0;background:none;color:inherit;font:inherit;font-size:.75em;line-height:1;vertical-align:baseline;cursor:pointer;opacity:0;transition:opacity .15s}`
    + `.fe-hlinked:hover>.${BTN}{opacity:.55}.${BTN}:hover{opacity:1}.${BTN}:focus-visible{opacity:1;outline:2px solid currentColor;outline-offset:2px}`
    + `.fe-hlinked{scroll-margin-top:calc(var(--header-fixed-top-offset, 0px) + 8px)}`
    + `@media (hover:none){.${BTN}{opacity:.4}}@media (prefers-reduced-motion:reduce){.${BTN}{transition:none}}`
    + `@media print{.${BTN}{display:none!important}}`
    + '.fe-hlink-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';
  doc.head.append(st);
  const SKIP = 'header, footer, #footer-sections, .site-header, .accordion-items-container';
  const named = new Set(); // ids this script gave, which the address's #… could not find on load
  const run = () => {
    let taken = null;
    for (const h of doc.querySelectorAll('.sqs-block-html :is(h1,h2,h3,h4), .sqs-block-markdown :is(h1,h2,h3,h4)')) {
      if (h.querySelector(`:scope > .${BTN}`) || h.closest(SKIP)) continue;
      const words = h.textContent.replace(/\s+/g, ' ').trim();
      if (!words) continue;
      if (!h.id) {
        taken = taken || new Set([...doc.querySelectorAll('[id]')].map((e) => e.id));
        h.id = headingSlug(words, taken);
        named.add(h.id);
      }
      h.classList.add('fe-hlinked');
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = BTN;
      b.textContent = '#';
      b.setAttribute('aria-label', `Copy link to ${words}`);
      h.append(b);
    }
  };
  let say = null, timer = 0;
  const tell = (text) => {
    if (!say || !say.isConnected) {
      say = doc.createElement('span');
      say.className = 'fe-hlink-say';
      say.setAttribute('role', 'status');
      say.setAttribute('aria-live', 'polite');
      doc.body.append(say);
    }
    say.textContent = text;
    win.clearTimeout(timer);
    timer = win.setTimeout(() => { say.textContent = ''; }, 2000);
  };
  // Without the clipboard API (an export opened in an old browser), a hidden textarea and execCommand.
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const back = doc.activeElement, t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { ok = false; }
    t.remove(); back?.focus?.();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.(`.${BTN}`);
    const h = b && b.parentElement;
    if (!h || !h.id) return;
    e.preventDefault();
    const url = `${win.location.href.split('#')[0]}#${h.id}`;
    put(url).then(() => tell('Link copied'), () => tell('Link not copied'));
  });
  run();
  // An address ending #<id> of a heading that had no id when the page opened: the browser found nothing to go to.
  const hash = (() => { try { return decodeURIComponent(win.location.hash.slice(1)); } catch { return ''; } })();
  if (hash && named.has(hash)) { const el = doc.getElementById(hash); if (el) win.requestAnimationFrame(() => el.scrollIntoView()); }
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
}

export const HEADING_LINKS_SCRIPT = `(${bindHeadingLinks})(document, ${headingSlug});`;
