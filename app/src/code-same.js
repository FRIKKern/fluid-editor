// Same-word marks in a Code, Markdown or Embed data editor, in the panel and the Code Editor view (ours, not read on the
// oracle). A whole word selected, or the caret resting in one for half a second, gets a soft box round every other
// whole-word use of it, drawn over the text by the painter (code-find.js hands codeLines the marks), never written into
// it; the marks leave with the next caret move. Cmd+Shift+L (Ctrl+Shift+L elsewhere) selects every use: typing, Backspace,
// Delete and paste change them all together, each change one edit of the field; Escape goes back to the one selection.
// Marks need two or more letters. The view's status line reads "7 uses" (code-goto.js).
import { foldsOf, fullOf, realOf, showRange } from './code-fold.js';
import { FIELD, write } from './code-keys.js';

const WORD = /[\p{L}\p{N}_]/u;
const isWord = (ch) => !!ch && WORD.test(ch);

// The whole word the offset sits in or touches: wordAt('let total = total + 1', 6) is { at: 4, word: 'total' }.
export function wordAt(text, offset) {
  let a = offset, b = offset;
  while (a > 0 && isWord(text[a - 1])) a--;
  while (b < text.length && isWord(text[b])) b++;
  return b > a ? { at: a, word: text.slice(a, b) } : null;
}
// Every other whole-word use of word in text, not the one starting at from; none for a word under two letters.
export function sameWordSpans(text, word, from) {
  const out = [];
  if (!word || [...word].length < 2 || ![...word].every(isWord)) return out;
  const take = (i) => { if (i !== from && !isWord(text[i - 1]) && !isWord(text[i + word.length])) out.push({ at: i, len: word.length }); };
  if (typeof text !== 'string' || typeof word !== 'string') {
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) take(i);
    return out;
  }
  for (const i of startsOf(text, word)) take(i);
  return out;
}
// Every place word starts in text, overlaps and all (each i where text.indexOf(word, i) === i), in one pass (KMP):
// stepping indexOf(word, i + 1) compared the word again at each of them, so a long word inside a longer run of its
// letters took time of their lengths multiplied.
function startsOf(text, word) {
  const m = word.length, back = new Int32Array(m), out = [];
  for (let i = 1, k = 0; i < m; i++) {
    while (k && word.charCodeAt(i) !== word.charCodeAt(k)) k = back[k - 1];
    if (word.charCodeAt(i) === word.charCodeAt(k)) k++;
    back[i] = k;
  }
  for (let i = 0, k = 0; i < text.length; i++) {
    while (k && text.charCodeAt(i) !== word.charCodeAt(k)) k = back[k - 1];
    if (text.charCodeAt(i) === word.charCodeAt(k)) k++;
    if (k === m) { out.push(i - m + 1); k = back[k - 1]; }
  }
  return out;
}
// Each span swapped for put; caret is the end of the last one, spans where each now sits.
export function replaceAllSpans(text, spans, put) {
  const list = [...spans].sort((x, y) => x.at - y.at), moved = [];
  let out = '', last = 0;
  for (const s of list) {
    out += text.slice(last, s.at);
    moved.push({ at: out.length, len: put.length });
    out += put;
    last = s.at + s.len;
  }
  out += text.slice(last);
  return { text: out, caret: moved.length ? moved.at(-1).at + put.length : 0, spans: moved };
}

let rested = null, timer = 0, multi = null, busy = false;
const fieldNow = () => { const f = globalThis.document?.activeElement; return f?.matches?.(FIELD) ? f : null; };
const repaint = () => document.dispatchEvent(new Event('selectionchange'));

// The word under the field's selection (a whole word) or rested caret, with its other uses.
function current(f) {
  const text = fullOf(f), s = realOf(f, f.selectionStart), e = realOf(f, f.selectionEnd);
  if (multi?.f === f) return { word: multi.word, spans: multi.spans.filter((_, k) => k !== multi.main) };
  const w = s < e ? wordAt(text, s) : rested?.f === f && rested.pos === s ? wordAt(text, s) : null;
  if (!w || (s < e && (w.at !== s || w.word.length !== e - s))) return null;
  const spans = sameWordSpans(text, w.word, w.at);
  return spans.length ? { ...w, spans } : null;
}
// The marks for codeLines: [from, to, class] for each other use, when text is the focused field's.
export function sameMarks(text) {
  const f = fieldNow();
  if (!f || fullOf(f) !== text) return [];
  return (current(f)?.spans || []).map((p) => [p.at, p.at + p.len, 'c-same']);
}
// Every use of the word in the field, for the status line; 0 with no marks.
export function usesIn(f) {
  const c = f && f === fieldNow() ? current(f) : null;
  return c ? c.spans.length + 1 : 0;
}

