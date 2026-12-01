// Add to calendar, a kind of link of our own (not read on the oracle): a Button, text or Image link that saves an event file
// (.ics) every common calendar opens, with Google Calendar and Outlook offered beside it. The link is one href,
// event:<title>?start=..&end=..&allDay=1&location=..&details=.., kept as the other kinds are; the link guards take its scheme
// (safeUrl). Times are kept in UTC (2026-03-12T19:00:00Z), an all-day event as its dates (2026-03-12).

export function parseEvent(href) {
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const [title, query = ''] = String(href || '').replace(/^event:/i, '').split(/\?(.*)/s);
  const e = { title: dec(title), start: '', end: '', allDay: false, location: '', details: '' };
  for (const pair of query.split('&')) {
    const at = pair.indexOf('='), k = pair.slice(0, at);
    if (at > 0 && k in e) e[k] = k === 'allDay' ? pair.slice(at + 1) === '1' : dec(pair.slice(at + 1));
  }
  return e;
}
// No title and no start is no link.
export function eventHref({ title = '', start = '', end = '', allDay = false, location = '', details = '' }) {
  if (!title && !start) return '';
  const q = [['start', start], ['end', end], ['allDay', allDay ? '1' : ''], ['location', location], ['details', details]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return `event:${encodeURIComponent(title)}${q.length ? `?${q.join('&')}` : ''}`;
}
export const eventError = (e) => (e.start && e.end && Date.parse(e.end) < Date.parse(e.start) ? 'The end is before the start' : '');

// Start and an end past it: a missing or earlier end is an hour on, or the one day. An all-day end is the day after (exclusive).
export function eventTimes(e) {
  const s = Date.parse(e.start), en = Date.parse(e.end), iso = (t) => new Date(t).toISOString().replace(/\.\d+Z$/, 'Z');
  if (e.allDay) return { allDay: true, start: e.start.slice(0, 10), end: iso((en >= s ? en : s) + 864e5).slice(0, 10) };
  return { allDay: false, start: iso(s), end: iso(en >= s ? en : s + 36e5) };
}
// The event file (RFC 5545): CRLF lines folded at 75 octets, text escaped, a UID that stays the same for the same event.
export function icsText(e, now = Date.now(), url = '') {
  const t = eventTimes(e), compact = (v) => v.replace(/[-:]/g, '');
  const esc = (v) => String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  let h = 0x811c9dc5;
  for (const c of `${e.title}|${e.start}|${e.end}|${e.location}`) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  const when = (k) => (t.allDay ? `${k};VALUE=DATE:${compact(t[k.slice(2).toLowerCase()])}` : `${k}:${compact(t[k.slice(2).toLowerCase()])}`);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fluid Editor//Add to calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${h.toString(16).padStart(8, '0')}-${compact(t.start)}@fluid-editor`, `DTSTAMP:${compact(new Date(now).toISOString().replace(/\.\d+Z$/, 'Z'))}`, when('DTSTART'), when('DTEND'),
    `SUMMARY:${esc(e.title)}`, e.location && `LOCATION:${esc(e.location)}`, e.details && `DESCRIPTION:${esc(e.details)}`, url && `URL:${url}`, 'END:VEVENT', 'END:VCALENDAR'];
  const fold = (line) => {
    let out = '', n = 0;
    for (const c of line) {
      const cp = c.codePointAt(0), b = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
      if (n + b > 75) { out += '\r\n '; n = 1; }
      out += c; n += b;
    }
    return out;
  };
  return `${lines.filter(Boolean).map(fold).join('\r\n')}\r\n`;
}
export function googleCalendarUrl(e) {
  const t = eventTimes(e), q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${t.start}/${t.end}`.replace(/[-:]/g, '') });
  if (e.details) q.set('details', e.details);
  if (e.location) q.set('location', e.location);
  return `https://calendar.google.com/calendar/render?${q}`;
}
export function outlookUrl(e) {
  const t = eventTimes(e), q = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: e.title, startdt: t.start, enddt: t.end, allday: String(t.allDay) });
  if (e.details) q.set('body', e.details);
  if (e.location) q.set('location', e.location);
  return `https://outlook.live.com/calendar/0/deeplink/compose?${q}`;
}

