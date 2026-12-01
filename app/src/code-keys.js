import { foldsOf, fullOf, realOf, foldReplace, showRange } from './code-fold.js';
import { matchOf } from './code-look.js';
import { formatRange } from './code-format.js';
import { tidyTable, addTableRow } from './md-table.js';
import { mdRenumber } from './md-renumber.js';
import { abbrKey } from './code-abbr.js';
import { lineToolKey } from './code-line-tools.js';

// Cmd+] and Cmd+[ (Ctrl on other systems) in a Code or Markdown block's editor or an Embed block's Embed data, in the panel and in the Code Editor view:
// two spaces more, or up to two fewer, at the start of each line the selection touches (or the caret's line). Ours, not
// read on the oracle. Tab is left alone: it moves the focus, as the view's focus trap needs.
export const FIELD = ['#block-panel', '#code-modal'].flatMap((r) => ['code', 'markdown', 'embedHtml'].map((k) => `${r} .bp-code textarea[data-content="${k}"]`)).join(', ');
const STEP = '  ';

// The text and selection after the change. A selection ending at a line's very start leaves that line out; the
// selection keeps covering the same lines.
export function indentLines(v, s, e, out) {
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e;
  const from = s ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  let to = v.indexOf('\n', last);
  if (to < 0) to = v.length;
  const lines = v.slice(from, to).split('\n');
  const cut = lines.map((l) => (out ? Math.min(STEP.length, /^ */.exec(l)[0].length) : 0));
  const next = lines.map((l, i) => (out ? l.slice(cut[i]) : STEP + l));
  const move = (p) => {
    if (p < from) return p;
    let at = from, shift = 0;
    for (const [i, l] of lines.entries()) {
      if (p <= at + l.length) { const col = p - at; return at + shift + (out ? Math.max(0, col - cut[i]) : col + STEP.length); }
      shift += next[i].length - l.length;
      at += l.length + 1;
    }
    return p + shift;
  };
  return { value: v.slice(0, from) + next.join('\n') + v.slice(to), start: move(s), end: move(e) };
}

// Cmd+/ (Ctrl+/ on other systems; ours, not read on the oracle): the lines the selection touches (as indentLines counts
// them) take the mode's comment after their indent, or lose it when every one has it already. Blank lines are left as
// they are unless all are blank. Plain Text has no comment: no change. The selection keeps covering the same lines.
const COMMENT = { javascript: ['//', ''], css: ['/*', '*/'], html: ['<!--', '-->'], markdown: ['<!--', '-->'] };
export function toggleComment(v, s, e, lang) {
  const mark = COMMENT[lang];
  if (!mark) return { value: v, start: s, end: e };
  const [o, c] = mark;
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e;
  const from = s ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  let to = v.indexOf('\n', last);
  if (to < 0) to = v.length;
  const lines = v.slice(from, to).split('\n');
  const ind = lines.map((l) => /^\s*/.exec(l)[0].length);
  const some = lines.some((l) => l.trim());
  const used = lines.map((l) => !some || !!l.trim());
  const has = (l, i) => l.startsWith(o, ind[i]) && (!c || l.trimEnd().endsWith(c)) && l.trimEnd().length >= ind[i] + o.length + c.length;
  const off = lines.every((l, i) => !used[i] || has(l, i));
  const cut = lines.map((l, i) => (off && used[i] ? o.length + (l[ind[i] + o.length] === ' ' ? 1 : 0) : 0));
  const next = lines.map((l, i) => {
    if (!used[i]) return l;
    const head = l.slice(0, ind[i]);
    if (!off) return head + o + ' ' + l.slice(ind[i]) + (c ? ' ' + c : '');
    let body = l.trimEnd().slice(ind[i] + cut[i]);
    if (c) { body = body.slice(0, body.length - c.length); if (body.endsWith(' ')) body = body.slice(0, -1); }
    return head + body;
  });
  const move = (p) => {
    if (p < from) return p;
    let at = from, shift = 0;
    for (const [i, l] of lines.entries()) {
      if (p <= at + l.length) {
        const col = p - at, n = next[i];
        if (n === l) return at + shift + col;
        if (col === l.length) return at + shift + n.length;
        if (col <= ind[i]) return at + shift + col;
        return at + shift + Math.min(n.length, off ? Math.max(ind[i], col - cut[i]) : col + o.length + 1);
      }
      shift += next[i].length - l.length;
      at += l.length + 1;
    }
    return p + shift;
  };
  return { value: v.slice(0, from) + next.join('\n') + v.slice(to), start: move(s), end: move(e) };
}

