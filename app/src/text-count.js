// The text bar's word count (ours, not read on the oracle): while a Text block is written its bar ends with a quiet
// '142 words', or '12 of 142 words' while words are selected, and pointing at it shows '836 characters, 702 without spaces'.
// Words are split as the page's language splits them (Intl.Segmenter), so Japanese or Chinese text counts its words rather
// than reading as one; without Segmenter each Han or kana character is a word and the rest split as page-stats.js does.
// Nothing here reaches the page or the undo history.
const WORD = /[\p{L}\p{N}]+(?:['’.,\-][\p{L}\p{N}]+)*/gu;
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;

function segmenter(lang) {
  const Seg = globalThis.Intl?.Segmenter;
  if (!Seg) return null;
  try { return new Seg(lang || 'en', { granularity: 'word' }); } catch { return new Seg('en', { granularity: 'word' }); }
}

// How many words the text holds, in the page language `lang`.
export function countWords(text, lang = 'en') {
  const t = String(text ?? '');
  if (!t.trim()) return 0;
  const seg = segmenter(lang);
  if (seg) { let n = 0; for (const s of seg.segment(t)) if (s.isWordLike) n++; return n; }
  return (t.match(CJK) || []).length + (t.replace(CJK, ' ').match(WORD) || []).length;
}

const many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
// '142 words', '1 word', or '12 of 142 words' with words selected.
export const countLine = (all, selected = 0) => (selected > 0 ? `${selected.toLocaleString('en-US')} of ${many(all, 'word')}` : many(all, 'word'));
// '836 characters, 702 without spaces': line breaks between paragraphs are not characters.
export function charsLine(text) {
  const t = String(text ?? '').replace(/[\r\n]/g, '');
  return `${many([...t].length, 'character')}, ${[...t.replace(/\s/g, '')].length.toLocaleString('en-US')} without spaces`;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// The quiet count at the bar's end; `title` shows on pointing.
export const countHtml = (line, title = '') => `<span class="tx-count"${title ? ` title="${esc(title)}"` : ''}>${esc(line)}</span>`;
// The count for a block's text and the words selected in it.
export function textCountHtml({ text = '', selected = '', lang = 'en' } = {}) {
  const all = countWords(text, lang);
  return countHtml(countLine(all, selected ? Math.min(all, countWords(selected, lang)) : 0), charsLine(text));
}
