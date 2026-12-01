// A published Map card's Save contact, the rest of the card (ours; contact-card.js writes it, map-place.js gathers it):
// the site's Hours as one NOTE ('Mon-Fri 9-17, Sat 10-14'), each shown Social Links profile as X-SOCIALPROFILE with its
// network as TYPE (a plain website as URL), and long lines folded at 75 octets as vCard asks. hoursNote, profileLines and
// foldLine run as text on the published page too (CONTACT_EXTRAS_TEXT, in MAP_PLACE_SCRIPT), so each uses nothing outside
// itself. hoursGroups and profilesOf read the model when the page is built.
//
//   NOTE:Mon-Fri 9-17\, Sat 10-14   X-SOCIALPROFILE;TYPE=instagram:https://instagram.com/x   URL:https://shop.test/
import { daySpans } from './map-hours.js';
import { socialKind } from './social-networks.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// The site's seven Hours lines (siteHours) as runs of days that keep the same times: { days: 'Mon-Fri', open: '09:00',
// close: '17:00' }, one per span; closed days give none.
export function hoursGroups(lines) {
  const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const spans = DAYS.map((_, i) => daySpans((lines || [])[i]));
  const out = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j + 1 < 7 && JSON.stringify(spans[j + 1]) === JSON.stringify(spans[i])) j++;
    const days = i === j ? DAYS[i] : `${DAYS[i]}-${DAYS[j]}`;
    for (const [a, z] of spans[i]) out.push({ days, open: hm(a), close: hm(z) });
    i = j + 1;
  }
  return out;
}

// The groups as one line: '09:00' reads 9, '09:30' 9:30; a day's second span follows its first ('Sat 10-12 13-15').
export const hoursNote = (hours) => {
  const t = (s) => { const [h, m] = String(s || '').split(':'); return `${+h || 0}${+m ? `:${m}` : ''}`; };
  const parts = [];
  for (const g of hours || []) {
    if (!g?.days || !g.open || !g.close) continue;
    const span = `${t(g.open)}-${t(g.close)}`, last = parts[parts.length - 1];
    if (last && last.days === g.days) last.spans.push(span); else parts.push({ days: g.days, spans: [span] });
  }
  return parts.map((p) => `${p.days} ${p.spans.join(' ')}`).join(', ');
};

// A profile line per link: X-SOCIALPROFILE;TYPE=<network> (the link's net, else its host's first word), URL for a website.
export const profileLines = (links) => (links || []).flatMap((l) => {
  const url = String(l?.url ?? '').trim().replace(/\r\n|\r|\n/g, '');
  if (!/^https?:\/\//i.test(url)) return [];
  let net = l.net;
  if (!net) { try { net = new URL(url).hostname.replace(/^www\./, '').split('.')[0]; } catch { return []; } }
  net = String(net).toLowerCase().replace(/[^a-z0-9-]/g, '');
  return net === 'url' ? [`URL:${url}`] : net ? [`X-SOCIALPROFILE;TYPE=${net}:${url}`] : [];
});

// A content line longer than 75 octets (UTF-8) broken into 75-octet pieces, each after the first starting with a space,
// joined by CRLF; a character is never split.
export const foldLine = (line) => {
  const octets = (ch) => { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; };
  const rows = [];
  let row = '', n = 0;
  for (const ch of String(line ?? '')) {
    const k = octets(ch), max = rows.length ? 74 : 75;
    if (n + k > max) { rows.push(row); row = ''; n = 0; }
    row += ch;
    n += k;
  }
  rows.push(row);
  return rows.map((r, i) => (i ? ` ${r}` : r)).join('\r\n');
};

// The site's shown Social Links as { url, net } for profileLines; phone and email are TEL and EMAIL already.
export const profilesOf = (model) => (model?.socialLinks || []).flatMap((l) => {
  const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
  return k && k.net !== 'phone' && k.net !== 'email' ? [{ url: String(l.url).trim(), net: k.net }] : [];
});

// For MAP_PLACE_SCRIPT: the three as text, so the published page's vcard finds them.
export const CONTACT_EXTRAS_TEXT = `const hoursNote = ${hoursNote}, profileLines = ${profileLines}, foldLine = ${foldLine};`;
