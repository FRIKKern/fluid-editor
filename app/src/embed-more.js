// More of the Embed block's link table (embed-players.js hands it the addresses it does not know): a share
// link from Calendly, Typeform, Google Forms, Airtable, Figma or Miro becomes that service's own embed frame,
// by rewriting the address alone (docs/decisions/0005). Ours, inferred.
// morePlayer(url) gives { src, kind, height, title } or null; height in px, or null for a 16:9 frame;
// title names the service, for the frame's title.

const ok = (id) => /^[\w-]+$/.test(id || '');

// One row per service: kind, frame title, height, and the rewrite (URL, host, path parts) to an embed address or null.
export const MORE_PLAYERS = [
  ['calendly', 'Calendly scheduler', 700, (u, host, path) => host === 'calendly.com' && path.length >= 1 && path.length <= 2 && path.every(ok)
    && `https://calendly.com/${path.join('/')}?embed_type=Inline&hide_gdpr_banner=1`],
  ['typeform', 'Typeform form', 500, (u, host, path) => /(^|\.)typeform\.com$/.test(host) && path[0] === 'to' && ok(path[1])
    && `https://${u.hostname}/to/${path[1]}?typeform-embed=embed-widget`],
  ['googleform', 'Google Form', 800, (u, host, path) => host === 'docs.google.com' && path[0] === 'forms' && path[1] === 'd'
    && path[path.length - 1] === 'viewform' && path.slice(2, -1).every(ok) && path.length >= 4
    && `https://docs.google.com/${path.join('/')}?embedded=true`],
  ['airtable', 'Airtable view', 533, (u, host, path) => host === 'airtable.com' && path.length >= 1 && path.length <= 3 && path.every(ok)
    && path.some((p) => /^shr\w+$/.test(p)) && `https://airtable.com/embed/${path.filter((p) => p !== 'embed').join('/')}`],
  ['figma', 'Figma file', null, (u, host, path) => host === 'figma.com' && ['file', 'design', 'proto'].includes(path[0]) && ok(path[1])
    && `https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(`https://www.figma.com/${path.join('/')}`)}`],
  ['miro', 'Miro board', null, (u, host, path) => host === 'miro.com' && path[0] === 'app' && (path[1] === 'board' || path[1] === 'live-embed')
    && /^[\w=-]+$/.test(path[2] || '') && `https://miro.com/app/live-embed/${path[2]}/`],
];

export function morePlayer(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^www\./, ''), path = u.pathname.split('/').filter(Boolean);
  for (const [kind, title, height, rewrite] of MORE_PLAYERS) {
    const src = rewrite(u, host, path);
    if (src) return { src, kind, height, title };
  }
  return null;
}
