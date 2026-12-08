export function visibleTableElement(el, win, isRowGroup = false) {
  if (el.hidden) return false;
  const { display, visibility } = win.getComputedStyle(el);
  // A row can override inherited visibility:hidden. Collapsed groups remove their rows from view.
  return display !== 'none' && visibility !== 'collapse' && (isRowGroup || visibility === 'visible');
}

// Works on filtered-out rows too, where innerText can return text from hidden descendants.
export function visibleCellText(cell, win) {
  let text = '';
  const walk = (el, visible) => {
    for (const child of el.childNodes) {
      if (child.nodeType === 3 && visible) text += child.data;
      if (child.nodeType !== 1 || child.hidden) continue;
      const { display, visibility } = win.getComputedStyle(child);
      if (display === 'none') continue;
      if (child.tagName === 'BR' && visibility === 'visible') text += '\n';
      else walk(child, visibility === 'visible');
    }
  };
  walk(cell, true);
  return text;
}
