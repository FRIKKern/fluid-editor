// scripts/cases/chrome/image-download-name-runs.mjs: an Image block's Download (image-download.js) names its file and
// reads a data URL in one pass. The name's ends were trimmed with /^[\s.-]+|[\s.-]+$/g, which V8 retries at every
// character of a run, so an Alternate Filename of 100,000 spaces, dashes or dots between two letters took 5 to 6 s; a
// data URL was read with /^data:([^,;]*)[^,]*,/, which backtracked over one with no comma, 100,000 letters in about 4 s.
// Every name and every data URL reads as before.
import { pictureName, pictureExt, downloadPicture } from '../../../app/src/image-download.js';

export default async ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`image download names: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = async (what, read, want) => {
    const t = performance.now();
    const got = await read();
    const ms = performance.now() - t;
    if (ms > 250) errors.push(`image download names: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const keep = { fetch: globalThis.fetch, document: globalThis.document, create: URL.createObjectURL, revoke: URL.revokeObjectURL };
  const saved = [];
  globalThis.fetch = async (src) => (src === 'ok.webp' ? { ok: true, blob: async () => ({ type: 'image/webp' }) } : { ok: false });
  globalThis.document = { createElement: () => ({ click() { saved.push([this.href, this.download]); } }) };
  URL.createObjectURL = () => 'blob:picture';
  URL.revokeObjectURL = () => {};
  try {
    const run = (c) => c.repeat(100000);
    await fast('100,000 spaces between two letters', () => pictureName(`a${run(' ')}b`, 'jpg'), `a${run(' ')}b.jpg`);
    await fast('100,000 dashes between two letters', () => pictureName(`a${run('-')}b`, 'png'), `a${run('-')}b.png`);
    await fast('100,000 dots before a file type', () => pictureName(`a${run('.')}b.jpg`, 'webp'), `a${run('.')}b.webp`);
    await fast('100,000 spaces and slashes, each slash a dash', () => pictureName(`x${run(' /')}y`, 'svg'), `x${run(' -')}y.svg`);
    await fast('100,000 spaces at both ends', () => pictureName(`${run(' ')}fjord${run('-')}`, 'jpg'), 'fjord.jpg');
    await fast('a name of only 100,000 dots and dashes', () => pictureName(run('.-'), 'gif'), 'image.gif');
    await fast('a data URL of 100,000 letters with no comma', () => downloadPicture(`data:${run('a')}`, 'x'), null);
    await fast('a data URL of 100,000 semicolons with no comma', () => downloadPicture(`data:image/png${run(';')}`, 'x'), null);
    await fast('a data URL with its comma after 100,000 letters', () => downloadPicture(`data:image/png;${run('a')},AAA`, 'big'), 'big.png');

    same('names read as before', [
      ['sunset-over-oslo.jpg', 'jpg'], ['  ..Fjord (2).JPEG', 'jpg'], ['a/b\\c:d*e?f"g<h>i|j', 'png'], ['tab\there', 'png'],
      ['.hidden', 'png'], ['---', 'webp'], ['', 'png'], [undefined, 'jpg'], [null, 'svg'], ['Café  ', 'jpg'],
      ['ends.with.dot.', 'jpg'], ['photo.toolong', 'jpg'], ['　Hav﻿', 'png'], ['x\u0001y', 'gif'],
    ].map(([n, e]) => pictureName(n, e)), [
      'sunset-over-oslo.jpg', 'Fjord (2).jpg', 'a-b-c-d-e-f-g-h-i-j.png', 'tab-here.png',
      'hidden.png', 'image.webp', 'image.png', 'image.jpg', 'image.svg', 'Café.jpg',
      'ends.with.dot.jpg', 'photo.toolong.jpg', 'Hav.png', 'x-y.gif',
    ]);
    same('picture types read as before', ['image/jpeg', 'IMAGE/PNG; q=1', 'image/svg+xml', 'image/x-icon', 'image/x-portable-bitmap', 'image/', 'text/plain', '']
      .map(pictureExt), ['jpg', 'png', 'svg', 'ico', 'portable-bitmap', null, null, null]);
    const got = [];
    for (const [src, name] of [
      ['data:image/png;base64,AAA', 'a.jpg'], ['DATA:image/svg+xml,<svg/>', ' -x- '], ['data:,x', 'n'], ['data:text/plain,x', 'n'],
      ['data:image/gif', 'n'], ['data:image/jpeg;x;y,z', '...'], ['xdata:image/png,a', 'n'], ['ok.webp', 'Fjord'], ['', 'n'], [null, 'n'],
    ]) got.push(await downloadPicture(src, name));
    same('downloads read as before', got, ['a.png', 'x.svg', null, null, null, 'image.jpg', null, 'Fjord.webp', null, null]);
    same('the link saved for each download', saved.map(([href, name]) => [href.slice(0, 26), name]), [
      ['data:image/png;' + 'a'.repeat(11), 'big.png'], ['data:image/png;base64,AAA', 'a.png'], ['DATA:image/svg+xml,<svg/>', 'x.svg'], ['data:image/jpeg;x;y,z', 'image.jpg'], ['blob:picture', 'Fjord.webp'],
    ]);
  } finally {
    globalThis.fetch = keep.fetch;
    if (keep.document === undefined) delete globalThis.document; else globalThis.document = keep.document;
    URL.createObjectURL = keep.create;
    URL.revokeObjectURL = keep.revoke;
  }
};
