// scripts/cases/chrome/video-schema-linear.mjs: the page's videos in its structured data (video-schema.js videoSchema)
// read a page of many videos in linear time. Each video with no description of its own took the page's, copying the
// page's sections and reading them all again at each video, and each with no title of its own made the page title
// one-spaced again: 3,000 such videos between 3,000 Text blocks with no paragraph took about 9 s, 20,000 after one
// paragraph about 7 s, and 40,000 untitled ones under a title of 100,000 spaces about 2.5 s. Every video reads as before:
// videoSchema gives what videoItem gives for each video in turn, as it did.
import { videoBlocks, videoItem, videoSchema } from '../../../app/src/video-schema.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`video schema linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const run = (f) => { try { return j(f()); } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };
  // What videoSchema gave on main: each video in page order through videoItem, numbered among those kept.
  const oneByOne = (model, at) => {
    const out = [];
    for (const b of videoBlocks(model)) { const v = videoItem(b, model, out.length + 1, at); if (v) out.push(v); }
    return out;
  };
  const fast = (what, run, check) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    check(got);
  };
  const yt = (i) => ({ type: 'embed', embedUrl: `https://www.youtube.com/watch?v=abcdefghij${i % 10}` });
  const still = 'https://img.youtube.com/vi/abcdefghij0/hqdefault.jpg';

  const mixed = [];
  for (let i = 0; i < 3000; i++) mixed.push({ type: 'text', html: '<h2>Our work</h2>' }, yt(i));
  fast('3,000 videos between 3,000 Text blocks with no paragraph', () => videoSchema({ title: 'Home', sections: [{ blocks: mixed }] }, 0), (got) => {
    if (got.length !== 3000) say(`the mixed page lists ${got.length} videos, want 3000`);
    if (j(got[2999]) !== j({ '@type': 'VideoObject', name: 'Home video 3000', thumbnailUrl: 'https://img.youtube.com/vi/abcdefghij9/hqdefault.jpg', embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghij9', uploadDate: '1970-01-01T00:00:00.000Z' })) say(`the mixed page's last video is ${j(got[2999])}`);
  });
  fast('20,000 videos after one paragraph', () => videoSchema({ title: ' Our  page ', sections: [{ blocks: [{ type: 'text', html: '<p>Hello <b>there</b></p>' }, ...Array.from({ length: 20000 }, (_, i) => yt(i))] }] }, 0), (got) => {
    const names = new Set(got.map((v) => `${v.name.replace(/\d+$/, 'n')}|${v.description}`));
    if (got.length !== 20000 || j([...names]) !== j(['Our page video n|Hello there'])) say(`20,000 videos read ${got.length}, ${j([...names])}`);
  });
  fast('40,000 untitled videos under a title of 100,000 spaces', () => videoSchema({ title: `${' '.repeat(100000)}Clips`, sections: [{ blocks: Array.from({ length: 40000 }, (_, i) => ({ ...yt(i), description: 'Ours' })) }] }, 0), (got) => {
    if (got.length !== 40000 || got[39999].name !== 'Clips video 40000' || got[0].description !== 'Ours') say(`the untitled videos read ${got.length}, ${j(got.at(-1))}`);
  });

  // Exact answers: own titles and descriptions win; the page's description and title are the same at each video.
  const page = { title: '  Our\n page ', description: '', sections: [
    { blocks: [{ type: 'text', html: '<p>First line<br>second</p>' }, yt(0), { ...yt(0), title: 'Own', description: ' Own  words ' }] },
    { hidden: true, blocks: [yt(0)] },
    { blocks: [{ type: 'stack', children: [yt(0), null, { type: 'video', video: { src: 'https://ex.com/v.mp4', length: '1:05' } }] }] },
  ] };
  const want = [
    { '@type': 'VideoObject', name: 'Our page video 1', description: 'First line; second', thumbnailUrl: still, embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghij0' },
    { '@type': 'VideoObject', name: 'Own', description: 'Own words', thumbnailUrl: still, embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghij0' },
    { '@type': 'VideoObject', name: 'Our page video 3', description: 'First line; second', thumbnailUrl: still, embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghij0' },
    { '@type': 'VideoObject', name: 'Our page video 4', description: 'First line; second', contentUrl: 'https://ex.com/v.mp4', duration: 'PT1M5S' },
  ];
  if (j(videoSchema(page, NaN)) !== j(want)) say(`the page's videos are ${j(videoSchema(page, NaN))}`);
  if (j(videoSchema({ title: '', sections: [{ blocks: [{ type: 'video', video: { src: 'https://ex.com/v.mp4' } }] }] }, NaN)) !== '[]') say('a video with neither a thumbnail nor a description is listed');
  if (j(videoSchema({ sections: [{ blocks: [yt(0)] }] }, NaN).map((v) => v.name)) !== j(['Page video 1'])) say('a page with no title does not name its video Page video 1');

  // A title or description that throws when read throws as before, at the first video that reads it; a Symbol title reads as text.
  const bad = { toString() { throw new RangeError('unread'); } };
  for (const [what, model] of [
    ['a page title that throws', { title: bad, sections: [{ blocks: [yt(0), yt(1)] }] }],
    ['a paragraph that throws', { title: 'T', sections: [{ blocks: [yt(0), { type: 'text', html: bad }] }] }],
    ['sections that throw', { title: 'T', get sections() { throw new TypeError('no sections'); } }],
    ['a Symbol title', { title: Symbol('t'), sections: [{ blocks: [yt(0), yt(1)] }] }],
    ['a String object title', { title: new String(' A  b '), sections: [{ blocks: [yt(0)] }] }],
    ['no model', undefined], ['a number', 5],
  ]) {
    const got = run(() => videoSchema(model, 0)), was = run(() => oneByOne(model, 0));
    if (got !== was) say(`${what}: ${got.slice(0, 160)}, want ${was.slice(0, 160)}`);
  }
  if (run(() => videoSchema({ title: bad, sections: [{ blocks: [yt(0)] }] }, 0)) !== 'throws RangeError: unread') say('a page title that throws no longer throws');
  if (!run(() => videoSchema({ title: Symbol('t'), sections: [{ blocks: [yt(0)] }] }, 0)).includes('"Symbol(t) video 1"')) say('a Symbol title no longer reads as text');

  // 2,000 seeded random pages read as videoItem reads each video in turn.
  const mulberry32 = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const r = mulberry32(81), pick = (a) => a[Math.floor(r() * a.length)];
  const words = () => pick(['', ' ', 'Hi', ' a  b ', 'x'.repeat(200), '\n', 'ade@ex.com', '{year}', '&amp;', null, undefined, 5, Symbol('s'), new String('S')]);
  const html = () => pick(['<p>Hello <b>there</b></p>', '<h2>Head</h2>', '<p>one<br>two</p><p>three</p>', `<p>${'word '.repeat(60)}</p>`, '', '<p>mail ade@ex.com</p>', '<p>{year} {site}</p>', '<p></p>', null]);
  const urls = ['https://www.youtube.com/watch?v=abcdefghijk', 'https://youtu.be/abcdefghijk', 'https://vimeo.com/12345', 'https://ex.com/v.mp4', 'data:video/mp4;base64,AA', 'not a url', 'javascript:1', '', null, ' https://ex.com/a.mp4 '];
  const block = (d) => {
    const k = r();
    if (k < 0.25) return { type: 'text', html: html(), hidden: r() < 0.1 || undefined };
    if (k < 0.5) return { type: 'video', html: r() < 0.1 ? '<x>' : undefined, title: words(), description: r() < 0.5 ? undefined : words(),
      video: r() < 0.1 ? null : { src: pick(urls), thumb: r() < 0.5, thumbSrc: pick(urls), length: pick(['1:05', '62', '', 'abc', 3725, null]), start: pick([0, 5, -1, undefined]), end: pick([0, 30, 99999, undefined]) } };
    if (k < 0.7) return { type: 'embed', embedAs: r() < 0.1 ? 'code' : undefined, embedUrl: pick(urls), embedThumb: r() < 0.3, embedThumbSrc: pick(urls), title: words(), description: r() < 0.6 ? undefined : words() };
    if (k < 0.8 && d < 3) return { type: 'stack', children: Array.from({ length: Math.floor(r() * 4) }, () => block(d + 1)) };
    return pick([null, 7, { type: 'image' }]);
  };
  let differ = 0, listed = 0;
  for (let i = 0; i < 2000; i++) {
    const model = r() < 0.02 ? pick([null, undefined, 5, 'x', {}]) : {
      title: words(), description: r() < 0.2 ? words() : undefined, header: { title: 'Site' },
      sections: r() < 0.05 ? 'none' : Array.from({ length: Math.floor(r() * 4) }, () => (r() < 0.1 ? null : {
        hidden: r() < 0.1, hideMobile: r() < 0.2, hideDesktop: r() < 0.2, blocks: r() < 0.05 ? null : Array.from({ length: Math.floor(r() * 7) }, () => block(0)),
      })),
    };
    const at = pick([0, 1.7e12, NaN, undefined]);
    const got = run(() => videoSchema(model, at)), was = run(() => oneByOne(model, at));
    if (got !== was && differ++ < 3) say(`random page ${i}: ${got.slice(0, 160)}, want ${was.slice(0, 160)}`);
    if (got !== '[]') listed++;
  }
  if (listed < 400) say(`only ${listed} of 2,000 random pages list videos`);
};
