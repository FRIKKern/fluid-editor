// The Keyboard Shortcuts sheet's keys for Mac or Windows (ours): a row's keys as one system writes them, what a search
// looks in for that system, and the sheet as a page to print. Mod is ⌘ on a Mac and Ctrl elsewhere, Alt is ⌥, Shift ⇧,
// Ctrl ⌃. A row whose keys differ by system beyond that names each system's own in SYSTEM_KEYS, by its label.
export const SYSTEMS = { mac: 'Mac', win: 'Windows' };
export const SYSTEM_KEYS = { 'Go to line': { mac: 'Ctrl+G', win: 'Alt+G' } };
const NAMES = { mac: { Mod: '⌘', Ctrl: '⌃', Alt: '⌥', Shift: '⇧' }, win: { Mod: 'Ctrl', Ctrl: 'Ctrl', Alt: 'Alt', Shift: 'Shift' } };
// The row's keys as written for that system: 'Mod+Shift+Z', or 'Alt+G' for Go to line on Windows.
export const keysIn = (row, system) => SYSTEM_KEYS[row.label]?.[system] ?? row.keys;
export const namesOf = (keys, system) => keys.split('+').map((k) => NAMES[system === 'mac' ? 'mac' : 'win'][k] ?? k);
// One name per key: ['Ctrl', 'Shift', 'Z'] on Windows, ['⌘', '⇧', 'Z'] on a Mac.
export const rowKeys = (row, system) => namesOf(keysIn(row, system), system);

// What a search looks in: the name, the keys as the shown system writes them ('ctrl+shift+z', '⌘⇧z'), and the keys as
// written in the list with Cmd, Ctrl and Option for Mod and Alt, so 'cmd+/' still finds Comment on either system.
export function rowFinds(row, q, system) {
  const keys = keysIn(row, system), shown = rowKeys(row, system);
  const hay = [row.label, keys, shown.join('+'), shown.join(''), keys.replace(/Mod/g, 'Cmd').replace(/Alt/g, 'Option'), keys.replace(/Mod/g, 'Ctrl'), namesOf(keys, 'mac').join('')].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const PRINT_CSS = `@page { margin: 12mm; }
body { margin: 0; color: #000; font: 400 9pt/14pt "Helvetica Neue", Helvetica, Arial, sans-serif; }
.ksp-title { margin: 0 0 10pt; font-size: 14pt; font-weight: 600; }
.ksp-body { columns: 3; column-gap: 18pt; }
.ksp-group { break-inside: avoid; margin-bottom: 10pt; }
.ksp-group h2 { margin: 0 0 2pt; font-size: 8pt; font-weight: 600; letter-spacing: .5px; text-transform: uppercase; color: #555; }
.ksp-group dl { margin: 0; }
.ksp-row { display: flex; justify-content: space-between; gap: 6pt; break-inside: avoid; }
.ksp-row dt, .ksp-row dd { margin: 0; }
.ksp-row dd { white-space: nowrap; }
.ksp-row kbd { margin-left: 2pt; padding: 0 3pt; border: 0.5pt solid #999; border-radius: 2pt; font-family: inherit; font-size: 8pt; }`;
// The sheet as a page of its own to print: every group in columns under a heading that names the system, no search box
// and no buttons.
export function printSheetHtml(rows, system) {
  const groups = [...new Set(rows.map((r) => r.group))], title = `Keyboard Shortcuts for ${SYSTEMS[system] || SYSTEMS.win}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${PRINT_CSS}</style></head><body>
<h1 class="ksp-title">${esc(title)}</h1>
<div class="ksp-body">${groups.map((g) => `<section class="ksp-group"><h2>${esc(g)}</h2><dl>${rows.filter((r) => r.group === g).map((r) => `<div class="ksp-row"><dt>${esc(r.label)}</dt><dd>${rowKeys(r, system).map((k) => `<kbd>${esc(k)}</kbd>`).join('')}</dd></div>`).join('')}</dl></section>`).join('')}</div>
</body></html>`;
}
