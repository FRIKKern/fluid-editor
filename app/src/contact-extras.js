// A published Map card's Save contact, the lines past the address (ours; contact-card.js writes them): the site's Hours
// (the Mobile Information Bar's) as one NOTE, 'Mon-Fri 9-17, Sat 10-14', alike days run together; each shown Social Links
// profile as X-SOCIALPROFILE with its network as type, a website as a URL line; and the card's Get directions link as a
// URL labelled Map. Missing hours or profiles write nothing. foldLine folds a line at 75 octets, the rest each starting
// with a space. hoursNote, profileLines, foldLine and extraLines run as text on the published page too
// (CONTACT_EXTRAS_TEXT, inside MAP_PLACE_SCRIPT), so each uses only the others; extrasOf reads the model, here only.
import { daySpans, siteHours } from './map-hours.js';
import { socialKind } from './social-networks.js';

// [{ days: 'Mon-Fri', open: '09:00', close: '17:00' }] as 'Mon-Fri 9-17'; minutes stay when not :00 ('9:30').
export const hoursNote = (hours) => {
  const t = (s) => { const [h, m] = String(s || '').split(':'); return `${+h || 0}${m && +m ? `:${m}` : ''}`; };
  return (hours || []).filter((r) => r && r.days && r.open && r.close).map((r) => `${r.days} ${t(r.open)}-${t(r.close)}`).join(', ');
};

// [{ url, net }] as vCard lines; without net the type is the host's name ('x.com' x, 'open.spotify.com' spotify).
export const profileLines = (links) => (links || []).filter((l) => l && String(l.url || '').trim()).map((l) => {
  const url = String(l.url).trim().replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '').replace(/[,;]/g, (x) => `\\${x}`);
  let net = l.net;
  if (!net) { try { const parts = new URL(String(l.url).trim()).hostname.replace(/^www\./, '').split('.'); net = parts[Math.max(0, parts.length - 2)]; } catch { net = 'url'; } }
  net = String(net).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'url';
  return net === 'url' ? `URL:${url}` : `X-SOCIALPROFILE;TYPE=${net}:${url}`;
});

// One line as the lines it folds to: 75 octets (UTF-8) at most, a character never split.
export const foldLine = (line) => {
  const out = [];
  let cur = '', n = 0;
  for (const ch of String(line)) {
    const cp = ch.codePointAt(0), w = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    if (n + w > 75) { out.push(cur); cur = ' '; n = 1; }
    cur += ch;
    n += w;
  }
  out.push(cur);
  return out;
};

// The contact's hours, profiles and map link as lines, in that order.
export const extraLines = (c) => {
  const e = (s) => String(s ?? '').trim().replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, (x) => `\\${x}`);
  const note = hoursNote(c.hours), rows = note ? [`NOTE:${e(note)}`] : [];
  rows.push(...profileLines(c.profiles));
  if (c.mapUrl) rows.push(`item1.URL:${String(c.mapUrl).replace(/\r\n|\r|\n/g, '')}`, 'item1.X-ABLabel:Map');
  return rows;
};

// From the model: the site's Hours as runs of alike days, and the shown Social Links past phone and email.
export function extrasOf(model) {
  const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const runs = [];
  siteHours(model).forEach((line, i) => {
    const spans = daySpans(line), key = JSON.stringify(spans), last = runs[runs.length - 1];
    if (!spans.length) return;
    if (last && last.key === key && last.to === i - 1) last.to = i;
    else runs.push({ key, spans, from: i, to: i });
  });
  const hours = runs.flatMap((r) => r.spans.map(([a, z]) => ({ days: r.from === r.to ? SHORT[r.from] : `${SHORT[r.from]}-${SHORT[r.to]}`, open: hm(a), close: hm(z) })));
  const profiles = [];
  for (const l of model?.socialLinks || []) {
    const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
    if (k && k.net !== 'phone' && k.net !== 'email') profiles.push({ url: String(l.url).trim(), net: k.net });
  }
  return { hours, profiles };
}

// For map-place.js's script: the four as text, before vcard.
export const CONTACT_EXTRAS_TEXT = `const hoursNote = ${hoursNote}, profileLines = ${profileLines}, foldLine = ${foldLine}, extraLines = ${extraLines};`;
