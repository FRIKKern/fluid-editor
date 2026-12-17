// T10: a Vimeo link plays the video it names. An unlisted video (vimeo.com/<id>/<key>, or a player address with ?h=<key>)
// plays only with its key, which the player takes as ?h=; the old parser dropped it, so Vimeo refused the video. A link
// to one video of an album or a showcase (…/video/<id>) took the album's number as the video's, or the whole showcase.
// The key rides along everywhere the player address goes: the Embed block (embedPlayer), a published video link's
// lightbox (VIDEO_LINK_SCRIPT) and a section's linked background (bgVideoLink), each with one ? in its address.
import { embedVideo } from '../../../app/src/render.js';
import { embedPlayer } from '../../../app/src/embed-players.js';
import { bgVideoLink } from '../../../app/src/section-bg-video-link.js';
import { VIDEO_LINK_SCRIPT } from '../../../app/src/video-link.js';

// A press on a published link, as the page script runs it: the lightbox frame's address, or null when it did not open.
function lightbox(href) {
  let click, opened = false, prevented = false;
  const iframe = {}, close = { focus() {} };
  const document = {
    defaultView: { innerWidth: 1000, history: { pushState() {} }, addEventListener() {} },
    documentElement: { clientWidth: 1000, style: {} },
    body: { append() { opened = true; } },
    querySelector: () => null,
    createElement: () => ({ style: {}, setAttribute() {}, querySelector: (s) => (s === 'iframe' ? iframe : close) }),
    addEventListener(type, handler) { if (type === 'click') click = handler; },
  };
  new Function('document', VIDEO_LINK_SCRIPT)(document);
  click({ button: 0, target: { closest: () => ({ href, hasAttribute: () => false }) }, preventDefault() { prevented = true; } });
  return opened && prevented ? iframe.src : null;
}

export default ({ query }) => {
  const P = 'https://player.vimeo.com/video/';
  const same = (what, got, want) => query(got === want, `${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);

  // The player address of each link.
  for (const [url, want] of [
    // Unlisted: the key in the path, in the player's query, and both with the share query Vimeo's Copy link adds.
    ['https://vimeo.com/123456789/abcdef1234', `${P}123456789?h=abcdef1234`],
    ['https://vimeo.com/123456789/abcdef1234?share=copy', `${P}123456789?h=abcdef1234`],
    ['https://www.vimeo.com/123456789/ABCDEF1234/', `${P}123456789?h=ABCDEF1234`],
    ['https://player.vimeo.com/video/123456789?h=abcdef1234', `${P}123456789?h=abcdef1234`],
    ['https://player.vimeo.com/video/123456789?h=abcdef1234&autoplay=1', `${P}123456789?h=abcdef1234`],
    ['https://vimeo.com/123456789?h=abcdef1234', `${P}123456789?h=abcdef1234`],
    ['https://vimeo.com/channels/staffpicks/123456789/abcdef1234', `${P}123456789?h=abcdef1234`],
    // One video of an album or a showcase is that video, not the album's or showcase's number.
    ['https://vimeo.com/album/3951494/video/160603361', `${P}160603361`],
    ['https://vimeo.com/showcase/11290455/video/1013009767', `${P}1013009767`],
    ['https://vimeo.com/showcase/11290455/video/1013009767/abcdef1234', `${P}1013009767?h=abcdef1234`],
    // Public videos are as before.
    ['https://vimeo.com/76979871', `${P}76979871`],
    ['https://vimeo.com/76979871?t=30', `${P}76979871`],
    ['https://vimeo.com/channels/staffpicks/76979871', `${P}76979871`],
    ['https://vimeo.com/groups/shortfilms/videos/76979871', `${P}76979871`],
    ['https://player.vimeo.com/video/76979871', `${P}76979871`],
    // A part after the id that is no key (not hex, or too short) is not sent as one, nor is a key that is not hex.
    ['https://vimeo.com/76979871/settings', `${P}76979871`],
    ['https://vimeo.com/76979871/abc', `${P}76979871`],
    ['https://player.vimeo.com/video/76979871?h=%22%3E%3Cscript%3E', `${P}76979871`],
    ['https://player.vimeo.com/video/76979871?h=abc def12', `${P}76979871`],
  ]) same(`embedVideo ${url}`, embedVideo(url), want);

  // No video named: still no player, and a showcase alone stays the Embed block's showcase playlist.
  for (const url of ['https://vimeo.com/showcase/11290455', 'https://vimeo.com/abcdef1234', 'https://vimeo.com/album/x/video/y', 'https://vimeo.com.example.org/123456789/abcdef1234']) {
    same(`embedVideo ${url}`, embedVideo(url), null);
  }
  same('a showcase alone in the Embed block', JSON.stringify(embedPlayer('https://vimeo.com/showcase/11290455')), JSON.stringify({ src: 'https://vimeo.com/showcase/11290455/embed', kind: 'playlist', height: null }));

  // The Embed block plays the unlisted video with its key, as a video (so a Custom thumbnail works).
  same('Embed block, unlisted', JSON.stringify(embedPlayer('https://vimeo.com/123456789/abcdef1234')), JSON.stringify({ src: `${P}123456789?h=abcdef1234`, kind: 'video', height: null }));
  same('Embed block, showcase video', embedPlayer('https://vimeo.com/showcase/11290455/video/1013009767')?.kind, 'video');

  // A published link's lightbox: the key, then autoplay, the start time in the fragment.
  same('lightbox, unlisted', lightbox('https://vimeo.com/123456789/abcdef1234'), `${P}123456789?h=abcdef1234&autoplay=1`);
  same('lightbox, unlisted with t', lightbox('https://vimeo.com/123456789/abcdef1234?t=30'), `${P}123456789?h=abcdef1234&autoplay=1#t=30s`);
  same('lightbox, public with t', lightbox('https://vimeo.com/76979871?t=30'), `${P}76979871?autoplay=1#t=30s`);

  // A section's linked background: one ? in the address, the key first.
  const bgV = '&background=1&autoplay=1&muted=1&loop=1&dnt=1';
  same('background, unlisted', bgVideoLink('https://vimeo.com/123456789/abcdef1234'), `${P}123456789?h=abcdef1234${bgV}`);
  same('background, unlisted with t', bgVideoLink('https://vimeo.com/123456789/abcdef1234#t=45'), `${P}123456789?h=abcdef1234${bgV}#t=45s`);
  same('background, public', bgVideoLink('https://vimeo.com/76979871'), `${P}76979871?${bgV.slice(1)}`);
  // YouTube as before for one video (it loops as a playlist of itself); a playlist keeps its own list, with one ?.
  const yt = '&controls=0&playsinline=1&rel=0&iv_load_policy=3&disablekb=1&enablejsapi=1';
  same('background, one YouTube video', bgVideoLink('https://youtu.be/abc123xyz09?t=12'), `https://www.youtube-nocookie.com/embed/abc123xyz09?autoplay=1&mute=1&loop=1&playlist=abc123xyz09${yt}&start=12`);
  same('background, YouTube playlist', bgVideoLink('https://www.youtube.com/embed/videoseries?list=PLabc'), `https://www.youtube-nocookie.com/embed/videoseries?list=PLabc&autoplay=1&mute=1&loop=1${yt}`);
  for (const url of ['https://vimeo.com/123456789/abcdef1234', 'https://player.vimeo.com/video/1?h=abcdef1234', 'https://www.youtube.com/embed/live_stream?channel=UCx']) {
    const got = bgVideoLink(url) || '';
    query(got.split('?').length === 2, `background address has one ?: ${url} gave ${got}`);
  }
};
