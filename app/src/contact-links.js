// Phone and email links on a computer (ours, not read on the oracle). On a device with no touch and a fine pointer, a press
// on a tel:, sms: or mailto: link on the published page (Text, Button, Mobile Information Bar, Map card, Social Links) opens
// a small card at the link: the number or address written out, then Call with an app (Text with an app for sms:) and Copy
// number, or Write email and Copy address. Copy reads Copied; Escape, a press away or Tab out closes it and gives the focus
// back to the link. A phone or tablet goes straight to the dialer or mail app, as before. Self-contained: the page script
// below carries these functions as written (page.html, exportPage through page-a11y.js, Preview through preview-scripts.js).

// What a link names: { kind: 'phone', value } for tel: and sms: (the number as written, spaces kept), { kind: 'email', value }
// for mailto: (the address alone, a ?subject left to Write email), else null. An empty number or address is null too.
export function contactOf(href) {
  const h = String(href ?? '').trim();
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const m = /^(tel|sms|mailto):([^?#]*)/i.exec(h);
  const value = m ? dec(m[2]).trim() : '';
  if (!value) return null;
  if (m[1].toLowerCase() === 'mailto') return { kind: 'email', value };
  return m[1].toLowerCase() === 'sms' ? { kind: 'phone', value, text: true } : { kind: 'phone', value };
}

// The card's inside: a dialog named by the number or address, the value, the app button and the Copy button.
export function contactCardHtml(contact) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const mail = contact.kind === 'email';
  const go = mail ? 'Write email' : contact.text ? 'Text with an app' : 'Call with an app';
  const copy = mail ? 'Copy address' : 'Copy number';
  const v = esc(contact.value);
  return `<div class="fe-contact-card" role="dialog" aria-label="${v}"><div class="fe-contact-value" style="font-weight:600;user-select:all">${v}</div>`
    + `<button type="button" data-contact-go>${go}</button><button type="button" data-contact-copy>${copy}</button>`
    + '<span role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"></span></div>';
}

// A computer: no coarse pointer and no touch. pointer: { coarse, touch }.
export const wantsCard = (pointer) => !pointer.coarse && !pointer.touch;

// The page script. A press on a phone or email link opens the card on a computer; anything else goes on as it would.
export function bindContactLinks(doc, contactOf, contactCardHtml, wantsCard) {
  const win = doc.defaultView;
  if (win.__contactLinks) return;
  win.__contactLinks = true;
  let card = null, link = null, pass = false;
  const pointer = () => ({ coarse: !!win.matchMedia?.('(pointer: coarse)')?.matches, touch: (win.navigator.maxTouchPoints || 0) > 0 });
  const close = (refocus) => {
    if (!card) return;
    card.remove(); card = null;
    if (refocus) link?.focus?.();
  };
  const place = () => {
    if (!card) return;
    if (!link.isConnected) { close(false); return; }
    const r = link.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const below = r.bottom + 6 + h <= win.innerHeight || r.top - 6 - h < 0;
    card.style.left = `${Math.max(4, Math.min(r.left, win.innerWidth - w - 4))}px`;
    card.style.top = `${below ? r.bottom + 6 : r.top - 6 - h}px`;
  };
  // Without the clipboard API (an export opened in an old browser), a hidden textarea and execCommand.
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { ok = false; }
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const open = (a, contact) => {
    close(false);
    link = a;
    const box = doc.createElement('div');
    box.innerHTML = contactCardHtml(contact);
    card = box.firstElementChild;
    card.style.cssText = 'position:fixed;z-index:1000;display:flex;flex-direction:column;gap:6px;min-width:180px;max-width:320px;padding:10px 12px;background:#fff;color:#111;border:1px solid #ccc;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.18);font:14px/1.4 system-ui,sans-serif;text-align:left;overflow-wrap:anywhere';
    const [go, copy] = card.querySelectorAll('button');
    go.addEventListener('click', () => { close(true); pass = true; try { a.click(); } finally { pass = false; } });
    copy.addEventListener('click', () => {
      put(contact.value).then(() => {
        copy.textContent = 'Copied';
        card?.querySelector('[role="status"]')?.replaceChildren('Copied');
      }, () => {
        // The clipboard refused: the value shows selected, for the visitor to copy.
        if (!card) return;
        const sel = win.getSelection(), range = doc.createRange();
        range.selectNodeContents(card.querySelector('.fe-contact-value'));
        sel.removeAllRanges(); sel.addRange(range);
      });
    });
    // The card takes the focus of a press inside it (Safari's buttons take none); focus gone elsewhere, such as out of
    // Preview's canvas to the editor, closes it.
    card.tabIndex = -1;
    card.addEventListener('focusout', (e) => { if (e.relatedTarget !== link && !card?.contains(e.relatedTarget)) close(false); });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key !== 'Tab') return;
      const out = e.shiftKey ? e.target === go : e.target === copy;
      if (!out) return;
      // Out backwards lands on the link; out forwards moves on from the link to what follows it.
      if (e.shiftKey) e.preventDefault();
      close(true);
    });
    doc.body.append(card);
    place();
    go.focus();
  };
  doc.addEventListener('click', (e) => {
    if (pass || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    const contact = a && contactOf(a.getAttribute('href'));
    if (!contact || !wantsCard(pointer())) return;
    // Captured at the document, so nothing after it (Preview's own link press) opens the app as well.
    e.preventDefault(); e.stopPropagation();
    if (card && link === a) { close(true); return; }
    open(a, contact);
  }, true);
  doc.addEventListener('pointerdown', (e) => { if (card && !card.contains(e.target) && !link.contains(e.target)) close(true); }, true);
  win.addEventListener('scroll', place, { passive: true });
  win.addEventListener('resize', place);
}
export const CONTACT_LINKS_SCRIPT = `(${bindContactLinks})(document, ${contactOf}, ${contactCardHtml}, ${wantsCard});`;
