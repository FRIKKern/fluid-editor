// Social links: which network an address belongs to, its glyph and its name. Ours: not read on the oracle.
// Glyphs are our own drawings on a 24 grid, filled even-odd.
import { safeUrl } from './markdown.js';
import { linkValue } from './link-kinds.js';

export const GLYPHS = {
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.5-3.2a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z',
  facebook: 'M14 8V6.2c0-.8.4-1.2 1.2-1.2H17V2h-2.8C11.5 2 10 3.6 10 6v2H7.5v3H10v11h4V11h2.7l.5-3H14z',
  twitter: 'M22 5.6c-.7.3-1.5.5-2.3.6.8-.5 1.5-1.3 1.8-2.2-.8.5-1.7.8-2.6 1A4 4 0 0 0 12 8.7c0 .3 0 .6.1.9A11.4 11.4 0 0 1 3.8 5.4a4 4 0 0 0 1.2 5.4c-.6 0-1.3-.2-1.8-.5v.1c0 1.9 1.4 3.5 3.2 3.9-.6.2-1.2.2-1.8.1.5 1.6 2 2.7 3.8 2.8A8 8 0 0 1 2 19.3 11.3 11.3 0 0 0 8.2 21c7.4 0 11.5-6.2 11.5-11.5v-.5c.8-.6 1.5-1.3 2-2z',
  youtube: 'M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z',
  facebookRound: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1.6 6.6V7.4c0-.5.3-.8.8-.8H16V4.4h-2.2C11.9 4.4 10.8 5.6 10.8 7.4v1.2H9v2.4h1.8V20h2.8v-9H16l.4-2.4h-2.8z',
  linkedin: 'M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm1.5 7.5V19h3V9.5h-3zM7 4.8a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zm3.5 4.7V19h3v-5c0-1.4.7-2.2 1.8-2.2s1.7.8 1.7 2.2v5h3v-5.6c0-2.8-1.5-4.1-3.6-4.1-1.3 0-2.3.6-2.9 1.4V9.5h-3z',
  x: 'M3 3h5.2l4.4 6.1L17.8 3h2.6l-6.6 7.7L21.2 21H16l-4.8-6.6L5.6 21H3l7-8.2L3 3zm3.6 1.6l10.3 14.8h1.6L8.3 4.6H6.6z',
  tiktok: 'M13 2h3.2c.3 2.4 1.9 4 4.3 4.2v3.2c-1.6 0-3-.5-4.3-1.3V15a6.5 6.5 0 1 1-6.5-6.5c.3 0 .6 0 .9.1v3.3a3.3 3.3 0 1 0 2.4 3.1V2z',
  pinterest: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm.4 4C8.6 6 7 8.6 7 10.7c0 1.3.5 2.4 1.5 2.8.2.1.3 0 .4-.2l.2-.7c0-.2 0-.3-.1-.5-.3-.4-.5-.9-.5-1.6 0-2.1 1.6-3.9 4.1-3.9 2.2 0 3.5 1.4 3.5 3.2 0 2.4-1.1 4.4-2.6 4.4-.9 0-1.5-.7-1.3-1.6.2-1.1.7-2.2.7-3 0-.7-.4-1.2-1.1-1.2-.9 0-1.6.9-1.6 2.2 0 .8.3 1.3.3 1.3l-1.1 4.6c-.3 1.4 0 3 0 3.2h.4c.2-.2 1.1-1.3 1.4-2.6l.5-2.1c.3.6 1.1 1 2 1 2.6 0 4.4-2.4 4.4-5.6C17.2 8.3 15.2 6 12.4 6z',
  github: 'M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z',
  threads: 'M12 2a10 10 0 1 0 5.6 18.3l-1.2-1.7A8 8 0 1 1 20 12v.8c0 1.2-.7 2-1.7 2s-1.6-.8-1.6-2V7.5h-2v.9A4.6 4.6 0 1 0 15 15.4c.6 1 1.8 1.6 3.3 1.6 2.3 0 3.7-1.8 3.7-4.2V12A10 10 0 0 0 12 2zm0 7.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z',
  bluesky: 'M12 10.8C10.6 8 7.4 4 4.8 3.2 3 2.6 2 3.2 2 5c0 1 .4 4.4.8 5.4.6 1.8 2.6 2.4 4.6 2-3.2.6-3.8 2.6-1.8 4.6 2.8 2.8 5 .6 6.4-2.4 1.4 3 3.6 5.2 6.4 2.4 2-2 1.4-4-1.8-4.6 2 .4 4-.2 4.6-2 .4-1 .8-4.4.8-5.4 0-1.8-1-2.4-2.8-1.8C16.6 4 13.4 8 12 10.8z',
  mastodon: 'M12 2.5c-3 0-5.8.4-7 1.6C3.6 5.4 3.5 7.6 3.5 10c0 4.6.4 8 4 9.2 2.4.8 5 .9 7.6.3v-1.8c-1.8.4-4.4.5-5.6-.3-.6-.4-.9-1-1-1.8 3 .7 6.4.7 8.6.1 3-.8 3.4-2.6 3.4-5.7V10c0-2.4-.1-4.6-1.5-5.9-1.2-1.2-4-1.6-7-1.6zM7.6 7.8v6h2.2V9.5c0-.8.5-1.3 1.2-1.3s1.1.5 1.1 1.3v2.4h1.8V9.5c0-.8.4-1.3 1.1-1.3s1.2.5 1.2 1.3v4.3h2.2v-6c0-1.6-1-2.6-2.6-2.6-1 0-1.6.4-2 1.1-.4-.7-1-1.1-2-1.1-1.6 0-2.6 1-2.6 2.6z',
  spotify: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM6.3 8.6a.9.9 0 0 0 .5 1.7c3.4-1 7.6-.7 10.4 1a.9.9 0 1 0 .9-1.5C15 7.8 10.2 7.4 6.3 8.6zm.6 3.6a.75.75 0 0 0 .4 1.4c2.8-.8 6-.5 8.4.9a.75.75 0 1 0 .8-1.3c-2.8-1.6-6.4-2-9.6-1zm.5 3.3a.6.6 0 0 0 .3 1.2c2.2-.5 4.6-.3 6.4.8a.6.6 0 1 0 .6-1c-2-1.3-4.8-1.6-7.3-1z',
  soundcloud: 'M10 8.5V17h8a3.5 3.5 0 0 0 .6-7A5 5 0 0 0 10 8.5zM8 9.5h1V17H8zm-2 1h1V17H6zM4 12h1v5H4zm-2 1.5h1v3H2z',
  vimeo: 'M22 7.2c-.1 2-1.5 4.6-4.2 8-2.8 3.6-5.1 5.4-7 5.4-1.2 0-2.2-1.1-3-3.3L6.2 11.4C5.6 9.2 5 8.1 4.3 8.1c-.1 0-.7.3-1.6 1L2 8.1l3-2.6c1.3-1.2 2.3-1.8 3-1.8 1.6-.2 2.6.9 3 3.3.4 2.6.7 4.2.8 4.8.5 2.1 1 3.2 1.6 3.2.4 0 1.1-.7 2-2.1.9-1.4 1.4-2.5 1.5-3.2.1-1.2-.4-1.8-1.5-1.8-.5 0-1 .1-1.6.3 1-3.4 3.1-5 6.1-4.9 2.2.1 3.3 1.5 3.1 4.2z',
  email: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2.4V17h16V7.4l-8 5.6-8-5.6zM5.6 7l6.4 4.5L18.4 7H5.6z',
  phone: 'M7 2.5l3 .5 1.5 4.5-2 1.6c1 2.3 2.9 4.2 5.2 5.2l1.6-2 4.5 1.5.5 3c0 1.2-1 2.2-2.2 2.2C10.6 19 5 13.4 4.8 4.7c0-1.2 1-2.2 2.2-2.2z',
  url: 'M8 7h3v2H8a3 3 0 0 0 0 6h3v2H8A5 5 0 0 1 8 7zm5 0h3a5 5 0 0 1 0 10h-3v-2h3a3 3 0 0 0 0-6h-3V7zM8 11h8v2H8z',
};