// Alt+ArrowUp and Alt+ArrowDown (ours, not read on the oracle): the lines the selection touches (as indentLines counts
// them) trade places with the line above or below, the selection moving with them; at the first or last line, no change.
export function moveLines(v, s, e, up) {
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e;
  const from = s ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  let to = v.indexOf('\n', last);
  if (to < 0) to = v.length;
  const block = v.slice(from, to);
  if (up ? from === 0 : to === v.length) return { value: v, start: s, end: e };
  if (up) {
    const pf = from > 1 ? v.lastIndexOf('\n', from - 2) + 1 : 0, prev = v.slice(pf, from - 1);
    return { value: v.slice(0, pf) + block + '\n' + prev + v.slice(to), start: s - prev.length - 1, end: e - prev.length - 1 };
  }
  let nt = v.indexOf('\n', to + 1);
  if (nt < 0) nt = v.length;
  const next = v.slice(to + 1, nt), value = v.slice(0, from) + next + '\n' + block + v.slice(nt);
  return { value, start: s + next.length + 1, end: Math.min(value.length, e + next.length + 1) };
}

// Cmd+Shift+D and Cmd+Shift+K (Ctrl elsewhere; ours, not read on the oracle): the lines the selection touches (as
// moveLines counts them) get a copy right after them, the selection moving onto it, or go whole, the caret taking its
// column on the line that comes up. The last line's copy or deletion leaves the text's ending newline as it was.
function touched(v, s, e) {
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e;
  const from = s ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  let to = v.indexOf('\n', last);
  if (to < 0) to = v.length;
  return [from, to];
}
export function duplicateLines(v, s, e) {
  const [from, to] = touched(v, s, e), n = to - from + 1;
  return { value: v.slice(0, to) + '\n' + v.slice(from, to) + v.slice(to), start: s + n, end: e + n };
}
export function deleteLines(v, s, e) {
  const [from, to] = touched(v, s, e), col = s - from;
  if (to < v.length) {
    let next = v.indexOf('\n', to + 1);
    if (next < 0) next = v.length;
    const at = from + Math.min(col, next - to - 1);
    return { value: v.slice(0, from) + v.slice(to + 1), start: at, end: at };
  }
  if (!from) return { value: '', start: 0, end: 0 };
  const pf = from > 1 ? v.lastIndexOf('\n', from - 2) + 1 : 0, at = pf + Math.min(col, from - 1 - pf);
  return { value: v.slice(0, from - 1), start: at, end: at };
}

