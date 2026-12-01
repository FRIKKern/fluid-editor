// Plain text pasted onto the page whose lines carry Markdown marks ('# ' to '###### ', '- ', '* ', '+ ', '1. ', '> ',
// a fence, or **bold**) is read by the Markdown block's rules (markdown.js) and then cleaned as any HTML paste is
// (paste.js cleanPaste): # to #### stay headings, lists become the editor's lists, a quote a quote, a link kept only when
// safe. Text with no such marks is left to the plain paste, one paragraph per line. Ours, not read on the oracle.
import { markdownHtml } from './markdown.js';

const LINE = /^ {0,3}(?:#{1,6} +\S|[-*+] +\S|\d{1,9}[.)] +\S|> ?\S|```|~~~)/m;
const BOLD = /(\*\*|__)(?=\S)[^\n]*?\S\1/;

// Whether the text carries a Markdown mark at a line's start, or bold words anywhere.
export const looksMarkdown = (text) => LINE.test(String(text || '')) || BOLD.test(String(text || ''));

// The Markdown page for the text, or '' when it does not look like Markdown.
export const mdToText = (text) => (looksMarkdown(text) ? markdownHtml(text) : '');
