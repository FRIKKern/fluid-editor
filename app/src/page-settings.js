// Page Settings (ours, not read on the oracle): the last row of the Pages menu opens a dialog with the page's Title (the
// same rename as the page name) and its search Description, a 'n / 160' counter under it, and a preview of the page as a
// search result shows it (title, address, description), following each key. The Description's placeholder is the
// description the page uses when none is set (pageDescription). Save keeps both as one undo step; Cancel, Escape or a
// press on the shade keeps nothing. An empty Description goes back to the automatic one; an emptied Title is not saved:
// 'A page needs a name' under it, the dialog kept open with the focus in it, as Rename Page does; so is a Title another listed
// page has ('There is already a page called About', Rename Page's words and nameTaken, page-list.js). Tab stays inside the dialog,
// and closing gives the focus back to the Pages button.
// Social Image, under Description: a strip of tiles, Automatic (the first picture), None, and one per shown Image block
// with a picture (pagePictures). The tile in use is outlined and is the strip's one Tab stop; the arrow keys, Home and End
// move along it and pick, as Enter or a press does. Save keeps the pick as model.socialImage (a block id, 'none', or unset).
// Below it, Hide from Search Engines (a switch; on, the search preview greys under 'Hidden from search engines') and
// Language (page-seo.js LANGUAGES); Save keeps them as model.hideFromSearch and model.lang in the same one step.
// SEO Title, under Title (page-seo-title.js): empty, the Title — the site's name; Save keeps it as model.seoTitle.
// Listen button (a switch; page-listen.js) puts a Listen button on the published page; Save keeps it as model.listen.
// Reading time (a switch beside it; page-stats.js) puts 'n min read' under the published page's first heading; Save keeps it
// as model.readingTime. Time zone, under Language (form-timezone.js): the site's zone, named under forms' Time fields; Save
// keeps it as timeZone in the same step. Under the search preview, the page's words, reading time, pictures and links (read's stats).
import { LANGUAGES } from './page-seo.js';
import { seoTitleOf, seoTitleRowHtml, seoTitleCounter, searchTitleLine } from './page-seo-title.js';
import { statsLine } from './page-stats.js';
import { zoneRowHtml, bindZoneRow } from './form-timezone.js';
import { nameTaken, takenNote } from './page-list.js';
export const DESCRIPTION_MAX = 160;
export const TITLE_NOTE = 'A page needs a name'; // Rename Page's and New Page's words (page-list.js)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const counterText = (text) => `${text.length} / ${DESCRIPTION_MAX}`;

const tile = (pick, on, inner, label) => `<button type="button" class="ps-tile" role="radio" data-pick="${esc(pick)}" aria-label="${esc(label)}" aria-checked="${on}" tabindex="${on ? 0 : -1}">${inner}</button>`;
export const socialTilesHtml = (pictures = [], social = '') => [
  tile('', social === '', '<span>Automatic</span>', 'Automatic'),
  tile('none', social === 'none', '<span>None</span>', 'None'),
  ...pictures.map((b, i) => tile(b.id, social === b.id, `<img src="${esc(b.src)}" alt="">`, b.alt || `Image ${i + 1}`)),
].join('');

export const languageOptionsHtml = (lang = 'en') => LANGUAGES.map(([code, name]) => `<option value="${code}"${code === lang ? ' selected' : ''}>${name}</option>`).join('');

export const pageSettingsHtml = ({ title, seoTitle = '', site = '', description, auto, address, pictures, social, hideFromSearch = false, lang = 'en', listen = false, readingTime = false, timeZone = '', stats = null }) => `<div class="ps-shade" data-ps="cancel"></div>
<div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="ps-head">
<h2 class="ps-head" id="ps-head">Page Settings</h2>
<label class="ps-label">Title<input type="text" class="ps-title" value="${esc(title)}" spellcheck="false" autocomplete="off" aria-describedby="ps-title-note"></label>
<span class="pl-rename-note ps-title-note" id="ps-title-note" role="status"></span>
${seoTitleRowHtml({ seoTitle, auto: seoTitleOf({ title, site }) })}
<label class="ps-label">Description<textarea class="ps-desc" rows="3" maxlength="${DESCRIPTION_MAX}" placeholder="${esc(auto)}">${esc(description)}</textarea></label>
<div class="ps-count" aria-live="polite">${counterText(description)}</div>
<div class="ps-label"><span id="ps-social-head">Social Image</span><div class="ps-social" role="radiogroup" aria-labelledby="ps-social-head">${socialTilesHtml(pictures, social)}</div></div>
<label class="ps-switch"><input type="checkbox" class="ps-hide" role="switch"${hideFromSearch ? ' checked' : ''}>Hide from Search Engines</label>
<label class="ps-label">Language<select class="ps-lang">${languageOptionsHtml(lang)}</select></label>
${zoneRowHtml(timeZone)}
<label class="ps-switch"><input type="checkbox" class="ps-listen" role="switch"${listen ? ' checked' : ''}>Listen button</label>
<label class="ps-switch"><input type="checkbox" class="ps-reading" role="switch"${readingTime ? ' checked' : ''}>Reading time</label>
<div class="ps-hidden-note"${hideFromSearch ? '' : ' hidden'}>Hidden from search engines</div>
<div class="ps-preview${hideFromSearch ? ' is-hidden' : ''}" aria-label="Search preview"><div class="ps-p-title"></div><div class="ps-p-url">${esc(address)}</div><div class="ps-p-desc"></div></div>
${stats ? `<div class="ps-stats">${esc(statsLine(stats))}</div>` : ''}
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div>
</div>`;

