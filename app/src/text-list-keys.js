// Ours, not read on the oracle (it lists only the Text Style keys and Cmd+B/I): while a Text is being written, Cmd+Shift+8
// (Ctrl+Shift+8 elsewhere) is the bar's Bullet List, Cmd+Shift+7 its Numbered List and Cmd+Shift+X its Strike. Read on e.code,
// so other keyboard layouts work. The bar's action name, or null.
const LIST_KEYS = { Digit8: 'bullet', Digit7: 'numbered', KeyX: 'strike' };
export const textListKey = (e) => ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && LIST_KEYS[e.code]) || null;