// Cmd+Shift+L: every use selected, the one under the selection leading.
function selectAll(f) {
  const text = fullOf(f), s = realOf(f, f.selectionStart), e = realOf(f, f.selectionEnd), w = wordAt(text, s);
  if (!w || (s < e && (w.at !== s || w.word.length !== e - s))) return;
  const others = sameWordSpans(text, w.word, w.at);
  if (!others.length) return;
  const spans = [...others, { at: w.at, len: w.word.length }].sort((x, y) => x.at - y.at);
  if (foldsOf(f)) { showRange(f, spans[0].at, spans.at(-1).at + w.word.length); f.dispatchEvent(new Event('input', { bubbles: true })); }
  multi = { f, word: w.word, spans, main: spans.findIndex((p) => p.at === w.at) };
  showRange(f, w.at, w.at + w.word.length);
  repaint();
}
// One change made at every use: the leading use's text becomes next, the caret at col within it.
function change(next, col) {
  const { f, spans, main } = multi, r = replaceAllSpans(fullOf(f), spans, next), at = r.spans[main].at + col;
  multi.spans = r.spans;
  multi.word = next;
  busy = true;
  try { write(f, { value: r.text, start: at, end: at }); } finally { busy = false; }
  repaint();
}
function edit(f, e) {
  const m = multi.spans[multi.main], t = fullOf(f).slice(m.at, m.at + m.len);
  const a = realOf(f, f.selectionStart) - m.at, b = realOf(f, f.selectionEnd) - m.at;
  if (e.key === 'Backspace' || e.key === 'Delete') {
    const from = a < b ? a : e.key === 'Backspace' ? Math.max(0, a - 1) : a, to = a < b ? b : e.key === 'Delete' ? Math.min(t.length, b + 1) : b;
    if (from < to) change(t.slice(0, from) + t.slice(to), from);
    return;
  }
  change(t.slice(0, a) + e.key + t.slice(b), a + e.key.length);
}
function leave(back) {
  const m = multi;
  multi = null;
  if (back && m.f.isConnected) { const p = m.spans[m.main]; showRange(m.f, p.at, p.at + p.len); }
  repaint();
}

if (typeof document !== 'undefined') {
  // A caret resting in a word for half a second marks its uses; any move takes them away. Every use selected
  // stops being so when the selection leaves the leading use.
  document.addEventListener('selectionchange', () => {
    const f = fieldNow();
    if (multi && !busy) {
      const m = multi.spans[multi.main], s = f === multi.f && realOf(f, f.selectionStart), e = f === multi.f && realOf(f, f.selectionEnd);
      if (f !== multi.f || s < m.at || e > m.at + m.len) leave(false);
    }
    const pos = f && f.selectionStart === f.selectionEnd ? realOf(f, f.selectionStart) : -1;
    if (rested && rested.f === f && rested.pos === pos) return;
    rested = null; // the painter's own selectionchange listener runs after this one and draws the marks away
    clearTimeout(timer);
    if (pos < 0) return;
    timer = setTimeout(() => { if (fieldNow() === f && f.selectionStart === f.selectionEnd && realOf(f, f.selectionStart) === pos) { rested = { f, pos }; repaint(); } }, 500);
  });
  // On the window, before the editors' own keys on the document.
  window.addEventListener('keydown', (e) => {
    const f = e.target.matches?.(FIELD) ? e.target : null;
    if (!f || e.isComposing) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.shiftKey && !e.altKey && e.code === 'KeyL') { e.preventDefault(); e.stopPropagation(); if (!multi) selectAll(f); return; }
    if (multi?.f !== f) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); leave(true); return; }
    if (!mod && (e.key === 'Backspace' || e.key === 'Delete' || [...e.key].length === 1)) { e.preventDefault(); e.stopPropagation(); edit(f, e); return; }
    if (!['Shift', 'Alt', 'Meta', 'Control', 'CapsLock'].includes(e.key) && !(mod && ['c', 'v', 'a'].includes(e.key.toLowerCase()) && !e.shiftKey)) leave(false);
  }, true);
  window.addEventListener('paste', (e) => {
    const f = e.target.matches?.(FIELD) ? e.target : null, put = e.clipboardData?.getData('text/plain');
    if (!f || multi?.f !== f || put == null || /[\n\r]/.test(put)) { if (multi?.f === f && f) leave(false); return; }
    e.preventDefault(); e.stopPropagation();
    const m = multi.spans[multi.main], t = fullOf(f).slice(m.at, m.at + m.len), a = realOf(f, f.selectionStart) - m.at, b = realOf(f, f.selectionEnd) - m.at;
    change(t.slice(0, a) + put + t.slice(b), a + put.length);
  }, true);
  // Any other change to the text (cut, a drop, an input method) ends the multi selection.
  window.addEventListener('beforeinput', (e) => { if (multi && !busy && e.target === multi.f) leave(false); }, true);
}
