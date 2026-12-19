// A published link that opens a new tab says so (WCAG G201): a screen reader reads '(opens in a new tab)'
// after its name. A link with an aria-label gets the words at the end of it; any other gets a visually hidden
// span. A text link (one with no class of its own, as the text editor writes it) also shows a small arrow
// after its words; buttons, icons, tiles and pictures keep their look. Ours: not read on the oracle. A link to a file
// first says its kind (file-links.js), and one to another site or a file carries the address it prints (print-clean.js).
import { fileLinks } from './file-links.js';
import { printHrefs } from './print-clean.js';

export const NEW_TAB_WORDS = '(opens in a new tab)';
const BLANK = /\starget\s*=\s*["']?_blank\b/i;
const LABEL = /(\saria-label\s*=\s*)(["'])([\s\S]*?)\2/i;

// Each link of html with its new-tab words, for html already through fileLinks and printHrefs. One pass: a link is
// <a to its first > and on to its first </a>, as /(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi reads it, but when an <a has no >
// or no </a> after it, no later <a has either, so the rest stays as written (the regex tried each such <a to the end
// of the text, in time that grew with the square of it).
const OPEN = /<a\b/gi;
const CLOSE = /<\/a>/gi;
export function markNewTabLinks(html) {
  let out = '', from = 0;
  for (;;) {
    OPEN.lastIndex = from;
    const a = OPEN.exec(html);
    const gt = a ? html.indexOf('>', a.index + 2) : -1;
    if (gt < 0) break;
    CLOSE.lastIndex = gt + 1;
    const end = CLOSE.exec(html);
    if (!end) break;
    out += html.slice(from, a.index) + markLink(html.slice(a.index, end.index + 4), html.slice(a.index, gt + 1), html.slice(gt + 1, end.index), end[0]);
    from = end.index + 4;
  }
  return out + html.slice(from);
}

function markLink(all, open, body, close) {
  if (!BLANK.test(open) || body.includes(NEW_TAB_WORDS)) return all;
  const label = LABEL.exec(open);
  if (label) {
    if (label[3].trimEnd().endsWith(NEW_TAB_WORDS)) return all;
    const said = `${label[3].trimEnd()}${label[3].trim() ? ' ' : ''}${NEW_TAB_WORDS}`;
    return open.replace(LABEL, (m, at, q) => `${at}${q}${said}${q}`) + body + close;
  }
  const arrow = /\sclass\s*=/i.test(open) ? '' : '<span class="fe-new-tab-arrow" aria-hidden="true"></span>';
  return `${open}${body}${arrow}<span class="fe-sr"> ${NEW_TAB_WORDS}</span>${close}`;
}

export function newTabLinks(html) {
  return markNewTabLinks(printHrefs(fileLinks(html)));
}
