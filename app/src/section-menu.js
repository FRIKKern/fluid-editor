// A right press on an empty spot of a section's grid: a small menu at the pointer, drawn like the block menu
// (menus.js) and keyed like it (menu-keys.js). Paste here puts the copied block or group with its top left at the cell under
// the pointer, a group keeping its places relative to each other; Add Block here opens Add Block for that cell, as a
// double-click does (dblclick-add.js); Select All Blocks picks the section's shown blocks, as Cmd+A does (select-all.js);
// Edit Section opens the section's panel; Insert Row Here, Remove Row Here and Remove Empty Rows open or close rows at the
// pressed row (row-insert.js); Copy to Page and Move to Page open a submenu of the site's other pages (the Pages
// menu's list, without this one) and send the section to the end of the one picked; Split Section Here and Merge with Next
// Section break the section in two at the pressed row or join the next one to it (section-split.js); Copy Link to Section puts the section's address on the clipboard (section-link-copy.js). In Mobile view the menu has the row
// items alone, and they change the phone layout. Ours, not read on the oracle.
import { LAST_LINE } from './render.js';
import { placeArea } from './picture-drop.js';
import { sitePages } from './page-list.js';
import { keyFor } from './model-key.js';
import { copySectionIds } from './block-ids.js';
import { COPY_LINK_ROW } from './section-link-copy.js';

const item = (act, label, keys = '', off = false) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}"${off ? ' disabled' : ''}><span>${label}</span>${keys ? `<kbd>${keys}</kbd>` : ''}</button>`;
const more = (act, label, off = false) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}"${off ? ' disabled' : ''} aria-haspopup="menu" aria-expanded="false"><span>${label}</span><span class="cm-more">›</span></button>`;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const TO_PAGE = { 'sm-copy-to': 'Copy to Page', 'sm-move-to': 'Move to Page' };

// The row items (row-insert.js): Insert Row Here, Remove Row Here off when a block starts or ends in the row (blocker: its
// name, said on the row), Remove Empty Rows off when the section has none. On the phone the menu is these alone.
const rowItems = ({ blocker = null, empties = 0 }) => [
  item('sm-row-in', 'Insert Row Here'),
  item('sm-row-out', 'Remove Row Here', '', !!blocker).replace('<button ', blocker ? `<button title="${esc(blocker)} sits in this row" ` : '<button '),
  item('sm-rows-empty', 'Remove Empty Rows', '', !empties),
];

export function sectionMenuHtml({ canPaste, canEarlier = false, phone = false, rows = {}, split = false, merge = false }) {
  if (phone) return rowItems(rows).join('');
  return [
    item('sm-paste', 'Paste here', '', !canPaste),
    item('sm-place', 'Paste in Place', '⌘ ⇧ V', !canPaste), // the clip's own cells (paste-place.js)
    more('sm-earlier', 'Paste Earlier Copy', !canEarlier), // its pick pastes at the cell as Paste here does (clip-history.js)
    item('sm-add', 'Add Block here'),
    '<hr>',
    item('sm-all', 'Select All Blocks', '⌘ A'),
    item('sm-edit', 'Edit Section'),
    COPY_LINK_ROW, // the section's address on the clipboard (section-link-copy.js)
    '<hr>',
    ...rowItems(rows),
    item('sm-split', 'Split Section Here', '', !split),
    item('sm-merge', 'Merge with Next Section', '', !merge),
    '<hr>',
    more('sm-copy-to', TO_PAGE['sm-copy-to']),
    more('sm-move-to', TO_PAGE['sm-move-to']),
  ].join('');
}

// The submenu: a row for each of the site's other pages; current is the page being edited (null for the demo).
export const toPageMenuHtml = (current) => sitePages().filter((p) => (p.name ?? null) !== (current ?? null))
  .map(({ name, title }) => `<button type="button" class="cm-item" role="menuitem" data-cm="sm-to" data-page="${esc(name ?? '')}" aria-label="${esc(title)}"><span>${esc(title)}</span></button>`).join('');

// A copy of the section, with new ids for it and its blocks, added at the end of page name's model as this browser keeps it
// (its key), else as it starts (start(name)). True once written; false when the page cannot be read or the store is full.
export async function sendSection(section, name, { start, newId, store = globalThis.localStorage }) {
  const key = keyFor(name);
  if (!key) return false;
  let m = null;
  try {
    const kept = store.getItem(key);
    m = kept != null ? JSON.parse(kept) : await start(name);
  } catch { return false; }
  if (!Array.isArray(m?.sections)) return false;
  m.sections.push(copySectionIds(JSON.parse(JSON.stringify(section)), m.sections, newId));
  try { store.setItem(key, JSON.stringify(m)); return true; } catch { return false; }
}

// Copy to Page and Move to Page on the section menu (menu), their pages in sub, set beside the row as Arrange's is. open(row)
// opens the submenu for a row of theirs (false for any other row); a page's press sends the section there (sendSection),
// then Move's removeHere(sid) takes it off this page in one undo step; say() gives the outcome.
export function bindSectionPages({ menu, sub, stage, current, section, start, newId, removeHere, say }) {
  const unlit = () => menu.querySelectorAll('.is-sub').forEach((x) => { x.classList.remove('is-sub'); x.setAttribute('aria-expanded', 'false'); });
  const open = (row) => {
    const act = row?.dataset.cm;
    if (!TO_PAGE[act] || row.disabled) return false;
    sub.classList.remove('cm-props', 'cm-earlier');
    sub.innerHTML = toPageMenuHtml(current);
    sub.dataset.how = act;
    sub.setAttribute('aria-label', TO_PAGE[act]);
    const r = row.getBoundingClientRect(), st = stage.getBoundingClientRect();
    Object.assign(sub.style, { left: `${r.right - st.left + 4}px`, top: `${r.top - st.top}px` });
    sub.hidden = false;
    unlit();
    row.classList.add('is-sub');
    row.setAttribute('aria-expanded', 'true');
    return true;
  };
  sub.addEventListener('click', async (e) => {
    const it = e.target.closest('button[data-cm="sm-to"]');
    if (!it) return;
    e.stopImmediatePropagation();
    const sid = menu.dataset.sid, move = sub.dataset.how === 'sm-move-to', name = it.dataset.page || null, title = it.getAttribute('aria-label');
    menu.hidden = true; sub.hidden = true; unlit();
    const s = section(sid);
    if (!s) return;
    if (move && s.locked) { say('Section locked'); return; } // a locked section stays on its page (section-lock.js)
    const snap = JSON.parse(JSON.stringify(s));
    if (!(await sendSection(snap, name, { start, newId }))) { say(`Could not ${move ? 'move' : 'copy'} to ${title}`); return; }
    if (move) removeHere(sid);
    say(`${move ? 'Moved' : 'Copied'} to ${title}`);
  });
  return { open };
}

// The rows and columns the clip moves by so its top left (the group's box) lands on the cell, the whole box kept inside
// the section's columns and rows as a double-click's block is (placeArea). clip: the copied blocks; rows: the section's
// desktop rows.
export function cellShift(clip, cell, rows) {
  const as = clip.map((b) => b.layout.desktop.area);
  const box = [Math.min(...as.map((a) => a[0])), Math.min(...as.map((a) => a[1])), Math.max(...as.map((a) => a[2])), Math.max(...as.map((a) => a[3]))];
  const to = placeArea(cell, box, LAST_LINE.desktop, rows);
  return [to[0] - box[0], to[1] - box[1]];
}
