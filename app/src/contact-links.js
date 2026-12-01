// Phone and email links on the published page (ours, not read on the oracle). On a computer (no touch, a fine pointer)
// a press on a tel:, sms: or mailto: link (Text, Button, Mobile Information Bar, Map card, Social Links) opens a small
// card at the link instead of an app nobody asked for: the number or address written out, then Call with an app (Text
// with an app for sms:) or Write email, which follow the link as before, and Copy number or Copy address, which reads
// Copied. Escape, a press away or Tab out closes it and gives the focus back to the link. Phones and tablets keep the
// link going straight to the dialer or mail app. A mailto: keeps its ?subject for Write email; Copy takes the address.
// Runs as page source (page.html and exportPage through PAGE_A11Y_SCRIPT, Preview through PREVIEW_SCRIPTS), so the
// three helpers below use nothing outside themselves.
//
//   ┌ +4712345678 ─────────────┐
//   │ [Call with an app] [Copy number] │   role=dialog, named by the number or address
//   └──────────────────────────┘

// The contact a link's href names: { kind: 'phone' | 'email', value, sms } or null. Read only, its own small parser
// (link-kinds.js parseMail and parsePhone write the same hrefs).
export function contactOf(href) {
  const h = String(href ?? '').trim();
  const dec = (v) => { try { return decodeURIComponent(v); } catch { return v; } };
  const m = /^(tel|sms|mailto):([^?#]*)/i.exec(h);
  if (!m) return null;
  const value = dec(m[2]).trim();
  if (!value) return null;
  const scheme = m[1].toLowerCase();
  return scheme === 'mailto' ? { kind: 'email', value } : { kind: 'phone', value, sms: scheme === 'sms' };
}

// A device that would open nothing useful for tel: or mailto: on its own: no touch and no coarse pointer.
export const wantsCard = (pointer) => !pointer?.coarse && !pointer?.touch;

// The card's markup; href is the link's own, which the app button follows unchanged (a ?subject included).
export function contactCardHtml(contact, href = '') {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const mail = contact.kind === 'email';
  const go = mail ? 'Write email' : contact.sms ? 'Text with an app' : 'Call with an app';
  const copy = mail ? 'Copy address' : 'Copy number';
  return `<div class="fe-contact-card" role="dialog" aria-label="${esc(contact.value)}">`
    + `<div class="fe-contact-value">${esc(contact.value)}</div>`
    + `<div class="fe-contact-actions"><a class="fe-contact-go" href="${esc(href || (mail ? `mailto:${contact.value}` : `tel:${contact.value}`))}">${go}</a>`
    + `<button type="button" class="fe-contact-copy" data-copy-label="${copy}">${copy}</button></div></div>`;
}

const CSS = '.fe-contact-card{position:fixed;z-index:10000;max-width:min(320px,calc(100vw - 16px));box-sizing:border-box;padding:12px 14px;background:#fff;color:#111;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.22);font:14px/1.4 system-ui,sans-serif;text-align:left}'
  + '.fe-contact-value{font-weight:600;margin-bottom:10px;overflow-wrap:anywhere;user-select:all}'
  + '.fe-contact-actions{display:flex;gap:8px;flex-wrap:wrap}'
  + '.fe-contact-actions>*{font:inherit;padding:6px 10px;border:1px solid #888;border-radius:4px;background:#fff;color:#111;text-decoration:none;cursor:pointer}'
  + '.fe-contact-actions>:focus-visible{outline:2px solid #1a5fd0;outline-offset:2px}';

export function bindContactLinks(doc, contactOf, contactCardHtml, wantsCard, css) {
  const win = doc.defaultView;
  if (win.__contactLinks) return;
  win.__contactLinks = true;
  const st = doc.createElement('style');
  st.textContent = css;
  doc.head.append(st);
  const pointer = () => ({ coarse: !!win.matchMedia?.('(pointer: coarse)').matches || !win.matchMedia?.('(pointer: fine)').matches, touch: (win.navigator.maxTouchPoints || 0) > 0 });
  let card = null, link = null;
  const close = (refocus) => {
    if (!card) return;
    card.remove();
    card = null;
    if (refocus) link?.focus?.({ preventScroll: true });
  };
  // Under the link, or above it where the window ends (the Mobile Information Bar sits at the bottom).
  const place = () => {
    if (!card || !link) return;
    if (!link.isConnected) { close(false); return; }
    const r = link.getBoundingClientRect(), w = card.offsetWidth, h = card.offsetHeight;
    const top = r.bottom + 6 + h <= win.innerHeight ? r.bottom + 6 : Math.max(4, r.top - 6 - h);
    card.style.left = `${Math.max(4, Math.min(r.left, win.innerWidth - w - 4))}px`;
    card.style.top = `${top}px`;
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
  const open = (a, contact) => {
    close(false);
    link = a;
    const box = doc.createElement('div');
    box.innerHTML = contactCardHtml(contact, a.getAttribute('href'));
    card = box.firstElementChild;
    doc.body.append(card);
    place();
    const go = card.querySelector('.fe-contact-go'), copy = card.querySelector('.fe-contact-copy');
    go.addEventListener('click', () => win.setTimeout(() => close(false), 0));
    copy.addEventListener('click', () => {
      put(contact.value).then(() => {
        copy.textContent = 'Copied';
        win.clearTimeout(copy.__t);
        copy.__t = win.setTimeout(() => { copy.textContent = copy.dataset.copyLabel; }, 2000);
      }, () => {
        // Refused: the value shows selected, for the visitor to copy.
        const sel = win.getSelection(), range = doc.createRange();
        range.selectNodeContents(card.querySelector('.fe-contact-value'));
        sel.removeAllRanges(); sel.addRange(range);
      });
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key !== 'Tab') return;
      const first = go, last = copy;
      if ((e.shiftKey && doc.activeElement === first) || (!e.shiftKey && doc.activeElement === last)) { e.preventDefault(); close(true); }
    });
    go.focus({ preventScroll: true });
  };
  win.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.closest('.fe-contact-card')) return;
    const contact = contactOf(a.getAttribute('href'));
    if (!contact || !wantsCard(pointer())) return;
    e.preventDefault();
    // Preview's own link handler (an app in a new tab) never sees it.
    e.stopPropagation();
    if (card && link === a) { close(true); return; }
    open(a, contact);
  }, true);
  doc.addEventListener('pointerdown', (e) => { if (card && !card.contains(e.target) && !link?.contains(e.target)) close(true); }, true);
  doc.addEventListener('focusin', (e) => { if (card && !card.contains(e.target) && e.target !== link) close(false); });
  win.addEventListener('resize', place);
  win.addEventListener('scroll', place, true);
}
export const CONTACT_LINKS_SCRIPT = `(${bindContactLinks})(document, ${contactOf}, ${contactCardHtml}, ${wantsCard}, ${JSON.stringify(CSS)});`;
