// More of the Embed block's link table (embed-players.js hands it the addresses its own table does not know):
// a share link from Calendly, Typeform, Google Forms, Airtable, Figma or Miro becomes that service's own
// embedded frame, by rewriting the address alone. Ours, inferred from each service's published embed form.
// morePlayer(u) takes a parsed URL and gives { src, kind, height, title } or null; height in px, or null for 16:9.
// The title names the service, so a screen reader names the frame.

const ok = (id) => /^[\w-]+$/.test(id || '');

export const MORE_PLAYERS = [
  // A booking page (calendly.com/name or calendly.com/name/30min) as its inline scheduler.
  {
    kind: 'calendly', title: 'Calendly scheduler', height: 700,
    match: (host, path) => host === 'calendly.com' && path.length >= 1 && path.length <= 2 && path.every(ok),
    src: (u, path) => `https://calendly.com/${path.join('/')}?embed_type=Inline`,
  },
  // A form (form.typeform.com/to/ID, or a workspace's own name.typeform.com/to/ID).
  {
    kind: 'typeform', title: 'Typeform form', height: 500,
    match: (host, path) => /(^|\.)typeform\.com$/.test(host) && path[0] === 'to' && ok(path[1]),
    src: (u, path) => `https://${u.hostname}/to/${path[1]}?typeform-embed=embed-widget`,
  },
  // A Google Form's viewform link, with embedded=true.
  {
    kind: 'googleform', title: 'Google Form', height: 800,
    match: (host, path) => host === 'docs.google.com' && path[0] === 'forms' && path[1] === 'd' && path[path.length - 1] === 'viewform' && path.slice(2, -1).length && path.slice(2, -1).every(ok),
    src: (u, path) => `https://docs.google.com/${path.join('/')}?embedded=true`,
  },
  // An Airtable shared view or form (airtable.com/shr..., or airtable.com/app.../shr...) through its embed path.
  {
    kind: 'airtable', title: 'Airtable view', height: 533,
    match: (host, path) => {
      const p = path[0] === 'embed' ? path.slice(1) : path;
      return host === 'airtable.com' && p.length >= 1 && p.length <= 3 && p.every(ok) && p.some((s) => /^shr/.test(s));
    },
    src: (u, path) => `https://airtable.com/embed/${(path[0] === 'embed' ? path.slice(1) : path).join('/')}`,
  },
  // A Figma file, design or prototype through Figma's embed address.
  {
    kind: 'figma', title: 'Figma file', height: null,
    match: (host, path) => host === 'figma.com' && ['file', 'design', 'proto'].includes(path[0]) && ok(path[1]),
    src: (u) => `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(u.href)}`,
  },
  // A Miro board through its live embed.
  {
    kind: 'miro', title: 'Miro board', height: null,
    match: (host, path) => host === 'miro.com' && path[0] === 'app' && (path[1] === 'board' || path[1] === 'live-embed') && /^[\w=-]+$/.test(path[2] || ''),
    src: (u, path) => `https://miro.com/app/live-embed/${path[2]}/`,
  },
];

export function morePlayer(u) {
  if (!u || (u.protocol !== 'https:' && u.protocol !== 'http:')) return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, ''), path = u.pathname.split('/').filter(Boolean);
  const row = MORE_PLAYERS.find((r) => r.match(host, path));
  return row ? { src: row.src(u, path), kind: row.kind, height: row.height, title: row.title } : null;
}
