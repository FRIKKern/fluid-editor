// Download in an image block's Content tab (block-panel.js): the browser saves the block's current picture, the one any
// Edit image save left in the page model. The file is named from the Alternate Filename (its own extension dropped, since
// Replace stores the original file's name but keeps a webp copy), else "image", with the extension of the picture's type.

const EXT = { 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/x-icon': 'ico' };
// The extension for a picture type: image/webp → webp, image/jpeg → jpg; null for anything that is not a picture.
export const pictureExt = (type) => {
  const t = String(type || '').toLowerCase().split(';')[0].trim();
  if (!/^image\/[a-z0-9.+-]+$/.test(t)) return null;
  return EXT[t] || t.slice(6).replace(/^x-/, '').replace(/\+.*$/, '');
};

// The file name: the Alternate Filename without its extension and without the characters a file name cannot hold.
// The ends are trimmed of spaces, dots and dashes by a walk in from each side: /[\s.-]+$/ is retried by V8 at every
// character of a run, so a name of 80,000 dashes or spaces between two letters took about 11 s.
const EDGE = /[\s.-]/;
export const pictureName = (filename, ext) => {
  const name = String(filename || '').normalize('NFC').replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[/\\:*?"<>|\u0000-\u001f]+/g, '-');
  let i = 0, j = name.length;
  while (i < j && EDGE.test(name[i])) i++;
  while (j > i && EDGE.test(name[j - 1])) j--;
  const base = name.slice(i, j);
  return `${base || 'image'}.${ext}`;
};

// Saves the picture at src as a file. A data URL is the link's own href; any other address is read into a blob first.
// Returns the file name, or null when the picture cannot be read.
export async function downloadPicture(src, filename) {
  let href = '', type = '', blob = null;
  // A data URL is one with a comma after its type. /^data:([^,;]*)[^,]*,/ backtracked over a URL with no comma, so 40,000
  // letters took about 2 s. The comma is now checked first and the type read alone.
  const url = `${src || ''}`;
  const m = url.includes(',') ? /^data:([^,;]*)/i.exec(url) : null;
  if (m) { href = src; type = m[1]; }
  else if (src) {
    blob = await fetch(src).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
    if (blob) { type = blob.type; href = URL.createObjectURL(blob); }
  }
  const ext = href && pictureExt(type);
  if (!ext) { if (blob) URL.revokeObjectURL(href); return null; }
  const a = document.createElement('a');
  a.href = href;
  a.download = pictureName(filename, ext);
  a.click();
  if (blob) setTimeout(() => URL.revokeObjectURL(href), 1000);
  return a.download;
}
