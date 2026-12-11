// A control's label, read once. The oracle's form button holds its label twice (the shown label and a copy in
// .form-submit-button-state for the sending state), so its textContent is "SendSend" (scout 8, 2026-12-11). The first
// text in the button that is not blank is the label. It runs in the oracle's page as source (oracle-import.mjs READ),
// so it names nothing outside itself; scripts/cases/chrome-check/contact-menu-scout8.mjs runs it on a doubled button.
export function labelOnce(el) {
  if (!el) return '';
  const walk = el.ownerDocument.createTreeWalker(el, 4);
  for (let t = walk.nextNode(); t; t = walk.nextNode()) if (t.data.trim()) return t.data.trim();
  return '';
}
export const LABEL_ONCE = String(labelOnce);
