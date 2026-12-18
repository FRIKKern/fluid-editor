// scripts/cases/chrome/export-pictures-linear.mjs: Export HTML with pictures (export-pictures.js liftPictures) names many
// pictures that share a name in linear time. Each picture named like an earlier one tried -2, -3, ... from -2 again, so
// time grew with the square of the pictures: 5,000 Image blocks with the Alternate Filename 'photo' took about 3 s, 20,000
// about 49 s. Each base and ending now remembers the -n it reached; every model gets the same names, files and phone copies
// as before, and throws as before.
import { isDeepStrictEqual } from 'node:util';
import { liftPictures } from '../../../app/src/export-pictures.js';
import { fileName } from '../../../app/src/page-file.js';
import { copyName, PHONE_WIDTH } from '../../../app/src/export-srcset.js';

// export-pictures.js liftPictures as main has it: what the new naming must give.
const DATA_PIC = /^data:image\/([a-z0-9.+-]+);base64,([a-z0-9+/=\s]*)$/i;
const EXT = { jpeg: 'jpg', 'svg+xml': 'svg', 'x-icon': 'ico', 'vnd.microsoft.icon': 'ico' };
function bytesOf(b64) {
  const bin = atob(b64.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function oldLift(model, slug = '') {
  const copy = JSON.parse(JSON.stringify(model));
  const byAddress = new Map(), taken = new Set(), files = [];
  const page = String(slug || model.title || 'page');
  const nameFor = (src, owner) => {
    const [, type, b64] = DATA_PIC.exec(src);
    const ext = EXT[type.toLowerCase()] || type.toLowerCase();
    const own = owner?.type === 'image' && String(owner.filename || '').replace(/\.[a-z0-9]{1,5}$/i, '').trim();
    const base = fileName(own || `${page}-${owner?.type || 'section'}`, ext).slice(0, -(ext.length + 1));
    let name = `images/${base}.${ext}`;
    for (let n = 2; taken.has(name); n++) name = `images/${base}-${n}.${ext}`;
    taken.add(name);
    files.push({ name, text: bytesOf(b64) });
    return name;
  };
  const walk = (node, owner) => {
    if (Array.isArray(node)) { node.forEach((v, i) => { node[i] = walk(v, owner); }); return node; }
    if (node && typeof node === 'object') {
      const own = typeof node.type === 'string' && typeof node.id === 'string' ? node : owner;
      for (const k of Object.keys(node)) node[k] = walk(node[k], own);
      return node;
    }
    if (typeof node !== 'string' || !DATA_PIC.test(node)) return node;
    if (!byAddress.has(node)) byAddress.set(node, nameFor(node, owner));
    return byAddress.get(node);
  };
  for (const key of ['sections', 'footer']) if (copy[key]) walk(copy[key], null);
  const phones = {};
  for (const [src, c] of Object.entries(model.phoneCopies || {})) {
    const name = byAddress.get(src), pic = typeof c?.src === 'string' && DATA_PIC.exec(c.src);
    if (!name || !pic) continue;
    const file = copyName(name, EXT[pic[1].toLowerCase()] || pic[1].toLowerCase());
    taken.add(file);
    files.push({ name: file, text: bytesOf(pic[2]), phone: PHONE_WIDTH });
    phones[name] = { src: file, width: c.width };
  }
  copy.phoneCopies = phones;
  return { model: copy, files };
}
const outcome = (fn) => { try { return { ok: fn() }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`export pictures linear: ${what}`);
  const pic = (i, type = 'png') => `data:image/${type};base64,${btoa(`p${i}`)}`;

  // 20,000 Image blocks all named 'photo', and 20,000 sections whose backgrounds are all named by page and type.
  const N = 20000;
  const fast = (what, model, last) => {
    const t = performance.now();
    const { files } = liftPictures(model, 'home');
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (files.length !== N) say(`${what}: ${files.length} files, want ${N}`);
    else if (files[0].name !== last[0] || files[N - 1].name !== last[1]) say(`${what}: named ${files[0].name} to ${files[N - 1].name}, want ${last[0]} to ${last[1]}`);
    else if (new Set(files.map((f) => f.name)).size !== N) say(`${what}: two files share a name`);
  };
  fast('20,000 Image blocks named photo', { sections: [{ id: 's', blocks: Array.from({ length: N }, (_, i) => ({ id: `b${i}`, type: 'image', filename: 'photo.png', src: pic(i) })) }] },
    ['images/photo.png', `images/photo-${N}.png`]);
  fast('20,000 section backgrounds', { sections: Array.from({ length: N }, (_, i) => ({ id: `s${i}`, type: 'section', bg: pic(i, 'jpeg'), blocks: [] })) },
    ['images/home-section.jpg', `images/home-section-${N}.jpg`]);

  // Names a base and ending meet that it never counted itself: 'photo 3' is photo-3, so the third 'photo' takes photo-4;
  // one base under two endings (b.c, c; jpeg and jpg both end .jpg) counts once per ending.
  const tricky = { sections: [{ id: 's', blocks: [
    ['photo', 'png'], ['photo 3', 'png'], ['photo', 'png'], ['photo', 'png'], ['photo 2', 'png'], ['photo', 'png'], ['photo-5', 'png'], ['photo', 'png'],
    ['a.b', 'c'], ['a', 'b.c'], ['a.b', 'c'], ['a', 'b.c'], ['a-2.b', 'c'], ['a', 'b.c'], ['a.b', 'c'], ['photo', 'jpeg'], ['photo', 'jpg'], ['photo', 'jpeg'],
  ].map(([f, type], i) => ({ id: `b${i}`, type: 'image', filename: `${f}.x`, src: pic(i, type) })) }] };
  const t1 = outcome(() => liftPictures(tricky)), t2 = outcome(() => oldLift(tricky));
  if (!isDeepStrictEqual(t1, t2)) say(`names that meet: got ${JSON.stringify(t1.ok?.files.map((f) => f.name) ?? t1)}, want ${JSON.stringify(t2.ok?.files.map((f) => f.name) ?? t2)}`);

  // Drawn models: Image blocks with names that meet in every way, other blocks, stacks, footers, a picture used twice,
  // odd types, phone copies, and data addresses atob refuses; each gives what main's liftPictures gives, or throws as it.
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed >>> 15) % n; };
  const NAMES = ['photo', 'photo 2', 'photo-3', 'Photo', 'photo.png', 'photo 2.jpg', '', '  ', 'a.b', 'a', 'a-2', 'é', 'é', '-', 'x--2', 'home image'];
  const TYPES = ['png', 'PNG', 'jpeg', 'jpg', 'svg+xml', 'x-icon', 'vnd.microsoft.icon', 'b.c', 'c', 'webp'];
  const KINDS = ['image', 'image', 'image', 'video', 'embed', 'text', undefined];
  let counted = 0, thrown = 0;
  for (let k = 0; k < 3000; k++) {
    const srcs = Array.from({ length: 1 + rnd(6) }, (_, i) => (rnd(25) ? pic(`${k}-${i}`, TYPES[rnd(TYPES.length)]) : `data:image/png;base64,${rnd(2) ? 'a=b' : 'QQ =='}`));
    const src = () => srcs[rnd(srcs.length)];
    const block = (i, deep) => {
      const b = { id: `b${i}`, ...(KINDS[rnd(KINDS.length)] !== undefined && { type: KINDS[rnd(KINDS.length)] }), filename: NAMES[rnd(NAMES.length)], src: src() };
      if (rnd(3) === 0) b.thumb = src();
      if (!deep && rnd(4) === 0) b.children = Array.from({ length: rnd(4) }, (_, j) => block(`${i}-${j}`, true));
      return b;
    };
    const section = (i) => ({ id: `s${i}`, type: 'section', ...(rnd(2) && { bg: src() }), blocks: Array.from({ length: rnd(8) }, (_, j) => block(`${i}-${j}`)) });
    const model = { title: rnd(3) ? 'Home' : '', sections: Array.from({ length: rnd(4) }, (_, i) => section(i)), ...(rnd(2) && { footer: [section('f')] }) };
    if (rnd(2)) model.phoneCopies = Object.fromEntries(srcs.filter(() => rnd(2)).map((s, i) => [s, { src: rnd(5) ? pic(`phone-${k}-${i}`, TYPES[rnd(TYPES.length)]) : 7, width: 600 }]));
    const slug = rnd(3) ? '' : 'about';
    const got = outcome(() => liftPictures(model, slug)), want = outcome(() => oldLift(model, slug));
    if (want.throws) thrown++;
    else if (want.ok.files.some((f) => /-\d+\.[^/]+$/.test(f.name) && !f.phone)) counted++;
    if (!isDeepStrictEqual(got, want)) { say(`drawn model ${k}: got ${JSON.stringify(got.ok?.files.map((f) => f.name) ?? got)}, want ${JSON.stringify(want.ok?.files.map((f) => f.name) ?? want)}`); return; }
  }
  if (counted < 500 || thrown < 50) say(`the drawn models met too few cases: ${counted} with a -n name, ${thrown} that throw`);
  // The model given is never changed.
  const kept = { sections: [{ id: 's', blocks: [{ id: 'b', type: 'image', filename: 'photo', src: pic(1) }, { id: 'c', type: 'image', filename: 'photo', src: pic(2) }] }] };
  const before = JSON.stringify(kept);
  liftPictures(kept);
  if (JSON.stringify(kept) !== before) say('the model given was changed');
};
