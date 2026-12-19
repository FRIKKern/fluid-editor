// Plain text pasted onto the page whose lines carry Markdown marks ('# ' to '###### ', '- ', '* ', '+ ', '1. ', '> ',
// a fence, or **bold**) is read by the Markdown block's rules (markdown.js) and then cleaned as any HTML paste is
// (paste.js cleanPaste): # to #### stay headings, lists become the editor's lists, a quote a quote, a link kept only when
// safe. Text with no such marks is left to the plain paste, one paragraph per line. Ours, not read on the oracle.
import { markdownHtml } from './markdown.js';

const LINE = /^ {0,3}(?:#{1,6} +\S|[-*+] +\S|\d{1,9}[.)] +\S|> ?\S|```|~~~)/m;
// Bold words: ** (or __) before a non-space, then later on the same line a non-space and the same mark, as
// /(\*\*|__)(?=\S)[^\n]*?\S\1/ reads them. That regex ran to the line's end from every mark, so a long line of
// unclosed **a took quadratic time; this keeps each line's first opening mark and reads the text once.
const SPACE = /\s/;
function hasBold(s) {
  let star = -1, under = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\n') { star = under = -1; continue; }
    if ((c !== '*' && c !== '_') || s[i + 1] !== c) continue;
    const open = c === '*' ? star : under;
    // A close: a non-space right before it, and an opening mark that leaves room for that non-space after it.
    if (open >= 0 && open <= i - 3 && !SPACE.test(s[i - 1])) return true;
    if (open < 0 && i + 2 < s.length && !SPACE.test(s[i + 2])) {
      if (c === '*') star = i; else under = i;
    }
  }
  return false;
}

// Whether the text carries a Markdown mark at a line's start, or bold words anywhere.
export const looksMarkdown = (text) => LINE.test(String(text || '')) || hasBold(String(text || ''));

// The Markdown page for the text, or '' when it does not look like Markdown.
export const mdToText = (text) => (looksMarkdown(text) ? markdownHtml(text) : '');