// One row per network: its hosts (a subdomain counts, so open.spotify.com is Spotify) and its name.
export const NETWORKS = [
  ['instagram', 'Instagram', ['instagram.com']],
  ['facebook', 'Facebook', ['facebook.com']],
  ['twitter', 'Twitter', ['twitter.com']],
  ['x', 'X', ['x.com']],
  ['youtube', 'YouTube', ['youtube.com', 'youtu.be']],
  ['linkedin', 'LinkedIn', ['linkedin.com']],
  ['tiktok', 'TikTok', ['tiktok.com']],
  ['pinterest', 'Pinterest', ['pinterest.com', 'pin.it']],
  ['github', 'GitHub', ['github.com']],
  ['threads', 'Threads', ['threads.net', 'threads.com']],
  ['bluesky', 'Bluesky', ['bsky.app']],
  ['spotify', 'Spotify', ['spotify.com']],
  ['soundcloud', 'SoundCloud', ['soundcloud.com']],
  ['vimeo', 'Vimeo', ['vimeo.com']],
];
// Email and phone links open in place; every other social link opens a new tab.
export const IN_PLACE = new Set(['email', 'phone']);

const undo = (s) => { try { return decodeURIComponent(s); } catch { return s; } };

// What the list shows for a link: a site we know gets its icon and only the path as its name; a mailto:
// or tel: link its address; any other site is named by its host. Mastodon is any server's /@name.
// A scheme safeUrl refuses, such as javascript: or data:, is no link (URL not found).
export function socialKind(url) {
  if (!safeUrl(url)) return null;
  let u = null;
  try { u = new URL(url); } catch { return null; }
  const at = (p) => undo(String(url).trim().slice(p.length).split('?')[0]).trim();
  if (u.protocol === 'mailto:') { const a = at('mailto:'); return { net: 'email', aria: `Email ${a}`, name: a }; }
  if (u.protocol === 'tel:') { const a = at('tel:'); return { net: 'phone', aria: `Phone ${a}`, name: a }; }
  const web = /^https?:$/.test(u.protocol), host = u.hostname.replace(/^www\./, '');
  const row = web ? NETWORKS.find(([, , hosts]) => hosts.some((h) => host === h || host.endsWith(`.${h}`))) : null;
  if (row) return { net: row[0], aria: row[1], name: u.pathname };
  if (web && /^\/@[^/]+/.test(u.pathname)) return { net: 'mastodon', aria: 'Mastodon', name: u.pathname };
  return { net: 'url', aria: host || 'URL', name: url };
}

