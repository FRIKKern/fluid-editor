// A published Search Field finds words on its own page (ours: the oracle's search opens a results page, out of scope).
// Enter marks every match of the box's words in the page's sections with <mark class="fe-find">, scrolls to the first and
// says '3 results' or 'No results' in the polite status line under the box. With matches, Previous result and Next result
// buttons come beside the status; Enter, F3 or Next go to the next match and Shift+Enter, Shift+F3 or Previous to the one
// before, both wrapping round, and the status reads '2 of 3'. Escape, or emptying the box, takes the marks and the buttons
// away. Quick preview's dropdown (search-preview.js) reads the matches through win.__searchFind. The editor canvas keeps the box inert (standin-tiles.js searchHtml): only the published page (page.html,
// exportPage) runs this.
export function bindSearchFind(doc) {
  const win = doc.defaultView;
  if (win.__searchFind) return;
  let state = null; // { query, marks, at }
  const statusOf = (input) => input.closest('.search-block')?.querySelector('.search-status');
  const clear = () => {
    if (!state) return;
    state.steps?.remove();
    for (const m of state.marks) {
      const parent = m.parentNode;
      if (!parent) continue;
      parent.replaceChild(doc.createTextNode(m.textContent), m);
      parent.normalize();
    }
    state = null;
  };
  // The page's shown text nodes that hold the needle, in page order (the box itself and its dropdown are not read).
  const nodesWith = (needle) => {
    const root = doc.getElementById('page') || doc.body, nodes = [];
    const walker = doc.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const p = n.parentElement;
        if (!p || p.closest('script, style, textarea, select, .search-block, mark.fe-find')) return win.NodeFilter.FILTER_REJECT;
        if (!p.getClientRects().length) return win.NodeFilter.FILTER_REJECT; // a hidden menu or panel is not read
        return n.nodeValue.toLowerCase().includes(needle) ? win.NodeFilter.FILTER_ACCEPT : win.NodeFilter.FILTER_REJECT;
      },
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    return nodes;
  };
  const find = (query) => {
    const needle = query.toLowerCase(), marks = [];
    for (const n of nodesWith(needle)) {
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
  // One step forward (+1) or back (-1) through the marks, wrapping round; the status says where the visitor is.
  const step = (dir, status) => {
    const n = state.marks.length;
    show((state.at + dir + n) % n);
    if (status) status.textContent = `${state.at + 1} of ${n}`;
  };
  const live = (query) => state && state.query === query.toLowerCase() && state.marks.length && state.marks.every((m) => m.isConnected);
  // The Previous result and Next result buttons, made beside the status line once there are matches.
  const stepsFor = (input, status) => {
    const box = doc.createElement('span');
    box.className = 'search-steps';
    for (const [dir, label, text] of [[-1, 'Previous result', '\u2039'], [1, 'Next result', '\u203a']]) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'search-step';
      b.setAttribute('aria-label', label);
      b.textContent = text;
      b.addEventListener('click', () => { if (live(input.value.trim())) step(dir, status); });
      box.appendChild(b);
    }
    (status || input).after(box);
    return box;
  };
  const inputOf = (e) => {
    const t = e.target;
    if (t && t.matches?.('.search-block .search-step')) return t.closest('.search-block').querySelector('.search-input');
    return t && t.matches?.('.search-block .search-input') && !t.readOnly ? t : null;
  };
  // Quick preview (search-preview.js) lists the matches before any is marked, in the order find marks them, and sends a
  // pick back: go marks the box's words as Enter does and shows the k-th match, the status reading 'k of n'.
  win.__searchFind = {
    matches: (input, query) => {
      if (state) { clear(); const status = statusOf(input); if (status) status.textContent = ''; }
      const needle = query.toLowerCase(), out = [];
      for (const node of nodesWith(needle)) {
        const text = node.nodeValue.toLowerCase();
        for (let k = text.indexOf(needle); k >= 0; k = text.indexOf(needle, k + needle.length)) out.push({ node, at: k, length: needle.length });
      }
      return out;
    },
    go: (input, k) => {
      const query = input.value.trim(), status = statusOf(input);
      if (!query) return;
      if (!live(query)) {
        clear();
        state = { query: query.toLowerCase(), marks: find(query), at: -1, steps: null };
        if (state.marks.length) state.steps = stepsFor(input, status);
      }
      const n = state.marks.length;
      if (!n) { if (status) status.textContent = 'No results'; return; }
      show(Math.min(Math.max(k, 0), n - 1));
      if (status) status.textContent = `${state.at + 1} of ${n}`;
    },
    // A page opened from another page's 'Also on' list (search-pages.js, ?find=words) marks the words with no box of its
    // own and shows the first; it says how many it marked.
    mark: (query) => {
      clear();
      state = { query: query.toLowerCase(), marks: find(query), at: -1, steps: null };
      if (state.marks.length) show(0);
      return state.marks.length;
    },
  };
  doc.addEventListener('keydown', (e) => {
    const input = inputOf(e);
    if (!input) return;
    const status = statusOf(input);
    if (e.key === 'Escape') {
      if (e.target !== input) input.focus();
      clear();
      input.value = '';
      if (status) status.textContent = '';
      return;
    }
    if (e.target !== input || (e.key !== 'Enter' && e.key !== 'F3')) return;
    e.preventDefault();
    const query = input.value.trim();
    if (!query) { clear(); if (status) status.textContent = ''; return; }
    if (live(query)) {
      step(e.shiftKey ? -1 : 1, status);
      return;
    }
    clear();
    state = { query: query.toLowerCase(), marks: find(query), at: -1, steps: null };
    const n = state.marks.length;
    if (status) status.textContent = n ? `${n} result${n === 1 ? '' : 's'}` : 'No results';
    if (n) { show(0); state.steps = stepsFor(input, status); }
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
