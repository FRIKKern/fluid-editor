// Export Site's video sitemap (ours, not read on the oracle): each page's <url> in sitemap.xml also lists the videos the
// page shows, as <video:video>, telling search engines what its structured data says (video-schema.js). One entry per
// Video block with a file or a YouTube or Vimeo link, and per Embed block playing one, in a shown section: its title
// (the block's Title, else the page title), description (the block's, else the page's, else the title), thumbnail (the
// Custom thumbnail as a site address, else YouTube's still), its file or player address, and its length in seconds when
// known. The sitemap requires a thumbnail, so a video with none is left out; Export Site keeps a data: picture inside
// the page (no file of its own), so such a thumbnail is none, as for pictures (sitemap-images.js).
import { videoBlocks, videoItem } from './video-schema.js';
import { xmlText } from './sitemap-xml.js';
import { pageDescription } from './render.js';

export const VIDEO_NS = 'http://www.google.com/schemas/sitemap-video/1.1';
const text = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const records = (list) => Array.isArray(list) ? list.filter((entry) => entry && typeof entry === 'object') : [];

// A file or picture as a full address under the site; a data: one, or one that is no address, is null. at resolves a
// relative address against the site address (siteAt).
function siteUrl(at, src) {
  const s = typeof src === 'string' ? src.trim() : '';
  if (!s || /^data:/i.test(s)) return null;
  try {
    const u = /^[a-z][a-z\d+.-]*:/i.test(s) ? new URL(s) : at(s);
    return u && (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
  } catch { return null; }
}

// A function giving new URL(s, base) for each address s of a page, null where that is no http or https address (it may
// also throw then). new URL(s, base) reads all of base again at each s, so a long site address and many videos took
// quadratic time. base is read once here, and each s is read against the least of it the URL parser can use for an s of
// its kind, which the address it gives holds anyway: the parser drops leading C0 controls and spaces and every tab and
// line break, then reads a scheme, and an s with none (or http: under http) goes by its first character.
// '/' or '\' (or '//' after the scheme): the scheme, user and host, as the address keeps no more of base.
// '?': base less its query and fragment. '#' or nothing: base less its fragment, which the parser never reads.
// A path: the parser drops base's last segment, then one more for each '..' (also '%2e%2e') segment of s, which has at
// most one per slash of s and one more. So s is read twice against the scheme, user, host and k segments 'x/' then 'y/'
// (k: the most it can drop, at most base's segment count): the segments where the two differ are the ones left, and
// base's own segments, as many fewer as s dropped, take their place.
const SCHEME = /^([a-z][a-z\d+.-]*):/i;
function siteAt(base) {
  if (base === undefined) return (s) => new URL(s);
  let u;
  try { u = new URL(base); } catch { return () => null; }
  const B = u.protocol.slice(0, -1);
  // Under another scheme, only an s with a scheme of its own can give an http or https address, and it reads no base.
  if (B !== 'http' && B !== 'https') {
    return (s) => (/^https?$/i.test(SCHEME.exec(s.replace(/^[\x00-\x20]+/, '').replace(/[\t\n\r]/g, ''))?.[1] ?? '') ? new URL(s) : null);
  }
  const host = new URL('/', u).href.slice(0, -1);
  const less = (search) => { const c = new URL(u.href); if (search) c.search = ''; c.hash = ''; return c.href; };
  const noQuery = less(true), noFragment = less(false);
  const dir = u.pathname.slice(0, u.pathname.lastIndexOf('/') + 1), ends = [];
  for (let i = dir.indexOf('/'); i >= 0; i = dir.indexOf('/', i + 1)) ends.push(i);
  const segments = ends.length - 1;
  return (s) => {
    const t = s.replace(/^[\x00-\x20]+/, '').replace(/[\t\n\r]/g, ''), scheme = SCHEME.exec(t);
    if (scheme && scheme[1].toLowerCase() !== B) return new URL(s, `${host}/`);
    const c = scheme ? t[scheme[0].length] : t[0];
    if (c === '/' || c === '\\') return new URL(s, `${host}/`);
    if (c === '?') return new URL(s, noQuery);
    if (c === undefined || c === '#') return new URL(s, noFragment);
    let slashes = 0;
    for (let i = 0; i < t.length; i++) if (t[i] === '/' || t[i] === '\\') slashes++;
    const k = Math.min(segments, slashes + 1);
    const x = new URL(s, `${host}/${'x/'.repeat(k)}`);
    if (!k) return x;
    const y = new URL(s, `${host}/${'y/'.repeat(k)}`), px = x.pathname, py = y.pathname;
    let left = 0;
    while (left < k && px[1 + 2 * left] !== py[1 + 2 * left]) left++;
    return { href: `${host}${dir.slice(0, ends[segments - k + left] + 1)}${x.href.slice(host.length + 1 + 2 * left)}`, protocol: x.protocol };
  };
}

// 'PT1M5S' is 65; the sitemap takes 1 to 28,800 seconds.
function seconds(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '');
  const s = m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  return s >= 1 && s <= 28800 ? s : null;
}

