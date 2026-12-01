// Phone and email links on the published page (ours, not read on the oracle). On a computer (a fine pointer, no touch)
// a press on a tel:, sms: or mailto: link in a Text, Button, Mobile Information Bar, Map card or Social Links opens a
// small card at the link instead of an app nobody asked for: the number or address written out, then Call with an app
// (or Text with an app, Write email: the link as it was, a ?subject kept) and Copy number (Copy address). Copy reads
// Copied; Escape, a press away or a Tab out of the card closes it and the focus goes back to the link. Phones and tablets
// keep the link going straight to the dialer or mail app. page.html, exportPage and Preview run it (code-copy.js).
// Each function below is self-contained: the page script carries them as written.

// What a link's href offers: { kind: 'phone' | 'email', value, href } or null. The number keeps its spaces as written;
// an address drops its ?subject (the href keeps it).
export function contactOf(href) {
  const h = String(href || '').trim();
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const tel = /^(tel|sms):([^?#]*)/i.exec(h);
  if (tel) {
    const value = dec(tel[2]).replace(/\s+/g, ' ').trim();
    return /\d/.test(value) ? { kind: 'phone', value, text: tel[1].toLowerCase() === 'sms', href: h } : null;
  }
  const mail = /^mailto:([^?#]*)/i.exec(h);
  if (mail) {
    const value = dec(mail[1]).split(',')[0].trim();
    return value.includes('@') ? { kind: 'email', value, href: h } : null;
  }
  return null;
}

// The card's inside: the value, the link as it was, and Copy.
export function contactCardHtml(contact) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const phone = contact.kind === 'phone';
  const go = phone ? (contact.text ? 'Text with an app' : 'Call with an app') : 'Write email';
  const copy = phone ? 'Copy number' : 'Copy address';
  return `<div class="fe-contact-value">${esc(contact.value)}</div>`
    + `<div class="fe-contact-actions"><a class="fe-contact-go" href="${esc(contact.href)}">${go}</a>`
    + `<button type="button" class="fe-contact-copy" data-label="${copy}">${copy}</button></div>`;
}

// A card on a computer only: a phone, a tablet or a touch screen goes straight to its app.
export const wantsCard = (pointer) => !pointer.coarse && !pointer.touch;

export function bindContactLinks(doc, contactOf, contactCardHtml, wantsCard) {
  const win = doc.defaultView;
  if (win.__contactLinks) return;
  win.__contactLinks = true;
  const pointer = () => ({
    coarse: !win.matchMedia('(pointer: fine)').matches,
    touch: (win.navigator.maxTouchPoints || 0) > 0 || win.matchMedia('(hover: none)').matches,
  });
  let card = null, link = null;
  const close = (back) => {
    if (!card) return;
    const was = link;
    card.remove(); card = null; link = null;
    if (back) was?.focus?.();
  };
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
    card = doc.createElement('div');
    card.className = 'fe-contact-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', contact.value);
    card.innerHTML = contactCardHtml(contact);
    const r = a.getBoundingClientRect();
    card.style.cssText = `position:fixed;z-index:1000;left:${Math.max(8, Math.min(r.left, win.innerWidth - 268))}px;top:${r.bottom + 6 + 120 > win.innerHeight ? Math.max(8, r.top - 126) : r.bottom + 6}px;width:260px;box-sizing:border-box;padding:12px 14px;background:#fff;color:#111;border:1px solid rgba(0,0,0,.15);border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.18);font:14px/1.4 system-ui,sans-serif;text-align:left`;
    card.querySelector('.fe-contact-value').style.cssText = 'font-weight:600;margin-bottom:10px;word-break:break-all';
    card.querySelector('.fe-contact-actions').style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
    for (const b of card.querySelectorAll('.fe-contact-go, .fe-contact-copy')) b.style.cssText = 'font:inherit;padding:6px 10px;border:1px solid #888;border-radius:6px;background:#fff;color:#111;text-decoration:none;cursor:pointer';
    const go = card.querySelector('.fe-contact-go'), copy = card.querySelector('.fe-contact-copy');
    go.addEventListener('click', () => win.setTimeout(() => close(false), 0));
    copy.addEventListener('click', () => {
      put(contact.value).then(() => {
        copy.textContent = 'Copied';
        win.clearTimeout(copy.__t);
        copy.__t = win.setTimeout(() => { copy.textContent = copy.dataset.label; }, 2000);
      }, () => {});
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key !== 'Tab') return;
      const first = go, last = copy;
      if ((e.shiftKey && doc.activeElement === first) || (!e.shiftKey && doc.activeElement === last)) { e.preventDefault(); close(true); }
    });
    // The focus leaving the card for somewhere else on the page (not back to the link) closes it.
    card.addEventListener('focusout', (e) => { if (card && e.relatedTarget && !card.contains(e.relatedTarget)) close(false); });
    doc.body.append(card);
    go.focus({ preventScroll: true });
  };
  // Capture on the window: ahead of any other handler of the press (Preview's own link press among them).
  win.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.closest('.fe-contact-card')) return;
    const contact = contactOf(a.getAttribute('href'));
    if (!contact || !wantsCard(pointer())) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (card && link === a) { close(true); return; }
    open(a, contact);
  }, true);
  doc.addEventListener('pointerdown', (e) => { if (card && !card.contains(e.target) && !(link && link.contains(e.target))) close(false); }, true);
  win.addEventListener('scroll', () => close(false), { passive: true });
}
export const CONTACT_LINKS_SCRIPT = `(${bindContactLinks})(document, ${contactOf}, ${contactCardHtml}, ${wantsCard});`;
