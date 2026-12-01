// A published Map card's Save contact, its further lines (ours; contact-card.js writes the rest): the site's opening
// hours as one NOTE ('Mon-Fri 9-17, Sat 10-14': days with the same hours run together), each shown Social Links profile
// as X-SOCIALPROFILE typed by its network (a plain website as URL), and the card's directions link as URL;TYPE=map.
// What the site lacks is left out. Every line is folded at 75 octets, the rest after CRLF and a space, as vCard asks.
// hoursNote, profileLines, foldLine and extraLines run as text on the published page too (CONTACT_EXTRAS_TEXT, in
// MAP_PLACE_SCRIPT), so each uses nothing outside them; contactExtrasOf reads the model, here only.
//
//   NOTE:Mon-Fri 9-17\, Sat 10-14   X-SOCIALPROFILE;TYPE=x:https://x.com/site   URL:https://a.test/   URL;TYPE=map:…
import { daySpans, siteHours } from './map-hours.js';
import { socialKind } from './social-networks.js';

// [{ days: 'Mon-Fri', open: '09:00', close: '17:00' }, …] as 'Mon-Fri 9-17, …'; whole hours lose their ':00'.
export function hoursNote(hours) {
  const t = (s) => { const [h, m] = String(s).split(':'); return `${+h}${+m ? `:${m}` : ''}`; };
  return (hours || []).filter((h) => h && h.days && h.open && h.close).map((h) => `${h.days} ${t(h.open)}-${t(h.close)}`).join(', ');
}

// [{ url, net? }, …] as vCard lines; the type is the network (else the host's first word), a website ('url') a URL line.
export function profileLines(links) {
  const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/[\r\n]+/g, '').replace(/[,;]/g, (x) => `\\${x}`);
  return (links || []).flatMap((l) => {
    const url = String((l && l.url) || '').trim();
    let u = null;
    try { u = new URL(url); } catch { return []; }
    if (!/^https?:$/.test(u.protocol)) return [];
    const net = String((l && l.net) || u.hostname.replace(/^www\./, '').split('.')[0]).toLowerCase().replace(/[^a-z0-9-]/g, '');
    return [net === 'url' ? `URL:${e(url)}` : `X-SOCIALPROFILE;TYPE=${net}:${e(url)}`];
  });
}

// One content line folded: at most 75 octets each, every line after the first starting with a space.
export function foldLine(line) {
  const out = [];
  let cur = '', n = 0;
  for (const ch of String(line)) {
    const c = ch.codePointAt(0), b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
    if (n + b > 75) { out.push(cur); cur = ' '; n = 1; }
    cur += ch;
    n += b;
  }
  out.push(cur);
  return out.join('\r\n');
}

// The contact's further lines: NOTE with its hours, its profiles, its map link.
export function extraLines(c) {
  const e = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, (x) => `\\${x}`);
  const note = hoursNote(c.hours), rows = [];
  if (note) rows.push(`NOTE:${e(note)}`);
  rows.push(...profileLines(c.profiles));
  if (c.map) rows.push(`URL;TYPE=map:${e(c.map)}`);
  return rows;
}

// From the model: the Mobile Information Bar's hours, consecutive days with the same spans together, and the shown
// Social Links that are web profiles (phone and email are TEL and EMAIL already). Keys only when the site has them.
export function contactExtrasOf(model) {
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const spans = siteHours(model).map(daySpans), hours = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j < 6 && JSON.stringify(spans[j + 1]) === JSON.stringify(spans[i])) j++;
    const days = i === j ? DAYS[i] : `${DAYS[i]}-${DAYS[j]}`;
    for (const [a, z] of spans[i]) hours.push({ days, open: hm(a), close: hm(z) });
    i = j + 1;
  }
  const profiles = [];
  for (const l of model?.socialLinks || []) {
    const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
    if (k && k.net !== 'phone' && k.net !== 'email') profiles.push({ url: String(l.url).trim(), net: k.net });
  }
  return { ...(hours.length ? { hours } : {}), ...(profiles.length ? { profiles } : {}) };
}

// For map-place.js's script: the four as text, so vcard finds them by name.
export const CONTACT_EXTRAS_TEXT = `const hoursNote = ${hoursNote}, profileLines = ${profileLines}, foldLine = ${foldLine}, extraLines = ${extraLines};`;
