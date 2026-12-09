// Smart punctuation while writing in a Text (ours, not read on the oracle; the developer menu's Smart punctuation turns it
// off for this browser). A typed " or ' curls by what is before it: nothing, a space or an opening bracket gives the opening
// mark, anything else the closing one, so don't gets a ’. -- gives an en dash, a third - an em dash, ... an ellipsis.
// The marks follow the page's Language (smart-quotes.js): „ “ in German, « » in French, 「」 in Japanese.
import { quotesFor } from './smart-quotes.js';

const OPEN_AFTER = /[\s\p{Ps}\p{Pi}–—]$/u;

// What to write for the letter typed after the text before it: { text, take }, take being how many letters at the caret's
// end it replaces, the typed one counted; or null when nothing changes. lang is the page's Language, English when none.
// A ' right after a letter or digit is the apostrophe ’ in every language (don’t, geht’s). A digit typed straight after an
// opening single mark at the start or after a space makes that mark the apostrophe: the ’90s, not ‘90s.
export function smartEdit(before, typed, lang) {
  if (/^\p{N}$/u.test(typed)) {
    const open = quotesFor(lang).single[0], rest = before.slice(0, -open.length);
    if (open.trim() !== '’' && before.endsWith(open) && (rest === '' || /\s$/u.test(rest))) return { text: '’' + typed, take: open.length + typed.length };
  }
  if (typed === '"' || typed === "'") {
    const set = quotesFor(lang), marks = typed === '"' ? set.double : set.single;
    if (!before || OPEN_AFTER.test(before) || before.endsWith(set.double[0]) || before.endsWith(set.single[0])) return { text: marks[0], take: 1 };
    return { text: typed === "'" && /[\p{L}\p{N}]\p{M}*$/u.test(before) ? '’' : marks[1], take: 1 };
  }
  if (typed === '-' && before.endsWith('-')) return { text: '–', take: 2 };
  if (typed === '-' && before.endsWith('–')) return { text: '—', take: 2 };
  if (typed === '.' && before.endsWith('..')) return { text: '…', take: 3 };
  return null;
}

// The letters to write in place of the typed one and those it takes in, or null.
export const smartPunct = (before, typed, lang) => smartEdit(before, typed, lang)?.text ?? null;

const KEY = 'fe-smart-punct';
export const smartPunctOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setSmartPunct = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} };

// After an insertText of one character, at a collapsed caret in a text node: makes the swap and returns what Backspace puts
// back ({ node, at, text, was }), or null. Code keeps its punctuation. Quotes follow doc's <html lang>.
export function smartType(doc, root, sel, typed) {
  if (!typed || [...typed].length !== 1 || !sel.rangeCount || !sel.isCollapsed) return null;
  const node = sel.focusNode, end = sel.focusOffset;
  const start = end - typed.length;
  if (node?.nodeType !== 3 || start < 0 || node.data.slice(start, end) !== typed || !root.contains(node) || node.parentElement.closest('pre, code, kbd, samp')) return null;
  const block = node.parentElement.closest('p, h1, h2, h3, h4, li, blockquote') ?? root;
  const r = doc.createRange();
  r.setStart(block, 0);
  r.setEnd(node, start);
  const edit = smartEdit(r.toString(), typed, doc.documentElement?.lang);
  // The letters it takes in sit in this text node, or it is left alone.
  if (!edit || end < edit.take) return null;
  const was = node.data.slice(end - edit.take, end);
  node.replaceData(end - edit.take, edit.take, edit.text);
  const at = end - edit.take + edit.text.length;
  sel.collapse(node, at);
  return { node, at, text: edit.text, was };
}

// Backspace right after a swap: the typed letters back, the caret after them. True when it did.
export function smartUndo(sel, last) {
  if (!last || !sel.isCollapsed || sel.focusNode !== last.node || sel.focusOffset !== last.at) return false;
  const { node, at, text, was } = last;
  if (!node.isConnected || node.data.slice(at - text.length, at) !== text) return false;
  node.replaceData(at - text.length, text.length, was);
  sel.collapse(node, at - text.length + was.length);
  return true;
}
