export function tableVisibility(el, win, checkAncestors = false) {
  if (el.hidden) return null;
  const { display, visibility } = win.getComputedStyle(el);
  if (display === 'none') return null;
  if (checkAncestors) {
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      if (parent.hidden || win.getComputedStyle(parent).display === 'none') return null;
    }
  }
  return visibility;
}

// A null result means the cell and its descendants are invisible. An empty visible cell returns ''.
export function visibleCellText(cell, win, visibility) {
  if (visibility === null || visibility === 'collapse') return null;
  let text = visibility === 'visible' ? '' : null;
  const walk = (el, visible) => {
    for (const child of el.childNodes) {
      if (child.nodeType === 3 && visible) text = (text ?? '') + child.data;
      if (child.nodeType !== 1 || child.hidden) continue;
      const { display, visibility } = win.getComputedStyle(child);
      if (display === 'none' || visibility === 'collapse') continue;
      if (visibility === 'visible' && display !== 'contents') text ??= '';
      if (child.tagName === 'BR' && visibility === 'visible') text += '\n';
      else walk(child, visibility === 'visible');
    }
  };
  walk(cell, visibility === 'visible');
  return text;
}
