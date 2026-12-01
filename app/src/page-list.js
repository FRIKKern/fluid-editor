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
// its sections, and Escape in the name box goes back to that list. Ours, not read on the oracle.
// A made page's Rename (or F2 on its row) turns the row into a name box: Enter renames it (page-rename.js), Escape goes back.
// Links on other pages to the old address are then listed with Update links: the page being edited gets one undo step
// (relink, handed in by the editor); a page kept in this browser is saved again, the page before kept as an earlier save.
import { keyFor } from './model-key.js';
import { renamePage, linksTo, updateLinks } from './page-rename.js';
import { keepVersion } from './save-versions.js';
import { SITE_PAGES } from './link-suggest.js';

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
  + '<li role="button" tabindex="-1" class="pl-page pl-settings" data-header-fixed>Site Header</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-announce>Announcement Bar</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-code>Code Injection</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-settings>Page Settings</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-cookies>Cookie Banner</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-promo>Promotional Pop-up</li><li role="button" tabindex="-1" class="pl-page pl-settings" data-info>Mobile Information Bar</li><li role="button" tabindex="-1" class="pl-page pl-make" data-new>New Page</li><li role="button" tabindex="-1" class="pl-page pl-make" data-copy>Duplicate Page</li>';

export function bindPageList(button, list, { current, go, settings, headerFixed, announce, cookies, promo, info, code, blank, copy, starters, relink }) {
  const options = () => [...list.querySelectorAll('.pl-page')];
  let moved = null; // a rename whose links are being asked about: { from, to, found }
  const close = (refocus) => {
    if (moved?.from === current) { const to = moved.to; moved = null; location.assign(pageHref(to)); } // renamed, links kept as they were
    moved = null;
    if (list.hidden) return;
    list.hidden = true; button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  };
  const open = () => {
    list.innerHTML = pageListHtml(current); // drawn on each open: Edited follows the latest Save
    list.hidden = false; button.setAttribute('aria-expanded', 'true');
    (list.querySelector('[aria-current="page"]') || options()[0])?.focus();
  };
  // The name box takes the list's place; Enter keeps the page and goes to it, Escape closes (or goes back).
  const ask = (start, model, back) => {
    list.innerHTML = '<li class="pl-name-row"><input type="text" class="pl-name" aria-label="Page name" placeholder="Page name" maxlength="80"></li>';
    const input = list.querySelector('.pl-name');
    input.value = start; input.focus(); input.select();
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (back) back(); else close(true); }
      else if (e.key === 'Tab') close(false);
      else if (e.key === 'Enter') {
        e.preventDefault();
        const page = input.value.trim() && makePage(input.value, model());
        if (page) { close(false); go(pageHref(page.name)); }
      }
    });
  };
  const askRemove = (row) => {
    const title = row.querySelector('.pl-title')?.textContent || '';
    row.innerHTML = `<span class="pl-title">Remove ${esc(title)}?</span><span class="pl-side"><button type="button" class="pl-remove" data-remove-yes>Remove</button><button type="button" class="pl-remove" data-remove-no>Cancel</button></span>`;
    row.querySelector('[data-remove-no]').focus();
  };
  // New Page's starters: Blank as before, or a starter's sections under the blank page's header, named as freeName would.
  const showStarters = (kind = 'blank') => { list.innerHTML = starters.list(); (list.querySelector(`[data-starter="${kind}"]`) || options()[0])?.focus(); };
  const pickStarter = (kind, name) => {
    const back = () => showStarters(kind);
    if (kind === 'blank') return ask('', blank, back);
    ask(freeName(name, [...sitePages(), ...madePages()], (n) => isEdited(n)).title, () => ({ ...blank(), ...starters.model(kind) }), back);
  };
  // Rename: the row becomes the name box; an empty name or a store that refuses is said under it.
  const askRename = (row) => {
    const from = row.dataset.page, title = madePages().find((p) => p.name === from)?.title || '', li = document.createElement('li');
    li.className = 'pl-name-row';
    li.innerHTML = `<input type="text" class="pl-name" aria-label="New name for ${esc(title)}" maxlength="80"><span class="pl-note" role="alert"></span>`;
    row.replaceWith(li);
    const input = li.querySelector('.pl-name'), say = (t) => { li.querySelector('.pl-note').textContent = t; };
    input.value = title; input.focus(); input.select();
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); redraw(from); }
      else if (e.key === 'Tab') close(false);
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (!input.value.trim()) return say('A page needs a name');
        const to = renamePage(from, input.value);
        if (!to) return say('This browser would not keep the new name');
        renamed(from, to);
      }
    });
  };
  // After a rename: the pages kept here (the one being edited as it is now) with links to the old address.
  const kept = (name) => { try { return JSON.parse(localStorage.getItem(keyFor(name)) || 'null'); } catch { return null; } };
  const renamed = (from, to) => {
    const pages = [...sitePages(), ...madePages()].filter((p) => p.name !== to).map((p) => ({ ...p, model: (p.name ?? null) === (current ?? null) ? copy?.() : kept(p.name) })).filter((p) => p.model);
    const found = linksTo(from, pages), n = found.reduce((t, p) => t + p.count, 0);
    moved = { from, to, found };
    if (!n) return settle();
    list.innerHTML = `<li class="pl-name-row pl-links" role="status">${n} link${n === 1 ? ' still goes' : 's still go'} to /${from}</li><li role="button" tabindex="-1" class="pl-page pl-make" data-relink>Update links</li><li role="button" tabindex="-1" class="pl-page pl-make" data-relink-keep>Keep them</li>`;
    options()[0]?.focus();
  };
  const relinkAll = () => {
    const { from, to, found } = moved;
    for (const p of found) {
      if ((p.name ?? null) === (current ?? null)) { relink?.((m) => updateLinks(m, from, to)); continue; }
      const key = keyFor(p.name), json = JSON.stringify(updateLinks(p.model, from, to));
      try { keepVersion(key, localStorage.getItem(key)); localStorage.setItem(key, json); keepVersion(key, json); } catch {}
    }
    settle();
  };
  // The page being edited was renamed: it opens at its new address (its draft moved with it); else the list shows the row.
  const settle = () => {
    const { from, to } = moved; moved = null;
    if (from === current) { close(false); location.assign(pageHref(to)); return; }
    redraw(to);
  };
  const redraw = (name) => { list.innerHTML = pageListHtml(current); (list.querySelector(`[data-page="${name}"]`) || options()[0])?.focus(); };
  const pick = (opt) => {
    if (opt.hasAttribute('data-code')) { close(false); code?.(); return; }
    if (opt.hasAttribute('data-settings')) { close(false); settings?.(); return; }
    if (opt.hasAttribute('data-header-fixed')) { close(false); headerFixed?.(); return; }
    if (opt.hasAttribute('data-announce')) { close(false); announce?.(); return; }
    if (opt.hasAttribute('data-cookies')) { close(false); cookies?.(); return; }
    if (opt.hasAttribute('data-promo')) { close(false); promo?.(); return; }
    if (opt.hasAttribute('data-info')) { close(false); info?.(); return; }
    if (opt.hasAttribute('data-new')) { if (blank) (starters ? showStarters() : ask('', blank)); return; }
    if (opt.hasAttribute('data-starter')) { if (blank && starters) pickStarter(opt.dataset.starter, opt.textContent); return; }
    if (opt.hasAttribute('data-relink')) { if (moved) relinkAll(); return; }
    if (opt.hasAttribute('data-relink-keep')) { if (moved) settle(); return; }
    if (opt.hasAttribute('data-copy')) { const m = copy?.(); if (m) ask(`${m.title || 'Page'} copy`, () => m); return; }
    const name = opt.dataset.page || null;
    close(false);
    if (name === (current ?? null)) { button.focus(); return; }
    go(pageHref(name));
  };
  button.addEventListener('click', () => (list.hidden ? open() : close(true)));
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.pl-page'), name = row?.dataset.page;
    if (e.target.closest('[data-rename]')) return askRename(row);
    if (e.target.closest('[data-remove]')) return askRemove(row);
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
