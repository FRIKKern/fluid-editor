// Export Markdown's links (export-markdown.js): an Add to calendar (event:, calendar-link.js) or Copy text (copy:, link-copy.js)
// link opens nothing in a Markdown reader, so it is written as words a reader can use: the event's label in bold, its day and
// time, place and details on the next lines and an Add to Google Calendar link; the copy text in inline code after its label.
// Every other link is written as [label](href). The label comes in as Markdown (already escaped).
import { parseEvent, googleCalendarUrl } from './calendar-link.js';
import { parseCopy } from './link-copy.js';

const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
const url = (u) => String(u).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
const code = (t) => {
  const s = String(t), f = '`'.repeat(Math.max(1, ...[...s.matchAll(/`+/g)].map((m) => m[0].length + 1)));
  return /^`|`$/.test(s) ? `${f} ${s} ${f}` : `${f}${s}${f}`;
};
const DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
const day = (d) => `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const time = (d) => `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;

// When it is, in UTC as the link holds it: Thursday 12 March 2026, 19:00-21:00 UTC; a whole day as its date (and the last day).
export function eventWhen(e) {
  if (!e.start) return '';
  if (e.allDay) {
    const from = new Date(`${String(e.start).slice(0, 10)}T00:00:00Z`), to = e.end ? new Date(`${String(e.end).slice(0, 10)}T00:00:00Z`) : from;
    if (Number.isNaN(from.getTime())) return '';
    return Number.isNaN(to.getTime()) || to <= from ? day(from) : `${day(from)} - ${day(to)}`;
  }
  const from = new Date(e.start), to = e.end ? new Date(e.end) : null;
  if (Number.isNaN(from.getTime())) return '';
  if (!to || Number.isNaN(to.getTime()) || to <= from) return `${day(from)}, ${time(from)} UTC`;
  return day(to) === day(from) ? `${day(from)}, ${time(from)}-${time(to)} UTC` : `${day(from)}, ${time(from)} UTC - ${day(to)}, ${time(to)} UTC`;
}

// The lines under the label: when, where, the details, then the Google Calendar link; joined by hard line breaks.
export function eventMarkdown(e) {
  const details = String(e.details || '').split(/\r?\n/).map((l) => esc(l.trim())).filter(Boolean);
  return [esc(eventWhen(e)), esc(e.location || ''), ...details, `[Add to Google Calendar](${url(googleCalendarUrl(e))})`].filter(Boolean).join('\\\n');
}

export function linkMarkdown(label, href) {
  const h = String(href || '');
  if (/^event:/i.test(h)) {
    const e = parseEvent(h), name = String(label || '').trim() || esc(e.title || '');
    return `${name ? `**${name}**\\\n` : ''}${eventMarkdown(e)}`;
  }
  if (/^copy:/i.test(h)) {
    const { text } = parseCopy(h), name = String(label || '').trim();
    return text ? `${name ? `${name}: ` : ''}${code(text)}` : name;
  }
  return h ? `[${label}](${url(h)})` : String(label || '');
}
