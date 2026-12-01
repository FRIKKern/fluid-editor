// Check Page's Phones rows (ours, not read on the oracle): what goes wrong on a phone only. Two shown blocks whose Mobile
// places overlap ('Overlaps Image 2 on phones'), unless they overlap on desktop too, where the layering is meant; a block
// hidden on desktop and on phones, so nobody sees it ('Hidden in both views'); and a block whose phone place ends below
// the section's phone rows ('Cut off on phones'). A Button, Social Links or linked Image too small or too close to tap at
// the picked phone width comes from phone-tap.js. Only a section's own blocks count: a stack's children have no place of
// their own. Each row carries view: 'mobile', so pressing it opens Mobile view (page-check.js). Pure: no DOM is read.
import { sectionName } from './section-outline.js';
import { tapIssues } from './phone-tap.js';

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const over = (a, b) => !!a && !!b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;

// The rows: { sid, bid, what, where, block, tab: null, field: null, view: 'mobile' }, section by section, top to bottom.
// width: the phone width the tap sizes are read at, 375 px when none is picked.
export function phoneIssues(model, words, width = 375) {
  const out = [];
  for (const s of model.sections || []) {
    let where = null;
    const row = (b, what) => out.push({ sid: s.id, bid: b.id, what, where: where ??= sectionName(s, words), block: kind(b), tab: null, field: null, view: 'mobile' });
    const blocks = [...(s.blocks || [])].filter((b) => b.layout?.mobile).sort((a, b) => {
      const p = a.layout.mobile.area || [0, 0], q = b.layout.mobile.area || [0, 0];
      return p[0] - q[0] || p[1] - q[1];
    });
    const rows = s.rows?.mobile, taps = tapIssues(s, width, (o) => nameOf(s, o), blocks);
    blocks.forEach((b, k) => {
      const m = b.layout.mobile, d = b.layout.desktop || {};
      if (m.hidden && d.hidden) { row(b, 'Hidden in both views'); return; }
      if (m.hidden || !m.area) return;
      const hit = blocks.slice(0, k).find((o) => !o.layout.mobile.hidden && over(o.layout.mobile.area, m.area) && !over(o.layout.desktop?.area, d.area));
      if (hit) row(b, `Overlaps ${nameOf(s, hit)} on phones`);
      if (rows && m.area[2] > rows + 1) row(b, 'Cut off on phones');
      for (const t of taps) if (t.block === b) row(b, t.what);
    });
  }
  return out;
}
