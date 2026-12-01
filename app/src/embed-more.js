// More of the Embed block's link table (embed-players.js): Calendly, Typeform, Google Forms, Airtable, Figma and Miro
// share links become the service's own embedded frame, by rewriting the address alone. Ours, inferred.
// morePlayer(url) gives { src, kind, height, title } or null; height in px, or null for a 16:9 frame.

const ok = (id) => /^[\w-]+$/.test(id || '');

// Each row: the service's kind, its frame's title, and a rewrite from the parsed address to its embed src (or null).
export const MORE_PLAYERS = [
  { kind: 'calendly', title: 'Calendly scheduler', height: 700, play: (u, host, path) =>
    host === 'calendly.com' && ok(path[0]) && path.every(ok)
      ? `https://calendly.com/${path.join('/')}?embed_type=Inline&hide_gdpr_banner=1` : null },
  { kind: 'typeform', title: 'Typeform form', height: 500, play: (u, host, path) =>
    /(^|\.)typeform\.com$/.test(host) && path[0] === 'to' && ok(path[1])
      ? `https://form.typeform.com/to/${path[1]}?typeform-embed=embed-widget` : null },
  { kind: 'googleform', title: 'Google Form', height: 800, play: (u, host, path) => {
    if (host !== 'docs.google.com' || path[0] !== 'forms' || path[1] !== 'd') return null;
    const id = path[2] === 'e' ? path[3] : path[2];
    if (!ok(id)) return null;
    return `https://docs.google.com/forms/d/${path[2] === 'e' ? 'e/' : ''}${id}/viewform?embedded=true`;
  } },
  { kind: 'airtable', title: 'Airtable view', height: 533, play: (u, host, path) => {
    if (host !== 'airtable.com') return null;
    const p = path[0] === 'embed' ? path.slice(1) : path;
    // A shared view or form: /shrX, or /appX/shrX (with an optional trailing view id).
    const i = p.findIndex((s) => /^shr\w+$/.test(s));
    if (i < 0 || i > 1 || (i === 1 && !/^app\w+$/.test(p[0]))) return null;
    return `https://airtable.com/embed/${p.slice(0, i + 1).join('/')}`;
  } },
  { kind: 'figma', title: 'Figma file', height: null, play: (u, host, path) =>
    host === 'figma.com' && ['file', 'design', 'proto', 'board'].includes(path[0]) && ok(path[1])
      ? `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(u.href)}` : null },
  { kind: 'miro', title: 'Miro board', height: null, play: (u, host, path) =>
    host === 'miro.com' && path[0] === 'app' && (path[1] === 'board' || path[1] === 'live-embed') && /^[\w=-]+$/.test(path[2] || '')
      ? `https://miro.com/app/live-embed/${path[2]}/` : null },
];

export function morePlayer(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, ''), path = u.pathname.split('/').filter(Boolean);
  for (const row of MORE_PLAYERS) {
    const src = row.play(u, host, path);
    if (src) return { src, kind: row.kind, height: row.height, title: row.title };
  }
  return null;
}
