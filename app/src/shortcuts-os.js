// The Keyboard Shortcuts sheet's keys for one system (ours): 'mac' or 'win', whichever the sheet's switch shows. No DOM
// here, so the search and the printed list can be checked in node. Mod is ⌘ on a Mac and Ctrl elsewhere, Alt is ⌥.
export const SYSTEMS = { mac: 'Mac', win: 'Windows' };
// A row whose keys differ by system beyond Mod and Alt: its keys on each, by the row's name.
export const SYSTEM_KEYS = { 'Go to line': { mac: 'Ctrl+G', win: 'Alt+G' } };
const NAMES = { mac: { Mod: '⌘', Alt: '⌥', Shift: '⇧', Ctrl: '⌃' }, win: { Mod: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Ctrl: 'Ctrl' } };
// The row's keys as written ('Mod+Shift+Z'), on that system.
export const keysFor = (row, system) => SYSTEM_KEYS[row.label]?.[system] ?? row.keys;
// The row's keys as the system shows them, one per <kbd>: ['⌘', '⇧', 'Z'] on a Mac, ['Ctrl', 'Shift', 'Z'] on Windows.
export const rowKeys = (row, system) => keysFor(row, system).split('+').map((k) => NAMES[system === 'mac' ? 'mac' : 'win'][k] ?? k);
// What a search looks in: the name, the keys as written, as Cmd, Ctrl and Option, and as the shown system writes them.
function findIn(r, system) {
  const k = keysFor(r, system), shown = rowKeys(r, system);
  return [r.label, k, k.replace(/Mod/g, 'Cmd').replace(/Alt/g, 'Option'), k.replace(/Mod/g, 'Ctrl'), rowKeys(r, 'mac').join(''), shown.join('+'), shown.join('')].join(' ').toLowerCase();
}
export const rowMatches = (row, q, system) => { const hay = findIn(row, system); return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w)); };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const kbdHtml = (row, system) => rowKeys(row, system).map((k) => `<kbd>${esc(k)}</kbd>`).join('');
// The sheet to print: the system in its heading, then every group in columns; no search box, no buttons.
export function printSheetHtml(rows, system) {
  const groups = [...new Set(rows.map((r) => r.group))];
  return `<h1 class="ks-print-title">Keyboard Shortcuts for ${esc(SYSTEMS[system] || SYSTEMS.win)}</h1>
<div class="ks-print-body">${groups.map((g) => `<section class="ks-group"><h3>${esc(g)}</h3><dl>${rows.filter((r) => r.group === g).map((r) => `<div class="ks-row"><dt>${esc(r.label)}</dt><dd>${kbdHtml(r, system)}</dd></div>`).join('')}</dl></section>`).join('')}</div>`;
}
