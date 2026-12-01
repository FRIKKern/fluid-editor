// A published Search Field finds words on its own page (ours: the oracle's search opens a results page, out of scope).
// Enter marks every match of the box's words in the page's sections with <mark class="fe-find">, scrolls to the first and
// says '3 results' or 'No results' in the polite status line under the box; Enter again with the same words moves to the
// next match. Escape, or emptying the box, takes the marks away. The editor canvas keeps the box inert (standin-tiles.js
// searchHtml): only the published page (page.html, exportPage) runs this.
export function bindSearchFind(doc) {
  const win = doc.defaultView;
  if (win.__searchFind) return;
  win.__searchFind = true;
  let state = null; // { query, marks, at }
  const statusOf = (input) => input.closest('.search-block')?.querySelector('.search-status');
  const clear = () => {
    if (!state) return;
    for (const m of state.marks) {
      const parent = m.parentNode;
      if (!parent) continue;
      parent.replaceChild(doc.createTextNode(m.textContent), m);
      parent.normalize();
    }
    state = null;
  };
  const find = (query) => {
    const root = doc.getElementById('page') || doc.body, needle = query.toLowerCase(), nodes = [];
    const walker = doc.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const p = n.parentElement;
        if (!p || p.closest('script, style, textarea, select, .search-block, mark.fe-find')) return win.NodeFilter.FILTER_REJECT;
        if (!p.getClientRects().length) return win.NodeFilter.FILTER_REJECT; // a hidden menu or panel is not read
        return n.nodeValue.toLowerCase().includes(needle) ? win.NodeFilter.FILTER_ACCEPT : win.NodeFilter.FILTER_REJECT;
      },
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    const marks = [];
    for (const n of nodes) {
      let node = n;
      for (let k = node.nodeValue.toLowerCase().indexOf(needle); k >= 0; k = node.nodeValue.toLowerCase().indexOf(needle)) {
        const hit = node.splitText(k), rest = hit.splitText(needle.length), mark = doc.createElement('mark');
        mark.className = 'fe-find';
        hit.parentNode.replaceChild(mark, hit);
        mark.appendChild(hit);
        marks.push(mark);
        node = rest;
      }
    }
    return marks;
  };
  const show = (k) => {
    state.marks.forEach((m, i) => m.classList.toggle('is-current', i === k));
    state.at = k;
    state.marks[k].scrollIntoView({ block: 'center', inline: 'nearest' });
  };
  const inputOf = (e) => { const t = e.target; return t && t.matches?.('.search-block .search-input') && !t.readOnly ? t : null; };
  doc.addEventListener('keydown', (e) => {
    const input = inputOf(e);
    if (!input) return;
    const status = statusOf(input);
    if (e.key === 'Escape') {
      clear();
      input.value = '';
      if (status) status.textContent = '';
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const query = input.value.trim();
    if (!query) { clear(); if (status) status.textContent = ''; return; }
    if (state && state.query === query.toLowerCase() && state.marks.length && state.marks.every((m) => m.isConnected)) {
      show((state.at + 1) % state.marks.length);
      return;
    }
    clear();
    state = { query: query.toLowerCase(), marks: find(query), at: -1 };
    const n = state.marks.length;
    if (status) status.textContent = n ? `${n} result${n === 1 ? '' : 's'}` : 'No results';
    if (n) show(0);
  });
  doc.addEventListener('input', (e) => {
    const input = inputOf(e);
    if (!input || input.value.trim()) return;
    clear();
    const status = statusOf(input);
    if (status) status.textContent = '';
  });
}
export const SEARCH_FIND_SCRIPT = `(${bindSearchFind})(document);`;
