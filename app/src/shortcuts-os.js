// The Keyboard Shortcuts sheet's rows and their keys on each system (ours, not on the oracle). Mod is Cmd on a Mac and
// Ctrl elsewhere, Alt is Option on a Mac. A row whose keys differ by more than those names has them in SYSTEM_KEYS.
// printSheetHtml is the sheet as a page to print: every group in columns, no search, no buttons, the system in its title.
// No page is read here, so the search's own check loads this file in node.
// A new shortcut is one row in SHORTCUTS.
export const SHORTCUTS = [
  ['Blocks', 'Copy', 'Mod+C'],
  ['Blocks', 'Cut', 'Mod+X'],
  ['Blocks', 'Paste', 'Mod+V'],
  ['Blocks', 'Duplicate', 'Mod+D'],
  ['Blocks', 'Delete', 'Delete'],
  ['Blocks', 'Move', '↑ ↓ ← →'],
  ['Blocks', 'Move the end edges', 'Mod+Arrow'],
  ['Blocks', 'Move the start edges', 'Mod+Shift+Arrow'],
  ['Blocks', 'One step forward or backward', 'Shift+↑ ↓'],
  ['Blocks', 'To the front or back', 'Alt+Shift+↑ ↓'],
  ['Blocks', "Select the section's blocks", 'Mod+A'],
  ['Blocks', 'Stack', 'Shift+S'],
  ['Blocks', 'Hide on desktop', 'Mod+Shift+H'],
  ['Blocks', 'Hide on mobile', 'Mod+Alt+H'],
  ['Blocks', 'Copy Transforms', 'Mod+Alt+C'],
  ['Blocks', 'Paste Transforms', 'Mod+Alt+V'],
  ['Blocks', 'Lock or unlock', 'Mod+Shift+L'],
  ['Blocks', 'Copy while dragging', 'Alt+drag', 'hold'],
  ['Blocks', 'Keep a drag on one line', 'Shift+drag', 'hold'],
  ['Blocks', 'Add to the selection', 'Shift+click', 'hold'],
  ['Blocks', 'Add the focused block to the selection', 'Shift+Enter'],
  ['Blocks', 'Let the block go', 'Escape'],
  ['Writing', 'Bold', 'Mod+B'],
  ['Writing', 'Italic', 'Mod+I'],
  ['Writing', 'Heading 1 to 4', 'Mod+Alt+6 5 4 3'],
  ['Writing', 'Paragraph 1 to 3', 'Mod+Alt+2 1 0'],
  ['Writing', 'Raise Markdown headings a level', 'Mod+Alt+='],
  ['Writing', 'Lower Markdown headings a level', 'Mod+Alt+-'],
  ['Writing', 'Monospace', 'Mod+Alt+M'],
  ['Writing', 'Bulleted list', 'Mod+Shift+8'],
  ['Writing', 'Numbered list', 'Mod+Shift+7'],
  ['Writing', 'Strikethrough', 'Mod+Shift+X'],
  ['Writing', 'Paste as plain text', 'Mod+Shift+V'],
  ['Code', 'Find', 'Mod+F'],
  ['Code', 'Indent', 'Mod+]'],
  ['Code', 'Outdent', 'Mod+['],
  ['Code', 'Comment or uncomment', 'Mod+/'],
  ['Code', 'Move lines up or down', 'Alt+↑ ↓'],
  ['Code', 'Next match', 'Mod+G'],
  ['Code', 'Go to line', 'Ctrl+G'],
  ['Code', 'Fold', 'Mod+Alt+['],
  ['Code', 'Unfold', 'Mod+Alt+]'],
  ['Code', 'To the matching bracket', 'Mod+Shift+\\'],
  ['Page', 'Undo', 'Mod+Z'],
  ['Page', 'Redo', 'Mod+Shift+Z'],
  ['Page', 'Save', 'Mod+S'],
  ['Page', 'Preview', 'Mod+Shift+P'],
  ['Page', 'Show grid', "Mod+'"],
  ['Page', 'Show hidden blocks', 'Mod+Shift+.'],
  ['Page', 'Desktop or Mobile view', 'Alt+Shift+M'],
  ['Keyboard reach', 'Toolbar', 'Alt+F10'],
  ['Keyboard reach', 'Block actions menu', 'Shift+F10'],
  ['Keyboard reach', "Section's buttons", 'Alt+Shift+E'],
  ['Keyboard reach', 'This sheet', '?'],
].map(([group, label, keys, hold]) => ({ group, label, keys, hold: hold === 'hold' }));