// read(): { title, seoTitle, site, description, auto, address, pictures, social, hideFromSearch, lang, listen, readingTime, timeZone,
// stats } for the page now; save({ title, seoTitle, description, socialImage, hideFromSearch, lang, listen, readingTime, timeZone }):
// keeps them as one step. A social pick naming a block no longer in pictures shows as Automatic. taken(title): the other
// listed page with that title, else null; by default the pages other than the one in the address (?page=).
const pageHere = () => new URLSearchParams(globalThis.location?.search || '').get('page') || null;
export function openPageSettings({ read, save, back, taken = (t) => nameTaken(t, pageHere()) }) {
  if (document.querySelector('.page-settings')) return;
  const now = read(), pictures = now.pictures || [];
  const social = now.social === 'none' || pictures.some((b) => b.id === now.social) ? now.social : '';
  const host = document.createElement('div');
  host.className = 'page-settings';
  host.innerHTML = pageSettingsHtml({ ...now, seoTitle: now.seoTitle || '', description: now.description || '', pictures, social });
  document.body.append(host);
  const title = host.querySelector('.ps-title'), seo = host.querySelector('.ps-seo-title'), desc = host.querySelector('.ps-desc');
  const hide = host.querySelector('.ps-hide'), lang = host.querySelector('.ps-lang'), listen = host.querySelector('.ps-listen'), reading = host.querySelector('.ps-reading'), zone = host.querySelector('.ps-tz');
  const wasHidden = !!now.hideFromSearch, wasLang = lang.value, wasListen = !!now.listen, wasReading = !!now.readingTime, wasZone = zone.value;
  const tiles = [...host.querySelectorAll('.ps-tile')];
  let picked = social;
  const pick = (t) => {
    picked = t.dataset.pick;
    for (const x of tiles) { const on = x === t; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }
    t.focus();
  };
  const preview = () => {
    seo.placeholder = seoTitleOf({ title: title.value.trim() || now.title, site: now.site });
    host.querySelector('.ps-p-title').textContent = searchTitleLine(seoTitleOf({ seoTitle: seo.value, title: title.value.trim() || now.title, site: now.site }));
    host.querySelector('.ps-seo-count').textContent = seoTitleCounter(seo.value);
    host.querySelector('.ps-p-desc').textContent = desc.value.replace(/\s+/g, ' ').trim() || now.auto;
    host.querySelector('.ps-count').textContent = counterText(desc.value);
    host.querySelector('.ps-preview').classList.toggle('is-hidden', hide.checked);
    host.querySelector('.ps-hidden-note').hidden = !hide.checked;
  };
  // An emptied Title, or one another page has, is not saved: Save (or Enter) says so under it, as Rename Page does, and the
  // dialog stays open. The page's own Title, unchanged, is never refused.
  const note = host.querySelector('.ps-title-note');
  const refuse = (words) => { note.textContent = words; title.setAttribute('aria-invalid', 'true'); title.focus(); };
  const close = (keep) => {
    if (keep && !title.value.trim()) { refuse(TITLE_NOTE); return; }
    const clash = keep && title.value.trim() !== now.title && taken(title.value.trim());
    if (clash) { refuse(takenNote(clash)); return; }
    const next = { title: title.value.trim() || now.title, seoTitle: seo.value.replace(/\s+/g, ' ').trim(), description: desc.value.replace(/\s+/g, ' ').trim(), socialImage: picked, hideFromSearch: hide.checked, lang: lang.value, listen: listen.checked, readingTime: reading.checked, timeZone: zone.value };
    host.remove();
    back?.focus?.();
    if (keep && (next.title !== now.title || next.seoTitle !== (now.seoTitle || '') || next.description !== (now.description || '') || picked !== social || hide.checked !== wasHidden || lang.value !== wasLang || listen.checked !== wasListen || reading.checked !== wasReading || zone.value !== wasZone)) save(next);
  };
  bindZoneRow(host);
  host.addEventListener('input', preview);
  title.addEventListener('input', () => { if (title.hasAttribute('aria-invalid')) { title.removeAttribute('aria-invalid'); note.textContent = ''; } });
  host.addEventListener('change', preview);
  host.addEventListener('click', (e) => { const t = e.target.closest('.ps-tile'); if (t) { pick(t); return; } const b = e.target.closest('[data-ps]'); if (b) close(b.dataset.ps === 'save'); });
  // The dialog's keys are its own: Cmd+Z undoes typing, Backspace never removes a block, Escape closes only the dialog.
  host.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key === 'Enter' && (e.target === title || e.target === seo)) { e.preventDefault(); close(true); return; }
    const ti = tiles.indexOf(e.target);
    if (ti >= 0) {
      const to = { ArrowRight: ti + 1, ArrowDown: ti + 1, ArrowLeft: ti - 1, ArrowUp: ti - 1, Home: 0, End: tiles.length - 1, Enter: ti, ' ': ti }[e.key];
      if (to !== undefined) { e.preventDefault(); pick(tiles[Math.max(0, Math.min(tiles.length - 1, to))]); return; }
    }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, select, button:not([tabindex="-1"])')], at = all.indexOf(document.activeElement);
    const to = e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length;
    e.preventDefault(); all[to].focus();
  });
  preview();
  title.focus(); title.select();
}
