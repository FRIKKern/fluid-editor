// A published Map card's opening hours (ours): the site's Hours as the Mobile Information Bar keeps them (info-bar.js; a
// line per day, Monday first, '9am-6pm', several spans a day; 'Closed' or empty is closed) read on the place's clock: the
// site's time zone (clockIn, map-hours-zone.js), else the visitor's; ' (Oslo time)' follows when the visitor's zone differs.
// hoursLine gives 'Open now · until 6 pm', 'Open 24 hours', 'Closed · opens 9 am tomorrow' or 'Closed · opens Monday 9 am'; '' with no
// hours. The card's line and its Hours week are drawn by mapHoursHtml and filled by map-place.js's script, which carries
// clockIn, zoneTag, daySpans, nextOpening and hoursLine as text, so each uses only the others. openingHoursSpec gives schema.org's
// openingHours ('Mo 09:00-18:00') for page-schema.js.
//
//   div.fe-map-hours[data-hours][data-zone]  span.fe-map-hours-now  button.fe-map-hours-btn[aria-expanded]  ul[hidden] li[data-day]

import { clockIn, zoneTag } from './map-hours-zone.js';

// A day's spans as minutes from its midnight, [from, to]; a span past midnight ends after 1440. Read in one pass (no two
// spaces runs side by side, so a long run of spaces costs its length, not its square); a dash may be any of - – — − ‐ ‑ ‒.
// A time out of range (25, 9:75, 13 pm, 0 am; 24 only as 24:00 at the end) or one inside a longer number or time
// ('Room 112-118', '9:5-17', '9-24:5', '9:00:30-17') is no span; 'Mon: 9-17' and '9-17: closed' still are.
export function daySpans(line) {
  const s = String(line || ''), spans = [];
  const t = (h, mm, ap, end) => {
    const H = +h, M = +(mm || 0);
    if (M > 59 || (ap ? H < 1 || H > 12 : H > 24 || (H === 24 && (M || !end)))) return NaN;
    return ((H % (ap ? 12 : 24)) + (/p/i.test(ap || '') ? 12 : 0)) * 60 + M;
  };
  for (const r of s.matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(?:(am|pm)\s*)?[-\u2010-\u2014\u2212]\s*(\d{1,2})(?:[:.](\d{2}))?(?:\s*(am|pm))?/gi)) {
    const a = t(r[1], r[2], r[3]), z = t(r[4], r[5], r[6], 1), j = r.index + r[0].length;
    const part = (c, d) => /\d/.test(c || '') || (/[:.]/.test(c || '') && /\d/.test(d || ''));
    if (Number.isNaN(a) || Number.isNaN(z) || part(s[r.index - 1], s[r.index - 2]) || part(s[j], s[j + 1])) continue;
    spans.push([a, z <= a ? z + 1440 : z]);
  }
  return spans;
}

// The next opening after the time: { days: 0 today, 1 tomorrow…, at: minutes }; null when no day opens.
export function nextOpening(hours, at = new Date(), zone = '') {
  const { day: d, minutes: m } = clockIn(zone, at);
  for (let k = 0; k <= 7; k++) {
    const starts = daySpans((hours || [])[(d + k) % 7]).map((s) => s[0]).filter((a) => k > 0 || a > m);
    if (starts.length) return { days: k, at: Math.min(...starts) };
  }
  return null;
}

export function hoursLine(hours, at = new Date(), zone = '', visitorZone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })()) {
  const { day: d, minutes: m } = clockIn(zone, at), h = hours || [], tag = zoneTag(zone, visitorZone);
  const time = (v) => { const x = v % 1440, hh = Math.floor(x / 60), mm = x % 60; return `${hh % 12 || 12}${mm ? `:${String(mm).padStart(2, '0')}` : ''} ${hh < 12 ? 'am' : 'pm'}`; };
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  // Yesterday's spans to next week's on today's clock, by start: open while one holds now, until the last that carries
  // on from it without a gap ('9am-12pm, 12pm-6pm' is open until 6 pm, not 12 pm); a full week without one is 24 hours.
  const spans = [];
  for (let k = -1; k <= 7; k++) for (const [a, z] of daySpans(h[(d + k + 7) % 7])) spans.push([a + k * 1440, z + k * 1440]);
  spans.sort((x, y) => x[0] - y[0]);
  let end = -1;
  for (const [a, z] of spans) {
    if (end < 0 ? a <= m && m < z : a <= end) end = Math.max(end, z);
    else if (end >= 0) break;
  }
  if (end > m) {
    if (end - m >= 7 * 1440) return `Open 24 hours${tag}`;
    return `Open now · until ${end - m < 1440 ? time(end) : `${names[(d + Math.floor(end / 1440)) % 7]} ${time(end)}`}${tag}`;
  }
  const next = nextOpening(h, at, zone);
  if (!next) return '';
  return `Closed · opens ${next.days === 0 ? time(next.at) : next.days === 1 ? `${time(next.at)} tomorrow` : `${names[(d + next.days) % 7]} ${time(next.at)}`}${tag}`;
}

// schema.org openingHours: one 'Mo 09:00-18:00' per span, Monday first; closed days give none.
export function openingHoursSpec(hours) {
  const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  return ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].flatMap((day, i) => daySpans((hours || [])[i]).map(([a, z]) => `${day} ${hm(a)}-${hm(z)}`));
}

// The site's Hours as seven trimmed lines (the Mobile Information Bar's, kept on the model).
export const siteHours = (model) => Array.from({ length: 7 }, (_, i) => String((Array.isArray(model?.infoBar?.hours) ? model.infoBar.hours : [])[i] ?? '').trim());

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// The card's hours: a line the script fills, an Hours button and the week under it; '' when no day has a span.
export function mapHoursHtml(hours, id, zone = '') {
  if (!hours.some((l) => daySpans(l).length)) return '';
  const rows = hours.map((l, i) => `<li data-day="${i}"><span>${SHORT[i]}</span><span>${esc(l.replace(new RegExp(`^${SHORT[i]}[a-z]*\\.?\\s*`, 'i'), '') || 'Closed')}</span></li>`).join('');
  return `<div class="fe-map-hours" data-hours="${esc(JSON.stringify(hours))}"${zone ? ` data-zone="${esc(zone)}"` : ''}><span class="fe-map-hours-now" aria-live="polite"></span>`
    + `<button type="button" class="fe-map-hours-btn" aria-expanded="false" aria-controls="${id}-hours">Hours</button>`
    + `<ul class="fe-map-hours-week" id="${id}-hours" aria-label="Hours" hidden>${rows}</ul></div>`;
}

// For map-place.js's script: the five as text, defining clockIn and hoursLine.
export const MAP_HOURS_TEXT = `const clockIn = ${clockIn}, zoneTag = ${zoneTag}, daySpans = ${daySpans}, nextOpening = ${nextOpening}, hoursLine = ${hoursLine};`;
