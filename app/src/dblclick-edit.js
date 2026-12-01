// A double-click on a block with no words to write in (Image, Button, Video, Shape, Line, Form, Accordion, Map, Code,
// Embed, Chart, Social Links, the stand-ins) opens its Edit panel, as the toolbar's Edit does, with the focus on the
// panel's first control; Escape then closes the panel and keeps the block selected. A Text still opens its words and a
// Markdown its panel at Content (CAP-T10MD3.json). Ours, not read on the oracle for these kinds.

// What a double-click on block b does: 'write' (its words), 'markdown' (its panel at Content) or 'edit' (its Edit panel).
export const dblClickAct = (b) => (b.type === 'text' ? 'write' : b.type === 'markdown' ? 'markdown' : 'edit');

// The tab Edit opens on: the one this kind's panel last showed this session (CAP-T15EDITTAB.json), else Content for
// the kinds whose panel starts there, else Design. last: the kind to tab map; standinPanel(b): truthy when b's stand-in has one.
export function editTab(b, last, standinPanel) {
  const kept = last.get(b.standin || b.type);
  if (kept) return kept;
  const content = ['form', 'button', 'embed', 'accordion', 'image', 'social', 'map', 'markdown', 'scrolling'].includes(b.type)
    || (b.type === 'video' && !b.html) || (b.type === 'code' && b.html != null) || b.standin === 'newsletter' || standinPanel(b);
  return content ? 'Content' : 'Design';
}

// The panel's first control a key can reach, else the panel itself.
export function firstControl(panel) {
  const pick = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return [...panel.querySelectorAll(pick)].find((el) => el.getClientRects().length && !el.closest('[hidden]')) || panel;
}
