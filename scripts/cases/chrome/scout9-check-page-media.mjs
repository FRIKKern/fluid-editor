// scripts/cases/chrome/scout9-check-page-media.mjs: Check Page's rows for blocks that publish as a blank gap or as starter
// words (page-check.js; scout 9, slice 11), the empty and wrong states each way: a Video with no clip, an Embed with nothing
// in it (no link, a link that is no player, Code Snippet with no code), a Code block still saying its starter (spaces
// round it too) and a Map with no address get a row naming the block and its section, with the field that fixes it; a Video
// with a clip or with code, an Embed with a player link or with code, edited Code, and a Map with only a name or only a
// city get none. The browser half (keys, the field focused) is scripts/cases/chrome-check/scout9-check-page-media.mjs.
import { pageIssues } from '../../../app/src/page-check.js';
import { words } from '../../../app/src/section-layouts.js';
import { CODE_STARTER } from '../../../app/src/code-detect.js';

const MINE = new Set(['Video with no clip', 'Embed with nothing in it', 'Code block still says Hello, World!', 'Map with no address']);

export default ({ errors }) => {
  const blocks = [
    ['v-empty', { type: 'video' }],
    ['v-clip', { type: 'video', video: { src: 'data:video/mp4;base64,AAAA', name: 'a.mp4' } }],
    ['v-html', { type: 'video', html: '<iframe src="https://example.com/v"></iframe>' }],
    ['e-empty', { type: 'embed' }],
    ['e-bad', { type: 'embed', embedUrl: 'https://example.com/not-a-player', embedInvalid: true }],
    ['e-yt', { type: 'embed', embedUrl: 'https://www.youtube.com/watch?v=abcdefghijk' }],
    ['e-code-empty', { type: 'embed', embedAs: 'code', embedUrl: 'https://www.youtube.com/watch?v=abcdefghijk' }],
    ['e-code', { type: 'embed', embedAs: 'code', html: '<p>Hi</p>' }],
    ['c-starter', { type: 'code', html: CODE_STARTER }],
    ['c-spaced', { type: 'code', html: `\n  ${CODE_STARTER}  \n` }],
    ['c-edited', { type: 'code', html: '<p>Hello, Oslo!</p>' }],
    ['m-empty', { type: 'map' }],
    ['m-blank', { type: 'map', mapName: '  ', mapAddress: '' }],
    ['m-name', { type: 'map', mapName: 'Harbor Cafe' }],
    ['m-city', { type: 'map', mapCity: 'Oslo' }],
  ];
  const model = { sections: blocks.map(([id, b], i) => ({ id: `s${i}`, name: `Section ${id}`, rows: { desktop: 8, mobile: 8 },
    blocks: [{ id, ...b, layout: { desktop: { area: [1, 1, 3, 3] }, mobile: { area: [1, 1, 3, 3] } } }] })) };
  const got = pageIssues(model, words, { pages: [], sizeOf: () => 10, phoneWidth: 375 }).filter((r) => MINE.has(r.what))
    .map(({ bid, what, where, block, tab, field }) => [bid, what, where, block, tab, field]);
  const want = [
    ['v-empty', 'Video with no clip', 'Section v-empty', 'Video', 'Content', '[data-video-act="add"]'],
    ['e-empty', 'Embed with nothing in it', 'Section e-empty', 'Embed', 'Content', 'input[data-content="embedUrl"]'],
    ['e-bad', 'Embed with nothing in it', 'Section e-bad', 'Embed', 'Content', 'input[data-content="embedUrl"]'],
    ['e-code-empty', 'Embed with nothing in it', 'Section e-code-empty', 'Embed', 'Content', '[data-embed="data"]'],
    ['c-starter', 'Code block still says Hello, World!', 'Section c-starter', 'Code', 'Content', 'textarea[data-content="code"]'],
    ['c-spaced', 'Code block still says Hello, World!', 'Section c-spaced', 'Code', 'Content', 'textarea[data-content="code"]'],
    ['m-empty', 'Map with no address', 'Section m-empty', 'Map', 'Content', 'input[data-content="mapAddress"]'],
    ['m-blank', 'Map with no address', 'Section m-blank', 'Map', 'Content', 'input[data-content="mapAddress"]'],
  ];
  if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`Check Page media rows:\n got  ${JSON.stringify(got)}\n want ${JSON.stringify(want)}`);
};
