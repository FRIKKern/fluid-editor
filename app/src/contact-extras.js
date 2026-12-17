// A published Map card's Save contact, the lines past the address (ours; contact-card.js writes them): the site's Hours as
// one NOTE ('Mon-Fri 9-17, Sat 10-14'), each Social Links profile as X-SOCIALPROFILE with its network as type (a site we do
// not know as URL), and the card's directions link as URL;TYPE=map. Hours or profiles the site lacks give no line. hoursNote,
// profileLines and foldLine run as text on the published page too (CONTACT_EXTRAS_TEXT), so each uses nothing outside it;
// contactExtras gathers the fields from the model when the page is built.
import { daySpans, siteHours } from './map-hours.js';
import { socialKind } from './social-networks.js';

// [{ days: 'Mon-Fri', open: '09:00', close: '17:00' }, …] as 'Mon-Fri 9-17, …'; '' with none.
export function hoursNote(hours) {
  const t = (v) => { const [h, m] = String(v || '').split(':'); return `${+h || 0}${+m ? `:${m}` : ''}`; };
  return (hours || []).filter((h) => h?.days && h.open && h.close).map((h) => `${h.days} ${t(h.open)}-${t(h.close)}`).join(', ');
}

// Each web link as a line: a network we know (or a Mastodon /@name) X-SOCIALPROFILE;TYPE=<network>, any other site URL.
export function profileLines(links) {
  const nets = [['instagram', ['instagram.com']], ['facebook', ['facebook.com']], ['twitter', ['twitter.com']], ['x', ['x.com']],
    ['youtube', ['youtube.com', 'youtu.be']], ['linkedin', ['linkedin.com']], ['tiktok', ['tiktok.com']], ['pinterest', ['pinterest.com', 'pin.it']],
    ['github', ['github.com']], ['threads', ['threads.net', 'threads.com']], ['bluesky', ['bsky.app']], ['spotify', ['spotify.com']],
    ['soundcloud', ['soundcloud.com']], ['vimeo', ['vimeo.com']]];
  const out = [];
  for (const l of links || []) {
    const url = String(l?.url ?? '').replace(/[\r\n\s]+/g, '');
    let u = null;
    try { u = new URL(url); } catch { continue; }
    if (!/^https?:$/.test(u.protocol)) continue;
    const host = u.hostname.replace(/^www\./, ''), row = nets.find(([, hosts]) => hosts.some((h) => host === h || host.endsWith(`.${h}`)));
    const net = row ? row[0] : /^\/@[^/]+/.test(u.pathname) ? 'mastodon' : '';
    out.push(net ? `X-SOCIALPROFILE;TYPE=${net}:${url}` : `URL:${url}`);
  }
  return out;
}

// A content line folded at 75 octets (UTF-8, never inside a character): each further line starts with a space.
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
  return out;
}

// The site's Hours (seven lines, Monday first) as spans, days alike in a row joined: [{ days: 'Mon-Fri', open, close }].
// A span that ends at midnight closes at 24:00, so a whole day reads 0-24 and 9-24 stays 9-24, not 0-0 or 9-0; one past
// midnight closes at its hour the next day (22-6).
export function weekHours(lines) {
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hm = (v, end = false) => { const x = end && v === 1440 ? 1440 : v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const spans = DAYS.map((_, i) => daySpans((lines || [])[i])), out = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j < 6 && JSON.stringify(spans[j + 1]) === JSON.stringify(spans[i])) j++;
    for (const [a, z] of spans[i]) out.push({ days: i === j ? DAYS[i] : `${DAYS[i]}-${DAYS[j]}`, open: hm(a), close: hm(z, true) });
    i = j + 1;
  }
  return out;
}

// The fields Save contact adds, from the model: hours, the shown web profiles, and the directions link the card offers.
export function contactExtras(model, mapUrl) {
  const out = {}, hours = weekHours(siteHours(model));
  const profiles = (model?.socialLinks || []).filter((l) => !l.hidden && l.url && !['phone', 'email', undefined].includes(socialKind(String(l.url))?.net)).map((l) => ({ url: String(l.url) }));
  if (hours.length) out.hours = hours;
  if (profiles.length) out.profiles = profiles;
  if (mapUrl) out.map = mapUrl;
  return out;
}

// For map-place.js's script: the three as text, beside vcard.
export const CONTACT_EXTRAS_TEXT = `const hoursNote = ${hoursNote}, profileLines = ${profileLines}, foldLine = ${foldLine};`;
