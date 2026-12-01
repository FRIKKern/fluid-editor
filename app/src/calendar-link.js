// Event, the link editor's Add to calendar kind (ours, not read on the oracle): a Button, text or Image link that hands the visitor
// an event file (<title>.ics) every common calendar opens, with Google Calendar and Outlook offered beside it. The link is one
// href, event:<title>?start=…&end=…&allday=1&location=…&details=…, kept as the other kinds are and read back for editing; the link
// guards take its scheme (safeUrl). Timed events hold UTC (2026-03-12T19:00:00Z), all-day ones dates (2026-03-12, the end inclusive).

export function eventHref({ title = '', start = '', end = '', allDay = false, location = '', details = '' }) {
  if (!title && !start) return '';
  const q = [['start', start], ['end', end], ['allday', allDay ? '1' : ''], ['location', location], ['details', details]].filter(([, v]) => v);
  return `event:${encodeURIComponent(title)}${q.length ? `?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')}` : ''}`;
}
// Only what the href holds comes back, so parseEvent(eventHref(e)) is e. Self-contained, as the page script carries it.
export function parseEvent(href) {
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const [title, query = ''] = String(href || '').replace(/^event:/i, '').split(/\?(.*)/s);
  const e = { title: dec(title) };
  for (const pair of query.split('&')) {
    const at = pair.indexOf('='), k = at > 0 ? pair.slice(0, at) : pair;
    if (k === 'allday') e.allDay = true;
    else if (['start', 'end', 'location', 'details'].includes(k)) e[k] = dec(pair.slice(at + 1));
  }
  return e;
}
// Start and end as calendars write them: 20260312T190000Z, or for a whole day 20260312 and the day after the last (DTEND is exclusive).
// A timed event with no end lasts an hour; an end before the start is the start.
export function eventSpan(e) {
  if (e.allDay) {
    const after = new Date(`${String(e.end || e.start).slice(0, 10)}T00:00:00Z`);
    after.setUTCDate(after.getUTCDate() + 1);
    const day = (s) => s.slice(0, 10).replace(/-/g, '');
    return { allDay: true, start: day(String(e.start)), end: day(after.toISOString()) };
  }
  const at = (t) => new Date(t).toISOString().replace(/-|:|\.\d{3}/g, '');
  const from = Date.parse(e.start), to = e.end ? Date.parse(e.end) : from + 3600000;
  return { allDay: false, start: at(from), end: at(Math.max(from, to || from)) };
}
// The event file (RFC 5545): CRLF lines folded at 75 bytes, text escaped, a UID that stays the same for the same event and page,
// and the page's address when given.
export function icsText(e, now = Date.now(), url = '') {
  const s = eventSpan(e);
  const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  let h = 5381;
  for (const c of [e.title, e.start, e.end, e.location, url].join('|')) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  const when = (k, v) => (s.allDay ? `${k};VALUE=DATE:${v}` : `${k}:${v}`);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fluid Editor//Event link//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${s.start}-${h.toString(16)}@fluid-editor`, `DTSTAMP:${new Date(now).toISOString().replace(/-|:|\.\d{3}/g, '')}`, when('DTSTART', s.start), when('DTEND', s.end),
    `SUMMARY:${esc(e.title || '')}`, e.location && `LOCATION:${esc(e.location)}`, e.details && `DESCRIPTION:${esc(e.details)}`, url && `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR'].filter(Boolean);
  const fold = (line) => {
    let out = '', n = 0;
    for (const ch of line) {
      const cp = ch.codePointAt(0), b = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
      if (n + b > 75) { out += '\r\n '; n = 1; }
      out += ch; n += b;
    }
    return out;
  };
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
export function googleCalendarUrl(e) {
  const s = eventSpan(e), q = new URLSearchParams({ action: 'TEMPLATE', text: e.title || '', dates: `${s.start}/${s.end}` });
  if (e.details) q.set('details', e.details);
  if (e.location) q.set('location', e.location);
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function outlookCalendarUrl(e) {
  const s = eventSpan(e), iso = (v) => v.replace(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)Z)?$/, (m, y, mo, d, hh, mi, ss) => `${y}-${mo}-${d}${hh ? `T${hh}:${mi}:${ss}Z` : ''}`);
  const q = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: e.title || '', startdt: iso(s.start), enddt: iso(s.end) });
  if (s.allDay) q.set('allday', 'true');
  if (e.details) q.set('body', e.details);
  if (e.location) q.set('location', e.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q}`;
}

