// Smart punctuation while writing in a Text (ours, not read on the oracle; the developer menu's Smart punctuation turns it
// off for this browser). A typed " or ' curls by what is before it: nothing, a space or an opening bracket gives the opening
// mark, anything else the closing one, so don't gets a ’. -- gives an en dash, a third - an em dash, ... an ellipsis.
// The marks are the page Language's (smart-quotes.js): „ “ in German, « » in French, 「」 in Japanese.
import { quotesFor } from './smart-quotes.js';

const OPENS = /(^|[\s([{“‘–—«‹„‚「『])$/;
const bare = (mark) => mark.replace(/\u00a0/g, '');

// What to write for the letter typed after the text before it: { text, take }, take being how many letters at the caret's
// end it replaces, the typed one counted; or null when nothing changes. A closing ' is the language's closing single mark
// only while one of its opening marks is left open in the text before; otherwise it is the apostrophe ’ (don’t, l’été).
export function smartEdit(before, typed, lang) {
  if (typed === '"' || typed === "'") {
    const set = quotesFor(lang), [open, close] = typed === '"' ? set.double : set.single;
    if (OPENS.test(before)) return { text: open, take: 1 };
    if (typed === '"' || before.lastIndexOf(bare(open)) <= before.lastIndexOf(bare(close))) return { text: typed === '"' ? close : '’', take: 1 };
    return { text: close, take: 1 };
  }
  if (typed === '-' && before.endsWith('-')) return { text: '–', take: 2 };
  if (typed === '-' && before.endsWith('–')) return { text: '—', take: 2 };
  if (typed === '.' && before.endsWith('..')) return { text: '…', take: 3 };
  return null;
}

// The letters to write in place of the typed one and those it takes in, or null.
export const smartPunct = (before, typed) => smartEdit(before, typed)?.text ?? null;

const KEY = 'fe-smart-punct';
export const smartPunctOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setSmartPunct = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} };

// After an insertText of one letter, at a collapsed caret in a text node: makes the swap and returns what Backspace puts
// back ({ node, at, text, was }), or null. Not in a Monospace block (pre). lang is the page's Language (else the canvas's).
export function smartType(doc, root, sel, typed, lang = doc.documentElement?.lang) {
  if (!typed || typed.length !== 1 || !sel.rangeCount || !sel.isCollapsed) return null;
  const node = sel.focusNode, end = sel.focusOffset;
  if (node?.nodeType !== 3 || node.data[end - 1] !== typed || !root.contains(node) || node.parentElement.closest('pre')) return null;
  const block = node.parentElement.closest('p, h1, h2, h3, h4, li, blockquote') ?? root;
  const r = doc.createRange();
  r.setStart(block, 0);
  r.setEnd(node, end - 1);
  const edit = smartEdit(r.toString(), typed, lang);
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
