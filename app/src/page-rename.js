// The page name in the top bar renames the page (ours: the oracle names a page in its Pages panel, not read).
// A press, Enter or Space on it opens a text box in its place. Enter or a press away keeps the new name as the
// page's title (one undo step, through rename); Escape keeps the old name; an empty name is refused and the old one
// stays. The title names the exported file and the published page. Returns show(): the name again after an Undo.
// A page made in the Pages menu is renamed from its row there (page-list.js; ours, not read on the oracle): renamePage moves
// its saved model, its earlier saves and its unsaved draft (notes live in the model) to the new name's key, and its address
// follows the name ('Our Story' opens ?page=our-story); a taken name gets ' 2' as freeName does, an empty one is refused
// (null). The site's own pages keep their names. linksTo counts the links on other pages that still go to the old address
// ('/about-us', '/about-us#team'); updateLinks points them at the new one.
import { keyFor } from './model-key.js';
import { madePages, keepMade, freeName, sitePages, isEdited } from './page-list.js';
// The browser tab names the page, and '* ' marks changes Save has not kept, so tabs on different page files are told apart.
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

const MOVED = ['', ':saves', ':draft'];
// The model and its draft take the new title; a draft's base is dropped, as the saved page it was made on was retitled.
const retitle = (json, end, title) => {
  if (end === ':saves') return json;
  const v = JSON.parse(json);
  if (end === ':draft') { if (v?.model) v.model.title = title; delete v.base; } else v.title = title;
  return JSON.stringify(v);
};
export function renamePage(from, to, store = globalThis.localStorage) {
  const made = madePages(store), others = made.filter((p) => p.name !== from);
  if (others.length === made.length || !String(to ?? '').trim()) return null;
  const page = freeName(String(to), [...sitePages(), ...others], (n) => n !== from && isEdited(n, store)), old = {};
  try {
    for (const end of MOVED) { const v = store.getItem(keyFor(from) + end); if (v != null) old[end] = v; }
    for (const [end, v] of Object.entries(old)) store.setItem(keyFor(page.name) + end, retitle(v, end, page.title));
    if (!keepMade(made.map((p) => (p.name === from ? page : p)), store)) throw new Error('not kept');
  } catch {
    for (const [end, v] of Object.entries(old)) { try { if (page.name === from) store.setItem(keyFor(from) + end, v); else store.removeItem(keyFor(page.name) + end); } catch {} }
    return null;
  }
  if (page.name !== from) for (const end of MOVED) { try { store.removeItem(keyFor(from) + end); } catch {} }
  return page.name;
}
// '/name' in a quoted string (a Button's href, a Text link's href="..."), then its end or '/', '?' or '#'.
const linkTo = (name) => new RegExp(`(?<=["'])/${name}(?=[/?#"'\\\\])`, 'g');
// pages: [{ name, title, model }]; gives those with links to /name and how many, [{ name, title, count }].
export const linksTo = (name, pages) => (name && keyFor(name) ? pages.map((p) => ({ name: p.name, title: p.title, count: (JSON.stringify(p.model ?? null).match(linkTo(name)) || []).length })).filter((p) => p.count > 0) : []);
export const updateLinks = (model, from, to) => (from && keyFor(from) && keyFor(to) ? JSON.parse(JSON.stringify(model).replace(linkTo(from), `/${to}`)) : model);
