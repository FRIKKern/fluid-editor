// Export Site's video sitemap (ours, not read on the oracle): each page's <url> in sitemap.xml also lists the videos the
// page shows, as <video:video>, telling search engines what its structured data says (video-schema.js). One entry per
// Video block with a file or a YouTube or Vimeo link, and per Embed block playing one, in a shown section: its title
// (the block's Title, else the page title), description (the block's, else the page's, else the title), thumbnail (the
// Custom thumbnail as a site address, else YouTube's still), its file or player address, and its length in seconds when
// known. The sitemap requires a thumbnail, so a video with none is left out; Export Site keeps a data: picture inside
// the page (no file of its own), so such a thumbnail is none, as for pictures (sitemap-images.js).
import { videoItem } from './video-schema.js';
import { pageDescription } from './render.js';

export const VIDEO_NS = 'http://www.google.com/schemas/sitemap-video/1.1';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const text = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

// A file or picture as a full address under the site; a data: one, or one that is no address, is null.
function siteUrl(base, src) {
  const s = String(src ?? '').trim();
  if (!s || /^data:/i.test(s)) return null;
  try { const u = new URL(s, `${base}/`); return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null; } catch { return null; }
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

// The page's videos for its sitemap entry, in page order: [{ title, description, thumb, content?, player?, duration? }].
// A page hidden from search, a section hidden (or hidden on mobile and desktop) and a video with no thumbnail add none.
export function pageVideos(base, model) {
  if (!model || model.noindex || model.hideFromSearch) return [];
  const shown = (model.sections || []).filter((s) => !s.hidden && !(s.hideMobile && s.hideDesktop));
  const blocks = [];
  const walk = (list) => { for (const b of list || []) { if (b && typeof b === 'object') { blocks.push(b); walk(b.children); } } };
  shown.forEach((s) => walk(s.blocks));
  const out = [];
  for (const b of blocks) {
    if (b.type !== 'video' && b.type !== 'embed') continue;
    const v = videoItem(addressed(base, b), model, out.length + 1);
    if (!v?.thumbnailUrl) continue;
    const title = text(b.title) || text(model.title) || v.name;
    out.push({ title, description: text(b.description) || pageDescription(model) || title, thumb: v.thumbnailUrl,
      ...(v.contentUrl ? { content: v.contentUrl } : { player: v.embedUrl }), ...(seconds(v.duration) ? { duration: seconds(v.duration) } : {}) });
  }
  return out;
}

// The <video:video> tags for a page's videos, '' for none.
export const videoTags = (items) => items.map((v) => `<video:video><video:thumbnail_loc>${esc(v.thumb)}</video:thumbnail_loc><video:title>${esc(v.title)}</video:title><video:description>${esc(v.description)}</video:description>${v.content ? `<video:content_loc>${esc(v.content)}</video:content_loc>` : ''}${v.player ? `<video:player_loc>${esc(v.player)}</video:player_loc>` : ''}${v.duration ? `<video:duration>${v.duration}</video:duration>` : ''}</video:video>`).join('');
