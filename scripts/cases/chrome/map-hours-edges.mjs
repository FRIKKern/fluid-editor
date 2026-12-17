// scripts/cases/chrome/map-hours-edges.mjs: a published Map card's hours (map-hours.js) read a long line of spaces in
// linear time, drop times out of range or inside longer numbers, take any dash, say how long a run of back-to-back
// spans stays open (24 hours when it never closes), and read the place's clock in far-apart time zones.
import { daySpans, hoursLine, openingHoursSpec, mapHoursHtml, MAP_HOURS_TEXT } from '../../../app/src/map-hours.js';

export default ({ errors }) => {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const is = (what, got, want) => { if (!same(got, want)) errors.push(`map hours: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

  // Linear time: before, `\s*(am|pm)?\s*` split a run of spaces every way, so 40000 spaces after a time took seconds.
  const n = 40000, slow = [];
  for (const [what, line] of [
    ['a time then spaces', `9${' '.repeat(n)}`],
    ['a time then spaces and no dash', `9:00${' '.repeat(n)}x`],
    ['a time then tabs and newlines', `9${'\t\n '.repeat(n / 3)}`],
    ['a time, spaces, am, spaces', `9${' '.repeat(n / 2)}am${' '.repeat(n / 2)}`],
    ['a dash then spaces', `9-${' '.repeat(n)}x`],
    ['times and spaces repeated', '9 '.repeat(n / 2)],
    ['dashes only', '-–—'.repeat(n / 3)],
    ['punctuation', '9:.,;'.repeat(n / 5)],
    ['digits only', '9'.repeat(n)],
    ['words only', 'Closed '.repeat(n / 7)],
    ['colons and digits', '9:5'.repeat(n / 3)],
    ['part times and dashes', '9:5-'.repeat(n / 4)],
  ]) {
    const t0 = performance.now(); daySpans(line); const ms = performance.now() - t0;
    if (ms > 250) slow.push(`${what} ${ms.toFixed(0)} ms`);
  }
  if (slow.length) errors.push(`map hours: a ${n}-character line is slow (quadratic): ${slow.join(', ')}`);
  is('many spans in a long line', daySpans('9-17, '.repeat(2000)).length, 2000);

  // Spans: dashes, am/pm, 24:00, overnight, out of range, inside a longer number.
  is('hyphen', daySpans('9-17'), [[540, 1020]]);
  is('en dash, am/pm and spaces', daySpans('9:30 am – 5 pm'), [[570, 1020]]);
  is('em dash', daySpans('9am — 6pm'), [[540, 1080]]);
  is('minus sign', daySpans('09:00−18:00'), [[540, 1080]]);
  is('hyphen U+2010', daySpans('9:00‐18:00'), [[540, 1080]]);
  is('two spans', daySpans('Mon 9-12, 13.30-17'), [[540, 720], [810, 1020]]);
  is('overnight', daySpans('6pm-2am'), [[1080, 1560]]);
  is('to 24:00', daySpans('0:00-24:00'), [[0, 1440]]);
  is('to 24', daySpans('8-24'), [[480, 1440]]);
  is('12 am to 12 am is all day', daySpans('12am-12am'), [[0, 1440]]);
  is('12 pm to 12 am', daySpans('12pm-12am'), [[720, 1440]]);
  is('hour 25', daySpans('25-30'), []);
  is('minute 75', daySpans('9:75-18:00'), []);
  is('13 pm', daySpans('13pm-2pm'), []);
  is('0 am', daySpans('0am-5pm'), []);
  is('24:30 at the end', daySpans('9-24:30'), []);
  is('24 at the start', daySpans('24-6'), []);
  is('a date range', daySpans('Closed 24-26 Dec'), []);
  is('a room number', daySpans('Room 112-118'), []);
  is('a longer number after', daySpans('9-123'), []);
  is('one minute digit at the end', daySpans('9-24:5'), []);
  is('one minute digit at the end, 17', daySpans('9-17:5'), []);
  is('one minute digit at the start', daySpans('9:5-17'), []);
  is('one minute digit after a dot', daySpans('9.5-17'), []);
  is('seconds at the start', daySpans('9:00:30-17'), []);
  is('seconds at the end', daySpans('9-17:00:30'), []);
  is('a colon after the day', daySpans('Mon: 9-17'), [[540, 1020]]);
  is('a colon after the day, no space', daySpans('Mon:9-17'), [[540, 1020]]);
  is('a colon after the span', daySpans('9-17: closed Sun'), [[540, 1020]]);
  is('a colon at the end', daySpans('9-17:'), [[540, 1020]]);
  is('a full stop at the end', daySpans('9-17.'), [[540, 1020]]);
  is('no span', daySpans('Closed'), []);
  is('empty', daySpans(''), []);
  is('not a string', daySpans(null), []);
  is('schema.org for an em dash', openingHoursSpec(['9am — 6pm', '', '', '', '', '', '']), ['Mo 09:00-18:00']);
  if (mapHoursHtml(['25-30', '', '', '', '', '', ''], 'm') !== '') errors.push('map hours: a week of out-of-range times still drew the card hours');

  // Back-to-back spans and 24 hours. 2026-01-05 is a Monday.
  const week = (...l) => Array.from({ length: 7 }, (_, i) => l[i] ?? '');
  const mon = (h, mm = 0) => new Date(2026, 0, 5, h, mm);
  is('split day', hoursLine(week('9am-12pm, 12pm-6pm'), mon(10), '', ''), 'Open now · until 6 pm');
  is('split day, after the break', hoursLine(week('9am-12pm, 1pm-6pm'), mon(10), '', ''), 'Open now · until 12 pm');
  is('into tomorrow without a gap', hoursLine(week('18-24', '0-2'), mon(20), '', ''), 'Open now · until 2 am');
  is('open all week', hoursLine(Array(7).fill('0:00-24:00'), mon(10), '', ''), 'Open 24 hours');
  is('open all week, at midnight', hoursLine(Array(7).fill('12am-12am'), mon(0), '', ''), 'Open 24 hours');
  is('open two whole days', hoursLine(week('0-24', '0-24'), mon(10), '', ''), 'Open now · until Wednesday 12 am');
  is('open all day once', hoursLine(week('0-24'), mon(10), '', ''), 'Open now · until 12 am');
  is('Sunday night into Monday', hoursLine(week('', '', '', '', '', '', '8pm-3am'), mon(1), '', ''), 'Open now · until 3 am');
  is('Sunday night has closed', hoursLine(week('', '', '', '', '', '', '8pm-3am'), mon(3), '', ''), 'Closed · opens Sunday 8 pm');
  is('at the opening minute', hoursLine(week('9-17'), mon(9), '', ''), 'Open now · until 5 pm');
  is('at the closing minute', hoursLine(week('9-17', '9-17'), mon(17), '', ''), 'Closed · opens 9 am tomorrow');
  is('never opens', hoursLine(week('Closed', '25-30'), mon(10), '', ''), '');

  // The place's clock in far-apart zones, at one instant: Monday 2026-01-05 20:00 UTC.
  const at = new Date('2026-01-05T20:00:00Z'), w = week('9am-6pm', '9am-6pm', '9am-6pm', '9am-6pm', '9am-6pm');
  is('Oslo (21:00 Monday)', hoursLine(w, at, 'Europe/Oslo', 'UTC'), 'Closed · opens 9 am tomorrow (Oslo time)');
  is('Los Angeles (12:00 Monday)', hoursLine(w, at, 'America/Los_Angeles', 'UTC'), 'Open now · until 6 pm (Los Angeles time)');
  is('Kiritimati (10:00 Tuesday)', hoursLine(w, at, 'Pacific/Kiritimati', 'UTC'), 'Open now · until 6 pm (Kiritimati time)');
  is('UTC, visitor in UTC', hoursLine(w, at, 'UTC', 'UTC'), 'Closed · opens 9 am tomorrow');
  is('Kiritimati, Friday night there', hoursLine(w, new Date('2026-01-09T06:00:00Z'), 'Pacific/Kiritimati', 'Pacific/Kiritimati'), 'Closed · opens Monday 9 am');
  is('Oslo overnight span, place clock', hoursLine(week('8pm-2am'), new Date('2026-01-05T23:30:00Z'), 'Europe/Oslo', 'Europe/Oslo'), 'Open now · until 2 am');
  is('a zone Intl does not know falls back to the given clock', hoursLine(w, mon(10), 'Nowhere/Place', ''), 'Open now · until 6 pm');

  // No leakage: the line names the place's zone, never the visitor's.
  const seen = hoursLine(w, at, 'Europe/Oslo', 'Pacific/Kiritimati');
  if (/Kiritimati|Pacific/.test(seen)) errors.push(`map hours: the line names the visitor's zone: ${seen}`);
  if (!mapHoursHtml(week('<b>9-17</b>'), 'm').includes('&lt;b&gt;9-17&lt;/b&gt;')) errors.push('map hours: a day line is not escaped in the card');

  // The published script carries the same functions.
  let pageLine = '';
  try { pageLine = new Function(`${MAP_HOURS_TEXT} return hoursLine;`)()(Array(7).fill('0:00-24:00'), mon(10), '', ''); } catch (e) { pageLine = String(e); }
  is('the page script reads 24 hours', pageLine, 'Open 24 hours');
};
