// More key labels for held Cmd (key-hints.js; ours): the text bar's Bold, Italic and list buttons while writing in a
// Text, Edit Section in the section chrome (Alt+Shift+E reaches it) and Keyboard Shortcuts in the developer menu.
// No DOM here, so node checks it (check-chrome.mjs). Each row names a Keyboard Shortcuts sheet row, so the two match.
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of a two-key row (0 or 1)], as key-hints.js's HINTS.
export const MORE_HINTS = [
  ['#text-bar button[data-fmt="bold"]', 'Bold'],
  ['#text-bar button[data-fmt="italic"]', 'Italic'],
  ['#text-bar button[data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar button[data-fmt="numbered"]', 'Numbered list'],
  ['#section-chrome button[data-sc="edit"]', "Section's buttons"],
  ['#shortcuts-open', 'This sheet'],
];

// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac. null: no such row.
export function hintFrom(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}
