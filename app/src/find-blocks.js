// Find on the canvas (ours, not read on the oracle): Cmd+F (Ctrl+F off a Mac) with no field focused and no text being
// written opens a bar at the top of the canvas. Typing looks through the page's blocks' words (Text, Button labels,
// Accordion titles, Quote, Markdown and Code text) and reads "1 of 3", the first match selected and its section
// scrolled into view. Enter or Cmd+G go to the next, Shift+Enter or Cmd+Shift+G to the previous, round the ends.
// Escape closes the bar and keeps the block selected. A Code or Markdown editor keeps its own Cmd+F (code-find.js).
import { quoteOf } from './render.js';

// The words a block holds for Find; a stack's children are blocks of their own.
export function findText(b, words) {
  if (b.type === 'text' || b.textHtml != null) return words(b);
  if (b.type === 'button') return b.label || '';
  if (b.type === 'accordion') return (b.items || []).map((it) => it.title || '').join(' ');
  if (b.standin === 'quote') { const q = quoteOf(b); return `${q.quote} ${q.source || ''}`; }
  if (b.type === 'markdown') return b.text || '';
  if (b.type === 'code') return b.html || '';
  return '';
}

// Every block holding q (any case), in page order: section by section, a stack's children after it.
export function findBlocks(model, q, words) {
  const needle = q.trim().toLowerCase(), out = [];
  if (!needle) return out;
  for (const s of model.sections || []) {
    for (const b of s.blocks || []) {
      for (const x of [b, ...(b.children || [])]) if (findText(x, words).toLowerCase().includes(needle)) out.push({ sid: s.id, bid: x.id });
    }
  }
  return out;
}

export const isFindKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.code === 'KeyF';
const isNextKey = (e) => (e.metaKey || e.ctrlKey) && !e.altKey && e.code === 'KeyG';

// stage: the element the bar goes in; ed: { model(), words, select(sid, bid), reveal(sid), back() }.
export function blockFind(stage, ed) {
  let bar = null, hits = [], at = 0;
  const box = () => bar.querySelector('input');
  const count = () => bar.querySelector('.find-blocks-count');
  function show() {
    count().textContent = !box().value.trim() ? '' : hits.length ? `${at + 1} of ${hits.length}` : 'No results';
    if (!hits.length) return;
    const h = hits[at];
    ed.select(h.sid, h.bid);
    ed.reveal(h.sid);
  }
  function search() { hits = findBlocks(ed.model(), box().value, ed.words); at = 0; show(); }
  function step(by) {
    if (!hits.length) return;
    at = (at + by + hits.length) % hits.length;
    show();
  }
  function close() {
    if (!bar) return;
    bar.remove();
    bar = null; hits = [];
    ed.back();
  }
  function open() {
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'find-blocks';
      bar.setAttribute('role', 'search');
      bar.setAttribute('aria-label', 'Find blocks');
      bar.innerHTML = '<input type="text" aria-label="Find on page" placeholder="Find" spellcheck="false"><span class="find-blocks-count" role="status" aria-live="polite"></span>';
      box().addEventListener('input', search);
      bar.addEventListener('keydown', (e) => {
        // The bar's keys are its own: none reaches the canvas's shortcuts.
        e.stopPropagation();
        if (e.key === 'Escape') { e.preventDefault(); close(); return; }
        if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); return; }
        if (isNextKey(e)) { e.preventDefault(); step(e.shiftKey ? -1 : 1); return; }
        if (isFindKey(e)) { e.preventDefault(); box().select(); }
      });
      stage.append(bar);
    }
    box().focus();
    box().select();
  }
  return { open, close, isOpen: () => !!bar };
}
