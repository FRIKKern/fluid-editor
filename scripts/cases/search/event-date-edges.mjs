import { eventBodyHtml, eventFormHref, eventHref, eventSpan, eventSummary, googleCalendarUrl, icsText, outlookCalendarUrl, parseEvent } from '../../../app/src/calendar-link.js';
import { linkMarkdown } from '../../../app/src/md-export-links.js';

const result = (fn) => {
  try { return fn(); } catch { return undefined; }
};

export default ({ query }) => {
  for (const [start, allDay] of [
    ['2026-02-29', true], ['2026-03-12junk', true], ['9999-12-31', true],
    ['2026-02-29T19:00:00Z', false], ['2026-03-12T24:00:00Z', false],
    ['2026-03-12T19:00', false], ['2026-03-12', false],
  ]) {
    const event = { title: 'Fair', start, allDay };
    query(result(() => eventSpan(event)) === null, `calendar rejects start ${start} without throwing (all day ${allDay})`);
    query(linkMarkdown('Fair', eventHref(event)) === '**Fair**', `Markdown omits invalid start ${start} (all day ${allDay})`);
  }
  const leapDay = { title: 'Fair', allDay: true, start: '2028-02-29', end: '2029-02-29' };
  const leapMarkdown = linkMarkdown('Fair', eventHref(leapDay));
  query(leapMarkdown.includes('Tuesday 29 February 2028\\\n[Add to Google Calendar]'), 'Markdown prints the valid leap day and omits an invalid end');

  const lastDay = { allDay: true, start: '9999-12-30' };
  query(eventSpan(lastDay).end === '99991231', 'the latest supported all-day start has a four-digit exclusive end');
  query(result(() => eventSpan({ ...lastDay, end: '9999-12-31' }))?.end === '99991231', 'a stored all-day end beyond the limit falls back to the start day');
  for (const generate of [icsText, googleCalendarUrl, outlookCalendarUrl]) {
    query(result(() => generate({ ...lastDay, start: '9999-12-31' })) === null, `${generate.name} skips an out-of-range stored all-day start`);
    query(result(() => generate({ start: '9999-12-31T23:30:00Z' })) === null, `${generate.name} skips a timed event whose default end overflows`);
  }
  const late = { start: '9999-12-31T23:30:00Z', end: '9999-12-31T23:45:00Z' };
  query(eventSpan(late).end === '99991231T234500Z', 'a late timed event with a valid explicit end stays supported');

  const day = { allDay: true, start: '2028-02-29', end: '2028-02-27' };
  query(eventSpan(day).end === '20280301', 'an all-day end before the start lasts through the start day');
  const timed = { start: '1969-12-31T23:00:00Z', end: '1970-01-01T00:00:00Z' };
  query(eventSpan(timed).end === '19700101T000000Z', 'the Unix epoch works as a timed end');
  for (const end of ['2026-12-08T10:00:00Z', '2026-12-08T11:00:00+01:00', '2026-12-08T10:00:00.500Z', '2026-12-08T09:59:59Z']) {
    const ics = icsText({ start: '2026-12-08T10:00:00Z', end }, 0);
    query(ics?.includes('DTSTART:20261208T100000Z\r\nDTEND:20261208T110000Z\r\n'), `ICS uses the default duration when ${end} would not give a later timestamp`);
  }
  for (const end of ['bad', '2026-03-12T20:00:00+24:00', '9999-12-31T23:00:00-02:00']) {
    let dates;
    try { dates = new URL(googleCalendarUrl({ start: '2026-03-12T19:00:00+02:00', end })).searchParams.get('dates'); } catch {}
    query(dates === '20260312T170000Z/20260312T180000Z', `invalid end ${end} falls back to one hour after the UTC start`);
  }
  query(result(() => icsText(timed, Date.UTC(10000, 0, 1))) === null, 'ICS skips a timestamp outside the four-digit years without throwing');
  query(!icsText(timed, 0, 'https:///').includes('\r\nURL:'), 'ICS leaves out a URL with no host');
  query(parseEvent('event:Fair?start&allDay=0&allday=0&location=Town#details').start === undefined, 'a bare query key does not populate a calendar field');
  query(!parseEvent('event:Fair?allday=0').allDay, 'an explicit false all-day flag stays false');
  query(parseEvent('event:Fair?location=Town#details').location === 'Town', 'a link fragment does not become part of a calendar field');
  const href = "event:Fair?start=%22%20data-rogue%3D%22test&allday=1";
  query(eventSummary(href).title === 'Fair' && eventBodyHtml(href).includes('aria-label="Starts" value=""'), 'malformed stored dates stay out of calendar summaries and fields');
  let roundTrip;
  try { roundTrip = parseEvent(eventHref({ title: 'a\uD800b' })).title; } catch {}
  query(roundTrip === 'a\uFFFDb', 'the event link can encode text with an unmatched UTF-16 surrogate');
  const title = "O'Neil & <friends> 🎉", encoded = eventHref({ title });
  query(!/['"<>\s]/.test(encoded) && parseEvent(encoded).title === title, 'the event title round-trips through an href in either quote style');

  const fields = {
    '[data-f="title"]': { value: 'Fair' },
    '[data-f="allday"]': { checked: false },
    '[data-f="start"]': { value: '2026-03-08T02:30', type: 'datetime-local' },
    '[data-f="end"]': { value: '', type: 'datetime-local' },
    '[data-f="location"]': { value: '' },
    '[data-f="details"]': { value: '' },
    '.lk-ev-note': {},
  };
  const root = { querySelector: (selector) => fields[selector] }, tz = process.env.TZ;
  try {
    process.env.TZ = 'America/New_York';
    query(!parseEvent(eventFormHref(root)).start, 'the calendar form rejects a local time in a daylight-saving gap');
    fields['[data-f="start"]'].value = '2026-03-08T01:30';
    query(parseEvent(eventFormHref(root)).start === '2026-03-08T06:30:00Z', 'the calendar form converts a valid local time to UTC');
    const fold = { title: 'Fair', start: '2026-11-01T06:30:00Z', end: '2026-11-01T01:45:00-05:00' };
    const form = eventBodyHtml(eventHref(fold));
    for (const key of ['start', 'end']) {
      const input = form.match(new RegExp(`<input data-f="${key}"[^>]*>`))?.[0] || '';
      const value = input.match(/ value="([^"]*)"/)?.[1];
      const storedTime = input.match(/ data-stored-time="([^"]*)"/)?.[1];
      fields[`[data-f="${key}"]`] = { type: 'datetime-local', value, defaultValue: value, dataset: { storedTime } };
    }
    fields['[data-f="title"]'].value = 'Winter fair';
    const renamed = parseEvent(eventFormHref(root));
    query(renamed.title === 'Winter fair' && renamed.start === fold.start && renamed.end === fold.end, 'editing only the title preserves both instants in the repeated DST hour');
    fields['[data-f="start"]'].value = '2026-11-01T00:45';
    const moved = parseEvent(eventFormHref(root));
    query(moved.start === '2026-11-01T04:45:00Z' && moved.end === fold.end, 'editing one time converts that field and keeps the other stored instant');
    process.env.TZ = 'UTC';
    fields['[data-f="start"]'].value = late.start.slice(0, 16);
    query(!parseEvent(eventFormHref(root)).start && !fields['.lk-ev-note'].hidden, 'the form explains a timed start whose default end would overflow');
    fields['[data-f="end"]'].value = late.end.slice(0, 16);
    query(parseEvent(eventFormHref(root)).start === late.start && fields['.lk-ev-note'].hidden, 'a valid explicit end restores the late timed start');
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }

  const start = fields['[data-f="start"]'], end = fields['[data-f="end"]'], note = fields['.lk-ev-note'];
  fields['[data-f="allday"]'].checked = true;
  start.value = '9999-12-31';
  start.type = end.type = 'date';
  query(!parseEvent(eventFormHref(root)).start && note.hidden === false && !!note.textContent, 'the form explains and omits an all-day start beyond the limit');
  start.value = '9999-12-30';
  end.value = '9999-12-31';
  const event = parseEvent(eventFormHref(root));
  query(event.start === start.value && !event.end && note.hidden === false && !!note.textContent, 'the form keeps a valid start and explains and omits an all-day end beyond the limit');
  end.value = start.value;
  query(parseEvent(eventFormHref(root)).end === end.value && note.hidden, 'the form accepts the latest supported all-day end and clears the warning');
};
