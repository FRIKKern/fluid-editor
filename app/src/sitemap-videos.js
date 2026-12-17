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

// A file or picture as a full address under the site; a data: one, or one that is no address, is null.
function siteUrl(base, src) {
  const s = typeof src === 'string' ? src.trim() : '';
  if (!s || /^data:/i.test(s)) return null;
  try {
    const u = /^[a-z][a-z\d+.-]*:/i.test(s) ? new URL(s) : new URL(s, base);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch { return null; }
}

// 'PT1M5S' is 65; the sitemap takes 1 to 28,800 seconds.
function seconds(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '');
  const s = m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  return s >= 1 && s <= 28800 ? s : null;
}

// Block b with its addresses made full, as videoItem reads them; a Video block holding a link plays it as an Embed.
function addressed(base, b) {
  if (b.type === 'video' && !b.html && !b.video?.src && typeof b.url === 'string') {
    return { ...b, type: 'embed', embedUrl: b.url, embedThumb: !!b.video?.thumb, embedThumbSrc: siteUrl(base, b.video?.thumbSrc) };
  }
  if (b.type === 'video' && b.video) return { ...b, video: { ...b.video, src: siteUrl(base, b.video.src), thumbSrc: siteUrl(base, b.video.thumbSrc) } };
  if (b.type === 'embed') return { ...b, embedThumbSrc: siteUrl(base, b.embedThumbSrc) };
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
  // videoItem gives a video with no description of its own the page's, read from the whole page at each such video: a page
  // of n videos read itself n times. It reads the page here once, at the first video that needs it (so a page that never
  // needs it is never read), and pageDescription gives its own result back unchanged, so each video's description is the same.
  let said;
  const page = { title: model.title, get description() {
    return (said ??= pageDescription({ ...model, sections: records(model.sections).map((section) => ({ ...section, blocks: records(section.blocks) })) }));
  } };
  const out = [];
  for (const b of videoBlocks(model)) {
    const v = videoItem(addressed(directory, b), page, out.length + 1);
    if (!v?.thumbnailUrl) continue;
    const title = text(b.title) || text(model.title) || v.name;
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