// Enter in a CSS, HTML or JavaScript editor (ours, not read on the oracle): the new line starts at the indent of the line
// it leaves, two spaces more after an opening {, [ or ( at the caret or an HTML open tag left open on its line (not a void
// tag). Between a pair, {|} or <ul>|</ul>, the closer goes to a third line at the old indent. Plain Text keeps the indent
// only; Markdown is mdEnter's (null here). A selection is replaced.
const CODE = new Set(['css', 'html', 'javascript']);
const PAIR = { '{': '}', '[': ']', '(': ')' };
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
export function codeEnter(v, s, e, lang) {
  if (lang === 'markdown') return null;
  const before = v.slice(0, s), after = v.slice(e);
  const line = before.slice(before.lastIndexOf('\n') + 1), ind = /^[ \t]*/.exec(line)[0];
  let rest = after.indexOf('\n');
  rest = rest < 0 ? after : after.slice(0, rest);
  let step = false, pair = false;
  if (CODE.has(lang)) {
    const ch = line[line.length - 1];
    if (PAIR[ch]) { step = true; pair = after[0] === PAIR[ch]; }
    const tag = lang === 'html' && !step && /<([A-Za-z][\w-]*)(?:\s[^<>]*)?>$/.exec(line);
    if (tag && !tag[0].endsWith('/>') && !VOID.has(tag[1].toLowerCase())) {
      const close = '</' + tag[1].toLowerCase(), at = rest.toLowerCase().indexOf(close);
      if (at < 0) step = true;
      else if (at === 0) step = pair = true;
    }
  }
  const head = before + '\n' + ind + (step ? STEP : '');
  return { value: head + (pair ? '\n' + ind : '') + after, start: head.length, end: head.length };
}

// Typing }, ] or ) on a CSS, HTML or JavaScript line of only spaces before the caret takes up to two of them off first.
export function codeClose(v, s, e, ch, lang) {
  if (!CODE.has(lang) || s !== e || !'}])'.includes(ch)) return null;
  const from = v.lastIndexOf('\n', s - 1) + 1, lead = v.slice(from, s);
  if (!lead || /[^ ]/.test(lead)) return null;
  const cut = Math.min(STEP.length, lead.length), at = s - cut + 1;
  return { value: v.slice(0, s - cut) + ch + v.slice(s), start: at, end: at };
}

// Written as an edit of the field, so its input runs as typing does: a pause ends one step of the page's undo. Find's
// Replace writes through here too (code-find.js).
export function write(f, r, dir) {
  if (foldsOf(f)) { foldReplace(f, r); f.dispatchEvent(new Event('input', { bubbles: true })); return; }
  const v = f.value;
  let a = 0, b = v.length, c = r.value.length;
  while (a < b && a < c && v[a] === r.value[a]) a++;
  while (b > a && c > a && v[b - 1] === r.value[c - 1]) { b--; c--; }
  f.setSelectionRange(a, b);
  if (c > a) document.execCommand('insertText', false, r.value.slice(a, c)); else document.execCommand('delete');
  f.setSelectionRange(r.start, r.end, dir);
}

