import { layoutsPickTop } from '../../../app/src/section-layouts.js';

export default function ({ errors }) {
  // Scrolling a later section has pinned the panel to the viewport top.
  const top = layoutsPickTop({ first: false, top: 0, low: -165, high: -112 });
  if (top !== 0) errors.push(`View Layouts pick on a scrolled second section: panel top ${top}, want 0`);
}
