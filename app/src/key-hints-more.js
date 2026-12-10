// More key hints (ours, key-hints.js): the text bar's Bold, Italic, Strike and list buttons while a Text is written, and
// Keyboard Shortcuts in the developer menu. Only buttons whose keys are a Keyboard Shortcuts sheet row: the section
// chrome's buttons, Link and the block actions menu's Hide on mobile have no keys yet, so they get no label.
// No DOM here, so node checks it (check-chrome.mjs).
import { keysOn } from './shortcuts-os.js';

// [the buttons, the sheet row's label, which of a two-key row (0 or 1)]
export const MORE_HINTS = [
  ['#text-bar [data-fmt="bold"]', 'Bold'],
  ['#text-bar [data-fmt="italic"]', 'Italic'],
  ['#text-bar [data-fmt="strike"]', 'Strikethrough'],
  ['#text-bar [data-fmt="bullet"]', 'Bulleted list'],
  ['#text-bar [data-fmt="numbered"]', 'Numbered list'],
  ['#shortcuts-open', 'This sheet'],
];

// A row's keys as one short label: 'Mod+D' → '⌘D' on a Mac, 'Ctrl+D' elsewhere; Delete is ⌫ on a Mac.
// rows: the sheet's rows ({ label, keys }); null when no row has that label.
export function hintIn(rows, label, pick, mac) {
  const row = rows.find((r) => r.label === label);
  if (!row) return null;
  const keys = keysOn(row.keys, mac ? 'mac' : 'win').map((k) => (mac && k === 'Delete' ? '⌫' : k));
  if (pick != null) keys.push(keys.pop().split(' ')[pick]);
  return keys.join(mac ? '' : '+');
}

// The keys to a block's toolbar and its section's buttons, as the pill of a block reached by Tab shows them (editor.js, J14;
// ours, the oracle's canvas shows no key hint): '⌥F10 tools · ⌥⇧E section' on a Mac, 'Alt+F10 tools · Alt+Shift+E section'
// elsewhere, from the sheet's rows so the two always match. '' when a row is missing, so no half hint shows.
export function routeHintIn(rows, mac) {
  const bar = hintIn(rows, 'Toolbar', null, mac), section = hintIn(rows, "Section's buttons", null, mac);
  return bar && section ? `${bar} tools · ${section} section` : '';
}
