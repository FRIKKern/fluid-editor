// Tablet widths for the Desktop view's width chip (ours, not read on the oracle): a tablet held upright, 768 and 834, shows
// the desktop layout squeezed; turned on its side (Preview's Rotate) it shows it at 1024 and 1194.
export const TABLET_WIDTHS = [768, 834];
const LANDSCAPE = { 768: 1024, 834: 1194 };

// The name the chip and its list give a width: 0 is Fit, named for what it fits (scout 5: a bare 'Fit' told a first-time
// author nothing).
export function deskWidthName(w) {
  if (!w) return 'Fit to window';
  return TABLET_WIDTHS.includes(w) ? `Tablet ${w}` : `${w} px`;
}

// The width a tablet of this width shows the page at when turned sideways; null for a width that is no tablet's.
export function tabletSideways(w) {
  return LANDSCAPE[w] || null;
}
