// Phone and email links on a computer (ours, not read on the oracle). On a device with no touch and a fine pointer, a
// press on a tel:, sms: or mailto: link of the published page (Text, Button, Mobile Information Bar, Map card, Social
// Links) opens a small card at the link: the number or address written out, then Call with an app (Text with an app for
// sms:) or Write email, which follow the link as before (a mailto: keeps its ?subject), and Copy number or Copy address,
// which copies the number or the address alone and reads Copied. Escape, a press away or Tab out closes it and gives the
// focus back to the link; a screen reader hears a dialog named by the number or address. Phones and tablets keep the
// link going straight to the dialer or mail app. page-a11y.js appends CONTACT_LINKS_SCRIPT to the script page.html and
// exportPage already run, so the functions below are self-contained: they are written into the page as text.

// What a contact link offers: { kind: 'phone', value } for tel: and sms: (sms: adds text: true), { kind: 'email', value }
// for a mailto: with an address, else null. The number is kept as written, spaces and all; the address drops its ?query.
export function contactOf(href) {
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const h = String(href || '').trim();
  const phone = /^(tel|sms):([^?#]*)/i.exec(h);
  if (phone) {
    const value = dec(phone[2]).trim();
    if (!value) return null;
    return phone[1].toLowerCase() === 'sms' ? { kind: 'phone', value, text: true } : { kind: 'phone', value };
  }
  const mail = /^mailto:([^?#]*)/i.exec(h);
  if (mail) {
    const value = dec(mail[1]).trim();
    return value ? { kind: 'email', value } : null;
  }
  return null;
}

// A computer gets the card: no touch points and no coarse pointer.
export const wantsCard = ({ coarse, touch }) => !coarse && !touch;

// The card's markup: the number or address, the button that follows the link, then Copy.
export function contactCardHtml(c) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const mail = c.kind === 'email';
  const go = mail ? 'Write email' : c.text ? 'Text with an app' : 'Call with an app';
  const copy = mail ? 'Copy address' : 'Copy number';
  const btn = 'font:inherit;color:inherit;background:none;border:1px solid currentColor;border-radius:4px;padding:.35em .8em;cursor:pointer';
  return `<div class="fe-contact-card" role="dialog" aria-label="${esc(c.value)}" style="position:fixed;z-index:1000;box-sizing:border-box;max-width:calc(100vw - 8px);padding:10px 12px;font:15px/1.4 sans-serif;color:#111;background:#fff;border:1px solid #888;border-radius:6px;box-shadow:0 4px 16px rgba(0,0,0,.18)">`
    + `<p class="fe-contact-value" style="margin:0 0 8px;font-weight:600;overflow-wrap:anywhere">${esc(c.value)}</p>`
    + `<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="fe-contact-go" style="${btn}">${go}</button>`
    + `<button type="button" class="fe-contact-copy" style="${btn}">${copy}</button></div>`
    + '<span class="fe-contact-say" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></span></div>';
}

export function bindContactLinks(doc, p = { contactOf, contactCardHtml, wantsCard }) {
  const win = doc.defaultView;
  if (win.__contactLinks) return;
  win.__contactLinks = true;
  let open = null; // { card, link }
  const close = (refocus) => {
    if (!open) return;
    const { card, link } = open;
    open = null;
    card.remove();
    if (refocus && link.isConnected) link.focus({ preventScroll: true });
  };
  const place = () => {
    if (!open) return;
    const r = open.link.getBoundingClientRect(), c = open.card, w = c.offsetWidth, h = c.offsetHeight;
    const below = r.bottom + 6 + h <= win.innerHeight || r.top - 6 - h < 0;
    c.style.left = `${Math.max(4, Math.min(r.left, win.innerWidth - w - 4))}px`;
    c.style.top = `${below ? r.bottom + 6 : r.top - 6 - h}px`;
  };
  // Without the clipboard API (an export opened in an old browser), a hidden textarea and execCommand.
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const back = doc.activeElement, t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { ok = false; }
    t.remove(); back?.focus?.();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  const show = (link, c) => {
    close(false);
    const host = doc.createElement('div');
    host.innerHTML = p.contactCardHtml(c);
    const card = host.firstElementChild;
    doc.body.append(card);
    open = { card, link };
    place();
    const href = link.getAttribute('href');
    card.querySelector('.fe-contact-go').addEventListener('click', () => { close(true); win.location.href = href; });
    const copy = card.querySelector('.fe-contact-copy'), say = card.querySelector('.fe-contact-say');
    copy.addEventListener('click', () => {
      put(c.value).then(() => {
        copy.textContent = 'Copied';
        say.textContent = '';
        win.setTimeout(() => { say.textContent = 'Copied'; }, 50);
      }, () => {
        // The clipboard refused: the number or address shows selected, for the visitor to copy.
        const sel = win.getSelection(), range = doc.createRange();
        range.selectNodeContents(card.querySelector('.fe-contact-value'));
        sel.removeAllRanges(); sel.addRange(range);
      });
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
    });
    card.addEventListener('focusout', (e) => {
      if (open?.card === card && e.relatedTarget && !card.contains(e.relatedTarget)) close(true);
    });
    card.querySelector('.fe-contact-go').focus();
  };
  doc.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest?.('a[href]');
    if (!link) return;
    const c = p.contactOf(link.getAttribute('href'));
    if (!c) return;
    const coarse = win.matchMedia('(pointer: coarse)').matches || win.matchMedia('(any-pointer: coarse)').matches;
    if (!p.wantsCard({ coarse, touch: (win.navigator.maxTouchPoints || 0) > 0 })) return;
    e.preventDefault();
    if (open?.link === link) { close(true); return; }
    show(link, c);
  });
  // A press away closes the card; the press itself goes on where it was made.
  doc.addEventListener('pointerdown', (e) => {
    if (open && !open.card.contains(e.target) && !open.link.contains(e.target)) close(true);
  }, true);
  win.addEventListener('resize', place);
  win.addEventListener('scroll', place, { passive: true, capture: true });
}
export const CONTACT_LINKS_SCRIPT = `(${bindContactLinks})(document, { contactOf: ${contactOf}, contactCardHtml: ${contactCardHtml}, wantsCard: ${wantsCard} });`;