// The panel's link row: Opening night · 12 Mar 19:00, in the editor's own time.
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const pad = (n) => String(n).padStart(2, '0');
const localTime = (v) => { const d = new Date(v); return v && !isNaN(d) ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` : ''; };
export function eventSummary(href) {
  const e = parseEvent(href), at = e.allDay ? e.start.slice(0, 10) : localTime(e.start);
  const [, y, m, d, time] = /^(\d+)-(\d+)-(\d+)(?:T(\d+:\d+))?/.exec(at) || [];
  return { icon: 'event', title: [e.title, y && `${+d} ${MONTHS[m - 1]}${time ? ` ${time}` : ''}`].filter(Boolean).join(' · '), sub: '' };
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// The kind's rows in the link editor: Title, Starts, Ends with its note, All day, Location and Details.
export function eventBodyHtml(href) {
  const e = parseEvent(href), type = e.allDay ? 'date' : 'datetime-local', err = eventError(e);
  const when = (v) => (e.allDay ? v.slice(0, 10) : localTime(v));
  const field = (f, label, v, t = 'text', more = '') => `<div class="lk-g" data-g="${f}"><div class="lk-flabel">${label}</div><div class="lk-row"><input data-f="${f}" type="${t}" aria-label="${label}"${more} value="${esc(v)}"></div></div>`;
  return `<div class="lk-mail lk-event">${field('title', 'Title', e.title, 'text', ' placeholder="Event name"')}${field('start', 'Starts', when(e.start), type)}`
    + `${field('end', 'Ends', when(e.end), type, ' aria-describedby="lk-event-err"')}<div class="lk-err" id="lk-event-err" role="alert"${err ? '' : ' hidden'}>${err}</div>`
    + `<label class="lk-newtab">All day<input type="checkbox" data-f="allday"${e.allDay ? ' checked' : ''}></label>${field('location', 'Location', e.location)}`
    + `<div class="lk-g" data-g="details"><div class="lk-flabel">Details</div><div class="lk-row lk-area"><textarea data-f="details" aria-label="Details">${esc(e.details)}</textarea></div></div></div>`;
}
// The form's link on every key. All day turns Starts and Ends into dates and back; the editor's local times are kept in UTC.
export function eventFormHref(root) {
  const f = (k) => root.querySelector(`[data-f="${k}"]`), allDay = f('allday').checked;
  for (const i of [f('start'), f('end')]) {
    const want = allDay ? 'date' : 'datetime-local', v = i.value;
    if (i.type !== want) { i.type = want; i.value = allDay ? v.slice(0, 10) : v && `${v}T09:00`; }
  }
  const at = (k) => (allDay || !f(k).value ? f(k).value : new Date(f(k).value).toISOString().replace(/\.\d+Z$/, 'Z'));
  const e = { title: f('title').value, start: at('start'), end: at('end'), allDay, location: f('location').value, details: f('details').value };
  const note = root.querySelector('.lk-err'), err = eventError(e);
  note.textContent = err; note.hidden = !err;
  return eventHref(e);
}

// The page script (page.html, exportPage, Preview through code-copy.js). A press on an event link saves <title>.ics and opens a
// small menu under it with Google Calendar and Outlook; Escape or a press away closes it.
export function bindEventLinks(doc, ev) {
  const win = doc.defaultView;
  if (win.__eventLinks) return;
  win.__eventLinks = true;
  let menu = null;
  const close = () => { menu?.remove(); menu = null; };
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) { const from = menu.__from; close(); from.focus(); } });
  doc.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="event:" i]');
    if (!a) { if (menu && !menu.contains(e.target)) close(); else if (menu && e.target.closest('a')) win.setTimeout(close); return; }
    e.preventDefault();
    close();
    const event = ev.parse(a.getAttribute('href'));
    if (isNaN(Date.parse(event.start))) return;
    const page = /^https?:/.test(win.location.href) ? win.location.href.split('#')[0] : '';
    const url = win.URL.createObjectURL(new win.Blob([ev.ics(event, Date.now(), page)], { type: 'text/calendar;charset=utf-8' }));
    const dl = doc.createElement('a');
    dl.href = url; dl.download = `${event.title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim() || 'event'}.ics`;
    doc.body.append(dl); dl.click(); dl.remove();
    win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
    const r = a.getBoundingClientRect();
    menu = doc.createElement('div');
    menu.className = 'fe-cal-menu'; menu.__from = a;
    menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Add to calendar');
    menu.style.cssText = `position:fixed;z-index:1000;left:${Math.max(4, r.left)}px;top:${r.bottom + 4}px;display:flex;flex-direction:column;font:14px/1.4 sans-serif;padding:4px 0;border:1px solid #888;border-radius:4px;background:#fff;color:#111`;
    for (const [name, href] of [['Google Calendar', ev.google(event)], ['Outlook', ev.outlook(event)]]) {
      const link = doc.createElement('a');
      link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = name;
      link.setAttribute('role', 'menuitem'); link.style.cssText = 'padding:4px 12px;color:inherit';
      menu.append(link);
    }
    doc.body.append(menu);
    menu.firstChild.focus();
  });
}
export const EVENT_LINK_SCRIPT = `(function(){${eventTimes}\n(${bindEventLinks})(document, { parse: ${parseEvent}, ics: ${icsText}, google: ${googleCalendarUrl}, outlook: ${outlookUrl} });})();`;
