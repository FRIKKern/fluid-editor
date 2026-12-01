// Event, the link editor's Add to calendar kind (ours, not read on the oracle): a Button, text or Image link that saves the
// event as <title>.ics, a file every common calendar opens, with a small menu by it for Google Calendar and Outlook on the web.
// The link is one href, event:<title>?start=…&end=…&location=…&details=…, read back into the form on reopening; the link
// guards take its scheme (safeUrl). A start with a time is UTC (2026-03-12T19:00:00Z); a date alone (2026-03-12) is all day.

// Self-contained, as the page script below carries it as written.
export function eventKit() {
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const parseEvent = (href) => {
    const [title, query = ''] = String(href || '').replace(/^event:/i, '').split(/\?(.*)/s);
    const e = { title: dec(title), start: '', end: '', location: '', details: '' };
    for (const pair of query.split('&')) {
      const at = pair.indexOf('='), k = pair.slice(0, at);
      if (at > 0 && k !== 'title' && k in e) e[k] = dec(pair.slice(at + 1));
    }
    return e;
  };
  const allDay = (e) => !!e.start && !e.start.includes('T');
  const stamp = (t) => new Date(t).toISOString().replace(/\.\d+/, '').replace(/[-:]/g, '');
  const nextDay = (d) => new Date(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
  // Start and end as the calendar wants them: days for all day, the end a day past the last; else UTC stamps. An end
  // missing or before the start is an hour on (or the same day).
  const span = (e) => {
    if (allDay(e)) {
      const last = e.end && e.end.slice(0, 10) >= e.start ? e.end.slice(0, 10) : e.start;
      return { whole: true, start: e.start.replace(/-/g, ''), end: nextDay(last).replace(/-/g, ''), from: e.start, to: nextDay(last) };
    }
    const s = Date.parse(e.start), t = Date.parse(e.end) > s ? Date.parse(e.end) : s + 36e5;
    return { whole: false, start: stamp(s), end: stamp(t), from: new Date(s).toISOString(), to: new Date(t).toISOString() };
  };
  const text = (v) => String(v).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
  const fold = (line) => { let out = line.slice(0, 74); for (let i = 74; i < line.length; i += 73) out += `\r\n ${line.slice(i, i + 73)}`; return out; };
  // The same event on the same page has the same UID, so a second download updates the first.
  const uid = (e, url) => {
    let h = 5381;
    for (const c of [e.title, e.start, e.end, url].join('\n')) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    return `${h.toString(16)}-${e.start.replace(/\D/g, '')}@fluid-editor`;
  };
  const icsText = (e, now = Date.now(), url = '') => {
    const t = span(e), at = t.whole ? ';VALUE=DATE:' : ':';
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fluid Editor//Event link//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${uid(e, url)}`, `DTSTAMP:${stamp(now)}`, `DTSTART${at}${t.start}`, `DTEND${at}${t.end}`, `SUMMARY:${text(e.title)}`];
    if (e.location) lines.push(`LOCATION:${text(e.location)}`);
    if (e.details) lines.push(`DESCRIPTION:${text(e.details)}`);
    if (url) lines.push(`URL:${url}`);
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return `${lines.map(fold).join('\r\n')}\r\n`;
  };
  const enc = encodeURIComponent;
  const googleCalendarUrl = (e) => {
    const t = span(e);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${enc(e.title)}&dates=${t.start}/${t.end}${e.details ? `&details=${enc(e.details)}` : ''}${e.location ? `&location=${enc(e.location)}` : ''}`;
  };
  const outlookUrl = (e) => {
    const t = span(e);
    return `https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=${enc(e.title)}&startdt=${enc(t.from)}&enddt=${enc(t.to)}&allday=${t.whole}${e.location ? `&location=${enc(e.location)}` : ''}${e.details ? `&body=${enc(e.details)}` : ''}`;
  };
  const fileName = (e) => `${e.title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 80) || 'event'}.ics`;
  return { parseEvent, allDay, icsText, googleCalendarUrl, outlookUrl, fileName };
}
const KIT = eventKit(), allDay = KIT.allDay;
export const parseEvent = KIT.parseEvent, icsText = KIT.icsText, googleCalendarUrl = KIT.googleCalendarUrl, outlookUrl = KIT.outlookUrl;

// No title or no start is no link.
export function eventHref({ title = '', start = '', end = '', location = '', details = '' }) {
  if (!title.trim() || !start) return '';
  const query = [['start', start], ['end', end], ['location', location], ['details', details]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return `event:${encodeURIComponent(title)}?${query.join('&')}`;
}

// The panel's link row, in the editor's own time: Opening night · 12 Mar 19:00.
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const pad = (n) => String(n).padStart(2, '0');
export function eventSummary(href) {
  const e = parseEvent(href), whole = allDay(e), d = new Date(whole ? `${e.start}T00:00:00Z` : e.start);
  if (Number.isNaN(d.getTime())) return { icon: 'event', title: e.title, sub: 'Event' };
  const when = whole ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : `${d.getDate()} ${MONTHS[d.getMonth()]} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return { icon: 'event', title: `${e.title} · ${when}`, sub: '' };
}

// The form's fields hold the editor's own time; the href holds UTC.
const localInput = (iso) => { const d = new Date(iso); return iso && !Number.isNaN(d.getTime()) ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` : ''; };
const fromInput = (v, whole) => { if (!v) return ''; if (whole) return v.slice(0, 10); const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toISOString().replace(/\.\d+Z$/, 'Z'); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// The kind's rows in the link editor: Title, Starts, Ends with All day, Location and Details. An end before the start is named under Ends.
export function eventBodyHtml(href) {
  const e = parseEvent(href), whole = allDay(e), type = whole ? 'date' : 'datetime-local';
  const at = (v) => (whole ? v.slice(0, 10) : localInput(v)), start = at(e.start), end = at(e.end);
  const field = (f, label, t, v, ph = '') => `<div class="lk-g" data-g="${f}"><div class="lk-flabel">${label}</div><div class="lk-row"><input data-f="${f}" type="${t}" aria-label="${label}"${ph ? ` placeholder="${ph}"` : ''} value="${esc(v)}"></div></div>`;
  return `<div class="lk-mail lk-event">${field('title', 'Title', 'text', e.title, 'Enter event title')}${field('start', 'Starts', type, start)}${field('end', 'Ends', type, end)}`
    + `<div class="lk-err" role="alert"${start && end && end < start ? '' : ' hidden'}>Ends before it starts</div>`
    + `<label class="lk-allday"><input data-f="allday" type="checkbox"${whole ? ' checked' : ''}>All day</label>`
    + `${field('location', 'Location', 'text', e.location)}`
    + `<div class="lk-g" data-g="details"><div class="lk-flabel">Details</div><div class="lk-row lk-area"><textarea data-f="details" aria-label="Details">${esc(e.details)}</textarea></div></div></div>`;
}
// After a change in the form: All day turns Starts and Ends into dates (and back, at 09:00), and the note under Ends follows.
export function syncEventForm(pop, f) {
  const q = (k) => pop.querySelector(`[data-f="${k}"]`), whole = q('allday').checked;
  if (f.dataset.f === 'allday') {
    for (const i of [q('start'), q('end')]) { const v = i.value; i.type = whole ? 'date' : 'datetime-local'; i.value = !v ? '' : whole ? v.slice(0, 10) : `${v.slice(0, 10)}T09:00`; }
  }
  const s = q('start').value, t = q('end').value;
  pop.querySelector('.lk-err').hidden = !(s && t && t < s);
}
export function eventFormHref(pop) {
  const q = (k) => pop.querySelector(`[data-f="${k}"]`), whole = q('allday').checked;
  return eventHref({ title: q('title').value, start: fromInput(q('start').value, whole), end: fromInput(q('end').value, whole), location: q('location').value, details: q('details').value });
}

// The page script (page.html, exportPage, Preview through code-copy.js). A press on an Event link saves <title>.ics and
// opens a small menu by it with Google Calendar and Outlook; Escape or a press elsewhere closes the menu.
export function bindEventLinks(doc, kit) {
  const win = doc.defaultView;
  if (win.__eventLinks) return;
  win.__eventLinks = true;
  let menu = null;
  const close = () => { menu?.remove(); menu = null; };
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  doc.addEventListener('click', (e) => {
    if (menu?.contains(e.target)) { win.setTimeout(close, 0); return; }
    const el = e.target.closest?.('a[href^="event:" i]');
    if (!el) { close(); return; }
    e.preventDefault();
    close();
    const ev = kit.parseEvent(el.getAttribute('href'));
    if (!ev.title || !ev.start) return;
    const page = win.location.href.split('#')[0];
    const file = win.URL.createObjectURL(new win.Blob([kit.icsText(ev, Date.now(), /^https?:/i.test(page) ? page : '')], { type: 'text/calendar;charset=utf-8' }));
    const a = doc.createElement('a');
    a.href = file; a.download = kit.fileName(ev); a.style.display = 'none';
    doc.body.append(a); a.click(); a.remove();
    win.setTimeout(() => win.URL.revokeObjectURL(file), 1000);
    const r = el.getBoundingClientRect();
    menu = doc.createElement('div');
    menu.className = 'fe-event-menu';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Add to calendar');
    menu.style.cssText = `position:fixed;z-index:1000;left:${Math.max(4, r.left)}px;top:${r.bottom + 4}px;display:flex;flex-direction:column;padding:4px;font:14px/1.4 sans-serif;border:1px solid #888;border-radius:4px;background:#fff;box-shadow:0 4px 14px rgba(0,0,0,.18)`;
    for (const [label, href] of [['Google Calendar', kit.googleCalendarUrl(ev)], ['Outlook', kit.outlookUrl(ev)]]) {
      const item = doc.createElement('a');
      item.href = href; item.target = '_blank'; item.rel = 'noopener noreferrer'; item.textContent = label;
      item.setAttribute('role', 'menuitem');
      item.style.cssText = 'padding:4px 10px;color:#111;text-decoration:none';
      menu.append(item);
    }
    doc.body.append(menu);
    menu.firstChild.focus();
  });
}
export const EVENT_LINK_SCRIPT = `(${bindEventLinks})(document, (${eventKit})());`;
