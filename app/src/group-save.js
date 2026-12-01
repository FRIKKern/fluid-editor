// Save Blocks as Section (ours, not read on the oracle): the block menu keeps the selected blocks as a saved section.
// The saved section holds copies of just those blocks, with new ids (a stack's blocks too), in the page's order. On
// desktop they move up so the top one starts on row 1, their places relative to each other kept; on the phone they
// are stacked from row 1 in their phone order, each keeping its height and columns. The section's own look (theme,
// height, gaps, background...) is copied from theirs; its rows are what the blocks need.
const copy = (x) => JSON.parse(JSON.stringify(x));

export function sectionOfBlocks(section, ids, newId) {
  const want = new Set(ids);
  const blocks = copy(section.blocks.filter((b) => want.has(b.id)));
  if (!blocks.length) return null;
  const fresh = (b) => { b.id = newId(); for (const k of b.children || []) fresh(k); };
  blocks.forEach(fresh);
  const top = Math.min(...blocks.map((b) => b.layout.desktop.area[0]));
  for (const b of blocks) {
    const a = b.layout.desktop.area;
    b.layout.desktop.area = [a[0] - top + 1, a[1], a[2] - top + 1, a[3]];
  }
  const shown = blocks.filter((b) => !b.layout.mobile.hidden);
  const order = shown.map((b, k) => [b, k]).sort(([p, i], [q, j]) => p.layout.mobile.area[0] - q.layout.mobile.area[0] || p.layout.mobile.area[1] - q.layout.mobile.area[1] || i - j);
  let row = 1;
  for (const [b] of order) {
    const a = b.layout.mobile.area, h = a[2] - a[0];
    b.layout.mobile.area = [row, a[1], row + h, a[3]];
    row += h;
  }
  const { id, blocks: _b, rows: _r, ...look } = copy(section);
  return {
    ...look,
    id: newId(),
    blocks,
    rows: { desktop: Math.max(1, ...blocks.map((b) => b.layout.desktop.area[2] - 1)), mobile: Math.max(1, row - 1) },
  };
}
