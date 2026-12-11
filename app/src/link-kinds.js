import { safeUrl } from './markdown.js';
import { copySummary } from './link-copy.js';
import { eventSummary } from './calendar-link.js';

export { copyHref } from './link-copy.js';

// What a link is, read from its href (parity/findings/LINKMENU.json). URL, Email, Phone and Copy text (link-copy.js) share
// one href on the block; the form in the link editor is rebuilt from it on reopening.
export function linkKind(href) {
  const v = href || '';
  if (/^mailto:/i.test(v)) return 'email';
  if (/^(tel|sms):/i.test(v)) return 'phone';
  if (/^copy:/i.test(v)) return 'copy';
  if (/^event:/i.test(v)) return 'event'; // Add to calendar (calendar-link.js)
  return 'url';
}

// A typed domain gets https:// (LINKMENU.json, one read: example.com/x). A path or a lone word stays;
// a scheme safeUrl refuses, such as javascript: or data:, is no link at all. A host may hold any letters
// (bücher.de) and a port (example.com:8080); a lone word with a port (localhost:3000) is a host too,
// unless the word is a scheme we keep, as tel:12345 is.
const HOST = /^(?:[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+(?::\d{1,5})?|(?!(?:https?|mailto|tel|sms):)[\p{L}\p{N}-]+:\d{1,5})(?:[/?#].*)?$/iu;
// An email address gets mailto: (ours: the oracle's URL field was read on a domain and a path only). Without it,
// hello@bakery.no would be a link to a page of that name, which no site has.
const EMAIL = /^[^\s@/:?#]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+$/u;
export const linkValue = (v) => { const t = String(v).trim(); return EMAIL.test(t) ? `mailto:${t}` : HOST.test(t) ? `https://${t}` : safeUrl(t) ? t : ''; };

// A lone word (or words): typed text that is no address at all, with no dot, slash, colon, @, # or ?. The page list
// offers the page it names before Enter would write it as it is (ours, not read on the oracle).
export const loneWord = (v) => /^[\p{L}\p{N}][\p{L}\p{N} _'’-]*$/u.test(String(v).trim());

// Where a link goes, said plainly for the field when no page matches what is typed. pages: the site's page hrefs and
// this page's #anchors, as the list offers them.
export function linkSays(typed, pages = []) {
  const t = String(typed).trim(), v = linkValue(t);
  if (!t) return '';
  const none = `No page matches “${t}”`;
  if (!v) return `${none}, and a link cannot go to “${t}”: Enter takes the link away`;
  const kind = linkKind(v);
  if (kind === 'email') return `${none}. Enter makes an email link to ${parseMail(v).to}`;
  if (kind === 'phone') return `${none}. Enter makes a link that ${/^sms:/i.test(v) ? 'texts' : 'calls'} ${parsePhone(v).number}`;
  if (kind !== 'url' || /^[a-z][a-z0-9+.-]*:/i.test(v)) return `${none}. Enter links to ${v}`;
  if (pages.includes(v.split(/[?]/, 1)[0])) return `${none}. Enter links to ${v}`;
  if (v.startsWith('#')) return `${none}. Nothing on this page is called ${v}: the link would lead nowhere`;
  if (v.startsWith('/')) return `${none}. This site has no page ${v}: the link would lead nowhere`;
  return `${none}. As typed, the link leads nowhere: pick a page, or write the whole address with https://`;
}

const decode = (v) => { try { return decodeURIComponent(v); } catch { return v; } };

// Field names are case-blind (Subject, CC); only the five own fields count, and a to= field adds to the address.
export function parseMail(href) {
  const [to, query = ''] = (href || '').replace(/^mailto:/i, '').split(/\?(.*)/s);
  const out = { to: decode(to), cc: '', bcc: '', subject: '', body: '' };
  for (const pair of query.split('&')) {
    const at = pair.indexOf('=');
    const key = at > 0 ? pair.slice(0, at).toLowerCase() : '';
    if (!Object.hasOwn(out, key)) continue;
    const value = decode(pair.slice(at + 1));
    if (key !== 'to') out[key] = value;
    else if (value) out.to = out.to ? `${out.to},${value}` : value;
  }
  return out;
}

// The oracle writes mailto:to? with cc, bcc, subject and body in that order, and keeps the ? alone.
export function mailHref({ to = '', cc = '', bcc = '', subject = '', body = '' }) {
  const query = [['cc', cc], ['bcc', bcc], ['subject', subject], ['body', body]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`);
  return to || query.length ? `mailto:${to}?${query.join('&')}` : '';
}

// The field keeps digits and a leading plus: +47 123 45 678 is +4712345678, 12a3 b-4(5) is 12345.
export const phoneDigits = (v) => (String(v).trim().startsWith('+') ? '+' : '') + String(v).replace(/\D/g, '');
export const phoneHref = (number, mode) => (number ? `${mode === 'text' ? 'sms' : 'tel'}:${number}` : '');
export const parsePhone = (href) => ({ number: (href || '').replace(/^(tel|sms):/i, ''), mode: /^sms:/i.test(href || '') ? 'text' : 'call' });

// The panel's link row: a page as name and path, an email as To, +n and Email, a phone as number and Call or Text, a copy as Copy: text, an event as Opening night · 12 Mar 19:00.
export function linkSummary(href, groups = []) {
  const kind = linkKind(href);
  if (kind === 'copy') return copySummary(href);
  if (kind === 'event') return eventSummary(href);
  if (kind === 'email') {
    const m = parseMail(href);
    const more = [m.cc, m.bcc].flatMap((v) => v.split(',')).filter((v) => v.trim()).length;
    return { icon: 'email', title: `${m.to}${more ? `, +${more}` : ''}`, sub: 'Email' };
  }
  if (kind === 'phone') { const p = parsePhone(href); return { icon: 'phone', title: p.number, sub: p.mode === 'text' ? 'Text' : 'Call' }; }
  const page = groups.flatMap((g) => g.pages).find((p) => p.href === href);
  return page ? { icon: 'page', title: page.label, sub: page.note ?? page.href } : { icon: 'url', title: href, sub: '' };
}
