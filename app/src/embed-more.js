// More of the Embed block's link table (embed-players.js): share links from six booking, form and board
// services become that service's own embedded frame, by rewriting the address alone. Ours, inferred.
// morePlayer(url) gives { src, kind, height, title } or null; height in px, or null for a 16:9 frame.
// The title names the service for screen readers. No imports, so no module loop with render.js.

const ok = (id) => /^[\w-]+$/.test(id || '');

// One row per service: match(u, host, path) gives the embed address, or null.
export const MORE_PLAYERS = [
  { kind: 'calendly', title: 'Calendly scheduling page', height: 700,
    match: (u, host, path) => (host === 'calendly.com' && path.length && path.length <= 2 && path.every(ok)
      ? `https://calendly.com/${path.join('/')}?embed_type=Inline&hide_gdpr_banner=1` : null) },
  { kind: 'typeform', title: 'Typeform form', height: 500,
    match: (u, host, path) => (/(^|\.)typeform\.com$/.test(host) && path[0] === 'to' && ok(path[1])
      ? `https://form.typeform.com/to/${path[1]}` : null) },
  { kind: 'googleform', title: 'Google Form', height: 800,
    match: (u, host, path) => {
      if (host !== 'docs.google.com' || path[0] !== 'forms' || path[1] !== 'd') return null;
      const id = path[2] === 'e' ? path.slice(2, 4) : path.slice(2, 3);
      return id.length && id.every(ok) && path[2 + id.length] === 'viewform' ? `https://docs.google.com/forms/d/${id.join('/')}/viewform?embedded=true` : null;
    } },
  { kind: 'airtable', title: 'Airtable view', height: 533,
    match: (u, host, path) => {
      if (host !== 'airtable.com') return null;
      const p = path[0] === 'embed' ? path.slice(1) : path;
      const at = p.findIndex((s) => /^shr\w+$/.test(s));
      return at >= 0 && at <= 1 && (at === 0 || /^app\w+$/.test(p[0])) ? `https://airtable.com/embed/${p.slice(0, at + 1).join('/')}` : null;
    } },
  { kind: 'figma', title: 'Figma file', height: null,
    match: (u, host, path) => (host === 'figma.com' && ['file', 'design', 'proto'].includes(path[0]) && ok(path[1])
      ? `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(u.href)}` : null) },
  { kind: 'miro', title: 'Miro board', height: null,
    match: (u, host, path) => (host === 'miro.com' && path[0] === 'app' && ['board', 'live-embed'].includes(path[1]) && /^[\w-]+=*$/.test(path[2] || '')
      ? `https://miro.com/app/live-embed/${path[2]}/` : null) },
];

export function morePlayer(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password || u.port) return null;
  const host = u.hostname.replace(/^www\./, ''), path = u.pathname.split('/').filter(Boolean);
  for (const p of MORE_PLAYERS) {
    const src = p.match(u, host, path);
    if (src) return { src, kind: p.kind, height: p.height, title: p.title };
  }
  return null;
}
