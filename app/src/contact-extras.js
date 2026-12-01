// What a published Map card's Save contact adds to its vCard (ours; contact-card.js): the site's opening hours as a NOTE
// ('Mon-Fri 9-17, Sat 10-14', then a line per day), each shown Social Links profile as X-SOCIALPROFILE with its network as
// type (a plain website as URL), and every line folded at 75 octets. hoursNote, profileLines and foldLine run as text on
// the published page too (MAP_PLACE_SCRIPT carries them beside vcard), so each uses nothing outside itself.
// contactExtras reads the model (the Mobile Information Bar's Hours, the Social Links) and runs only when the page is built.
import { daySpans, siteHours } from './map-hours.js';
import { socialKind } from './social-networks.js';

// [{ days: 'Mon-Fri', open: '09:00', close: '17:00' }, …] → 'Mon-Fri 9-17, Sat 10-14'; '' with none.
export function hoursNote(hours) {
  const t = (s) => { const [h, m] = String(s || '').split(':'); return `${+h || 0}${+m ? `:${m}` : ''}`; };
  return (hours || []).map((g) => `${g.days} ${t(g.open)}-${t(g.close)}`).join(', ');
}

// [{ url, net }] → vCard lines: a known network an X-SOCIALPROFILE typed by it (by the host's name without one), a website URL.
export function profileLines(links) {
  const e = (s) => String(s ?? '').trim().replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, (x) => `\\${x}`);
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').split('.').slice(-2)[0] || ''; } catch { return ''; } };
  return (links || []).filter((l) => l && String(l.url ?? '').trim()).map((l) => {
    const type = String(l.net || host(l.url)).toLowerCase().replace(/[^a-z0-9-]/g, '');
    return l.net === 'url' || !type ? `URL:${e(l.url)}` : `X-SOCIALPROFILE;TYPE=${type}:${e(l.url)}`;
  });
}

// A line longer than 75 octets (UTF-8) split, each further line starting with a space; a character is never cut.
export function foldLine(line) {
  const out = [];
  let cur = '', n = 0;
  for (const ch of String(line)) {
    const cp = ch.codePointAt(0), b = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    if (n + b > 75) { out.push(cur); cur = ' '; n = 1; }
    cur += ch;
    n += b;
  }
  out.push(cur);
  return out.join('\r\n');
}

const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

// The site's seven Hours lines as runs of days with the same spans ('Mon-Fri'), one entry per span; closed days give none.
export function hoursGroups(lines) {
  const spans = lines.map((l) => daySpans(l)), key = spans.map((s) => JSON.stringify(s)), out = [];
  for (let i = 0; i < 7; i++) {
    if (!spans[i].length) continue;
    let j = i;
    while (j < 6 && key[j + 1] === key[i]) j++;
    for (const [a, z] of spans[i]) out.push({ days: j > i ? `${SHORT[i]}-${SHORT[j]}` : SHORT[i], open: hm(a), close: hm(z) });
    i = j;
  }
  return out;
}

// The model's part of the contact: hours (groups and a line per day) when any day opens, and the shown web profiles.
export function contactExtras(model) {
  const lines = siteHours(model), out = {}, hours = hoursGroups(lines);
  if (hours.length) {
    out.hours = hours;
    out.week = lines.map((l, i) => `${SHORT[i]} ${l.replace(new RegExp(`^${SHORT[i]}[a-z]*\\.?\\s*`, 'i'), '') || 'Closed'}`);
  }
  const profiles = [];
  for (const l of model?.socialLinks || []) {
    const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
    if (k && k.net !== 'phone' && k.net !== 'email') profiles.push({ url: String(l.url).trim(), net: k.net });
  }
  if (profiles.length) out.profiles = profiles;
  return out;
}
