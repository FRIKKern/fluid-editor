// Published-page access fixes for what a visitor typed into a block (page.html, exportPage). Ours, not read on the oracle.
// An Embed or Code block's <iframe> with no title gets one from its address's site ('Embedded content from codepen.io'),
// so a screen reader says more than 'frame'. A Code or Markdown block's pre, or a Markdown table, wider than its block
// becomes a named region (tabindex 0, 'Code' or 'Table') that scrolls sideways, so the keyboard can reach its hidden
// part; one that fits takes nothing. Below 768 px a wide Markdown table shows its rows as cards instead (table-cards.js).
// The check runs when the page is drawn, redrawn and resized. The editor never runs this. The same script also gives a
// printed page a QR code of its address at the end (print-qr.js), and a computer a Call or Copy card on a phone or email
// link (contact-links.js), a time written with a zone, or a full date, a note in the visitor's terms (local-times.js),
// and each Text or Markdown heading a '#' button that copies a link to it (heading-links.js). Then a block
// whose words would lie on the words of a block it starts inside is moved down, at every width (word-room.js).
import { TABLE_CARDS_CSS } from './table-cards.js';
import { PRINT_QR_SCRIPT } from './print-qr.js';
import { CONTACT_LINKS_SCRIPT } from './contact-links.js';
import { LOCAL_TIMES_SCRIPT } from './local-times.js';
import { HEADING_LINKS_SCRIPT } from './heading-links.js';
import { WORD_ROOM_SCRIPT } from './word-room.js';

export function bindPageA11y(doc, cardsCss) {
  const win = doc.defaultView;
  if (win.__pageA11y) return;
  win.__pageA11y = true;
  const CARDS = 'fe-table-cards';
  if (cardsCss) { const st = doc.createElement('style'); st.textContent = cardsCss; doc.head.append(st); }
  // Cards drop the table's own display, which some readers take as dropping the table: the roles keep it one.
  const keepRoles = (t) => {
    if (t.getAttribute('role')) return;
    t.setAttribute('role', 'table');
    for (const g of t.querySelectorAll(':scope > thead, :scope > tbody')) g.setAttribute('role', 'rowgroup');
    for (const r of t.rows) {
      r.setAttribute('role', 'row');
      for (const c of r.cells) c.setAttribute('role', c.tagName === 'TH' ? 'columnheader' : 'cell');
    }
  };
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
    const phone = win.matchMedia('(max-width: 767px)').matches;
    for (const t of doc.querySelectorAll('.sqs-block-code table, .sqs-block-markdown table')) {
      let wrap = t.parentElement;
      // Measured in its table form: a table that fits again on a turn of the phone goes back to rows.
      t.classList.remove(CARDS);
      if (phone && t.closest('.sqs-block-markdown') && t.offsetWidth > wrap.clientWidth + 1) {
        keepRoles(t);
        t.classList.add(CARDS);
        if (wrap.classList.contains('fe-table-scroll')) mark(wrap, false);
        continue;
      }
      if (!wrap.classList.contains('fe-table-scroll')) {
        if (t.offsetWidth <= wrap.clientWidth + 1) continue;
        // A table cannot scroll itself: a plain wrapper does, the table inside it keeps its own layout.
        const w = doc.createElement('div');
        w.className = 'fe-table-scroll';
        t.replaceWith(w);
        w.append(t);
        wrap = w;
      }
      mark(wrap, wrap.scrollWidth > wrap.clientWidth + 1, 'Table');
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
export const PAGE_A11Y_SCRIPT = `(${bindPageA11y})(document, ${JSON.stringify(TABLE_CARDS_CSS)});\n${PRINT_QR_SCRIPT}\n${CONTACT_LINKS_SCRIPT}\n${LOCAL_TIMES_SCRIPT}\n${HEADING_LINKS_SCRIPT}\n${WORD_ROOM_SCRIPT}`;
