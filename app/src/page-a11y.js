import { TABLE_CARDS_SCRIPT } from './table-cards.js';

// Published-page access fixes for what a visitor typed into a block (page.html, exportPage). Ours, not read on the oracle.
// An Embed or Code block's <iframe> with no title gets one from its address's site ('Embedded content from codepen.io'),
// so a screen reader says more than 'frame'. A Code or Markdown block's pre, or a Markdown table, wider than its block
// becomes a named region (tabindex 0, 'Code' or 'Table') that scrolls sideways, so the keyboard can reach its hidden
// part; one that fits takes nothing. The check runs when the page is drawn, redrawn and resized. The editor never runs this.
export function bindPageA11y(doc) {
  const win = doc.defaultView;
  if (win.__pageA11y) return;
  win.__pageA11y = true;
  const BOX = 'fe-scrollbox';
  const mark = (el, wide, name) => {
    if (wide) {
      el.classList.add(BOX);
      el.tabIndex = 0;
      el.setAttribute('role', 'region');
      el.setAttribute('aria-label', name);
    } else if (el.classList.contains(BOX)) {
      el.scrollLeft = 0;
      el.classList.remove(BOX);
      for (const a of ['tabindex', 'role', 'aria-label']) el.removeAttribute(a);
    }
  };
  const run = () => {
    for (const f of doc.querySelectorAll('.sqs-block-embed iframe, .sqs-block-code iframe, .sqs-block-markdown iframe')) {
      if ((f.getAttribute('title') || '').trim()) continue;
      let host = '';
      try { const u = new URL(f.getAttribute('src') || '', doc.baseURI); if (/^https?:$/.test(u.protocol)) host = u.hostname.replace(/^www\./, ''); } catch {}
      f.setAttribute('title', host ? `Embedded content from ${host}` : 'Embedded content');
    }
    for (const pre of doc.querySelectorAll('.sqs-block-code pre, .sqs-block-markdown pre')) {
      // A box that is already a scroller measures itself; one still clipped (overflow hidden) measures the same way.
      mark(pre, pre.scrollWidth > pre.clientWidth + 1, 'Code');
    }
    for (const t of doc.querySelectorAll('.sqs-block-code table, .sqs-block-markdown table')) {
      let wrap = t.parentElement;
      if (!wrap.classList.contains('fe-table-scroll')) {
        if (t.offsetWidth <= wrap.clientWidth + 1) continue;
        // A table cannot scroll itself: a plain wrapper does, the table inside it keeps its own layout.
        const w = doc.createElement('div');
        w.className = 'fe-table-scroll';
        t.replaceWith(w);
        w.append(t);
        wrap = w;
      }
      // A wide labelled Markdown table turns its rows into cards on a phone (table-cards.js): measured without them.
      const cards = 'fe-table-cards';
      wrap.classList.remove(cards);
      const wide = wrap.scrollWidth > wrap.clientWidth + 1;
      mark(wrap, wide, 'Table');
      if (wide && t.closest('.sqs-block-markdown') && t.querySelector('td[data-label]')) wrap.classList.add(cards);
    }
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
}
export const PAGE_A11Y_SCRIPT = `(${bindPageA11y})(document);${TABLE_CARDS_SCRIPT}`;
