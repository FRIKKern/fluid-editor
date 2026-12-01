// More key hints (key-hints.js, ours): the text bar's Bold, Italic, Bullet List and Numbered List while writing in a Text,
// and Keyboard Shortcuts in the developer menu. Each names a row of the Keyboard Shortcuts sheet (SHORTCUTS), so the label
// and the sheet always match. No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of 'Shift+↑ ↓' (0 or 1) when the row holds two keys]
export const MORE_HINTS = [
  ['#text-bar [data-fmt="bold"]', 'Bold'],
  ['#text-bar [data-fmt="italic"]', 'Italic'],
  ['#text-bar [data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar [data-fmt="numbered"]', 'Numbered list'],
  ['#shortcuts-open', 'This sheet'],
];

// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac.
export function hintFrom(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}
