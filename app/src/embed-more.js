// More services for the Embed block's link table (embed-players.js): a share link from Calendly, Typeform,
// Google Forms, Airtable, Figma or Miro becomes that service's own embedded frame, by rewriting the address
// alone. Each row names its service in the frame's title, for screen readers. Ours, inferred.
// morePlayer(url) gives { src, kind, height, title } or null; height in px, or null for a 16:9 frame.
const ok = (id) => /^[\w-]+$/.test(id || '');

// Each row: kind, the frame's title, its height, and src(u, host, path) giving the embed address or null.
export const MORE_PLAYERS = [
  // A Calendly booking page (calendly.com/name or calendly.com/name/30min) as its scheduler.
  { kind: 'calendly', title: 'Calendly scheduler', height: 700,
    src: (u, host, path) => host === 'calendly.com' && ok(path[0]) && path.length <= 2 && (path.length < 2 || ok(path[1]))
      ? `https://calendly.com/${path.join('/')}?embed_type=Inline&hide_gdpr_banner=1` : null },
  // A Typeform (form.typeform.com/to/ID, or an account's own typeform.com host).
  { kind: 'typeform', title: 'Typeform form', height: 500,
    src: (u, host, path) => /(^|\.)typeform\.com$/.test(host) && path[0] === 'to' && ok(path[1])
      ? `https://form.typeform.com/to/${path[1]}` : null },
  // A Google Form (docs.google.com/forms/d/e/ID/viewform or forms/d/ID/viewform) with embedded=true.
  { kind: 'googleform', title: 'Google Form', height: 800,
    src: (u, host, path) => {
      if (host !== 'docs.google.com' || path[0] !== 'forms' || path[1] !== 'd') return null;
      const id = path[2] === 'e' ? path.slice(2, 4) : path.slice(2, 3);
      return id.length && id.every(ok) ? `https://docs.google.com/forms/d/${id.join('/')}/viewform?embedded=true` : null;
    } },
  // An Airtable shared view or form (airtable.com/shr…, or airtable.com/app…/shr…) through its embed path.
  { kind: 'airtable', title: 'Airtable view', height: 533,
    src: (u, host, path) => {
      if (host !== 'airtable.com') return null;
      const p = path[0] === 'embed' ? path.slice(1) : path;
      const at = /^app\w+$/.test(p[0] || '') ? 1 : 0;
      return /^shr\w+$/.test(p[at] || '') ? `https://airtable.com/embed/${p.slice(0, at + 1).join('/')}` : null;
    } },
  // A Figma file, design or prototype through Figma's embed address.
  { kind: 'figma', title: 'Figma file', height: null,
    src: (u, host, path) => host === 'figma.com' && ['file', 'design', 'proto'].includes(path[0]) && ok(path[1])
      ? `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(`https://www.figma.com${u.pathname}${u.search}`)}` : null },
  // A Miro board (miro.com/app/board/ID) through its live embed.
  { kind: 'miro', title: 'Miro board', height: null,
    src: (u, host, path) => host === 'miro.com' && path[0] === 'app' && ['board', 'live-embed'].includes(path[1]) && /^[\w=-]+$/.test(path[2] || '')
      ? `https://miro.com/app/live-embed/${path[2]}/?embedMode=view_only_without_ui` : null },
];

export function morePlayer(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, ''), path = u.pathname.split('/').filter(Boolean);
  for (const row of MORE_PLAYERS) {
    const src = row.src(u, host, path);
    if (src) return { src, kind: row.kind, height: row.height, title: row.title };
  }
  return null;
}
