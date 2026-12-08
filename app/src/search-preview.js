// A published Search Field's Quick preview (Design > Behavior, on by default: 'A dropdown under the search block will allow a
// quicker access to the search results'). Ours: the oracle's search opens a results page, out of scope. Two or more letters
// typed in a box whose block carries data-preview="true" list up to 6 matches on the page in a listbox under it, each the
// words around the match with the match in bold and the heading or section it sits under. ArrowDown and ArrowUp move
// through the list (aria-activedescendant on the box), Enter or a press goes to that match and marks it as Enter does
// (search-find.js, whose matching this reads through win.__searchFind), Escape closes the list. Preview off: Enter only.
export function bindSearchPreview(doc) {
  const win = doc.defaultView;
  if (win.__searchPreview) return;
  win.__searchPreview = true;
  const MAX = 6, AROUND = 32;
  let open = null, made = 0; // open: { input, list, at }
  const inputOf = (t) => (t && t.matches?.('.search-block[data-preview="true"] .search-input') && !t.readOnly ? t : null);
  const close = () => {
    if (!open) return;
    open.list.remove();
    open.input.setAttribute('aria-expanded', 'false');
    open.input.removeAttribute('aria-activedescendant');
    open = null;
  };
  // The heading with or nearest before the match in its section, else the section's place on the page.
  const placeOf = (node) => {
    const sec = node.parentElement.closest('section');
    if (!sec) return '';
    let h = null;
    for (const c of sec.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      if (c.contains(node)) { h = c; break; }
      if (!(c.compareDocumentPosition(node) & win.Node.DOCUMENT_POSITION_FOLLOWING)) break;
      h = c;
    }
    const words = h && h.textContent.replace(/\s+/g, ' ').trim();
    if (words) return words;
    const all = [...doc.querySelectorAll('section[data-section-id]')];
    return `Section ${all.indexOf(sec) + 1}`;
  };
  // The words around the match, cut at a space, with an ellipsis where the text goes on.
  const optionFor = (hit, k) => {
    const text = hit.node.nodeValue, end = hit.at + hit.length;
    let from = Math.max(0, hit.at - AROUND), to = Math.min(text.length, end + AROUND);
    if (from > 0) { const sp = text.indexOf(' ', from); if (sp >= 0 && sp < hit.at) from = sp + 1; }
    if (to < text.length) { const sp = text.lastIndexOf(' ', to); if (sp >= end) to = sp; }
    if (from < hit.at && /[\uDC00-\uDFFF]/.test(text[from])) from++;
    if (to > end && /[\uD800-\uDBFF]/.test(text[to - 1])) to--;
    const o = doc.createElement('li'), line = doc.createElement('span'), b = doc.createElement('b'), place = doc.createElement('span');
    o.id = `${open.list.id}-${k}`;
    o.className = 'search-option';
    o.setAttribute('role', 'option');
    o.setAttribute('aria-selected', 'false');
    line.className = 'search-option-text';
    b.textContent = text.slice(hit.at, end);
    line.append(`${from > 0 ? '…' : ''}${text.slice(from, hit.at)}`, b, `${text.slice(end, to)}${to < text.length ? '…' : ''}`);
    place.className = 'search-option-place';
    place.textContent = placeOf(hit.node);
    o.append(line, place);
    o.addEventListener('mousedown', (e) => e.preventDefault()); // the box keeps focus
    o.addEventListener('click', () => pick(k));
    return o;
  };
  const activate = (k) => {
    open.at = k;
    [...open.list.children].forEach((o, i) => o.setAttribute('aria-selected', String(i === k)));
    const o = open.list.children[k];
    open.input.setAttribute('aria-activedescendant', o.id);
    o.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const pick = (k) => {
    const input = open.input;
    close();
    win.__searchFind?.go(input, k);
  };
  const listFor = (input) => {
    close();
    const query = input.value.trim(), api = win.__searchFind;
    if (!api || query.length < 2) return;
    const hits = api.matches(input, query).slice(0, MAX);
    if (!hits.length) return;
    const list = doc.createElement('ul');
    list.id = `search-preview-${++made}`;
    list.className = 'search-preview';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Search results');
    open = { input, list, at: -1 };
    hits.forEach((h, k) => list.appendChild(optionFor(h, k)));
    input.after(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'true');
  };
  doc.addEventListener('input', (e) => { const input = inputOf(e.target); if (input) listFor(input); });
  // Capture: the list takes its keys before search-find.js's Enter and Escape.
  doc.addEventListener('keydown', (e) => {
    if (!open || e.target !== open.input) return;
    const n = open.list.children.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activate(e.key === 'ArrowDown' ? (open.at + 1) % n : (open.at <= 0 ? n : open.at) - 1);
    } else if (e.key === 'Enter' && open.at >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      pick(open.at);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    } else if (e.key === 'Enter' || e.key === 'F3' || e.key === 'Tab') close();
  }, true);
  doc.addEventListener('focusout', (e) => { if (open && e.target === open.input) close(); });
}
export const SEARCH_PREVIEW_SCRIPT = `(${bindSearchPreview})(document);`;
