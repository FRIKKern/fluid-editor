// The Pages menu in the top bar (ours: the oracle's Pages panel was not read). The chevron beside the page name opens a
// list of the site's pages: the demo first, then the imported pages (app/src/pages) by name. The page being edited is
// marked aria-current="page"; a page with a model kept in this browser (keyFor) is tagged Edited. A pick hands the
// page's editor address to go(), which leaves or first asks the Exit question. ArrowUp/ArrowDown go round, Home and End
// take the ends, Enter or a press picks, Escape or a press away closes and Escape gives the focus back to the button.
// Page Settings, Code Injection (code-injection.js), Site Header (header-fixed.js), Announcement Bar (announcement-bar.js), Cookie Banner (cookie-banner.js), Promotional Pop-up (promo-popup.js) and Mobile Information Bar (info-bar.js) are not pages: they open their dialogs. New Page and Duplicate Page end the
// list: each asks for a name in a small box (Enter makes it, Escape cancels), keeps the page (blank, or a copy of the one
// being edited) under its own key in this browser and opens the editor on it. Pages made here are listed after the site's,
// tagged Made here, each with a Remove that asks first (or Delete on its row); a site page has none. A name that clashes
// with a listed page gets ' 2' (then ' 3'). With starters (page-starters.js, handed in by the editor), New Page first
// lists Blank, About, Contact, Services and FAQ; a starter fills the name box with its free name and makes the page from
// its sections, and Escape in the name box goes back to that list. A made page's Rename (or F2 on its row) turns the row
// into the name box: Enter moves the page to the new name and address (renamePage, page-rename.js), Escape goes back, an
// empty name is refused; then the stored pages still linking to the old address are named, with Update links. Keep as
// Starter (under New Page) asks for a name the same way and keeps the page's sections as one of the owner's starters
// (page-own-starters.js), listed in New Page under 'Yours', each with a Remove that asks first. Ours, not read on the oracle.
import { keyFor } from './model-key.js';
import { SITE_PAGES } from './link-suggest.js';
import { renamePage, linksTo, storedPages, relinkPages } from './page-rename.js';

export const DEMO_TITLE = 'How Fluid Engine works';
export const sitePages = () => [{ name: null, title: DEMO_TITLE }, ...[...SITE_PAGES].sort().map((title) => ({ name: title.toLowerCase(), title }))];
export const pageHref = (name) => (name ? `index.html?page=${name}` : 'index.html');
export const isEdited = (name, store = globalThis.localStorage) => { try { return store.getItem(keyFor(name)) != null; } catch { return false; } };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The pages made here, kept in this browser as [{ name, title }]; the page itself is under keyFor(name).
const MADE_KEY = 'fluid-editor:pages:v1';
export const madePages = (store = globalThis.localStorage) => {
  try { const a = JSON.parse(store.getItem(MADE_KEY) || '[]'); return Array.isArray(a) ? a.filter((p) => p && p.name && keyFor(p.name) && typeof p.title === 'string') : []; } catch { return []; }
};
export const keepMade = (pages, store) => { try { store.setItem(MADE_KEY, JSON.stringify(pages)); return true; } catch { return false; } };
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'page';
// The title as typed, else with ' 2', ' 3'... until neither it nor its address clashes with a listed or stored page.
export const freeName = (typed, pages, stored = () => false) => {
  const base = typed.trim(), taken = (t) => pages.some((p) => p.title.toLowerCase() === t.toLowerCase() || p.name === slug(t)) || stored(slug(t));
  let title = base;
  for (let n = 2; taken(title); n++) title = `${base} ${n}`;
  return { name: slug(title), title };
};
// Keeps the model as a new page named after the title; null when the browser would not keep it.
export const makePage = (typed, model, store = globalThis.localStorage) => {
  const made = madePages(store), page = freeName(typed, [...sitePages(), ...made], (n) => isEdited(n, store));
  try { store.setItem(keyFor(page.name), JSON.stringify({ ...model, title: page.title })); } catch { return null; }
  if (keepMade([...made, page], store)) return page;
  try { store.removeItem(keyFor(page.name)); } catch {}
  return null;
};
export const removePage = (name, store = globalThis.localStorage) => {
  keepMade(madePages(store).filter((p) => p.name !== name), store);
  try { store.removeItem(keyFor(name)); store.removeItem(`${keyFor(name)}:draft`); } catch {}
};

