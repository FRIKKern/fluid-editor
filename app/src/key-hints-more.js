// More key hints (ours, not read on the oracle), spread into key-hints.js's HINTS: the section chrome's Edit Section, the block
// menu's Hide on mobile, the text bar's Bold, Italic, Strike and list buttons while writing, and Keyboard Shortcuts in the
// developer menu. Each names a row of the Keyboard Shortcuts sheet (shortcuts-sheet.js SHORTCUTS), so the label and the sheet
// always match; a button with no row there gets no label. No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of a two-key row's keys (0 or 1)]
export const MORE_HINTS = [
  ['#section-chrome button[data-sc="edit"]', "Section's buttons"],
  ['.cm-item[data-cm="hide-mobile"]', 'Hide on mobile'],
  ['#text-bar .tx-btn[data-fmt="bold"]', 'Bold'],
  ['#text-bar .tx-btn[data-fmt="italic"]', 'Italic'],
  ['#text-bar .tx-btn[data-fmt="strike"]', 'Strikethrough'],
  ['#text-bar .tx-btn[data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar .tx-btn[data-fmt="numbered"]', 'Numbered list'],
  ['#shortcuts-open', 'This sheet'],
];

// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac. rows: SHORTCUTS.
export function hintIn(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}
