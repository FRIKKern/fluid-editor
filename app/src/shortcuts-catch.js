// The Keyboard Shortcuts sheet's key catcher (ours): Press keys (or Alt+K in the Search box) takes the next key
// combination pressed, writes it as the shown system writes keys, and keeps only the rows with exactly those keys.
// No DOM here, so node checks it (check-search.mjs). Mod is Cmd on a Mac and Ctrl on Windows (shortcuts-os.js).
import { keysOn } from './shortcuts-os.js';

const ORDER = ['Mod', 'Ctrl', 'Alt', 'Shift'];
const NAMES = { Period: '.', Comma: ',', Slash: '/', Backslash: '\\', Quote: "'", Semicolon: ';', BracketLeft: '[', BracketRight: ']', Equal: '=', Minus: '-', Backquote: '`', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const LONE = /^(Shift|Control|Alt|AltGraph|Meta|OS|CapsLock|Fn)$/;
// 'Mod+Shift+D' for a keydown with Cmd (Ctrl on Windows), Shift and D; null for a lone modifier or a key with no name.
export function comboOf(e, system) {
  if (!e || LONE.test(e.key || '')) return null;
  const mac = system === 'mac', code = e.code || '';
  if (!mac && e.metaKey) return null; // the Windows key is no shortcut here
  const key = /^Key[A-Z]$/.test(code) ? code.slice(3) : /^(Digit|Numpad)\d$/.test(code) ? code.slice(-1) : NAMES[code]
    || (/^(F\d+|Delete|Backspace|Escape|Enter|Space|Home|End|PageUp|PageDown)$/.test(code) ? code : null)
    || (e.key?.length === 1 && e.key !== ' ' ? e.key.toUpperCase() : null);
  if (!key) return null;
  const mods = [(mac ? e.metaKey : e.ctrlKey) && 'Mod', mac && e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean);
  return [...mods, key].join('+');
}
// One key set in a common order, so 'Shift+Alt+M' and 'Alt+Shift+M' are the same; Ctrl is Mod on Windows; ? is Shift+/.
const norm = (set, system) => {
  let parts = set.split('+'), key = parts.pop();
  if (key === '?' && !parts.length) [parts, key] = [['Shift'], '/'];
  const mods = [...new Set(parts.map((p) => (system !== 'mac' && p === 'Ctrl' ? 'Mod' : p)))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return [...mods, key].join('+');
};
// Every key set a row's keys name: 'Mod+Alt+6 5 4 3' is four, 'Shift+↑ ↓' two, 'Mod+Arrow' the four arrows; a held row none.
const setsOf = (row, system) => {
  if (row.hold) return [];
  const [first, ...more] = (row.own?.[system] ?? row.keys).split(' '), cut = first.lastIndexOf('+') + 1, pre = first.slice(0, cut);
  return [first.slice(cut), ...more].flatMap((k) => (k === 'Arrow' ? ['↑', '↓', '←', '→'] : [k])).map((k) => norm(pre + k, system));
};
export const rowHasCombo = (row, combo, system) => !!combo && setsOf(row, system).includes(norm(combo, system));
export const rowsWithCombo = (rows, combo, system) => rows.filter((r) => rowHasCombo(r, combo, system));
// The combination as the sheet writes keys: ⌘⇧D on a Mac, Ctrl+Shift+D on Windows.
export const comboText = (combo, system) => keysOn(combo, system).join(system === 'mac' ? '' : '+');
export const freeText = (combo, system) => `No shortcut uses ${comboText(combo, system)}`;
