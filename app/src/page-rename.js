// The page name in the top bar renames the page (ours: the oracle names a page in its Pages panel, not read).
// A press, Enter or Space on it opens a text box in its place. Enter or a press away keeps the new name as the
// page's title (one undo step, through rename); Escape keeps the old name; an empty name is refused and the old one
// stays. The title names the exported file and the published page. Returns show(): the name again after an Undo.
// The browser tab names the page, and '* ' marks changes Save has not kept, so tabs on different page files are told apart.
import { madePages, keepMade, freeName, sitePages, isEdited } from './page-list.js';
import { keyFor } from './model-key.js';

export const tabTitle = (title, dirty) => `${dirty ? '* ' : ''}${title} - Editor`;
export function bindPageRename(el, { title, rename }) {
  let box = null;
  const show = () => { if (!box) el.textContent = title(); };
  const close = (keep, refocus) => {
    if (!box) return;
    const b = box, name = b.value.trim();
    box = null; b.remove(); el.hidden = false;
    if (keep && name && name !== title()) rename(name);
    show();
    if (refocus) el.focus();
  };
  const open = () => {
    if (box) return;
    box = document.createElement('input');
    box.className = 'page-name-box'; box.value = title(); box.setAttribute('aria-label', 'Page name'); box.spellcheck = false;
    // The box's keys are its own: Cmd+Z undoes typing, not the page, and Escape closes only the box.
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter', true); }
    });
    box.addEventListener('blur', () => close(true, false));
    el.hidden = true; el.after(box); box.focus(); box.select();
  };
  el.addEventListener('click', open);
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); open(); } });
  return show;
}

// A page made in the Pages menu is renamed from its row (page-list.js; ours, not read on the oracle). Its model, its
// earlier saves (':saves') and its draft (':draft') move to the new name's key; the notes ride in the model. The address
// follows the name ('Our Story' is ?page=our-story); a taken name gets ' 2' as freeName does. The site's own pages keep
// their names. null when the name is empty, the page was not made here, or the browser would not keep the move.
const PARTS = ['', ':saves', ':draft'];
const retitle = (raw, part, title) => {
  if (part === ':saves') return raw; // the earlier saves stay as they were kept
  try {
    const v = JSON.parse(raw);
    if (part === ':draft') { if (!v?.model) return raw; const { base, ...d } = v; return JSON.stringify({ ...d, model: { ...v.model, title } }); } // the saved page's title changed: the draft is offered on its own
    return JSON.stringify({ ...v, title });
  } catch { return raw; }
};
export function renamePage(from, to, store = globalThis.localStorage) {
  const made = madePages(store), at = made.findIndex((p) => p.name === from);
  if (at < 0 || !String(to ?? '').trim()) return null;
  const page = freeName(String(to), [...sitePages(), ...made.filter((_, i) => i !== at)], (n) => n !== from && isEdited(n, store));
  const moved = page.name !== from, written = [];
  let ok = true;
  try {
    for (const part of PARTS) {
      const raw = store.getItem(keyFor(from) + part);
      if (raw == null) continue;
      store.setItem(keyFor(page.name) + part, retitle(raw, part, page.title)); written.push(part);
    }
  } catch { ok = false; }
  if (ok && keepMade(made.map((p, i) => (i === at ? page : p)), store)) {
    if (moved) for (const part of PARTS) { try { store.removeItem(keyFor(from) + part); } catch {} }
    return page;
  }
  if (moved) for (const part of written) { try { store.removeItem(keyFor(page.name) + part); } catch {} } // the old keys stay whole
  return null;
}

// Links to a page's address: a link field ('href') that is '/name', '/name#part', '/name?..' or '/name/', and the same
// inside words (<a href="/name">). updateLinks gives the model with them pointing at the new name; the rest untouched.
const fieldRe = (name) => new RegExp(`^/${name}(?=[/?#]|$)`, 'i');
const wordsRe = (name) => new RegExp(`(\\bhref\\s*=\\s*["'])/${name}(?=[/?#"'])`, 'gi');
function relink(v, from, to, key = '') {
  if (typeof v === 'string') {
    if (key === 'href' && fieldRe(from).test(v)) return [v.replace(fieldRe(from), `/${to}`), 1];
    let n = 0;
    const out = v.includes(`/${from}`) ? v.replace(wordsRe(from), (_, a) => { n++; return `${a}/${to}`; }) : v;
    return [out, n];
  }
  let n = 0;
  if (Array.isArray(v)) return [v.map((x) => { const [y, c] = relink(x, from, to); n += c; return y; }), n];
  if (!v || typeof v !== 'object') return [v, 0];
  const out = {};
  for (const [k, x] of Object.entries(v)) { const [y, c] = relink(x, from, to, k); n += c; out[k] = y; }
  return [out, n];
}
export const updateLinks = (model, from, to) => relink(model, from, to)[0];
// The pages ([{ name, title, model }]) that still link to /name, each with its count.
export const linksTo = (name, pages) => pages.map((p) => ({ name: p.name, title: p.title, count: relink(p.model, name, name)[1] })).filter((p) => p.count);
// The pages this browser keeps a model for, but `except` (the page open in the editor: its model is the editor's).
export const storedPages = (except, store = globalThis.localStorage) => [...sitePages(), ...madePages(store)].filter((p) => (p.name ?? null) !== (except ?? null)).flatMap((p) => {
  try { const m = JSON.parse(store.getItem(keyFor(p.name)) || 'null'); return m && typeof m === 'object' ? [{ ...p, model: m }] : []; } catch { return []; }
});
// Update links: each page that links to /from is rewritten and kept as a save of its own, the page as it was one save
// below it (the Save menu's earlier saves), so each page's change is one step back there. Gives how many pages changed.
export function relinkPages(from, to, except, store = globalThis.localStorage) {
  let changed = 0;
  for (const p of linksTo(from, storedPages(except, store))) {
    const key = keyFor(p.name), before = JSON.stringify(p.model), after = JSON.stringify(updateLinks(p.model, from, to));
    try { store.setItem(key, after); changed++; } catch { continue; }
    try {
      let list = JSON.parse(store.getItem(`${key}:saves`) || '[]'); if (!Array.isArray(list)) list = [];
      const now = Date.now();
      if (JSON.stringify(list[0]?.model) !== before) list.unshift({ at: now - 1, model: p.model });
      list.unshift({ at: now, model: JSON.parse(after) });
      store.setItem(`${key}:saves`, JSON.stringify(list));
    } catch {}
  }
  return changed;
}
