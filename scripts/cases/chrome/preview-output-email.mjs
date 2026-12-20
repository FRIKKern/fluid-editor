// U6. A mail client cannot see the editor's file paths, blobs or picture store.
import * as outputs from '../../../app/src/preview-outputs.js';
import { contrastOf } from '../../../app/src/theme-rows.js';
import { htmlAttribute } from '../../../app/src/html-attributes.js';
import { bindPreviewOutputs } from '../../../app/src/preview-output-view.js';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const refs = ['https://example.org/ferry.png', '/pier.jpg', 'blob:local', 'cid:part1'];
const images = (html) => [...html.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => [htmlAttribute(tag, 'src'), htmlAttribute(tag, 'alt')]);
const page = { sections: [{ blocks: [
  ...refs.map((src, i) => ({ type: 'image', src, alt: 'Port ' + i })),
  { type: 'image', src: png, alt: 'Original' },
  { type: 'text', html: '<p><img src="' + png + '" alt="Inline"><img src="cid:part1" alt="Route"></p>' },
  { type: 'markdown', text: '![Map](/pier.jpg)' },
  { type: 'image', src: 'data:image/svg+xml;base64,PHN2Zy8+', alt: 'Unavailable' },
  { type: 'button', label: 'Reserve', href: 'https://example.org/book' },
] }] };

export default ({ errors }) => {
  const check = (ok, why) => { if (!ok) errors.push('Email preview: ' + why); };
  const before = JSON.stringify(page);
  const bare = outputs.emailHtml(page);
  check(images(bare).length === 2 && images(bare).every(([src]) => src === png), 'no external, relative, blob, dangling cid or active image source');
  check(refs.every((_, i) => bare.includes('Port ' + i)) && bare.includes('Unavailable'), 'when bytes are missing, keep the description');
  const local = new Map(refs.map((ref) => [ref, png]));
  const preview = outputs.emailHtml(page, local);
  const names = 'Port 0,Port 1,Port 2,Port 3,Original,Inline,Route,Map';
  check(images(preview).map(([, alt]) => alt).join() === names && images(preview).every(([src]) => src === png), 'use local raster bytes for every available source');
  check(!preview.includes('svg+xml') && preview.includes('href="https://example.org/book"'), 'exclude active image data but keep action links');
  const pack = outputs.emailPackage?.(page, local);
  check(!!pack, 'mail packaging is available');
  if (pack) {
    const pics = images(pack.html), parts = new Map(pack.attachments.map((a) => ['cid:' + a.cid, a]));
    check(pics.map(([, alt]) => alt).join() === names && pics.every(([src]) => parts.has(src)), 'every picture names its own inline part');
    check(pics[3]?.[0] === 'cid:part1' && pics[6]?.[0] === 'cid:part1', 'existing CID resolves in block and inline pictures');
    check(parts.size === pack.attachments.length && parts.size === new Set(pics.map(([src]) => src)).size
      && pics[1]?.[0] === pics[7]?.[0] && pics[4]?.[0] === pics[5]?.[0], 'only referenced parts, repeated pictures share their part');
    check(pack.attachments.every((a) => a.contentType === 'image/png' && a.contentDisposition === 'inline'
      && a.encoding === 'base64' && a.content === png.split(',')[1]), 'inline attachments hold the actual image bytes');
    const second = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
    const collision = pics[0]?.[0] || 'cid:empty';
    const named = outputs.emailPackage({ sections: [{ blocks: [
      { type: 'image', src: png }, { type: 'image', src: collision }, { type: 'image', src: 'no-photo' },
    ] }] }, new Map([[collision, second], ['no-photo', 'https://example.org/never.png']]));
    const [first, last] = images(named.html);
    check(first?.[0] !== collision && last?.[0] === collision && named.attachments.length === 2
      && named.attachments[1].content === second.split(',')[1] && !named.html.includes('never.png'),
      'a generated name cannot take an existing CID or substitute an external resource');
    const missing = outputs.emailPackage(page);
    check(refs.every((src) => missing.missing.includes(src)) && images(missing.html).length === 2, 'report unresolved addresses without an external fallback');
  }
  check(before === JSON.stringify(page), 'packaging never rewrites the edited page');
  const ink = /<a [^>]*style="[^"]*color:#([0-9a-f]{6})/i.exec(preview)?.[1];
  const ratio = ink && contrastOf({ rgb: ink.match(/../g).map((pair) => parseInt(pair, 16)) }, { rgb: [255, 255, 255] }, {});
  check(ratio >= 7, 'link contrast on white is at least 7:1');
  check(/<td [^>]*font:18px\/1\.6 Georgia,serif/.test(preview) && /max-width:560px/.test(preview), 'serif body at a measure under 80 average characters');
  checkLoaded(check);
};

function checkLoaded(check) {
  const elements = new Map();
  const getElementById = (key) => {
    if (!elements.has(key)) elements.set(key, {
      dataset: {}, addEventListener(k, fn) { this[k] = fn; }, setAttribute() {}, classList: { toggle() {} },
    });
    return elements.get(key);
  };
  const stage = { ownerDocument: { getElementById }, classList: { toggle() {} } };
  const seen = [];
  const contentDocument = {
    images: refs.slice(0, 3).map((src, i) => ({
      getAttribute: () => src, complete: i !== 2, naturalWidth: 12, naturalHeight: 8,
    })),
    createElement(tag) {
      if (tag !== 'canvas') throw new Error('must not create a network image');
      return { getContext: () => ({ drawImage: (img) => seen.push(img.getAttribute('src')) }),
        toDataURL() { if (seen.at(-1) === refs[0]) throw new Error('cross-origin'); return png; } };
    },
  };
  const view = bindPreviewOutputs({ stage, frame: { contentDocument }, read: () => page, device: () => 'desktop' });
  view.preview(true);
  getElementById('bp-email').click();
  const pics = images(getElementById('preview-output').innerHTML);
  check(pics.some(([src, alt]) => src === png && alt === 'Port 1') && pics.every(([src]) => src === png)
    && !seen.includes(refs[2]), 'preview reuses a readable loaded image and skips blocked or unfinished images without fetching');
}
