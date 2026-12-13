// A double-click on a block with no words to write in (Image, Button, Video, Shape, Line, Form, Accordion, Map, Code,
// Embed, Chart, Social Links, the stand-ins) opens its Edit panel, as the toolbar's Edit does, with the focus on the
// panel's first control; Escape then closes the panel and keeps the block selected. A Text still opens its words and a
// Markdown its panel at Content (CAP-T10MD3.json). Ours, not read on the oracle for these kinds.

// What a double-click on block b does: 'write' (its words), 'markdown' (its panel at Content) or 'edit' (its Edit panel).
export const dblClickAct = (b) => (b.type === 'text' ? 'write' : b.type === 'markdown' ? 'markdown' : 'edit');

import { standinTabs } from './standin-panels.js';

// The key a kind's last tab is kept under: a panel stand-in's name (Donation, Menu, Scheduling… are all type shape, and
// their tabs differ), else its stand-in, else its type.
export const tabKey = (b, standinPanel) => standinPanel(b) || b.standin || b.type;

// The tab Edit opens on: the one this kind's panel last showed this session (CAP-T15EDITTAB.json), else Content for
// the kinds whose panel starts there, else Design. last: the kind to tab map; standinPanel(b): b's stand-in panel name, or
// null. A kept tab this block's panel doesn't have (a stand-in without Design or Formatting Help) is not used, so Edit
// never opens on a tab with nothing to draw.
export function editTab(b, last, standinPanel) {
  const name = standinPanel(b);
  const kept = last.get(tabKey(b, standinPanel));
  if (kept && (!name || standinTabs(name).includes(kept))) return kept;
  const content = ['form', 'button', 'embed', 'accordion', 'image', 'social', 'map', 'markdown', 'scrolling'].includes(b.type)
    || (b.type === 'video' && !b.html) || (b.type === 'code' && b.html != null) || b.standin === 'newsletter' || standinPanel(b);
  return content ? 'Content' : 'Design';
}

// The panel's first control a key can reach, else the panel itself.
export function firstControl(panel) {
  const pick = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return [...panel.querySelectorAll(pick)].find((el) => el.getClientRects().length && !el.closest('[hidden]')) || panel;
}
