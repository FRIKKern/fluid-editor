// Export HTML with pictures (.zip) (the developer menu, under Export HTML; ours, not read on the oracle): the page as
// one .html beside an images folder. Every picture the model holds as a base64 data: address (Image blocks, section
// backgrounds, video and Embed thumbnails, a stack's children too) becomes a file there, and the page points at it.
// An Image block's file takes its Alternate Filename; any other picture is named by its page and block, as
// about-image.webp. A name met twice gets -2, -3; one picture used twice is one file. A picture's phone copy
// (model.phoneCopies, export-srcset.js) is a file beside it, as team-photo-1200.jpg.
import { exportHtmlFile } from './render.js';
import { fileName } from './page-file.js';
import { copyName, PHONE_WIDTH } from './export-srcset.js';

const DATA_PIC = /^data:image\/([a-z0-9.+-]+);base64,([a-z0-9+/=\s]*)$/i;
const EXT = { jpeg: 'jpg', 'svg+xml': 'svg', 'x-icon': 'ico', 'vnd.microsoft.icon': 'ico' };

function bytesOf(b64) {
  const bin = atob(b64.replace(/\s+/g, ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// A copy of the model whose data: pictures point at images/<name>, and the files [{ name, text: bytes }]. The model is untouched.
export function liftPictures(model, slug = '') {
  const copy = JSON.parse(JSON.stringify(model));
  const byAddress = new Map(), taken = new Set(), files = [];
  // The -n to try first for each base and ending: every lower one is taken, and taken only grows, so a name met many
  // times costs one step each, not a walk from -2 again (20,000 pictures named alike took 49 s). The key starts with the
  // ending, which never holds a '/', so two pairs never share a key.
  const nextN = new Map();
  const page = String(slug || model.title || 'page');
  const nameFor = (src, owner) => {
    const [, type, b64] = DATA_PIC.exec(src);
    const ext = EXT[type.toLowerCase()] || type.toLowerCase();
    const own = owner?.type === 'image' && String(owner.filename || '').replace(/\.[a-z0-9]{1,5}$/i, '').trim();
    const base = fileName(own || `${page}-${owner?.type || 'section'}`, ext).slice(0, -(ext.length + 1));
    let name = `images/${base}.${ext}`;
    if (taken.has(name)) {
      const key = `${ext}/${base}`;
      let n = nextN.get(key) ?? 2;
      for (name = `images/${base}-${n}.${ext}`; taken.has(name); n++, name = `images/${base}-${n}.${ext}`);
      nextN.set(key, n + 1);
    }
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

// The zip's files: the page as Export HTML renders it (named by its title), then its pictures.
export function exportFiles(model, siteCss, slug = '') {
  const { model: out, files } = liftPictures(model, slug ?? 'home');
  return [exportHtmlFile(out, siteCss, slug), ...files];
}
