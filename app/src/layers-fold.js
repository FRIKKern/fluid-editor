// A stack's row in Layers folds its blocks away (ours, not read on the oracle). A disclosure arrow before the stack's icon,
// or ArrowLeft on the focused row, hides its child rows and the row reads its count ('Stack, 3 blocks'); ArrowRight or a
// second press opens it. The folds last while Layers is open and as Previous/Next section walk the page, then reset.
// While the Filter box holds words a stack with a matching child shows it, folded or not; a selected child opens its stack.
// Nothing in the page changes: no undo step.
import { shownRows, matchRow } from './layers-filter.js';

const ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const blocksWord = (n) => `${n} block${n === 1 ? '' : 's'}`;

// Whether a folded stack shows its blocks anyway: a child the words match, or a selected child.
const opened = (rows, id, words) => rows.some((r) => r.kidOf === id && (r.on || (words.length && matchRow(r, words))));

// A stack's child count and whether it is opened, read from rows. Asking opened() and counting with filter() for each row
// read every row again, so a folded stack of 5,000 blocks with a word in the Filter box took about 5 s (20,000: 70 s).
// Plain rows (an array of plain objects whose fields are their own values, the words an array of strings) are read once
// into maps, on the first question; anything else is read row by row as before, so getters and toString run as they did.
const ARRAY = Array.prototype, { some, filter, every, [Symbol.iterator]: values } = ARRAY;
const species = Object.getOwnPropertyDescriptor(Array, Symbol.species).get;
const FIELDS = ['kidOf', 'on', 'label', 'type', 'hay'], TEXT = new Set(['label', 'type', 'hay']);
const primitive = (v) => v === null || (typeof v !== 'object' && typeof v !== 'function');
// An array of its own data values, each passing ok, with Array's own methods: no holes, getters or added keys.
const plainList = (a, ok) => {
  if (!Array.isArray(a) || Object.getPrototypeOf(a) !== ARRAY || Reflect.ownKeys(a).length !== a.length + 1) return false;
  if (ARRAY.some !== some || ARRAY.filter !== filter || ARRAY.every !== every || ARRAY[Symbol.iterator] !== values
    || ARRAY.constructor !== Array || Object.getOwnPropertyDescriptor(Array, Symbol.species).get !== species) return false;
  for (let i = 0; i < a.length; i++) {
    const d = Object.getOwnPropertyDescriptor(a, i);
    if (!d || !('value' in d) || !ok(d.value)) return false;
  }
  return true;
};
// A row whose fields are its own values (or missing, with nothing inherited), its words primitives.
const plainRow = (r) => {
  if (typeof r !== 'object' || r === null) return false;
  const proto = Object.getPrototypeOf(r);
  if (proto !== Object.prototype && proto !== null) return false;
  return FIELDS.every((k) => {
    const d = Object.getOwnPropertyDescriptor(r, k);
    if (!d) return proto === null || !(k in Object.prototype);
    return 'value' in d && (!TEXT.has(k) || primitive(d.value));
  });
};
function stacksOf(rows, words) {
  if (!plainList(rows, plainRow) || !plainList(words, (w) => typeof w === 'string')) {
    return { kids: (id) => rows.filter((r) => r.kidOf === id).length, opened: (id) => opened(rows, id, words) };
  }
  let count = null, open = null;
  return {
    kids(id) {
      if (!count) { count = new Map(); for (const r of rows) count.set(r.kidOf, (count.get(r.kidOf) || 0) + 1); }
      return count.get(id) || 0;
    },
    opened(id) {
      if (!open) {
        open = new Set();
        for (const r of rows) if (!open.has(r.kidOf) && (r.on || (words.length && matchRow(r, words)))) open.add(r.kidOf);
      }
      return open.has(id);
    },
  };
}

// Which rows stay shown: the filter's rows, less the children of a folded stack that is not opened by a match or the selection.
export function foldedRows(rows, folded, words) {
  const keep = shownRows(rows, words), stacks = stacksOf(rows, words);
  for (const r of rows) if (r.kidOf && folded.has(r.kidOf) && !stacks.opened(r.kidOf)) keep.delete(r.id);
  return keep;
}

// redraw: draws Layers again (the filter's hook then calls rowsShown with the new rows).
export function bindLayersFold(panel, { redraw }) {
  const folded = new Set();
  const toggle = (id, open) => {
    if (open ?? folded.has(id)) folded.delete(id); else folded.add(id);
    const had = document.activeElement?.closest?.('.lp-fold');
    redraw();
    if (had) panel.querySelector(`li[data-layer="${CSS.escape(id)}"] .lp-fold`)?.focus({ preventScroll: true });
  };
  panel.addEventListener('keydown', (e) => {
    const li = e.target;
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (!li.matches?.('li[data-layer]') || !li.querySelector('.lp-fold')) return;
    e.preventDefault(); e.stopPropagation();
    toggle(li.dataset.layer, e.key === 'ArrowRight');
  });
  return {
    // The rows to keep shown; each stack row gets its arrow, and a folded one its count.
    rowsShown(rows, words) {
      for (const r of rows) if (r.kidOf && r.on) folded.delete(r.kidOf); // a selected child opens its stack
      const stacks = stacksOf(rows, words);
      for (const li of panel.querySelectorAll('li[data-layer]')) {
        const id = li.dataset.layer, kids = stacks.kids(id);
        if (!kids) continue;
        const open = !folded.has(id) || stacks.opened(id);
        let btn = li.querySelector('.lp-fold');
        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'lp-fold'; btn.innerHTML = ARROW;
          btn.addEventListener('pointerdown', (e) => e.stopPropagation()); // a press on the arrow starts no row drag
          btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(id); });
          li.querySelector('.lp-icon')?.before(btn);
          li.dataset.name = li.getAttribute('aria-label') || '';
        }
        btn.setAttribute('aria-label', open ? 'Collapse' : 'Expand');
        btn.setAttribute('aria-expanded', String(open));
        li.classList.toggle('is-folded', !open);
        li.setAttribute('aria-label', open ? li.dataset.name : `${li.dataset.name}, ${blocksWord(kids)}`);
        let count = li.querySelector('.lp-count');
        if (!open && !count) { count = document.createElement('span'); count.className = 'lp-count'; li.querySelector('.lp-name')?.after(count); }
        if (count) { count.textContent = blocksWord(kids); count.hidden = open; }
      }
      return foldedRows(rows, folded, words);
    },
    reset() { folded.clear(); },
  };
}
