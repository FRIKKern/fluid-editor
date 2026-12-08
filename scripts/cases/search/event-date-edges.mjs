import { eventBodyHtml, eventFormHref, eventHref, eventSpan, eventSummary, googleCalendarUrl, icsText, parseEvent } from '../../../app/src/calendar-link.js';

const throws = (fn) => {
  try { fn(); return false; } catch (err) { return err instanceof RangeError; }
};

export default ({ query }) => {
  for (const [start, allDay] of [
    ['2026-02-29', true], ['2026-03-12junk', true], ['9999-12-31', true],
    ['2026-02-29T19:00:00Z', false], ['2026-03-12T24:00:00Z', false],
    ['2026-03-12T19:00', false], ['2026-03-12', false],
  ]) query(throws(() => eventSpan({ start, allDay })), `calendar rejects start ${start} (all day ${allDay})`);

  const day = { allDay: true, start: '2028-02-29', end: '2028-02-27' };
  query(eventSpan(day).end === '20280301', 'an all-day end before the start lasts through the start day');
  const timed = { start: '1969-12-31T23:00:00Z', end: '1970-01-01T00:00:00Z' };
  query(eventSpan(timed).end === '19700101T000000Z', 'the Unix epoch works as a timed end');
  for (const end of ['bad', '2026-03-12T20:00:00+24:00', '9999-12-31T23:00:00-02:00']) {
    let dates;
    try { dates = new URL(googleCalendarUrl({ start: '2026-03-12T19:00:00+02:00', end })).searchParams.get('dates'); } catch {}
    query(dates === '20260312T170000Z/20260312T180000Z', `invalid end ${end} falls back to one hour after the UTC start`);
  }
  query(throws(() => icsText(timed, Date.UTC(10000, 0, 1))), 'the ICS timestamp must fit a four-digit year');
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
  } finally {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  }
};
