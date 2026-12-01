// More buttons for the held-Cmd key labels (key-hints.js, ours): the text bar's Bold, Italic, Strike and list buttons
// while writing, the block actions menu's Hide on mobile and the developer menu's Keyboard Shortcuts. Only buttons whose
// keys do what the button does: no label on Link, Layers or a section's Move Up and Down, which have no key of their own.
// No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of a two-key row (0 or 1)], as key-hints.js's HINTS.
export const MORE_HINTS = [
  ['#text-bar [data-fmt="bold"]', 'Bold'],
  ['#text-bar [data-fmt="italic"]', 'Italic'],
  ['#text-bar [data-fmt="strike"]', 'Strikethrough'],
  ['#text-bar [data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar [data-fmt="numbered"]', 'Numbered list'],
  ['#context-menu [data-cm="hide-mobile"]', 'Hide on mobile'],
  ['#shortcuts-open', 'This sheet'],
];

// A sheet row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac.
export function hintIn(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}
