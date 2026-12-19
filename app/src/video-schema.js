// The page's videos in its structured data (ours; schema.org's VideoObject): each Video block with a file at an address,
// and each Embed block playing a YouTube or Vimeo link, in a shown section. name is the block's Title, else the page
// title and 'video 2'; description the block's, else the page's; thumbnailUrl the Custom thumbnail at an address, or
// YouTube's still; contentUrl the file, or embedUrl the player; duration the clip (its Start at to End at part when
// trimmed); uploadDate the page's last Save. A data: file or picture has no address, so it is left out; a video with
// neither a thumbnail nor a description adds nothing, as search engines refuse it. page-schema.js escapes the text.
import { embedPlayer } from './embed-players.js';
import { parseTime } from './video-trim.js';
import { savedTime } from './export-sitemap.js';
import { pageDescription } from './render.js';

function address(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) return null;
  try { return new URL(value).href; } catch { return null; }
}

const text = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const records = (list) => Array.isArray(list) ? list.filter((entry) => entry && typeof entry === 'object') : [];

// 65 is 'PT1M5S', 3725 'PT1H2M5S'; nothing for no length.
export function isoDuration(secs) {
  if (typeof secs !== 'number' && typeof secs !== 'string') return null;
  const x = Math.floor(Number(secs));
  if (!Number.isSafeInteger(x) || x <= 0) return null;
  const h = Math.floor(x / 3600), m = Math.floor(x / 60) % 60, s = x % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s ? `${s}S` : ''}`;
}

// The clip's seconds as it plays: End at (else its length) less Start at.
function clipSeconds(v) {
  const len = parseTime(v.length), end = v.end > 0 ? v.end : len, start = v.start > 0 ? v.start : 0;
  return Number.isFinite(end) && end > start ? end - start : null;
}

// The page's description and title as a video with none of its own takes them, each read at most once, at the first
// video that needs it (a page whose videos all have their own is never read). videoSchema shares one set across the
// page's videos: read at each video, the description copied the page's sections and read them all again, and the title
// was made one-spaced again, so a page of n such videos read itself n times. Both give the same text at each read.
function pageFacts(model) {
  let description, title;
  return {
    description: () => (description ??= pageDescription({
      ...model, sections: records(model?.sections).map((section) => ({ ...section, blocks: records(section.blocks) })),
    })),
    title: () => (title ??= text(model?.title)),
  };
}

// Block b's VideoObject, the page's video number n, or null.
export function videoItem(b, model, n, at) {
  return item(b, model, n, at, pageFacts(model));
}

function item(b, model, n, at, page) {
  let url, thumb, duration = null;
  if (b?.type === 'video' && !b.html && b.video?.src) {
    url = { contentUrl: address(b.video.src) };
    thumb = b.video.thumb && address(b.video.thumbSrc);
    duration = isoDuration(clipSeconds(b.video));
  } else if (b?.type === 'embed' && b.embedAs !== 'code' && address(b.embedUrl)) {
    const p = embedPlayer(b.embedUrl);
    if (p?.kind !== 'video') return null;
    url = { embedUrl: p.src };
    const yt = /youtube-nocookie\.com\/embed\/([\w-]+)/.exec(p.src)?.[1];
    thumb = (b.embedThumb && address(b.embedThumbSrc)) || (yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : null);
  } else return null;
  if (!url.contentUrl && !url.embedUrl) return null;
  const description = text(b.description) || page.description();
  if (!thumb && !description) return null;
  const name = text(b.title) || `${page.title() || 'Page'} video ${n}`;
  const saved = new Date(Number.isFinite(at) ? at : NaN);
  const uploadDate = Number.isFinite(saved.getTime()) ? saved.toISOString() : null;
  return { '@type': 'VideoObject', name, ...(description && { description }), ...(thumb && { thumbnailUrl: thumb }), ...url, ...(duration && { duration }), ...(uploadDate && { uploadDate }) };
}

// The open page's name (?page=about), whose Save time is read; none is the demo.
const openPage = () => { try { return new URLSearchParams(globalThis.location?.search || '').get('page') || ''; } catch { return ''; } };

function* walk(list) {
  for (const b of records(list)) {
    if (b.type === 'video' || b.type === 'embed') yield b;
    yield* walk(b.children);
  }
}

export function* videoBlocks(model) {
  for (const s of records(model?.sections)) {
    if (!s.hidden && !(s.hideMobile && s.hideDesktop)) yield* walk(s.blocks);
  }
}

// The page's VideoObjects, in page order, a Stack's children included; a section hidden (or hidden on mobile and
// desktop) adds none, as in the video sitemap (sitemap-videos.js).
export function videoSchema(model, at = savedTime(openPage())) {
  const out = [], page = pageFacts(model);
  for (const b of videoBlocks(model)) { const v = item(b, model, out.length + 1, at, page); if (v) out.push(v); }
  return out;
}
