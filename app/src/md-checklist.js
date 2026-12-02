// A published Markdown block's task boxes ('- [ ]', '- [x]') can be ticked by a visitor. Ours, inferred: not read on the
// oracle, whose boxes stay disabled; the markup keeps them disabled too (markdown.js), and only this script enables them.
// A press, Space or Enter ticks and unticks a box, a ticked item's words are struck through, and a line above the block's
// first checklist reads '2 of 5 done'. The ticks are kept in this browser per page and block, each by its item's words, so
// they come back after a reload or a newer Save drawn in place; Reset ticks under the count puts the page's own back.
// page.html, Preview and the exported page run this (with code-copy.js); the editor canvas keeps the boxes disabled.
// A Code block in Markdown mode draws the same boxes (render.js, codeOutput) and gets the same ticks; in a Code block only
// boxes the Markdown reader drew (disabled, in a list item) are taken, so an HTML-mode Code block's own checkbox is left alone.
// Self-contained, as it runs as page source.
export function bindMdChecklist(doc) {
  const win = doc.defaultView;
  if (win.__mdChecklist) return;
  win.__mdChecklist = true;
  const style = doc.createElement('style');
  style.textContent = '.md-check-done{text-decoration:line-through;opacity:.7}.md-check-bar{display:flex;gap:1em;align-items:baseline;margin:0 0 .5em;font-size:.85em}.md-check-count{margin:0}.md-check-reset{all:unset;cursor:pointer;text-decoration:underline}.md-check-reset:focus-visible{outline:2px solid currentColor;outline-offset:2px}';
  doc.head.append(style);
  const page = new win.URLSearchParams(win.location.search).get('page') || '';
  const keyOf = (block) => `fluid-editor:md-ticks:${win.location.pathname}?${page}:${block.id}`;
  const read = (k) => { try { return JSON.parse(win.localStorage.getItem(k)) || []; } catch { return []; } };
  const write = (k, v) => { try { if (v) win.localStorage.setItem(k, JSON.stringify(v)); else win.localStorage.removeItem(k); } catch { /* storage off: ticks last this visit */ } };
  const words = (li) => li.textContent.replace(/\s+/g, ' ').trim();
  const bind = (block) => {
    const code = block.classList.contains('sqs-block-code');
    const content = block.querySelector(code ? '.sqs-code-container' : '.sqs-block-content');
    if (!content || content.dataset.mdChecklist) return;
    const boxes = [...content.querySelectorAll(code ? 'li input[type=checkbox][disabled]' : 'li input[type=checkbox]')];
    if (!boxes.length) return;
    content.dataset.mdChecklist = '1';
    const key = keyOf(block), items = boxes.map((b) => b.closest('li')), said = items.map(words);
    const bar = doc.createElement('div');
    bar.className = 'md-check-bar';
    const count = doc.createElement('p');
    count.className = 'md-check-count';
    count.setAttribute('aria-live', 'polite');
    const reset = doc.createElement('button');
    reset.type = 'button';
    reset.className = 'md-check-reset';
    reset.textContent = 'Reset ticks';
    bar.append(count, reset);
    boxes[0].closest('ul, ol').before(bar);
    const show = () => {
      boxes.forEach((b, i) => items[i].classList.toggle('md-check-done', b.checked));
      count.textContent = `${boxes.filter((b) => b.checked).length} of ${boxes.length} done`;
    };
    const keep = () => write(key, boxes.map((b, i) => [said[i], b.checked]));
    // A stored tick holds where the item at that place still has the same words; a changed list keeps the rest as written.
    const stored = read(key);
    boxes.forEach((b, i) => {
      b.disabled = false;
      b.removeAttribute('disabled');
      const s = stored[i];
      if (Array.isArray(s) && s[0] === said[i]) b.checked = !!s[1];
      b.setAttribute('aria-label', said[i] || `Item ${i + 1}`);
      b.addEventListener('change', () => { show(); keep(); });
      // Space ticks a focused box on its own; Enter does here too.
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); b.click(); } });
    });
    reset.addEventListener('click', () => {
      for (const b of boxes) b.checked = b.defaultChecked;
      write(key, null);
      show();
    });
    show();
  };
  const upgrade = () => { for (const b of doc.querySelectorAll('.sqs-block-markdown, .sqs-block-code')) bind(b); };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const MD_CHECKLIST_SCRIPT = `(${bindMdChecklist})(document);`;
