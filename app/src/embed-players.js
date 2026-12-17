// The Embed block's link table: a share link from a known service becomes that service's own embed
// player, by rewriting the address alone. No lookup service (docs/decisions/0005). Ours, inferred.
// embedPlayer(url) gives { src, kind, height } or null: kind 'video' (YouTube, Vimeo: the Custom thumbnail
// works for these alone), else the service's name; height in px, or null for a 16:9 frame.
import { embedVideo } from './render.js';
import { soundcloudPlayer } from './soundcloud-block.js';
import { morePlayer } from './embed-more.js';
import { postPlayer } from './embed-posts.js';
import { playerAt } from './video-start.js';

const ok = (id) => /^[\w-]+$/.test(id || '');
// Regional Maps hosts listed at google.com/supported_domains.
const mapsRegions = new Set((
  'com ad ae com.af com.ag al am co.ao com.ar as at com.au az ba com.bd be bf bg com.bh bi bj com.bn com.bo com.br bs bt co.bw by com.bz ca cd cf cg ch ci co.ck cl cm cn com.co co.cr com.cu cv com.cy cz de dj dk dm com.do dz '
  + 'com.ec ee com.eg es com.et fi com.fj fm fr ga ge gg com.gh com.gi gl gm gr com.gt gy com.hk hn hr ht hu co.id ie co.il im co.in iq is it je com.jm jo co.jp co.ke com.kh ki kg co.kr com.kw kz la com.lb li lk co.ls lt lu lv com.ly '
  + 'co.ma md me mg mk ml com.mm mn com.mt mu mv mw com.mx com.my co.mz com.na com.ng com.ni ne nl no com.np nr nu co.nz com.om com.pa com.pe com.pg com.ph com.pk pl pn com.pr ps pt com.py com.qa ro ru rw com.sa com.sb sc se com.sg '
  + 'sh si sk com.sl sn so sm sr st com.sv td tg co.th com.tj tl tm tn to com.tr tt com.tw co.tz com.ua co.ug co.uk com.uy co.uz com.vc co.ve co.vi com.vn vu ws rs co.za co.zm co.zw cat'
).split(' '));

export function embedPlayer(url) {
  let u;
  try { u = new URL(String(url || '').trim()); } catch { return null; }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password || u.port) return null;
  const host = u.hostname.replace(/^(www\.|m\.)/, ''), path = u.pathname.split('/').filter(Boolean);
  const q = (k) => u.searchParams.get(k);
  // Recognize a direct playlist embed before parsing individual videos.
  const playlist = path[0] === 'playlist' || (path[0] === 'embed' && path[1] === 'videoseries');
  if ((host === 'youtube.com' || host === 'youtube-nocookie.com') && playlist) {
    const list = q('list');
    return ok(list) ? { src: `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`, kind: 'playlist', height: null } : null;
  }
  // A video starts at its link's time (t=, start=), as the published lightbox does (video-start.js).
  const video = playerAt(embedVideo(u.href), u.href);
  if (video) return { src: video, kind: 'video', height: null };
  if (host === 'vimeo.com' && path[0] === 'showcase' && /^\d+$/.test(path[1] || '')) {
    return { src: `https://vimeo.com/showcase/${path[1]}/embed`, kind: 'playlist', height: null };
  }
  // Spotify: a track or episode is the short player, an album, playlist, show or artist the tall one.
  if (host === 'open.spotify.com') {
    const p = path[0] === 'embed' ? path.slice(1) : /^intl-/.test(path[0] || '') ? path.slice(1) : path;
    if (['track', 'episode', 'album', 'playlist', 'show', 'artist'].includes(p[0]) && ok(p[1])) {
      return { src: `https://open.spotify.com/embed/${p[0]}/${p[1]}`, kind: 'spotify', height: ['track', 'episode'].includes(p[0]) ? 152 : 352 };
    }
    return null;
  }
  // SoundCloud: a track, playlist or profile plays in its widget (soundcloud-block.js).
  const sc = host === 'soundcloud.com' && soundcloudPlayer(u.href);
  if (sc) return { ...sc, kind: 'soundcloud' };
  if (host === 'loom.com' && (path[0] === 'share' || path[0] === 'embed') && ok(path[1])) {
    return { src: `https://www.loom.com/embed/${path[1]}`, kind: 'loom', height: null };
  }
  // Google Maps: an embed link stays as it is; a place or search link plays as its query. Its Maps pages sit on
  // google.com/maps, any regional google.<region>/maps (www.google.co.uk/maps) and maps.google.<region>.
  const region = /^maps\.google\.(.+)$/.exec(u.hostname)?.[1], site = /^google\.(.+)$/.exec(host)?.[1];
  if ((mapsRegions.has(site) && path[0] === 'maps') || mapsRegions.has(region)) {
    if (path[0] === 'maps' && path[1] === 'embed') return { src: u.href, kind: 'map', height: null };
    let place = q('q');
    if (path[0] === 'maps' && ['place', 'search'].includes(path[1]) && path[2]) {
      try { place = decodeURIComponent(path[2].replace(/\+/g, ' ')); } catch { return null; }
    }
    if (place) return { src: `https://maps.google.com/maps?q=${encodeURIComponent(place)}&output=embed`, kind: 'map', height: null };
    return null;
  }
  // CodePen: user/pen/id (or full, details) plays in its embed.
  if (host === 'codepen.io' && ['pen', 'full', 'details', 'embed'].includes(path[1]) && ok(path[0]) && ok(path[2])) {
    return { src: `https://codepen.io/${path[0]}/embed/${path[2]}?default-tab=result`, kind: 'codepen', height: 400 };
  }
  // One post on Instagram, TikTok, X or Pinterest (embed-posts.js).
  const post = postPlayer(u);
  if (post) return post;
  // Calendly, Typeform, Google Forms, Airtable, Figma and Miro (embed-more.js).
  return morePlayer(u.href);
}
