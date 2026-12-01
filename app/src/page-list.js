// The Pages menu in the top bar (ours: the oracle's Pages panel was not read). The chevron beside the page name opens a
// list of the site's pages: the demo first, then the imported pages (app/src/pages) by name. The page being edited is
// marked aria-current="page"; a page with a model kept in this browser (keyFor) is tagged Edited. A pick hands the
// page's editor address to go(), which leaves or first asks the Exit question. ArrowUp/ArrowDown go round, Home and End
// take the ends, Enter or a press picks, Escape or a press away closes and Escape gives the focus back to the button.
// Page Settings, the last row, is not a page: it opens the page's settings dialog (page-settings.js).
import { keyFor } from './model-key.js';
import { SITE_PAGES } from './link-suggest.js';

export const DEMO_TITLE = 'How Fluid Engine works';
export const sitePages = () => [{ name: null, title: DEMO_TITLE }, ...[...SITE_PAGES].sort().map((title) => ({ name: title.toLowerCase(), title }))];
export const pageHref = (name) => (name ? `index.html?page=${name}` : 'index.html');
export const isEdited = (name, store = globalThis.localStorage) => { try { return store.getItem(keyFor(name)) != null; } catch { return false; } };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const pageListHtml = (current, edited = isEdited) => sitePages().map(({ name, title }) => `<li role="option" tabindex="-1" class="pl-page" data-page="${name ?? ''}"${(name ?? null) === (current ?? null) ? ' aria-current="page" aria-selected="true"' : ' aria-selected="false"'}><span class="pl-title">${esc(title)}</span>${edited(name) ? '<span class="pl-edited">Edited</span>' : ''}</li>`).join('') + '<li role="button" tabindex="-1" class="pl-page pl-settings" data-settings>Page Settings</li>';

export function bindPageList(button, list, { current, go, settings }) {
  const options = () => [...list.querySelectorAll('.pl-page')];
  const close = (refocus) => {
    if (list.hidden) return;
    list.hidden = true; button.setAttribute('aria-expanded', 'false');
    if (refocus) button.focus();
  };
  const open = () => {
    list.innerHTML = pageListHtml(current); // drawn on each open: Edited follows the latest Save
    list.hidden = false; button.setAttribute('aria-expanded', 'true');
    (list.querySelector('[aria-current="page"]') || options()[0])?.focus();
  };
  const pick = (opt) => {
    if (opt.hasAttribute('data-settings')) { close(false); settings?.(); return; }
    const name = opt.dataset.page || null;
    close(false);
    if (name === (current ?? null)) { button.focus(); return; }
    go(pageHref(name));
  };
  button.addEventListener('click', () => (list.hidden ? open() : close(true)));
  list.addEventListener('click', (e) => { const opt = e.target.closest('.pl-page'); if (opt) pick(opt); });
  list.addEventListener('keydown', (e) => {
    const all = options(), at = all.indexOf(document.activeElement);
    let to = null;
    if (e.key === 'ArrowDown') to = (at + 1) % all.length;
    else if (e.key === 'ArrowUp') to = at < 0 ? all.length - 1 : (at - 1 + all.length) % all.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = all.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0) { e.preventDefault(); e.stopPropagation(); pick(all[at]); } return; }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    all[to]?.focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && !button.contains(e.target)) close(false); }, true);
  return { open, close };
}
