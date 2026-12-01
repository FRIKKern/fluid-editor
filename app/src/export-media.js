// Export HTML puts each uploaded video inside the file. An upload is kept as a blob: address of the editor's tab, which
// means nothing in a file opened from disk; embedMedia reads it back while the tab still holds it and writes it as a
// data: address of its own type. A blob that cannot be read any more, or a clip over 50 MB, is left out: its block gets
// no src (the empty video look) and is listed. `read(src)` resolves to a Blob; the editor passes fetch, a check fakes it.
export const MAX_EMBED_BYTES = 50 * 1024 * 1024;

async function dataUrl(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return `data:${blob.type || 'video/mp4'};base64,${btoa(bin)}`;
}

// Every Video block of the page and its footer, a stack's children too.
function videoBlocks(model) {
  const out = [];
  const walk = (blocks) => { for (const b of blocks || []) { if (b.type === 'video' && b.video) out.push(b); walk(b.children); } };
  for (const s of [...(model.sections || []), ...(model.footer || [])]) walk(s.blocks);
  return out;
}

// A copy of the model with its blob: videos inside it, and the blocks it left out ({ id, name }). The model is untouched.
export async function embedMedia(model, read) {
  const copy = JSON.parse(JSON.stringify(model));
  const left = [];
  for (const b of videoBlocks(copy)) {
    const v = b.video;
    if (!String(v.src || '').startsWith('blob:')) continue;
    let src = null;
    try {
      const blob = await read(v.src);
      if (blob && blob.size <= MAX_EMBED_BYTES) src = await dataUrl(blob);
    } catch { src = null; }
    if (src) v.src = src;
    else { delete v.src; left.push({ id: b.id, name: v.name || '' }); }
  }
  return { model: copy, left };
}

// The words after 'Exported about.html' when a video stayed out.
export const leftOutNote = (left) => (left.length ? `; ${left.length} video${left.length === 1 ? '' : 's'} could not be put in the file: upload ${left.length === 1 ? 'it' : 'them'} again` : '');
