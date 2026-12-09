// scripts/cases/search/event-ics-inject.mjs: what an Add to calendar link written by someone else can put into the saved
// calendar file (calendar-link.js icsText, eventSpan, eventFields, eventFileName; ours, task-28c442fcada01601). Whatever the
// link's text, the .ics holds only the event's own properties, its lines are CRLF and folded at 75 octets, each text field is
// capped, the Google and Outlook links carry the same caps, and the saved name is a safe file name.
import { icsText, parseEvent, eventHref, googleCalendarUrl, outlookCalendarUrl, eventFileName, EVENT_LINK_SCRIPT } from '../../../app/src/calendar-link.js';

// The property names a reader sees, by RFC 5545 (unfold CRLF + space or tab, split on CRLF), and by a lax reader that also
// breaks a line at a lone CR or LF, NEL, U+2028, U+2029, VT or FF and never unfolds.
const names = (ics) => ics.replace(/\r\n[ \t]/g, '').split('\r\n').filter(Boolean).map((l) => l.match(/^[^:;]*/)[0]);
const laxNames = (ics) => ics.split(/\r\n|[\r\n\u0085\u2028\u2029\v\f]/).filter(Boolean).map((l) => l.match(/^[^:;]*/)[0]);
const PROPS = ['BEGIN', 'VERSION', 'PRODID', 'CALSCALE', 'METHOD', 'BEGIN', 'UID', 'DTSTAMP', 'DTSTART', 'DTEND', 'SUMMARY', 'LOCATION', 'DESCRIPTION', 'URL', 'END', 'END'];
const octets = (s) => Buffer.byteLength(s, 'utf8');
const breaks = ['\r', '\n', '\r\n', '\n\r', '\u2028', '\u2029', '\u0085', '\v', '\f', '\0'];
const payloads = breaks.flatMap((b) => [`a${b}ATTACH:https://evil.example/x.exe`, `a${b}END:VEVENT${b}BEGIN:VALARM${b}TRIGGER:-PT1M${b}ACTION:DISPLAY`,
  `a${b} ORGANIZER:mailto:x@evil.example`, `${b}${b}URL:https://evil.example`]);
const base = { title: 'Opening night', start: '2026-03-12T19:00:00Z', end: '2026-03-12T21:00:00Z', location: 'Main St, 8', details: 'Doors at 7' };