// An address pasted from a sentence or a list brings its marks: instagram.com/ada. or (instagram.com/ada) or
// <https://x.com/ada>. They are not part of it, as a mail program's link finder reads them: opening marks before it,
// and closing ones after it. A closing bracket the address opened stays (example.com/a_(b)). Ours, not read on the
// oracle. splitSocialLinks reads pasted text through it; one address typed in the Profile Link box is kept as typed
// (en.wikipedia.org/wiki/Wham! keeps its !). One pass: the brackets are counted once, not again per mark.
const OPENS = /^[(\[<"'\u201c\u2018]+/u, CLOSES = /[.,;:!?"'\u201d\u2019]/u, PAIRS = { ')': '(', ']': '[', '>': '<' };
export function trimAddress(text) {
  const t = String(text ?? '').trim().replace(OPENS, '');
  const open = {}, shut = {};
  for (const c of t) { if (c in PAIRS) shut[c] = (shut[c] || 0) + 1; else if ('([<'.includes(c)) open[c] = (open[c] || 0) + 1; }
  let end = t.length;
  for (; end > 0; end--) {
    const c = t[end - 1];
    if (PAIRS[c] && (open[PAIRS[c]] || 0) < shut[c]) shut[c]--;
    else if (!CLOSES.test(c)) break;
  }
  return t.slice(0, end);
}

// What Add Social Link and the Profile Link box keep for a typed address, or null (URL not found). An address
// socialKind knows stays as typed. A bare domain gets https:// and an email address mailto:, as the text link editor
// gives them (linkValue): the oracle's own Profile Link reads instagram.com/squarespace (T11.json social.detail), and
// profileProblem reads an address typed without https:// as if it had it. A lone word such as hello is still no link.
export function socialUrl(text) {
  const t = String(text ?? '').trim();
  if (!t) return null;
  // A scheme safeUrl refuses is no link, though linkValue reads javascript:1 or data:1 as a host with a port. Only a host
  // with a dot keeps its port here (example.com:8080): a social link is no lone word such as localhost:3000.
  if (!safeUrl(t) && !/^[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+:\d{1,5}(?:[/?#]|$)/u.test(t)) return null;
  if (socialKind(t)) return t;
  const v = linkValue(t);
  return v && socialKind(v) ? v : null;
}

// The Social Links block's own list and icons name a link as the oracle does (T11.json social.typed): a site it does not
// know, and a mailto: link, by the whole address with the icon named URL. A mailto: keeps its envelope and opens in place;
// the Information Bar and the Map card keep socialKind's Email naming.
export function socialLinkLabel(url) {
  const k = socialKind(url);
  if (!k || (k.net !== 'url' && k.net !== 'email')) return k;
  return { ...k, aria: 'URL', name: String(url).trim() };
}
