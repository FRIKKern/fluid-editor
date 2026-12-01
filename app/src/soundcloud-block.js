// The SoundCloud block's address: a soundcloud.com track, playlist (set) or profile becomes SoundCloud's own widget, by
// rewriting the address alone. No lookup service (docs/decisions/0005), so a short on.soundcloud.com link is refused.
// Ours, inferred: a track plays in the 166 high widget, a playlist or profile in the 450 high one.
// The Embed block's link table (embed-players.js) takes its SoundCloud players from here.
const ok = (id) => /^[\w-]+$/.test(id || '');

// soundcloudPlayer(url) gives { src, height } or null.
export function soundcloudPlayer(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, ''), path = u.pathname.split('/').filter(Boolean);
  if (host !== 'soundcloud.com' || !path.length || path.length > 3 || !path.every(ok)) return null;
  const set = path.length === 3 && path[1] === 'sets', track = path.length === 2 && path[1] !== 'sets';
  if (path.length === 3 && !set) return null;
  if (path.length === 2 && !track) return null;
  const page = `https://soundcloud.com/${path.join('/')}`;
  return { src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(page)}`, height: track ? 166 : 450 };
}

// The block's player, or null when its address is not SoundCloud's. lazy: below the published page's first section.
export function soundcloudHtml(url, lazy = false) {
  const p = soundcloudPlayer(url);
  if (!p) return null;
  return `<iframe class="fe-soundcloud" src="${p.src}" title="SoundCloud player" width="100%" height="${p.height}"${lazy ? ' loading="lazy"' : ''} allow="autoplay"></iframe>`;
}
