// The Keyboard Shortcuts sheet's keys for either system (ours): a row's keys as a Mac or Windows writes them, the search
// over them, and the sheet as a printable page. No DOM here, so node checks it (check-search.mjs).
// Mod is Cmd on a Mac and Ctrl on Windows; Alt is Option on a Mac; Ctrl stays Ctrl (⌃ on a Mac).
export const SYSTEM_KEYS = {
  mac: { name: 'Mac', Mod: '⌘', Alt: '⌥', Shift: '⇧', Ctrl: '⌃' },
  win: { name: 'Windows', Mod: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Ctrl: 'Ctrl' },
};
export const systemOf = (s) => (s === 'mac' || s === 'win' ? s : null);
// A row's keys on that system, one name each: a row whose keys differ by system ({ own: { win: 'Alt+G' } }) gives its own.
export const keysOn = (keys, system) => { const n = SYSTEM_KEYS[system] || SYSTEM_KEYS.win; return keys.split('+').map((k) => (k !== 'name' && n[k]) || k); };
export const rowKeys = (row, system) => keysOn(row.own?.[system] ?? row.keys, system);
// What a search looks in: the name, the keys as written, and as the shown system writes them ('ctrl+d' on Windows, ⌘D on
// a Mac); Cmd, Option and Ctrl stay findable on either.
const findIn = (r, system) => {
  const keys = r.own?.[system] ?? r.keys, shown = rowKeys(r, system);
  return [r.label, keys, keys.replace(/Mod/g, 'Cmd').replace(/Alt/g, 'Option'), keys.replace(/Mod/g, 'Ctrl'), shown.join('+'), shown.join('')].join(' ').toLowerCase();
};
export const rowMatches = (row, q, system) => { const hay = findIn(row, system); return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w)); };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The sheet as a page of its own to print: every group in columns, the system in the heading, no search box, no buttons.
export function printSheetHtml(rows, system) {
  const groups = [...new Set(rows.map((r) => r.group))], name = (SYSTEM_KEYS[system] || SYSTEM_KEYS.win).name;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Keyboard Shortcuts (${name})</title><style>
@page { margin: 12mm; }
body { margin: 0; color: #000; font: 400 9pt/1.45 "Helvetica Neue", Helvetica, Arial, sans-serif; }
h1 { margin: 0 0 8pt; font-size: 13pt; font-weight: 600; }
.ksp-body { columns: 3; column-gap: 16pt; }
section { break-inside: avoid; margin-bottom: 8pt; }
h2 { margin: 0 0 2pt; font-size: 7.5pt; font-weight: 600; letter-spacing: .5px; text-transform: uppercase; color: #555; }
dl { margin: 0; }
dl > div { display: flex; justify-content: space-between; gap: 6pt; }
dt, dd { margin: 0; }
dd { white-space: nowrap; }
kbd { margin-left: 2pt; padding: 0 3pt; border: .5pt solid #999; border-radius: 2pt; font: inherit; font-size: 8pt; }
</style></head><body><h1>Keyboard Shortcuts (${name})</h1><div class="ksp-body">${groups.map((g) => `<section><h2>${esc(g)}</h2><dl>${rows.filter((r) => r.group === g).map((r) => `<div><dt>${esc(r.label)}</dt><dd>${rowKeys(r, system).map((k) => `<kbd>${esc(k)}</kbd>`).join('')}</dd></div>`).join('')}</dl></section>`).join('')}</div></body></html>`;
}
