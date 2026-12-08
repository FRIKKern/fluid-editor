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

export function rowHasVisibleCells(row, win, cellText, visibilityOf) {
  const rowState = visibilityOf(row, win);
  return rowState !== null && rowState !== 'collapse' && [...row.cells].some((cell) => {
    const visibility = visibilityOf(cell, win);
    return visibility === 'visible' || (visibility === 'hidden' && cellText(cell, win, visibility) !== null);
  });
}

export function watchTables(doc, selector, refresh) {
  const win = doc.defaultView;
  const upgrade = () => {
    for (const table of doc.querySelectorAll(selector)) refresh(table);
    // Filter reapplies its own hidden attributes while reading the authored visibility.
    observer.takeRecords();
  };
  const observer = new win.MutationObserver(upgrade);
  observer.observe(doc.documentElement, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'],
  });
  win.addEventListener('resize', upgrade);
  upgrade();
}
