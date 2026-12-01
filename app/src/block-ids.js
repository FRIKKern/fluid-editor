// A copied block gets the id it is given; each child in it gets that id with its place after it,
// so no id in the copy matches its source's or another copy's (S3.json children).
export function renewIds(block, id) {
  block.id = id;
  delete block.locked; // a copy comes unlocked (block-lock.js)
  (block.children || []).forEach((c, n) => renewIds(c, `${id}-${n}`));
  return block;
}

// A copied section (Duplicate Section, a Saved section, one from Other Pages, Copy to Page) gets a new id, its blocks new
// ids, and a free Anchor Link: 'about' on a page that has it becomes 'about-2', then 'about-3', so #about still reaches
// the first section and the page never has two elements with one id (anchorClash, link-suggest.js).
export function copySectionIds(section, sections, newId) {
  section.id = newId();
  delete section.locked; // a copy comes unlocked (section-lock.js)
  for (const b of section.blocks || []) renewIds(b, `yui_copy_${newId()}`);
  if (section.anchor) {
    const taken = new Set(sections.map((s) => s.anchor).filter(Boolean));
    if (taken.has(section.anchor)) {
      let n = 2;
      while (taken.has(`${section.anchor}-${n}`)) n++;
      section.anchor = `${section.anchor}-${n}`;
    }
  }
  return section;
}