const MADE_TAG = (title) => `<span class="pl-side"><span class="pl-edited pl-made">Made here</span><button type="button" tabindex="-1" class="pl-remove" data-rename aria-label="Rename ${esc(title)}">Rename</button><button type="button" tabindex="-1" class="pl-remove" data-remove aria-label="Remove ${esc(title)}">Remove</button></span>`;
export const pageListHtml = (current, edited = isEdited, made = madePages()) => [...sitePages(), ...made.map((p) => ({ ...p, made: true }))].map(({ name, title, made: m }) => `<li role="option" tabindex="-1" class="pl-page" data-page="${name ?? ''}"${(name ?? null) === (current ?? null) ? ' aria-current="page" aria-selected="true"' : ' aria-selected="false"'}><span class="pl-title">${esc(title)}</span>${m ? MADE_TAG(title) : edited(name) ? '<span class="pl-edited">Edited</span>' : ''}</li>`).join('')
  + '<li role="button" tabindex="-1" class="pl-page pl-settings" data-header-fixed>Site Header</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-announce>Announcement Bar</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-code>Code Injection</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-settings>Page Settings</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-cookies>Cookie Banner</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-promo>Promotional Pop-up</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-info>Mobile Information Bar</li><li role="button" tabindex="-1" class="pl-page pl-make" data-new>New Page</li><li role="button" tabindex="-1" class="pl-page pl-make" data-keep-starter>Keep as Starter</li><li role="button" tabindex="-1" class="pl-page pl-make" data-copy>Duplicate Page</li>';

