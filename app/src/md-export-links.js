// Export Markdown's links (export-markdown.js): an Add to calendar link (calendar-link.js) and a Copy text link (link-copy.js)
// open nothing in a .md file, so they are written as words a reader can use. An event: its label in bold, its day and time in
// UTC, its place and details, and an Add to Google Calendar link. A copy: its label, then the text to copy as inline code.
// Every other link stays [label](href).
import { parseEvent, googleCalendarUrl } from './calendar-link.js';
import { parseCopy } from './link-copy.js';

const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
const url = (u) => String(u).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
const DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const day = (d) => `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const hm = (d) => `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
const ok = (d) => !Number.isNaN(d.getTime());

// Thursday 12 March 2026, 19:00-21:00 UTC; a whole day as its date; '' when the start cannot be read.
function eventWhen(e) {
  if (e.allDay) {
    const date = (v) => new Date(`${String(v || '').slice(0, 10)}T00:00:00Z`), s = date(e.start), t = date(e.end);
    if (!ok(s)) return '';
    return ok(t) && t > s ? `${day(s)} to ${day(t)}` : day(s);
  }
  const s = new Date(e.start || NaN), t = new Date(e.end || NaN);
  if (!ok(s)) return '';
  if (!ok(t) || t <= s) return `${day(s)}, ${hm(s)} UTC`;
  return day(t) === day(s) ? `${day(s)}, ${hm(s)}-${hm(t)} UTC` : `${day(s)}, ${hm(s)} UTC to ${day(t)}, ${hm(t)} UTC`;
}

// An event as lines (hard breaks): the label (Markdown already) in bold, when, where, the details, the Google Calendar link.
export function eventMarkdown(e, label = esc(e.title)) {
  const when = eventWhen(e);
  let google = '';
  if (when) { try { google = `[Add to Google Calendar](${url(googleCalendarUrl(e))})`; } catch { google = ''; } }
  const lines = [label ? `**${label}**` : '', when, esc(e.location || ''), ...String(e.details || '').split(/\r?\n/).map(esc), google];
  return lines.map((l) => l.trim()).filter(Boolean).join('\\\n');
}

// A link with its label (Markdown already, escaped) as Markdown.
export function linkMarkdown(label, href) {
  if (/^event:/i.test(href)) { const e = parseEvent(href); return eventMarkdown(e, label || esc(e.title)); }
  if (/^copy:/i.test(href)) {
    const text = parseCopy(href).text.replace(/\r?\n/g, ' ');
    if (!text) return label;
    const ticks = '`'.repeat(Math.max(0, ...[...text.matchAll(/`+/g)].map((m) => m[0].length)) + 1), pad = /^`|`$/.test(text) ? ' ' : '';
    return `${label ? `${label}: ` : ''}${ticks}${pad}${text}${pad}${ticks}`;
  }
  return `[${label}](${url(href)})`;
}
