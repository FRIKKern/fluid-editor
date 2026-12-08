import { SEARCH_RECENT_SCRIPT } from './search-recent.js';
import { searchStem } from './search-stem.js';
import { SEARCH_SUGGEST_SCRIPT } from './search-suggest.js';
// A published Search Field finds words on its own page (ours: the oracle's search opens a results page, out of scope).
// Enter marks every match of the box's words in the page's sections with <mark class="fe-find">, scrolls to the first and
// says '3 results' or 'No results' in the polite status line under the box. With matches, Previous result and Next result
// buttons come beside the status; Enter, F3 or Next go to the next match and Shift+Enter, Shift+F3 or Previous to the one
// before, both wrapping round, and the status reads '2 of 3'. Escape, or emptying the box, takes the marks and the buttons
// away. Quick preview's dropdown (search-preview.js) reads the matches through win.__searchFind. The editor canvas keeps the box inert (standin-tiles.js searchHtml): only the published page (page.html,
// exportPage) runs this. Text one press away is read too: a closed accordion item's description and a Menu block's other
// menus, an Audio block's closed transcript and a folded Markdown alert. Stepping to a match there opens that item (one at a time, as a press on its title) or picks that menu's tab;
// clearing the marks puts every item and tab back as the visitor left them. Other hidden text (a closed popup, a part a
// phone layout hides) is not read. A word's other forms are found too, in the page's language (search-stem.js, passed in as
// stem): the letter-by-letter matches come first, then the other forms, each marked whole ('shoe' marks 'shoes').
export function bindSearchFind(doc, stem) {
  const win = doc.defaultView;
  if (win.__searchFind) return;
  let state = null; // { query, marks, at, steps, undo }
  const setOpen = (li, on) => {
    if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
    li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
  };
  const itemsOf = (ul) => [...ul.children].filter((li) => li.matches('.accordion-item'));
  const pickMenu = (block, k) => {
    const tabs = [...block.querySelectorAll('.menu-selects .menu-select-labels')], menus = [...block.querySelectorAll('.menus > .menu')];
    tabs.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      if (t.hasAttribute('role')) { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; }
    });
    menus.forEach((m, i) => { m.hidden = i !== k; });
  };
  // The hidden containers that are read: closed tells it is shut, anchor is the part that must be drawn for it to count,
  // group is what save snapshots (its restore runs on clear) and open shows it.
  const REVEAL = [
    {
      at: '.accordion-item > .accordion-item__dropdown',
      closed: (c) => !c.parentElement.hasAttribute('data-is-open'),
      anchor: (c) => c.parentElement.querySelector('.accordion-item__click-target'),
      group: (c) => c.parentElement.parentElement,
      save: (ul) => { const was = itemsOf(ul).filter((li) => li.hasAttribute('data-is-open')); return () => { for (const li of itemsOf(ul)) setOpen(li, was.includes(li)); }; },
      open: (c) => {
        const li = c.parentElement, ul = li.parentElement;
        if (ul.dataset.shouldAllowMultipleOpenItems !== 'true') for (const o of itemsOf(ul)) if (o !== li) setOpen(o, false);
        setOpen(li, true);
      },
    },
    {
      at: '.menu-block .menus > .menu',
      closed: (c) => c.hidden,
      anchor: (c) => c.closest('.menu-block'),
      group: (c) => c.closest('.menu-block'),
      save: (block) => { const k = [...block.querySelectorAll('.menus > .menu')].findIndex((m) => !m.hidden); return () => pickMenu(block, k); },
      open: (c) => pickMenu(c.closest('.menu-block'), [...c.parentElement.children].indexOf(c)),
    },
    // An Audio block's closed transcript (audio-transcript.js): open as a press on its Transcript button.
    // A folded Markdown alert (md-alert-fold.js): open as a press on its title row.
    { at: 'details.fe-alert-fold > .fe-callout-body', closed: (c) => !c.parentElement.open, anchor: (c) => c.parentElement.querySelector('summary'), group: (c) => c.parentElement, save: (d) => { const was = d.open; return () => { d.open = was; }; }, open: (c) => { c.parentElement.open = true; } },
    { at: '.audio-transcript > .audio-tr-text', closed: (c) => c.hidden, anchor: (c) => c.previousElementSibling, group: (c) => c, save: (c) => { const was = c.hidden; return () => { c.hidden = was; c.previousElementSibling?.setAttribute('aria-expanded', String(!was)); }; }, open: (c) => { c.hidden = false; c.previousElementSibling?.setAttribute('aria-expanded', 'true'); } },
  ];
  // An undrawn element is read when the first hidden thing above it is a shut container of the table whose anchor is drawn.
  const revealable = (el, root) => {
    for (let e = el; e && e !== root; e = e.parentElement) {
      const row = REVEAL.find((r) => e.matches(r.at));
      if (row && row.closed(e)) return row.anchor(e)?.getClientRects().length > 0;
      if (e.hidden || win.getComputedStyle(e).display === 'none') return false;
    }
    return false;
  };
  const reveal = (mark) => {
    const shut = [];
    for (let e = mark.parentElement; e; e = e.parentElement) {
      const row = REVEAL.find((r) => e.matches(r.at));
      if (row && row.closed(e)) shut.unshift([row, e]);
    }
    for (const [row, c] of shut) {
      const group = row.group(c), undo = (state.undo ||= new Map());
      if (!undo.has(group)) undo.set(group, row.save(group));
      row.open(c);
    }
  };
  const statusOf = (input) => input.closest('.search-block')?.querySelector('.search-status');
  const clear = () => {
    if (!state) return;
    state.steps?.remove();
    if (state.undo) for (const put of [...state.undo.values()].reverse()) put();
    for (const m of state.marks) {
      const parent = m.parentNode;
      if (!parent) continue;
      parent.replaceChild(doc.createTextNode(m.textContent), m);
      parent.normalize();
    }
    state = null;
  };
  // The page's shown text nodes, in page order (the box itself and its dropdown are not read), and those one press away
  // (REVEAL).
  const readable = () => {
    const root = doc.getElementById('page') || doc.body, nodes = [];
    const walker = doc.createTreeWalker(root, win.NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const p = n.parentElement;
        if (!p || p.closest('script, style, textarea, select, .search-block, mark.fe-find')) return win.NodeFilter.FILTER_REJECT;
        if (!p.getClientRects().length && !revealable(p, root)) return win.NodeFilter.FILTER_REJECT; // other hidden text is not read
        return win.NodeFilter.FILTER_ACCEPT;
      },
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    return nodes;
  };
  // Every match of the query, [{ node, at, length, exact }]: the exact ones in page order, then the other forms in page order.
  const hitsOf = (query) => {
    const lang = doc.documentElement.lang, all = [];
    for (const node of readable()) for (const h of stem.hitsIn(node.nodeValue, query, lang)) all.push({ node, ...h });
    return [...all.filter((h) => h.exact), ...all.filter((h) => !h.exact)];
  };
  // Marks the hits, each text node's from its end so the earlier places stay put; the marks come in the hits' order.
  const find = (query) => {
    const hits = hitsOf(query), byNode = new Map();
    for (const h of hits) { if (!byNode.has(h.node)) byNode.set(h.node, []); byNode.get(h.node).push(h); }
    for (const [node, list] of byNode) {
      for (const h of [...list].sort((a, b) => b.at - a.at)) {
        const hit = node.splitText(h.at), mark = doc.createElement('mark');
        hit.splitText(h.length);
        mark.className = 'fe-find';
        hit.parentNode.replaceChild(mark, hit);
        mark.appendChild(hit);
        h.mark = mark;
      }
    }
    return hits.map((h) => h.mark);
  };
  const show = (k) => {
    state.marks.forEach((m, i) => m.classList.toggle('is-current', i === k));
    state.at = k;
    reveal(state.marks[k]);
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
  // A search with matches is told to its listeners (search-recent.js keeps it among the visitor's recent searches).
  const found = (query) => doc.dispatchEvent(new win.CustomEvent('fe-search-found', { detail: query }));
  // One with none is told too (search-suggest.js offers 'Did you mean shoes?').
  const none = (input, query) => doc.dispatchEvent(new win.CustomEvent('fe-search-none', { detail: { input, query } }));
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
      return hitsOf(query);
    },
    go: (input, k) => {
      const query = input.value.trim(), status = statusOf(input);
      if (!query) return;
      if (!live(query)) {
        clear();
        state = { query: query.toLowerCase(), marks: find(query), at: -1, steps: null };
        if (state.marks.length) { state.steps = stepsFor(input, status); found(query); }
      }
      const n = state.marks.length;
      if (!n) { if (status) status.textContent = 'No results'; none(input, query); return; }
      show(Math.min(Math.max(k, 0), n - 1));
      if (status) status.textContent = `${state.at + 1} of ${n}`;
    },
    // A page opened from another page's 'Also on' list (search-pages.js, ?find=words) marks the words with no box of its
    // own and shows the first; it says how many it marked.
    mark: (query) => {
      clear();
      if (typeof query !== 'string' || !query.trim()) return 0;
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
    if (n) { show(0); state.steps = stepsFor(input, status); found(query); } else none(input, query);
  });
  doc.addEventListener('input', (e) => {
    const input = inputOf(e);
    if (!input || input.value.trim()) return;
    clear();
    const status = statusOf(input);
    if (status) status.textContent = '';
  });
}
export const SEARCH_FIND_SCRIPT = `(${bindSearchFind})(document, (${searchStem})());${SEARCH_RECENT_SCRIPT}${SEARCH_SUGGEST_SCRIPT}`;
