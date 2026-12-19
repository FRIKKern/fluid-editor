// What a block holds, for Layers' Filter blocks box (layers-filter.js; ours, not read on the oracle): a Text's or Quote's
// words, a Button's label and link, an Image's alt text and caption, an Accordion's titles, a Markdown or Code block's
// text. A row the words find there shows a short grey line under its name with them marked. Nothing is stored.
import { findText } from './find-lookin.js';

const MARKS = /[\u0300-\u036f]/g;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Each tag, a '<' then at least one character up to the first '>' after it, becomes a space, as /<[^>]+>/g does, in one
// walk: that pattern walked from every '<' to the end when no '>' followed, so text with many '<' took the square of
// its length. A '<' with no '>' after it, or right before one ('<>'), stays.
function tagsToSpaces(html) {
  let out = '', at = 0;
  for (let lt = html.indexOf('<'); lt >= 0; lt = html.indexOf('<', at)) {
    const gt = html.indexOf('>', lt + 1);
    if (gt < 0) break;
    if (gt === lt + 1) { out += html.slice(at, gt); at = gt; continue; }
    out += `${html.slice(at, lt)} `;
    at = gt + 1;
  }
  return out + html.slice(at);
}

// The text a block holds, its places one after another (words: a block's words as Find reads them, section-layouts.js).
export function blockHay(b, words = (x) => tagsToSpaces(String(x.html || ''))) {
  const parts = [findText(b, words)];
  if (b.type === 'button') parts.push(b.href);
  if (b.type === 'image') parts.push(b.alt, b.caption, b.href);
  return parts.filter((p) => typeof p === 'string' && p.trim()).join(' ').replace(/\s+/g, ' ').trim();
}

// hay folded one character at a time (case and accents ignored), with where each folded character came from in hay.
function folded(hay) {
  let text = '';
  const from = [];
  for (let i = 0; i < hay.length; i++) {
    const f = hay[i].normalize('NFD').replace(MARKS, '').toLowerCase();
    text += f;
    for (let k = 0; k < f.length; k++) from.push(i);
  }
  from.push(hay.length);
  return { text, from };
}

// A short line of hay around the first word found, every typed word in it marked, as HTML; '' when hay holds none.
export function hitLine(hay, words, reach = 24) {
  hay = String(hay || '');
  const { text, from } = folded(hay);
  const spans = [];
  for (const w of words || []) {
    if (!w) continue;
    for (let at = text.indexOf(w); at >= 0; at = text.indexOf(w, at + w.length)) spans.push([from[at], from[at + w.length]]);
  }
  if (!spans.length) return '';
  spans.sort((a, b) => a[0] - b[0]);
  const first = spans[0];
  const start = Math.max(0, first[0] - reach), end = Math.min(hay.length, first[1] + reach * 2);
  let out = start ? '… ' : '', at = start;
  for (const [s, e] of spans) {
    if (s < at || e > end) continue; // overlaps one already marked, or runs past the line's end
    out += `${esc(hay.slice(at, s))}<mark>${esc(hay.slice(s, e))}</mark>`;
    at = e;
  }
  return `${out}${esc(hay.slice(at, end))}${end < hay.length ? ' …' : ''}`;
}

// A Layers row with what its block holds, for the filter to look in.
export const rowWithWords = (row, b, words) => ({ ...row, hay: blockHay(b, words) });
