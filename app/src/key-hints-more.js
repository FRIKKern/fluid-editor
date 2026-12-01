// More key hints (ours, beside key-hints.js): the text bar's Bold, Italic, Bullet List and Numbered List while a Text is
// being written, and Keyboard Shortcuts in the developer menu. Each row is [the buttons, the sheet row's label, which key
// when the row holds two], as key-hints.js's HINTS. No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// Held Cmd while writing in a Text labels these only: the text bar is the one bar on screen then.
export const WRITING_HINTS = [
  ['#text-bar [data-fmt="bold"]', 'Bold'],
  ['#text-bar [data-fmt="italic"]', 'Italic'],
  ['#text-bar [data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar [data-fmt="numbered"]', 'Numbered list'],
];
export const MORE_HINTS = [
  ['#shortcuts-open', 'This sheet'],
  ...WRITING_HINTS,
];

// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac.
export function hintIn(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}
