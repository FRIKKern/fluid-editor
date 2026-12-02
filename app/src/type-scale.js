// Type scale (ours): Site Styles' Headings has a Scale list in its Size group, under Heading 4 so the read rows keep
// their places (CAP-SITESTYLEROWS.json headings). A pick keeps Heading 4 and sets
// Heading 3, 2 and 1 to it times the ratio, its square and its cube, rounded to 0.1 rem and held inside the
// sliders' 0.1 to 10. The list shows the ratio the four sizes follow (within 0.05 rem), else None.
export const SCALES = [['Minor Third', 1.2], ['Major Third', 1.25], ['Perfect Fourth', 1.333], ['Augmented Fourth', 1.414], ['Perfect Fifth', 1.5], ['Golden Ratio', 1.618]];
const label = (name, r) => `${name} (${r})`;
const clamp = (x) => Math.min(10, Math.max(0.1, Math.round(x * 10) / 10));

// Heading 3, 2 and 1 from Heading 4 by the ratio.
export const scaled = (s4, ratio) => ({ s3: clamp(s4 * ratio), s2: clamp(s4 * ratio ** 2), s1: clamp(s4 * ratio ** 3) });

// The name of the scale the four sizes { s1, s2, s3, s4 } follow, or None.
export function scaleOf(sizes) {
  const hit = SCALES.find(([, r]) => { const w = scaled(sizes.s4, r); return ['s3', 's2', 's1'].every((k) => Math.abs(w[k] - sizes[k]) <= 0.05 + 1e-9); });
  return hit ? label(...hit) : 'None';
}

// The ratio a list option names, or null for None.
export const scaleRatio = (option) => SCALES.find((s) => label(...s) === option)?.[1] ?? null;

// The row, as the view's other lists: select is subHtml's list row, v reads a heading value.
export const scaleRowHtml = (select, v) => select('type.h.scale', 'Scale', scaleOf({ s1: v('s1'), s2: v('s2'), s3: v('s3'), s4: v('s4') }), ['None', ...SCALES.map((s) => label(...s))]);
