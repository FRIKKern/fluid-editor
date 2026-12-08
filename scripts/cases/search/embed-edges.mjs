import { embedPlayer } from '../../../app/src/embed-players.js';
import { embedVideo } from '../../../app/src/render.js';
import { bgVideoLink } from '../../../app/src/section-bg-video-link.js';
import { postName } from '../../../app/src/embed-posts.js';
import { fitFrames } from '../../../app/src/embed-fit.js';
import { stillOf } from '../../../app/src/embed-still.js';
import { morePlayer } from '../../../app/src/embed-more.js';
import { VIDEO_LINK_SCRIPT } from '../../../app/src/video-link.js';

function clickVideoLink(href) {
  let click, opened = false, prevented = false;
  const iframe = {}, close = { focus() {} };
  const document = {
    defaultView: { innerWidth: 1000, history: { pushState() {} }, addEventListener() {} },
    documentElement: { clientWidth: 1000, style: {} },
    body: { append() { opened = true; } },
    querySelector: () => null,
    createElement: () => ({ style: {}, setAttribute() {}, querySelector: (s) => s === 'iframe' ? iframe : close }),
    addEventListener(type, handler) { if (type === 'click') click = handler; },
  };
  new Function('document', VIDEO_LINK_SCRIPT)(document);
  const anchor = { href, hasAttribute: () => false };
  click({ button: 0, target: { closest: () => anchor }, preventDefault() { prevented = true; } });
  return opened && prevented ? iframe.src : null;
}

