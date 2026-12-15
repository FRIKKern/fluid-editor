// Bar categories in the 459 by 229 viewBox. Approximate 16px Poppins Regular advances
// (Google Fonts, thousandths of an em) so Node, the editor and export lay out the same SVG
// even before the web font loads. Estimate wide glyphs at one em.
const advances = [
  674, 613, 772, 707, 513, 504, 778, 692, 246, 530, 599, 432, 861, 703, 786, 579, 788, 608, 587, 541, 675, 676, 976, 621, 584, 541,
  676, 676, 607, 676, 620, 329, 676, 640, 246, 248, 515, 246, 1030, 640, 640, 676, 676, 373, 522, 364, 640, 561, 820, 479, 563, 455,
  628, 320, 575, 589, 629, 628, 635, 546, 631, 630, 267,
];
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ';
const advance = (ch) => (advances[alphabet.indexOf(ch)] ?? (ch.codePointAt(0) >= 0x2e80 ? 1000 : 560)) * 0.016;
const width = (word) => {
  let n = 0;
  for (const ch of word) n += advance(ch);
  return n;
};

// CAP-T12TILT-SCORE and CAP-T12TILT4. Fit the longest label into a flat band,
// reserving half of each outside label and at least the value axis on the left.
// After rotation the first label projects to the left and the last ends at its centre.
// Long labels stop near 12-13 letters. Keep the original text for table matching.
export function barLabels(groups, wide, ticks) {
  const words = groups.map(([s]) => String(s ?? '')), widths = words.map(width);
  const longest = widths.reduce((a, b) => Math.max(a, b), 0);
  if (!longest) return null;
  // Retain the old margin for long numbers or units that need the extra room.
  const axis = Math.max(wide ? 49 : 44, Math.min(80, 12 + Math.max(...ticks.map(width))));
  const left = Math.max(axis, widths[0] / 2);
  const right = 459 - Math.max(8.5, widths.at(-1) / 2);
  const room = (right - left) / words.length - 7;
  if (longest <= room) return { labels: words, angle: 0, x: left, right, rise: 0 };
  const angle = Math.min(44, Math.acos(Math.max(0, room) / longest) * 180 / Math.PI);
  // Leave at least half the plot for bars. Only cut a label if its vertical
  // projection would take more than the remaining 85 units.
  const radians = angle * Math.PI / 180, limit = 85 / Math.sin(radians);
  const labels = words.map((word, i) => {
    if (widths[i] <= limit) return word;
    let kept = '', used = 12;
    for (const ch of word) {
      used += advance(ch);
      if (used > limit) break;
      kept += ch;
    }
    return kept + '…';
  });
  // Sort can move any label to the first centre, x + (right - x) / (2 * count).
  // Allow 12 units beyond the widest visible text for the rotated half-height and font rounding.
  const tiltedRight = 450.5, halfBandFraction = 1 / (2 * words.length);
  const visible = Math.min(limit, longest), cos = Math.cos(radians);
  const minCentre = visible * cos + 12;
  const minLeft = (minCentre - tiltedRight * halfBandFraction) / (1 - halfBandFraction);
  const x = Math.max(axis, Math.round(8 + width(labels[0]) * cos), Math.ceil(minLeft));
  const rise = Math.max(0, Math.ceil(visible * Math.sin(radians)) - 17);
  return { labels, angle: +angle.toFixed(2), x, right: tiltedRight, rise };
}
