// More key hints (ours, not read on the oracle): the buttons past the toolbars and the top bar that held Cmd (Ctrl off a
// Mac) labels too, each with a Keyboard Shortcuts sheet row's name (key-hints.js reads the keys from that row). Edit Section
// takes "Section's buttons" (Alt+Shift+E focuses it); the text bar's Bold, Italic, lists and Strike while writing; the
// developer menu's Keyboard Shortcuts takes ?. No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of two keys (0 or 1) when the row holds two]
export const MORE_HINTS = [
  ['#section-chrome [data-sc="edit"]', "Section's buttons"],
  ['#text-bar [data-fmt="bold"]', 'Bold'],
  ['#text-bar [data-fmt="italic"]', 'Italic'],
  ['#text-bar [data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar [data-fmt="numbered"]', 'Numbered list'],
  ['#text-bar [data-fmt="strike"]', 'Strikethrough'],
  ['#shortcuts-open', 'This sheet'],
];

// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac. null for no such row.
export function hintIn(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}