// Keys a system writes its own way: Go to line in the Code view is Ctrl+G on a Mac, Alt+G elsewhere (code-goto.js).
export const SYSTEM_KEYS = { 'Go to line': { mac: 'Ctrl+G', win: 'Alt+G' } };
export const SYSTEMS = { mac: 'Mac', win: 'Windows' };
export const SYSTEM = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgentData?.platform || globalThis.navigator?.platform || '') ? 'mac' : 'win';
const NAMES = { mac: { Mod: '⌘', Alt: '⌥', Shift: '⇧', Ctrl: '⌃' }, win: { Mod: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Ctrl: 'Ctrl' } };
// 'Mod+Shift+Z' as its keys on a system: ⌘ ⇧ Z on a Mac, Ctrl Shift Z elsewhere.
export const keysOf = (keys, mac = SYSTEM === 'mac') => keys.split('+').map((k) => NAMES[mac ? 'mac' : 'win'][k] ?? k);
// A row's keys as written, on a system: its SYSTEM_KEYS line when it has one.
export const rowKeyText = (row, system = SYSTEM) => SYSTEM_KEYS[row.label]?.[system] ?? row.keys;
// A row's keys on a system, one name each: rowKeys({ keys: 'Mod+Shift+Z' }, 'win') is ['Ctrl', 'Shift', 'Z'].
export const rowKeys = (row, system = SYSTEM) => keysOf(rowKeyText(row, system), system === 'mac');
// What a search looks in: the name, the keys as written, as Cmd, Ctrl and Option, and as the shown system writes them
// ('ctrl+d' and 'ctrld' on Windows, '⌘d' on a Mac).
const findIn = (r, system) => {
  const k = rowKeyText(r, system), shown = rowKeys(r, system);
  return [r.label, k, k.replace(/Mod/g, 'Cmd').replace(/Alt/g, 'Option'), k.replace(/Mod/g, 'Ctrl'), keysOf(k, true).join(''), shown.join('+'), shown.join('')].join(' ').toLowerCase();
};
export const matches = (row, q, system = SYSTEM) => { const hay = findIn(row, system); return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w)); };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const kbdHtml = (row, system = SYSTEM) => rowKeys(row, system).map((k) => `<kbd>${esc(k)}</kbd>`).join('');

// The sheet to print, a page of its own: one or two sheets of paper, three columns of groups, a group never split.
export function printSheetHtml(rows = SHORTCUTS, system = SYSTEM) {
  const groups = [...new Set(rows.map((r) => r.group))], title = `Keyboard Shortcuts (${SYSTEMS[system] || system})`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page { margin: 12mm; }
body { margin: 0; color: #0e0e0e; font: 400 9.5pt/1.45 "Helvetica Neue", Helvetica, Arial, sans-serif; }
h1 { margin: 0 0 10pt; font-size: 14pt; font-weight: 600; }
.ksp-body { columns: 3; column-gap: 18pt; }
section { break-inside: avoid; margin-bottom: 10pt; }
h2 { margin: 0 0 3pt; font-size: 8pt; font-weight: 600; letter-spacing: .5px; text-transform: uppercase; color: #555; }
dl { margin: 0; }
dl div { display: flex; justify-content: space-between; gap: 6pt; border-bottom: .5pt solid #e4e4e4; }
dt, dd { margin: 0; }
dd { white-space: nowrap; }
kbd { margin-left: 2pt; padding: 0 3pt; border: .5pt solid #bbb; border-radius: 2pt; font: inherit; font-size: 8pt; }
</style></head><body><h1>${esc(title)}</h1><div class="ksp-body">${groups.map((g) => `<section><h2>${esc(g)}</h2><dl>${rows.filter((r) => r.group === g).map((r) => `<div><dt>${esc(r.label)}</dt><dd>${kbdHtml(r, system)}</dd></div>`).join('')}</dl></section>`).join('')}</div></body></html>`;
}