// Block b with its addresses made full, as videoItem reads them; a Video block holding a link plays it as an Embed.
function addressed(at, b) {
  if (b.type === 'video' && !b.html && !b.video?.src && typeof b.url === 'string') {
    return { ...b, type: 'embed', embedUrl: b.url, embedThumb: !!b.video?.thumb, embedThumbSrc: siteUrl(at, b.video?.thumbSrc) };
  }
  if (b.type === 'video' && b.video) return { ...b, video: { ...b.video, src: siteUrl(at, b.video.src), thumbSrc: siteUrl(at, b.video.thumbSrc) } };
  if (b.type === 'embed') return { ...b, embedThumbSrc: siteUrl(at, b.embedThumbSrc) };
  return b;
}

// s without its trailing slashes. /\/+$/ retried at each slash of a run not at the end, so a long run took quadratic time.
function noEndSlashes(s) {
  let end = s.length;
  while (end > 0 && s.charCodeAt(end - 1) === 47) end--;
  return s.slice(0, end);
}

// The page's videos for its sitemap entry, in page order: [{ title, description, thumb, content?, player?, duration? }].
// A page hidden from search, a section hidden (or hidden on mobile and desktop) and a video with no thumbnail add none.
export function pageVideos(base, model) {
  if (!model || model.noindex || model.hideFromSearch) return [];
  const directory = typeof base === 'string' && base.trim() ? `${noEndSlashes(base.trim())}/` : undefined;
  const at = siteAt(directory);
  // videoItem gives a video with no description of its own the page's, read from the whole page at each such video: a page
  // of n videos read itself n times. It reads the page here once, at the first video that needs it (so a page that never
  // needs it is never read), and pageDescription gives its own result back unchanged, so each video's description is the same.
  // videoItem also read the page title for a video with no title of its own, each time; a page title with words names the
  // video here instead, and one without names it as 'Page video n', so videoItem is given none and the title is read once.
  let said, pageTitle;
  const page = { title: '', get description() {
    return (said ??= pageDescription({ ...model, sections: records(model.sections).map((section) => ({ ...section, blocks: records(section.blocks) })) }));
  } };
  const out = [];
  for (const b of videoBlocks(model)) {
    const v = videoItem(addressed(at, b), page, out.length + 1), own = v ? text(b.title) : '';
    if (v && !own) pageTitle ??= text(model.title);
    if (!v?.thumbnailUrl) continue;
    const title = own || pageTitle || v.name;
    const duration = seconds(v.duration);
    out.push({ title, description: v.description || title, thumb: v.thumbnailUrl,
      ...(v.contentUrl ? { content: v.contentUrl } : { player: v.embedUrl }), ...(duration ? { duration } : {}) });
  }
  return out;
}

// The <video:video> tags for a page's videos, '' for none.
export function videoTags(items, replacement) {
  if (!Array.isArray(items)) return '';
  return items.filter((v) => v?.thumb && v.title && v.description && (v.content || v.player)).map((v) => {
    const duration = Number.isInteger(v.duration) && v.duration >= 1 && v.duration <= 28800 ? v.duration : null;
    return `<video:video><video:thumbnail_loc>${xmlText(v.thumb)}</video:thumbnail_loc><video:title>${xmlText(v.title, replacement)}</video:title><video:description>${xmlText(v.description, replacement)}</video:description>`
      + (v.content ? `<video:content_loc>${xmlText(v.content)}</video:content_loc>` : '')
      + (v.player ? `<video:player_loc>${xmlText(v.player)}</video:player_loc>` : '')
      + (duration ? `<video:duration>${duration}</video:duration>` : '') + '</video:video>';
  }).join('');
}
