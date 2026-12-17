// The text bar's word count (ours): while a Text block is written, the bar ends with a quiet '142 words', or
// '12 of 142 words' while words are selected, with '836 characters, 702 without spaces' on pointing. Words are split
// as the page language splits them (Intl.Segmenter where there is one), so Japanese or Chinese counts its words,
// not one run. Nothing here reaches the page or the undo history.
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u;
const WORD = /[\p{L}\p{N}]+(?:['’.,\-][\p{L}\p{N}]+)*/gu;

export function countWords(text, lang = 'en') {
  const t = String(text ?? '');
  if (!t.trim()) return 0;
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    try {
      let n = 0;
      for (const s of new Intl.Segmenter(lang || 'en', { granularity: 'word' }).segment(t)) if (s.isWordLike) n++;
      return n;
    } catch { /* an unknown language falls through to the plain count */ }
  }
  // No segmenter: a letter of a script written without spaces is one word each.
  return (t.replace(new RegExp(CJK.source, 'gu'), ' x ').match(WORD) || []).length;
}

const many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
// '142 words', '1 word', or '12 of 142 words' with words selected.
export const countLine = (all, selected = 0) => (selected > 0 ? `${selected.toLocaleString('en-US')} of ${many(all, 'word')}` : many(all, 'word'));
// '836 characters, 702 without spaces'.
export function charsLine(text) {
  const t = [...String(text ?? '')];
  return `${many(t.length, 'character')}, ${t.filter((c) => !/\s/.test(c)).length.toLocaleString('en-US')} without spaces`;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const countHtml = (line, chars = '') => `<span class="tx-count" aria-live="polite"${chars ? ` title="${esc(chars)}"` : ''}>${esc(line)}</span>`;

// The text without its last line breaks, read back from the end: /\n+$/ tried every line break of a run that does not
// end the text, so a long run of blank lines before a word took time with the square of its length.
const trimBreaks = (t) => {
  let end = t.length;
  while (end && t.charCodeAt(end - 1) === 10) end--;
  return t.slice(0, end);
};

// The count for a block's text and the words selected in it (empty when nothing is): the characters follow the selection.
export function blockCountHtml(all, selected = '', lang = 'en') {
  const sel = String(selected ?? '');
  return countHtml(countLine(countWords(all, lang), sel.trim() ? countWords(sel, lang) : 0), charsLine(sel.trim() ? sel : trimBreaks(String(all ?? ''))));
}
