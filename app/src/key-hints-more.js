// More key hints (key-hints.js; ours): held Cmd (Ctrl off a Mac) also labels the text bar's Bold, Italic, Bulleted and
// Numbered List while writing, the section chrome's Edit Section (Alt+Shift+E reaches the section's buttons) and the
// developer menu's Keyboard Shortcuts (?). No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of a two-key row's keys (0 or 1)], as HINTS in key-hints.js.
export const MORE_HINTS = [
  ['#text-bar [data-fmt="bold"]', 'Bold'],
  ['#text-bar [data-fmt="italic"]', 'Italic'],
  ['#text-bar [data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar [data-fmt="numbered"]', 'Numbered list'],
  ['#section-chrome [data-sc="edit"]', "Section's buttons"],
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
