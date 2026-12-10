// The page name in the top bar renames the page (ours: the oracle names a page in its Pages panel, not read).
// A press, Enter or Space on it opens a text box in its place. Enter or a press away keeps the new name as the
// page's title (one undo step, through rename); Escape keeps the old name; an empty name is refused and the old one
// stays. The title names the exported file and the published page. Returns show(): the name again after an Undo.
// The imports form a cycle with page-list.js that reads nothing at load: both call each other only inside functions.
// The browser tab names the page, and '* ' marks changes Save has not kept, so tabs on different page files are told apart.
import { keyFor } from './model-key.js';
import { sitePages, madePages, freeName, keepMade } from './page-list.js';

export const tabTitle = (title, dirty) => `${dirty ? '* ' : ''}${title} - Editor`;
export function bindPageRename(el, { title, rename }) {
  let box = null;
  const syncTooltip = () => {
    if (el.scrollWidth > el.clientWidth) el.title = el.textContent;
    else el.removeAttribute('title');
  };
  const show = () => {
    if (box) return;
    const name = title();
    if (el.textContent === name) return;
    el.textContent = name;
    el.setAttribute('aria-label', `Rename page: ${name}`);
    syncTooltip();
  };
  new window.ResizeObserver(syncTooltip).observe(el);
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

// A page made in the Pages menu (page-list.js) renamed from its row: its saved model, its earlier saves and its unsaved
// draft (block notes ride in the model) move to the new name's key, and its address follows the name ('Our Story' gives
// ?page=our-story); a taken name gets ' 2' as freeName does. The site's own pages keep their names. Ours, not read.

const PAGE_KEYS = ['', ':saves', ':draft'];
const read = (store, k) => { try { return store.getItem(k); } catch { return null; } };
// The new { name, title }, or null: an empty name, a page not made here, or a store that will not keep it.
export function renamePage(from, to, store = globalThis.localStorage) {
  const made = madePages(store), old = made.find((p) => p.name === from);
  if (!old || !String(to ?? '').trim()) return null;
  const others = made.filter((p) => p !== old);
  const page = freeName(String(to), [...sitePages(), ...others], (n) => n !== from && read(store, keyFor(n)) != null);
  if (page.name === from && page.title === old.title) return page;
  const moved = [];
  try {
    for (const s of PAGE_KEYS) {
      let v = read(store, keyFor(from) + s);
      if (v == null) continue;
      if (!s) { try { v = JSON.stringify({ ...JSON.parse(v), title: page.title }); } catch {} }
      store.setItem(keyFor(page.name) + s, v); moved.push(s);
    }
    if (!keepMade(made.map((p) => (p === old ? { ...old, ...page } : p)), store)) throw new Error('not kept');
  } catch {
    if (page.name !== from) for (const s of moved) try { store.removeItem(keyFor(page.name) + s); } catch {}
    return null;
  }
  if (page.name !== from) for (const s of moved) try { store.removeItem(keyFor(from) + s); } catch {}
  return page;
}

// '/about-us', '/about-us/', '/about-us#team' or '/about-us?x' as an address, and as href="..." in a block's words.
const addrRe = (name) => new RegExp(`^/${name}(?=[/?#]|$)`, 'i');
const htmlRe = (name) => new RegExp(`(href\\s*=\\s*["'])/${name}(?=[/?#"'])`, 'gi');
// Each string in the model, walked with its key; fix(key, s) gives the string to keep.
const walk = (v, fix, key = '') => (typeof v === 'string' ? fix(key, v) : Array.isArray(v) ? v.map((x) => walk(x, fix, key))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, fix, k)])) : v);
const countLinks = (model, name) => {
  let n = 0;
  walk(model, (k, s) => { if (k === 'href' && addrRe(name).test(s)) n++; n += (s.match(htmlRe(name)) || []).length; return s; });
  return n;
};
// The pages ([{ name, title, model }]) whose model links to /name, each with its count: [{ name, title, count }].
export const linksTo = (name, pages) => (name ? pages.map((p) => ({ name: p.name, title: p.title, count: countLinks(p.model, name) })).filter((p) => p.count) : []);
// The model with every link to /from going to /to instead, the #part and ?part kept.
export const updateLinks = (model, from, to) => walk(model, (k, s) => (k === 'href' ? s.replace(addrRe(from), `/${to}`) : s).replace(htmlRe(from), `$1/${to}`));
// The site's pages with a model kept in this browser, for linksTo.
export const storedPages = (store = globalThis.localStorage) => [...sitePages(), ...madePages(store)].flatMap((p) => {
  try { const model = JSON.parse(read(store, keyFor(p.name)) || 'null'); return model?.sections ? [{ ...p, model }] : []; } catch { return []; }
});
// Rewrites the links on each listed page in its saved model and its unsaved draft; gives how many links changed.
export function relinkPages(from, to, store = globalThis.localStorage) {
  let n = 0;
  for (const p of storedPages(store)) {
    const count = countLinks(p.model, from);
    try {
      if (count) { store.setItem(keyFor(p.name), JSON.stringify(updateLinks(p.model, from, to))); n += count; }
      const d = JSON.parse(read(store, `${keyFor(p.name)}:draft`) || 'null');
      if (d?.model) store.setItem(`${keyFor(p.name)}:draft`, JSON.stringify({ ...d, model: updateLinks(d.model, from, to) }));
    } catch {}
  }
  return n;
}
