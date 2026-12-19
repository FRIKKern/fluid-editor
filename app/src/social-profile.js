// A Social Links row whose address is one post, a search page or a share link rather than a profile (ours). The panel
// shows a quiet note under the Profile Link box, and offers the profile when the address names it. Nothing is refused.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const PROFILE_WORDS = { post: 'This looks like a post, not a profile', search: 'This looks like a search, not a profile', share: 'This looks like a share link, not a profile' };

// One row per network: [hosts, [path pattern, kind, how many leading path parts are the profile (0: none)]].
const RULES = [
  [['x.com', 'twitter.com'], [[/^\/[^/]+\/status\/\d+/, 'post', 1], [/^\/(search|hashtag|explore)(\/|$)/, 'search'], [/^\/(intent|share)(\/|$)/, 'share']]],
  [['instagram.com'], [[/^\/(p|reels?|tv)\//, 'post'], [/^\/[^/]+\/(p|reels?)\//, 'post', 1], [/^\/explore(\/|$)/, 'search']]],
  [['youtube.com'], [[/^\/(watch|shorts\/|live\/|embed\/)/, 'post'], [/^\/results(\/|$)/, 'search']]],
  [['youtu.be'], [[/^\/[^/]+/, 'post']]],
  [['facebook.com'], [[/^\/(sharer|share\.php|dialog\/share|share\/)/, 'share'], [/^\/[^/]+\/(posts|videos|photos)\//, 'post', 1], [/^\/(permalink\.php|story\.php|photo|watch|reel\/)/, 'post'], [/^\/search(\/|$)/, 'search']]],
  [['linkedin.com'], [[/^\/(feed\/update|posts|pulse)\//, 'post'], [/^\/(sharearticle|sharing)(\/|$)/i, 'share'], [/^\/search(\/|$)/, 'search']]],
  [['tiktok.com'], [[/^\/@[^/]+\/(video|photo)\//, 'post', 1], [/^\/(search|tag)(\/|$)/, 'search']]],
  [['pinterest.com'], [[/^\/pin\//, 'post'], [/^\/search(\/|$)/, 'search']]],
  [['threads.net', 'threads.com'], [[/^\/@[^/]+\/post\//, 'post', 1], [/^\/search(\/|$)/, 'search']]],
  [['bsky.app'], [[/^\/profile\/[^/]+\/post\//, 'post', 2], [/^\/search(\/|$)/, 'search'], [/^\/intent\//, 'share']]],
  [['vimeo.com'], [[/^\/\d+(\/|$)/, 'post']]],
];

// null for a profile, an email, a phone link or a site we do not know; else { kind: 'post' | 'search' | 'share', profile }.
// An address typed without https:// is read as if it had it.
export function profileProblem(url) {
  const s = String(url ?? '').trim();
  if (!s || (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s))) return null;
  let u;
  try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, ''), path = u.pathname;
  const row = RULES.find(([hosts]) => hosts.some((h) => host === h || host.endsWith(`.${h}`)));
  // Mastodon is any server: /@name/123 is one post.
  const rules = row ? row[1] : [[/^\/@[^/]+\/\d+/, 'post', 1]];
  const hit = rules.find(([re]) => re.test(path));
  if (!hit) return null;
  const [, kind, keep = 0] = hit;
  const profile = keep ? `${u.protocol}//${u.host}/${path.split('/').slice(1, keep + 1).join('/')}` : null;
  return { kind, profile };
}

// A list pasted into the one-line Add box: each run of spaces that holds a line break becomes ", " for Enter to split on, and
// the ends are trimmed. It reads as text.trim().split(/\s*[\r\n]+\s*/).join(', ') did, but each run is read once: V8 retried
// that split at every space of a long run with no line break in it, so time grew with the square of the run.
export const pastedLinks = (text) => String(text).trim().replace(/\s+/g, (run) => (/[\r\n]/.test(run) ? ', ' : run));

// The address as the offer names it: no scheme and no www.
const shortUrl = (url) => url.replace(/^https?:\/\//i, '').replace(/^www\./i, '');

// The note under the Profile Link box of row n; an empty holder when the address is fine, so typing can fill it.
export function noteHtml(problem, n) {
  if (!problem) return '<div class="bp-soc-note" data-soc-note></div>';
  const use = problem.profile ? `<button type="button" class="bp-soc-use" data-soc-use="${n}" data-v="${esc(problem.profile)}">Use ${esc(shortUrl(problem.profile))}</button>` : '';
  return `<div class="bp-soc-note" data-soc-note role="status"><span>${PROFILE_WORDS[problem.kind]}</span>${use}</div>`;
}

// The list row's small warning mark, titled with the same words.
export function markHtml(problem) {
  if (!problem) return '';
  const w = PROFILE_WORDS[problem.kind];
  return `<span class="bp-soc-warn" role="img" aria-label="${w}" title="${w}"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 1.5l7 13H1z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 6.2v4M8 11.8v.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></span>`;
}