export function bindPageList(button, list, { current, go, settings, headerFixed, announce, cookies, promo, info, code, blank, copy, starters }) {
  const options = () => [...list.querySelectorAll('.pl-page')];
  let away = null; // the address of the page being edited, once it was renamed: closing the list goes there
  const close = (refocus) => {
    if (list.hidden) return;
    list.hidden = true; button.setAttribute('aria-expanded', 'false');
    if (away) { location.assign(away); return; }
    if (refocus) button.focus();
  };
  const open = () => {
    list.innerHTML = pageListHtml(current); // drawn on each open: Edited follows the latest Save
    list.hidden = false; button.setAttribute('aria-expanded', 'true');
    (list.querySelector('[aria-current="page"]') || options()[0])?.focus();
  };
  // The name box takes the list's place; Enter keeps the page and goes to it, Escape closes (or goes back). Keep as
  // Starter hands its own make (the typed name and the box's note) and label.
  const makeAndGo = (typed, model) => { const page = makePage(typed, model()); if (page) { close(false); go(pageHref(page.name)); } };
  const ask = (start, model, back, make = makeAndGo, label = 'Page name') => {
    list.innerHTML = `<li class="pl-name-row"><input type="text" class="pl-name" aria-label="${label}" placeholder="${label}" maxlength="80"><span class="pl-rename-note" role="status"></span></li>`;
    const input = list.querySelector('.pl-name');
    input.value = start; input.focus(); input.select();
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (back) back(); else close(true); }
      else if (e.key === 'Tab') close(false);
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (input.value.trim()) make(input.value, model, list.querySelector('.pl-rename-note'));
      }
    });
  };
  const keepAsStarter = (typed, model, note) => { if (starters.keep(typed, model())) close(true); else note.textContent = 'Could not keep the starter'; };
  const askRemove = (row) => {
    const title = row.querySelector('.pl-title')?.textContent || '';
    row.innerHTML = `<span class="pl-title">Remove ${esc(title)}?</span><span class="pl-side"><button type="button" class="pl-remove" data-remove-yes>Remove</button><button type="button" class="pl-remove" data-remove-no>Cancel</button></span>`;
    row.querySelector('[data-remove-no]').focus();
  };
  // New Page's starters: Blank as before, or a starter's sections under the blank page's header, named as freeName would.
  const showStarters = (kind = 'blank') => { list.innerHTML = starters.list(); (options().find((o) => o.dataset.starter === kind) || options()[0])?.focus(); };
  const pickStarter = (kind, name) => {
    const back = () => showStarters(kind);
    if (kind === 'blank') return ask('', blank, back);
    ask(freeName(name, [...sitePages(), ...madePages()], (n) => isEdited(n)).title, () => ({ ...blank(), ...starters.model(kind) }), back);
  };
  // Rename: the row holds the name box; Enter moves the page (an empty name stays with a note), Escape goes back.
  const askRename = (row) => {
    const name = row.dataset.page, title = row.querySelector('.pl-title')?.textContent || '';
    row.innerHTML = '<input type="text" class="pl-name" aria-label="Page name" placeholder="Page name" maxlength="80"><span class="pl-rename-note" role="status"></span>';
    const input = row.querySelector('.pl-name');
    input.value = title; input.focus(); input.select();
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); redraw(name); }
      else if (e.key === 'Tab') close(false);
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (!input.value.trim()) { row.querySelector('.pl-rename-note').textContent = 'A page needs a name'; input.setAttribute('aria-invalid', 'true'); return; }
        const page = renamePage(name, input.value);
        if (!page) { row.querySelector('.pl-rename-note').textContent = 'This browser would not keep the new name'; return; }
        if (name === current) away = pageHref(page.name);
        showLinks(name, page.name);
      }
    });
  };
  // After a rename, the stored pages that still link to the old address, with Update links; none: the list as it is now.
  const showLinks = (from, to) => {
    const n = linksTo(from, storedPages()).reduce((a, p) => a + p.count, 0);
    if (!n && away) { close(false); return; }
    redraw(to);
    if (!n) return;
    list.insertAdjacentHTML('afterbegin', `<li role="button" tabindex="-1" class="pl-page pl-links" data-relink="${from}" data-relink-to="${to}"><span class="pl-title">${n} link${n === 1 ? '' : 's'} still go${n === 1 ? 'es' : ''} to /${esc(from)}</span><span class="pl-side"><span class="pl-remove">Update links</span></span></li>`);
    list.querySelector('.pl-links').focus();
  };
  const relink = (opt) => {
    const here = linksTo(opt.dataset.relink, storedPages()).some((p) => (p.name ?? null) === (current ?? null)), n = relinkPages(opt.dataset.relink, opt.dataset.relinkTo);
    if (away) { close(false); return; }
    if (here) { close(false); location.assign(pageHref(current)); return; } // the page being edited opens again with its new links
    opt.querySelector('.pl-title').textContent = `Updated ${n} link${n === 1 ? '' : 's'}`; opt.querySelector('.pl-side')?.remove(); opt.removeAttribute('data-relink');
  };
  const redraw = (name) => { list.innerHTML = pageListHtml(current); (list.querySelector(`[data-page="${name}"]`) || options()[0])?.focus(); };
  const pick = (opt) => {
    if (opt.hasAttribute('data-relink')) { relink(opt); return; }
    if (opt.classList.contains('pl-links')) return;
    if (opt.hasAttribute('data-code')) { close(false); code?.(); return; }
    if (opt.hasAttribute('data-settings')) { close(false); settings?.(); return; }
    if (opt.hasAttribute('data-header-fixed')) { close(false); headerFixed?.(); return; }
    if (opt.hasAttribute('data-announce')) { close(false); announce?.(); return; }
    if (opt.hasAttribute('data-cookies')) { close(false); cookies?.(); return; }
    if (opt.hasAttribute('data-promo')) { close(false); promo?.(); return; }
    if (opt.hasAttribute('data-info')) { close(false); info?.(); return; }
    if (opt.hasAttribute('data-new')) { if (blank) (starters ? showStarters() : ask('', blank)); return; }
    if (opt.hasAttribute('data-starter')) { if (blank && starters) pickStarter(opt.dataset.starter, (opt.querySelector('.pl-title') || opt).textContent); return; }
    if (opt.hasAttribute('data-keep-starter')) { const m = starters?.keep && copy?.(); if (m) ask(m.title || 'Page', () => m, null, keepAsStarter, 'Starter name'); return; }
    if (opt.hasAttribute('data-copy')) { const m = copy?.(); if (m) ask(`${m.title || 'Page'} copy`, () => m); return; }
    const name = opt.dataset.page || null;
    close(false);
    if (name === (current ?? null)) { button.focus(); return; }
    go(pageHref(name));
  };
  button.addEventListener('click', () => (list.hidden ? open() : close(true)));
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.pl-page'), name = row?.dataset.page;
    if (row?.querySelector('.pl-name')) return; // the row is the Rename box
    if (e.target.closest('[data-rename]')) return askRename(row);
    if (e.target.closest('[data-remove]')) return askRemove(row);
    const own = row?.dataset.starter; // one of the owner's starters: Remove forgets it and New Page's list stays
    if (own && e.target.closest('[data-remove-no]')) return showStarters(own);
    if (own && e.target.closest('[data-remove-yes]')) { starters.remove(own); return showStarters(); }
    if (e.target.closest('[data-remove-no]')) return redraw(name);
    if (e.target.closest('[data-remove-yes]')) {
      removePage(name);
      if (name === current) { close(false); location.assign(pageHref(null)); return; } // the page being edited is gone: the demo opens
      return redraw(null);
    }
    if (row) pick(row);
  });
  list.addEventListener('keydown', (e) => {
    const all = options(), at = all.indexOf(document.activeElement);
    let to = null;
    if (e.key === 'ArrowDown') to = (at + 1) % all.length;
    else if (e.key === 'ArrowUp') to = at < 0 ? all.length - 1 : (at - 1 + all.length) % all.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = all.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0) { e.preventDefault(); e.stopPropagation(); pick(all[at]); } return; }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && all[at]?.querySelector('[data-remove]')) { e.preventDefault(); e.stopPropagation(); askRemove(all[at]); return; }
    else if (e.key === 'F2' && all[at]?.querySelector('[data-rename]')) { e.preventDefault(); e.stopPropagation(); askRename(all[at]); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    all[to]?.focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && !button.contains(e.target)) close(false); }, true);
  return { open, close };
}
