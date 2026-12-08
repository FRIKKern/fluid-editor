// Export Markdown's links (ours, export-markdown.js): an Add to calendar (event:) or Copy text (copy:) link opens nothing in a
// Markdown file, so it is written as words a reader can use. An event is its label in bold, its day and time in UTC, its place
// and details, then an Add to Google Calendar link; a Copy text link is its label and the text to copy in inline code. Every
// other link stays [label](href). The label comes in as Markdown already (escaped by the caller).
import { parseEvent, googleCalendarUrl } from './calendar-link.js';
import { parseCopy } from './link-copy.js';
import { safeUrl } from './markdown.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
// Keep URL separators and existing escapes. Protect literal entities from the Markdown reader.
export function markdownDestination(href) {
  return String(href).replace(/[\s\x00-\x1f\x7f<>"'()\\`|]/g, (ch) => {
    const n = ch.charCodeAt(0);
    return n <= 127 ? `%${n.toString(16).padStart(2, '0').toUpperCase()}` : encodeURIComponent(ch);
  }).replace(/&(?=(?:#[\da-z]+|[a-z][a-z\d]*);)/gi, '&amp;');
}
const BR = '\\\n'; // a hard line break, so the lines stay lines in one paragraph
const p2 = (n) => String(n).padStart(2, '0');
const day = (t) => `${DAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
const time = (t) => `${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}`;
const dateOf = (v, allDay) => { const t = new Date(allDay ? `${String(v).slice(0, 10)}T00:00:00Z` : v); return Number.isNaN(t.getTime()) ? null : t; };

// The event's day and time: 'Thursday 12 March 2026, 19:00-21:00 UTC'; a whole day 'Thursday 12 March 2026' (to its last day
// when it runs longer); '' when it has no start one can read.
export function eventWhen(e) {
  const from = e.start ? dateOf(e.start, e.allDay) : null;
  if (!from) return '';
  const to = e.end ? dateOf(e.end, e.allDay) : null;
  const later = to && to > from ? to : null;
  if (e.allDay) return later && day(later) !== day(from) ? `${day(from)} - ${day(later)}` : day(from);
  if (!later) return `${day(from)}, ${time(from)} UTC`;
  return day(later) === day(from) ? `${day(from)}, ${time(from)}-${time(later)} UTC` : `${day(from)}, ${time(from)} UTC - ${day(later)}, ${time(later)} UTC`;
}

// An event as lines: the label in bold (the event's title beside it when it differs), when, where, the details, and the
// Add to Google Calendar link when the event has a start.
export function eventMarkdown(e, label = '') {
  const title = String(e.title || '').trim(), head = label || esc(title);
  const when = eventWhen(e);
  let google = '';
  try { google = when && googleCalendarUrl(e); } catch { google = ''; } // a date Google cannot take (eventSpan throws) gets no link
  return [
    head && `**${head}**${title && label && title !== label ? `: ${esc(title)}` : ''}`,
    when,
    e.location && esc(String(e.location).trim()),
    e.details && String(e.details).trim().split(/\r?\n/).map(esc).join(BR),
    google && `[Add to Google Calendar](${markdownDestination(google)})`,
  ].filter(Boolean).join(BR);
}

// Inline code that holds any backticks in the text.
const code = (t) => {
  const f = '`'.repeat(Math.max(1, ...[...t.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  return /^`|`$/.test(t) ? `${f} ${t} ${f}` : `${f}${t}${f}`;
};

// One link as Markdown.
export function linkMarkdown(label = '', href) {
  const h = String(href || '').trim();
  if (/^event:/i.test(h)) return eventMarkdown(parseEvent(h), label.trim());
  if (/^copy:/i.test(h)) {
    const { text } = parseCopy(h);
    if (!text) return label;
    return label.trim() ? `${label.trim().replace(/:$/, '')}: ${code(text)}` : code(text);
  }
  return h && safeUrl(h) ? `[${label}](${markdownDestination(h)})` : label;
}

// One link as Markdown on one line, for a table cell: an event as its label in bold, its title and when in brackets; a Copy
// text link as linkMarkdown writes it, its text on one line. pipe escapes | in the words added here (the label comes escaped).
export function linkInline(label, href, pipe = false) {
  const h = String(href || '').trim(), p = (t) => (pipe ? String(t).replace(/\|/g, '\\|') : String(t));
  if (/^event:/i.test(h)) {
    const name = label.trim(), e = parseEvent(h), title = String(e.title || '').trim(), head = name || p(esc(title)), when = eventWhen(e);
    const words = [head && `**${head}**${title && name && title !== name ? `: ${p(esc(title))}` : ''}`, when && (head ? `(${when})` : when)];
    return words.filter(Boolean).join(' ');
  }
  if (/^copy:/i.test(h)) {
    const text = String(parseCopy(h).text || '').replace(/\s+/g, ' ').trim();
    if (!text) return label;
    return label.trim() ? `${label.trim().replace(/:$/, '')}: ${p(code(text))}` : p(code(text));
  }
  return linkMarkdown(label, href);
}
