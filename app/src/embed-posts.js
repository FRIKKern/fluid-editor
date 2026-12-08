// More of the Embed block's link table (embed-players.js): a link to one public post on Instagram, TikTok, X (Twitter)
// or Pinterest becomes that service's own post player, by rewriting the address alone. Ours, as site builders' embed
// blocks take post links. A profile, a search or any other page is no post: null, so the block asks for a valid URL.
// postPlayer(u) takes a URL and gives { src, kind, height, title } or null; postName(src) names a player's address.
// No imports, so no module loop with render.js.

const id = (s) => (/^[\w-]+$/.test(s || '') ? s : null);
const num = (s) => (/^\d+$/.test(s || '') ? s : null);
const pinterest = /^(?:assets\.pinterest\.com|pinterest\.(?:com|co\.uk|com\.(?:au|br|mx)|at|ca|ch|cl|de|dk|es|fr|ie|it|jp|nz|ph|pt|ru|se))$/;
const postHost = (u) => {
  if (!u || (u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password || u.port) return '';
  return u.hostname.replace(/^(www\.|m\.|mobile\.|[a-z]{2}\.)/, '');
};

// One row per service: match(host, path) gives the embed address, or null; find matches the service's hosts.
export const POSTS = [
  { kind: 'instagram', title: 'Instagram post', height: 540, find: /^instagram\.com$/,
    match: (host, path) => (host === 'instagram.com' && ['p', 'reel', 'tv'].includes(path[0]) && id(path[1]) && (path.length === 2 || (path.length === 3 && path[2] === 'embed'))
      ? `https://www.instagram.com/${path[0] === 'tv' ? 'p' : path[0]}/${path[1]}/embed` : null) },
  { kind: 'tiktok', title: 'TikTok video', height: 740, find: /^tiktok\.com$/,
    match: (host, path) => (host === 'tiktok.com' && /^@[\w.-]+$/.test(path[0] || '') && path[1] === 'video' && num(path[2])
      ? `https://www.tiktok.com/embed/v2/${path[2]}` : null) },
  { kind: 'x', title: 'X post', height: 560, find: /^(?:platform\.twitter|twitter|x)\.com$/,
    match: (host, path) => ((host === 'x.com' || host === 'twitter.com') && id(path[0]) && ['status', 'statuses'].includes(path[1]) && num(path[2])
      ? `https://platform.twitter.com/embed/Tweet.html?id=${path[2]}` : null) },
  { kind: 'pinterest', title: 'Pinterest pin', height: 500, find: pinterest,
    match: (host, path) => (host !== 'assets.pinterest.com' && pinterest.test(host) && path[0] === 'pin' && num(path[1]) && path.length <= 3
      ? `https://assets.pinterest.com/ext/embed.html?id=${path[1]}` : null) },
];

export function postPlayer(u) {
  const host = postHost(u);
  if (!host) return null;
  const path = u.pathname.split('/').filter(Boolean);
  for (const p of POSTS) {
    const src = p.match(host, path);
    if (src) return { src, kind: p.kind, height: p.height, title: p.title };
  }
  return null;
}

// The name of a post player's address ('Instagram post'), or null for any other.
export function postName(src) {
  let u;
  try { u = new URL(src); } catch { return null; }
  const host = postHost(u);
  return POSTS.find((p) => p.find.test(host))?.title ?? null;
}
