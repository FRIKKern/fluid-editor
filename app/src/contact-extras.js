// What a published Map card's Save contact adds to its vCard (ours; contact-card.js): the site's opening hours as one
// NOTE ('Mon-Fri 9-17, Sat 10-14'), each Social Links profile as X-SOCIALPROFILE (its network as TYPE) or, for a plain
// website, a URL line, and the card's directions link as a map URL. Every line is folded at 75 octets, the rest of a
// long line on lines that start with a space. hoursNote, profileLines and foldLine run as text on the published page
// too (CONTACT_EXTRAS_TEXT, beside vcard in MAP_PLACE_SCRIPT), so each uses nothing outside it. extrasOf reads the
// model (the Mobile Information Bar's Hours and the Social Links) when the page is built.
import { daySpans, siteHours } from './map-hours.js';
import { socialKind } from './social-networks.js';

// [{ days: 'Mon-Fri', open: '09:00', close: '17:00' }, …] as 'Mon-Fri 9-17, Sat 10-14'; spans of the same days join
// with a space ('Mon 9-12 13-17'). '' with none.
export function hoursNote(hours) {
  const t = (s) => { const [h, m] = String(s || '').split(':'); return `${+h || 0}${+m ? `:${m}` : ''}`; };
  const out = [];
  for (const h of hours || []) {
    if (!h?.days || !h.open || !h.close) continue;
    const span = `${t(h.open)}-${t(h.close)}`, last = out[out.length - 1];
    if (last && last.days === h.days) last.spans.push(span);
    else out.push({ days: h.days, spans: [span] });
  }
  return out.map((g) => `${g.days} ${g.spans.join(' ')}`).join(', ');
}

// [{ url, net }] as vCard lines: a website ('url') a URL line, a network an X-SOCIALPROFILE typed by it (net, else the
// host's name: x.com is x); email and phone are TEL and EMAIL already, so they give none.
export function profileLines(links) {
  const e = (s) => String(s ?? '').trim().replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[,;]/g, (x) => `\\${x}`);
  const out = [];
  for (const l of links || []) {
    const url = String(l?.url ?? '').trim();
    if (!/^https?:\/\//i.test(url)) continue;
    let net = l.net;
    if (!net) { try { net = new URL(url).hostname.replace(/^www\./, '').split('.').slice(-2, -1)[0] || 'url'; } catch { continue; } }
    if (net === 'email' || net === 'phone') continue;
    out.push(net === 'url' ? `URL:${e(url)}` : `X-SOCIALPROFILE;TYPE=${String(net).toLowerCase().replace(/[^a-z0-9-]/g, '')}:${e(url)}`);
  }
  return out;
}

// One vCard line as the lines it folds into: 75 octets at most each, a character never split, every line after the
// first starting with a space.
export function foldLine(line) {
  const size = (ch) => { const c = ch.codePointAt(0); return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; };
  const out = [];
  let cur = '', n = 0;
  for (const ch of String(line ?? '')) {
    const s = size(ch);
    if (n + s > 75) { out.push(cur); cur = ' '; n = 1; }
    cur += ch; n += s;
  }
  out.push(cur);
  return out;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// The model's part of the card: the Hours as runs of days with the same spans, and the shown Social Links.
export function extrasOf(model) {
  const hm = (v) => { const x = v % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const spans = siteHours(model).map((l) => daySpans(l)), key = spans.map((s) => JSON.stringify(s)), hours = [];
  for (let i = 0; i < 7;) {
    let j = i;
    while (j + 1 < 7 && key[j + 1] === key[i]) j++;
    const days = i === j ? DAYS[i] : `${DAYS[i]}-${DAYS[j]}`;
    for (const [a, z] of spans[i]) hours.push({ days, open: hm(a), close: hm(z) });
    i = j + 1;
  }
  const profiles = [];
  for (const l of model?.socialLinks || []) {
    const k = !l.hidden && l.url ? socialKind(String(l.url)) : null;
    if (k && k.net !== 'email' && k.net !== 'phone') profiles.push({ url: String(l.url).trim(), net: k.net });
  }
  return { hours, profiles };
}

// For map-place.js's script: the three as text, before vcard.
export const CONTACT_EXTRAS_TEXT = `const hoursNote = ${hoursNote}, profileLines = ${profileLines}, foldLine = ${foldLine};`;
