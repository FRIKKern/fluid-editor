export function visibleTableElement(el, win) {
  if (el.hidden) return false;
  const { display, visibility } = win.getComputedStyle(el);
  return display !== 'none' && visibility === 'visible';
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
