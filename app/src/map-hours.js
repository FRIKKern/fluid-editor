// A published Map card's opening hours (ours): the site's Hours as the Mobile Information Bar keeps them (info-bar.js; a
// line per day, Monday first, '9am-6pm', several spans a day; 'Closed' or empty is closed) read on the place's clock: the
// site's time zone (clockIn, map-hours-zone.js), else the visitor's; ' (Oslo time)' follows when the visitor's zone differs.
// hoursLine gives 'Open now · until 6 pm', 'Closed · opens 9 am tomorrow' or 'Closed · opens Monday 9 am'; '' with no
// hours. The card's line and its Hours week are drawn by mapHoursHtml and filled by map-place.js's script, which carries
// clockIn, zoneTag, daySpans, nextOpening and hoursLine as text, so each uses only the others. openingHoursSpec gives schema.org's
// openingHours ('Mo 09:00-18:00') for page-schema.js.
//
//   div.fe-map-hours[data-hours][data-zone]  span.fe-map-hours-now  button.fe-map-hours-btn[aria-expanded]  ul[hidden] li[data-day]

import { clockIn, zoneTag } from './map-hours-zone.js';

// A day's spans as minutes from its midnight, [from, to]; a span past midnight ends after 1440.
export function daySpans(line) {
  const t = (h, mm, ap) => ((+h % (ap ? 12 : 24)) + (/p/i.test(ap || '') ? 12 : 0)) * 60 + (+mm || 0);
  return [...String(line || '').matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*[-–]\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/gi)]
    .map((r) => { const a = t(r[1], r[2], r[3]), z = t(r[4], r[5], r[6]); return [a, z <= a ? z + 1440 : z]; });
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
  const open = [...daySpans(h[d]).filter((s) => m >= s[0] && m < s[1]), ...daySpans(h[(d + 6) % 7]).filter((s) => s[1] > 1440 && m < s[1] - 1440).map((s) => [s[0], s[1] - 1440])];
  if (open.length) return `Open now · until ${time(Math.max(...open.map((s) => s[1])))}${tag}`;
  const next = nextOpening(h, at, zone);
  if (!next) return '';
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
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
