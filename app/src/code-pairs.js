import { foldsOf, fullOf, realOf, showRange } from './code-fold.js';
import { FIELD, write } from './code-keys.js';

// Typing an opening bracket or a quote in a CSS, HTML or JavaScript editor (ours, not read on the oracle): at a caret with
// only space, a closer or the line's end after it, the pair goes in with the caret between; a selection is wrapped and
// stays selected. A quote right after a letter or digit adds none. The closer typed right before its twin steps over it.
// In HTML, > finishing an open tag adds its closing tag after the caret, never for a void tag, a self-closing /> or a
// closing tag. Markdown and Plain Text: null, the key types as it is.
const CODE = new Set(['css', 'html', 'javascript']);
const OPEN = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const at = (value, c) => ({ value, start: c, end: c });

export function codePair(v, s, e, ch, lang) {
  if (!CODE.has(lang)) return null;
  const before = v.slice(0, s), after = v.slice(e);
  if (ch === '>') {
    if (lang !== 'html' || s !== e) return null;
    const tag = /<([A-Za-z][\w-]*)(\s[^<>]*)?$/.exec(before);
    if (!tag || ((tag[2] || '').split('"').length % 2 === 0) || ((tag[2] || '').split("'").length % 2 === 0)) return null;
    const name = tag[1].toLowerCase(), shut = '</' + tag[1] + '>';
    const close = !before.endsWith('/') && !VOID.has(name) && !after.toLowerCase().startsWith('</' + name);
    return at(before + '>' + (close ? shut : '') + after, s + 1);
  }
  if (s === e && ')]}"\'`'.includes(ch) && v[s] === ch) return at(v, s + 1);
  const close = OPEN[ch];
  if (!close) return null;
  if (s !== e) return { value: before + ch + v.slice(s, e) + close + after, start: s + 1, end: e + 1 };
  if (close === ch && /[\p{L}\p{N}_]/u.test(v[s - 1] || '')) return null;
  if (s < v.length && !/[\s)\]}]/.test(v[s])) return null;
  return at(before + ch + close + after, s + 1);
}

// Backspace between an empty pair, (|) or "|", takes both.
export function codeUnpair(v, s, e, lang) {
  if (!CODE.has(lang) || s !== e || !s || OPEN[v[s - 1]] !== v[s] || v[s] === undefined) return null;
  return at(v.slice(0, s - 1) + v.slice(s + 1), s - 1);
}

// One edit of the field (code-keys.js write), so one undo takes it back. Before the fold's own beforeinput (editor.js).
let busy = false;
globalThis.document?.addEventListener('beforeinput', (e) => {
  const f = !busy && !e.isComposing && e.target.matches?.(FIELD) ? e.target : null;
  if (!f) return;
  const lang = f.closest('.bp-code')?.dataset.lang, v = fullOf(f), s = realOf(f, f.selectionStart), end = realOf(f, f.selectionEnd);
  let r = null;
  if (e.inputType === 'insertText' && e.data?.length === 1) r = codePair(v, s, end, e.data, lang);
  else if (e.inputType === 'deleteContentBackward') r = codeUnpair(v, s, end, lang);
  if (!r) return;
  e.preventDefault(); e.stopPropagation();
  if (r.value === v) { // stepping over: only the caret moves
    const folded = foldsOf(f);
    showRange(f, r.start, r.end);
    if (folded) f.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  busy = true;
  try { write(f, r); } finally { busy = false; }
}, true);
