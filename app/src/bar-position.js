// Stage coordinates. Try the measured gap, then a smaller one. In a block taller than
// the viewport, protect the line being edited even when the whole block cannot fit.
export function barTop(box, frame, stage, clear, height, gap, inset, line) {
  const y = frame.top - stage.top;
  const min = Math.max(4, y + inset, clear), max = Math.min(y + frame.height, stage.height) - height - 4;
  for (const target of [box, line]) {
    if (!target) continue;
    const above = y + target.top - height, below = y + target.bottom;
    if (above >= min) return Math.min(max, Math.max(min, above - gap));
    if (below <= max) return Math.max(min, Math.min(max, below + gap));
  }
  // If even a single row cannot fit, keep it outside the caret line at the nearer edge.
  const target = line || box;
  const up = y + target.top - min >= max + height - y - target.bottom;
  if (line) return up ? y + line.top - height : y + line.bottom;
  return up ? min : max;
}
