// The block menu's Select All <kind> row (ours, not read on the oracle): every block of the right-pressed block's kind
// that shows in this layout in its section, as a group, as Cmd+A picks all kinds (select-all.js). The kind is the one
// Layers shows (a stand-in by its label). Blocks hidden in this layout and a stack's children stay out. No undo step.

// The ids of the section's shown blocks of bid's kind, bid first; empty when bid is not one of them.
export function sameKind(section, bid, view, kindOf) {
  const shown = (section?.blocks || []).filter((b) => b.layout?.[view] && !b.layout[view].hidden);
  const me = shown.find((b) => b.id === bid);
  if (!me) return [];
  const kind = kindOf(me);
  return [bid, ...shown.filter((b) => b.id !== bid && kindOf(b) === kind).map((b) => b.id)];
}

// Kinds a reader counts in the plural; the rest read 'Text Blocks', 'Audio Blocks', 'Social Links Blocks'.
const COUNTED = new Set(['Image', 'Button', 'Video', 'Form', 'Accordion', 'Shape', 'Line', 'Product', 'Pricing Plan', 'Donation', 'Quote', 'Calendar', 'Map', 'Menu', 'Chart', 'Embed', 'Search Field', 'Page Link', 'Tag Cloud', 'Archive']);
export const selectKindLabel = (kind) => `Select All ${COUNTED.has(kind) ? `${kind}s` : `${kind} Blocks`}`;
