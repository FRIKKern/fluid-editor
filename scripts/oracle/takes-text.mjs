// Is there a visible, writable place with focus that takes typed text: a text editor in the frame,
// or a field or code editor outside it? Typed keys with none go to a selected block, where a key can
// delete or duplicate it, or into a hidden zero-height shadow textarea (CAP-T12PANELS-B Menu Content).
export const takesText = (frameId) => `(() => {
  const takes = (e) => {
    if (!e) return false;
    const isField = (e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(hidden|checkbox|radio|button|submit|reset|image|file|range|color)$/i.test(e.type || ''))) && !e.disabled && !e.readOnly;
    if (!(e.isContentEditable || isField)) return false;
    const q = e.getBoundingClientRect();
    if (!(q.width > 0 && q.height > 0)) return false;
    const v = e.ownerDocument?.defaultView;
    const c = v ? v.getComputedStyle(e) : null;
    if (c && (c.display === 'none' || c.visibility !== 'visible')) return false;
    if (v) for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
      const o = v.getComputedStyle(n).opacity;
      if (o !== '' && o != null && !(Number(o) > 0)) return false;
    }
    return true;
  };
  return takes(document.activeElement) || takes(document.getElementById(${JSON.stringify(frameId)})?.contentDocument?.activeElement);
})()`;

// Reads the top-document active element's tag, ARIA label, writability, size and visibility so
// checkFocusedField can fail closed before Meta+a / Backspace if focus landed on the wrong,
// unlabeled, hidden or zero-height control (such as the Menu panel's 0 px tall shadow textarea).
export const readActiveField = (frameId = 'sqs-site-frame') => `(() => {
  const e = document.activeElement;
  if (!e || e === document.body || e === document.documentElement) return JSON.stringify(null);
  if (e.id === ${JSON.stringify(frameId)} || e.closest?.(${JSON.stringify(`#${frameId}`)})) return JSON.stringify({ inFrame: true });
  const q = e.getBoundingClientRect();
  const v = e.ownerDocument?.defaultView;
  const styleOf = (n) => (v ? v.getComputedStyle(n) : getComputedStyle(n));
  const c = styleOf(e);
  let opacity = 1;
  for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
    const o = styleOf(n)?.opacity;
    if (o !== '' && o != null) opacity *= Number(o);
  }
  const ariaLabel = (e.getAttribute?.('aria-label') || '').trim();
  const labelledBy = (e.getAttribute?.('aria-labelledby') || '').trim().split(/\\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent?.trim() || '').filter(Boolean).join(' ');
  return JSON.stringify({
    inFrame: false,
    tag: String(e.tagName || '').toLowerCase(),
    ariaLabel,
    labelledBy,
    disabled: !!e.disabled,
    readOnly: !!e.readOnly,
    width: Math.round(q.width * 10) / 10,
    height: Math.round(q.height * 10) / 10,
    display: c?.display || '',
    visibility: c?.visibility || '',
    opacity,
  });
})()`;

// Returns why the active element does not match the expected visible, writable panel field, or null.
export function checkFocusedField(active, wantLabel, wantTag = 'textarea') {
  if (!wantLabel || typeof wantLabel !== 'string') return 'no expected field label given';
  if (!active || typeof active !== 'object') return 'no element has focus';
  if (active.inFrame) return 'focus is inside the page frame, not the panel';
  const tag = String(active.tag || '').toLowerCase();
  if (wantTag && tag !== String(wantTag).toLowerCase()) return `focus is on <${tag || 'unknown'}>, not <${wantTag}>`;
  if (active.disabled || active.readOnly) return `focused <${tag}> is ${active.disabled ? 'disabled' : 'read-only'}`;
  if (!(active.width > 0 && active.height > 0)) return `focused <${tag}> has zero size (${active.width}x${active.height})`;
  if (active.display === 'none' || active.visibility !== 'visible' || !(active.opacity > 0)) {
    return `focused <${tag}> is hidden (display ${active.display}, visibility ${active.visibility}, opacity ${active.opacity})`;
  }
  const label = String(active.labelledBy || active.ariaLabel || '').trim();
  if (!label) return `focused <${tag}> is unlabeled, expected "${wantLabel}"`;
  if (label !== wantLabel) return `focused <${tag}> is labelled "${label}", expected "${wantLabel}"`;
  return null;
}
