// A Markdown text's words and reading time for the Code Editor view's status line (ours, code-goto.js). Words are what the
// page shows: link and image addresses, heading marks, list bullets, emphasis marks, table pipes and HTML tags are not
// words; a fenced code block's words are. A number is a word, and well-known is one word.
const WORD = /[\p{L}\p{N}]+(?:['’.,\-][\p{L}\p{N}]+)*/gu;

export function mdWordCount(text) {
  const shown = String(text ?? '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^[ \t]*(?:```|~~~).*$/gm, ' ')
    .replace(/^[ \t]*\[[^\]\n]+\]:.*$/gm, ' ')
    .replace(/!?\[([^\]\n]*)\]\([^)\n]*\)/g, ' $1 ')
    .replace(/\[([^\]\n]*)\]\[[^\]\n]*\]/g, ' $1 ')
    .replace(/<[^>\n]*>/g, ' ')
    .replace(/&#?\w+;/g, ' ')
    .replace(/^[ \t>]*(?:#{1,6}|[-*+]|\d+[.)])[ \t]/gm, ' ')
    .replace(/[*_~`|]/g, (c) => (c === '|' ? ' ' : ''));
  return (shown.match(WORD) || []).length;
}

// Minutes at 230 words a minute, rounded up, at least 1.
export const readingMinutes = (n) => Math.max(1, Math.ceil(n / 230));

const words = (n) => `${n} word${n === 1 ? '' : 's'}`;
// The status line's words: '412 words, 2 min read', '0 words' when empty, and '38 of 412 words' with a selection.
export function countText(text, start = 0, end = 0) {
  const t = String(text ?? ''), n = mdWordCount(t);
  if (end > start) return `${mdWordCount(t.slice(start, end))} of ${words(n)}`;
  return n ? `${words(n)}, ${readingMinutes(n)} min read` : words(0);
}
