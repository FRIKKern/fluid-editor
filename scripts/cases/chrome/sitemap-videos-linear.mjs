// scripts/cases/chrome/sitemap-videos-linear.mjs: Export Site's video sitemap (sitemap-videos.js) reads a long site
// address and a page of many videos in linear time. The address lost its trailing slashes with /\/+$/, which retried at
// each slash of a run not at its end: 100,000 slashes before a letter took seconds. And each video with no description
// of its own read the whole page again for the page's description, so a page of n such videos read itself n times:
// 20,000 videos took seconds. Every address and every video reads as before.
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

  const N = 100000, slashes = `https://ex.com/${'/'.repeat(N)}a`;
  const many = { title: 'Many', sections: [{ blocks: [...Array.from({ length: 20000 }, (_, i) => video(i)), { type: 'text', html: '<p>Our page</p>' }] }] };
  for (const [what, read, want] of [
    ['an address of 100,000 slashes before a letter', () => where(slashes), [[`https://ex.com/${'/'.repeat(N)}a/videos/a.mp4`, `https://ex.com/${'/'.repeat(N)}a/images/a.jpg`]]],
    ['an address ending in 100,000 slashes', () => where(`https://ex.com/sub${'/'.repeat(N)}`), [['https://ex.com/sub/videos/a.mp4', 'https://ex.com/sub/images/a.jpg']]],
    ['a page of 20,000 videos with no description', () => {
      const got = pageVideos('https://ex.com', many);
      return [got.length, got.every((v, i) => v.title === 'Many' && v.description === 'Our page' && v.content === `https://ex.com/v${i}.mp4` && v.thumb === `https://ex.com/t${i}.jpg`)];
    }, [20000, true]],
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(got).slice(0, 120)}, want ${j(want).slice(0, 120)}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