export default ({ query }) => {
  // Each property of the file is one the event writes, once and in order; a lax reader sees no other; no control character
  // or lone CR or LF is left; every line is at most 75 octets.
  const shape = (ics, what) => {
    const want = PROPS.filter((p) => p !== 'URL' || /\r\nURL:/.test(ics)), got = names(ics);
    query(JSON.stringify(got) === JSON.stringify(want), `${what}: only the event's own properties, got ${JSON.stringify(got)}`);
    query(laxNames(ics).every((n) => n.startsWith(' ') || want.includes(n)), `${what}: a reader that breaks on CR, LF, NEL, U+2028 or U+2029 sees no new property, got ${JSON.stringify(laxNames(ics))}`);
    query(!/[\x00-\x08\x0B-\x1F\x7F-\x9F\u2028\u2029]/.test(ics.replace(/\r\n/g, '')) && !/\r(?!\n)|(?<!\r)\n/.test(ics), `${what}: no control character and no lone CR or LF, got ${JSON.stringify(ics)}`);
    query(ics.split('\r\n').every((l) => octets(l) <= 75), `${what}: every line at most 75 octets`);
    return true;
  };
  for (const p of payloads) {
    // A line break of any kind in any text field, given to icsText directly and through the link itself.
    for (const k of ['title', 'location', 'details']) {
      const e = { ...base, [k]: p };
      shape(icsText(e, 0), `${k} ${JSON.stringify(p)}`);
      shape(icsText(parseEvent(eventHref(e)), 0, 'https://site.example/events'), `${k} ${JSON.stringify(p)} through its href`);
    }
    // A hostile start or end, all day or timed: no file is saved, or one whose dates are plain dates.
    for (const allDay of [true, false]) {
      for (const k of ['start', 'end']) {
        for (const v of [`${allDay ? '2026-03-12' : base.start}${p}`, `2026-03-12${p}`.slice(-10), `${p}2026-03-12`.slice(0, 10), p]) {
          const e = { ...base, allDay, start: allDay ? '2026-03-12' : base.start, end: allDay ? '2026-03-13' : base.end, [k]: v };
          let ics = null;
          try { ics = icsText(e, 0); } catch { ics = null; }
          const what = `${k} ${JSON.stringify(v)} allDay=${allDay}`;
          query(ics === null || (shape(ics, what) && /\r\nDTSTART(?:;VALUE=DATE)?:\d{8}(?:T\d{6}Z)?\r\nDTEND(?:;VALUE=DATE)?:\d{8}(?:T\d{6}Z)?\r\n/.test(ics)), `${what}: no file or plain dates, got ${JSON.stringify(ics)}`);
        }
      }
    }
    // The page's address.
    shape(icsText(base, 0, `https://site.example/a${p}`), `url ${JSON.stringify(p)}`);
  }
  // The case the task names: a lone CR in the title gives one SUMMARY line and no ATTACH line.
  const cr = icsText({ title: 'a\rATTACH:x', start: '2026-03-12', allDay: true }, 0);
  query(/\r\nSUMMARY:a\\nATTACH:x\r\n/.test(cr) && !/^ATTACH/m.test(cr), `title "a\\rATTACH:x": one escaped SUMMARY line, got ${JSON.stringify(cr)}`);
  // An all-day start of exactly ten letters used to reach DTSTART and the UID as written.
  let invalid;
  try { invalid = icsText({ title: 't', start: 'a\rATTACH:x', end: '2026-03-12', allDay: true }, 0); } catch {}
  query(invalid === null, 'a malformed all-day start produces no ICS file without throwing');
  // The URL is only a web address, at most 2000 letters, of printable ASCII; anything else is left out.
  for (const u of ['javascript:alert(1)', 'data:text/calendar,x', 'file:///etc/passwd', ' \rATTACH:x', `https://a.example/${'x'.repeat(3000)}`]) {
    query(!/\r\nURL:/.test(icsText(base, 0, u)), `url ${JSON.stringify(u.slice(0, 40))}: left out`);
  }
  query(icsText(base, 0, 'https://a.example/ä b?q=%2F').includes('\r\nURL:https://a.example/%C3%A4%20b?q=%2F\r\n'), 'a web address keeps its place, other letters percent-encoded');
  // The escapes RFC 5545 asks for; a fold never splits an escape pair.
  const esc = icsText({ ...base, title: 'a\\b;c,d', details: `${'\\;,'.repeat(60)}\n`.repeat(3) }, 0);
  query(esc.includes('\r\nSUMMARY:a\\\\b\\;c\\,d\r\n'), 'backslash, semicolon and comma are escaped');
  query(esc.split('\r\n').every((l) => !/(?:^|[^\\])(?:\\\\)*\\$/.test(l)), 'no fold splits an escape');
  // Folded at 75 octets with multi-byte letters kept whole; each field capped (in code points), in the file and in both links.
  const long = icsText({ ...base, title: 'é'.repeat(5000), location: '😀'.repeat(5000), details: 'x'.repeat(10000) }, 0);
  const field = (k) => long.replace(/\r\n[ \t]/g, '').split('\r\n').find((l) => l.startsWith(`${k}:`)).slice(k.length + 1);
  query(long.split('\r\n').every((l) => octets(l) <= 75) && !long.includes('\uFFFD') && !/[\uD800-\uDFFF]/.test(long.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')), 'long fields fold at 75 octets without splitting a letter');
  const lens = [Array.from(field('SUMMARY')).length, Array.from(field('LOCATION')).length, field('DESCRIPTION').length];
  query(lens.join() === '200,400,4000', `title, location and details capped at 200, 400 and 4000 letters, got ${lens}`);
  query(octets(long) < 20000, `a 20,000-letter event gives a small file, got ${octets(long)} octets`);
  const big = { ...base, title: 'T'.repeat(9000), location: 'L'.repeat(9000), details: 'D'.repeat(90000) };
  for (const [name, url, keys] of [['Google', googleCalendarUrl(big), ['text', 'location', 'details']], ['Outlook', outlookCalendarUrl(big), ['subject', 'location', 'body']]]) {
    const q = new URL(url).searchParams, got = keys.map((k) => q.get(k).length).join();
    query(got === '200,400,4000', `the ${name} link caps the same fields, got ${got}`);
  }
  // The saved name: no path, reserved, control or bidi letter, no leading dot or trailing dot or space, at most 80 letters.
  for (const [t, want] of [['Opening night', 'Opening night.ics'], ['../../etc/passwd', '-..-etc-passwd.ics'], ['..', 'event.ics'], ['', 'event.ics'], [' . ', 'event.ics'],
    ['.bashrc', 'bashrc.ics'], ['a\r\nb\tc', 'a b c.ics'], ['x\u202Esc.exe', 'x sc.exe.ics'], ['CON', 'event-CON.ics'], ['nul.txt', 'event-nul.txt.ics'],
    ['a:b*c?"<>|d', 'a-b-c-d.ics'], ['trailing. ', 'trailing.ics']]) {
    query(eventFileName(t) === want, `file name of ${JSON.stringify(t)}: ${want}, got ${eventFileName(t)}`);
  }
  query(eventFileName('n'.repeat(10000)) === `${'n'.repeat(80)}.ics`, 'a long title gives an 80-letter file name');
  // The page script runs its own copies of these functions: they must give the same file, name and link.
  let page = null;
  try { page = new Function(`return ${EVENT_LINK_SCRIPT.replace(/\(function bindEventLinks[\s\S]*$/, 'return { icsText, eventFileName, googleCalendarUrl }; })()')}`)(); } catch (err) { page = { err }; }
  const hostile = { ...base, title: 'a\rATTACH:x', details: 'b\u2028BEGIN:VALARM', location: 'x'.repeat(9000) };
  query(page?.icsText?.(hostile, 0, 'https://site.example/') === icsText(hostile, 0, 'https://site.example/'), `the page script's icsText gives the module's file, got ${page?.err || 'a different file'}`);
  query(page?.eventFileName?.('../CON') === eventFileName('../CON') && page.googleCalendarUrl(hostile) === googleCalendarUrl(hostile), "the page script's file name and Google link are the module's");
};
