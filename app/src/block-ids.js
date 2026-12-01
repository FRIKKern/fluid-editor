// A copied block gets the id it is given; each child in it gets that id with its place after it,
// so no id in the copy matches its source's or another copy's (S3.json children).
export function renewIds(block, id) {
  block.id = id;
  delete block.locked; // a copy comes unlocked (block-lock.js)
  (block.children || []).forEach((c, n) => renewIds(c, `${id}-${n}`));
  return block;
}
