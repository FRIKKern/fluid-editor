// The size chip at the end of the block toolbar (ours, not read on the oracle): the selected block's width and height in the
// grid's own cells, as the arrow keys and Position and Size count them (desktop columns with the two edge tracks, phone 1 to
// 10). A press, or Enter or Space on it, opens Position and Size with Width focused; the chip itself writes nothing. A group's
// bar shows its box; a stack child has none. It hangs just past the bar's right edge and is no .tb-btn, so the bar keeps the
// oracle's width and buttons (TOOLBARGEO.json, TOOLBARS.json).

// An area [row start, column start, row end, column end] in view bp as its cells; both views count a cell the same way.
export const sizeOfArea = (a) => ({ w: a[3] - a[1], h: a[2] - a[0] });

export function sizeChipHtml(size) {
  if (!size) return '';
  const { w, h } = size;
  const words = `Size, ${w} column${w === 1 ? '' : 's'} by ${h} row${h === 1 ? '' : 's'}`;
  return `<span class="tb-size" role="button" tabindex="0" data-tb="size" aria-label="${words}">${w} × ${h}</span>`;
}
