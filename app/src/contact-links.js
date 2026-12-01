// Phone and email links on a computer (ours, not read on the oracle). On a device with no touch and a fine pointer, a press
// on a tel:, sms: or mailto: link on the published page (Text, Button, Mobile Information Bar, Map card, Social Links)
// opens a small card at the link: the number or address written out, Call with an app (Text with an app for sms:, Write
// email for mailto:, the link's own href, so a ?subject stays) and Copy number or Copy address (the value alone). Copy reads
// Copied. Escape, a press away or Tab out closes the card and gives the focus back to the link. Phones and tablets keep
// the link going straight to the app. page.html, exportPage and Preview run it (page-a11y.js, preview-scripts.js).
// Each function below runs as page source too, so none uses anything outside itself.

// A link's href -> { kind: 'phone' | 'email', value, href } or null. The number is as written, spaces kept.
export function contactOf(href) {
  const h = String(href ?? '').trim(), m = /^(tel|sms|mailto):([^?#]*)/i.exec(h);
  if (!m) return null;
  let value = m[2];
  try { value = decodeURIComponent(value); } catch {}
  value = value.trim();
  return value ? { kind: /^mailto$/i.test(m[1]) ? 'email' : 'phone', value, href: h } : null;
}

// The card only where there is no phone to hand: no touch, no coarse pointer.
export function wantsCard(pointer) { return !pointer.coarse && !pointer.touch; }

// The card's HTML: a dialog named by the number or address, the value, the app link and the copy button.
export function contactCardHtml(contact) {
  const e = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const mail = contact.kind === 'email', text = /^sms:/i.test(contact.href || '');
  const go = mail ? 'Write email' : text ? 'Text with an app' : 'Call with an app';
  const btn = 'display:block;width:100%;margin:6px 0 0;padding:6px 10px;border:1px solid #888;border-radius:4px;background:#fff;color:#111;font:inherit;text-align:left;text-decoration:none;cursor:pointer;box-sizing:border-box';
  return `<div class="fe-contact-card" role="dialog" aria-label="${e(contact.value)}" style="position:absolute;z-index:1000;min-width:180px;max-width:280px;padding:10px 12px;background:#fff;color:#111;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.22);font:14px/1.4 system-ui,sans-serif">`
    + `<div class="fe-contact-value" style="font-weight:600;overflow-wrap:anywhere">${e(contact.value)}</div>`
    + `<a class="fe-contact-go" href="${e(contact.href || '')}" style="${btn}">${go}</a>`
    + `<button type="button" class="fe-contact-copy" style="${btn}">${mail ? 'Copy address' : 'Copy number'}</button>`
    + '<span class="fe-contact-said" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap"></span></div>';
}

export function bindContactLinks(doc, of, cardHtml, wants) {
  const win = doc.defaultView;
  if (win.__contactLinks) return;
  win.__contactLinks = true;
  let card = null, link = null;
  const pointer = () => ({ coarse: !!win.matchMedia?.('(pointer: coarse)').matches, touch: (win.navigator.maxTouchPoints || 0) > 0 });
  const close = (refocus) => {
    if (!card) return;
    const back = link;
    card.remove(); card = null; link = null;
    if (refocus && back?.isConnected) back.focus({ preventScroll: true });
  };
  // The clipboard, else a hidden textarea and execCommand (an export opened in an old browser).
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
  const open = (a, c) => {
    close(false);
    const wrap = doc.createElement('div');
    wrap.innerHTML = cardHtml(c);
    card = wrap.firstElementChild; link = a;
    doc.body.append(card);
    // Under the link, in page coordinates so it scrolls with it; kept inside the window's width.
    const r = a.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight, vw = doc.documentElement.clientWidth;
    const below = r.bottom + 6 + h <= win.innerHeight || r.top - 6 - h < 0;
    card.style.left = `${Math.max(4, Math.min(r.left, vw - w - 4)) + win.scrollX}px`;
    card.style.top = `${(below ? r.bottom + 6 : r.top - 6 - h) + win.scrollY}px`;
    const copy = card.querySelector('.fe-contact-copy'), said = card.querySelector('.fe-contact-said'), was = copy.textContent;
    copy.addEventListener('click', () => {
      put(c.value).then(() => {
        copy.textContent = 'Copied'; said.textContent = 'Copied';
        win.setTimeout(() => { copy.textContent = was; }, 2000);
      }, () => { said.textContent = c.value; });
    });
    card.querySelector('.fe-contact-go').addEventListener('click', () => win.setTimeout(() => close(true), 0));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key !== 'Tab') return;
      const all = [...card.querySelectorAll('a[href], button')], at = all.indexOf(doc.activeElement);
      if ((e.shiftKey && at <= 0) || (!e.shiftKey && at === all.length - 1)) { e.preventDefault(); close(true); }
    });
    card.querySelector('.fe-contact-go').focus({ preventScroll: true });
  };
  // Capture, ahead of the page's other link handlers (Preview's opens tel: and mailto: in a new tab unless this took it).
  doc.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.closest('.fe-contact-card')) return;
    const c = of(a.getAttribute('href'));
    if (!c || !wants(pointer())) return;
    e.preventDefault();
    if (card && link === a) { close(true); return; }
    open(a, c);
  }, true);
  doc.addEventListener('pointerdown', (e) => {
    if (card && !card.contains(e.target) && !link?.contains(e.target)) close(true);
  }, true);
  win.addEventListener('resize', () => close(false));
}
export const CONTACT_LINKS_SCRIPT = `(${bindContactLinks})(document, ${contactOf}, ${contactCardHtml}, ${wantsCard});`;
