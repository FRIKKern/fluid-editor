// Center in Section (ours, not read on the oracle): a block, or a group's box with its blocks keeping their places
// relative to each other, moves along the columns so its middle sits on the canvas's middle line, (1 + lastLine) / 2
// (line 14 on desktop, line 6 on a phone). A width that cannot center exactly lands half a column left of the middle.
// Areas are [rowStart, colStart, rowEnd, colEnd]; rows and sizes never change. Returns new areas in the order given.
export function centerAreas(areas, lastLine) {
  const lo = Math.min(...areas.map((r) => r[1])), hi = Math.max(...areas.map((r) => r[3]));
  const by = Math.floor((1 + lastLine - (hi - lo)) / 2) - lo;
  return areas.map(([r0, c0, r1, c1]) => [r0, c0 + by, r1, c1 + by]);
}
