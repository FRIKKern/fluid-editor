// Phone and email links on the published page (ours): on a computer (no touch, a fine pointer) a tel:, sms: or mailto:
// link opens a small card at the link with the number or address written out, Call with an app or Write email (the old
// behaviour, a ?subject kept) and Copy number or Copy address. Escape, a press away or Tab out closes it. Phones and
// tablets go straight to the dialer or mail app, as before. page-a11y.js runs it; the editor never does.
// Each function stands alone: the page script carries their source, so none reads another module.

// { kind: 'phone', value: '+4712345678' } for tel:+4712345678 (sms: adds text: true); { kind: 'email', value } for a
// mailto: without its ?subject; null for any other link or one with nothing to show.
export function contactOf(href) {
  const h = String(href ?? '').trim();
  const m = /^(tel|sms|mailto):([^?#]*)/i.exec(h);
  if (!m) return null;
  let value = m[2];
  try { value = decodeURIComponent(value); } catch { /* keep it as written */ }
  value = value.trim();
  if (!value) return null;
  const scheme = m[1].toLowerCase();
  if (scheme === 'mailto') return { kind: 'email', value };
  return scheme === 'sms' ? { kind: 'phone', value, text: true } : { kind: 'phone', value };
}

export function contactCardHtml(contact) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const email = contact.kind === 'email';
  const open = email ? 'Write email' : contact.text ? 'Text with an app' : 'Call with an app';
  const copy = email ? 'Copy address' : 'Copy number';
  return `<div class="fe-contact-card" role="dialog" aria-label="${esc(contact.value)}">`
    + `<p class="fe-contact-value">${esc(contact.value)}</p>`
    + `<button type="button" data-contact="open">${open}</button>`
    + `<button type="button" data-contact="copy" data-label="${copy}">${copy}</button></div>`;
}

// A card only with no touch and a fine pointer; a phone, a tablet or a touch screen keeps the link as it is.
export const wantsCard = (pointer) => !pointer.coarse && !pointer.touch;

export function bindContactLinks(doc) {
  const win = doc.defaultView;
  if (!win || win.__contactLinks) return;
  win.__contactLinks = true;
  const st = doc.createElement('style');
  st.textContent = '.fe-contact-card{position:absolute;z-index:2147483000;display:flex;flex-direction:column;gap:6px;min-width:190px;'
    + 'padding:12px;background:#fff;color:#111;border:1px solid rgba(0,0,0,.15);border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.18);'
    + 'font:14px/1.4 system-ui,sans-serif;text-align:left}.fe-contact-card p{margin:0 0 4px;font-weight:600;word-break:break-all}'
    + '.fe-contact-card button{font:inherit;text-align:left;padding:6px 10px;border:1px solid rgba(0,0,0,.2);border-radius:6px;'
    + 'background:#f6f6f6;color:inherit;cursor:pointer}.fe-contact-card button:hover{background:#ececec}';
  doc.head.append(st);
  let card = null, link = null;
  const close = (refocus) => {
    if (!card) return;
    const was = link;
    card.remove();
    card = link = null;
    doc.removeEventListener('pointerdown', away, true);
    doc.removeEventListener('keydown', key, true);
    if (refocus && was && was.isConnected) was.focus();
  };
  const away = (e) => { if (card && !card.contains(e.target)) close(card.contains(doc.activeElement)); };
  const key = (e) => { if (e.key === 'Escape' && card) { e.preventDefault(); close(true); } };
  const copyText = async (text) => {
    try { await win.navigator.clipboard.writeText(text); return true; } catch { /* fall back below */ }
    const ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    doc.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { /* nothing to do */ }
    ta.remove();
    return ok;
  };
  const open = (a, contact) => {
    close(false);
    const wrap = doc.createElement('div');
    wrap.innerHTML = contactCardHtml(contact);
    card = wrap.firstElementChild;
    link = a;
    doc.body.append(card);
    const r = a.getBoundingClientRect(), vw = doc.documentElement.clientWidth;
    const left = Math.max(8, Math.min(r.left, vw - card.offsetWidth - 8));
    const below = r.bottom + card.offsetHeight + 6 <= win.innerHeight || r.top < card.offsetHeight + 6;
    card.style.left = `${left + win.scrollX}px`;
    card.style.top = `${(below ? r.bottom + 6 : r.top - card.offsetHeight - 6) + win.scrollY}px`;
    card.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.contact === 'open') { const href = a.href; close(true); win.location.href = href; return; }
      if (await copyText(contact.value)) {
        b.textContent = 'Copied';
        win.setTimeout(() => { if (b.isConnected) b.textContent = b.dataset.label; }, 1500);
      }
    });
    // Tab out: focus moved past the card closes it; focus leaving the page altogether goes back to the link.
    card.addEventListener('focusout', (e) => {
      if (!card || (e.relatedTarget && card.contains(e.relatedTarget))) return;
      win.setTimeout(() => { if (card && !card.contains(doc.activeElement)) close(!doc.activeElement || doc.activeElement === doc.body); });
    });
    doc.addEventListener('pointerdown', away, true);
    doc.addEventListener('keydown', key, true);
    card.querySelector('button').focus();
  };
  doc.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || (card && card.contains(a))) return;
    const contact = contactOf(a.getAttribute('href'));
    if (!contact) return;
    const fine = win.matchMedia('(pointer: fine)').matches && !win.matchMedia('(any-pointer: coarse)').matches;
    const touch = (win.navigator.maxTouchPoints || 0) > 0 || 'ontouchstart' in win;
    if (!wantsCard({ coarse: !fine, touch })) return;
    e.preventDefault();
    if (link === a) { close(true); return; }
    open(a, contact);
  });
}

export const CONTACT_LINKS_SCRIPT = `(() => {\n${contactOf}\n${contactCardHtml}\nconst wantsCard = ${wantsCard};\n(${bindContactLinks})(document);\n})();`;