// On the document, before the view's own keys: the view stops every key at itself.
globalThis.document?.addEventListener('keydown', (e) => {
  const f = e.target.matches?.(FIELD) ? e.target : null;
  if (f && abbrKey(e, f, write)) return; // Cmd+Alt+E: an HTML abbreviation into its tags (code-abbr.js)
  if (f && lineToolKey(e, f, write)) return; // F9, Cmd+Alt+U, Cmd+Alt+R, Cmd+J: sort, unique, reverse, join (code-line-tools.js)
  if (f && (e.key === '/' || e.code === 'Slash') && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
    e.preventDefault(); e.stopPropagation();
    const r = toggleComment(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), f.closest('.bp-code')?.dataset.lang);
    if (r.value !== fullOf(f)) write(f, r, f.selectionDirection);
    return;
  }
  // Shift+Alt+F lays the code out again for its Mode (code-format.js): the caret's whole text, or the lines a selection
  // touches. The folds over them open first; one edit, so one undo takes it back. In a Markdown block's field it lines up
  // the table around the caret (md-table.js), and outside a table does nothing of ours; Alt+Enter in a table row adds one.
  const md = f?.dataset.content === 'markdown';
  if (f && e.code === 'KeyF' && e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.isComposing && (md || f.dataset.content === 'code')) {
    const v = fullOf(f), s = realOf(f, f.selectionStart), end = realOf(f, f.selectionEnd);
    const r = md ? tidyTable(v, s, end) : formatRange(v, s, end, f.closest('.bp-code')?.dataset.lang);
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    if (r.value === v) return;
    if (foldsOf(f)) showRange(f, ...(md || s === end ? [0, v.length] : touched(v, s, end)));
    write(f, r);
    return;
  }
  if (f && e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault(); e.stopPropagation();
    const m = moveLines(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), e.key === 'ArrowUp'), r = md ? mdRenumber(m.value, m.start, m.end) : m;
    if (r.value !== fullOf(f)) write(f, r, f.selectionDirection);
    return;
  }
  const lineKey = e.code === 'KeyD' ? duplicateLines : e.code === 'KeyK' ? deleteLines : null;
  if (f && lineKey && (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey) {
    e.preventDefault(); e.stopPropagation();
    const v = fullOf(f), s = realOf(f, f.selectionStart), end = realOf(f, f.selectionEnd), dir = f.selectionDirection;
    const l = lineKey(v, s, end), r = md ? mdRenumber(l.value, l.start, l.end) : l; // a numbered list counts again (md-renumber.js)
    if (r.value === v) return;
    if (foldsOf(f)) showRange(f, ...touched(v, s, end)); // the folds over the lines open first
    write(f, r, dir);
    return;
  }
  if (md && e.key === 'Enter' && e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.isComposing) {
    const v = fullOf(f), r = addTableRow(v, realOf(f, f.selectionStart));
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    if (foldsOf(f)) showRange(f, 0, v.length);
    write(f, r);
    return;
  }
  if (f && e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.isComposing) {
    const r = codeEnter(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), f.closest('.bp-code')?.dataset.lang);
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    write(f, r);
    return;
  }
  if (f && (e.key === '}' || e.key === ']' || e.key === ')') && !e.metaKey && !e.ctrlKey && !e.altKey && !e.isComposing) {
    const r = codeClose(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), e.key, f.closest('.bp-code')?.dataset.lang);
    if (!r) return;
    e.preventDefault(); e.stopPropagation();
    write(f, r);
    return;
  }
  const way = e.key === ']' || e.code === 'BracketRight' ? 'in' : e.key === '[' || e.code === 'BracketLeft' ? 'out' : null;
  if (!f || !way || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
  e.preventDefault(); e.stopPropagation();
  const r = indentLines(fullOf(f), realOf(f, f.selectionStart), realOf(f, f.selectionEnd), way === 'out');
  if (r.value !== fullOf(f)) write(f, r, f.selectionDirection);
}, true);

// Cmd+Shift+\ (Ctrl elsewhere): the caret to the partner of the bracket or tag beside it, the pair the editor marks; a
// fold over it opens and its line comes into sight. Nothing moves with no pair or with a selection. Ours, not read on the oracle.
globalThis.document?.addEventListener('keydown', (e) => {
  const f = e.target.matches?.(FIELD) ? e.target : null;
  if (!f || !(e.code === 'Backslash' || e.key === '\\' || e.key === '|') || !(e.metaKey || e.ctrlKey) || !e.shiftKey || e.altKey) return;
  e.preventDefault(); e.stopPropagation();
  if (f.selectionStart !== f.selectionEnd) return;
  const to = matchOf(fullOf(f), realOf(f, f.selectionStart), f.closest('.bp-code')?.dataset.lang);
  if (to == null) return;
  const folded = foldsOf(f);
  showRange(f, to, to);
  if (folded) f.dispatchEvent(new Event('input', { bubbles: true }));
  document.dispatchEvent(new Event('selectionchange')); // editor.js paints the band on the caret's line now
  const band = f.closest('.bp-code').querySelector('.bp-code-band');
  if (!band || band.hidden) return;
  const top = parseFloat(band.style.top), h = parseFloat(band.style.height) || 22;
  if (top < f.scrollTop || top + h > f.scrollTop + f.clientHeight) f.scrollTop = Math.max(0, top - f.clientHeight / 3);
}, true);
