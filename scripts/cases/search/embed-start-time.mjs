// T10: a YouTube or Vimeo link's start time plays where the link is embedded. YouTube's Share > Start at gives
// youtu.be/<id>?t=42, a watch link t=1m30s, a Vimeo link #t=30s; the published link lightbox and a section's linked
// background already started there, but the Embed block, its Custom thumbnail's player and the Video block a pasted
// link makes all played from 0:00. Ours, not read on the oracle (video-start.js).
import { embedPlayer } from '../../../app/src/embed-players.js';
import { renderSection } from '../../../app/src/render.js';
import { linkBlock } from '../../../app/src/text-paste.js';
import { demoModel } from '../../../app/src/demo.js';
import { linkStart, withParam, playerAt } from '../../../app/src/video-start.js';

const YT = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';
const VM = 'https://player.vimeo.com/video/';
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export default ({ query }) => {
  const same = (what, got, want) => query(got === want, `${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);

  // The Embed block's player for each link.
  for (const [url, want] of [
    // YouTube: Share > Start at, with and without the share tracker; watch, shorts and embed links; the forms of t=.
    ['https://youtu.be/dQw4w9WgXcQ?t=42', `${YT}?start=42`],
    ['https://youtu.be/dQw4w9WgXcQ?si=Ab12Cd34Ef&t=42', `${YT}?start=42`],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s', `${YT}?start=42`],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s', `${YT}?start=90`],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1h2m3s', `${YT}?start=3723`],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=1:30', `${YT}?start=90`],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12.7', `${YT}?start=12`],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ#t=30', `${YT}?start=30`],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ?start=30', `${YT}?start=30`],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ?t=5', `${YT}?start=5`],
    ['https://www.youtube.com/live/dQw4w9WgXcQ?t=600', `${YT}?start=600`],
    // Vimeo: the player takes #t=<s>s, after an unlisted video's ?h= key.
    ['https://vimeo.com/76979871#t=30s', `${VM}76979871#t=30s`],
    ['https://vimeo.com/76979871?t=1m', `${VM}76979871#t=60s`],
    ['https://vimeo.com/123456789/abcdef1234#t=30s', `${VM}123456789?h=abcdef1234#t=30s`],
    ['https://player.vimeo.com/video/123456789?h=abcdef1234#t=1m30s', `${VM}123456789?h=abcdef1234#t=90s`],
    // No time, a zero time or one that is not a time: the player as before.
    ['https://youtu.be/dQw4w9WgXcQ', YT],
    ['https://youtu.be/dQw4w9WgXcQ?t=0', YT],
    ['https://youtu.be/dQw4w9WgXcQ?t=soon', YT],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=', YT],
    ['https://vimeo.com/76979871', `${VM}76979871`],
    ['https://vimeo.com/123456789/abcdef1234', `${VM}123456789?h=abcdef1234`],
  ]) {
    const p = embedPlayer(url);
    same(`embed ${url}`, p?.src, want);
    query(p?.kind === 'video', `embed ${url}: still a video`);
  }
  // Other players keep their own address.
  same('YouTube playlist', embedPlayer('https://www.youtube.com/playlist?list=PL123&t=30')?.src, 'https://www.youtube-nocookie.com/embed/videoseries?list=PL123');
  same('Vimeo showcase', embedPlayer('https://vimeo.com/showcase/11290455#t=30s')?.src, 'https://vimeo.com/showcase/11290455/embed');
  same('Spotify track', embedPlayer('https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?t=30')?.src, 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC');

  // The helpers.
  same('linkStart of a bad address', linkStart('not a link'), 0);
  same('linkStart reads start= when t= is no time', linkStart('https://youtu.be/x?t=soon&start=7'), 7);
  same('withParam goes before the hash', withParam(`${VM}1?h=abcdef#t=30s`, 'autoplay=1'), `${VM}1?h=abcdef&autoplay=1#t=30s`);
  same('withParam on a bare player', withParam(YT, 'autoplay=1'), `${YT}?autoplay=1`);
  same('playerAt keeps null', playerAt(null, 'https://youtu.be/x?t=3'), null);

  // A pasted link's Video block plays from the link's time; its stored link is the pasted one.
  for (const [url, want] of [
    ['https://youtu.be/dQw4w9WgXcQ?t=42', `${YT}?start=42`],
    ['https://vimeo.com/76979871#t=30s', `${VM}76979871#t=30s`],
    ['https://youtu.be/dQw4w9WgXcQ', YT],
  ]) {
    const [name, fill] = linkBlock(url) || [];
    const b = {};
    fill?.(b);
    same(`pasted ${url}: block`, name, 'Video');
    same(`pasted ${url}: player`, unescape(/src="([^"]*)"/.exec(b.html || '')?.[1] || ''), want);
    same(`pasted ${url}: link`, b.videoUrl, url);
  }

  // The published Embed block: the frame, and the player a press on its still or Custom thumbnail puts in place,
  // autoplaying from the link's time, the autoplay ahead of a Vimeo #t=.
  const base = demoModel().sections[0], layout = base.blocks[0].layout;
  const published = (block) => renderSection({ ...base, blocks: [{ id: 'emb', layout, type: 'embed', ...block }] }, { sections: [] });
  const frameSrc = (html) => unescape(/<iframe [^>]*\bsrc="([^"]*)"/.exec(html)?.[1] || '');
  const pressSrc = (html) => {
    const frame = unescape(/data-embed-player="([^"]*)"/.exec(html)?.[1] || '');
    return unescape(/\bsrc="([^"]*)"/.exec(frame)?.[1] || '');
  };
  same('published Vimeo frame', frameSrc(published({ embedUrl: 'https://vimeo.com/76979871#t=30s' })), `${VM}76979871#t=30s`);
  same('published YouTube still, pressed', pressSrc(published({ embedUrl: 'https://youtu.be/dQw4w9WgXcQ?t=42' })), `${YT}?start=42&autoplay=1`);
  same('published YouTube with no time, pressed', pressSrc(published({ embedUrl: 'https://youtu.be/dQw4w9WgXcQ' })), `${YT}?autoplay=1`);
  const thumb = { embedThumb: true, embedThumbSrc: 'thumb.png' };
  same('Vimeo Custom thumbnail, pressed', pressSrc(published({ embedUrl: 'https://vimeo.com/76979871#t=30s', ...thumb })), `${VM}76979871?autoplay=1#t=30s`);
  same('unlisted Vimeo Custom thumbnail, pressed', pressSrc(published({ embedUrl: 'https://vimeo.com/123456789/abcdef1234#t=30s', ...thumb })), `${VM}123456789?h=abcdef1234&autoplay=1#t=30s`);
  same('unlisted Vimeo Custom thumbnail with no time, pressed', pressSrc(published({ embedUrl: 'https://vimeo.com/123456789/abcdef1234', ...thumb })), `${VM}123456789?h=abcdef1234&autoplay=1`);
};
