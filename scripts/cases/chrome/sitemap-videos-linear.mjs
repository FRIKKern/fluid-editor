// scripts/cases/chrome/sitemap-videos-linear.mjs: Export Site's video sitemap (sitemap-videos.js) reads a long site
// address, a long page title and a page of many videos in linear time. The address lost its trailing slashes with
// /\/+$/, which retried at each slash of a run not at its end: 100,000 slashes before a letter took seconds. Each video
// with no description of its own read the whole page again for the page's description, and each with no title of its own
// read the page title again: 20,000 such videos, or 60,000 under a title of 60,000 spaces, took seconds. And each video's
// relative file or picture was read against the whole site address again: 60,000 videos under an address of 60,000
// letters (in its path, its last segment under '..' or its query) took seconds. Every address and every video reads as
// before.
import { pageVideos } from '../../../app/src/sitemap-videos.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`sitemap videos linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const clip = { title: 'Clips', description: 'Our clips', sections: [{ blocks: [{ type: 'video', video: { src: 'videos/a.mp4', thumb: true, thumbSrc: 'images/a.jpg' } }] }] };
  const where = (base) => pageVideos(base, clip).map((v) => [v.content, v.thumb]);

  for (const [base, want] of [
    ['https://ex.com', [['https://ex.com/videos/a.mp4', 'https://ex.com/images/a.jpg']]],
    ['https://ex.com/', [['https://ex.com/videos/a.mp4', 'https://ex.com/images/a.jpg']]],
    ['https://ex.com///', [['https://ex.com/videos/a.mp4', 'https://ex.com/images/a.jpg']]],
    [' https://ex.com/sub// ', [['https://ex.com/sub/videos/a.mp4', 'https://ex.com/sub/images/a.jpg']]],
    ['https://ex.com//a/b//', [['https://ex.com//a/b/videos/a.mp4', 'https://ex.com//a/b/images/a.jpg']]],
    ['https://ex.com/a/b/c', [['https://ex.com/a/b/c/videos/a.mp4', 'https://ex.com/a/b/c/images/a.jpg']]],
    ['///', []], ['/', []], ['', []], ['   ', []], [null, []],
  ]) {
    const got = where(base);
    if (j(got) !== j(want)) say(`the addresses under ${j(base)} are ${j(got)}, want ${j(want)}`);
  }

  // Each kind of relative address, read against the site address (the export adds its one trailing slash).
  const at = (base, src) => pageVideos(base, { title: 'T', sections: [{ blocks: [{ type: 'video', video: { src, thumb: true, thumbSrc: 'https://t.test/t.jpg' } }] }] })[0]?.content ?? null;
  for (const [base, src, want] of [
    ['https://u:p@ex.com:81/a/b?q=1#f', '/v.mp4', 'https://u:p@ex.com:81/v.mp4'], ['https://ex.com/a/b', '//cdn.test/v.mp4', 'https://cdn.test/v.mp4'],
    ['https://ex.com/a/b', '\\v.mp4', 'https://ex.com/v.mp4'], ['https://ex.com/a/b', '../v.mp4', 'https://ex.com/a/v.mp4'],
    ['https://ex.com/a/b', '../../../../v.mp4', 'https://ex.com/v.mp4'], ['https://ex.com/a/b', 'c/%2e%2e/./v.mp4?x#y', 'https://ex.com/a/b/v.mp4?x#y'],
    ['https://ex.com/a/b?q=1#f', '?v=2', 'https://ex.com/a/b?v=2'], ['https://ex.com/a/b?q=1#f', '#t', 'https://ex.com/a/b?q=1#t'],
    ['https://ex.com/a', '\u0001/v.mp4', 'https://ex.com/v.mp4'], ['https://ex.com/a', '\u0001https:v.mp4', 'https://ex.com/a/v.mp4'],
    ['https://ex.com/a', '\u0001http://cdn.test/v.mp4', 'http://cdn.test/v.mp4'], ['ftp://ex.com/a', '/v.mp4', null],
    ['ftp://ex.com/a', '\u0001https://cdn.test/v.mp4', 'https://cdn.test/v.mp4'], ['not a url', '/v.mp4', null],
    ['https://ex.com/a', 'x/\t../v.mp4', 'https://ex.com/a/v.mp4'],
  ]) {
    const got = at(base, src);
    if (got !== want) say(`${j(src)} under ${j(base)} is ${j(got)}, want ${j(want)}`);
  }

  // A video with no description of its own takes the page's: the model's own, else its first paragraph, else the title.
  const video = (i, more = {}) => ({ type: 'video', video: { src: `v${i}.mp4`, thumb: true, thumbSrc: `t${i}.jpg` }, ...more });
  const said = (model) => pageVideos('https://ex.com', model).map((v) => [v.title, v.description]);
  for (const [what, model, want] of [
    ['the first paragraph', { title: 'Tour', sections: [{ blocks: [video(1), { type: 'text', html: '<p>Write to ada@x.io<br>any day</p>' }, video(2, { description: ' Own  one ' }), video(3, { title: 'Walk' })] }] },
      [['Tour', 'Write to ada [at] x [dot] io; any day'], ['Tour', 'Own one'], ['Walk', 'Write to ada [at] x [dot] io; any day']]],
    ['the model\'s own', { title: 'Tour', description: '  Our   tour ', sections: [{ blocks: [video(1), { type: 'text', html: '<p>Not this</p>' }, video(2)] }] },
      [['Tour', 'Our tour'], ['Tour', 'Our tour']]],
    ['a long first paragraph, cut', { title: 'Tour', sections: [{ hidden: true, blocks: [{ type: 'text', html: '<p>Hidden</p>' }] }, null, { blocks: [null, video(1), { type: 'text', html: `<p>${'word '.repeat(60)}</p>` }] }] },
      [['Tour', `${'word '.repeat(31)}word`]]],
    ['the title', { title: ' Tour ', sections: [{ blocks: [video(1), video(2, { title: 'Walk' })] }] }, [['Tour', 'Tour'], ['Walk', 'Walk']]],
  ]) {
    const got = said(model);
    if (j(got) !== j(want)) say(`a video with no description, from ${what}, reads ${j(got)}, want ${j(want)}`);
  }

  const M = 60000, N = 100000, slashes = `https://ex.com/${'/'.repeat(N)}a`;
  const many = { title: 'Many', sections: [{ blocks: [...Array.from({ length: 20000 }, (_, i) => video(i)), { type: 'text', html: '<p>Our page</p>' }] }] };
  for (const [what, read, want] of [
    ['an address of 100,000 slashes before a letter', () => where(slashes), [[`https://ex.com/${'/'.repeat(N)}a/videos/a.mp4`, `https://ex.com/${'/'.repeat(N)}a/images/a.jpg`]]],
    ['an address ending in 100,000 slashes', () => where(`https://ex.com/sub${'/'.repeat(N)}`), [['https://ex.com/sub/videos/a.mp4', 'https://ex.com/sub/images/a.jpg']]],
    ['a page of 20,000 videos with no description', () => {
      const got = pageVideos('https://ex.com', many);
      return [got.length, got.every((v, i) => v.title === 'Many' && v.description === 'Our page' && v.content === `https://ex.com/v${i}.mp4` && v.thumb === `https://ex.com/t${i}.jpg`)];
    }, [20000, true]],
    ...[
      ['a page of 60,000 untitled videos under a title of 60,000 spaces', 'https://ex.com', 'v.mp4', 'https://ex.com/v.mp4', ' '.repeat(M), 'Page video'],
      ['60,000 videos at /v.mp4 under an address of 60,000 letters', `https://ex.com/${'a'.repeat(M)}`, '/v.mp4', 'https://ex.com/v.mp4', 'T', 'T'],
      ['60,000 videos at ../v.mp4 under a last segment of 60,000 letters', `https://ex.com/d/${'a'.repeat(M)}`, '../v.mp4', 'https://ex.com/d/v.mp4', 'T', 'T'],
      ['60,000 videos at ?v under a query of 60,000 letters', `https://ex.com/p?${'a'.repeat(M)}`, '?v', 'https://ex.com/p?v', 'T', 'T'],
    ].map(([what, base, src, content, title, named]) => [what, () => {
      const got = pageVideos(base, { title, sections: [{ blocks: Array.from({ length: M }, () => ({ type: 'video', description: 'd', video: { src, thumb: true, thumbSrc: src.replace('v', 't') } })) }] });
      return [got.length, got.every((v, i) => v.content === content && v.title === (named === 'Page video' ? `Page video ${i + 1}` : named))];
    }, [M, true]]),
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(got).slice(0, 120)}, want ${j(want).slice(0, 120)}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
