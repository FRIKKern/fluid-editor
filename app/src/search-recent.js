// A published Search Field's recent searches (ours: the oracle's search opens a results page, out of scope). A press of /
// outside a text field puts the focus in the page's first Search Field. With the box focused and empty, a listbox under it
// (the look and keys of Quick preview, search-preview.js) offers the visitor's last five searches on this site, newest
// first: ArrowDown and ArrowUp move through it, Enter or a press runs that search as Enter in the box does (search-find.js,
// through win.__searchFind.go), Delete removes the row under the keys, Escape closes it, and a Clear row at its foot empties
// it. A search that found something joins the list (search-find.js tells of it with an fe-search-found event); the list is
// kept in this browser's localStorage. Quick preview's list needs two letters typed, so the two never show together.
export function bindSearchRecent(doc) {
  const win = doc.defaultView;
  if (win.__searchRecent) return;
  win.__searchRecent = true;
  const KEY = 'fluid-editor:search-recent', MAX = 5;
  let open = null, made = 0; // open: { input, list, at }
  const read = () => {
    try { const v = JSON.parse(win.localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter((q) => typeof q === 'string' && q).slice(0, MAX) : []; } catch { return []; }
  };
  const write = (list) => { try { if (list.length) win.localStorage.setItem(KEY, JSON.stringify(list)); else win.localStorage.removeItem(KEY); } catch { /* storage off: the list lives no longer than the page */ } };
  const inputOf = (t) => (t && t.matches?.('.search-block .search-input') && !t.readOnly ? t : null);
  const close = () => {
    if (!open) return;
    open.list.remove();
    open.input.setAttribute('aria-expanded', 'false');
    open.input.removeAttribute('aria-activedescendant');
    open = null;
  };
  const rows = () => (open ? [...open.list.children] : []);
  const activate = (k) => {
    open.at = k;
    rows().forEach((o, i) => o.setAttribute('aria-selected', String(i === k)));
    const o = rows()[k];
    if (!o) { open.input.removeAttribute('aria-activedescendant'); return; }
    open.input.setAttribute('aria-activedescendant', o.id);
    o.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const run = (query) => {
    const input = open.input;
    close();
    input.value = query;
    win.__searchFind?.go(input, 0);
  };
  const clearAll = () => { const input = open.input; write([]); close(); input.focus(); };
  const remove = (k) => {
    const list = read(), input = open.input, at = open.at;
    list.splice(k, 1);
    write(list);
    show(input);
    if (open) activate(Math.min(at, list.length - 1));
  };
  const rowFor = (id, text, cls, onPick) => {
    const o = doc.createElement('li');
    o.id = id;
    o.className = `search-option ${cls}`;
    o.setAttribute('role', 'option');
    o.setAttribute('aria-selected', 'false');
    o.textContent = text;
    o.addEventListener('mousedown', (e) => e.preventDefault()); // the box keeps focus
    o.addEventListener('click', onPick);
    return o;
  };
  const show = (input) => {
    close();
    const recent = read();
    if (!recent.length || input.value.trim() || doc.activeElement !== input) return;
    const list = doc.createElement('ul');
    list.id = `search-recent-${++made}`;
    list.className = 'search-preview search-recent';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Recent searches');
    open = { input, list, at: -1 };
    recent.forEach((q, k) => list.appendChild(rowFor(`${list.id}-${k}`, q, 'search-recent-item', () => run(q))));
    list.appendChild(rowFor(`${list.id}-clear`, 'Clear', 'search-recent-clear', clearAll));
    input.after(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'true');
  };
  // search-find.js tells of a search with matches: it goes first, once.
  doc.addEventListener('fe-search-found', (e) => {
    const q = String(e.detail || '').trim();
    if (!q) return;
    write([q, ...read().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, MAX));
  });
  doc.addEventListener('focusin', (e) => { const input = inputOf(e.target); if (input) show(input); });
  doc.addEventListener('focusout', (e) => { if (open && e.target === open.input) close(); });
  doc.addEventListener('input', (e) => { const input = inputOf(e.target); if (input) show(input); });
  // / outside a text field goes to the page's first Search Field.
  doc.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target;
    if (t && (t.isContentEditable || t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]'))) return;
    const input = [...doc.querySelectorAll('.search-block .search-input')].find((i) => !i.readOnly && !i.disabled && i.getClientRects().length);
    if (!input) return;
    e.preventDefault();
    input.focus();
  });
  // Capture: the list takes its keys before search-find.js's Enter and Escape.
  doc.addEventListener('keydown', (e) => {
    if (!open || e.target !== open.input) return;
    const n = rows().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      activate(e.key === 'ArrowDown' ? (open.at + 1) % n : (open.at <= 0 ? n : open.at) - 1);
    } else if (e.key === 'Enter' && open.at >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const o = rows()[open.at];
      if (o.classList.contains('search-recent-clear')) clearAll(); else run(read()[open.at]);
    } else if (e.key === 'Delete' && open.at >= 0 && open.at < n - 1) {
      e.preventDefault();
      remove(open.at);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    } else if (e.key === 'Tab') close();
  }, true);
}
export const SEARCH_RECENT_SCRIPT = `(${bindSearchRecent})(document);`;
