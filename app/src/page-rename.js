// The page name in the top bar renames the page (ours: the oracle names a page in its Pages panel, not read).
// A press, Enter or Space on it opens a text box in its place. Enter or a press away keeps the new name as the
// page's title (one undo step, through rename); Escape keeps the old name; an empty name is refused and the old one
// stays. The title names the exported file and the published page. Returns show(): the name again after an Undo.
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

// A page made in the Pages menu (page-list.js) renamed from its row (ours, not read on the oracle). renamePage moves the
// page's saved model, its earlier saves, its draft and its kept view to the new name's key (keyFor), keeps its place in the
// made list and gives { name, title }: 'Our Story' is ?page=our-story, a taken name gets ' 2' as freeName does. An empty
// name, a site page or a store that will not take it gives null and leaves the page as it was. Notes live in the model.
const keysOf = (store) => { const out = []; try { for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k != null) out.push(k); } } catch {} return out; };
const retitle = (json, title) => { try { return JSON.stringify({ ...JSON.parse(json), title }); } catch { return json; } };
export function renamePage(from, to, store = globalThis.localStorage) {
  const made = madePages(store), at = made.findIndex((p) => p.name === from), typed = String(to ?? '').trim();
  if (at < 0 || !typed) return null;
  const page = freeName(typed, [...sitePages(), ...made.filter((p, i) => i !== at)], (n) => n !== from && isEdited(n, store));
  const old = keyFor(from), now = keyFor(page.name), view = `fluid-editor:view:v1:${from}`;
  const moves = page.name === from ? [[old, old]] : keysOf(store).filter((k) => k === old || k.startsWith(`${old}:`) || k === view).map((k) => [k, k === view ? `fluid-editor:view:v1:${page.name}` : now + k.slice(old.length)]);
  const done = [];
  try {
    for (const [a, b] of moves) { const v = store.getItem(a); if (v == null) continue; store.setItem(b, a === old ? retitle(v, page.title) : v); if (a !== b) done.push(b); }
    if (!keepMade(made.map((p, i) => (i === at ? page : p)), store)) throw new Error('not kept');
  } catch {
    for (const b of done) try { store.removeItem(b); } catch {}
    return null;
  }
  for (const [a, b] of moves) if (a !== b) try { store.removeItem(a); } catch {}
  return page;
}
// Links to the page's old address: a value that is '/from' (with a '#part', '?query' or '/'), or an href="/from…" in words.
function relink(model, from, to) {
  const whole = new RegExp(`^/${from}(?=/?(?:[?#]|$))`, 'i'), attr = new RegExp(`(href\\s*=\\s*["'])/${from}(?=/?[?#"'])`, 'gi');
  let count = 0;
  const walk = (v) => {
    if (typeof v === 'string') {
      if (whole.test(v)) { count++; return v.replace(whole, `/${to}`); }
      return v.replace(attr, (m, a) => { count++; return `${a}/${to}`; });
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return { model: walk(model), count };
}
export const updateLinks = (model, from, to) => relink(model, from, to).model;
// The pages ([{ name, title, model }]) with links to /name, each with its count.
export const linksTo = (name, pages) => pages.map((p) => ({ name: p.name, title: p.title, count: relink(p.model, name, name).count })).filter((p) => p.count);
export const linksNote = (rows, name) => { const n = rows.reduce((s, r) => s + r.count, 0); return `${n} ${n === 1 ? 'link still goes' : 'links still go'} to /${name}`; };
// What the Pages menu's Rename uses: the page being edited is read live (live()) and its links updated as one undo step on the
// canvas (relink); another page's kept model is rewritten, the model before kept as an earlier save (keepSave). moved(name)
// tells the editor the page it edits now lives under the new name.
export function pageRenamer({ current = null, live, relink: relinkLive, keepSave, moved, store = globalThis.localStorage }) {
  const read = (name) => { if ((name ?? null) === current && live) return live(); try { return JSON.parse(store.getItem(keyFor(name)) || 'null'); } catch { return null; } };
  return {
    rename(from, to) { const page = renamePage(from, to, store); if (page && from === current) { current = page.name; moved?.(page.name); } return page; },
    note: linksNote,
    links: (from) => linksTo(from, [...sitePages(), ...madePages(store)].map((p) => ({ ...p, model: read(p.name) })).filter((p) => p.model)),
    update(rows, from, to) {
      for (const { name } of rows) {
        if ((name ?? null) === current && relinkLive) { relinkLive(from, to); continue; }
        const key = keyFor(name);
        try { const json = store.getItem(key); if (!json) continue; const next = JSON.stringify(updateLinks(JSON.parse(json), from, to)); keepSave?.(key, json); store.setItem(key, next); } catch {}
      }
    },
  };
}
