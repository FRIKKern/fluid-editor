// The page name in the top bar renames the page (ours: the oracle names a page in its Pages panel, not read).
// A press, Enter or Space on it opens a text box in its place. Enter or a press away keeps the new name as the
// page's title (one undo step, through rename); Escape keeps the old name; an empty name is refused and the old one
// stays. The title names the exported file and the published page. Returns show(): the name again after an Undo.
// The browser tab names the page, and '* ' marks changes Save has not kept, so tabs on different page files are told apart.
import { keyFor } from './model-key.js';
import { sitePages, madePages, keepMade, freeName, isEdited } from './page-list.js';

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

// A page made in the Pages menu renamed from its row (page-list.js; ours, not read on the oracle). renamePage moves the
// page's saved model, its earlier saves (':saves'), its draft and its kept undo steps to the new name's key, and the
// made list's row with them; the address follows the name ('Our Story' is ?page=our-story), a taken name gets ' 2' as
// freeName gives it. An empty name, a site page or a store that will not keep it gives null and leaves all as it was.
const SUFFIXES = [':saves', ':draft', ':undo'];
const keysOf = (name, store) => {
  const key = keyFor(name), keys = new Set([key, ...SUFFIXES.map((s) => key + s)]);
  try { for (let i = 0; i < (store.length ?? 0); i++) { const k = store.key(i); if (k?.startsWith(`${key}:`)) keys.add(k); } } catch {}
  return [...keys];
};
export function renamePage(from, to, store = globalThis.localStorage) {
  const typed = String(to ?? '').trim(), made = madePages(store), at = made.findIndex((p) => p.name === from);
  if (!typed || at < 0) return null;
  const rest = made.filter((p) => p.name !== from), page = freeName(typed, [...sitePages(), ...rest], (n) => n !== from && isEdited(n, store));
  const old = keyFor(from), key = keyFor(page.name), moved = [];
  try {
    for (const k of keysOf(from, store)) {
      let v = store.getItem(k);
      if (v == null) continue;
      if (k === old) { try { v = JSON.stringify({ ...JSON.parse(v), title: page.title }); } catch {} }
      store.setItem(key + k.slice(old.length), v); moved.push(k);
    }
    if (!keepMade(made.map((p, i) => (i === at ? page : p)), store)) throw new Error('not kept');
  } catch {
    if (page.name !== from) for (const k of moved) try { store.removeItem(key + k.slice(old.length)); } catch {}
    return null;
  }
  if (page.name !== from) for (const k of moved) try { store.removeItem(k); } catch {}
  return page;
}

// Links to a page's address in a model: a Button's /about-us, a Text link's href="/about-us#team", with its ? or # kept.
const linkRe = (name) => new RegExp(`(["'])/${name}(?=[#?"'\\\\])`, 'g');
const countIn = (model, name) => (JSON.stringify(model ?? null).match(linkRe(name)) || []).length;
// pages: [{ name, title, model }]. The pages holding links to /name, each { name, title, count }.
export const linksTo = (name, pages) => (pages || []).map((p) => ({ name: p.name ?? null, title: p.title, count: countIn(p.model, name) })).filter((p) => p.count);
// The model with each link to /from going to /to instead; a new model, the one handed in stays.
export const updateLinks = (model, from, to) => JSON.parse(JSON.stringify(model).replace(linkRe(from), `$1/${to}`));
// The pages this browser keeps a model for, read for linksTo; the renamed page itself is left out.
export const keptModels = (skip, store = globalThis.localStorage) => [...sitePages(), ...madePages(store)].filter((p) => p.name !== skip).flatMap((p) => {
  try { const raw = store.getItem(keyFor(p.name)); return raw ? [{ ...p, model: JSON.parse(raw) }] : []; } catch { return []; }
});
// Writes the rewritten model of each page in pages (linksTo's rows) back to its key, as a Save would; the page being edited
// is left to relink (the editor's own undo step). Gives how many pages changed.
export function relinkPages(rows, from, to, { current, relink, store = globalThis.localStorage } = {}) {
  let n = 0;
  for (const r of rows) {
    if ((r.name ?? null) === (current ?? null)) { if (relink) { relink((m) => updateLinks(m, from, to)); n++; } continue; }
    try { const raw = store.getItem(keyFor(r.name)); if (raw) { store.setItem(keyFor(r.name), JSON.stringify(updateLinks(JSON.parse(raw), from, to))); n++; } } catch {}
  }
  return n;
}
