// A right press on an empty spot of a section's grid, on desktop: a small menu at the pointer, drawn like the block menu
// (menus.js) and keyed like it (menu-keys.js). Paste here puts the copied block or group with its top left at the cell under
// the pointer, a group keeping its places relative to each other; Add Block here opens Add Block for that cell, as a
// double-click does (dblclick-add.js); Select All Blocks picks the section's shown blocks, as Cmd+A does (select-all.js);
// Edit Section opens the section's panel. Ours, not read on the oracle.
import { LAST_LINE } from './render.js';
import { placeArea } from './picture-drop.js';

const item = (act, label, keys = '', off = false) => `<button type="button" class="cm-item" role="menuitem" data-cm="${act}" aria-label="${label}"${off ? ' disabled' : ''}><span>${label}</span>${keys ? `<kbd>${keys}</kbd>` : ''}</button>`;

export function sectionMenuHtml({ canPaste }) {
  return [
    item('sm-paste', 'Paste here', '', !canPaste),
    item('sm-add', 'Add Block here'),
    '<hr>',
    item('sm-all', 'Select All Blocks', '⌘ A'),
    item('sm-edit', 'Edit Section'),
  ].join('');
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