// The panel's link row: Opening night · 12 Mar 19:00, in the editor's own time.
export function eventSummary(href) {
  const e = parseEvent(href), M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), p = (n) => String(n).padStart(2, '0');
  let when = '';
  if (e.allDay && e.start) when = `${+e.start.slice(8, 10)} ${M[+e.start.slice(5, 7) - 1]}`;
  else if (e.start && !Number.isNaN(Date.parse(e.start))) { const t = new Date(e.start); when = `${t.getDate()} ${M[t.getMonth()]} ${p(t.getHours())}:${p(t.getMinutes())}`; }
  return { icon: 'event', title: [e.title, when].filter(Boolean).join(' · '), sub: '' };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// A stored time in the editor's own time, as a datetime-local field holds it.
const localTime = (iso) => {
  const t = new Date(iso), p = (n) => String(n).padStart(2, '0');
  return Number.isNaN(t.getTime()) ? '' : `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}T${p(t.getHours())}:${p(t.getMinutes())}`;
};
// The kind's rows in the link editor: Title, All day, Starts, Ends (with the note an end before the start gets), Location, Details.
export function eventBodyHtml(href) {
  const e = href ? parseEvent(href) : { title: '' }, type = e.allDay ? 'date' : 'datetime-local';
  const at = (v) => (!v ? '' : e.allDay ? v.slice(0, 10) : localTime(v));
  const field = (f, label, v, kind = 'text', ph = '') => `<div class="lk-g" data-g="${f}"><div class="lk-flabel">${label}</div><div class="lk-row"><input data-f="${f}" type="${kind}" aria-label="${label}"${ph ? ` placeholder="${ph}"` : ''} value="${esc(v)}"></div></div>`;
  return `<div class="lk-mail lk-event">${field('title', 'Title', e.title, 'text', 'Enter event name')}`
    + `<label class="lk-newtab">All day<input data-f="allday" type="checkbox"${e.allDay ? ' checked' : ''}></label>`
    + `${field('start', 'Starts', at(e.start), type)}${field('end', 'Ends', at(e.end), type)}`
    + '<div class="lk-ev-note" role="alert" style="margin-top:4px;font-size:12px;color:#c1272d" hidden></div>'
    + `${field('location', 'Location', e.location || '')}`
    + `<div class="lk-g" data-g="details"><div class="lk-flabel">Details</div><div class="lk-row lk-area"><textarea data-f="details" aria-label="Details">${esc(e.details || '')}</textarea></div></div></div>`;
}
// The form's link, on every key. All day turns Starts and Ends into date fields and back; an end before the start is named under
// Ends and left out of the link until it is put right.
export function eventFormHref(root) {
  const f = (k) => root.querySelector(`[data-f="${k}"]`), allDay = f('allday').checked;
  for (const k of ['start', 'end']) {
    const el = f(k), want = allDay ? 'date' : 'datetime-local';
    if (el.type !== want) { const v = el.value; el.type = want; el.value = !v ? '' : allDay ? v.slice(0, 10) : `${v.slice(0, 10)}T09:00`; }
  }
  const at = (v) => (!v ? '' : allDay ? v : Number.isNaN(Date.parse(v)) ? '' : new Date(v).toISOString().replace(/\.\d{3}Z$/, 'Z'));
  const ev = { title: f('title').value.trim(), start: at(f('start').value), end: at(f('end').value), allDay, location: f('location').value.trim(), details: f('details').value };
  const bad = !!(ev.start && ev.end && ev.end < ev.start), note = root.querySelector('.lk-ev-note');
  note.hidden = !bad;
  note.textContent = bad ? 'The end is before the start' : '';
  return eventHref(bad ? { ...ev, end: '' } : ev);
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
    let ev, text;
    try { ev = parseEvent(a.getAttribute('href')); text = icsText(ev, Date.now(), win.location.href.split('#')[0]); } catch { return; }
    const url = win.URL.createObjectURL(new win.Blob([text], { type: 'text/calendar;charset=utf-8' })), save = doc.createElement('a');
    save.href = url;
    save.download = `${(ev.title || '').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'event'}.ics`;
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
export const EVENT_LINK_SCRIPT = `(() => { const eventSpan = ${eventSpan}; const parseEvent = ${parseEvent}; const icsText = ${icsText}; const googleCalendarUrl = ${googleCalendarUrl}; const outlookCalendarUrl = ${outlookCalendarUrl}; (${bindEventLinks})(document); })();`;
