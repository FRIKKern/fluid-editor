// Event, the link editor's Add to calendar kind (ours, not read on the oracle): a Button, text or Image link that hands the visitor
// an event file (<title>.ics) every common calendar opens, with Google Calendar and Outlook offered beside it. The link is one
// href, event:<title>?start=…&end=…&allday=1&location=…&details=…, kept as the other kinds are and read back for editing; the link
// guards take its scheme (safeUrl). Timed events hold UTC (2026-03-12T19:00:00Z), all-day ones dates (2026-03-12, the end inclusive).

export function eventHref({ title = '', start = '', end = '', allDay = false, location = '', details = '' }) {
  if (!title && !start) return '';
  const enc = (v) => encodeURIComponent(String(v).replace(/[\uD800-\uDFFF]/gu, '\uFFFD')).replace(/'/g, '%27');
  const q = [['start', start], ['end', end], ['allday', allDay ? '1' : ''], ['location', location], ['details', details]].filter(([, v]) => v);
  return `event:${enc(title)}${q.length ? `?${q.map(([k, v]) => `${k}=${enc(v)}`).join('&')}` : ''}`;
}
// Only what the href holds comes back, so parseEvent(eventHref(e)) is e. Self-contained, as the page script carries it.
export function parseEvent(href) {
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const [title, query = ''] = String(href || '').split('#', 1)[0].replace(/^event:/i, '').split(/\?(.*)/s);
  const e = { title: dec(title) };
  for (const pair of query.split('&')) {
    const at = pair.indexOf('=');
    if (at < 1) continue;
    const k = pair.slice(0, at), value = dec(pair.slice(at + 1));
    if (k === 'allday') {
      if (value === '1') e.allDay = true;
      else delete e.allDay;
    } else if (['start', 'end', 'location', 'details'].includes(k)) e[k] = value;
  }
  return e;
}
// Cap the event's text fields in code points. Discard overlong dates so truncation cannot turn one into a valid date.
export function eventFields(e) {
  const cap = (v, n) => Array.from(String(v ?? '')).slice(0, n).join('');
  const date = (v) => { const s = String(v ?? ''); return s.length <= 40 ? s : ''; };
  return { ...e, title: cap(e.title, 200), location: cap(e.location, 400), details: cap(e.details, 4000), start: date(e.start), end: date(e.end) };
}
// Stored times need an explicit zone. Only the editor's datetime-local input uses the local clock.
export function eventDate(value, kind) {
  const s = String(value ?? '');
  if (s.length > 40) return null;
  const m = /^(\d{4}-\d\d-\d\d)(?:T([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?(Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)?)?$/i.exec(s);
  if (!m) return null;
  const day = new Date(`${m[1]}T00:00:00Z`);
  if (!Number.isFinite(+day) || day.toISOString().slice(0, 10) !== m[1]) return null;
  if (kind === 'date') return s === m[1] && s <= '9999-12-30' ? day : null; // DTEND is the following day.
  if (!m[2] || Boolean(m[4]) !== (kind === 'timed')) return null;
  const t = new Date(s);
  if (!(t.getUTCFullYear() >= 0 && t.getUTCFullYear() <= 9999)) return null;
  if (kind === 'local' && (t.getHours() !== +m[2] || t.getMinutes() !== +m[3])) return null;
  return t;
}
function eventStamp(value, allDay = false) {
  const t = new Date(value), year = t.getUTCFullYear();
  if (!(year >= 0 && year <= 9999)) return null;
  const iso = t.toISOString();
  return (allDay ? iso.slice(0, 10) : iso.replace(/\.\d{3}Z$/, 'Z')).replace(/[-:]/g, '');
}
// Start and end as calendars write them: 20260312T190000Z, or for a whole day 20260312 and the day after the last (DTEND is exclusive).
// A timed event without a later end at calendar precision lasts an hour. A missing or invalid start or a computed end
// outside the four-digit years gives null.
export function eventSpan(e) {
  const allDay = !!e.allDay, kind = allDay ? 'date' : 'timed';
  const from = eventDate(e.start, kind), to = eventDate(e.end, kind);
  if (!from) return null;
  const start = eventStamp(from, allDay);
  let end;
  if (allDay) end = eventStamp(Math.max(+from, +(to ?? from)) + 86400000, true);
  else {
    end = to && eventStamp(to);
    if (!end || end <= start) end = eventStamp(+from + 3600000);
  }
  return end ? { allDay, start, end } : null;
}
// The event file (RFC 5545): CRLF lines folded at 75 octets, a UID that stays the same for the same event and page, and the
// page's address when it is a web address. Whatever the link's text, the file holds only the event's own properties: in a TEXT
// value every line break a reader might honour (CR, LF, CRLF, U+0085, U+2028, U+2029) becomes the escape \n, every other
// control character goes, and backslash, semicolon and comma are escaped; the dates come only from eventSpan; the URL is a web
// address of printable ASCII (other letters percent-encoded, controls dropped) or left out. The page script carries it with
// eventFields and eventSpan.
export function icsText(e, now = Date.now(), url = '') {
  const f = eventFields(e), s = eventSpan(f), stamp = eventStamp(now);
  if (!s || !stamp) return null;
  const esc = (v) => String(v)
    .replace(/[\uD800-\uDFFF]/gu, '\uFFFD')
    .replace(/\r\n|[\r\n\u0085\u2028\u2029]/g, '\n')
    .replace(/[\x00-\x08\x0B-\x1F\x7F-\x9F]/g, '')
    .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  let u = '';
  try {
    const t = String(url ?? '').trim().replace(/[\x00-\x1F\x7F-\x9F\u2028\u2029]/g, '');
    if (/^https?:\/\//i.test(t) && t.length <= 2000) {
      const page = new URL(t);
      if (!page.username && !page.password && page.href.length <= 2000) u = page.href;
    }
  } catch { u = ''; }
  let h = 5381;
  for (const c of [f.title, f.start, f.end, f.location, url].join('|')) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  const when = (k, v) => (s.allDay ? `${k};VALUE=DATE:${v}` : `${k}:${v}`);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fluid Editor//Event link//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${s.start}-${h.toString(16)}@fluid-editor`, `DTSTAMP:${stamp}`, when('DTSTART', s.start), when('DTEND', s.end),
    `SUMMARY:${esc(f.title)}`, f.location && `LOCATION:${esc(f.location)}`, f.details && `DESCRIPTION:${esc(f.details)}`, u && `URL:${u}`,
    'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
  // A fold never splits a character or an escape (\n, \;, \, or \\), so even a reader that unfolds badly keeps them whole.
  const fold = (line) => {
    let out = '', n = 0;
    for (const [tok] of line.matchAll(/\\[\s\S]|[\s\S]/gu)) {
      let b = 0;
      for (const ch of tok) { const cp = ch.codePointAt(0); b += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4; }
      if (n + b > 75) { out += '\r\n '; n = 1; }
      out += tok; n += b;
    }
    return out;
  };
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
export function googleCalendarUrl(ev) {
  const e = eventFields(ev), s = eventSpan(e);
  if (!s) return null;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${s.start}/${s.end}` });
  if (e.details) q.set('details', e.details);
  if (e.location) q.set('location', e.location);
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function outlookCalendarUrl(ev) {
  const e = eventFields(ev), s = eventSpan(e);
  if (!s) return null;
  const iso = (v) => v.replace(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)Z)?$/, (m, y, mo, d, hh, mi, ss) => `${y}-${mo}-${d}${hh ? `T${hh}:${mi}:${ss}Z` : ''}`);
  const q = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: e.title, startdt: iso(s.start), enddt: iso(s.end) });
  if (s.allDay) q.set('allday', 'true');
  if (e.details) q.set('body', e.details);
  if (e.location) q.set('location', e.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q}`;
}
// The saved file's name, <title>.ics: no path, control, bidi or reserved character, no leading dot or trailing dot or space,
// no device name Windows keeps (CON, NUL, COM1…), at most 80 characters; "event" when nothing is left.
export function eventFileName(title) {
  let n = Array.from(String(title ?? '').replace(/[\x00-\x1F\x7F-\x9F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\u2028\u2029\uFEFF]/g, ' ')
    .replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ')).slice(0, 80).join('');
  n = n.replace(/^[\s.]+|[\s.]+$/g, '');
  if (/^(?:con|prn|aux|nul|com\d|lpt\d)(?:\..*)?$/i.test(n)) n = `event-${n}`;
  return `${n || 'event'}.ics`;
}

// The panel's link row: Opening night · 12 Mar 19:00, in the editor's own time.
export function eventSummary(href) {
  const e = parseEvent(href), M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), p = (n) => String(n).padStart(2, '0');
  const t = eventDate(e.start, e.allDay ? 'date' : 'timed');
  let when = '';
  if (t) when = e.allDay ? `${t.getUTCDate()} ${M[t.getUTCMonth()]}` : `${t.getDate()} ${M[t.getMonth()]} ${p(t.getHours())}:${p(t.getMinutes())}`;
  return { icon: 'event', title: [e.title, when].filter(Boolean).join(' · '), sub: '' };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// A stored time in the editor's own time, as a datetime-local field holds it.
const localTime = (t) => {
  const y = t.getFullYear(), p = (n) => String(n).padStart(2, '0');
  return y < 1 || y > 9999 ? '' : `${String(y).padStart(4, '0')}-${p(t.getMonth() + 1)}-${p(t.getDate())}T${p(t.getHours())}:${p(t.getMinutes())}`;
};
// The kind's rows in the link editor: Title, All day, Starts, Ends (with the note an end before the start gets), Location, Details.
export function eventBodyHtml(href) {
  const e = href ? parseEvent(href) : { title: '' }, type = e.allDay ? 'date' : 'datetime-local';
  const field = (f, label, v, kind = 'text', ph = '', stored = '') => `<div class="lk-g" data-g="${f}"><div class="lk-flabel">${label}</div><div class="lk-row"><input data-f="${f}" type="${kind}" aria-label="${label}"${ph ? ` placeholder="${ph}"` : ''} value="${esc(v)}"${stored ? ` data-stored-time="${esc(stored)}"` : ''}></div></div>`;
  const at = (f, label, v) => {
    const t = eventDate(v, e.allDay ? 'date' : 'timed');
    const value = t ? (e.allDay ? v : localTime(t)) : '';
    return field(f, label, value, type, '', !e.allDay && value ? v : '');
  };
  return `<div class="lk-mail lk-event">${field('title', 'Title', e.title, 'text', 'Enter event name')}`
    + `<label class="lk-newtab">All day<input data-f="allday" type="checkbox"${e.allDay ? ' checked' : ''}></label>`
    + `${at('start', 'Starts', e.start)}${at('end', 'Ends', e.end)}`
    + '<div class="lk-ev-note" role="alert" style="margin-top:4px;font-size:12px;color:#c1272d" hidden></div>'
    + `${field('location', 'Location', e.location || '')}`
    + `<div class="lk-g" data-g="details"><div class="lk-flabel">Details</div><div class="lk-row lk-area"><textarea data-f="details" aria-label="Details">${esc(e.details || '')}</textarea></div></div></div>`;
}
// The form's link, on every key. All day turns Starts and Ends into date fields and back. Invalid dates and an end
// before the start are explained under Ends and left out of the link.
export function eventFormHref(root) {
  const f = (k) => root.querySelector(`[data-f="${k}"]`), allDay = f('allday').checked;
  for (const k of ['start', 'end']) {
    const el = f(k), want = allDay ? 'date' : 'datetime-local';
    if (el.type !== want) { const v = el.value; el.type = want; el.value = !v ? '' : allDay ? v.slice(0, 10) : `${v.slice(0, 10)}T09:00`; }
  }
  const at = (el) => {
    const v = el.value;
    // An unchanged clock time can represent either instant during the repeated hour.
    if (!allDay && v && v === el.defaultValue && el.dataset?.storedTime) return el.dataset.storedTime;
    const t = eventDate(v, allDay ? 'date' : 'local');
    return t ? (allDay ? v : t.toISOString().replace(/\.\d{3}Z$/, 'Z')) : '';
  };
  const start = f('start'), end = f('end');
  const ev = { title: f('title').value.trim(), start: at(start), end: at(end), allDay, location: f('location').value.trim(), details: f('details').value };
  const invalid = start.value && !ev.start ? 'start' : end.value && !ev.end ? 'end' : '';
  const reversed = ev.start && ev.end && Date.parse(ev.end) < Date.parse(ev.start);
  if (reversed) ev.end = '';
  let message = '';
  if (ev.start && !eventSpan(ev)) {
    ev.start = '';
    message = 'Choose an end time or an earlier start';
  } else if (invalid) {
    message = allDay ? `Choose a ${invalid} date on or before December 30, 9999` : `Enter a valid ${invalid} date and time`;
  } else if (reversed) {
    message = 'The end is before the start';
  }
  const note = root.querySelector('.lk-ev-note');
  note.hidden = !message;
  note.textContent = message;
  return eventHref(ev);
}

// The page script (page.html, exportPage, Preview, through code-copy.js). A press on an Event link saves <title>.ics and opens a small
// menu under it with Google Calendar and Outlook; a press away or Escape closes the menu.
export function bindEventLinks(doc) {
  const win = doc.defaultView;
  if (win.__eventLinks) return;
  win.__eventLinks = true;
  let menu = null;
  const close = () => { menu?.remove(); menu = null; };
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  doc.addEventListener('click', (e) => {
    if (menu && !menu.contains(e.target)) close();
    const a = e.target.closest?.('a[href^="event:" i]');
    if (!a) return;
    e.preventDefault();
    const ev = parseEvent(a.getAttribute('href')), text = icsText(ev, Date.now(), win.location.href.split('#')[0]);
    if (!text) return;
    const url = win.URL.createObjectURL(new win.Blob([text], { type: 'text/calendar;charset=utf-8' })), save = doc.createElement('a');
    save.href = url;
    save.download = eventFileName(ev.title);
    doc.body.append(save); save.click(); save.remove();
    win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
    const r = a.getBoundingClientRect();
    menu = doc.createElement('div');
    menu.className = 'fe-event-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Add to calendar');
    menu.style.cssText = `position:fixed;z-index:1000;left:${Math.max(4, r.left)}px;top:${r.bottom + 4}px;display:flex;flex-direction:column;padding:4px 0;border:1px solid #888;border-radius:4px;background:#fff;font:14px/1.4 sans-serif`;
    for (const [label, href] of [['Google Calendar', googleCalendarUrl(ev)], ['Outlook', outlookCalendarUrl(ev)]]) {
      const l = doc.createElement('a');
      l.href = href; l.target = '_blank'; l.rel = 'noopener noreferrer'; l.textContent = label;
      l.setAttribute('role', 'menuitem');
      l.style.cssText = 'padding:4px 12px;color:#111;text-decoration:none';
      l.addEventListener('click', () => win.setTimeout(close, 0));
      menu.append(l);
    }
    doc.body.append(menu);
    menu.firstChild.focus();
  });
}
export const EVENT_LINK_SCRIPT = `(() => { const eventDate = ${eventDate}; const eventStamp = ${eventStamp}; const eventFields = ${eventFields}; const eventSpan = ${eventSpan}; const eventFileName = ${eventFileName}; const parseEvent = ${parseEvent}; const icsText = ${icsText}; const googleCalendarUrl = ${googleCalendarUrl}; const outlookCalendarUrl = ${outlookCalendarUrl}; (${bindEventLinks})(document); })();`;