export default ({ query }) => {
  for (const parse of [embedVideo, embedPlayer, bgVideoLink]) {
    for (const url of ['ftp://www.youtube.com/watch?v=abc123xyz09', 'file://vimeo.com/123']) {
      query(parse(url) === null, `${parse.name} rejects a non-web video URL: ${url}`);
    }
    for (const protocol of ['http', 'https']) {
      query(!!parse(`${protocol}://www.youtube.com/watch?v=abc123xyz09`), `${parse.name} accepts ${protocol} YouTube links`);
    }
  }
  for (const url of [
    'https://maps.google.example.com/maps/embed?pb=abc',
    'https://www.google.com:8443/maps/embed?pb=abc',
    'https://www.google.com/maps/place/%ZZ',
    'https://pinterest.com.example.org/pin/123',
    'https://www.instagram.com/p/Abc123/profile',
    'https://miro.com/app/board/===/',
  ]) {
    let result;
    try { result = embedPlayer(url); } catch { result = 'threw'; }
    query(result === null, `embed URL is refused without throwing: ${url}`);
  }
  query(morePlayer('https://person@www.figma.com/design/Key/Name') === null, 'Figma refuses a URL with credentials');
  query(embedPlayer('https://www.google.com/maps/place/C%2B%2B+Museum')?.src === 'https://maps.google.com/maps?q=C%2B%2B%20Museum&output=embed', 'Maps preserves encoded plus signs and decodes separator plus signs');
  query(postName('https://example.org/?from=instagram.com') === null, 'post names come from the player host, not its query');
  query(postName('https://instagram.com.example.org/p/a/embed') === null, 'a lookalike host is not a post player');
  const playlistSrc = 'https://www.youtube-nocookie.com/embed/videoseries?list=PLReview';
  for (const url of [playlistSrc, 'https://www.youtube.com/embed/videoseries?list=PLReview&other=1', 'https://www.youtube.com/playlist?list=PLReview']) {
    const player = embedPlayer(url);
    query(player?.src === playlistSrc && player.kind === 'playlist' && player.height === null, `YouTube playlist uses the playlist player: ${url}`);
  }
  query(embedPlayer('https://www.youtube.com/embed/videoseries?list=bad%20id') === null, 'a direct YouTube playlist requires a valid list ID');
  query(stillOf('https://www.youtube-nocookie.com/embed/videoseries?list=PL1') === null, 'a YouTube playlist has no video still');
  query(stillOf('https://www.youtube-nocookie.com/embed/live_stream?channel=abc') === null, 'a YouTube channel live player has no video still');
  for (const [path, param, id] of [['videoseries', 'list', 'PLSynthetic'], ['live_stream', 'channel', 'Synthetic']]) {
    const url = `https://www.youtube.com/embed/${path}`;
    const src = `https://www.youtube-nocookie.com/embed/${path}?${param}=${id}`;
    query(embedVideo(`${url}?${param}=${id}&other=1`) === src, `the shared parser preserves the required ${param} for ${path}`);
    query(clickVideoLink(`${url}?${param}=${id}`) === `${src}&autoplay=1`, `the published lightbox preserves ${param} and enables autoplay for ${path}`);
    query(clickVideoLink(`${url}?${param}=${id}&t=30`) === `${src}&autoplay=1&start=30`, `the published lightbox preserves ${param}, autoplay and start for ${path}`);
    for (const bad of [url, `${url}?${param}=invalid%20id`, url.replace('youtube.com', 'youtube.com.example.org') + `?${param}=${id}`]) {
      query(embedVideo(bad) === null, `the shared parser rejects ${bad}`);
    }
  }
  query(clickVideoLink('https://www.youtube.com/embed/videoseries?list=PLvimeo&t=30') === 'https://www.youtube-nocookie.com/embed/videoseries?list=PLvimeo&autoplay=1&start=30', 'a YouTube playlist ID containing vimeo keeps its start time in the query');
  query(clickVideoLink('https://vimeo.com/76979871?t=30') === 'https://player.vimeo.com/video/76979871?autoplay=1#t=30s', 'a Vimeo lightbox keeps its start time in the fragment');

  for (const [what, html] of [
    ['markup in another element’s attribute', '<div title="<iframe width=560 height=315>">Example</div>'],
    ['markup in a script string', '<script>const tag = "<iframe width=560 height=315>";</script>'],
    ['markup in a comment', '<!-- <iframe width=560 height=315> -->'],
    ['dimensions in a title', '<iframe title="test width=560 height=315 text"></iframe>'],
    ['a zero first width', '<iframe width="0" width="560" height="315"></iframe>'],
    ['an infinite width', `<iframe width="${'9'.repeat(310)}" height="1"></iframe>`],
    ['an overflowing ratio', `<iframe width="${'9'.repeat(300)}" height="0.${'0'.repeat(29)}1"></iframe>`],
  ]) query(fitFrames(html) === html, `iframe fitting leaves ${what} alone`);
  const frame = '<iframe width=560 height=315';
  const fit = 'aspect-ratio: 560 / 315; height: auto;';
  const script = '<sCrIpT>const tag = "<iframe width=1 height=1>";</scripture></ScRiPt >';
  query(fitFrames(`${script}${frame}></iframe>`) === `${script}${frame} style="${fit}"></iframe>`, 'iframe fitting resumes after the matching raw-text close');
  const escapedScript = '<script>const a="<!--<script></script><iframe width=4 height=3></iframe>";</script>';
  query(fitFrames(escapedScript) === escapedScript, 'iframe fitting leaves the script string intact after a double-escaped close');
  for (const escape of ['<!-->', '<!--->', '<!--<script>-->', '<!--<ScRiPt ></sCrIpT/>-->']) {
    const raw = `<script>${escape}<script></script>`;
    query(fitFrames(`${raw}${frame}></iframe>`) === `${raw}${frame} style="${fit}"></iframe>`, `${escape} returns to script data before the outer close`);
  }
  for (const name of ['style', 'script']) {
    for (const quote of ['"', "'"]) {
      const raw = `<${name}></${name} x=${quote}><iframe width=4 height=3></iframe>${quote}>`;
      const html = `${raw}${frame}></iframe>`;
      query(fitFrames(html) === `${raw}${frame} style="${fit}"></iframe>`, `iframe fitting skips a ${quote}-quoted ${name} closing attribute and resumes after the tag`);
    }
  }
  const unfinishedQuote = '<script></script x="><iframe width=4 height=3></iframe>';
  query(fitFrames(unfinishedQuote) === unfinishedQuote, 'an unfinished quoted raw-text close stays literal');
  for (const [label, token, suffix] of [
    ['unfinished raw-text closes', '</script ', ''],
    ['repeated double-escaped script markers', '<!--<script></script>', '--><iframe width=4 height=3></iframe></script>'],
  ]) {
    const sizes = [18, 36, 72];
    const elapsed = sizes.map((kib) => {
      const size = kib * 1024;
      const html = `<script>${token.repeat(Math.floor(size / token.length)).padEnd(size)}${suffix}`;
      query(fitFrames(html) === html, `iframe fitting leaves ${label} literal at ${kib} KiB`);
      // Compare batches of scans so the scaling check is less sensitive to timer noise.
      const rounds = 20, samples = [];
      for (let batch = 0; batch < 3; batch++) {
        const started = performance.now();
        for (let i = 0; i < rounds; i++) fitFrames(html);
        samples.push((performance.now() - started) / rounds);
      }
      return Math.min(...samples);
    });
    const timings = sizes.map((kib, i) => `${kib} KiB ${elapsed[i].toFixed(3)} ms`).join(', ');
    query(elapsed[2] < 100 && elapsed[2] < 6 * elapsed[0] + 0.1, `linear scan for ${label} (${timings})`);
  }
  query(fitFrames(`${frame} style=color:red></iframe>`) === `${frame} style="${fit} color:red"></iframe>`, 'iframe fitting retains an unquoted style as the effective style');
  query(fitFrames(`${frame} src=https://example.org/?a=b></iframe>`) === `${frame} src=https://example.org/?a=b style="${fit}"></iframe>`, 'iframe fitting preserves an unquoted query string');
  query(fitFrames(`${frame} style="--value:$&"></iframe>`) === `${frame} style="${fit} --value:$&"></iframe>`, 'iframe fitting preserves literal replacement characters in CSS');
  query(fitFrames(`${frame} title=' style="width:50%" '></iframe>`) === `${frame} title=' style="width:50%" ' style="${fit}"></iframe>`, 'iframe fitting leaves style text inside a different attribute alone');
};
