// A published Map card's Save contact, the extra lines (ours; contact-card.js): the site's opening hours as a NOTE
// ('Mon-Fri 9-17, Sat 10-14'), each shown Social Links profile as X-SOCIALPROFILE;TYPE=<network> (a site we do not know
// as URL), and the card's directions link as URL;TYPE=map. Lines longer than 75 octets fold, the rest after a space.
// hoursRows and mapLink run when the card is drawn (map-place.js's contactOf); hoursNote, profileLines, foldLine and
// contactExtras also run as text on the published page (CONTACT_EXTRAS_TEXT), so they use only each other and NETWORKS.
//
//   NOTE:Mon-Fri 9-17\, Sat 10-14   X-SOCIALPROFILE;TYPE=x:https://x.com/site   URL;TYPE=map:https://www.google.com/maps/…
import { daySpans } from './map-hours.js';
import { NETWORKS } from './social-networks.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// The seven Hours lines (siteHours) as rows { days: 'Mon-Fri', open: '09:00', close: '17:00' }: days in a row with the
// same spans share it, a day with two spans gives two rows; closed days give none.
export function hoursRows(lines) {
  const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const spans = DAYS.map((_, i) => daySpans((lines || [])[i]));
  const rows = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j + 1 < 7 && JSON.stringify(spans[j + 1]) === JSON.stringify(spans[i])) j++;
    const days = i === j ? DAYS[i] : `${DAYS[i]}-${DAYS[j]}`;
    for (const [a, z] of spans[i]) rows.push({ days, open: hm(a), close: hm(z) });
    i = j + 1;
  }
  return rows;
}

// The rows as one line: 'Mon-Fri 9-17, Sat 10-14'; a day's second span follows its first ('Mon 9-12 13-17'); '' with none.
export function hoursNote(hours) {
  const t = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); return m ? `${+m[1]}${m[2] === '00' ? '' : `:${m[2]}`}` : String(s || '').trim(); };
  const out = [];
  for (const r of hours || []) {
    if (!r?.days || !r.open || !r.close) continue;
    const span = `${t(r.open)}-${t(r.close)}`, last = out[out.length - 1];
    if (last && last.days === r.days) last.spans.push(span);
    else out.push({ days: String(r.days), spans: [span] });
  }
  return out.map((r) => `${r.days} ${r.spans.join(' ')}`).join(', ');
}

// Shown Social Links as lines: a network we know (NETWORKS) is X-SOCIALPROFILE typed by it, any other web address a URL;
// email and phone (TEL and EMAIL already) and anything not http(s) are left out.
export function profileLines(links) {
  const out = [];
  for (const l of links || []) {
    const url = String(l?.url ?? '').trim().replace(/[\r\n]+/g, '');
    if (l?.hidden || !/^https?:\/\//i.test(url)) continue;
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { continue; }
    const row = NETWORKS.find(([, , hosts]) => hosts.some((h) => host === h || host.endsWith(`.${h}`)));
    out.push(row ? `X-SOCIALPROFILE;TYPE=${row[0]}:${url}` : `URL:${url}`);
  }
  return out;
}

// A line as vCard folds it: at most 75 octets (UTF-8) a line, each line after the first starting with a space; a
// character is never split.
export function foldLine(line) {
  const out = [];
  let cur = '', size = 0, max = 75;
  for (const ch of String(line ?? '')) {
    const cp = ch.codePointAt(0), n = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    if (size + n > max) { out.push(cur); cur = ' '; size = 1; max = 75; }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out;
}

// The lines contact-card.js's vcard adds before END:VCARD; e is its escape.
export function contactExtras(c, e) {
  const out = [], note = hoursNote(c.hours);
  if (note) out.push(`NOTE:${e(note)}`);
  out.push(...profileLines(c.links));
  const map = String(c.map ?? '').trim().replace(/[\r\n]+/g, '');
  if (/^https?:\/\//i.test(map)) out.push(`URL;TYPE=map:${map}`);
  return out;
}

// The Google Maps directions link the card's Get directions offers first, for the place's name and lines.
export const mapLink = (p) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([p.name, ...p.lines].filter(Boolean).join(', '))}`;

// For map-place.js's script: the four as text, with the networks they read; defines contactExtras and foldLine.
export const CONTACT_EXTRAS_TEXT = `const NETWORKS = ${JSON.stringify(NETWORKS)}, hoursNote = ${hoursNote}, profileLines = ${profileLines}, foldLine = ${foldLine}, contactExtras = ${contactExtras};`;
