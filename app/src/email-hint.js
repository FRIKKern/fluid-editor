// A published Form or Newsletter suggests a fix for a mistyped email domain under the field (ours, inferred: not read on
// the oracle). When a visitor leaves an email field holding an address whose domain is a letter or two from a common
// one, or ends in a slip of .com (.con, .cmo, .ocm), a line reads 'Did you mean ana@gmail.com?' with the address as a
// button; a press puts it in the field and the line goes. The send is never held back for it, and a field with a
// required or wrong-format line (form-errors.js) shows that line instead. Both functions are written into the page as
// text, so each keeps everything it uses inside itself.

// The address to suggest for one typed, or null. A short name (me, qq, aol, 163, gmx, web) must match as typed and only
// its .com ending may slip; live takes one letter; longer names two, with the ending's slip counted in.
export function suggestEmail(addr) {
  const DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'web.de', 'yandex.ru', 'mail.ru', 'qq.com', '163.com'];
  // Real domains a letter away from a common one: never corrected.
  const REAL = ['mail.com', 'email.com', 'ymail.com', 'gmail.co.uk', 'msn.com', 'gmx.de', 'gmx.net'];
  // Edits between two words, a swap of two letters side by side counting as one (gmial is one from gmail).
  const distance = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  };
  const s = String(addr || '').trim(), at = s.lastIndexOf('@');
  if (at < 1) return null;
  const local = s.slice(0, at), domain = s.slice(at + 1).toLowerCase(), dot = domain.lastIndexOf('.');
  if (dot < 1 || DOMAINS.includes(domain) || REAL.includes(domain)) return null;
  const name = domain.slice(0, dot), end = domain.slice(dot + 1);
  let best = null, least = 3;
  for (const known of DOMAINS) {
    const k = known.lastIndexOf('.'), kn = known.slice(0, k), ke = known.slice(k + 1);
    const endSlip = end === ke ? 0 : ke === 'com' && distance(end, ke) === 1 ? 1 : 3;
    const nameSlip = distance(name, kn), room = kn.length <= 3 ? 0 : kn.length === 4 ? 1 : 2;
    const total = nameSlip + endSlip;
    if (nameSlip <= room && total <= 2 && total < least) { best = known; least = total; }
  }
  return best ? `${local}@${best}` : null;
}

// Wires the line on a published page: on leaving an email field, on a press of the suggestion, and away again once the
// field is typed in or the form is sent.
export function bindEmailHint(doc, suggest) {
  const win = doc.defaultView;
  if (win.__emailHint) return;
  win.__emailHint = true;
  const FORMS = 'form.fe-form, form.newsletter-form';
  let n = 0;
  // The field's place, as form-errors.js finds it: a Newsletter's .field, a Form's .form-item.
  const itemOf = (c) => (c.form.classList.contains('newsletter-form') ? c.closest('.field') : c.closest('.form-item')) || c.parentNode;
  const isEmail = (c) => c?.matches?.('input[type=email]') && c.form?.matches?.(FORMS);
  const drop = (item) => {
    const line = item.querySelector(':scope > .email-hint');
    if (!line) return;
    for (const c of item.querySelectorAll('[aria-describedby]')) {
      const rest = c.getAttribute('aria-describedby').split(' ').filter((t) => t && t !== line.id).join(' ');
      if (rest) c.setAttribute('aria-describedby', rest); else c.removeAttribute('aria-describedby');
    }
    line.remove();
  };
  const offer = (c) => {
    const item = itemOf(c), had = item.querySelector(':scope > .email-hint');
    const fix = item.querySelector(':scope > .form-error') ? null : suggest(c.value);
    if (had && had.dataset.fix === fix) return;
    drop(item);
    if (!fix) return;
    const line = doc.createElement('p');
    line.className = 'email-hint';
    line.id = `fe-email-hint-${++n}`;
    line.dataset.fix = fix;
    line.setAttribute('aria-live', 'polite');
    item.append(line);
    // Filled after it is in the page, so the live region speaks it.
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'email-hint-fix';
    b.textContent = fix;
    // In the page's language when form-errors.js runs on the page (form-words.js).
    const [before, after] = win.__feWords ? win.__feWords().mean : ['Did you mean ', '?'];
    line.append(before, b, after);
    c.setAttribute('aria-describedby', `${c.getAttribute('aria-describedby') || ''} ${line.id}`.trim());
    b.addEventListener('click', () => {
      drop(item);
      c.value = fix;
      c.dispatchEvent(new win.Event('input', { bubbles: true }));
      c.dispatchEvent(new win.Event('change', { bubbles: true }));
      c.focus();
    });
  };
  doc.addEventListener('focusout', (e) => { if (isEmail(e.target)) offer(e.target); });
  doc.addEventListener('input', (e) => {
    if (!isEmail(e.target)) return;
    const item = itemOf(e.target), line = item.querySelector(':scope > .email-hint');
    if (line && line.dataset.fix !== e.target.value.trim()) drop(item);
  });
  // Ahead of form-errors.js's own submit listener, which may write a line in the field's place.
  win.addEventListener('submit', (e) => {
    if (!e.target.matches?.(FORMS)) return;
    for (const line of e.target.querySelectorAll('.email-hint')) drop(line.parentNode);
  }, true);
}
export const EMAIL_HINT_SCRIPT = `(${bindEmailHint})(document, ${suggestEmail});`;
